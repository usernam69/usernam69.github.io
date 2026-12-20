// Short WebAudio jingle for every apple eaten in the v13 mirror.
// No external files: everything is synthesized locally.
(function () {
  "use strict";

  var ctx = null;
  var master = null;
  var pentatonic = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26];

  function audio() {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!ctx) {
      try {
        ctx = new Ctx();
        master = ctx.createGain();
        master.gain.value = 0.35;
        master.connect(ctx.destination);
      } catch (err) {
        return null;
      }
    }
    if (ctx.state === "suspended") {
      try { ctx.resume(); } catch (err) {}
    }
    return ctx;
  }

  // Browsers only allow sound after a user gesture; unlock on the first one.
  function unlock() { audio(); }
  window.addEventListener("pointerdown", unlock, { passive: true });
  window.addEventListener("keydown", unlock, { passive: true });
  window.addEventListener("touchstart", unlock, { passive: true });

  function hz(semitones) {
    return 261.63 * Math.pow(2, semitones / 12);
  }

  function note(freq, start, duration, peak, wave) {
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = wave || "triangle";
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  // Each apple climbs one step of a pentatonic scale, so the phrase changes
  // as the score grows instead of repeating the same beep.
  window.__playAppleMusic = function (count) {
    if (!audio()) return;
    var t = ctx.currentTime + 0.02;
    if (count === "golden") {
      [0, 4, 7, 12, 16].forEach(function (interval, i) {
        note(hz(24 + interval), t + i * 0.05, 0.2, 0.14, "sine");
      });
      return;
    }
    var root = pentatonic[(Math.max(1, Number(count) || 1) - 1) % pentatonic.length];
    [0, 4, 7, 12].forEach(function (interval, i) {
      note(hz(root + interval), t + i * 0.055, 0.16, 0.18, "triangle");
    });
  };
})();
