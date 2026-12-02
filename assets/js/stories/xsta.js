/* The xsta explainer (see story.js). 124 beats, 74.4 seconds, on the score from 4.8 s: the
   problem over its quiet build, the drop on "So I built a giant corpus" (19.2 s in the score),
   and the cuts after it on its bars (a bar every 4 beats from the drop, the big hits every 8).

     0  cover        the particles spell the name
     8  the problem  every Reel starts with the right post, and finding it by hand takes forever:
                     one feed scrolled by hand, then every channel's, every day (amber, then red)
    24  the corpus   on the drop: a globe of every viral post; Claude sorts it, and only a ninth
                     of it is jokes; the best of them go first
    40  the studio   a phone plays a voiced Reel: Claude writes the script, a voice model reads
                     it, Remotion renders it; three kinds of video
    52  the review   it comes to me in Telegram first; Publish, and it leaves at peak hours
    60  numbers      one per bar; then the feeds again, all running, on one PC
    76  the stack    every tool, as chips
    80  architecture the particles draw the system, part by part
    88  one post     the camera follows one post through it, and its numbers back to the corpus
   108  what's next  every step is stored; next, a model trained on it (the globe becomes a core)
   116  end          back to the name

   Every number is xsta's own, read from its database on 2 December 2026. */
(function () {
  'use strict';
  var Story = window.Story;
  if (!Story) return;

  // the system, as particles: [x, y, kind, step, name]; kinds 0 card, 1 orb, 2 hexagon,
  // 3 database, 4 person, 5 chart. Steps light up in order (the run's steps). The last two
  // links light up together, last: Redo, from my review back to Claude, and the results, from
  // Instagram back to the corpus.
  var ARCH = {
    seed: 407, sy: 1, gh: 1.1, box: [0.66, 0.74],
    nodes: [
      [0, 0.62, 3, 1, 'Corpus'], [0, 0.34, 1, 2, 'Claude'],
      [-0.36, 0.04, 1, 3, 'Chatterbox'], [0.36, 0.04, 1, 3, 'Wan 2.1'],
      [0, -0.24, 2, 4, 'Remotion'],
      [-0.36, -0.56, 4, 5, 'Telegram'], [0.36, -0.56, 5, 6, 'Instagram']
    ],
    edges: [[0, 1], [1, 2], [1, 3], [2, 4], [3, 4], [4, 5], [5, 6], [5, 1], [6, 0]],
    bend: [0, 0.14, -0.14, 0.14, -0.14, 0.12, -0.12, 0.95, -0.62],
    estep: [null, null, null, null, null, null, null, 7, 7]
  };
  function num(lines, seed) {
    return function (N, Shapes, FONT) { return Shapes.text(N, lines, FONT, seed, { px: 220, edge: 0.32, stretch: 'expanded' }); };
  }
  // the feeds' grid in the frame, and where its first phone is (the camera starts on it); the globe
  var FEEDS = [180, 330, 112, 152], FIRST = [FEEDS[0] - 0.155 * Math.min(FEEDS[2] / 0.9, FEEDS[3] / 1.22), FEEDS[1]], GLOBE = [180, 342, 110, 110];
  function int(v) { return Math.round(v).toLocaleString('en-US'); }

  Story.define('xsta', {
    word: ['XSTA'],
    music: 4.8,
    shapes: {
      word: { reg: [180, 262, 152, 70] },
      feeds: { gen: function (N, S) { return S.feeds(N); }, fx: 43, reg: FEEDS, sway: 0.03 },
      corpus: { gen: function (N, S) { return S.corpus(N); }, fx: 45, reg: GLOBE, sway: 0.03, tilt: [0, 0.32] },
      reel: { layer: 12, fx: 12, reg: [180, 350, 74, 128], sway: 0.08 },
      review: { gen: function (N, S) { return S.review(N); }, fx: 44, reg: [180, 336, 98, 140], sway: 0.04 },
      n558: { gen: num(['558'], 95), fx: 1, reg: [180, 248, 150, 80] },
      n11: { gen: num(['11'], 96), fx: 1, reg: [180, 248, 150, 86] },
      n5c: { gen: num(['5¢'], 97), fx: 1, reg: [180, 248, 150, 86] },
      arch: { gen: function (N, S) { return S.pipe(N, ARCH); }, fx: 15, reg: [180, 330, 150, 190], box: ARCH.box, sway: 0.012, gain: 1.3 }
    },

    // the particles' film and the sounds, in beats
    plan: function (k) {
      k.seg(0, 3, 'scatter', 'word', 1);
      k.ev(0, 'whoosh', 0.5); k.ev(3, 'impact', 0.45, true); k.ev(7.3, 'whoosh', 0.4);
      // the problem: one feed scrolled by hand, post after post turned down; then every
      // channel's, and the strain
      k.seg(8, 2, 'word', 'feeds', 0); k.ev(8, 'impact', 0.5, true);
      [12, 12.5, 13, 13.5, 14, 14.5, 15, 15.5].forEach(function (b) { k.ev(b, 'tick', 0.24, false, 1.5); });
      k.ev(16, 'whoosh', 0.45);
      [16.5, 16.8, 17.1, 17.4, 18.4, 18.7, 19, 19.3].forEach(function (b) { k.ev(b, 'tick', 0.28, false, 2); });
      [20, 21, 22, 23].forEach(function (b, i) { k.ev(b, 'impact', 0.45 + i * 0.08, true); });
      k.ev(21.25, 'riser', 0.75);
      // the drop: the corpus; how big it is, Claude sorting it, the jokes, the best of them
      k.seg(24, 2, 'feeds', 'corpus', 2); k.ev(24, 'impact', 1, true);
      k.ev(27.6, 'whoosh', 0.3); k.ev(28, 'impact', 0.45, true);
      [32.4, 32.9, 33.4, 33.9, 34.4, 34.9].forEach(function (b) { k.ev(b, 'tick', 0.3, false, 1.4); });
      k.ev(36, 'impact', 0.55, true);
      [37.7, 38, 38.3].forEach(function (b) { k.ev(b, 'tick', 0.42, false, 1.1); });
      // the studio: a voiced Reel on a phone
      k.seg(40, 2, 'corpus', 'reel', 1); k.ev(39.6, 'whoosh', 0.45); k.ev(40, 'impact', 0.8, true);
      [44, 48].forEach(function (b) { k.ev(b, 'tick', 0.42, false, 1.3); k.ev(b - 0.3, 'whoosh', 0.2); });
      [49.4, 49.7, 50].forEach(function (b) { k.ev(b, 'tick', 0.28, false, 1.6); });
      // the review in Telegram: Publish, and away
      k.seg(52, 2, 'reel', 'review', 1); k.ev(51.6, 'whoosh', 0.45); k.ev(52, 'impact', 0.6, true);
      k.ev(55, 'tick', 0.6, false, 0.9); k.ev(55.6, 'whoosh', 0.55);
      // numbers, one per bar; then the feeds again, all running
      k.ev(59.4, 'whoosh', 0.5);
      k.seg(60, 1.4, 'review', 'n558', 1); k.ev(60, 'impact', 0.85, true);
      k.seg(64, 1.4, 'n558', 'n11', 1); k.ev(63.5, 'whoosh', 0.35); k.ev(64, 'impact', 0.6, true);
      k.seg(68, 1.4, 'n11', 'n5c', 2); k.ev(67.5, 'whoosh', 0.35); k.ev(68, 'impact', 0.7, true);
      k.seg(72, 2, 'n5c', 'feeds', 1); k.ev(71.5, 'whoosh', 0.4); k.ev(72, 'impact', 0.85, true);
      [73.2, 73.5, 73.8, 74.1].forEach(function (b) { k.ev(b, 'tick', 0.25, false, 2); });
      // the stack, then the architecture
      k.seg(76, 1.6, 'feeds', 'scatter', 1); k.ev(75.5, 'whoosh', 0.5); k.ev(76, 'impact', 0.5, true);
      [76.6, 77.2, 77.8, 78.4].forEach(function (b) { k.ev(b, 'tick', 0.3, false, 1.6); });
      k.seg(79.5, 2.5, 'scatter', 'arch', 2); k.ev(79.4, 'whoosh', 0.6); k.ev(80, 'impact', 0.85, true);
      [81.4, 82, 82.6, 83.2, 83.8, 84.4, 85.6].forEach(function (b) { k.ev(b, 'tick', 0.4, false, 1.2); });
      // one post through it, and its numbers back
      k.ev(87.5, 'whoosh', 0.4); k.ev(88, 'impact', 0.7, true);
      [91, 94, 97, 100, 103, 106].forEach(function (b) { k.ev(b, 'tick', 0.5, false, 1.1); k.ev(b - 0.2, 'whoosh', 0.18); });
      // what's next: the globe again, and the model it will train
      k.seg(108, 2, 'arch', 'corpus', 1); k.ev(107.6, 'whoosh', 0.5); k.ev(108, 'impact', 0.7, true);
      k.ev(112, 'impact', 0.5, true); k.ev(112.3, 'riser', 0.45);
      // and back to the name
      k.seg(116, 3, 'corpus', 'word', 1); k.ev(116, 'whoosh', 0.55); k.ev(117.25, 'riser', 0.6); k.ev(120, 'impact', 1, true);
      return 124;
    },

    // the particles' values at time t
    fx: function (t, o, h) {
      var B = h.B, b = t / B, keys = h.keys;
      // the feeds: how many phones are in, their work, the strain; all running later on
      if (b < 24) {
        o.u[0] = keys([[9 * B, 1], [16.4 * B, 1], [17.4 * B, 11], [18.4 * B, 11], [19.6 * B, 30]], t);
        o.u[1] = h.clamp((t - 9.6 * B) / (14 * B), 0, 1);
        o.u[3] = keys([[19.8 * B, 0], [20.3 * B, 0.45], [23.2 * B, 1]], t);
      } else if (b < 42) {
        // (the feeds as they burst into the globe; uStory.y is the globe's: sorted, the jokes, the picks)
        o.u[0] = 30;
        o.u[1] = keys([[32.3 * B, 0], [35 * B, 1], [36.1 * B, 1], [36.9 * B, 2], [37.6 * B, 2], [38.4 * B, 3]], t);
      } else if (b >= 52 && b < 62) {
        // the review: Publish is pressed, then the Reel flies off
        o.u[1] = keys([[55 * B, 0], [55.45 * B, 1]], t);
        o.u[2] = keys([[55.6 * B, 0], [57.3 * B, 1]], t, h.inOut);
      } else if (b >= 70 && b < 78) {
        o.u[0] = 30; o.u[1] = 1;
        o.u[2] = keys([[72.3 * B, 0], [73.9 * B, 1]], t);
      } else if (b >= 107) {
        // the globe again, sorted; then the data trains a model
        o.u[1] = 1;
        o.u[2] = keys([[112.3 * B, 0], [115.2 * B, 1]], t, h.inOut);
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
      [24, 60, 80, 120].forEach(function (x) { var a = t - x * B; if (a >= 0 && a < 3) o.streak = Math.max(o.streak, 1.4 * Math.exp(-a * 1.8)); });
      // the system lights up part by part; then dims and lights again, one step at a time, as
      // one post goes through it
      var v = 0;
      if (b >= 80 && b < 87.6) [81.4, 82, 82.6, 83.2, 83.8, 84.4, 85.6].forEach(function (x, i) { if (b >= x) v = i + h.inOut((t - x * B) / 0.55); });
      else if (b >= 87.6 && b < 88) v = 7 * (1 - h.clamp((t - 87.6 * B) / (0.35 * B), 0, 1));
      else if (b >= 88) [88, 91, 94, 97, 100, 103, 106].forEach(function (x, i) { if (b >= x) v = i + h.inOut((t - x * B) / 0.55); });
      o.pipe = v;
      // the camera: close on the first phone, then back as the others pile in; slow pushes after
      var cam = [180, 320, 1, 0];
      if (b < 8) cam[2] = keys([[0, 1], [8 * B, 0.92]], t, h.smooth);
      else if (b < 24) {
        cam[0] = keys([[8.6 * B, 180], [10 * B, FIRST[0]], [16.2 * B, FIRST[0]], [18 * B, 180]], t, h.smooth);
        cam[1] = keys([[8.6 * B, 340], [10 * B, FIRST[1] + 6], [16.2 * B, FIRST[1] + 6], [18 * B, 330]], t, h.smooth);
        cam[2] = keys([[8 * B, 1], [10 * B, 0.25], [16.2 * B, 0.22], [18.4 * B, 0.98], [20 * B, 0.94], [23.4 * B, 0.84]], t, h.smooth);
      }
      else if (b < 40) { cam[1] = 336; cam[2] = keys([[24 * B, 1.1], [32 * B, 0.98], [40 * B, 0.92]], t, h.smooth); }
      else if (b < 52) { cam[1] = 340; cam[2] = keys([[40 * B, 1.06], [52 * B, 0.94]], t, h.smooth); }
      else if (b < 60) { cam[1] = 330; cam[2] = keys([[52 * B, 1.04], [60 * B, 0.94]], t, h.smooth); }
      else if (b < 72) { var nb = 60 + Math.floor((b - 60) / 4) * 4; cam[2] = keys([[nb * B, 1.08], [(nb + 4) * B, 0.98]], t, h.smooth); }
      else if (b < 76) { cam[1] = 330; cam[2] = keys([[72 * B, 1.1], [76 * B, 0.96]], t, h.smooth); }
      else if (b < 88) cam[2] = b < 80 ? 1 : keys([[80 * B, 1.06], [87.6 * B, 0.96]], t, h.smooth);
      else if (b < 108) {
        var P = [[88, 180, 200, 0.66], [91, 180, 262, 0.66], [94, 130, 330, 0.74], [97, 180, 392, 0.68], [100, 112, 456, 0.66], [103, 248, 456, 0.66], [106, 180, 326, 1.0]];
        var K0 = [], K1 = [], K2 = [];
        P.forEach(function (q) { K0.push([q[0] * B, q[1]]); K1.push([q[0] * B, q[2]]); K2.push([q[0] * B, q[3]]); });
        // (each move takes 0.9 s from its step)
        var shift = function (K) { var out = []; K.forEach(function (p2, i) { if (i) out.push([p2[0], K[i - 1][1]]); out.push([p2[0] + 0.9, p2[1]]); }); return out; };
        cam[0] = keys(shift(K0), t); cam[1] = keys(shift(K1), t); cam[2] = keys(shift(K2), t);
        cam[3] = Math.sin(t * 0.4) * 0.12 * (1 - h.clamp((t - 106 * B) / 0.9, 0, 1));
        o.blur = b < 106 ? 0.006 : 0.002;
      }
      else if (b < 116) { cam[1] = 336; cam[2] = keys([[108 * B, 1.08], [116 * B, 0.9]], t, h.smooth); }
      else cam[2] = keys([[118 * B, 1.02], [124 * B, 0.94]], t, h.smooth);
      o.cam = cam;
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

      /* ---------- 0: the cover ---------- */
      kicker(0.3, 'CASE 01', 'My own product · 2026', 7.4);
      if (!gl) head(0.4, ['XSTA'], 7.4, { cls: 'st-name', x: 180, y: 262, lh: 54, anchor: 'middle' });
      var cs = head(3.2, ['AI that turns viral posts into *Reels.*'], 7.3, { cls: 'st-sub', x: 180, y: 372, lh: 24, anchor: 'middle' });
      k.shine(cs.items[0], at(4.4), 1.1);

      /* ---------- 8: the problem ---------- */
      kicker(8, '01', 'The problem', 23.5);
      head(8, ['Every Reel starts', 'with the *right post.*'], 11.6);
      head(12, ['Finding it by hand', 'takes _forever._'], 15.6);
      // one feed, scrolled by hand: post after post turned down, for the reasons xsta turns them down
      var hand = k.scene(at(11.4), at(16.4));
      k.text(hand, 24, 454, 'LOOKING FOR THE RIGHT POST', 'st-m st-dim');
      k.text(hand, 288, 454, 'FOUND 0', 'st-m st-hot', { 'text-anchor': 'end' });
      k.rect(hand, 24, 463, 264, 1, 0.5, { class: 'st-track' });
      var nopes = [0, 1, 2].map(function (i) { return k.text(hand, 24, 482 + i * 16, '', 'st-m ' + (i ? 'st-dim' : 'st-w')); });
      k.inn(hand, at(11.6), { y: 8, dur: 0.5 });
      k.out(hand, at(16), { y: 6, dur: 0.3 });
      var NOPE = ['A LINK', 'TOO LONG', 'SOMEONE ELSE’S PICTURE', 'A COPY', 'AN AD', 'TOO SAD', 'THE SAME AUTHOR AGAIN', 'WEAK', 'TOO MANY PICTURES'];
      k.each(function (t) {
        if (t < at(11.4) || t > at(16.4)) return;
        var n = Math.floor((t - at(12)) / (0.5 * B));
        for (var i = 0; i < 3; i++) {
          var j = n - i, s = j >= 0 ? '✕  POST ' + (j + 1) + ' · ' + NOPE[j % NOPE.length] : '';
          if (nopes[i].textContent !== s) nopes[i].textContent = s;
        }
      });
      head(16, ['Now do it for', '*every channel.*'], 19.6);
      var day = head(20, ['Every single', '_day._'], 23.4);
      k.glitch(day.items[1], shakeAt, 0.45);
      k.glitch(day.items[0], [at(20), at(22)], 0.3);

      /* ---------- 24: the corpus ---------- */
      k.flash(at(24), 1);
      kicker(24, '02', 'The corpus', 39.6);
      var sb = head(24.15, ['So I built a', '*giant corpus.*'], 27.6, { cls: 'st-h st-xl', y: 126, lh: 42 });
      k.shine(sb.items[1], at(25), 1);
      head(25, ['Every Turkish post on X with 5,000+ likes.'], 27.5, { cls: 'st-s', y: 196, lh: 16 });
      // how big it is
      head(28, ['*3,239* viral posts.'], 31.6);
      head(28.3, ['36.9M likes between them.', 'It grows every 20 minutes.'], 31.6, { cls: 'st-b', y: 150, lh: 18 });
      var src = k.scene(at(28), at(32));
      [['X POSTS WITH 5,000+ LIKES', 3021], ['EKŞİ SÖZLÜK ENTRIES', 218]].forEach(function (q, i) {
        var n = row(src, 482 + i * 18, q[0]);
        k.count(n, at(28.4) + i * 0.2, 1.4, 0, q[1], int);
      });
      k.inn(src, at(28.2), { y: 6, dur: 0.5 });
      // Claude sorts it: a legend of the kinds, in the globe's colours, counted as the sorting runs
      head(32, ['*Claude* reads them', 'and sorts each one.'], 35.6);
      var KINDS = [['POLITICS', 943, '#60a5fa'], ['SPORT', 885, '#34d399'], ['JOKES', 355, k.url('acc')], ['MOOD', 196, '#a78bfa'], ['7 MORE KINDS', 430, '#cbd5e1'], ['NOT USABLE', 430, '#64748b']];
      var leg = k.scene(at(32), at(40));
      var legRows = KINDS.map(function (q, i) {
        var x = i < 3 ? 24 : 160, y = 470 + (i % 3) * 18, g = k.g(leg);
        k.circle(g, x + 3, y - 3.2, 3.2, { fill: q[2] });
        var lb = k.text(g, x + 12, y, q[0], 'st-m ' + (i === 2 ? 'st-w' : 'st-dim'));
        var n = k.text(g, x + 126, y, '0', 'st-m st-w', { 'text-anchor': 'end' });
        k.count(n, at(32.4) + i * 0.3, 1.6, 0, q[1], int);
        k.inn(g, at(32.4) + i * 0.3, { x: -6, dur: 0.5 });
        return { g: g, lb: lb, n: n };
      });
      k.tl.fromTo(k.text(leg, 24, 444, 'SORTED BY CLAUDE', 'st-m st-dim'), { opacity: 0 }, { opacity: 1, duration: 0.5 }, at(32.2));
      // only the jokes; the best of them go first
      head(36, ['Only *355* are jokes.'], 39.6);
      head(37.4, ['The best go first, by likes,', 'shares and replies.'], 39.6, { cls: 'st-b', y: 150, lh: 18 });
      legRows.forEach(function (r2, i) {
        if (i === 2) {
          k.tl.set(r2.lb, { attr: { class: 'st-m st-acc-t' } }, at(36.2));
          k.tl.to(r2.g, { scale: 1.18, svgOrigin: '24 506', duration: 0.18, ease: 'power2.out' }, at(36.2));
          k.tl.to(r2.g, { scale: 1, svgOrigin: '24 506', duration: 0.6, ease: 'expo.out' }, at(36.2) + 0.18);
        } else k.tl.to(r2.g, { opacity: 0.25, duration: 0.5, ease: 'power2.out' }, at(36.2));
      });

      /* ---------- 40: the studio ---------- */
      kicker(40, '03', 'The studio', 51.6);
      head(40.1, ['*Claude* writes', 'the script.'], 43.6);
      head(40.4, ['In about 6 seconds.'], 43.6, { cls: 'st-b', y: 190, lh: 18 });
      head(44, ['A voice model', '*reads it out.*'], 47.6);
      head(44.3, ['Chatterbox, on my own GPU.'], 47.6, { cls: 'st-b', y: 190, lh: 18 });
      head(48, ['*Remotion*', 'renders the Reel.'], 51.6);
      head(48.3, ['Voice and video in about 29 seconds.'], 51.6, { cls: 'st-b', y: 190, lh: 18 });
      // brackets on the part of the Reel each line is about
      var fr = k.g(root);
      frameOn(fr, 0, 0.5, 0.5, 0.3, at(41), at(43.9));
      frameOn(fr, -0.01, -0.64, 0.46, 0.14, at(44.3), at(47.9));
      frameOn(fr, 0, -0.14, 0.52, 0.42, at(48.3), at(51.8));
      // three kinds of video
      var kinds = k.scene(at(49), at(52));
      k.text(kinds, 24, 490, 'THREE KINDS OF VIDEO', 'st-m st-dim');
      var kx = 24;
      [['Text', c1], ['Voiced', c2], ['Acted, by Wan 2.1', '#a78bfa']].forEach(function (q, i) {
        var ch = k.chip(kinds, kx, 510, q[0], { dot: q[1] });
        k.pop(ch.g, at(49.4) + i * 0.3, (kx + ch.w / 2) + ' 510');
        kx += ch.w + 8;
      });
      function frameOn(parent, x, y, hw, hh, from, to) {
        var g = k.g(parent), L = 10, cs2 = [];
        [0, 1, 2, 3].forEach(function () { cs2.push(k.path(g, '', { class: 'st-brk' })); });
        k.tl.set(g, { opacity: 0 }, 0);
        k.tl.fromTo(g, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'power2.out', immediateRender: false }, from);
        k.tl.to(g, { opacity: 0, duration: 0.25, ease: 'power2.in' }, to - 0.25);
        var a = [0, 0, 1], b2 = [0, 0, 1];
        k.each(function (t) {
          if (t < from - 0.05 || t > to + 0.05) return;
          api.project('reel', x - hw, y + hh, a); api.project('reel', x + hw, y - hh, b2);
          // (they close in a little as they appear)
          var e = k.reduce ? 0 : 1 - k.clamp((t - from) / 0.45, 0, 1), pad = 6 + e * e * 14;
          var x0 = a[0] - pad, y0 = a[1] - pad, x1 = b2[0] + pad, y1 = b2[1] + pad;
          cs2[0].setAttribute('d', 'M' + x0 + ' ' + (y0 + L) + 'V' + y0 + 'H' + (x0 + L));
          cs2[1].setAttribute('d', 'M' + (x1 - L) + ' ' + y0 + 'H' + x1 + 'V' + (y0 + L));
          cs2[2].setAttribute('d', 'M' + x1 + ' ' + (y1 - L) + 'V' + y1 + 'H' + (x1 - L));
          cs2[3].setAttribute('d', 'M' + (x0 + L) + ' ' + y1 + 'H' + x0 + 'V' + (y1 - L));
        });
        return g;
      }

      /* ---------- 52: the review ---------- */
      kicker(52, '04', 'The review', 59.6);
      head(52.2, ['Every video comes', 'to *me* first.'], 55.6);
      var rv = k.scene(at(52.6), at(59.8));
      ['PUBLISH', 'REDO', 'SKIP'].forEach(function (lb, i) {
        var g = k.g(rv);
        k.text(g, 0, 0, lb, 'st-m ' + (i ? 'st-dim' : 'st-acc-t'), { 'text-anchor': 'middle' });
        pin(g, 'review', [-0.42, 0, 0.42][i], -1.06, 0, 4, at(52.6), at(59.8));
        k.inn(g, at(53) + i * 0.12, { dur: 0.5 });
      });
      var tg = k.g(rv);
      k.text(tg, 0, 0, 'TELEGRAM · NEW REEL TO REVIEW', 'st-m st-dim st-tiny');
      pin(tg, 'review', -0.56, 0.95, 0, 0, at(52.6), at(59.8));
      k.inn(tg, at(52.8), { dur: 0.5 });
      head(53.4, ['Publish, Redo with notes, or Skip.'], 55.6, { cls: 'st-s', y: 518, lh: 16 });
      head(56, ['Then it posts at', '*peak hours.*'], 59.6);
      head(56.4, ['Each audience, in its own time zone.'], 59.6, { cls: 'st-s', y: 518, lh: 16 });

      /* ---------- 60: the numbers ---------- */
      k.flash(at(60), 0.85);
      kicker(60, '05', 'The numbers', 75.6);
      function result(b, big, label, sub) {
        var g = k.scene(at(b), at(b + 4) - 0.03);
        if (!gl) { var n = k.text(g, 180, 280, big, 'st-num', { 'text-anchor': 'middle' }); k.pop(n, at(b), '180 250', { from: 1.4, ease: 'expo.out' }); }
        head(b + 0.25, [].concat(label), b + 3.55, { parent: g, cls: 'st-h2', y: 362, lh: 25 });
        if (sub) head(b + 0.5, [sub], b + 3.6, { parent: g, cls: 'st-s', y: 384, lh: 16 });
        return g;
      }
      // 558 videos made, 49 of them published: two bars
      var r1 = result(60, '558', 'videos made', '49 published so far. The rest didn’t make my cut.');
      [['MADE', 558, 1], ['PUBLISHED', 49, 49 / 558]].forEach(function (q, i) {
        var y = 422 + i * 22;
        k.text(r1, 24, y, q[0], 'st-m st-dim');
        k.rect(r1, 104, y - 6, 150, 4, 2, { class: 'st-track' });
        var bar = k.rect(r1, 104, y - 6, 1, 4, 2, { fill: k.url('acc') });
        var n = k.text(r1, 288, y, '0', 'st-m st-w', { 'text-anchor': 'end' });
        k.count(n, at(60.5) + i * 0.3, 1.2, 0, q[1], int);
        k.tl.fromTo(bar, { attr: { width: 1 } }, { attr: { width: Math.max(4, 150 * q[2]) }, duration: 1.2, ease: 'expo.out', immediateRender: false }, at(60.5) + i * 0.3);
      });
      // 11 kinds of channel: one row of them, each its own colour
      var r2 = result(64, '11', 'kinds of channel', 'For 3 audiences: US, UK and Türkiye.');
      for (var i = 0; i < 11; i++) {
        var ph = k.rect(r2, 24 + i * 23, 412, 18, 32, 4.5, { class: 'st-phone' });
        ph.style.stroke = i % 2 ? c2 : c1;
        k.pop(ph, at(64.4) + i * 0.06, (33 + i * 23) + ' 428', { from: 0.3 });
      }
      // 5 cents of Claude a video
      var r3 = result(68, '5¢', 'of Claude per video', '$25.85 for all 558 so far.');
      var cl = row(r3, 424, 'CLAUDE CALLS');
      k.count(cl, at(68.5), 1.2, 0, 1084, int);
      var tk = row(r3, 442, 'TOKENS');
      k.count(tk, at(68.7), 1.2, 0, 4.24, function (v) { return v.toFixed(1) + 'M'; });
      // the feeds again: all running, on one PC
      var r4 = k.scene(at(72), at(76) - 0.03);
      head(72.25, ['*One* PC runs', 'every channel.'], 75.5, { parent: r4 });
      head(73, ['1,100+ automated tests keep it running.'], 75.5, { parent: r4, cls: 'st-s', y: 522, lh: 16 });
      var ok = k.g(r4);
      k.text(ok, 24, 503, 'ALL CHANNELS RUNNING', 'st-m st-acc-t');
      k.inn(ok, at(74), { x: -6 });

      /* ---------- 76: the stack ---------- */
      kicker(76, '06', 'The stack', 79.8);
      head(76, ['Built with'], 79.4);
      var stk = k.scene(at(76), at(80.2)), tools = ['Python', 'Claude API', 'twitterapi.io', 'Apify', 'Chatterbox TTS', 'PyTorch + CUDA', 'Wan 2.1', 'Remotion (React)', 'Telegram Bot API', 'Instagram API', 'SQLite', 'Cloudflare Tunnel'];
      var dotc = [c1, '#f59e0b', '#38bdf8', '#34d399', c2, c2, '#a78bfa', '#38bdf8', '#38bdf8', c1, '#94a3b8', '#94a3b8'];
      var cx = 24, cy = 176;
      tools.forEach(function (name, j) {
        var c = k.chip(stk, 0, 0, name, { dot: dotc[j] }), maxX = cy > 300 ? 288 : 336;
        if (cx + c.w > maxX) { cx = 24; cy += 36; }
        c.g.setAttribute('transform', 'translate(' + cx + ' ' + cy + ')');
        var ox = cx + c.w / 2;
        cx += c.w + 8;
        k.tl.fromTo(c.g, { opacity: 0, scale: k.reduce ? 1 : 1.9, svgOrigin: ox + ' ' + cy }, { opacity: 1, scale: 1, svgOrigin: ox + ' ' + cy, duration: 0.7, ease: 'expo.out' }, at(76.4) + j * 0.09);
        k.tl.to(c.g, { opacity: 0, scale: k.reduce ? 1 : 0.6, svgOrigin: ox + ' ' + cy, duration: 0.4, ease: 'power2.in' }, at(79.3) + j * 0.02);
      });
      head(77.5, ['One worker and one Telegram bot share', 'one SQLite database.'], 79.4, { cls: 'st-s', y: cy + 40, lh: 16, stagger: 0.06 });

      /* ---------- 80: the architecture, and one post through it ---------- */
      kicker(80, '07', 'The architecture', 87.6);
      head(80, ['How it fits together.'], 87.4, { cls: 'st-h st-h-m', y: 122, lh: 30 });
      head(85, ['Every post is a job in SQLite. A failed step retries.'], 87.4, { cls: 'st-s', y: 146, lh: 16 });
      // [node, name, what, where the label goes (l left, r right, b below), when it lights]
      var NODE = [
        [ARCH.nodes[0], 'Corpus', 'X · Ekşi · rival pages', 'l', 81.4], [ARCH.nodes[1], 'Claude', 'sorts · picks · writes', 'l', 82],
        [ARCH.nodes[2], 'Chatterbox', 'voice · my GPU', 'b', 82.6], [ARCH.nodes[3], 'Wan 2.1', 'acted scenes', 'b', 82.6],
        [ARCH.nodes[4], 'Remotion', 'renders the Reel', 'b', 83.2], [ARCH.nodes[5], 'Telegram', 'my review', 'b', 83.8],
        [ARCH.nodes[6], 'Instagram', 'at peak hours', 'b', 84.4]
      ];
      var arc = k.scene(at(80), at(108.4));
      NODE.forEach(function (n) {
        var g = k.g(arc), gi = k.g(g), side = n[3], anc = side === 'l' ? 'end' : 'middle';
        k.text(gi, 0, 0, n[1], 'st-lab', { 'text-anchor': anc });
        k.text(gi, 0, 13, n[2], 'st-m st-dim st-tiny', { 'text-anchor': anc });
        pin(g, 'arch', n[0][0], n[0][1], 0, 0, at(80), at(108.4));
        g.__dx = side === 'l' ? -1 : 0; g.__r = n[0][2] === 1 ? 0.13 : 0.105;
        k.inn(gi, at(n[4]) + 0.15, { dur: 0.6, x: side === 'l' ? 10 : 0, y: side === 'l' ? 0 : -6 });
      });
      // the two loops: Redo, back to Claude; the results, back to the corpus
      [['REDO', -0.56, 0.2, 'st-amber'], ['RESULTS', 0.56, 0.3, 'st-acc-t']].forEach(function (q) {
        var g = k.g(arc), gi = k.g(g);
        k.text(gi, 0, 0, q[0], 'st-m ' + q[3], { 'text-anchor': 'middle' });
        pin(g, 'arch', q[1], q[2], 0, 0, at(80), at(108.4));
        k.inn(gi, at(85.6) + 0.2, { dur: 0.5 });
      });
      k.each(function (t) {
        if (t < at(80) || t > at(108.4)) return;
        [].slice.call(arc.children).forEach(function (g) {
          if (g.__dx == null) return;
          var tr = g.getAttribute('transform'); if (!tr) return;
          var mm = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(tr); if (!mm) return;
          api.project('arch', 0.1, 0, pp); var unit = pp[2];
          var x = +mm[1] + g.__dx * (g.__r * unit + 9), y = +mm[2] + (g.__dx ? 4 : g.__r * unit + 14);
          g.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
        });
        // (during the run, a label that comes up into the step's headline fades out)
        [].slice.call(arc.children).forEach(function (g) {
          var tr = g.getAttribute('transform'), mm = tr && /translate\(([-\d.]+) ([-\d.]+)\)/.exec(tr);
          var op = t < at(88) || !mm ? 1 : k.clamp((+mm[2] - 178) / 26, 0, 1);
          if (g.__op !== op) { g.style.opacity = op; g.__op = op; }
        });
      });
      kicker(88, '08', 'One post, end to end', 107.6);
      var STEPS = [
        ['Collect', 'From X, Ekşi Sözlük and rival pages.'], ['Pick', 'Claude sorts it and takes the best.'],
        ['Voice', 'Chatterbox reads it, on my own GPU.'], ['Render', 'Remotion builds the Reel, with captions.'],
        ['Review', 'It lands in my Telegram. One tap.'], ['Publish', 'Out at peak hours, crediting the author.'],
        ['Learn', 'Its numbers come back for 30 days.']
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
      // a ring that locks on to the part the post is in (and, last, back on the corpus)
      var NX = ARCH.nodes, ON = [0, 1, 2, 4, 5, 6, 0];
      var ring = k.g(root), rg1 = k.circle(ring, 0, 0, 20, { class: 'st-ring' }), rg2 = k.circle(ring, 0, 0, 26, { class: 'st-ring2' });
      k.tl.set(ring, { opacity: 0 }, 0);
      k.inn(ring, at(88.2), { dur: 0.4 }); k.out(ring, at(107.6));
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

      /* ---------- 108: what's next ---------- */
      kicker(108, '09', 'What’s next', 115.6);
      head(108.15, ['Every step is', '*stored.*'], 111.6);
      head(108.5, ['Each pick, review and result, with its reason.'], 111.6, { cls: 'st-s', y: 186, lh: 16 });
      var log = k.scene(at(108.4), at(116));
      var ev = row(log, 476, 'TRAINING EVENTS');
      k.count(ev, at(108.6), 1.6, 0, 6479, int);
      row(log, 494, 'TRIALS').textContent = '1 IN 6 VIDEOS';
      row(log, 512, 'RESULTS READ AFTER').textContent = '1, 3, 7, 14, 30 DAYS';
      k.inn(log, at(108.6), { y: 6, dur: 0.5 });
      k.out(log, at(115.4), { y: 6, dur: 0.3 });
      head(112, ['*Next:* a model', 'trained on it'], 115.6);
      head(112.4, ['that makes its own posts.'], 115.6, { cls: 'st-b', y: 190, lh: 18 });

      /* ---------- 116: the end ---------- */
      kicker(117.6, 'CASE 01', 'My own product · 2026', 123.6);
      if (!gl) head(117.8, ['XSTA'], 123.6, { cls: 'st-name', x: 180, y: 262, lh: 54, anchor: 'middle' });
      k.flash(at(120), 0.9);
      var hm = head(120.2, ['Posts in. *Reels out.*'], 123.5, { cls: 'st-h2 st-h2-l', x: 180, y: 374, lh: 30, anchor: 'middle' });
      k.shine(hm.items[0], at(121.2), 1);
      head(121, ['Double-tap to like · Swipe up for the next project'], 123.5, { cls: 'st-s', x: 180, y: 404, lh: 16, anchor: 'middle' });
    }
  });
})();
