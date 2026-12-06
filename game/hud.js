// hud.js — HUD/DOM, label situs di screen-space, panel log, minimap, overlay akhir.
(function () {
  var SP = (window.SP = window.SP || {});

  function fmtClock(sec) {
    var s = Math.max(0, Math.ceil(sec));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return (m < 10 ? "0" + m : "" + m) + ":" + (r < 10 ? "0" + r : "" + r);
  }

  function fmtStamp(sec) {
    var m = Math.floor(sec / 60);
    var s = Math.floor(sec % 60);
    return "T+" + (m < 10 ? "0" + m : "" + m) + ":" + (s < 10 ? "0" + s : "" + s);
  }

  SP.bindHud = function () {
    return {
      credits: document.getElementById("credits"),
      fuelFill: document.getElementById("fuelFill"),
      fuelText: document.getElementById("fuelText"),
      clock: document.getElementById("clock"),
      found: document.getElementById("found"),
      cargo: document.getElementById("cargo"),
      logList: document.getElementById("logList"),
      marketBody: document.getElementById("marketBody"),
      warn: document.getElementById("warn"),
      end: document.getElementById("end"),
      endTitle: document.getElementById("endTitle"),
      endLine: document.getElementById("endLine"),
      endScore: document.getElementById("endScore"),
      endBreak: document.getElementById("endBreak"),
      minimap: document.getElementById("minimap"),
      marketRows: {},
    };
  };

  // Bangun baris tabel market sekali dari daftar situs.
  SP.buildMarket = function (h, sites) {
    h.marketBody.innerHTML = "";
    for (var i = 0; i < sites.length; i++) {
      var s = sites[i];
      if (s.kind === "station" || !s.resource) continue;
      var tr = document.createElement("tr");
      var tdName = document.createElement("td");
      tdName.textContent = s.resource;
      var tdPrice = document.createElement("td");
      tdPrice.textContent = "? cr/u";
      tdPrice.className = "unknown";
      tr.appendChild(tdName);
      tr.appendChild(tdPrice);
      h.marketBody.appendChild(tr);
      h.marketRows[s.id] = tdPrice;
    }
  };

  SP.renderHud = function (h, m) {
    var e = m.econ;
    h.credits.textContent = "◆ " + Math.floor(e.credits).toLocaleString("en-US") + " cr";
    var fuelPct = Math.max(0, Math.round(e.fuel));
    h.fuelFill.style.width = fuelPct + "%";
    h.fuelFill.className = fuelPct < 25 ? "low" : (fuelPct < 50 ? "mid" : "");
    h.fuelText.textContent = "FUEL " + fuelPct + "%";
    h.clock.textContent = "⏱ " + fmtClock(m.timeLeft);
    h.found.textContent = "✦ " + e.found + "/9 found";
    h.cargo.textContent = "▣ " + Math.floor(e.cargo) + "u";
    var low = e.fuel < 25 && m.phase === "playing";
    h.warn.classList.toggle("hidden", !low);
    // Panel log: lima entri terakhir.
    var log = m.survey.log;
    var start = Math.max(0, log.length - 5);
    var html = "";
    for (var i = start; i < log.length; i++) {
      var fresh = i === log.length - 1 ? ' class="fresh"' : "";
      html += "<li" + fresh + '><span class="lt">' + fmtStamp(log[i].t) + "</span>" + log[i].text + "</li>";
    }
    if (log.length === 0) {
      html = '<li><span class="lt">T+00:00</span>Survey skiff Prospect launched — scan a site with E.</li>';
    }
    if (h._logHtml !== html) {
      h.logList.innerHTML = html;
      h._logHtml = html;
    }
    // Harga market terbuka begitu situsnya ditemukan.
    for (var j = 0; j < m.sites.length; j++) {
      var s = m.sites[j];
      var cell = h.marketRows[s.id];
      if (!cell) continue;
      if (s.discovered) {
        var txt = s.price + " cr/u";
        if (cell.textContent !== txt) {
          cell.textContent = txt;
          cell.className = "";
        }
      }
    }
  };

  // Label nama situs digambar di screen-space: diukur dulu lebarnya,
  // lalu dijepit supaya tidak terpotong tepi dan tidak tertutup panel HUD.
  SP.drawLabels = function (ctx, cam, sites, W, H, survey) {
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    for (var i = 0; i < sites.length; i++) {
      var s = sites[i];
      var sx = (s.x - cam.x) * cam.zoom + W / 2;
      var sy = (s.y - cam.y) * cam.zoom + H / 2;
      if (sx < -120 || sx > W + 120 || sy < -60 || sy > H + 60) continue;
      var topY = sy - s.radius * cam.zoom - 46;
      var sub = "";
      if (s.kind === "station") {
        sub = "Fuel depot · dock to refuel";
      } else if (s.discovered) {
        sub = s.resource + " · " + Math.floor(s.reserve) + "u left";
      } else {
        sub = "unscanned — press E nearby";
      }
      ctx.font = "700 15px 'Segoe UI', Roboto, Arial, sans-serif";
      var wName = ctx.measureText(s.name).width;
      ctx.font = "13px 'Segoe UI', Roboto, Arial, sans-serif";
      var wSub = ctx.measureText(sub).width;
      var w = Math.max(wName, wSub);
      var lx = Math.min(Math.max(sx, w / 2 + 10), W - w / 2 - 10);
      var ly = Math.min(Math.max(topY, 66), H - 210);
      // Jangan sampai label tertutup panel HUD: minimap kanan-atas,
      // market kanan-bawah, log kiri-bawah.
      if (ly < 262 && lx + w / 2 > 1024) lx = 1024 - w / 2 - 8;
      if (ly + 42 > 522 && lx + w / 2 > 920) lx = 920 - w / 2 - 8;
      if (ly + 42 > 612 && lx - w / 2 < 490) ly = 612 - 44;
      lx = Math.min(Math.max(lx, w / 2 + 10), W - w / 2 - 10);
      ly = Math.min(Math.max(ly, 66), H - 210);
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.fillRect(lx - w / 2 - 6, ly - 3, w + 12, 40);
      ctx.fillStyle = s.discovered ? "#8fe9ff" : "#ffffff";
      ctx.font = "700 15px 'Segoe UI', Roboto, Arial, sans-serif";
      ctx.fillText(s.name, lx, ly);
      ctx.fillStyle = "#c9a86a";
      ctx.font = "13px 'Segoe UI', Roboto, Arial, sans-serif";
      ctx.fillText(sub, lx, ly + 19);
      if (survey.active && survey.active.site === s) {
        ctx.fillStyle = "#8fe9ff";
        ctx.font = "700 13px 'Segoe UI', Roboto, Arial, sans-serif";
        var msg = "SCANNING " + s.name + "…";
        ctx.fillText(msg, lx, ly + 38);
      }
    }
  };

  // Garis course putus-putus dari kapal ke situs target klik.
  SP.drawCourse = function (ctx, cam, ship, course, W, H) {
    if (!course) return;
    var x1 = (ship.x - cam.x) * cam.zoom + W / 2;
    var y1 = (ship.y - cam.y) * cam.zoom + H / 2;
    var x2 = (course.x - cam.x) * cam.zoom + W / 2;
    var y2 = (course.y - cam.y) * cam.zoom + H / 2;
    ctx.save();
    ctx.strokeStyle = "rgba(255,212,121,0.75)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = "rgba(255,212,121,0.9)";
    ctx.beginPath();
    ctx.arc(x2, y2, course.radius * cam.zoom + 8, 0, 6.2832);
    ctx.stroke();
    ctx.restore();
  };

  SP.drawMinimap = function (canvas, m) {
    var c = canvas.getContext("2d");
    var w = canvas.width;
    var h = canvas.height;
    c.fillStyle = "rgba(5,8,16,0.9)";
    c.fillRect(0, 0, w, h);
    var kx = w / SP.WORLD_W;
    var ky = h / SP.WORLD_H;
    for (var i = 0; i < m.sites.length; i++) {
      var s = m.sites[i];
      c.fillStyle = s.discovered ? SP.siteColor(s) : "#5d6a85";
      c.beginPath();
      c.arc(s.x * kx, s.y * ky, s.kind === "station" ? 4.5 : 3.5, 0, 6.2832);
      c.fill();
    }
    if (m.course) {
      c.strokeStyle = "rgba(255,212,121,0.8)";
      c.setLineDash([3, 3]);
      c.beginPath();
      c.moveTo(m.ship.x * kx, m.ship.y * ky);
      c.lineTo(m.course.x * kx, m.course.y * ky);
      c.stroke();
      c.setLineDash([]);
    }
    c.fillStyle = "#ffffff";
    c.save();
    c.translate(m.ship.x * kx, m.ship.y * ky);
    c.rotate(m.ship.angle + Math.PI / 2);
    c.beginPath();
    c.moveTo(0, -5);
    c.lineTo(4, 4);
    c.lineTo(-4, 4);
    c.closePath();
    c.fill();
    c.restore();
  };

  SP.showEnd = function (h, m) {
    var score = Math.floor(m.econ.credits) + m.econ.found * 100;
    h.endTitle.textContent = m.endReason === "fuel" ? "OUT OF FUEL" : "MISSION COMPLETE";
    h.endLine.textContent = m.endReason === "fuel"
      ? "Tangki kering di tengah Sektor K-7. Prospect melayang tanpa daya — misi berakhir."
      : "Jam misi habis. Prospect kembali ke HELIOS GATE dengan hasil survei.";
    h.endScore.textContent = "SCORE " + score.toLocaleString("en-US");
    h.endBreak.innerHTML =
      "Credits " + Math.floor(m.econ.credits).toLocaleString("en-US") + " cr<br>" +
      "Discoveries " + m.econ.found + " / 9 &nbsp;·&nbsp; Cargo " + Math.floor(m.econ.cargo) + "u<br>" +
      "Discovery bonus +" + (m.econ.found * 100) + " cr";
    h.end.classList.remove("hidden");
  };

  SP.hideEnd = function (h) {
    h.end.classList.add("hidden");
  };
})();
