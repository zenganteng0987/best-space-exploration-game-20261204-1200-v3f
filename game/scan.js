// scan.js — pulse scan, beam harvest, dan catatan discovery/log.
(function () {
  var SP = (window.SP = window.SP || {});

  SP.makeSurvey = function () {
    return { active: null, pulses: [], beam: null, log: [] };
  };

  SP.scanReach = function (site) { return site.radius + 300; };
  SP.harvestReach = function (site) { return site.radius + 110; };
  SP.dockReach = function (site) { return site.radius + 95; };

  function edgeDist(site, ship) {
    return Math.hypot(site.x - ship.x, site.y - ship.y) - site.radius;
  }

  // Mulai scan di situs terdekat yang belum ditemukan dan masih terjangkau.
  SP.tryScan = function (sv, ship, sites) {
    if (sv.active) return false;
    var best = null;
    var bestD = 1e9;
    for (var i = 0; i < sites.length; i++) {
      var s = sites[i];
      if (s.discovered || s.kind === "station") continue;
      var d = edgeDist(s, ship);
      if (d < SP.scanReach(s) && d < bestD) {
        best = s;
        bestD = d;
      }
    }
    if (!best) return false;
    sv.active = { site: best, done: 0, span: 1.8 };
    return true;
  };

  // Kemajuan scan + harvest tiap frame. econ: {credits, cargo, fuel, found, clock}.
  SP.updateSurvey = function (sv, dt, ship, sites, econ, sounds) {
    if (sv.active) {
      var a = sv.active;
      a.done += dt / a.span;
      if (a.done >= 1) {
        var s = a.site;
        s.discovered = true;
        econ.found += 1;
        econ.credits += s.scanBonus;
        sv.pulses.push({ x: s.x, y: s.y, r: s.radius, max: s.radius + 360, a: 1 });
        sv.log.push({
          t: econ.clock,
          text: "Scanned " + s.name + " — " + s.resource + " found (+" + s.scanBonus + " cr)",
        });
        if (sounds) sounds.ping();
        sv.active = null;
      }
    }
    for (var i = 0; i < sv.pulses.length; i++) {
      var p = sv.pulses[i];
      p.r += dt * 260;
      p.a -= dt * 0.55;
    }
    sv.pulses = sv.pulses.filter(function (p) { return p.a > 0; });

    // Harvest otomatis: situs yang sudah discan, masih ada cadangan,
    // dan kapal cukup dekat — beam menyala, ore mengalir jadi kredit.
    sv.beam = null;
    var best = null;
    var bestD = 1e9;
    for (var j = 0; j < sites.length; j++) {
      var s2 = sites[j];
      if (!s2.discovered || s2.reserve <= 0 || s2.kind === "station") continue;
      var d = edgeDist(s2, ship);
      if (d < SP.harvestReach(s2) && d < bestD) {
        best = s2;
        bestD = d;
      }
    }
    if (best) {
      sv.beam = best;
      var take = Math.min(16 * dt, best.reserve);
      best.reserve -= take;
      econ.cargo += take;
      econ.credits += take * best.price;
      if (best.reserve <= 0) {
        sv.log.push({ t: econ.clock, text: best.name + " depleted — reserves exhausted" });
      }
    }
  };

  // Isi ulang di HELIOS GATE: harus dekat dan pelan.
  SP.dockRefuel = function (ship, sites, dt, econ) {
    var gate = null;
    for (var i = 0; i < sites.length; i++) {
      if (sites[i].kind === "station") gate = sites[i];
    }
    if (!gate) return false;
    var d = edgeDist(gate, ship);
    var speed = Math.hypot(ship.vx, ship.vy);
    if (d < SP.dockReach(gate) && speed < 70 && econ.fuel < 100) {
      econ.fuel = Math.min(100, econ.fuel + 30 * dt);
      return true;
    }
    return false;
  };

  // Efek visual: cincin pulse yang mengembang + beam harvest.
  SP.drawSurveyFx = function (ctx, sv, ship, t) {
    for (var i = 0; i < sv.pulses.length; i++) {
      var p = sv.pulses[i];
      ctx.strokeStyle = "rgba(140,235,255," + (p.a * 0.8).toFixed(3) + ")";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, 6.2832);
      ctx.stroke();
      ctx.strokeStyle = "rgba(140,235,255," + (p.a * 0.3).toFixed(3) + ")";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 0.92, 0, 6.2832);
      ctx.stroke();
    }
    if (sv.active) {
      var a = sv.active;
      var rr = a.site.radius + 26 + a.done * 120;
      ctx.strokeStyle = "rgba(140,235,255,0.85)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(a.site.x, a.site.y, rr, 0, 6.2832);
      ctx.stroke();
      var prog = a.done;
      ctx.strokeStyle = "rgba(255,212,121,0.9)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(a.site.x, a.site.y, a.site.radius + 8, -Math.PI / 2, -Math.PI / 2 + prog * 6.2832);
      ctx.stroke();
    }
    if (sv.beam) {
      var nose = SP.skiffNose(ship);
      var b = sv.beam;
      var bx = b.x;
      var by = b.y;
      var dx = bx - nose.x;
      var dy = by - nose.y;
      var len = Math.hypot(dx, dy);
      var ux = dx / (len || 1);
      var uy = dy / (len || 1);
      var ex = bx - ux * b.radius * 0.8;
      var ey = by - uy * b.radius * 0.8;
      ctx.strokeStyle = "rgba(255,212,121,0.9)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(nose.x, nose.y);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,240,180,0.35)";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(nose.x, nose.y);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      // Butir ore mengalir sepanjang beam menuju kapal.
      for (var k = 0; k < 5; k++) {
        var f = ((t * 0.9 + k * 0.2) % 1);
        var px = nose.x + (ex - nose.x) * f;
        var py = nose.y + (ey - nose.y) * f;
        ctx.fillStyle = "#ffe9a8";
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, 6.2832);
        ctx.fill();
      }
    }
  };
})();
