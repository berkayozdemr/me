/* The JobScanner explainer (see story.js). 124 beats, 74.4 seconds, on the score from 100.8 s:
   the problem over its quiet build, the drop on "So I brought them together" (115.2 s in the
   score), and the cuts after it on its bars (a bar every 4 beats from the drop, the big hits
   every 8).

     0  cover        the particles spell the name
     8  the problem  job sites searched one by one, by hand; jobs that filter you out; and help
                     that costs up to €50 a month (amber, then red)
    24  the corpus   on the drop: fifteen sources stream into one cloud of 200,000+ jobs; fifteen
                     formats into one job model; copies merged by meaning
    40  the filters  a funnel: a ring for each filter, and what is left at the bottom
    48  the ranking  the radar: a local model ranks the rest against your CV; two CVs, two lists
    56  the AI       a CV: Claude tailors it to the job, and every claim is checked; then help
                     with the application form's questions
    64  the price    the hard part: €0 to rank, €9.90 a month, and one server runs it all
    76  the stack    every tool, as chips
    80  architecture the particles draw the system, part by part
    88  one job      the camera follows one job through it
   108  who it's for students; a couple of them and friends use it
   116  end          back to the name

   Every number is JobScanner's own: the corpus and its sources, the dedupe thresholds, the
   ranking's overlap measurement (2026-09-10), the caps and the prices are from its repository
   and its planning records; the corpus size is Berkay's. */
