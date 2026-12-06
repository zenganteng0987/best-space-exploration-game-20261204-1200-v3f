// ship.js — skiff survei "Prospect": fisika inersia + gambar kapal.
(function () {
  var SP = (window.SP = window.SP || {});

  SP.makeSkiff = function (x, y) {
    return {
      x: x,
      y: y,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      thrusting: false,
      flame: 0,
    };
  };

  function clampTurn(from, to, maxStep) {
    var d = to - from;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    if (d > maxStep) d = maxStep;
    if (d < -maxStep) d = -maxStep;
    return from + d;
  }

  // Satu langkah fisika. Mengembalikan true bila thrust menyala.
  SP.stepSkiff = function (s, keys, dt, fuel) {
    var ax = 0;
    var ay = 0;
    if (keys.up) ay -= 1;
    if (keys.down) ay += 1;
    if (keys.left) ax -= 1;
    if (keys.right) ax += 1;
    var mag = Math.hypot(ax, ay);
    s.thrusting = false;
    if (mag > 0 && fuel > 0) {
      var ACC = 300;
      s.vx += (ax / mag) * ACC * dt;
      s.vy += (ay / mag) * ACC * dt;
      s.thrusting = true;
      s.flame = 1;
    } else {
      s.flame = Math.max(0, s.flame - dt * 4);
    }
    var drag = Math.exp(-0.45 * dt);
    s.vx *= drag;
    s.vy *= drag;
    var sp = Math.hypot(s.vx, s.vy);
    var MAX = 470;
    if (sp > MAX) {
      s.vx *= MAX / sp;
      s.vy *= MAX / sp;
      sp = MAX;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (s.x < 40) { s.x = 40; s.vx = Math.abs(s.vx) * 0.4; }
    if (s.x > SP.WORLD_W - 40) { s.x = SP.WORLD_W - 40; s.vx = -Math.abs(s.vx) * 0.4; }
    if (s.y < 40) { s.y = 40; s.vy = Math.abs(s.vy) * 0.4; }
    if (s.y > SP.WORLD_H - 40) { s.y = SP.WORLD_H - 40; s.vy = -Math.abs(s.vy) * 0.4; }
    if (sp > 24) {
      s.angle = clampTurn(s.angle, Math.atan2(s.vy, s.vx), dt * 6);
    }
    return s.thrusting;
  };

  SP.skiffNose = function (s) {
    return { x: s.x + Math.cos(s.angle) * 24, y: s.y + Math.sin(s.angle) * 24 };
  };

  SP.drawSkiff = function (ctx, s, t) {
    ctx.save();
    ctx.translate(s.x, s.y);
    // Cahaya mesin di belakang kapal.
    var glow = ctx.createRadialGradient(0, 14, 0, 0, 14, 34);
    glow.addColorStop(0, "rgba(120,220,255,0.35)");
    glow.addColorStop(1, "rgba(120,220,255,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(-34, -20, 68, 68);
    ctx.rotate(s.angle + Math.PI / 2);
    // Api thrust: lidah api berdenyut saat mesin menyala.
    if (s.flame > 0.05) {
      var fl = 20 + Math.sin(t * 31) * 5 + s.flame * 12;
      var fg = ctx.createLinearGradient(0, 12, 0, 12 + fl);
      fg.addColorStop(0, "rgba(255,230,140,0.95)");
      fg.addColorStop(0.5, "rgba(255,140,50,0.85)");
      fg.addColorStop(1, "rgba(255,80,30,0)");
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(-6, 12);
      ctx.lineTo(0, 12 + fl);
      ctx.lineTo(6, 12);
      ctx.closePath();
      ctx.fill();
    }
    // Lambung: panah ramping dengan sirip ganda.
    ctx.fillStyle = "#e6eefb";
    ctx.strokeStyle = "#5d7ba6";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(7, 2);
    ctx.lineTo(17, 12);
    ctx.lineTo(9, 10);
    ctx.lineTo(5, 16);
    ctx.lineTo(-5, 16);
    ctx.lineTo(-9, 10);
    ctx.lineTo(-17, 12);
    ctx.lineTo(-7, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Kanopi kokpit.
    ctx.fillStyle = "#7fe7ff";
    ctx.beginPath();
    ctx.ellipse(0, -8, 3.4, 7, 0, 0, 6.2832);
    ctx.fill();
    // Garis aksen oranye di badan.
    ctx.strokeStyle = "#ff8a3c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-3, 4);
    ctx.lineTo(-3, 13);
    ctx.moveTo(3, 4);
    ctx.lineTo(3, 13);
    ctx.stroke();
    ctx.restore();
  };
})();
