/* Sound for the film. The music starts as the page opens where the browser allows it; most
   browsers hold sound back until the viewer has clicked, tapped or pressed a key, so it then
   starts on the first of those, anywhere on the page (autostart, unlock). The score and the
   effects are recordings made for this site with ElevenLabs (listed in window.REEL_AUDIO). On
   the title the score plays its intro and keeps to its calm bars (the landing loop) until the
   film moves on; then it plays on. Explore moves it so that its drop lands on the first project
   (sync), and from then on the film times its moves to the music's beat (position). It plays
   well under full scale (VOLUME). If a file cannot be loaded, the same parts are synthesised here
   with the Web Audio API: a slow pad in D minor, a pulsing bass, a soft kick and a shimmering
   arpeggio that come in as the film moves into the projects, plus whooshes, impacts and ticks. */
(function () {
  'use strict';
  var AC = window.AudioContext || window.webkitAudioContext;
  var ctx = null, master, comp, out, verb, musicIn, musicFilter, mSend, padBus, sfxBus, sfxSoft, delay, noiseBuf, lfo;
  // How loud the site is (after the compressor): well under full scale, it plays under whatever
  // else is going on. The effects sit lower still, and softened, under the music.
  var VOLUME = 0.42;
  var on = false, level = 0.3, target = 0.3, timer = 0, nextT = 0, step = 0, files = null, score = null, scoreNode = null, scoreGain = null, ducked = false;
  var loading = null, raw = {}, got = {};
  // the score: where it started (audio time, offset) and whether it is in the landing loop
  var scoreT0 = 0, scoreAt = 0, looping = false, pending = false, armed = false;
  var BEAT = 0.6, LOOP = [2.4, 12.0];
  var BPM = 84, SIX = 60 / BPM / 4;
  var CHORDS = [[50, 53, 57, 64], [46, 50, 53, 57], [41, 48, 53, 57], [48, 52, 55, 62]];
  var ARP = [[62, 65, 69, 74], [62, 65, 70, 74], [60, 65, 69, 72], [60, 64, 67, 74]];
  var PATTERN = [0, 1, 2, 3, 2, 1, 3, 2];

  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function impulse(sec, decay) {
    var n = Math.round(ctx.sampleRate * sec), b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (var c = 0; c < 2; c++) {
      var d = b.getChannelData(c);
      for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay);
    }
    return b;
  }

  function build() {
    ctx = new AC();
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.008; comp.release.value = 0.3;
    master = ctx.createGain(); master.gain.value = 0;
    out = ctx.createGain(); out.gain.value = VOLUME;
    master.connect(comp); comp.connect(out); out.connect(ctx.destination);
    verb = ctx.createConvolver(); verb.buffer = impulse(3.4, 2.4);
    var verbOut = ctx.createGain(); verbOut.gain.value = 0.32; verb.connect(verbOut); verbOut.connect(master);

    musicIn = ctx.createGain(); musicIn.gain.value = 0.9;
    musicFilter = ctx.createBiquadFilter(); musicFilter.type = 'lowpass'; musicFilter.frequency.value = 800; musicFilter.Q.value = 0.6;
    musicIn.connect(musicFilter); musicFilter.connect(master);
    mSend = ctx.createGain(); mSend.gain.value = 0.45; musicFilter.connect(mSend); mSend.connect(verb);
    padBus = ctx.createBiquadFilter(); padBus.type = 'lowpass'; padBus.frequency.value = 900; padBus.Q.value = 0.8;
    padBus.connect(musicIn);
    lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    var lfoAmt = ctx.createGain(); lfoAmt.gain.value = 260; lfo.connect(lfoAmt); lfoAmt.connect(padBus.frequency); lfo.start();

    delay = ctx.createDelay(1.5); delay.delayTime.value = SIX * 3;
    var fb = ctx.createGain(); fb.gain.value = 0.36; delay.connect(fb); fb.connect(delay);
    var dWet = ctx.createGain(); dWet.gain.value = 0.5; delay.connect(dWet); dWet.connect(musicIn);

    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.5;
    sfxSoft = ctx.createBiquadFilter(); sfxSoft.type = 'lowpass'; sfxSoft.frequency.value = 5200; sfxSoft.Q.value = 0.5;
    sfxBus.connect(sfxSoft); sfxSoft.connect(master);
    var sSend = ctx.createGain(); sSend.gain.value = 0.3; sfxBus.connect(sSend); sSend.connect(verb);

    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    var nd = noiseBuf.getChannelData(0);
    for (var i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  }

  /* ---------- the synthesised score ---------- */
  function pad(notes, t, dur) {
    var g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 1.8);
    g.gain.setValueAtTime(0.05, t + dur - 0.3); g.gain.linearRampToValueAtTime(0, t + dur + 2.2);
    g.connect(padBus);
    notes.forEach(function (m) {
      [-8, 7].forEach(function (det) {
        var o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det + (Math.random() - 0.5) * 5;
        o.connect(g); o.start(t); o.stop(t + dur + 2.4);
      });
    });
    var s = ctx.createOscillator(), sg = ctx.createGain(); s.type = 'sine'; s.frequency.value = mtof(notes[0] - 12); sg.gain.value = 1.6;
    s.connect(sg); sg.connect(g); s.start(t); s.stop(t + dur + 2.4);
  }
  function bass(m, t, v) {
    var o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.value = mtof(m); f.type = 'lowpass'; f.frequency.setValueAtTime(380 + level * 500, t); f.frequency.exponentialRampToValueAtTime(120, t + 0.22);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2 * v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
    o.connect(f); f.connect(g); g.connect(musicIn); o.start(t); o.stop(t + 0.3);
  }
  function kick(t, v) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.22);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.55 * v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.45);
  }
  function pluck(m, t, v) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = mtof(m);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05 * v, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    o.connect(g); g.connect(musicIn); g.connect(delay); o.start(t); o.stop(t + 0.35);
  }
  function hat(t, v) {
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = 7000;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05 * v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    s.connect(f); f.connect(g); g.connect(musicIn); s.start(t, Math.random()); s.stop(t + 0.08);
  }

  function schedule() {
    level += (target - level) * 0.08;
    var t0 = ctx.currentTime;
    if (nextT < t0) nextT = t0 + 0.05;
    while (nextT < t0 + 0.15) {
      var bar = Math.floor(step / 16), ch = Math.floor(bar / 2) % 4, s = step % 32;
      if (s === 0) pad(CHORDS[ch], nextT, SIX * 32);
      if (level > 0.38 && step % 2 === 0) bass(CHORDS[ch][0] - 12, nextT, step % 4 === 0 ? 1 : 0.6);
      if (level > 0.5 && step % 8 === 0) kick(nextT, step % 16 === 0 ? 1 : 0.75);
      if (level > 0.62) pluck(ARP[ch][PATTERN[step % 8]] + (step % 16 > 11 ? 12 : 0), nextT, 0.6 + 0.4 * Math.random());
      if (level > 0.78 && step % 4 === 2) hat(nextT, 1);
      nextT += SIX; step++;
    }
    musicFilter.frequency.setTargetAtTime(500 + level * 2600, t0, 0.4);
  }

  /* ---------- effects ---------- */
  // (a negative offset waits that long instead)
  function play(buf, opts) {
    if (!buf) return false;
    var s = ctx.createBufferSource(), g = ctx.createGain(), off = opts.offset || 0, wait = opts.delay || 0;
    if (off < 0) { wait -= off; off = 0; }
    if (off >= buf.duration) return true;
    s.buffer = buf; s.playbackRate.value = opts.rate || 1; g.gain.value = opts.gain == null ? 1 : opts.gain;
    s.connect(g); g.connect(sfxBus); s.start(ctx.currentTime + wait, off);
    return true;
  }
  // Sound actually comes out (the browser has let the context run).
  function live() { return !!ctx && ctx.state === 'running'; }

  /* ---------- the first click, tap or key lets the sound out ---------- */
  function unlock(e) {
    if (e.type === 'keydown' && (e.ctrlKey || e.metaKey || e.altKey || /^(Tab|Escape|Shift|Control|Alt|Meta|CapsLock)$/.test(e.key))) return;
    if (!on) { disarm(); return; }
    if (!ctx) { API.enable(true); return; }
    if (live()) { disarm(); return; }
    ctx.resume().then(function () { if (live()) disarm(); }, function () { /* still held back */ });
  }
  function arm() {
    if (armed) return;
    armed = true;
    ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach(function (ev) { window.addEventListener(ev, unlock, true); });
  }
  function disarm() {
    if (!armed) return;
    armed = false;
    ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach(function (ev) { window.removeEventListener(ev, unlock, true); });
  }
  function stateChanged() {
    if (live() && pending && on && score && !scoreNode) startScore();
    if (API.onstate) API.onstate();
  }
  function noiseSweep(f0, f1, dur, gain, pan0, pan1) {
    var t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    s.buffer = noiseBuf; s.loop = true;
    f.type = 'bandpass'; f.Q.value = 0.9; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + dur * 0.65); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g);
    if (p) { p.pan.setValueAtTime(pan0, t); p.pan.linearRampToValueAtTime(pan1, t + dur); g.connect(p); p.connect(sfxBus); } else g.connect(sfxBus);
    s.start(t); s.stop(t + dur + 0.05);
  }

  var API = {
    supported: !!AC,
    get on() { return on; },
    // Turn sound on or off. Must be called from a click or key press the first time.
    enable: function (want) {
      if (!AC) return Promise.resolve(false);
      if (!ctx) { build(); ctx.onstatechange = stateChanged; }
      on = !!want;
      var t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(master.gain.value, t);
      if (on) {
        var p = ctx.resume();
        if (!live()) arm();
        master.gain.linearRampToValueAtTime(0.9, t + 0.8);
        loadFiles().then(function () {
          if (!on) return;
          if (score) { if (!scoreNode) startScore(); }
          else if (!timer) { nextT = ctx.currentTime + 0.1; timer = setInterval(schedule, 30); }
        });
        return p.then(function () { if (API.onstate) API.onstate(); return live(); }, function () { return false; });
      }
      pending = false;
      master.gain.linearRampToValueAtTime(0, t + 0.5);
      setTimeout(function () {
        if (on || !ctx) return;
        clearInterval(timer); timer = 0;
        if (scoreNode) { try { scoreNode.stop(); } catch (e) { /* already stopped */ } scoreNode = null; }
        ctx.suspend();
      }, 600);
      if (API.onstate) API.onstate();
      return Promise.resolve(false);
    },
    // Turn the music on as the page opens. Where the browser holds sound back, it starts on the
    // first click, tap or key press instead (the context is made then, if the browser says so
    // up front, to spare a warning).
    autostart: function () {
      if (!AC || on) return;
      var policy = navigator.getAutoplayPolicy ? navigator.getAutoplayPolicy('audiocontext') : '';
      if (policy === 'disallowed') { on = true; arm(); if (API.onstate) API.onstate(); return; }
      API.enable(true);
    },
    // On, but held back until the viewer clicks, taps or presses a key.
    get blocked() { return on && !live(); },
    // Where in the score the music is now (seconds; -1 while there is none). It is not corrected for
    // the output's delay, as the effects can't be: so they stay on the music's beat.
    get position() { return scoreNode && live() && !looping ? position(ctx.currentTime) : -1; },
    // Called when that changes (film.js shows a hint meanwhile).
    onstate: null,
    // film.js: true while the viewer is still on the title (the score keeps to its calm bars).
    landing: null,
    // The film has moved on from the title: the score plays on from the loop.
    release: function () {
      if (!scoreNode || !looping) return;
      var t = ctx.currentTime;
      scoreAt = position(t); scoreT0 = t; looping = false;
      scoreNode.loopStart = 0; scoreNode.loopEnd = 0;
    },
    // Move the score to where the film's clock says it should be, with a short crossfade that
    // keeps the beat. Returns how many seconds (within half a beat) the film should move its
    // clock on, to be in step with the music from here on.
    sync: function () {
      if (!scoreNode || !live() || typeof API.clock !== 'function') return 0;
      var t = ctx.currentTime, x = position(t), q = Math.max(0, API.clock() || 0), eps = 0;
      if (!looping && Math.abs(x - q) < 0.05) return 0;
      // (if it has only just started, nothing is lost by starting over exactly where the film is)
      if (scoreAt > 0 || t - scoreT0 > 1.2) { eps = ((x - q) % BEAT + BEAT) % BEAT; if (eps >= BEAT / 2) eps -= BEAT; }
      var old = scoreNode, og = scoreGain, f = 0.35;
      og.gain.cancelScheduledValues(t); og.gain.setValueAtTime(og.gain.value, t); og.gain.linearRampToValueAtTime(0, t + f);
      try { old.stop(t + f + 0.05); } catch (e) { /* already stopped */ }
      playFrom(q + eps, false, f);
      return eps;
    },
    // How much is going on in the film, 0 to 1: opens the filter and brings in the layers.
    intensity: function (x) {
      x = Math.max(0, Math.min(1, x));
      if (Math.abs(x - target) < 0.01) return;
      target = x;
      if (scoreNode && !ducked) musicFilter.frequency.setTargetAtTime(2400 + target * 17000, ctx.currentTime, 0.5);
    },
    whoosh: function (dir, k) {
      if (!on || !live()) return; k = k == null ? 1 : k;
      if (files && play(files.whoosh, { gain: 0.55 * k, rate: (dir < 0 ? 0.82 : 1) * (0.96 + Math.random() * 0.08) })) return;
      if (dir < 0) noiseSweep(2600, 300, 0.9, 0.32 * k, 0.6, -0.6); else noiseSweep(300, 2800, 1.0, 0.36 * k, -0.6, 0.6);
    },
    impact: function (k) {
      if (!on || !live()) return; k = k == null ? 1 : k;
      if (files && play(files.impact, { gain: 0.55 * k, rate: 0.97 + Math.random() * 0.06 })) return;
      var t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(78, t); o.frequency.exponentialRampToValueAtTime(34, t + 0.8);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.7 * k, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 1.2);
      noiseSweep(1800, 200, 0.35, 0.25 * k, 0, 0);
      [74, 81].forEach(function (m, i) {
        var s = ctx.createOscillator(), sg = ctx.createGain(); s.type = 'sine'; s.frequency.value = mtof(m);
        sg.gain.setValueAtTime(0.0001, t); sg.gain.exponentialRampToValueAtTime(0.05 * k, t + 0.02 + i * 0.04); sg.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
        s.connect(sg); sg.connect(verb); s.start(t); s.stop(t + 2.3);
      });
    },
    // opts.offset: start this many seconds into it (to keep its peak on a cut that was planned
    // before the recording was ready)
    riser: function (opts) {
      if (!on || !ctx) return;
      opts = opts || {};
      // (the first click is still letting the sound out: play it, that much further in, once it is)
      if (!live()) {
        var t0 = performance.now();
        ctx.resume().then(function () { if (live()) API.riser({ offset: (opts.offset || 0) + (performance.now() - t0) / 1000 }); }, function () {});
        return;
      }
      if (files && play(files.riser, { gain: 0.6, offset: opts.offset })) return;
      if ((opts.offset || 0) < 1.6) noiseSweep(200, 5000, 2.4 - (opts.offset || 0), 0.22, -0.3, 0.3);
    },
    // opts.gain and opts.rate: softer or higher ticks (the tech stack landing in its orbit)
    tick: function (opts) {
      if (!on || !live()) return;
      opts = opts || {};
      var k = opts.gain == null ? 1 : opts.gain / 0.5, rate = opts.rate || 1;
      if (files && play(files.tick, { gain: 0.5 * k, rate: rate * (0.95 + Math.random() * 0.1) })) return;
      var t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 2200 * rate; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06 * k, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.06);
    },
    // (a soft, low thump: a tap is common, so it must never grate)
    shock: function () {
      if (!on || !live()) return;
      var t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.3);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
      o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.45);
    },
    // Quieter and muffled while a case study is open.
    duck: function (d) {
      ducked = !!d;
      if (!ctx) return;
      musicIn.gain.setTargetAtTime(d ? 0.4 : 0.9, ctx.currentTime, 0.3);
      if (scoreNode) musicFilter.frequency.setTargetAtTime(d ? 1100 : 2400 + target * 17000, ctx.currentTime, 0.35);
    },
    // Resolves when the recordings are loaded (or given up on); with a name, when that one is.
    ready: function (k) { return (k && got[k]) || loading || Promise.resolve(); },
    // Download the recordings ahead of time (decoding waits until sound is turned on).
    prefetch: function () {
      var list = window.REEL_AUDIO;
      if (!list) return;
      Object.keys(list).forEach(function (k) {
        if (!raw[k]) raw[k] = fetch(list[k]).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
        raw[k].catch(function () { raw[k] = null; });
      });
    },
    // Where the film is, in seconds of the reel; set by film.js so the score can start in step.
    clock: null
  };

  // Load the recordings once (from the prefetched bytes when there are some). The short effects
  // are decoded first, the riser before all. Resolves when everything is ready, or after 5 s, or
  // on failure (the effects that did load are still used; anything missing is synthesised).
  function loadFiles() {
    var list = window.REEL_AUDIO;
    if (loading) return loading;
    if (!list) return (loading = Promise.resolve());
    files = {};
    var keys = Object.keys(list).sort(function (a, b) { return (a === 'riser' ? -2 : a === 'score' ? 1 : 0) - (b === 'riser' ? -2 : b === 'score' ? 1 : 0); });
    var jobs = keys.map(function (k) {
      var bytes = raw[k] || fetch(list[k]).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
      var job = bytes
        .then(function (b) { return new Promise(function (res, rej) { ctx.decodeAudioData(b, res, rej); }); })
        .then(function (buf) { files[k] = buf; if (k === 'score') score = buf; })
        .catch(function () { /* keep the synthesised version */ });
      got[k] = Promise.race([job, new Promise(function (r) { setTimeout(r, 5000); })]);
      return job;
    });
    loading = Promise.race([Promise.all(jobs), new Promise(function (r) { setTimeout(r, 5000); })]);
    return loading;
  }
  // Start the score (once the browser lets sound out): on the title from its beginning, into
  // the landing loop; anywhere else at the film's clock.
  function startScore() {
    if (!live()) { pending = true; return; }
    pending = false;
    var land = !!(API.landing && API.landing()), at = 0;
    if (!land && typeof API.clock === 'function') at = Math.max(0, API.clock() || 0);
    playFrom(at, land, at > 1 ? 1.5 : 0.2);
    musicFilter.frequency.setValueAtTime(2400 + target * 17000, ctx.currentTime);
    mSend.gain.setValueAtTime(0.06, ctx.currentTime);
  }
  function playFrom(at, land, fade) {
    var t = ctx.currentTime + 0.03;
    at = ((at + 0.03) % score.duration + score.duration) % score.duration;
    scoreNode = ctx.createBufferSource(); scoreNode.buffer = score; scoreNode.loop = true;
    if (land) { scoreNode.loopStart = LOOP[0]; scoreNode.loopEnd = LOOP[1]; }
    scoreGain = ctx.createGain();
    scoreGain.gain.setValueAtTime(0, t); scoreGain.gain.linearRampToValueAtTime(1, t + fade);
    scoreNode.connect(scoreGain); scoreGain.connect(musicIn); scoreNode.start(t, at);
    scoreT0 = t; scoreAt = at; looping = land;
  }
  // Where in the score the music is at audio time t.
  function position(t) {
    var x = scoreAt + Math.max(0, t - scoreT0);
    if (looping && x >= LOOP[1]) x = LOOP[0] + (x - LOOP[0]) % (LOOP[1] - LOOP[0]);
    return x % score.duration;
  }

  document.addEventListener('visibilitychange', function () {
    if (!ctx || !on) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });

  window.Sound = API;
})();
