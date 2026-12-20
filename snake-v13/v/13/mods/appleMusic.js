// Apple Music mod: the first apple starts a continuous four-chord song with a mixed drum groove.
// Nothing plays until the first apple is eaten; later apples re-time the loop.
window.appleMusic = window.appleMusic || {};

window.appleMusic.runCodeBefore = function () {
  if (window.__appleMusicInstalled) return;
  window.__appleMusicInstalled = true;

  "use strict";

  var ctx = null;
  var master = null;
  var noise = null;

  // Am - F - C - G, one chord per 16-step loop.
  var chords = [
    { root: 110.00, third: 3 },
    { root: 87.31, third: 4 },
    { root: 130.81, third: 4 },
    { root: 98.00, third: 4 }
  ];

  // The drum groove plays from the first apple; every five apples after
  // that layers in one more melodic instrument.
  var instruments = ["drums", "bass", "lead", "chord"];
  var BEAT_MS = 320;
  var stepCount = 0;
  var appleCount = 0;
  var running = false;
  var timer = null;

  // 16 eighth-note steps per loop. Each instrument plays its own positions,
  // so the layers interlock into one beat instead of hitting together.
  var kickSteps = [0, 2, 4, 6, 8, 10, 12, 14];
  var snareSteps = [4, 12];
  var openHatStep = 14;
  var bassDegrees = { 0: 0, 4: 0, 6: 2, 9: 0, 12: 1, 13: 2 };
  var leadDegrees = { 2: 0, 7: 2, 10: 1, 14: 2 };
  var chordSteps = [0, 8, 14];

  function hits(list, index) {
    return list.indexOf(index) !== -1;
  }

  function audio() {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!ctx) {
      try {
        ctx = new Ctx();
        master = ctx.createGain();
        master.gain.value = 0.8;
        // Safety limiter only: catches stacked peaks, leaves normal beats untouched.
        if (ctx.createDynamicsCompressor) {
          var comp = ctx.createDynamicsCompressor();
          comp.threshold.value = -3;
          comp.knee.value = 0;
          comp.ratio.value = 20;
          comp.attack.value = 0.003;
          comp.release.value = 0.1;
          master.connect(comp);
          comp.connect(ctx.destination);
        } else {
          master.connect(ctx.destination);
        }
        var len = Math.floor(ctx.sampleRate * 0.3);
        noise = ctx.createBuffer(1, len, ctx.sampleRate);
        var data = noise.getChannelData(0);
        for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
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

  function envelope(gain, start, peak, attack, duration) {
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  }

  function tone(freq, start, duration, peak, type, cutoff) {
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(freq, start);
    envelope(gain, start, peak, 0.006, duration);
    if (cutoff) {
      var filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(cutoff, start);
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(master);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  function noiseHit(start, duration, peak, cutoff, filterType) {
    var src = ctx.createBufferSource();
    var filter = ctx.createBiquadFilter();
    var gain = ctx.createGain();
    src.buffer = noise;
    filter.type = filterType || "highpass";
    filter.frequency.setValueAtTime(cutoff, start);
    envelope(gain, start, peak, 0.003, duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(start);
    src.stop(start + duration + 0.02);
  }

  function kick(start) {
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(150, start);
    osc.frequency.exponentialRampToValueAtTime(45, start + 0.12);
    envelope(gain, start, 0.5, 0.005, 0.22);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + 0.24);
  }

  function snare(start) {
    noiseHit(start, 0.12, 0.28, 1800, "highpass");
    tone(180, start, 0.09, 0.12, "triangle");
  }

  function hat(start, open) {
    noiseHit(start, open ? 0.22 : 0.065, open ? 0.18 : 0.2, 7000, "highpass");
  }

  function interval(chord, degree) {
    return [0, chord.third, 7][degree] || 0;
  }

  function playInstrument(inst, index, chord, t) {
    switch (inst) {
      case "drums":
        if (hits(kickSteps, index)) kick(t);
        hat(t, index === openHatStep);
        if (hits(snareSteps, index)) snare(t);
        break;
      case "bass":
        if (index in bassDegrees) {
          tone(chord.root * Math.pow(2, interval(chord, bassDegrees[index]) / 12), t, 0.26, 0.3, "sawtooth", 520);
        }
        break;
      case "lead":
        if (index in leadDegrees) {
          tone(chord.root * 4 * Math.pow(2, interval(chord, leadDegrees[index]) / 12), t, 0.18, 0.26, "square", 3000);
        }
        break;
      case "chord":
        if (hits(chordSteps, index)) {
          tone(chord.root * 2, t, 0.34, 0.1, "sine");
          tone(chord.root * 2 * Math.pow(2, chord.third / 12), t, 0.34, 0.1, "sine");
          tone(chord.root * 2 * Math.pow(2, 7 / 12), t, 0.34, 0.1, "sine");
        }
        break;
    }
  }

  function playStep(stepNumber, appleNumber) {
    var n = Math.max(1, Number(stepNumber) || 1);
    var index = (n - 1) % 16;
    var chord = chords[Math.floor((n - 1) / 16) % chords.length];
    var a = Math.max(1, Number(appleNumber) || 1);
    var level = Math.min(instruments.length - 1, Math.floor((a - 1) / 5));
    var t = ctx.currentTime + 0.015;

    for (var i = 0; i <= level; i++) {
      playInstrument(instruments[i], index, chord, t);
    }
  }

  // Golden apples do not increment the score, so they get their own flourish.
  function golden(t) {
    [523.25, 659.25, 783.99, 1046.50, 1318.51].forEach(function (freq, i) {
      tone(freq, t + i * 0.05, 0.2, 0.18, "sine");
    });
  }

  // Keep the song going while no apples are being eaten.
  function schedule() {
    if (!running || !window.setTimeout || !window.clearTimeout) return;
    timer = window.setTimeout(function () {
      timer = null;
      if (!running) return;
      if (!ctx || ctx.state !== "running") {
        schedule();
        return;
      }
      stepCount++;
      playStep(stepCount, appleCount);
      schedule();
    }, BEAT_MS);
  }

  function retime() {
    if (!running) return;
    if (timer !== null) {
      try { window.clearTimeout(timer); } catch (err) {}
      timer = null;
    }
    schedule();
  }

  window.__playAppleMusic = function (count) {
    if (!audio()) return;
    if (count === "golden") {
      golden(ctx.currentTime + 0.015);
      return;
    }
    appleCount = Math.max(1, Number(count) || appleCount || 1);
    stepCount++;
    playStep(stepCount, appleCount);
    if (!running) {
      running = true;
      schedule();
    } else {
      retime();
    }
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

  // Silence the steering blip so the beat is the only movement sound.
  var quiet = inject(
    next,
    "T6E=function(a){switch(a.direction){case \"DOWN\":Q4E.DOWN.play();break;case \"UP\":Q4E.UP.play();break;case \"LEFT\":Q4E.LEFT.play();break;case \"RIGHT\":Q4E.RIGHT.play()}}",
    "T6E=function(a){}"
  );

  var hooked = inject(
    quiet,
    "c||(c=!0,g?L6E.G$c.play():",
    "c||(c=!0,g&&window.__playAppleMusic&&window.__playAppleMusic(\"golden\"),g?L6E.G$c.play():"
  );

  // Halve the game's default apple-eat beep so the beat sits in front of it.
  return inject(
    hooked,
    "Q4E.rWd.play()",
    "(Q4E.rWd.Ba&&(Q4E.rWd.Ba.gain.value=.5),Q4E.rWd.play())"
  );
};
