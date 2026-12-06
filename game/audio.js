// audio.js — suara WebAudio sintetis: thrust, scan ping, harvest, warning.
// Tanpa file suara; semua bunyi dibuat dari OscillatorNode.
(function () {
  var SP = (window.SP = window.SP || {});

  SP.makeAudio = function () {
    var A = {
      ctx: null,
      master: null,
      thrustOsc: null,
      thrustGain: null,
      muted: false,
      lastBlip: 0,
      lastWarn: 0,
    };

    A.ensure = function () {
      if (!A.ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        A.ctx = new AC();
        A.master = A.ctx.createGain();
        A.master.gain.value = A.muted ? 0 : 0.14;
        A.master.connect(A.ctx.destination);
      }
      if (A.ctx.state === "suspended") A.ctx.resume();
    };

    A.toggleMute = function () {
      A.muted = !A.muted;
      if (A.master) A.master.gain.value = A.muted ? 0 : 0.14;
      return A.muted;
    };

    function blip(freq, dur, type, vol, slideTo) {
      if (!A.ctx) return;
      var t0 = A.ctx.currentTime;
      var o = A.ctx.createOscillator();
      var g = A.ctx.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(vol || 0.5, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      o.connect(g);
      g.connect(A.master);
      o.start(t0);
      o.stop(t0 + dur + 0.02);
    }

    A.thrust = function (on) {
      if (!A.ctx) return;
      if (on && !A.thrustOsc) {
        var o = A.ctx.createOscillator();
        var g = A.ctx.createGain();
        var f = A.ctx.createBiquadFilter();
        o.type = "sawtooth";
        o.frequency.value = 52;
        f.type = "lowpass";
        f.frequency.value = 320;
        g.gain.value = 0;
        g.gain.linearRampToValueAtTime(0.5, A.ctx.currentTime + 0.12);
        o.connect(f);
        f.connect(g);
        g.connect(A.master);
        o.start();
        A.thrustOsc = o;
        A.thrustGain = g;
      } else if (!on && A.thrustOsc) {
        var o2 = A.thrustOsc;
        var g2 = A.thrustGain;
        A.thrustOsc = null;
        A.thrustGain = null;
        g2.gain.linearRampToValueAtTime(0, A.ctx.currentTime + 0.15);
        o2.stop(A.ctx.currentTime + 0.2);
      }
    };

    A.ping = function () {
      blip(880, 0.35, "sine", 0.5, 1320);
      setTimeout(function () { blip(1320, 0.3, "sine", 0.35, 1760); }, 120);
    };

    A.harvestTick = function () {
      if (!A.ctx) return;
      var now = A.ctx.currentTime;
      if (now - A.lastBlip < 0.22) return;
      A.lastBlip = now;
      blip(240 + Math.random() * 120, 0.08, "square", 0.12);
    };

    A.warn = function () {
      if (!A.ctx) return;
      var now = A.ctx.currentTime;
      if (now - A.lastWarn < 1.4) return;
      A.lastWarn = now;
      blip(196, 0.22, "square", 0.25, 147);
    };

    A.dock = function () {
      blip(523, 0.16, "sine", 0.4);
      setTimeout(function () { blip(659, 0.16, "sine", 0.4); }, 130);
      setTimeout(function () { blip(784, 0.3, "sine", 0.4); }, 260);
    };

    A.fanfare = function () {
      blip(392, 0.18, "triangle", 0.45);
      setTimeout(function () { blip(523, 0.18, "triangle", 0.45); }, 140);
      setTimeout(function () { blip(659, 0.34, "triangle", 0.45); }, 280);
    };

    return A;
  };
})();
