// main.js — game loop, input keyboard/mouse, state machine, bootstrap,
// staging scene untuk screenshot (?scene=) dan self-test (?selftest=1).
(function () {
  var SP = window.SP;
  var canvas = document.getElementById("game");
  var ctx = canvas.getContext("2d");
  var params = new URLSearchParams(window.location.search);

  var W = 1280;
  var H = 800;
  var DPR = 1;

  var stars = SP.makeStars(20261204, 1100);
  var nebulae = SP.makeNebulae(77031);
  var sounds = SP.makeAudio();
  var hud = SP.bindHud();

  var MISSION_SECONDS = 300;
  var BURN_RATE = 5.5;
  var LOW_FUEL = 25;

  var pageErrors = [];
  window.addEventListener("error", function (e) {
    pageErrors.push(String(e.message || e.error));
  });

  var cam = { x: 2920, y: 860, zoom: 0.9 };
  var sceneLock = false;
  var sceneKeys = null;
  var keys = { up: false, down: false, left: false, right: false };

  function createMission() {
    return {
      sites: SP.defineSites(),
      ship: SP.makeSkiff(2920, 860),
      survey: SP.makeSurvey(),
      econ: { credits: 0, cargo: 0, fuel: 100, found: 0, clock: 0 },
      timeLeft: MISSION_SECONDS,
      phase: "playing",
      endReason: "",
      course: null,
      wasDocked: false,
    };
  }

  function endMission(m, reason) {
    if (m.phase !== "playing") return;
    m.phase = "over";
    m.endReason = reason;
    sounds.thrust(false);
    sounds.fanfare();
    SP.showEnd(hud, m);
  }

  // Satu tick simulasi. Dipakai loop utama dan self-test.
  function tickMission(m, dt, k, snd) {
    if (m.phase !== "playing") return false;
    m.timeLeft -= dt;
    m.econ.clock += dt;
    var burning = SP.stepSkiff(m.ship, k, dt, m.econ.fuel);
    if (burning) m.econ.fuel = Math.max(0, m.econ.fuel - BURN_RATE * dt);
    SP.updateSurvey(m.survey, dt, m.ship, m.sites, m.econ, snd);
    var docked = SP.dockRefuel(m.ship, m.sites, dt, m.econ);
    if (docked && !m.wasDocked && snd) snd.dock();
    m.wasDocked = docked;
    if (m.survey.beam && snd) snd.harvestTick();
    if (m.econ.fuel <= 0) endMission(m, "fuel");
    else if (m.timeLeft <= 0) endMission(m, "time");
    return burning;
  }

  var mission = createMission();
  SP.buildMarket(hud, mission.sites);

  function findSite(sites, id) {
    for (var i = 0; i < sites.length; i++) {
      if (sites[i].id === id) return sites[i];
    }
    return null;
  }

  function markFound(m, id) {
    var s = findSite(m.sites, id);
    if (s) s.discovered = true;
  }

  // Staging untuk screenshot: atur posisi/kondisi supaya tiap gambar
  // menunjukkan momen yang diminta (cover, scan, harvest, dock).
  function applyScene(name) {
    var m = mission;
    if (name === "cover") {
      m.ship.x = 1560;
      m.ship.y = 1290;
      m.ship.vx = 55;
      m.ship.vy = -18;
      m.ship.angle = -2.27;
      m.ship.flame = 1;
      m.econ.credits = 1240;
      m.econ.fuel = 68;
      m.econ.found = 2;
      m.econ.cargo = 44;
      m.timeLeft = 222;
      markFound(m, "velmira");
      markFound(m, "korvax");
      m.survey.log.push({ t: 18, text: "Scanned VELMIRA — Ferrite found (+326 cr)" });
      m.survey.log.push({ t: 41, text: "Harvested 44u Ferrite from VELMIRA (+132 cr)" });
      m.survey.log.push({ t: 66, text: "Scanned KORVAX-3 — Cryo Ice found (+293 cr)" });
      cam.x = 1400;
      cam.y = 1000;
      cam.zoom = 0.62;
      sceneLock = true;
      sceneKeys = { up: true, down: false, left: true, right: false };
    } else if (name === "scan") {
      var ember = findSite(m.sites, "emberfall");
      m.ship.x = 1520;
      m.ship.y = 1330;
      m.ship.vx = 0;
      m.ship.vy = 0;
      m.ship.angle = -2.1;
      m.econ.credits = 1688;
      m.econ.fuel = 74;
      m.econ.found = 2;
      m.econ.cargo = 45;
      m.timeLeft = 208;
      markFound(m, "velmira");
      markFound(m, "korvax");
      m.survey.log.push({ t: 18, text: "Scanned VELMIRA — Ferrite found (+326 cr)" });
      m.survey.log.push({ t: 41, text: "Harvested 44u Ferrite from VELMIRA (+132 cr)" });
      m.survey.log.push({ t: 79, text: "Scanned KORVAX-3 — Cryo Ice found (+293 cr)" });
      m.survey.active = { site: ember, done: 0.45, span: 4.0 };
      m.survey.pulses.push({ x: ember.x, y: ember.y, r: ember.radius + 60, max: ember.radius + 360, a: 0.8 });
      cam.x = 1460;
      cam.y = 1220;
      cam.zoom = 0.85;
      sceneLock = true;
    } else if (name === "harvest") {
      m.ship.x = 760;
      m.ship.y = 2280;
      m.ship.vx = 0;
      m.ship.vy = 0;
      m.ship.angle = -Math.PI / 2;
      m.econ.credits = 2410;
      m.econ.fuel = 61;
      m.econ.found = 3;
      m.econ.cargo = 96;
      m.timeLeft = 186;
      markFound(m, "velmira");
      markFound(m, "korvax");
      markFound(m, "cinder");
      m.survey.log.push({ t: 22, text: "Scanned VELMIRA — Ferrite found (+326 cr)" });
      m.survey.log.push({ t: 57, text: "Scanned KORVAX-3 — Cryo Ice found (+293 cr)" });
      m.survey.log.push({ t: 88, text: "Scanned CINDER REEF — Titanium found (+262 cr)" });
      m.survey.log.push({ t: 113, text: "Harvesting Ferrite from VELMIRA — beam online" });
      m.course = findSite(m.sites, "velmira");
      cam.x = 720;
      cam.y = 2150;
      cam.zoom = 0.9;
      sceneLock = true;
    } else if (name === "dock") {
      var gate = findSite(m.sites, "helios");
      m.ship.x = 3100;
      m.ship.y = 820;
      m.ship.vx = 0;
      m.ship.vy = 0;
      m.ship.angle = -Math.PI / 2;
      m.econ.credits = 2940;
      m.econ.fuel = 14;
      m.econ.found = 3;
      m.econ.cargo = 71;
      m.timeLeft = 163;
      markFound(m, "velmira");
      markFound(m, "korvax");
      markFound(m, "emberfall");
      m.survey.log.push({ t: 24, text: "Scanned VELMIRA — Ferrite found (+326 cr)" });
      m.survey.log.push({ t: 63, text: "Scanned KORVAX-3 — Cryo Ice found (+293 cr)" });
      m.survey.log.push({ t: 102, text: "Scanned EMBERFALL — Magma Ore found (+291 cr)" });
      m.survey.log.push({ t: 136, text: "Fuel low — returning to HELIOS GATE" });
      m.course = gate;
      cam.x = 3100;
      cam.y = 620;
      cam.zoom = 0.9;
      sceneLock = true;
    }
  }

  function resetGame() {
    mission = createMission();
    SP.buildMarket(hud, mission.sites);
    SP.hideEnd(hud);
    cam.x = mission.ship.x;
    cam.y = mission.ship.y;
    cam.zoom = 0.9;
    sceneLock = false;
    sceneKeys = null;
    var scene = params.get("scene");
    if (scene) applyScene(scene);
  }

  // --- Input ---------------------------------------------------------------
  var KEYMAP = {
    KeyW: "up", ArrowUp: "up",
    KeyS: "down", ArrowDown: "down",
    KeyA: "left", ArrowLeft: "left",
    KeyD: "right", ArrowRight: "right",
  };

  window.addEventListener("keydown", function (e) {
    sounds.ensure();
    if (KEYMAP[e.code] !== undefined) {
      keys[KEYMAP[e.code]] = true;
      e.preventDefault();
    } else if (e.code === "KeyE") {
      if (mission.phase === "playing") SP.tryScan(mission.survey, mission.ship, mission.sites);
    } else if (e.code === "KeyM") {
      sounds.toggleMute();
    } else if (e.code === "KeyR") {
      if (mission.phase === "over") resetGame();
    }
  });

  window.addEventListener("keyup", function (e) {
    if (KEYMAP[e.code] !== undefined) keys[KEYMAP[e.code]] = false;
  });

  canvas.addEventListener("click", function (e) {
    sounds.ensure();
    var rect = canvas.getBoundingClientRect();
    var sx = e.clientX - rect.left;
    var sy = e.clientY - rect.top;
    var wx = (sx - W / 2) / cam.zoom + cam.x;
    var wy = (sy - H / 2) / cam.zoom + cam.y;
    var hit = null;
    var bestD = 1e9;
    for (var i = 0; i < mission.sites.length; i++) {
      var s = mission.sites[i];
      var d = Math.hypot(s.x - wx, s.y - wy) - s.radius;
      if (d < 60 && d < bestD) {
        hit = s;
        bestD = d;
      }
    }
    mission.course = hit;
  });

  document.getElementById("again").addEventListener("click", function () {
    sounds.ensure();
    resetGame();
  });

  function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
  }
  window.addEventListener("resize", resize);
  resize();

  function render(t) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    SP.drawBackground(ctx, cam, stars, nebulae, t, W, H);
    ctx.save();
    ctx.translate(W / 2 - cam.x * cam.zoom, H / 2 - cam.y * cam.zoom);
    ctx.scale(cam.zoom, cam.zoom);
    for (var i = 0; i < mission.sites.length; i++) {
      SP.drawSite(ctx, mission.sites[i], t);
    }
    SP.drawSurveyFx(ctx, mission.survey, mission.ship, t);
    SP.drawSkiff(ctx, mission.ship, t);
    ctx.restore();
    SP.drawCourse(ctx, cam, mission.ship, mission.course, W, H);
    SP.drawLabels(ctx, cam, mission.sites, W, H, mission.survey);
    SP.drawMinimap(hud.minimap, mission);
    SP.renderHud(hud, mission);
  }

  var last = performance.now();
  var warned = false;
  function frame(now) {
    var dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    var t = now / 1000;
    var activeKeys = sceneKeys || keys;
    var wasPlaying = mission.phase === "playing";
    var burning = tickMission(mission, dt, activeKeys, sounds);
    if (wasPlaying && mission.phase === "playing") {
      sounds.thrust(burning);
      if (mission.econ.fuel < LOW_FUEL) sounds.warn();
      if (!warned && mission.econ.fuel < LOW_FUEL) warned = true;
    } else {
      sounds.thrust(false);
    }
    if (!sceneLock) {
      var k = 1 - Math.exp(-4 * dt);
      cam.x += (mission.ship.x - cam.x) * k;
      cam.y += (mission.ship.y - cam.y) * k;
      cam.zoom += (0.9 - cam.zoom) * k;
    }
    render(t);
    requestAnimationFrame(frame);
  }

  // --- Self-test (?selftest=1): 9 checks lewat fungsi game yang sama ------
  function runSelfTests() {
    var stub = {
      ping: function () {}, harvestTick: function () {}, warn: function () {},
      dock: function () {}, fanfare: function () {}, thrust: function () {}, ensure: function () {},
    };
    var noKeys = { up: false, down: false, left: false, right: false };
    var upKeys = { up: true, down: false, left: false, right: false };
    var out = [];
    function check(n, name, ok) {
      out.push("SELFTEST " + n + "/9 " + name + " " + (ok ? "PASS" : "FAIL"));
    }
    var m1 = createMission();
    var x0 = m1.ship.x;
    var y0 = m1.ship.y;
    tickMission(m1, 1.0, upKeys, stub);
    check(1, "thrust-moves-ship", Math.hypot(m1.ship.x - x0, m1.ship.y - y0) > 10);
    check(2, "thrust-burns-fuel", m1.econ.fuel < 100);
    var m2 = createMission();
    var vel = findSite(m2.sites, "velmira");
    m2.ship.x = vel.x;
    m2.ship.y = vel.y - 200;
    m2.ship.vx = 0;
    m2.ship.vy = 0;
    var started = SP.tryScan(m2.survey, m2.ship, m2.sites);
    tickMission(m2, 2.5, noKeys, stub);
    check(3, "scan-adds-discovery", started && m2.econ.found === 1 && vel.discovered);
    check(4, "survey-gives-credits", m2.econ.credits > 0);
    m2.ship.x = vel.x;
    m2.ship.y = vel.y - 180;
    m2.ship.vx = 0;
    m2.ship.vy = 0;
    var cargo0 = m2.econ.cargo;
    tickMission(m2, 1.0, noKeys, stub);
    check(5, "harvest-adds-cargo", m2.econ.cargo > cargo0);
    check(6, "beam-targets-right-site", m2.survey.beam === vel);
    var m3 = createMission();
    var gate = findSite(m3.sites, "helios");
    m3.econ.fuel = 20;
    m3.ship.x = gate.x;
    m3.ship.y = gate.y + 120;
    m3.ship.vx = 0;
    m3.ship.vy = 0;
    tickMission(m3, 1.0, noKeys, stub);
    check(7, "dock-raises-fuel", m3.econ.fuel > 20);
    var m4 = createMission();
    m4.timeLeft = 0.05;
    tickMission(m4, 0.1, noKeys, stub);
    check(8, "clock-ends-mission", m4.phase === "over");
    check(9, "no-page-errors", pageErrors.length === 0);
    var passed = 0;
    for (var i = 0; i < out.length; i++) {
      if (out[i].indexOf("PASS") !== -1) passed++;
      console.log(out[i]);
    }
    out.push("SELFTEST " + passed + "/9 " + (passed === 9 ? "PASS" : "FAIL"));
    console.log(out[out.length - 1]);
    var pre = document.getElementById("selftest");
    pre.textContent = out.join("\n");
    pre.classList.remove("hidden");
  }

  var scene = params.get("scene");
  if (scene) applyScene(scene);
  requestAnimationFrame(frame);
  if (params.has("selftest")) {
    setTimeout(runSelfTests, 600);
  }
})();