(function () {
  'use strict';
  var Story = window.Story;
  if (!Story) return;

  // the system, as particles: [x, y, kind, step, name]; kinds 0 card, 1 orb, 2 hexagon,
  // 3 database, 4 person, 5 chart. Steps light up in order (the run's steps). The last link
  // lights up last: the corpus finds new companies in the links it reads, and they become sources.
  var ARCH = {
    seed: 412, sy: 1, gh: 1.1, box: [0.66, 0.74],
    nodes: [
      [0, 0.62, 0, 1, 'Sources'], [0, 0.34, 2, 2, 'Adapters'],
      [-0.36, 0.1, 3, 3, 'Corpus'], [0.36, 0.02, 2, 4, 'Filters'],
      [0, -0.22, 1, 5, 'Ranker'],
      [-0.36, -0.52, 1, 6, 'Claude'], [0.36, -0.52, 4, 7, 'You']
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [2, 0]],
    bend: [0, 0.14, 0, 0.14, -0.14, 0, 0.62],
    estep: [null, null, null, null, null, null, 8]
  };
  function num(lines, seed) {
    return function (N, Shapes, FONT) { return Shapes.text(N, lines, FONT, seed, { px: 220, edge: 0.32, stretch: 'expanded' }); };
  }
  function int(v) { return Math.round(v).toLocaleString('en-US'); }
  function lin(x) { return x; }
  var TILT_F = 0.32;

  Story.define('jobscanner', {
    word: ['JOB', 'SCANNER'],
    music: 100.8,
    shapes: {
      word: { reg: [180, 262, 152, 70] },
      boards: { gen: function (N, S) { return S.boards(N); }, fx: 46, reg: [180, 312, 98, 128], sway: 0.03 },
      pool: { gen: function (N, S) { return S.pool(N); }, fx: 47, reg: [170, 334, 124, 124], sway: 0.02, tilt: [0, 0.6] },
      funnel: { gen: function (N, S) { return S.funnel(N); }, fx: 48, reg: [176, 368, 128, 128], sway: 0.02, tilt: [0, TILT_F] },
      radar: { layer: 13, fx: 13, reg: [172, 336, 126, 126], sway: 0.03, tilt: [0, 0.62] },
      cv: { gen: function (N, S) { return S.cv(N); }, fx: 49, reg: [176, 350, 88, 114], sway: 0.05 },
      n0: { gen: num(['€0'], 98), fx: 1, reg: [170, 252, 124, 74] },
      n990: { gen: num(['€9.90'], 99), fx: 1, reg: [172, 252, 124, 70] },
      arch: { gen: function (N, S) { return S.pipe(N, ARCH); }, fx: 15, reg: [172, 330, 132, 176], box: ARCH.box, sway: 0.012, gain: 1.3 }
    },

    // the particles' film and the sounds, in beats
    plan: function (k) {
      k.seg(0, 3, 'scatter', 'word', 1);
      k.ev(0, 'whoosh', 0.5); k.ev(3, 'impact', 0.45, true); k.ev(7.3, 'whoosh', 0.4);
      // the problem: one site searched by hand, then one after another; the rejections; the strain
      k.seg(8, 2, 'word', 'boards', 0); k.ev(8, 'impact', 0.5, true);
      for (var i = 0; i < 14; i++) k.ev(12.3 + i * 0.24, 'tick', 0.2, false, 1.3 + i * 0.03);
      k.ev(16, 'whoosh', 0.45);
      [16.5, 17, 17.5, 18, 18.5, 19].forEach(function (b) { k.ev(b, 'tick', 0.3, false, 0.75); });
      [20, 21, 22, 23].forEach(function (b, j) { k.ev(b, 'impact', 0.45 + j * 0.08, true); });
      k.ev(21.25, 'riser', 0.75);
      // the drop: the corpus; how big it is, its sources, the copies
      k.seg(24, 2, 'boards', 'pool', 2); k.ev(24, 'impact', 1, true);
      k.ev(27.6, 'whoosh', 0.3); k.ev(28, 'impact', 0.45, true);
      [28.4, 28.6, 28.8].forEach(function (b) { k.ev(b, 'tick', 0.3, false, 1.4); });
      k.ev(32, 'impact', 0.5, true);
      for (var s = 0; s < 15; s++) k.ev(32.4 + s * 0.2, 'tick', 0.16, false, 1.2 + (s % 5) * 0.12);
      k.ev(36, 'impact', 0.55, true);
      [36.7, 37.2, 37.7, 38.2, 38.7].forEach(function (b) { k.ev(b, 'tick', 0.34, false, 1.8); });
      // the filters, ring after ring; then the list
      k.seg(40, 2, 'pool', 'funnel', 1); k.ev(39.6, 'whoosh', 0.45); k.ev(40, 'impact', 0.8, true);
      [41.1, 41.8, 42.5, 43.2, 43.9].forEach(function (b) { k.ev(b, 'tick', 0.4, false, 1.1); });
      k.ev(44, 'impact', 0.5, true);
      [45, 45.4, 45.8, 46.2, 46.6].forEach(function (b) { k.ev(b, 'tick', 0.28, false, 1.6); });
      // the ranking: the radar
      k.seg(48, 2, 'funnel', 'radar', 1); k.ev(47.6, 'whoosh', 0.45); k.ev(48, 'impact', 0.7, true);
      [49.4, 49.8, 50.2, 50.6].forEach(function (b) { k.ev(b, 'tick', 0.3, false, 1.5); });
      k.ev(52, 'impact', 0.55, true); [52.5, 52.8].forEach(function (b) { k.ev(b, 'tick', 0.4, false, 1.1); });
      // the AI: a CV tailored, then checked; the questions
      k.seg(56, 2, 'radar', 'cv', 1); k.ev(55.6, 'whoosh', 0.5); k.ev(56, 'impact', 0.95, true);
      k.ev(57, 'whoosh', 0.25);
      for (var c = 0; c < 10; c++) k.ev(58.7 + c * 0.29, 'tick', 0.2, false, 1.5 + c * 0.04);
      k.ev(60, 'impact', 0.5, true); [60.6, 61].forEach(function (b) { k.ev(b, 'tick', 0.4, false, 1.2); });
      // the price, one number a bar; then the corpus again, all of it on one server
      k.ev(63.5, 'whoosh', 0.5);
      k.seg(64, 1.4, 'cv', 'n0', 1); k.ev(64, 'impact', 0.85, true);
      k.seg(68, 1.4, 'n0', 'n990', 2); k.ev(67.5, 'whoosh', 0.35); k.ev(68, 'impact', 0.7, true);
      k.seg(72, 2, 'n990', 'pool', 1); k.ev(71.5, 'whoosh', 0.4); k.ev(72, 'impact', 0.85, true);
      // the stack, then the architecture
      k.seg(76, 1.6, 'pool', 'scatter', 1); k.ev(75.5, 'whoosh', 0.5); k.ev(76, 'impact', 0.5, true);
      [76.6, 77.2, 77.8, 78.4].forEach(function (b) { k.ev(b, 'tick', 0.3, false, 1.6); });
      k.seg(79.5, 2.5, 'scatter', 'arch', 2); k.ev(79.4, 'whoosh', 0.6); k.ev(80, 'impact', 0.85, true);
      [81.2, 81.8, 82.4, 83, 83.6, 84.2, 84.8, 85.8].forEach(function (b) { k.ev(b, 'tick', 0.4, false, 1.2); });
      // one job through it
      k.ev(87.5, 'whoosh', 0.4); k.ev(88, 'impact', 0.7, true);
      [91, 94, 97, 100, 103, 106].forEach(function (b) { k.ev(b, 'tick', 0.5, false, 1.1); k.ev(b - 0.2, 'whoosh', 0.18); });
      // who it's for: the radar again
      k.seg(108, 2, 'arch', 'radar', 1); k.ev(107.6, 'whoosh', 0.5); k.ev(108, 'impact', 0.7, true);
      k.ev(112, 'impact', 0.5, true); k.ev(112.3, 'riser', 0.45);
      // and back to the name
      k.seg(116, 3, 'radar', 'word', 1); k.ev(116, 'whoosh', 0.55); k.ev(117.25, 'riser', 0.6); k.ev(120, 'impact', 1, true);
      return 124;
    },

    // the particles' values at time t
    fx: function (t, o, h) {
      var B = h.B, b = t / B, keys = h.keys;
      if (b < 24) {
        // the windows: the first alone, then one after another; how fast they are searched; the strain
        o.u[0] = keys([[12.2 * B, 1], [15.6 * B, 15]], t, lin);
        o.u[1] = h.clamp((t - 9 * B) / (12 * B), 0, 1);
        o.u[3] = keys([[16.2 * B, 0], [17.2 * B, 0.42], [19.8 * B, 0.5], [23.2 * B, 1]], t);
      } else if (b < 40) {
        // (the windows, all in, as they burst into the corpus; then the streams run, and the copies go)
        o.u[0] = b < 26 ? 15 : 1;
        o.u[1] = keys([[36.4 * B, 0], [39 * B, 1]], t, lin);
      } else if (b < 50) {
        // (the corpus as it pours into the funnel: streams on, copies gone); the filters come on, then the list
        // (held through the move to the radar)
        o.u[0] = 1; o.u[1] = 1;
        o.u[2] = keys([[40.8 * B, 0], [44.4 * B, 5]], t, lin);
        o.u[3] = keys([[44.8 * B, 0], [46.8 * B, 1]], t, lin);
      } else if (b >= 56 && b < 66) {
        // the CV: its lines move into the job's order, then each one is checked (held through the move to €0)
        o.u[1] = keys([[56.9 * B, 0], [58.5 * B, 1]], t);
        o.u[2] = keys([[58.6 * B, 0], [61.6 * B, 1]], t, lin);
      } else if (b >= 70 && b < 78) {
        o.u[0] = 1; o.u[1] = 1;
      }
      // colour: the strain turns it all amber, then red, until the drop
      var m = b < 24 ? keys([[19.8 * B, 0], [21.6 * B, 0.5], [23 * B, 1]], t) : 0;
      if (m > 0) {
        var AMB = [1, 0.37, 0.02], RED = [1, 0.02, 0.045], RED2 = [1, 0.15, 0.04];
        if (m < 0.5) { o.c1 = h.mixc(h.c1, AMB, m * 2); o.c2 = h.mixc(h.c2, AMB, m * 2); }
        else { o.c1 = h.mixc(AMB, RED, (m - 0.5) * 2); o.c2 = h.mixc(AMB, RED2, (m - 0.5) * 2); }
      }
      // the strain: turbulence and colour fringes on every hit; darkness just before the drop
      var hits = [20, 21, 22, 23], ab = 0;
      hits.forEach(function (x) { var a = t - x * B; if (a >= 0) ab = Math.max(ab, Math.exp(-a * 5)); });
      if (b >= 20 && b < 24) { o.chaos = 0.12 + ab * 0.6; o.aberr = ab * 0.012; }
      o.bright = keys([[23.1 * B, 1], [23.75 * B, 0.2], [24 * B, 1.35], [25.5 * B, 1]], t);
      [24, 56, 80, 120].forEach(function (x) { var a = t - x * B; if (a >= 0 && a < 3) o.streak = Math.max(o.streak, 1.4 * Math.exp(-a * 1.8)); });
      // the system lights up part by part; then dims and lights again, one step at a time, as
      // one job goes through it
      var v = 0;
      if (b >= 80 && b < 87.6) [81.2, 81.8, 82.4, 83, 83.6, 84.2, 84.8, 85.8].forEach(function (x, i) { if (b >= x) v = i + h.inOut((t - x * B) / 0.55); });
      else if (b >= 87.6 && b < 88) v = 8 * (1 - h.clamp((t - 87.6 * B) / (0.35 * B), 0, 1));
      else if (b >= 88) [88, 91, 94, 97, 100, 103, 106].forEach(function (x, i) { if (b >= x) v = i + h.inOut((t - x * B) / 0.55); });
      o.pipe = v;
      // the camera: close on the first window, then back as the others open; slow pushes after
      var cam = [180, 320, 1, 0];
      if (b < 8) cam[2] = keys([[0, 1], [8 * B, 0.92]], t, h.smooth);
      else if (b < 24) {
        // (on the first window, a little left of the middle, clear of the buttons on the right)
        cam[0] = keys([[8.6 * B, 180], [10 * B, 186], [12.2 * B, 186], [15.2 * B, 180]], t, h.smooth);
        cam[1] = keys([[8.6 * B, 320], [10 * B, 312], [12.2 * B, 312], [15.2 * B, 316]], t, h.smooth);
        cam[2] = keys([[8 * B, 1], [10 * B, 0.26], [12.2 * B, 0.24], [15.2 * B, 0.98], [20 * B, 0.94], [23.4 * B, 0.84]], t, h.smooth);
      }
      else if (b < 40) { cam[1] = 334; cam[2] = keys([[24 * B, 1.1], [32 * B, 0.98], [40 * B, 0.92]], t, h.smooth); }
      else if (b < 48) { cam[1] = 352; cam[2] = keys([[40 * B, 1.06], [48 * B, 0.95]], t, h.smooth); }
      else if (b < 56) { cam[1] = 330; cam[2] = keys([[48 * B, 1.06], [56 * B, 0.94]], t, h.smooth); }
      else if (b < 64) { cam[1] = 340; cam[2] = keys([[56 * B, 1.05], [64 * B, 0.95]], t, h.smooth); }
      else if (b < 72) { var nb = 64 + Math.floor((b - 64) / 4) * 4; cam[2] = keys([[nb * B, 1.08], [(nb + 4) * B, 0.98]], t, h.smooth); }
      else if (b < 76) { cam[1] = 334; cam[2] = keys([[72 * B, 1.1], [76 * B, 0.96]], t, h.smooth); }
      else if (b < 88) cam[2] = b < 80 ? 1 : keys([[80 * B, 1.06], [87.6 * B, 0.96]], t, h.smooth);
      else if (b < 108) {
        // on each part as the job reaches it (each move takes 0.9 s from its step)
        var P = [[88, 172, 216, 0.66], [91, 172, 272, 0.66], [94, 122, 320, 0.68], [97, 222, 336, 0.68], [100, 172, 384, 0.66], [103, 122, 444, 0.66], [106, 222, 444, 0.66]];
        var K0 = [], K1 = [], K2 = [];
        P.forEach(function (q) { K0.push([q[0] * B, q[1]]); K1.push([q[0] * B, q[2]]); K2.push([q[0] * B, q[3]]); });
        var shift = function (K) { var out = []; K.forEach(function (p2, i) { if (i) out.push([p2[0], K[i - 1][1]]); out.push([p2[0] + 0.9, p2[1]]); }); return out; };
        cam[0] = keys(shift(K0), t); cam[1] = keys(shift(K1), t); cam[2] = keys(shift(K2), t);
        // (and back out to the whole system at the end)
        var back = h.clamp((t - 107 * B) / (1 * B), 0, 1);
        if (back > 0) { cam[0] = h.lerp(cam[0], 180, back); cam[1] = h.lerp(cam[1], 320, back); cam[2] = h.lerp(cam[2], 1, back); }
        cam[3] = Math.sin(t * 0.4) * 0.12 * (1 - back);
        o.blur = 0.006 * (1 - back) + 0.002 * back;
      }
      else if (b < 116) { cam[1] = 330; cam[2] = keys([[108 * B, 1.08], [116 * B, 0.9]], t, h.smooth); }
      else cam[2] = keys([[118 * B, 1.02], [124 * B, 0.94]], t, h.smooth);
      o.cam = cam;
      var ck = 0;
      if (b >= 12 && b < 24) ck = h.clamp((b - 12) / 0.6, 0, 1) * h.clamp((24 - b) / 0.4, 0, 1);
      else if (b >= 88 && b < 108) ck = h.clamp((b - 88) / 0.6, 0, 1) * h.clamp((108 - b) / 0.6, 0, 1);
      if (ck > 0) o.clear = [180, 121.6, 192, 51.2, ck];
    },

    // the drawing
    build: function (k) {
      var B = k.B, at = function (b) { return b * B; }, root = k.root, api = k.api, gl = api.gl;
      var c1 = k.story.c1, c2 = k.story.c2;
      function head(b, lines, outB, o) {
        o = o || {};
        var L = k.lines(o.parent || root, o.x == null ? 24 : o.x, o.y || 120, lines, o.cls || 'st-h', { lh: o.lh || 34, anchor: o.anchor });
        return k.rise(L, at(b), { out: outB == null ? null : at(outB), stagger: o.stagger });
      }
      // the kicker at the top left: a number, a line, a name
      function kicker(b, n, label, outB) {
        var g = k.g(root);
        var nt = k.text(g, 24, 84, n, 'st-m st-kn', { fill: k.url('acc') }), x0 = 24 + Math.round(k.width(nt)) + 8;
        var ln = k.line(g, x0, 80.6, x0 + 22, 80.6, { class: 'st-hair' });
        var lt = k.text(g, x0 + 30, 84, label, 'st-k');
        k.inn(nt, at(b), { x: -8 }); k.draw(ln, at(b) + 0.1, 0.7);
        k.tl.fromTo(lt, { opacity: 0, letterSpacing: k.reduce ? '0.22em' : '0.36em' }, { opacity: 1, letterSpacing: '0.22em', duration: 1.1, ease: 'expo.out' }, at(b) + 0.15);
        if (outB != null) k.out(g, at(outB), { y: -6 });
        return g;
      }
      // a label that stays pinned to a point of a particle picture
      var pinned = [];
      function pin(el, kind, x, y, dx, dy, from, to) { pinned.push({ el: el, kind: kind, x: x, y: y, dx: dx, dy: dy, from: from, to: to }); }
      var pp = [0, 0, 1];
      k.each(function (t) {
        for (var i = 0; i < pinned.length; i++) {
          var q = pinned[i];
          if (t < q.from || t > q.to) continue;
          api.project(q.kind, q.x, q.y, pp);
          q.el.setAttribute('transform', 'translate(' + (pp[0] + q.dx).toFixed(1) + ' ' + (pp[1] + q.dy).toFixed(1) + ')');
        }
      });
      // a camera shake for the HUD on the strain's hits
      var shakeAt = [20, 21, 22, 23].map(at);
      k.each(function (t) {
        var a = 0;
        shakeAt.forEach(function (x, i) { var age = t - x; if (age >= 0 && age < 0.6) a = Math.max(a, (1 - age / 0.6) * (3 + i * 1.5)); });
        if (k.reduce) a = 0;
        if (!a && root.__a === 0) return;
        root.__a = a;
        var j = Math.floor(t * 40);
        root.setAttribute('transform', a ? 'translate(' + ((k.hash(j, 3) - 0.5) * a).toFixed(2) + ' ' + ((k.hash(j, 4) - 0.5) * a).toFixed(2) + ')' : '');
      });
      // a HUD row: a label on the left and a value on the right
      function row(parent, y, label, cls) {
        k.text(parent, 24, y, label, 'st-m st-dim');
        return k.text(parent, 288, y, '', 'st-m ' + (cls || 'st-w'), { 'text-anchor': 'end' });
      }
      // HUD bars: [label, value, share of the full bar, how the value reads]
      function bars(parent, y0, rows, b0) {
        rows.forEach(function (q, i) {
          var y = y0 + i * 22;
          k.text(parent, 24, y, q[0], 'st-m st-dim');
          k.rect(parent, 124, y - 6, 120, 4, 2, { class: 'st-track' });
          var bar = k.rect(parent, 124, y - 6, 1, 4, 2, { fill: q[4] || k.url('acc') });
          var n = k.text(parent, 288, y, '', 'st-m st-w', { 'text-anchor': 'end' });
          k.count(n, at(b0) + i * 0.3, 1.2, 0, q[1], q[3]);
          k.tl.fromTo(bar, { attr: { width: 1 } }, { attr: { width: Math.max(4, 120 * q[2]) }, duration: 1.2, ease: 'expo.out', immediateRender: false }, at(b0) + i * 0.3);
        });
      }

      /* ---------- 0: the cover ---------- */
      kicker(0.3, 'CASE 02', 'My own product · 2026', 7.4);
      if (!gl) head(0.4, ['JOB', 'SCANNER'], 7.4, { cls: 'st-name', x: 180, y: 240, lh: 54, anchor: 'middle' });
      var cs = head(3.2, ['AI job search, *made for students.*'], 7.3, { cls: 'st-sub', x: 180, y: 372, lh: 24, anchor: 'middle' });
      k.shine(cs.items[0], at(4.4), 1.1);

      /* ---------- 8: the problem ---------- */
      kicker(8, '01', 'The problem', 23.5);
      head(8, ['Job hunting means', '*site after site.*'], 11.6);
      head(8.3, ['LinkedIn, job boards, career pages.'], 11.6, { cls: 'st-b', y: 190, lh: 18 });
      head(12, ['Each one searched', '_by hand._'], 15.6);
      // the windows open one by one, and nothing found that fits yet
      var hand = k.scene(at(11.8), at(16.2));
      k.text(hand, 24, 476, 'SEARCHING BY HAND', 'st-m st-dim');
      var tabs = k.text(hand, 288, 476, '', 'st-m st-hot', { 'text-anchor': 'end' });
      k.rect(hand, 24, 485, 264, 1, 0.5, { class: 'st-track' });
      k.text(hand, 24, 504, 'SITES OPEN', 'st-m st-dim');
      var open = k.text(hand, 288, 504, '', 'st-m st-w', { 'text-anchor': 'end' });
      k.inn(hand, at(12), { y: 8, dur: 0.5 });
      k.out(hand, at(15.9), { y: 6, dur: 0.3 });
      k.each(function (t) {
        if (t < at(11.8) || t > at(16.2)) return;
        var n = Math.max(1, Math.min(15, Math.round(1 + (t - at(12.2)) / (0.24 * B))));
        var s = n + ' OF 15', f = 'FOUND ' + (n > 9 ? 1 : 0);
        if (open.textContent !== s) open.textContent = s;
        if (tabs.textContent !== f) tabs.textContent = f;
      });
      head(16, ['And many of them', '_filter you out._'], 19.6);
      // the applications, turned down for the reasons JobScanner's filters check before you apply
      var nope = k.scene(at(16.2), at(20));
      var nopes = [0, 1, 2].map(function (i) { return k.text(nope, 24, 482 + i * 16, '', 'st-m ' + (i ? 'st-dim' : 'st-w')); });
      k.text(nope, 24, 460, 'YOUR APPLICATIONS', 'st-m st-dim');
      k.inn(nope, at(16.4), { y: 8, dur: 0.5 });
      k.out(nope, at(19.7), { y: 6, dur: 0.3 });
      var NOPE = ['NEEDS FLUENT GERMAN', 'SENIOR ROLE ONLY', 'NO VISA SPONSORSHIP', 'ALREADY CLOSED', 'ONSITE, IN ANOTHER CITY', 'DRIVING LICENCE NEEDED'];
      k.each(function (t) {
        if (t < at(16.2) || t > at(20)) return;
        var n = Math.floor((t - at(16.5)) / (0.5 * B));
        for (var i = 0; i < 3; i++) {
          var j = n - i, s = j >= 0 && j < NOPE.length ? '✕  APPLICATION ' + (j + 1) + ' · ' + NOPE[j] : '';
          if (nopes[i].textContent !== s) nopes[i].textContent = s;
        }
      });
      var cost = head(20, ['Help costs up to', '_€50 a month._'], 23.4);
      k.glitch(cost.items[1], shakeAt, 0.45);
      k.glitch(cost.items[0], [at(20), at(22)], 0.3);

      /* ---------- 24: the corpus ---------- */
      k.flash(at(24), 1);
      kicker(24, '02', 'The corpus', 39.6);
      var sb = head(24.15, ['So I brought', '*them together.*'], 27.6, { cls: 'st-h st-xl', y: 126, lh: 42 });
      k.shine(sb.items[1], at(25), 1);
      head(25, ['15 job boards and hiring systems, in one place.'], 27.5, { cls: 'st-s', y: 196, lh: 16 });
      // how big it is
      head(28, ['*200,000+*', 'open jobs.'], 31.6);
      head(28.3, ['From 10,000+ companies.', 'Read again all day.'], 31.6, { cls: 'st-b', y: 192, lh: 18 });
      var src = k.scene(at(28), at(32));
      [['JOB BOARDS AND HIRING SYSTEMS', 15, function (v) { return int(v); }], ['COMPANIES', 10000, function (v, done) { return int(v) + (done ? '+' : ''); }],
        ['OPEN JOBS', 200000, function (v, done) { return int(v) + (done ? '+' : ''); }]].forEach(function (q, i) {
        var n = row(src, 476 + i * 18, q[0]);
        k.count(n, at(28.3) + i * 0.2, 1, 0, q[1], q[2]);
      });
      k.inn(src, at(28.2), { y: 6, dur: 0.5 });
      // every source has its own format: their names, one after another
      head(32, ['Every site has', '*its own format.*'], 35.6);
      head(32.3, ['15 adapters turn them into one job model.'], 35.6, { cls: 'st-b', y: 190, lh: 18 });
      var names = k.scene(at(32), at(36));
      ['GREENHOUSE', 'RECRUITEE', 'LEVER', 'SMARTRECRUITERS', 'ARBEITNOW', 'ASHBY', 'SUCCESSFACTORS', 'CAREER PAGES', 'WORKDAY',
        'BUNDESAGENTUR', 'KARIYER.NET', 'PERSONIO', 'JOBTECH · SWEDEN', 'NAV · NORWAY', 'WORKABLE'].forEach(function (nm, i) {
        var tx = k.text(names, [24, 140, 232][i % 3], 444 + Math.floor(i / 3) * 16, nm, 'st-m ' + (i % 4 ? 'st-dim' : 'st-w'));
        k.inn(tx, at(32.4) + i * 0.2 * B, { y: 5, dur: 0.4 });
      });
      k.out(names, at(35.7), { y: 6, dur: 0.3 });
      // the same job twice, kept once
      head(36, ['Copies merged', 'by *meaning.*'], 39.6);
      head(36.3, ['A multilingual AI model spots the same job twice.'], 39.6, { cls: 'st-s', y: 186, lh: 16 });
      var dup = k.scene(at(36), at(40));
      row(dup, 476, 'TITLES ALIKE').textContent = '≥ 0.96';
      row(dup, 494, 'TEXTS ALIKE').textContent = '≥ 0.98';
      row(dup, 512, 'THE SAME JOB', 'st-acc-t').textContent = 'KEPT ONCE';
      k.inn(dup, at(36.5), { y: 6, dur: 0.5 });
      k.out(dup, at(39.6), { y: 6, dur: 0.3 });

      /* ---------- 40: the filters ---------- */
      kicker(40, '03', 'The filters', 47.6);
      head(40.1, ['Then it filters', '*for you.*'], 43.6);
      head(40.4, ['Your level, your languages, your visa, your city.'], 43.6, { cls: 'st-s', y: 186, lh: 16 });
      // each ring's filter, pinned beside it as it comes on (the funnel leans back a little)
      var fl = k.scene(at(40.6), at(47.9));
      ['TOO OLD', 'TOO FAR', 'WRONG LEVEL', 'LANGUAGE LEVEL', 'NO VISA FOR YOU'].forEach(function (nm, i) {
        var y = 0.72 - i * 0.26, R = 0.12 + (y + 0.5) / 1.45 * 0.68;
        var g = k.g(fl), gi = k.g(g);
        k.text(gi, 0, 0, nm, 'st-m st-w', { 'text-anchor': 'end' });
        k.text(gi, 0, 11, '✕ OUT', 'st-m st-hot st-tiny', { 'text-anchor': 'end' });
        pin(g, 'funnel', -R - 0.07, y * Math.cos(TILT_F), 0, 2, at(40.6), at(48));
        k.inn(gi, at(41.1 + i * 0.7), { x: 8, dur: 0.5 });
      });
      var ls = k.g(fl), lsi = k.g(ls);
      k.text(lsi, 0, 0, 'YOUR LIST', 'st-m st-acc-t');
      pin(ls, 'funnel', 0.36, -0.7 * Math.cos(TILT_F), 0, 0, at(40.6), at(48));
      k.inn(lsi, at(45), { x: -6, dur: 0.5 });
      head(44, ['Jobs that would', '_filter you out_'], 47.6);
      head(44.3, ['never even reach your list.'], 47.6, { cls: 'st-b', y: 190, lh: 18 });

      /* ---------- 48: the ranking ---------- */
      kicker(48, '04', 'The ranking', 55.6);
      head(48.1, ['It *ranks* the rest', 'against your CV.'], 51.6);
      head(48.4, ['A local AI model reads both. No API call, no cost.'], 51.6, { cls: 'st-s', y: 186, lh: 16 });
      var rk = k.scene(at(48.6), at(52));
      k.text(rk, 24, 464, 'YOUR LIST, BEST MATCH FIRST', 'st-m st-dim');
      [1, 0.82, 0.66, 0.5].forEach(function (w, i) {
        var y = 482 + i * 15, g = k.g(rk);
        k.text(g, 24, y, '#' + (i + 1), 'st-m ' + (i ? 'st-dim' : 'st-acc-t'));
        k.rect(g, 52, y - 6, 236, 4, 2, { class: 'st-track' });
        var bar = k.rect(g, 52, y - 6, 1, 4, 2, { fill: k.url('acc') });
        k.tl.fromTo(bar, { attr: { width: 1 } }, { attr: { width: 236 * w } , duration: 1, ease: 'expo.out', immediateRender: false }, at(49.4 + i * 0.4));
        k.inn(g, at(49.3 + i * 0.4), { x: -6, dur: 0.4 });
      });
      k.out(rk, at(51.7), { y: 6, dur: 0.3 });
      head(52, ['Two CVs,', '*two lists.*'], 55.6);
      head(52.3, ['Before ranking, their lists were 96% the same.', 'After it: 10%.'], 55.6, { cls: 'st-s', y: 186, lh: 16 });
      var two = k.scene(at(52.2), at(56));
      k.text(two, 24, 462, 'THE SAME JOBS IN BOTH LISTS', 'st-m st-dim');
      bars(two, 484, [['BEFORE', 95.9, 0.959, function (v) { return Math.round(v) + '%'; }, '#94a3b8'], ['AFTER', 10, 0.1, function (v) { return Math.round(v) + '%'; }]], 52.5);
      k.inn(two, at(52.4), { y: 6, dur: 0.5 });
      k.out(two, at(55.6), { y: 6, dur: 0.3 });

      /* ---------- 56: the AI ---------- */
      k.flash(at(56), 0.9);
      kicker(56, '05', 'The AI', 63.6);
      head(56.1, ['*Claude* tailors', 'your CV, per job.'], 59.6);
      head(56.4, ['Your own lines, in the order the job cares about.'], 59.6, { cls: 'st-s', y: 186, lh: 16 });
      var chk = k.scene(at(58.5), at(60.2));
      var c1r = k.g(chk); k.icon(c1r, 'check', 24, 494, 13, { style: 'stroke:' + c1 }); k.text(c1r, 44, 504, 'EVERY CLAIM CHECKED AGAINST YOUR CV', 'st-m st-w');
      var c2r = k.g(chk); k.text(c2r, 44, 520, 'A DRAFT THAT FAILS IS NEVER SHOWN', 'st-m st-dim');
      k.inn(c1r, at(58.7), { x: -6, dur: 0.5 }); k.inn(c2r, at(59.1), { x: -6, dur: 0.5 });
      k.out(chk, at(59.9), { y: 6, dur: 0.3 });
      head(60, ['And it coaches', 'your *answers.*'], 63.6);
      head(60.3, ['For the application form’s questions.'], 63.6, { cls: 'st-b', y: 190, lh: 18 });
      var qa = k.scene(at(60.3), at(64));
      var cx = 24;
      [['Write one for this job', c1], ['Check my answer', c2]].forEach(function (q, i) {
        var ch = k.chip(qa, cx, 512, q[0], { dot: q[1] });
        k.pop(ch.g, at(60.6) + i * 0.4 * B, (cx + ch.w / 2) + ' 512');
        cx += ch.w + 8;
      });
      k.out(qa, at(63.6), { y: 6, dur: 0.3 });

      /* ---------- 64: the price ---------- */
      k.flash(at(64), 0.85);
      kicker(64, '06', 'The hard part', 75.6);
      head(64.1, ['Keeping it', '*cheap.*'], 71.6);
      function result(b, big, label, sub) {
        var g = k.scene(at(b), at(b + 4) - 0.03);
        if (!gl) { var n = k.text(g, 180, 280, big, 'st-num', { 'text-anchor': 'middle' }); k.pop(n, at(b), '180 250', { from: 1.4, ease: 'expo.out' }); }
        head(b + 0.25, [].concat(label), b + 3.55, { parent: g, cls: 'st-h2', y: 362, lh: 25 });
        if (sub) head(b + 0.5, [sub], b + 3.6, { parent: g, cls: 'st-s', y: 384, lh: 16 });
        return g;
      }
      // €0 to rank: a local model; Claude only when asked, and capped
      var r1 = result(64, '€0', 'to rank your jobs', 'A local AI model does it, on my own server.');
      row(r1, 430, 'CLAUDE RUNS').textContent = 'ONLY WHEN YOU ASK';
      row(r1, 448, 'PREPARATIONS').textContent = 'UP TO 25 A MONTH';
      row(r1, 466, 'THE WHOLE SITE').textContent = 'A CEILING EACH DAY';
      // €9.90 a month, against up to €50
      var r2 = result(68, '€9.90', 'a month', 'Similar tools charge up to €50.');
      bars(r2, 432, [['JOBSCANNER', 9.9, 0.198, function (v) { return '€' + v.toFixed(2); }], ['SIMILAR TOOLS', 50, 1, function (v) { return '≤ €' + Math.round(v); }, '#94a3b8']], 68.5);
      // the corpus again: all of it on one server
      var r3 = k.scene(at(72), at(76) - 0.03);
      head(72.25, ['*One* server', 'runs all of it.'], 75.5, { parent: r3 });
      head(73, ['9,000+ automated tests keep it running.'], 75.5, { parent: r3, cls: 'st-s', y: 522, lh: 16 });
      var ok = k.g(r3);
      k.text(ok, 24, 503, 'ALL 15 SOURCES RUNNING', 'st-m st-acc-t');
      k.inn(ok, at(74), { x: -6 });

      /* ---------- 76: the stack ---------- */
      kicker(76, '07', 'The stack', 79.8);
      head(76, ['Built with'], 79.4);
      var stk = k.scene(at(76), at(80.2)), tools = ['Python', 'FastAPI', 'SQLite', 'Claude API', 'OpenAI API', 'Multilingual E5', 'ONNX Runtime', 'Jinja', 'APScheduler', 'pypdf', 'Chrome extension', 'Caddy', 'Sentry'];
      var dotc = ['#38bdf8', '#34d399', '#94a3b8', c1, '#94a3b8', c2, c2, '#a78bfa', '#38bdf8', '#94a3b8', '#f59e0b', '#34d399', '#a78bfa'];
      var sx = 24, sy = 176;
      tools.forEach(function (name, j) {
        var c = k.chip(stk, 0, 0, name, { dot: dotc[j] }), maxX = sy > 300 ? 288 : 336;
        if (sx + c.w > maxX) { sx = 24; sy += 36; }
        c.g.setAttribute('transform', 'translate(' + sx + ' ' + sy + ')');
        var ox = sx + c.w / 2;
        sx += c.w + 8;
        k.tl.fromTo(c.g, { opacity: 0, scale: k.reduce ? 1 : 1.9, svgOrigin: ox + ' ' + sy }, { opacity: 1, scale: 1, svgOrigin: ox + ' ' + sy, duration: 0.7, ease: 'expo.out' }, at(76.4) + j * 0.09);
        k.tl.to(c.g, { opacity: 0, scale: k.reduce ? 1 : 0.6, svgOrigin: ox + ' ' + sy, duration: 0.4, ease: 'power2.in' }, at(79.3) + j * 0.02);
      });
      head(77.5, ['A poller and a web app share', 'one SQLite database.'], 79.4, { cls: 'st-s', y: sy + 40, lh: 16, stagger: 0.06 });

      /* ---------- 80: the architecture, and one job through it ---------- */
      kicker(80, '08', 'The architecture', 87.6);
      head(80, ['How it fits together.'], 87.4, { cls: 'st-h st-h-m', y: 122, lh: 30 });
      head(85, ['It finds new companies in the links it reads.'], 87.4, { cls: 'st-s', y: 146, lh: 16 });
      // [node, name, what, where the label goes (l left, b below, r below and right-aligned, a above and
      // right-aligned), when it lights]
      var NODE = [
        [ARCH.nodes[0], '15 sources', 'boards, hiring systems', 'l', 81.2], [ARCH.nodes[1], 'Adapters', 'one job model', 'l', 81.8],
        [ARCH.nodes[2], 'Corpus', 'SQLite · 200,000+ jobs', 'b', 82.4], [ARCH.nodes[3], 'Filters', 'level · language · visa', 'a', 83],
        [ARCH.nodes[4], 'Ranker', 'a local model · your CV', 'l', 83.6], [ARCH.nodes[5], 'Claude', 'CV · letter · answers', 'b', 84.2],
        [ARCH.nodes[6], 'You', 'review · submit', 'r', 84.8]
      ];
      var arc = k.scene(at(80), at(108.4));
      NODE.forEach(function (n) {
        var g = k.g(arc), gi = k.g(g), side = n[3], anc = side === 'b' ? 'middle' : 'end';
        k.text(gi, 0, 0, n[1], 'st-lab', { 'text-anchor': anc });
        k.text(gi, 0, 13, n[2], 'st-m st-dim st-tiny', { 'text-anchor': anc });
        pin(g, 'arch', n[0][0], n[0][1], 0, 0, at(80), at(108.4));
        g.__dx = side === 'l' ? -1 : 0; g.__rx = side === 'r' || side === 'a' ? 1 : 0; g.__up = side === 'a'; g.__r = n[0][2] === 1 ? 0.13 : 0.105; g.__anc = anc;
        k.inn(gi, at(n[4]) + 0.15, { dur: 0.6, x: side === 'l' ? 10 : 0, y: side === 'l' ? 0 : -6 });
      });
      // the loop: new companies, back to the sources
      var lp = k.g(arc), lpi = k.g(lp);
      k.text(lpi, 0, 0, 'NEW COMPANIES', 'st-m st-acc-t', { 'text-anchor': 'middle' });
      pin(lp, 'arch', -0.5, 0.44, 0, 0, at(80), at(108.4)); lp.__anc = 'middle';
      k.inn(lpi, at(85.8) + 0.2, { dur: 0.5 });
      k.each(function (t) {
        if (t < at(80) || t > at(108.4)) return;
        [].slice.call(arc.children).forEach(function (g) {
          if (g.__dx == null) return;
          var tr = g.getAttribute('transform'); if (!tr) return;
          var mm = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(tr); if (!mm) return;
          api.project('arch', 0.1, 0, pp); var unit = pp[2];
          var x = +mm[1] + g.__dx * (g.__r * unit + 9) + g.__rx * g.__r * unit, y = +mm[2] + (g.__dx ? 4 : g.__up ? -(g.__r * unit + 20) : g.__r * unit + 14);
          g.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
        });
        // (during the run, a label that leaves the picture fades out: up into the step's headline,
        // down into the caption, or off either side)
        [].slice.call(arc.children).forEach(function (g) {
          var tr = g.getAttribute('transform'), mm = tr && /translate\(([-\d.]+) ([-\d.]+)\)/.exec(tr), op = 1;
          if (t >= at(88) && mm) {
            if (!g.__w) [].slice.call(g.querySelectorAll('text')).forEach(function (tx) { g.__w = Math.max(g.__w || 0, tx.getComputedTextLength()); });
            var x = +mm[1], y = +mm[2], w = g.__w || 0, lx = g.__anc === 'end' ? x - w : x - w / 2;
            op = k.clamp((y - 178) / 26, 0, 1) * k.clamp((500 - y - 13) / 20, 0, 1) * k.clamp((lx - 4) / 14, 0, 1) * k.clamp((296 - lx - w) / 14, 0, 1);
          }
          if (g.__op !== op) { g.style.opacity = op; g.__op = op; }
        });
      });
      kicker(88, '09', 'One job, end to end', 107.6);
      var STEPS = [
        ['Collect', 'Read from the company’s own hiring system.'], ['Clean', 'One job model, whatever the site.'],
        ['Store', 'Kept once, however many sites post it.'], ['Filter', 'Too old, too far, the wrong level: out.'],
        ['Rank', 'A local model matches it to your CV.'], ['Prepare', 'Claude tailors your CV and your letter.'],
        ['Apply', 'You check it and press submit.']
      ];
      var rail = k.scene(at(88), at(107.8));
      var segs = STEPS.map(function (s2, j) { return k.rect(rail, 24 + j * 38.6, 96, 34.6, 2.5, 1.25, { class: 'st-seg' }); });
      k.inn(rail, at(88), { dur: 0.4 });
      k.each(function (t) {
        if (t < at(88) || t > at(108)) return;
        var curStep = Math.floor((t / B - 88) / 3);
        segs.forEach(function (sg, j) { var c = j < curStep ? 'st-seg past' : j === curStep ? 'st-seg cur' : 'st-seg'; if (sg.getAttribute('class') !== c) sg.setAttribute('class', c); });
      });
      STEPS.forEach(function (s2, j) {
        var b0 = 88 + j * 3, b1 = j < 6 ? b0 + 2.45 : 107.6;
        head(b0 + 0.08, ['*0' + (j + 1) + '* ' + s2[0]], b1, { cls: 'st-h', y: 136, lh: 34 });
        head(b0 + 0.22, [s2[1]], b1, { cls: 'st-b', y: 160, lh: 18 });
      });
      // a ring that locks on to the part the job is in
      var NX = ARCH.nodes, ON = [0, 1, 2, 3, 4, 5, 6];
      var ring = k.g(root), rg1 = k.circle(ring, 0, 0, 20, { class: 'st-ring' }), rg2 = k.circle(ring, 0, 0, 26, { class: 'st-ring2' });
      k.tl.set(ring, { opacity: 0 }, 0);
      k.inn(ring, at(88.2), { dur: 0.4 }); k.out(ring, at(107.2));
      var pa = [0, 0, 1], pb = [0, 0, 1];
      k.each(function (t) {
        if (t < at(88) || t > at(108)) return;
        var j = Math.min(6, Math.floor((t / B - 88) / 3)), u = k.inOut((t - at(88 + j * 3)) / 0.9);
        var A = NX[ON[Math.max(0, j - 1)]], Bn = NX[ON[j]];
        api.project('arch', Bn[0], Bn[1], pb);
        api.project('arch', A[0], A[1], pa);
        var x = j ? k.lerp(pa[0], pb[0], u) : pb[0], y = j ? k.lerp(pa[1], pb[1], u) : pb[1], R = (Bn[2] === 1 ? 0.15 : 0.12) * pb[2];
        ring.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
        rg1.setAttribute('r', R.toFixed(1)); rg2.setAttribute('r', (R + 6 + 2 * Math.sin(t * 5)).toFixed(1));
        rg2.style.strokeDashoffset = (-t * 30).toFixed(1);
      });

      /* ---------- 108: who it's for ---------- */
      kicker(108, '10', 'Who it’s for', 115.6);
      head(108.15, ['Built for', '*students.*'], 111.6);
      head(108.5, ['Find a job, shape a CV, practise the questions.'], 111.6, { cls: 'st-s', y: 186, lh: 16 });
      head(112, ['It’s public, and', '*students use it.*'], 115.6);
      head(112.4, ['A couple of students and friends, so far.'], 115.6, { cls: 'st-b', y: 190, lh: 18 });

      /* ---------- 116: the end ---------- */
      kicker(117.6, 'CASE 02', 'My own product · 2026', 123.6);
      if (!gl) head(117.8, ['JOB', 'SCANNER'], 123.6, { cls: 'st-name', x: 180, y: 240, lh: 54, anchor: 'middle' });
      k.flash(at(120), 0.9);
      var hm = head(120.2, ['200,000+ jobs in.', '*Yours on top.*'], 123.5, { cls: 'st-h2 st-h2-l', x: 180, y: 368, lh: 30, anchor: 'middle' });
      k.shine(hm.items[1], at(121.2), 1);
      head(121, ['Double-tap to like · Swipe up for the next project'], 123.5, { cls: 'st-s', x: 180, y: 428, lh: 16, anchor: 'middle' });
    }
  });
})();
