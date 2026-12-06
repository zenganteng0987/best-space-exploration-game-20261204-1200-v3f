// world.js — peta Sektor K-7: bintang, nebula, dan sembilan situs survei.
(function () {
  var SP = (window.SP = window.SP || {});
  SP.WORLD_W = 3600;
  SP.WORLD_H = 2600;

  // Generator angka acak deterministik (mulberry32) supaya tata letak
  // bintang dan nebula sama persis di setiap run.
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  SP.seededRandom = mulberry32;

  // Nilai hash kecil untuk menaruh kawah/debris secara deterministik.
  function hash01(n) {
    var s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  SP.makeStars = function (seed, count) {
    var rnd = mulberry32(seed);
    var out = [];
    for (var i = 0; i < count; i++) {
      out.push({
        x: rnd() * SP.WORLD_W,
        y: rnd() * SP.WORLD_H,
        r: 0.5 + rnd() * 1.7,
        a: 0.3 + rnd() * 0.7,
        tw: 0.6 + rnd() * 2.4,
        ph: rnd() * 6.28,
        warm: rnd() < 0.26,
      });
    }
    return out;
  };

  SP.makeNebulae = function (seed) {
    var rnd = mulberry32(seed);
    var hues = [222, 268, 318, 190, 24, 250];
    var out = [];
    for (var i = 0; i < 7; i++) {
      out.push({
        x: 260 + rnd() * (SP.WORLD_W - 520),
        y: 210 + rnd() * (SP.WORLD_H - 420),
        r: 430 + rnd() * 640,
        hue: hues[i % hues.length],
        a: 0.05 + rnd() * 0.06,
      });
    }
    return out;
  };

  // Sembilan situs. Bonus scan naik dengan jarak dari HELIOS GATE:
  // situs jauh membayar paling besar, jadi rute jauh layak ditempuh.
  SP.defineSites = function () {
    var gx = 3100;
    var gy = 500;
    function bonusFor(x, y) {
      var d = Math.hypot(x - gx, y - gy);
      return Math.round(120 + d / 14);
    }
    var list = [
      { id: "velmira", name: "VELMIRA", kind: "desert", x: 700, y: 2100, radius: 110, resource: "Ferrite", price: 3, reserve: 220, note: "gurun berdebu" },
      { id: "korvax", name: "KORVAX-3", kind: "ice", x: 3000, y: 2200, radius: 90, resource: "Cryo Ice", price: 4, reserve: 200, note: "bulan es" },
      { id: "threnody", name: "THRENODY", kind: "gas", x: 700, y: 600, radius: 150, resource: "Helium-3", price: 7, reserve: 260, note: "raksasa gas" },
      { id: "emberfall", name: "EMBERFALL", kind: "volcanic", x: 1400, y: 1100, radius: 85, resource: "Magma Ore", price: 6, reserve: 190, note: "dunia vulkanik" },
      { id: "choir", name: "SILENT CHOIR", kind: "wreck", x: 3200, y: 1400, radius: 80, resource: "Ancient Relic", price: 11, reserve: 60, note: "bangkai senyap" },
      { id: "helios", name: "HELIOS GATE", kind: "station", x: 3100, y: 500, radius: 70, resource: "", price: 0, reserve: 0, note: "depot bahan bakar" },
      { id: "cinder", name: "CINDER REEF", kind: "asteroids", x: 2000, y: 2300, radius: 120, resource: "Titanium", price: 5, reserve: 240, note: "ladang asteroid" },
      { id: "opal", name: "OPAL RING", kind: "ringed", x: 1900, y: 640, radius: 95, resource: "Starlight Shards", price: 9, reserve: 150, note: "planet bercincin" },
      { id: "halcyon", name: "HALCYON COMET", kind: "comet", x: 1850, y: 1500, radius: 55, resource: "Bio Samples", price: 8, reserve: 90, note: "komet beku" },
    ];
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      s.discovered = false;
      s.reserveMax = s.reserve;
      s.scanBonus = s.kind === "station" ? 0 : bonusFor(s.x, s.y);
    }
    return list;
  };

  SP.nearestSite = function (sites, x, y, maxEdge) {
    var best = null;
    var bestD = 1e9;
    for (var i = 0; i < sites.length; i++) {
      var s = sites[i];
      var d = Math.hypot(s.x - x, s.y - y) - s.radius;
      if (d < maxEdge && d < bestD) {
        best = s;
        bestD = d;
      }
    }
    return best;
  };

  function disc(ctx, x, y, r, fill) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 6.2832);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  // Latar: gradasi langit + nebula wash + starfield padat.
  SP.drawBackground = function (ctx, cam, stars, nebulae, t, W, H) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#070b1a");
    g.addColorStop(0.55, "#0a0d20");
    g.addColorStop(1, "#120a18");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(W / 2 - cam.x * cam.zoom, H / 2 - cam.y * cam.zoom);
    ctx.scale(cam.zoom, cam.zoom);
    var i, n;
    for (i = 0; i < nebulae.length; i++) {
      n = nebulae[i];
      var ng = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
      ng.addColorStop(0, "hsla(" + n.hue + ", 70%, 42%, " + n.a + ")");
      ng.addColorStop(1, "hsla(" + n.hue + ", 70%, 42%, 0)");
      ctx.fillStyle = ng;
      ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
    }
    for (i = 0; i < stars.length; i++) {
      var st = stars[i];
      var tw = 0.65 + 0.35 * Math.sin(t * st.tw + st.ph);
      ctx.globalAlpha = st.a * tw;
      ctx.fillStyle = st.warm ? "#ffe9c4" : "#dfe9ff";
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, 6.2832);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  };

  // --- Gambar tiap jenis situs -------------------------------------------

  function globe(ctx, s, inner, outer, spots) {
    var g = ctx.createRadialGradient(
      s.x - s.radius * 0.35, s.y - s.radius * 0.4, s.radius * 0.1,
      s.x, s.y, s.radius
    );
    g.addColorStop(0, inner);
    g.addColorStop(1, outer);
    disc(ctx, s.x, s.y, s.radius, g);
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius, 0, 6.2832);
    ctx.stroke();
    for (var i = 0; i < spots; i++) {
      var a = hash01(i * 3.7 + s.x) * 6.2832;
      var d = hash01(i * 9.1 + s.y) * s.radius * 0.62;
      var px = s.x + Math.cos(a) * d;
      var py = s.y + Math.sin(a) * d;
      var pr = 4 + hash01(i * 5.3) * s.radius * 0.16;
      ctx.globalAlpha = 0.22;
      disc(ctx, px, py, pr, "#000000");
    }
    ctx.globalAlpha = 1;
  }

  function drawDesert(ctx, s) {
    globe(ctx, s, "#e8b96a", "#8a5a1e", 9);
    ctx.strokeStyle = "rgba(255, 220, 150, 0.25)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.x, s.y - s.radius * 0.1, s.radius * 0.72, 3.4, 5.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(s.x, s.y + s.radius * 0.25, s.radius * 0.55, 0.4, 2.4);
    ctx.stroke();
  }

  function drawIce(ctx, s) {
    globe(ctx, s, "#cfeaff", "#4d7ea8", 7);
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 1.5;
    for (var i = 0; i < 4; i++) {
      var y = s.y - s.radius * 0.5 + i * s.radius * 0.32;
      ctx.beginPath();
      ctx.moveTo(s.x - s.radius * 0.7, y);
      ctx.bezierCurveTo(s.x - s.radius * 0.2, y + 9, s.x + s.radius * 0.3, y - 9, s.x + s.radius * 0.72, y + 4);
      ctx.stroke();
    }
  }

  function drawGas(ctx, s, t) {
    globe(ctx, s, "#e8c98a", "#7a5a2a", 0);
    var bands = ["rgba(255,235,190,0.35)", "rgba(120,70,20,0.4)", "rgba(255,210,140,0.28)", "rgba(90,50,15,0.35)"];
    ctx.save();
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius, 0, 6.2832);
    ctx.clip();
    for (var i = 0; i < 4; i++) {
      ctx.fillStyle = bands[i];
      var y = s.y - s.radius * 0.75 + i * s.radius * 0.5;
      ctx.fillRect(s.x - s.radius, y, s.radius * 2, s.radius * 0.22);
    }
    var sx = s.x + s.radius * 0.35;
    var sy = s.y + s.radius * 0.3 + Math.sin(t * 0.7) * 3;
    ctx.fillStyle = "rgba(200,80,50,0.55)";
    ctx.beginPath();
    ctx.ellipse(sx, sy, s.radius * 0.26, s.radius * 0.15, 0, 0, 6.2832);
    ctx.fill();
    ctx.restore();
  }

  function drawVolcanic(ctx, s, t) {
    globe(ctx, s, "#ff7a3c", "#3d0f08", 6);
    ctx.save();
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius, 0, 6.2832);
    ctx.clip();
    for (var i = 0; i < 3; i++) {
      var a = hash01(i * 7.7 + s.x) * 6.2832;
      var d = hash01(i * 4.3 + s.y) * s.radius * 0.5;
      var px = s.x + Math.cos(a) * d;
      var py = s.y + Math.sin(a) * d;
      var glow = 0.5 + 0.5 * Math.sin(t * 2.2 + i * 2.1);
      var rg = ctx.createRadialGradient(px, py, 0, px, py, 16 + glow * 10);
      rg.addColorStop(0, "rgba(255,190,80," + (0.55 + glow * 0.4) + ")");
      rg.addColorStop(1, "rgba(255,90,20,0)");
      ctx.fillStyle = rg;
      ctx.fillRect(px - 30, py - 30, 60, 60);
    }
    ctx.restore();
  }

  function drawWreck(ctx, s, t) {
    // Lambung patah: badan utama miring + buritan copot + debris + beacon.
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(-0.5);
    ctx.fillStyle = "#8d99ad";
    ctx.strokeStyle = "#39435a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-58, -12);
    ctx.lineTo(28, -16);
    ctx.lineTo(52, -4);
    ctx.lineTo(30, 10);
    ctx.lineTo(-52, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#5d6a80";
    ctx.beginPath();
    ctx.moveTo(-72, 26);
    ctx.lineTo(-40, 20);
    ctx.lineTo(-34, 34);
    ctx.lineTo(-66, 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(190,205,230,0.5)";
    ctx.beginPath();
    ctx.moveTo(-58, -12);
    ctx.lineTo(-52, 14);
    ctx.stroke();
    ctx.restore();
    for (var i = 0; i < 9; i++) {
      var a = hash01(i * 11.3 + s.y) * 6.2832;
      var d = s.radius * (0.9 + hash01(i * 6.9) * 0.9);
      disc(ctx, s.x + Math.cos(a) * d, s.y + Math.sin(a) * d, 1.5 + hash01(i) * 2.5, "#7c8aa5");
    }
    var blink = (Math.sin(t * 4) > 0.2) ? 1 : 0.12;
    var bg = ctx.createRadialGradient(s.x + 52, s.y - 8, 0, s.x + 52, s.y - 8, 18);
    bg.addColorStop(0, "rgba(255,70,60," + (0.9 * blink) + ")");
    bg.addColorStop(1, "rgba(255,70,60,0)");
    ctx.fillStyle = bg;
    ctx.fillRect(s.x + 34, s.y - 26, 36, 36);
    disc(ctx, s.x + 52, s.y - 8, 3.5, "#ff5040");
    ctx.strokeStyle = "rgba(255,120,100,0.35)";
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius + 14, 0, 6.2832);
    ctx.stroke();
  }

  function drawStation(ctx, s, t) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(t * 0.15);
    ctx.strokeStyle = "#9fb6dd";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, s.radius * 0.62, 0, 6.2832);
    ctx.stroke();
    ctx.rotate(-t * 0.15);
    ctx.fillStyle = "#c8d8f2";
    ctx.fillRect(-9, -34, 18, 68);
    ctx.fillRect(-34, -9, 68, 18);
    ctx.fillStyle = "#ffd479";
    disc(ctx, 0, 0, 7, "#ffd479");
    ctx.fillStyle = "#7a8db5";
    ctx.fillRect(-52, -16, 20, 8);
    ctx.fillRect(32, 8, 20, 8);
    ctx.fillRect(-52, 8, 20, 8);
    ctx.fillRect(32, -16, 20, 8);
    ctx.restore();
    ctx.strokeStyle = "rgba(255,212,121,0.5)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius + 10, 0, 6.2832);
    ctx.stroke();
  }

  function drawAsteroids(ctx, s) {
    for (var i = 0; i < 16; i++) {
      var a = hash01(i * 13.7 + s.x) * 6.2832;
      var d = hash01(i * 8.4 + s.y) * s.radius * 0.95;
      var px = s.x + Math.cos(a) * d;
      var py = s.y + Math.sin(a) * d;
      var pr = 5 + hash01(i * 3.3) * 17;
      var g = ctx.createRadialGradient(px - pr * 0.3, py - pr * 0.35, pr * 0.1, px, py, pr);
      g.addColorStop(0, "#9aa5b8");
      g.addColorStop(1, "#3c4456");
      disc(ctx, px, py, pr, g);
    }
    ctx.strokeStyle = "rgba(160,175,200,0.3)";
    ctx.setLineDash([4, 7]);
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius, 0, 6.2832);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawRinged(ctx, s) {
    globe(ctx, s, "#bfe3c8", "#2e6b52", 5);
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(-0.42);
    ctx.strokeStyle = "rgba(230,220,180,0.55)";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.ellipse(0, 0, s.radius * 1.75, s.radius * 0.42, 0, 0, 6.2832);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,245,210,0.35)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, s.radius * 1.5, s.radius * 0.34, 0, 0, 6.2832);
    ctx.stroke();
    ctx.restore();
  }

  function drawComet(ctx, s, t) {
    var tail = 0.6 + 0.4 * Math.sin(t * 1.4);
    var tg = ctx.createLinearGradient(s.x, s.y, s.x - 190, s.y + 60);
    tg.addColorStop(0, "rgba(170,220,255," + (0.5 * tail) + ")");
    tg.addColorStop(1, "rgba(170,220,255,0)");
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(s.x - 8, s.y - 10);
    ctx.lineTo(s.x - 190, s.y + 34);
    ctx.lineTo(s.x - 176, s.y + 78);
    ctx.lineTo(s.x + 6, s.y + 12);
    ctx.closePath();
    ctx.fill();
    globe(ctx, s, "#e8f4ff", "#5d7f9e", 4);
  }

  SP.drawSite = function (ctx, s, t) {
    ctx.save();
    if (s.kind === "desert") drawDesert(ctx, s);
    else if (s.kind === "ice") drawIce(ctx, s);
    else if (s.kind === "gas") drawGas(ctx, s, t);
    else if (s.kind === "volcanic") drawVolcanic(ctx, s, t);
    else if (s.kind === "wreck") drawWreck(ctx, s, t);
    else if (s.kind === "station") drawStation(ctx, s, t);
    else if (s.kind === "asteroids") drawAsteroids(ctx, s);
    else if (s.kind === "ringed") drawRinged(ctx, s);
    else if (s.kind === "comet") drawComet(ctx, s, t);
    // Halo tipis untuk situs yang belum discan, supaya terlihat di gelap.
    if (!s.discovered && s.kind !== "station") {
      ctx.strokeStyle = "rgba(140,200,255,0.14)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius + 16, 0, 6.2832);
      ctx.stroke();
    }
    ctx.restore();
  };

  SP.siteColor = function (s) {
    var map = {
      desert: "#e8b96a", ice: "#a8d8ff", gas: "#e8c98a", volcanic: "#ff8a4c",
      wreck: "#c8b49a", station: "#ffd479", asteroids: "#9aa5b8",
      ringed: "#bfe3c8", comet: "#aadcff",
    };
    return map[s.kind] || "#ffffff";
  };
})();
