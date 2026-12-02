/* sound.js: the reels' music and effects (Web Audio).

   Browsers only allow sound after the visitor's first tap, click or key press, so nothing
   plays before that (unlock). There are two kinds of music, both made for this site with
   ElevenLabs:
     the score   one file at 100 BPM; a reel without a track of its own starts it at its own
                 section, on a downbeat, so each reel has its own part of the music
     a track     an explainer's own song (story.js: music { src, at, bpm }), loaded when its
                 reel comes up; it loops with the reel, so the reel's cuts stay on its beats
   It plays softly (VOLUME), the effects lower still. The sound button mutes it, and that is
   remembered. */
(function () {
  'use strict';
  var W = window, AC = W.AudioContext || W.webkitAudioContext;
  var FILES = { score: 'assets/audio/score.mp3', whoosh: 'assets/audio/whoosh.mp3', impact: 'assets/audio/impact.mp3', tick: 'assets/audio/tick.mp3', riser: 'assets/audio/riser.mp3' };
  var VOLUME = 0.3, SFX = 0.32;
  // the score's sections: 32 beats (19.2 s) each after a 12 s intro; it loops over the sections
  var BEAT = 0.6, SECTION = 19.2, LOOP0 = 12.0, LOOP1 = 12.0 + 12 * 19.2;
  var ctx = null, out = null, music = null, sfx = null, buf = {}, loading = {}, fetched = null;
  var node = null, gain = null, startCtx = 0, startPos = 0, want = null;
  var muted = false;
  try { muted = W.localStorage.getItem('reels.muted') === '1'; } catch (e) { /* private mode */ }

  function build() {
    ctx = new AC();
    out = ctx.createDynamicsCompressor();
    out.threshold.value = -18; out.knee.value = 12; out.ratio.value = 3;
    var master = ctx.createGain(); master.gain.value = VOLUME;
    out.connect(master); master.connect(ctx.destination);
    music = ctx.createGain(); music.gain.value = 1; music.connect(out);
    var soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 5200;
    sfx = ctx.createGain(); sfx.gain.value = SFX; sfx.connect(soft); soft.connect(out);
  }
  // which buffer a piece of music plays from: the score, or a track by its file
  function key(tr) { return tr ? tr.src : 'score'; }
  // load one file (once); music that was asked for meanwhile starts when it arrives
  function load(k) {
    if (loading[k] || !ctx) return loading[k];
    loading[k] = fetch(FILES[k] || k).then(function (r) { if (!r.ok) throw new Error(k); return r.arrayBuffer(); })
      .then(function (a) { return new Promise(function (ok, no) { ctx.decodeAudioData(a, ok, no); }); })
      .then(function (b) {
        buf[k] = b;
        if (want && key(want.tr) === k && !node) API.play(want.pos + (performance.now() - want.at) / 1000, want.tr);
      }, function () { /* that sound stays silent */ });
    return loading[k];
  }
  function fetchAll() {
    if (!fetched) { fetched = true; Object.keys(FILES).forEach(load); }
    if (want && want.tr) load(key(want.tr));
  }
  // a position in the music, folded into the part that loops
  function fold(p, tr) {
    if (tr) { var a = tr.loop[0], b = tr.loop[1]; return p < b ? Math.max(0, p) : a + (p - a) % (b - a); }
    return p < LOOP1 ? Math.max(0, p) : LOOP0 + (p - LOOP0) % (LOOP1 - LOOP0);
  }

  var API = {
    supported: !!AC,
    get unlocked() { return !!ctx && ctx.state === 'running'; },
    get muted() { return muted; },
    // where reel i starts in the score: its own section, on a downbeat
    offset: function (i) { return LOOP0 + (((i % 12) + 12) % 12) * SECTION; },
    // call from a tap, click or key press
    unlock: function () {
      if (!AC) return;
      if (!ctx) build();
      if (ctx.state !== 'running') {
        var p = ctx.resume();
        // (music asked for before the browser allowed sound starts as soon as it does)
        if (p && p.then) p.then(function () { if (want && buf[key(want.tr)] && !node) API.play(want.pos + (performance.now() - want.at) / 1000, want.tr); }, function () { /* not allowed yet */ });
      }
      fetchAll();
    },
    // load a reel's track ahead of time (once sound is allowed)
    prefetch: function (tr) { if (tr && ctx) load(key(tr)); },
    setMuted: function (m) {
      muted = !!m;
      try { W.localStorage.setItem('reels.muted', muted ? '1' : '0'); } catch (e) { /* private mode */ }
      if (muted) API.stop(0.15);
    },
    // play from position pos (seconds) of the score, or of track tr ({ src, loop: [a, b] }),
    // crossfading from what was playing; music that is still loading starts when it arrives
    play: function (pos, tr) {
      API.stop(0.12);
      want = { pos: pos, at: performance.now(), tr: tr || null };
      var b = buf[key(tr)];
      if (!b) load(key(tr));
      if (!ctx || muted || ctx.state !== 'running' || !b) return false;
      var t = ctx.currentTime, p = fold(pos, tr);
      gain = ctx.createGain(); gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(1, t + 0.12);
      node = ctx.createBufferSource(); node.buffer = b; node.loop = true;
      node.loopStart = tr ? tr.loop[0] : LOOP0; node.loopEnd = tr ? Math.min(tr.loop[1], b.duration) : LOOP1;
      node.connect(gain); gain.connect(music);
      node.start(t, p);
      startCtx = t; startPos = pos;
      return true;
    },
    stop: function (fade) {
      want = null;
      if (!node) return;
      var t = ctx.currentTime, g = gain, n = node, f = fade == null ? 0.2 : fade;
      g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + f);
      try { n.stop(t + f + 0.02); } catch (e) { /* already stopped */ }
      node = null; gain = null;
    },
    // where the music is now, as a position like the one given to play (null when it is not
    // running); a reel reads its clock from this, so it stays on the beat
    position: function () { return node && ctx.state === 'running' ? startPos + ctx.currentTime - startCtx : null; },
    playing: function () { return !!node && ctx.state === 'running'; },
    fx: function (name, g, rate) {
      if (!ctx || muted || ctx.state !== 'running' || !buf[name]) return;
      var s = ctx.createBufferSource(), v = ctx.createGain();
      s.buffer = buf[name]; s.playbackRate.value = rate || 1; v.gain.value = g == null ? 0.6 : g;
      s.connect(v); v.connect(sfx); s.start();
    },
    suspend: function () { if (ctx && ctx.state === 'running') ctx.suspend(); },
    resume: function () { if (ctx && ctx.state === 'suspended') ctx.resume(); },
    BEAT: BEAT
  };
  W.Sound = API;
})();
