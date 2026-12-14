/* The BrickTrack explainer (see story.js). 100 beats, 60 seconds, on the score from 9.6 s: the
   question over its quiet build, the drop on "One photo finds the step" (19.2 s in the score),
   and the cuts after it on its bars (a bar every 4 beats from the drop, the big hits every 8).

     0  cover          the particles spell the name
     8  the question   the instructions, step after step; then a half-built model on a desk:
                       which step is it on?
    16  the idea       on the drop: one photo, read, and the step it is on; then the next step's
                       pieces come down
    24  how it works   the photo is cut down to the model; a vision model turns it into numbers;
                       the closest labeled photos are found, and compared patch by patch
    40  the baseline   the 310 labeled photos, a tile each, and what the first baseline made of
                       them: the exact step, one step off, further off
    52  the limits     the last steps get mixed up (they differ by one small piece), and every
                       photo so far is one desk in one light
    64  the stack      every tool, as chips
    68  how it fits    the particles draw the system, and one photo runs through it, part by part
    84  my part        a team of three; the data side
    92  end            back to the name

   Every number is BrickTrack's own, from its repository and its baseline evaluation of
   13 December 2026 (leave-one-out over the 310 labeled photos, the production method). The
   build the particles draw is a simplified stand-in for the set's first ten steps, and the photo
   the film follows (a build on step 6) is an example, not a recorded run. */
