// Apple Music mod: synthesizes a short jingle for every apple eaten.
window.appleMusic = window.appleMusic || {};

window.appleMusic.runCodeBefore = function () {
  if (window.__appleMusicInstalled) return;
  window.__appleMusicInstalled = true;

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
};

window.appleMusic.alterSnakeCode = function (code) {
  function inject(text, from, to) {
    if (text.indexOf(to) !== -1) return text;
    if (text.indexOf(from) === -1) {
      throw new Error("Apple Music: snake.js hook not found: " + from);
    }
    return text.replace(from, function () { return to; });
  }

  var next = inject(
    code,
    "a.Sh++;var h=d6E(a.settings);",
    "a.Sh++;window.__playAppleMusic&&window.__playAppleMusic(a.Sh);var h=d6E(a.settings);"
  );
  return inject(
    next,
    "c||(c=!0,g?L6E.G$c.play():",
    "c||(c=!0,g&&window.__playAppleMusic&&window.__playAppleMusic(\"golden\"),g?L6E.G$c.play():"
  );
};