(function () {
  'use strict';
  var Story = window.Story;
  if (!Story) return;

  // the build sits on its desk, seen from above and a side: [yaw, pitch] (as shapes.js draws it:
  // btLayout.tilt)
  var TILT = [-0.6, 0.5];
  // the system, as particles: [x, y, kind, step, name]; kinds 0 card, 1 orb, 2 hexagon,
  // 3 database, 4 person, 5 chart. Steps light up in order (the run's steps).
  var ARCH = {
    seed: 311, sy: 1, gh: 1.1, box: [0.66, 0.74],
    nodes: [
      [-0.3, 0.62, 0, 1, 'Photo'], [0.3, 0.4, 2, 2, 'Preprocess'], [-0.3, 0.16, 1, 3, 'DINOv3'],
      [0.28, -0.1, 3, 4, 'pgvector'], [-0.36, -0.28, 0, 4, 'Labeled photos'], [0.3, -0.4, 2, 5, 'Rerank'],
      [-0.04, -0.62, 5, 6, 'Step']
    ],
    edges: [[0, 1], [1, 2], [2, 3], [4, 3], [3, 5], [5, 6]],
    bend: [0.12, -0.12, 0.12, -0.1, 0.1, -0.12]
  };
  // the part the photo is in, step by step (nodes), and the beats it gets there on
  var RUN = [0, 1, 2, 3, 5, 6], RUN_AT = [70, 72, 74, 76, 78, 80];
  function int(v) { return Math.round(v).toLocaleString('en-US'); }
  function lin(x) { return x; }
  // the pictures' frames: [x, y, half width, half height]; a unit of the build, in the frame
  var REG_BUILD = [160, 338, 124, 100], REG_ARCH = [172, 330, 132, 176], UNIT = REG_BUILD[2] / 0.78;

  Story.define('bricktrack', {
    word: ['BRICK', 'TRACK'],
    music: 9.6,
    shapes: {
      word: { reg: [180, 262, 152, 70] },
      manual: { gen: function (N, S) { return S.btManual(N); }, fx: 91, reg: [160, 326, 122, 124], box: [0.86, 0.9], sway: 0.012 },
      build: { gen: function (N, S) { return S.btBuild(N); }, fx: 90, reg: REG_BUILD, box: [0.78, 0.5], tilt: TILT, sway: 0.02 },
      photos: { gen: function (N, S) { return S.btPhotos(N); }, fx: 92, reg: [156, 326, 133, 118], box: [0.9, 0.8], sway: 0.008 },
      arch: { gen: function (N, S) { return S.pipe(N, ARCH); }, fx: 15, reg: REG_ARCH, box: ARCH.box, sway: 0.012, gain: 1.3 }
    },

    // the particles' film and the sounds, in beats
    plan: function (k) {
      var i;
      k.seg(0, 3, 'scatter', 'word', 1);
      k.ev(0, 'whoosh', 0.5); k.ev(3, 'impact', 0.45, true); k.ev(7.3, 'whoosh', 0.4);
      // the question: the instructions, a panel a step; then the build on its desk
      k.seg(8, 2.5, 'word', 'manual', 0); k.ev(8, 'impact', 0.5, true);
      for (i = 0; i < 10; i++) k.ev(8.4 + (i + 0.5) * 0.25, 'tick', 0.2, false, 1.1 + i * 0.05);
      k.seg(12, 2, 'manual', 'build', 1); k.ev(11.6, 'whoosh', 0.4); k.ev(12, 'impact', 0.55, true);
      k.ev(13.25, 'riser', 0.75);
      // the drop: one photo, read
      k.ev(16, 'impact', 1, true);
      for (i = 0; i < 6; i++) k.ev(16.5 + i * 0.3, 'tick', 0.16, false, 1.1 + i * 0.08);
      k.ev(18.4, 'impact', 0.5, true);
      k.ev(20, 'impact', 0.5, true); k.ev(21, 'whoosh', 0.3); k.ev(22.05, 'tick', 0.5, false, 0.8);
      // how it works: the cut-out; the numbers; the closest photos; the patches
      k.ev(24, 'impact', 0.8, true); k.ev(24.9, 'whoosh', 0.35);
      [25.2, 25.9, 26.6].forEach(function (b) { k.ev(b, 'tick', 0.3, false, 1.3); });
      k.ev(28, 'impact', 0.55, true);
      for (i = 0; i < 7; i++) k.ev(28.5 + i * 0.3, 'tick', 0.15, false, 1.3 + i * 0.07);
      k.seg(32, 2, 'build', 'manual', 1); k.ev(31.6, 'whoosh', 0.45); k.ev(32, 'impact', 0.8, true);
      for (i = 0; i < 10; i++) k.ev(33.1 + i * 0.18, 'tick', 0.18, false, 1.2 + i * 0.04);
      k.ev(36, 'impact', 0.5, true); k.ev(37.6, 'impact', 0.6, true);
      // the baseline: the photos; the exact step; within one step
      k.seg(40, 2, 'manual', 'photos', 1); k.ev(39.6, 'whoosh', 0.5); k.ev(40, 'impact', 0.95, true);
      k.ev(44, 'impact', 0.6, true); k.ev(44.3, 'whoosh', 0.3);
      k.ev(48, 'impact', 0.7, true);
      // the limits
      k.ev(52, 'impact', 0.6, true); [52.7, 53.3, 53.9].forEach(function (b) { k.ev(b, 'tick', 0.32, false, 0.75); });
      k.seg(56, 2, 'photos', 'build', 1); k.ev(55.6, 'whoosh', 0.45); k.ev(56, 'impact', 0.8, true);
      k.ev(60, 'impact', 0.5, true); [60.5, 61.5, 62.5].forEach(function (b) { k.ev(b, 'tick', 0.34, false, 0.75); });
      // the stack
      k.seg(64, 1.6, 'build', 'scatter', 1); k.ev(63.5, 'whoosh', 0.5); k.ev(64, 'impact', 0.5, true);
      [64.6, 65.2, 65.8, 66.4].forEach(function (b) { k.ev(b, 'tick', 0.3, false, 1.6); });
      // how it fits: the system, and one photo through it
      k.seg(67.5, 2.5, 'scatter', 'arch', 2); k.ev(67.4, 'whoosh', 0.6); k.ev(68, 'impact', 0.85, true);
      RUN_AT.forEach(function (b, j) { if (j < 5) k.ev(b, 'tick', 0.5, false, 1.1); k.ev(b - 0.2, 'whoosh', 0.18); });
      k.ev(80, 'impact', 0.9, true);
      // my part: the build again, set down step by step
      k.seg(84, 2, 'arch', 'build', 1); k.ev(83.6, 'whoosh', 0.5); k.ev(84, 'impact', 0.7, true);
      for (i = 0; i < 10; i++) k.ev(84.5 + (i + 0.62) * 0.58, 'tick', 0.22, false, 0.9 + i * 0.05);
      k.ev(88, 'impact', 0.5, true); k.ev(88.3, 'riser', 0.45);
      // and back to the name
      k.seg(92, 3, 'build', 'word', 1); k.ev(92, 'whoosh', 0.55); k.ev(93.25, 'riser', 0.6); k.ev(96, 'impact', 1, true);
      return 100;
    },

    // the particles' values at time t (what each picture reads in them: engine.js, fx 90 to 92;
    // across a cut, the picture that leaves keeps its look: the numbers are in ranges of their own)
    fx: function (t, o, h) {
      var B = h.B, b = t / B, keys = h.keys, u = o.u;
      if (b < 12) {
        // the instructions: the ten panels come in, one by one
        u[0] = keys([[8.4 * B, 20], [10.9 * B, 30]], t, lin);
      } else if (b < 24) {
        // the build on its desk, six steps in; the photo is read; then step 7's pieces come down
        u[0] = keys([[21 * B, 6], [22.7 * B, 7]], t, lin);
        u[1] = keys([[20.2 * B, 0], [20.9 * B, 1]], t);
        u[2] = keys([[16.4 * B, 0], [18.3 * B, 1]], t, lin);
        u[3] = 1;
      } else if (b < 32) {
        // the photo again: all but the model goes; then the model reads it
        u[0] = 6;
        u[3] = keys([[24.9 * B, 1], [26.6 * B, 0]], t);
        u[2] = keys([[28.4 * B, 0], [30.6 * B, 1]], t, lin);
      } else if (b < 40) {
        // the match: compared with every step; the closest stand out; the best one locks
        u[0] = 6;
        u[2] = keys([[33 * B, 1], [33.05 * B, 1.5], [34.85 * B, 10.5], [35.4 * B, 6.5]], t, lin);
        u[1] = keys([[34.9 * B, 0], [35.5 * B, 1]], t);
        u[3] = keys([[37.4 * B, 7], [38.1 * B, 8]], t);
      } else if (b < 56) {
        // the labeled photos come in; what the baseline made of them; within one step; the last steps
        u[0] = keys([[40.3 * B, 40], [43.2 * B, 77]], t, lin);
        u[1] = keys([[44.3 * B, 0], [46.4 * B, 1]], t, lin);
        u[2] = keys([[48.3 * B, 0], [49.2 * B, 1], [51.5 * B, 1], [52.1 * B, 0]], t);
        u[3] = keys([[52.3 * B, 0], [53.1 * B, 1]], t);
      } else if (b < 84) {
        // the whole build: the last steps' small pieces come and go; then in other light, on another desk
        u[0] = 10; u[1] = 1;
        u[3] = keys([[56.8 * B, 2], [58 * B, 3], [60.1 * B, 3], [60.7 * B, 4], [61.2 * B, 4], [61.8 * B, 5],
          [62.2 * B, 5], [62.8 * B, 6], [63.3 * B, 6], [63.9 * B, 7]], t);
      } else {
        // set down again, step by step
        u[0] = keys([[84.5 * B, 0], [90.3 * B, 10]], t, lin);
      }
      // the light: darkness just before the drop, and a streak on the big hits
      o.bright = keys([[15.1 * B, 1], [15.75 * B, 0.22], [16 * B, 1.35], [17.5 * B, 1]], t);
      [16, 40, 68, 96].forEach(function (x) { var a = t - x * B; if (a >= 0 && a < 3) o.streak = Math.max(o.streak, 1.4 * Math.exp(-a * 1.8)); });
      // the system lights up one step at a time as the photo goes through it
      var pv = 0;
      if (b >= 68) RUN_AT.forEach(function (x, i) { if (b >= x) pv = i + h.inOut((t - x * B) / 0.55); });
      o.pipe = pv;
      // the camera
      var cam = [180, 320, 1, 0];
      if (b < 8) cam[2] = keys([[0, 1], [8 * B, 0.92]], t, h.smooth);
      else if (b < 12) cam[2] = keys([[8 * B, 1.08], [12 * B, 0.98]], t, h.smooth);
      else if (b < 16) cam[2] = keys([[12 * B, 1.1], [15.7 * B, 0.96]], t, h.smooth);
      else if (b < 24) cam[2] = keys([[16 * B, 1.12], [24 * B, 0.95]], t, h.smooth);
      else if (b < 32) cam[2] = keys([[24 * B, 1.1], [26.8 * B, 0.94], [32 * B, 0.9]], t, h.smooth);
      else if (b < 40) cam[2] = keys([[32 * B, 1.08], [36 * B, 1], [40 * B, 0.95]], t, h.smooth);
      else if (b < 56) {
        cam[2] = keys([[40 * B, 1.06], [52 * B, 1], [56 * B, 0.98]], t, h.smooth);
      }
      else if (b < 64) cam[2] = keys([[56 * B, 1.1], [60 * B, 0.92], [64 * B, 0.88]], t, h.smooth);
      else if (b < 70) cam[2] = b < 68 ? 1 : keys([[68 * B, 1.06], [70 * B, 1]], t, h.smooth);
      else if (b < 84) {
        // on each part as the photo reaches it (each move takes 0.7 s from its step); the search with
        // the photos it searches; out to the whole system after the answer
        var P = RUN.map(function (n, j) {
          var nd = ARCH.nodes[n], sc = REG_ARCH[2] / ARCH.box[0], x = REG_ARCH[0] + nd[0] * sc, y = REG_ARCH[1] - nd[1] * sc;
          return n === 3 ? [RUN_AT[j], 170, 374, 0.8] : [RUN_AT[j], x + (180 - x) * 0.3, y + 10, 0.68];
        });
        P.push([81.7, 180, 320, 1]);
        var K0 = [], K1 = [], K2 = [];
        P.forEach(function (q) { K0.push([q[0] * B, q[1]]); K1.push([q[0] * B, q[2]]); K2.push([q[0] * B, q[3]]); });
        var shift = function (K) { var out = []; K.forEach(function (p2, i) { if (i) out.push([p2[0], K[i - 1][1]]); out.push([p2[0] + 0.7, p2[1]]); }); return out; };
        cam[0] = keys(shift(K0), t); cam[1] = keys(shift(K1), t); cam[2] = keys(shift(K2), t);
        cam[3] = Math.sin(t * 0.4) * 0.1 * (b < 81.7 ? 1 : 0);
        o.blur = b < 81.7 ? 0.006 : 0.002;
      }
      else if (b < 92) cam[2] = keys([[84 * B, 1.1], [92 * B, 0.94]], t, h.smooth);
      else cam[2] = keys([[94 * B, 1.02], [100 * B, 0.94]], t, h.smooth);
      o.cam = cam;
      // the headline's band, kept clear of particles while the camera is close (up past the top of
      // the frame, and hard: the parts the camera has left behind would otherwise sit on the profile
      // bar, and the part the photo is in is bright)
      if (b >= 70 && b < 82.6) o.clear = [180, 40, 192, 133, h.clamp((b - 70) / 0.6, 0, 1) * h.clamp((82.6 - b) / 0.6, 0, 1) * 1.12];
    },

    // the drawing
    build: function (k) {
      var B = k.B, at = function (b) { return b * B; }, root = k.root, api = k.api, gl = api.gl;
      var c1 = k.story.c1, c2 = k.story.c2, BT = window.Shapes.btLayout;
      function head(b, lines, outB, o) {
        o = o || {};
        var L = k.lines(o.parent || root, o.x == null ? 24 : o.x, o.y || 120, lines, o.cls || 'st-h', { lh: o.lh || 34, anchor: o.anchor });
        return k.rise(L, at(b), { out: outB == null ? null : at(outB), stagger: o.stagger });
      }
      function sub(b, line, outB) { return head(b, [line], outB, { cls: 'st-s', y: 186, lh: 16 }); }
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
      // a label that stays pinned to a point of a particle picture (z: of a tilted one)
      var pinned = [];
      function pin(el, kind, x, y, dx, dy, from, to, z) { pinned.push({ el: el, kind: kind, x: x, y: y, z: z, dx: dx, dy: dy, from: from, to: to }); }
      var pp = [0, 0, 1];
      k.each(function (t) {
        for (var i = 0; i < pinned.length; i++) {
          var q = pinned[i];
          if (t < q.from || t > q.to) continue;
          api.project(q.kind, q.x, q.y, pp, q.z);
          q.el.setAttribute('transform', 'translate(' + (pp[0] + q.dx).toFixed(1) + ' ' + (pp[1] + q.dy).toFixed(1) + ')');
        }
      });
      // a HUD row: a label on the left and a value on the right
      function row(parent, y, label, cls, x) {
        k.text(parent, x || 24, y, label, 'st-m st-dim');
        return k.text(parent, 288, y, '', 'st-m ' + (cls || 'st-w'), { 'text-anchor': 'end' });
      }
      // a HUD line with an icon
      function iconLine(parent, y, icon, text, cls, icls) {
        var g = k.g(parent);
        k.icon(g, icon, 24, y - 10, 13, { class: 'st-ico ' + (icls || 'st-ico-acc') });
        k.text(g, 44, y, text, 'st-m ' + (cls || 'st-w'));
        return g;
      }
      // rows that come in one after another: [label, value, class]
      function rows(parent, y0, list, b0, step) {
        return list.map(function (q, i) {
          var g = k.g(parent), v = row(g, y0 + i * 18, q[0], q[2]);
          v.textContent = q[1];
          k.tl.set(g, { opacity: 0 }, 0); k.inn(g, at(b0 + i * step), { x: -6, dur: 0.4 });
          return v;
        });
      }

      /* ---------- 0: the cover ---------- */
      kicker(0.3, 'CASE 11', 'University project · 2026', 7.4);
      if (!gl) head(0.4, ['BRICK', 'TRACK'], 7.4, { cls: 'st-name', x: 180, y: 240, lh: 54, anchor: 'middle' });
      var cs = head(3.2, ['Which step is this build on?', '*One photo tells.*'], 7.3, { cls: 'st-sub', x: 180, y: 372, lh: 24, anchor: 'middle' });
      k.shine(cs.items[1], at(4.4), 1.1);

      /* ---------- 8: the question ---------- */
      kicker(8, '01', 'The question', 15.6);
      head(8, ['LEGO instructions', '*go step by step.*'], 11.6);
      sub(8.3, 'Every step adds a few pieces to the model.', 11.6);
      // the steps' numbers, on their panels (here, and again when the photo is compared with them)
      var nums = k.g(root);
      for (var pn = 0; pn < 10; pn++) (function (pn) {
        var g = k.g(nums), gi = k.g(g);
        k.text(gi, 0, 0, String(pn + 1), 'st-m st-w', { 'text-anchor': 'end' });
        pin(g, 'manual', BT.px[pn % 2] + BT.hw - 0.045, BT.py[(pn / 2) | 0] + BT.hh - 0.04, 0, 9, at(8), at(40.2), 0);
        k.tl.set(gi, { opacity: 0 }, 0);
        k.inn(gi, at(8.4 + (pn + 0.6) * 0.25), { dur: 0.3 }); k.out(gi, at(11.7), { dur: 0.25 });
        k.inn(gi, at(33.3), { dur: 0.4 });
        // (once the best match locks, its number alone)
        if (pn !== 5) k.tl.to(gi, { opacity: 0.25, duration: 0.4 }, at(37.5));
        k.out(gi, at(39.7), { dur: 0.25 });
      })(pn);
      var qs = k.scene(at(8.6), at(12));
      k.text(qs, 24, 472, 'THE PROJECT’S SET', 'st-m st-dim');
      rows(qs, 492, [['PIECES', '198'], ['IN SCOPE', 'ITS FIRST 10 STEPS']], 9.2, 0.6);
      k.inn(qs, at(8.8), { y: 6, dur: 0.5 });
      k.out(qs, at(11.6), { y: 6, dur: 0.3 });
      head(12, ['A half-built model.', '_Which step is it?_'], 15.5);
      sub(12.3, 'You come back to it later. Where were you?', 15.5);

      /* ---------- 16: the idea ---------- */
      k.flash(at(16), 1);
      kicker(16, '02', 'The idea', 23.6);
      var sb = head(16.15, ['One photo', '*finds the step.*'], 19.6, { cls: 'st-h st-xl', y: 126, lh: 42 });
      k.shine(sb.items[1], at(17), 1);
      // the photo's frame round the build (the viewfinder; later, the crop), kept on it
      var VW = 0.8 * UNIT, VH = 0.53 * UNIT, vf = k.g(root), vfi = k.g(vf);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (s) {
        k.path(vfi, 'M' + (s[0] * VW) + ' ' + (s[1] * (VH - 18)) + 'L' + (s[0] * VW) + ' ' + (s[1] * VH) + 'L' + (s[0] * (VW - 18)) + ' ' + (s[1] * VH), { class: 'st-brk' });
      });
      k.tl.set(vfi, { opacity: 0 }, 0);
      k.inn(vfi, at(16.1), { dur: 0.3 }); k.out(vfi, at(19.6), { dur: 0.3 });
      k.inn(vfi, at(24.3), { dur: 0.3 }); k.out(vfi, at(27.6), { dur: 0.3 });
      k.each(function (t) {
        if (t < at(16) || t > at(28)) return;
        api.project('build', 0, 0.02, pp, 0);
        var e = t < at(20) ? k.keys([[at(16.1), 1.3], [at(16.9), 1]], t) : k.keys([[at(24.9), 1.4], [at(26.6), 1]], t);
        vf.setAttribute('transform', 'translate(' + pp[0].toFixed(1) + ' ' + pp[1].toFixed(1) + ') scale(' + (pp[2] / UNIT * e).toFixed(3) + ')');
      });
      // the answer, on the frame
      var ans = k.chip(vfi, 0, 0, 'Step 6', { dot: c2 });
      ans.g.setAttribute('transform', 'translate(' + (-ans.w / 2) + ' ' + (-VH) + ')');
      k.pop(ans.g, at(18.4), '0 ' + (-VH));
      k.tl.set(ans.g, { opacity: 0 }, at(19.9));
      var idea = k.scene(at(16.4), at(20));
      k.text(idea, 24, 466, 'AN EXAMPLE PHOTO', 'st-m st-dim');
      var ia = iconLine(idea, 488, 'check', 'THIS BUILD IS ON STEP 6 OF 10', 'st-w');
      k.tl.set(ia, { opacity: 0 }, 0); k.inn(ia, at(18.5), { x: -6, dur: 0.4 });
      k.inn(idea, at(16.6), { y: 6, dur: 0.5 });
      k.out(idea, at(19.6), { y: 6, dur: 0.3 });
      head(20, ['So you know', '*what comes next.*'], 23.6);
      sub(20.3, 'The page shows that step’s picture from the booklet.', 23.6);
      var nx = k.scene(at(20.4), at(24));
      k.text(nx, 24, 466, 'THE EXAMPLE, CONTINUED', 'st-m st-dim');
      rows(nx, 486, [['YOU ARE ON', 'STEP 6'], ['NEXT', 'STEP 7', 'st-acc-t']], 20.6, 1.5);
      k.inn(nx, at(20.5), { y: 6, dur: 0.5 });
      k.out(nx, at(23.6), { y: 6, dur: 0.3 });

      /* ---------- 24: how it works ---------- */
      k.flash(at(24), 0.6);
      kicker(24, '03', 'How it works', 39.6);
      head(24.1, ['First it cuts', '*the model out.*'], 27.6);
      sub(24.4, 'The desk and the loose pieces go.', 27.6);
      var cut = k.scene(at(24.6), at(28));
      k.text(cut, 24, 462, 'PREPROCESSING · OPENCV', 'st-m st-dim');
      rows(cut, 484, [['SEED', 'THE STRONG COLOURS'], ['GRABCUT', 'ADDS THE PALE PIECES'], ['OUT', 'ON WHITE · 512 × 512']], 25.2, 0.7);
      k.inn(cut, at(24.7), { y: 6, dur: 0.5 });
      k.out(cut, at(27.6), { y: 6, dur: 0.3 });
      head(28, ['Then a model', '*reads the photo.*'], 31.6);
      sub(28.3, 'It comes back as a list of numbers.', 31.6);
      // the numbers, as a strip of bars that fills as the model reads
      var emb = k.scene(at(28.2), at(32));
      var vgrad = k.grad('vec', [[0, c1], [1, c2]], { gradientUnits: 'userSpaceOnUse', x1: 24, x2: 288 });
      var bars = [];
      for (var bi = 0; bi < 48; bi++) {
        var bh = 4 + Math.round(k.hash(bi, 7) * 20);
        bars.push(k.rect(emb, 24 + bi * 5.5, 484 - bh, 3.5, bh, 1, { fill: vgrad, opacity: 0 }));
      }
      k.each(function (t) {
        if (t < at(28) || t > at(32)) return;
        var n = Math.round(k.clamp((t - at(28.5)) / (at(30.6) - at(28.5)), 0, 1) * 48);
        if (emb.__n === n) return;
        emb.__n = n;
        bars.forEach(function (r, i) { r.setAttribute('opacity', i < n ? 1 : 0); });
      });
      row(emb, 504, 'MODEL').textContent = 'DINOv3 · ViT-B/16';
      var en = row(emb, 522, 'ONE PHOTO IS');
      k.count(en, at(28.5), 1.3, 0, 3840, function (v) { return int(v) + ' NUMBERS'; });
      k.inn(emb, at(28.3), { y: 6, dur: 0.5 });
      k.out(emb, at(31.6), { y: 6, dur: 0.3 });
      head(32.1, ['It finds the', '*5 closest photos.*'], 35.6);
      sub(32.4, 'Among labeled photos of every step.', 35.6);
      var srch = k.scene(at(32.6), at(36));
      k.text(srch, 24, 472, 'SEARCH · PGVECTOR', 'st-m st-dim');
      rows(srch, 492, [['COMPARES BY', 'COSINE DISTANCE'], ['EXAMPLE TOP 5', 'STEPS 6 · 6 · 7 · 6 · 5', 'st-acc-t']], 33.2, 1.7);
      k.inn(srch, at(32.8), { y: 6, dur: 0.5 });
      k.out(srch, at(35.6), { y: 6, dur: 0.3 });
      head(36, ['Then compares', '*patch by patch.*'], 39.6);
      sub(36.3, 'The best match names the step.', 39.6);
      var rr = k.scene(at(36.4), at(40));
      k.text(rr, 24, 472, 'RERANK', 'st-m st-dim');
      rows(rr, 492, [['LOOKS AT', 'SMALL PATCHES OF THE MODEL'], ['ANSWER', 'STEP 6', 'st-acc-t']], 36.6, 1.1);
      k.inn(rr, at(36.5), { y: 6, dur: 0.5 });
      k.out(rr, at(39.6), { y: 6, dur: 0.3 });

      /* ---------- 40: the baseline ---------- */
      k.flash(at(40), 0.85);
      kicker(40, '04', 'First baseline', 51.6);
      head(40.1, ['Tested on 310', '*labeled photos.*'], 43.6);
      sub(40.4, '31 of every step, each tested against all the others.', 43.6);
      // the steps' numbers, at their rows (the last three alone, once the film is on them)
      var rl = k.scene(at(40.4), at(56));
      var rh = k.g(rl), rhi = k.g(rh);
      k.text(rhi, 0, 0, 'STEP', 'st-m st-tiny st-dim', { 'text-anchor': 'end' });
      pin(rh, 'photos', BT.tx0 - 0.045, BT.ty0 + BT.tdy * 0.72, 0, 3, at(40), at(56.2), 0);
      k.inn(rhi, at(40.6), { dur: 0.4 });
      for (var rw = 0; rw < 10; rw++) (function (rw) {
        var g = k.g(rl), gi = k.g(g);
        k.text(gi, 0, 0, String(rw + 1), 'st-m st-tiny st-w', { 'text-anchor': 'end' });
        pin(g, 'photos', BT.tx0 - 0.045, BT.ty0 - rw * BT.tdy, 0, 3, at(40), at(56.2), 0);
        k.tl.set(gi, { opacity: 0 }, 0);
        k.inn(gi, at(40.6 + rw * 0.2), { x: 5, dur: 0.4 });
        if (rw < 7) k.tl.to(gi, { opacity: 0.25, duration: 0.4 }, at(52.5));
      })(rw);
      k.tl.to(rhi, { opacity: 0.25, duration: 0.4 }, at(52.5));
      k.out(rl, at(55.7), { dur: 0.3 });
      var ph = k.scene(at(40.5), at(44));
      rows(ph, 484, [['RUN ON', '13 DEC 2026'], ['METHOD', 'LEAVE ONE OUT'], ['SO FAR', 'ONE DESK, ONE LIGHT']], 40.9, 0.6);
      k.out(ph, at(43.6), { y: 6, dur: 0.3 });
      // a figure that counts, with what it is under it
      function figure(b, to, line, note, outB) {
        var n = k.text(root, 24, 130, '', 'st-h st-xl', { fill: k.url('acc') });
        k.tl.set(n, { opacity: 0 }, 0);
        k.inn(n, at(b), { y: 12, dur: 0.6 }); k.out(n, at(outB), { y: -8 });
        k.count(n, at(b), 1.5, 0, to, function (v) { return Math.round(v) + '%'; });
        head(b + 0.2, [line], outB, { cls: 'st-h2', y: 160, lh: 25 });
        sub(b + 0.4, note, outB);
      }
      figure(44.1, 62.9, 'land on the exact step', '195 of the 310 photos.', 47.6);
      figure(48.1, 98.1, 'are within one step', '304 of the 310 photos.', 51.6);
      // the key: what a tile's colour says, and how many there are
      var key = k.scene(at(44.2), at(52));
      k.text(key, 24, 462, 'BASELINE · 13 DEC 2026', 'st-m st-dim');
      [['THE EXACT STEP', 195, '#34d399'], ['ONE STEP OFF', 109, '#fbb315'], ['FURTHER OFF', 6, '#f0484d']].forEach(function (q, i) {
        var g = k.g(key), y = 484 + i * 18;
        k.circle(g, 28, y - 3.4, 3.6, { fill: q[2] });
        var v = row(g, y, q[0], null, 40);
        k.count(v, at(44.5 + i * 0.5), 1.4, 0, q[1], function (x) { return int(x); });
        k.tl.set(g, { opacity: 0 }, 0); k.inn(g, at(44.5 + i * 0.5), { x: -6, dur: 0.4 });
      });
      k.inn(key, at(44.3), { y: 6, dur: 0.5 });
      k.out(key, at(51.6), { y: 6, dur: 0.3 });

      /* ---------- 52: where it struggles ---------- */
      kicker(52, '05', 'Where it struggles', 63.6);
      head(52.1, ['Steps 8, 9 and 10', '_get mixed up._'], 55.6);
      sub(52.4, 'With each other: nearly always just one step off.', 55.6);
      var mix = k.scene(at(52.4), at(56));
      k.text(mix, 24, 462, 'ON THE EXACT STEP', 'st-m st-dim');
      rows(mix, 484, [['STEPS 1 – 4', '119 OF 124'], ['STEPS 5 – 7', '50 OF 93'], ['STEPS 8 – 10', '26 OF 93', 'st-hot']], 52.7, 0.6);
      k.inn(mix, at(52.5), { y: 6, dur: 0.5 });
      k.out(mix, at(55.6), { y: 6, dur: 0.3 });
      head(56.1, ['They differ by', '_one small piece._'], 59.6);
      sub(56.4, 'In a photo of the whole model, that is very little.', 59.6);
      var sm = k.scene(at(56.6), at(60));
      k.text(sm, 24, 466, 'WHAT THE LAST STEPS ADD', 'st-m st-dim');
      rows(sm, 486, [['STEP 9', 'ONE 1 × 2 BRICK'], ['STEP 10', 'TWO SMALL PIECES']], 57.6, 0.6);
      k.inn(sm, at(56.8), { y: 6, dur: 0.5 });
      k.out(sm, at(59.6), { y: 6, dur: 0.3 });
      head(60, ['So far: one desk,', '_one light._'], 63.6);
      sub(60.3, 'Every photo was taken the same way.', 63.6);
      var nt = k.scene(at(60.3), at(64));
      k.text(nt, 24, 466, 'NOT TESTED YET', 'st-m st-dim');
      ['DIMMER LIGHT', 'HARSH LIGHT', 'OTHER BACKGROUNDS'].forEach(function (s, i) {
        var g = k.g(nt);
        k.text(g, 24, 486 + i * 17, '?', 'st-m st-amber');
        k.text(g, 40, 486 + i * 17, s, 'st-m st-w');
        k.tl.set(g, { opacity: 0 }, 0); k.inn(g, at(60.5 + i), { x: -6, dur: 0.4 });
      });
      k.inn(nt, at(60.4), { y: 6, dur: 0.5 });
      k.out(nt, at(63.6), { y: 6, dur: 0.3 });

      /* ---------- 64: the stack ---------- */
      kicker(64, '06', 'The stack', 67.8);
      head(64, ['Built with'], 67.4);
      var stk = k.scene(at(64), at(68.2)), tools = ['Python', 'OpenCV', 'PyTorch', 'DINOv3', 'FastAPI', 'PostgreSQL', 'pgvector', 'Docker', 'nginx'];
      var dotc = ['#38bdf8', '#34d399', c1, '#a78bfa', '#34d399', '#94a3b8', '#38bdf8', '#38bdf8', '#34d399'];
      var sx = 24, sy = 176;
      tools.forEach(function (name, j) {
        var c = k.chip(stk, 0, 0, name, { dot: dotc[j] }), maxX = sy > 300 ? 288 : 336;
        if (sx + c.w > maxX) { sx = 24; sy += 36; }
        c.g.setAttribute('transform', 'translate(' + sx + ' ' + sy + ')');
        var ox = sx + c.w / 2;
        sx += c.w + 8;
        k.tl.fromTo(c.g, { opacity: 0, scale: k.reduce ? 1 : 1.9, svgOrigin: ox + ' ' + sy }, { opacity: 1, scale: 1, svgOrigin: ox + ' ' + sy, duration: 0.7, ease: 'expo.out' }, at(64.4) + j * 0.09);
        k.tl.to(c.g, { opacity: 0, scale: k.reduce ? 1 : 0.6, svgOrigin: ox + ' ' + sy, duration: 0.4, ease: 'power2.in' }, at(67.3) + j * 0.02);
      });
      head(65.5, ['The model runs on our own server.', 'In progress: Blender renders and a phone app.'], 67.4, { cls: 'st-s', y: sy + 40, lh: 16, stagger: 0.06 });

      /* ---------- 68: how it fits, one photo through it ---------- */
      kicker(68, '07', 'How it fits', 83.6);
      head(68, ['How it fits together.'], 69.8, { cls: 'st-h st-h-m', y: 122, lh: 30 });
      // [node, name, what, where the label goes (r right of it, l left of it, b below it), when it lights]
      var NODE = [
        [ARCH.nodes[0], 'Photo', 'web page · phone camera', 'r', 70], [ARCH.nodes[1], 'Preprocess', 'OpenCV · GrabCut', 'l', 72],
        [ARCH.nodes[2], 'DINOv3', 'ViT-B/16 · FastAPI', 'r', 74], [ARCH.nodes[3], 'pgvector', 'PostgreSQL · HNSW', 'l', 76],
        [ARCH.nodes[4], 'Labeled photos', '31 per step', 'b', 76], [ARCH.nodes[5], 'Patch rerank', 'patches of the model', 'b', 78],
        [ARCH.nodes[6], 'Step', 'and its instructions', 'l', 80]
      ];
      var arc = k.scene(at(68), at(84.4)), labels = [];
      NODE.forEach(function (n) {
        var g = k.g(arc), gi = k.g(g), side = n[3], anc = side === 'b' ? 'middle' : side === 'l' ? 'end' : 'start';
        k.text(gi, 0, 0, n[1], 'st-lab', { 'text-anchor': anc });
        var st = k.text(gi, 0, 13, n[2], 'st-m st-dim st-tiny', { 'text-anchor': anc });
        // (once the camera is out on the whole system, the names alone, so that they do not crowd)
        k.tl.to(st, { opacity: 0, duration: 0.4 }, at(81.7));
        k.tl.set(gi, { opacity: 0 }, 0);
        k.inn(gi, at(n[4]) + 0.15, { dur: 0.6, x: side === 'l' ? 10 : side === 'r' ? -10 : 0, y: side === 'b' ? -6 : 0 });
        labels.push({ g: g, nd: n[0], side: side, anc: anc, r: n[0][2] === 1 ? 0.13 : 0.105 });
      });
      k.each(function (t) {
        if (t < at(68) || t > at(84.4)) return;
        labels.forEach(function (q) {
          api.project('arch', q.nd[0], q.nd[1], pp);
          var R = q.r * pp[2], x = pp[0] + (q.side === 'r' ? R + 9 : q.side === 'l' ? -(R + 9) : 0), y = pp[1] + (q.side === 'b' ? R + 14 : 0), op = 1;
          q.g.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
          // (during the run, a label that leaves the picture fades out: up into the step's headline,
          // down into the caption, or off either side)
          if (t >= at(70)) {
            if (!q.w) q.w = [].slice.call(q.g.querySelectorAll('text')).map(function (tx) { return tx.getComputedTextLength(); });
            var w = t >= at(82) ? q.w[0] : Math.max.apply(null, q.w), lx = q.anc === 'end' ? x - w : q.anc === 'middle' ? x - w / 2 : x;
            op = k.clamp((y - 178) / 26, 0, 1) * k.clamp((500 - y - 13) / 20, 0, 1) * k.clamp((lx - 4) / 14, 0, 1) * k.clamp((296 - lx - w) / 14, 0, 1);
          }
          if (q.op !== op) { q.g.style.opacity = op; q.op = op; }
        });
      });
      var STEPS = [
        ['Photo', 'From the web page, or a phone’s camera.'], ['Clean', 'OpenCV cuts the model out of the photo.'],
        ['Embed', 'DINOv3 turns it into 3,840 numbers.'], ['Search', 'pgvector finds the 5 closest photos.'],
        ['Rerank', 'Patch by patch, the best one wins.'], ['Step', 'The page shows that step’s instructions.']
      ];
      var rail = k.scene(at(70), at(83.8));
      var segs = STEPS.map(function (s2, j) { return k.rect(rail, 24 + j * 45, 96, 41, 2.5, 1.25, { class: 'st-seg' }); });
      k.inn(rail, at(70), { dur: 0.4 });
      function stepAt(t) { var j = -1; RUN_AT.forEach(function (x, i) { if (t >= at(x)) j = i; }); return j; }
      k.each(function (t) {
        if (t < at(70) || t > at(84)) return;
        var curStep = stepAt(t);
        segs.forEach(function (sg, j) { var c = j < curStep ? 'st-seg past' : j === curStep ? 'st-seg cur' : 'st-seg'; if (sg.getAttribute('class') !== c) sg.setAttribute('class', c); });
      });
      STEPS.forEach(function (s2, j) {
        var b0 = RUN_AT[j], b1 = j < 5 ? b0 + 1.6 : 83.6;
        head(b0 + 0.08, ['*0' + (j + 1) + '* ' + s2[0]], b1, { cls: 'st-h', y: 136, lh: 34 });
        head(b0 + 0.22, [s2[1]], b1, { cls: 'st-b', y: 160, lh: 18 });
      });
      // a ring that locks on to the part the photo is in
      var NX = ARCH.nodes;
      var ring = k.g(root), rg1 = k.circle(ring, 0, 0, 20, { class: 'st-ring' }), rg2 = k.circle(ring, 0, 0, 26, { class: 'st-ring2' });
      k.tl.set(ring, { opacity: 0 }, 0);
      k.inn(ring, at(70.2), { dur: 0.4 }); k.out(ring, at(83.2));
      var pa = [0, 0, 1], pb = [0, 0, 1];
      k.each(function (t) {
        if (t < at(70) || t > at(84)) return;
        var j = Math.max(0, stepAt(t)), u = k.inOut((t - at(RUN_AT[j])) / 0.7);
        var A = NX[RUN[Math.max(0, j - 1)]], Bn = NX[RUN[j]];
        api.project('arch', Bn[0], Bn[1], pb);
        api.project('arch', A[0], A[1], pa);
        var x = j ? k.lerp(pa[0], pb[0], u) : pb[0], y = j ? k.lerp(pa[1], pb[1], u) : pb[1], R = (Bn[2] === 1 ? 0.15 : 0.12) * pb[2];
        ring.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
        rg1.setAttribute('r', R.toFixed(1)); rg2.setAttribute('r', (R + 6 + 2 * Math.sin(t * 5)).toFixed(1));
        rg2.style.strokeDashoffset = (-t * 30).toFixed(1);
      });

      /* ---------- 84: my part ---------- */
      kicker(84, '08', 'My part', 91.6);
      head(84.15, ['A team of three.', '*My part: the data.*'], 87.6);
      sub(84.5, 'At Hochschule Hof, since October 2026.', 87.6);
      var mp = k.scene(at(84.4), at(88));
      ['THE PREPROCESSING ALGORITHM', 'THE DATASET’S MANIFEST', 'THE 10 REFERENCE IMAGES', 'THE BASELINE EVALUATION'].forEach(function (s, i) {
        var g = iconLine(mp, 462 + i * 18, 'check', s, 'st-w');
        k.tl.set(g, { opacity: 0 }, 0); k.inn(g, at(84.8 + i * 0.6), { x: -6, dur: 0.4 });
      });
      k.out(mp, at(87.6), { y: 6, dur: 0.3 });
      head(88, ['Next:', '*harder photos.*'], 91.6);
      sub(88.3, 'So the numbers hold outside one room.', 91.6);
      var nxt = k.scene(at(88.3), at(92));
      k.text(nxt, 24, 462, 'IN PROGRESS, NOT MERGED YET', 'st-m st-dim');
      rows(nxt, 484, [['TEST PHOTOS', 'NEW LIGHT, NEW BACKGROUNDS'], ['SYNTHETIC', 'RENDERS FROM BLENDER'], ['MOBILE', 'A PHONE APP · EXPO']], 88.7, 0.6);
      k.inn(nxt, at(88.4), { y: 6, dur: 0.5 });
      k.out(nxt, at(91.6), { y: 6, dur: 0.3 });

      /* ---------- 92: the end ---------- */
      kicker(93.6, 'CASE 11', 'University project · 2026', 99.6);
      if (!gl) head(93.8, ['BRICK', 'TRACK'], 99.6, { cls: 'st-name', x: 180, y: 240, lh: 54, anchor: 'middle' });
      k.flash(at(96), 0.9);
      var hm = head(96.2, ['From a photo', '*to the step.*'], 99.5, { cls: 'st-h2 st-h2-l', x: 180, y: 368, lh: 30, anchor: 'middle' });
      k.shine(hm.items[1], at(97.2), 1);
      head(97, ['Double-tap to like · Swipe up for the next project'], 99.5, { cls: 'st-s', x: 180, y: 428, lh: 16, anchor: 'middle' });
    }
  });
})();
