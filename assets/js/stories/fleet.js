/* The Fleet reporting explainer (see story.js). 108 beats, about 65 seconds, on the part of the
   score from 100.8 s: quiet under the problem, the drop on "So I rebuilt it", and its big hits
   (every 8 beats from there) on the cuts to the results, the architecture, the run and the end.

     0  cover        the particles spell the name
     8  the problem  a clock races (reports took hours), then it all crashes, in red
    24  the fix      on the drop: work runs on parallel lanes, a gate holds it back by capacity;
                     then AI reads every report (a spreadsheet, scanned)
    40  results      the numbers, one per hit, each with a small chart
    60  the stack    every tool, as chips
    64  architecture the particles draw the system; each part lights up with its name
    80  one report   the camera follows one report through it, step by step
   101  end          back to the name: hours to minutes */
(function () {
  'use strict';
  var Story = window.Story;
  if (!Story) return;

  // the system, as particles: [x, y, kind, step, name]; kinds 0 card, 1 orb, 2 hexagon,
  // 3 database, 4 person, 5 chart. Steps light up in order (the run's steps).
  var ARCH = {
    seed: 406, sy: 1, gh: 1.1, box: [0.66, 0.74],
    nodes: [
      [0, 0.62, 4, 1, 'Sales team'], [0, 0.34, 0, 2, 'Web platform'], [0, 0.06, 2, 3, 'Concurrency control'],
      [-0.36, -0.24, 3, 4, 'SQL Server'], [0.36, -0.24, 3, 4, 'Redis'],
      [-0.36, -0.56, 0, 5, 'Excel report'], [0.36, -0.56, 1, 6, 'AI analysis']
    ],
    edges: [[0, 1], [1, 2], [2, 3], [2, 3], [2, 4], [2, 4], [3, 5], [4, 5], [5, 6], [6, 0]],
    bend: [0, 0, 0.22, -0.12, -0.22, 0.12, 0, 0.16, -0.2, -0.62],
    estep: [null, null, null, null, null, null, null, null, null, 7]
  };
  function num(lines, seed) {
    return function (N, Shapes, FONT) { return Shapes.text(N, lines, FONT, seed, { px: 220, edge: 0.32, stretch: 'expanded' }); };
  }

  Story.define('fleet', {
    word: ['FLEET', 'REPORTING'],
    music: 100.8,
    shapes: {
      word: { reg: [180, 262, 152, 70] },
      clock: { gen: function (N, S) { return S.clock(N); }, fx: 40, reg: [180, 290, 112, 112], sway: 0.06 },
      lanes: { gen: function (N, S) { return S.lanes(N); }, fx: 41, reg: [180, 292, 158, 112], box: [1.02, 0.72], sway: 0.02 },
      sheet: { gen: function (N, S) { return S.sheet(N); }, fx: 42, reg: [180, 290, 140, 100], sway: 0.05, tilt: [0.12, -0.05] },
      speed: { layer: 4, fx: 4, reg: [180, 248, 150, 76] },
      n99: { gen: num(['~99%'], 91), fx: 1, reg: [180, 248, 150, 76] },
      n0: { gen: num(['0'], 92), fx: 1, reg: [180, 248, 150, 86] },
      n50: { gen: num(['+50%'], 93), fx: 1, reg: [180, 248, 150, 76] },
      n80: { gen: num(['+80%'], 94), fx: 1, reg: [180, 248, 150, 76] },
      arch: { gen: function (N, S) { return S.pipe(N, ARCH); }, fx: 15, reg: [180, 330, 150, 190], box: ARCH.box, sway: 0.012, gain: 1.3 }
    },

    // the particles' film and the sounds, in beats
    plan: function (k) {
      k.seg(0, 3, 'scatter', 'word', 1);
      k.ev(0, 'whoosh', 0.5); k.ev(3, 'impact', 0.45, true); k.ev(7.3, 'whoosh', 0.4);
      // the problem: the clock races, then everything crashes
      k.seg(8, 2, 'word', 'clock', 0); k.ev(8, 'impact', 0.55, true);
      [9, 10, 11, 12, 12.75, 13.5, 14, 14.5, 14.9, 15.25, 15.55, 15.8].forEach(function (b) { k.ev(b, 'tick', 0.32, false, 1.7); });
      k.seg(16, 1.2, 'clock', 'scatter', 1); k.ev(16, 'impact', 0.95, true); k.ev(16, 'whoosh', 0.5);
      [17, 18.5, 20, 21.5].forEach(function (b) { k.ev(b, 'impact', 0.42, true); });
      k.ev(19.25, 'riser', 0.75);
      // the drop: parallel lanes; then AI reads the report
      k.seg(24, 2, 'scatter', 'lanes', 2); k.ev(24, 'impact', 1, true);
      [25, 26, 27, 28.5].forEach(function (b) { k.ev(b, 'tick', 0.3, false, 1.4); });
      k.ev(31.5, 'tick', 0.45, false, 0.8); k.ev(33.5, 'tick', 0.4, false, 1.3);
      k.seg(34, 2, 'lanes', 'sheet', 3); k.ev(34, 'whoosh', 0.45); k.ev(36, 'impact', 0.35, true);
      [36.8, 37.9, 38.7].forEach(function (b) { k.ev(b, 'tick', 0.4, false, 1.5); });
      // results: one number per hit
      k.ev(39.4, 'whoosh', 0.5);
      k.seg(40, 1.4, 'sheet', 'speed', 2); k.ev(40, 'impact', 0.9, true);
      k.seg(44, 1.4, 'speed', 'n99', 1); k.ev(43.5, 'whoosh', 0.35); k.ev(44, 'impact', 0.6, true);
      k.seg(48, 1.4, 'n99', 'n0', 1); k.ev(47.5, 'whoosh', 0.35); k.ev(48, 'impact', 0.85, true);
      k.seg(52, 1.4, 'n0', 'n50', 2); k.ev(51.5, 'whoosh', 0.35); k.ev(52, 'impact', 0.6, true);
      k.seg(56, 1.4, 'n50', 'n80', 1); k.ev(55.5, 'whoosh', 0.35); k.ev(56, 'impact', 0.85, true);
      // the stack, then the architecture
      k.seg(60, 1.6, 'n80', 'scatter', 1); k.ev(59.5, 'whoosh', 0.5); k.ev(60, 'impact', 0.5, true);
      [60.6, 61.2, 61.8, 62.4].forEach(function (b) { k.ev(b, 'tick', 0.3, false, 1.6); });
      k.seg(63.5, 2.5, 'scatter', 'arch', 2); k.ev(63.4, 'whoosh', 0.6); k.ev(64, 'impact', 0.85, true);
      [66.4, 67.9, 69.4, 70.9, 72.4, 73.9, 75.4].forEach(function (b) { k.ev(b, 'tick', 0.42, false, 1.2); });
      // one report through it
      k.ev(79.5, 'whoosh', 0.4); k.ev(80, 'impact', 0.6, true);
      [83, 86, 89, 92, 95, 98].forEach(function (b) { k.ev(b, 'tick', 0.5, false, 1.1); k.ev(b - 0.2, 'whoosh', 0.18); });
      // and back to the name
      k.ev(99.25, 'riser', 0.6);
      k.seg(101, 3, 'arch', 'word', 1); k.ev(101, 'whoosh', 0.55); k.ev(104, 'impact', 1, true);
      return 108;
    },

    // the particles' values at time t
    fx: function (t, o, h) {
      var B = h.B, b = t / B, keys = h.keys;
      // the clock's minute hand: faster and faster, then stops when it all crashes
      var tau = h.clamp((b - 9) / 7, 0, 1);
      o.u[0] = 7 * B * (1.5 * tau + 14.5 * tau * tau * tau / 3);
      // lanes open in pairs from the middle; the gate holds work back when capacity runs low
      o.u[1] = keys([[25 * B, 0], [26 * B, 1], [27 * B, 2], [28 * B, 3], [29.5 * B, 4], [31.4 * B, 4], [32 * B, 2], [33 * B, 2], [33.6 * B, 4]], t);
      o.u[3] = keys([[31.4 * B, 0], [32 * B, 1], [33 * B, 1], [33.6 * B, 0]], t);
      // the scan line runs down the spreadsheet
      o.u[2] = h.clamp((t - 36.2 * B) / (2.8 * B), 0, 1);
      // colour: the accent, then amber and red as it goes wrong, and back on the drop
      var m = b < 24 ? keys([[9 * B, 0], [15 * B, 0.45], [16 * B, 1]], t) : 0;
      if (m > 0) {
        var AMB = [1, 0.37, 0.02], RED = [1, 0.02, 0.045], RED2 = [1, 0.15, 0.04];
        if (m < 0.5) { o.c1 = h.mixc(h.c1, AMB, m * 2); o.c2 = h.mixc(h.c2, AMB, m * 2); }
        else { o.c1 = h.mixc(AMB, RED, (m - 0.5) * 2); o.c2 = h.mixc(AMB, RED2, (m - 0.5) * 2); }
      }
      // the crash: turbulence and colour fringes on every hit; darkness just before the drop
      var hits = [16, 17, 18.5, 20, 21.5], ab = 0;
      hits.forEach(function (x) { var a = t - x * B; if (a >= 0) ab = Math.max(ab, Math.exp(-a * 5)); });
      if (b >= 16 && b < 24) { o.chaos = 0.35 + ab * 0.8; o.aberr = ab * 0.014; }
      o.bright = keys([[23.1 * B, 1], [23.75 * B, 0.2], [24 * B, 1.35], [25.5 * B, 1]], t);
      [24, 40, 64, 104].forEach(function (x) { var a = t - x * B; if (a >= 0 && a < 3) o.streak = Math.max(o.streak, 1.4 * Math.exp(-a * 1.8)); });
      // the system lights up part by part; then dims and lights again, one step at a time, as
      // one report goes through it
      var v = 0;
      if (b >= 64 && b < 79.6) [66.4, 67.9, 69.4, 70.9, 72.4, 73.9, 75.4].forEach(function (x, i) { if (b >= x) v = i + h.inOut((t - x * B) / 0.55); });
      else if (b >= 79.6 && b < 80) v = 7 * (1 - h.clamp((t - 79.6 * B) / (0.35 * B), 0, 1));
      else if (b >= 80) [80, 83, 86, 89, 92, 95, 98].forEach(function (x, i) { if (b >= x) v = i + h.inOut((t - x * B) / 0.55); });
      o.pipe = v;
      // the camera: slow pushes in; in the run it follows the report from part to part
      var cam = [180, 320, 1, 0];
      if (b < 8) cam[2] = keys([[0, 1], [8 * B, 0.92]], t, h.smooth);
      else if (b < 16) { cam[1] = 300; cam[2] = keys([[8 * B, 1], [16 * B, 0.84]], t, h.smooth); }
      else if (b < 24) cam[2] = 1;
      else if (b < 34) { cam[0] = keys([[24 * B, 172], [34 * B, 188]], t, h.smooth); cam[2] = keys([[24 * B, 1.04], [34 * B, 0.95]], t, h.smooth); }
      else if (b < 40) { cam[1] = 300; cam[2] = keys([[34 * B, 1], [40 * B, 0.86]], t, h.smooth); }
      else if (b < 60) { var nb = 40 + Math.floor((b - 40) / 4) * 4; cam[2] = keys([[nb * B, 1.08], [(nb + 4) * B, 0.98]], t, h.smooth); }
      else if (b < 80) cam[2] = b < 64 ? 1 : keys([[64 * B, 1.06], [79.5 * B, 0.94]], t, h.smooth);
      else if (b < 103) {
        var P = [[80, 180, 200, 0.66], [83, 180, 256, 0.66], [86, 180, 318, 0.66], [89, 180, 380, 0.72], [92, 104, 452, 0.66], [95, 256, 452, 0.66], [98, 200, 322, 1], [101, 180, 320, 1.02]];
        var K0 = [], K1 = [], K2 = [];
        P.forEach(function (q) { K0.push([q[0] * B, q[1]]); K1.push([q[0] * B, q[2]]); K2.push([q[0] * B, q[3]]); });
        // (each move takes 0.9 s from its step)
        var shift = function (K) { var out = []; K.forEach(function (p2, i) { if (i) out.push([p2[0], K[i - 1][1]]); out.push([p2[0] + 0.9, p2[1]]); }); return out; };
        cam[0] = keys(shift(K0), t); cam[1] = keys(shift(K1), t); cam[2] = keys(shift(K2), t);
        cam[3] = Math.sin(t * 0.4) * 0.12;
        o.blur = b < 98 ? 0.006 : 0.002;
      } else cam[2] = keys([[103 * B, 1.02], [108 * B, 0.94]], t, h.smooth);
      o.cam = cam;
    },

    // the drawing
    build: function (k) {
      var B = k.B, at = function (b) { return b * B; }, root = k.root, api = k.api, gl = api.gl;
      var c1 = k.story.c1, c2 = k.story.c2, AMBER = '#ffb020', RED = '#ff3b4e';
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
      // a camera shake for the HUD on the crash hits
      var shakeAt = [16, 17, 18.5, 20, 21.5].map(at);
      k.each(function (t) {
        var a = 0;
        shakeAt.forEach(function (x) { var age = t - x; if (age >= 0 && age < 0.6) a = Math.max(a, (1 - age / 0.6) * (x === shakeAt[0] ? 7 : 4)); });
        if (k.reduce) a = 0;
        if (!a && root.__a === 0) return;
        root.__a = a;
        var j = Math.floor(t * 40);
        root.setAttribute('transform', a ? 'translate(' + ((k.hash(j, 3) - 0.5) * a).toFixed(2) + ' ' + ((k.hash(j, 4) - 0.5) * a).toFixed(2) + ')' : '');
      });

      /* ---------- 0: the cover ---------- */
      kicker(0.3, 'CASE 06', 'Insurance · Sompo · 2023–26', 7.4);
      if (!gl) head(0.4, ['FLEET', 'REPORTING'], 7.4, { cls: 'st-name', x: 180, y: 250, lh: 54, anchor: 'middle' });
      var cs = head(3.2, ['Sales reports, from hours to *minutes.*'], 7.3, { cls: 'st-sub', x: 180, y: 372, lh: 24, anchor: 'middle' });
      k.shine(cs.items[0], at(4.4), 1.1);

      /* ---------- 8: the problem ---------- */
      kicker(8, '01', 'The problem', 23.5);
      head(8, ['Sales relied on', 'fleet reports.'], 12.6);
      head(13, ['Each one ran', 'for _hours._'], 15.6);
      var crash = head(16, ['And it kept', '_crashing._'], 23.4);
      k.glitch(crash.items[1], shakeAt, 0.45);
      k.glitch(crash.items[0], [at(16), at(20)], 0.3);
      // a report that crawls along
      var pr = k.scene(at(9.6), at(16.75));
      var prl = k.text(pr, 24, 436, 'GENERATING REPORT', 'st-m st-dim');
      var prd = k.text(pr, 136, 436, '', 'st-m st-dim');
      var prh = k.text(pr, 288, 436, 'HOURS…', 'st-m st-hot', { 'text-anchor': 'end' });
      var prf = k.text(pr, 24, 436, 'REPORT FAILED', 'st-m st-hot');
      k.rect(pr, 24, 446, 264, 3, 1.5, { class: 'st-track' });
      var prb = k.rect(pr, 24, 446, 6, 3, 1.5, { fill: k.url('hot') });
      k.inn(pr, at(9.6), { y: 8, dur: 0.5 });
      k.tl.set(prf, { opacity: 0 }, 0); k.tl.set(prf, { opacity: 1 }, at(16)); k.tl.set([prl, prd, prh], { opacity: 0 }, at(16));
      k.out(pr, at(16.4), { y: 6, dur: 0.2 });
      k.each(function (t) {
        if (t < at(9.6) || t > at(16.8)) return;
        var u = k.clamp((t - at(10)) / at(6), 0, 1);
        prb.setAttribute('width', (264 * (0.025 + 0.22 * Math.pow(u, 0.8))).toFixed(1));
        prd.textContent = '...'.slice(0, 1 + Math.floor(t * 3) % 3);
      });
      // three, four crashes a week
      var wk = k.scene(at(16.75), at(23.6));
      k.inn(k.text(wk, 24, 434, 'EVERY WEEK', 'st-m st-dim'), at(16.75), { y: 4, dur: 0.4 });
      ['MON', 'TUE', 'WED', 'THU', 'FRI'].forEach(function (dn, i) {
        var x = 24 + i * 53, g = k.g(wk);
        k.rect(g, x, 444, 47, 42, 8, { class: 'st-day' });
        k.text(g, x + 7, 456, dn, 'st-m st-dim st-tiny');
        k.inn(g, at(16.75) + i * 0.05, { y: 10 });
        var hit = { 0: 17, 2: 18.5, 3: 20, 4: 21.5 }[i];
        if (hit != null) {
          var xi = k.icon(g, 'x', x + 13.5, 452, 20, { class: 'st-ico st-ico-hot' });
          if (i === 4) xi.setAttribute('opacity', 0.5);
          k.pop(xi, at(hit), (x + 23.5) + ' 462', { from: 2.4, ease: 'expo.out', dur: 0.4 });
          var rb = k.rect(g, x, 444, 47, 42, 8, { class: 'st-day-hot' });
          k.inn(rb, at(hit), { dur: 0.25 }); k.out(rb, at(hit) + 0.3, { dur: 0.6 });
        }
      });
      head(22, ['3–4 crashes a week, each fixed by hand.'], 23.4, { cls: 'st-s st-hot-s', y: 508, lh: 16 });

      /* ---------- 24: the fix ---------- */
      k.flash(at(24), 1);
      kicker(24, '02', 'The fix', 39.6);
      var rb2 = head(24.15, ['So I *rebuilt* it.'], 27.6, { cls: 'st-h st-xl', y: 126, lh: 42 });
      k.shine(rb2.items[0], at(25), 1);
      head(25, ['I led the redesign, end to end.'], 27.5, { cls: 'st-b', y: 152, lh: 20 });
      head(28, ['Reports now run', 'in *parallel.*'], 33.6);
      // what the lanes are
      var ll = k.scene(at(26), at(34));
      [['QUEUE', -0.72, 0.15, 'st-dim'], ['CAPACITY GATE', -0.22, 0.32, 'st-acc-t'], ['PARALLEL JOBS', 0.64, 0.74, 'st-dim']].forEach(function (q, i) {
        var g = k.g(ll), tx = k.text(g, 0, 0, q[0], 'st-m ' + q[3], { 'text-anchor': 'middle' });
        void tx;
        pin(g, 'lanes', q[1], q[2], 0, 0, at(26), at(34));
        k.inn(g, at(26.4) + i * 0.25, { dur: 0.5 });
      });
      // the capacity it has, and what the gate does with it
      var cap = k.scene(at(26), at(34));
      k.text(cap, 24, 434, 'CAPACITY', 'st-m st-dim');
      k.rect(cap, 24, 444, 264, 4, 2, { class: 'st-track' });
      var capb = k.rect(cap, 24, 444, 10, 4, 2, { fill: k.url('acc') });
      // (what the gate is doing, on the same line as the label, over a full-width meter)
      var add = k.text(cap, 288, 434, 'ADDING WORK', 'st-m st-acc-t', { 'text-anchor': 'end' });
      var hold = k.text(cap, 288, 434, 'HOLDING BACK', 'st-m st-amber', { 'text-anchor': 'end' });
      k.inn(cap, at(26.2), { y: 8 });
      var capK = [[25 * B, 0.3], [27 * B, 0.7], [29.5 * B, 0.92], [31.4 * B, 0.9], [32 * B, 0.16], [33 * B, 0.2], [33.6 * B, 0.86]];
      k.each(function (t) {
        if (t < at(25.5) || t > at(34)) return;
        var c = k.keys(capK, t), hb = k.keys([[31.4 * B, 0], [31.8 * B, 1], [33.1 * B, 1], [33.5 * B, 0]], t);
        capb.setAttribute('width', (264 * c).toFixed(1));
        capb.setAttribute('fill', hb > 0.5 ? AMBER : k.url('acc'));
        add.style.opacity = 1 - hb; hold.style.opacity = hb;
      });
      head(29, ['Adaptive concurrency adds work when there is', 'capacity, and holds it back when there isn’t.'], 33.5, { cls: 'st-s', y: 478, lh: 16, stagger: 0.06 });
      // then AI reads every report
      head(34, ['Then AI reads', 'every *report.*'], 39.6);
      var ai = k.scene(at(36.4), at(39.8));
      var ch1 = k.chip(ai, 24, 446, 'Patterns', { dot: c1 });
      var ch2 = k.chip(ai, 24 + ch1.w + 8, 446, 'Anomalies', { dot: AMBER });
      var ch3 = k.chip(ai, 24, 480, 'Insights for sales', { dot: c2 });
      k.pop(ch1.g, at(36.8), (24 + ch1.w / 2) + ' 446');
      k.pop(ch2.g, at(37.9), (32 + ch1.w + ch2.w / 2) + ' 446');
      k.pop(ch3.g, at(38.7), (24 + ch3.w / 2) + ' 480');
      k.text(ai, 24, 430, 'AI ANALYSIS · EXCEL REPORTS', 'st-m st-dim');

      /* ---------- 40: the results ---------- */
      k.flash(at(40), 0.85);
      kicker(40, '03', 'The results', 59.6);
      function result(b, big, label, sub) {
        var g = k.scene(at(b), at(b + 4) - 0.03);
        if (!gl) { var n = k.text(g, 180, 280, big, 'st-num', { 'text-anchor': 'middle' }); k.pop(n, at(b), '180 250', { from: 1.4, ease: 'expo.out' }); }
        // (a label that would run under the like and comment buttons takes two lines)
        head(b + 0.25, [].concat(label), b + 3.55, { parent: g, cls: 'st-h2', y: 362, lh: 25 });
        if (sub) head(b + 0.5, [sub], b + 3.6, { parent: g, cls: 'st-s', y: 384, lh: 16 });
        return g;
      }
      // 98%: hours, now minutes
      var r1 = result(40, '98%', 'faster report generation', 'Hours became minutes.');
      k.text(r1, 24, 425, 'BEFORE', 'st-m st-dim'); k.text(r1, 24, 455, 'NOW', 'st-m st-dim');
      var bb = k.rect(r1, 84, 418, 170, 8, 4, { fill: k.url('hot') });
      var bt = k.text(r1, 262, 426, 'hours', 'st-s');
      var nb2 = k.rect(r1, 84, 448, 5, 8, 4, { fill: k.url('acc') });
      var nt2 = k.text(r1, 97, 456, 'minutes', 'st-s st-acc-t');
      k.tl.fromTo(bb, { scaleX: 0, svgOrigin: '84 422' }, { scaleX: 1, svgOrigin: '84 422', duration: 0.9, ease: 'expo.out' }, at(40.6));
      k.inn(bt, at(41.2), { x: -6 }); k.pop(nb2, at(41.5), '86 452', { from: 0.2 }); k.inn(nt2, at(41.6), { x: -6 });
      // ~99%: a hundred alarms, one left
      var r2 = result(44, '~99%', ['fewer emergency', 'interventions']);
      var dots = [];
      for (var i = 0; i < 100; i++) dots.push(k.circle(r2, 28 + (i % 25) * 10.4, 414 + Math.floor(i / 25) * 10.4, 2.7, { class: 'st-dot' }));
      k.text(r2, 24, 470, 'EACH DOT: AN EMERGENCY FIX', 'st-m st-dim st-tiny');
      var keep = 37;
      k.each(function (t) {
        if (t < at(44) || t > at(48)) return;
        dots.forEach(function (dt, j) {
          var on = k.clamp((t - at(44.3) - (j % 25) * 0.012) / 0.15, 0, 1);
          var off = j === keep ? 0 : k.clamp((t - at(45.6) - k.hash(j, 9) * 1.1) / 0.25, 0, 1);
          dt.setAttribute('fill', j === keep && t > at(45.6) ? AMBER : off > 0.5 ? 'rgba(255,255,255,0.14)' : RED);
          dt.setAttribute('opacity', (on * (1 - off * 0.2)).toFixed(2));
        });
      });
      // 0 crashes a week
      var r3 = result(48, '0', 'crashes a week', 'Down from 3–4. Eliminated.');
      ['MON', 'TUE', 'WED', 'THU', 'FRI'].forEach(function (dn, i) {
        var x = 24 + i * 53, g = k.g(r3);
        k.rect(g, x, 408, 47, 42, 8, { class: 'st-day' });
        k.text(g, x + 7, 420, dn, 'st-m st-dim st-tiny');
        k.inn(g, at(48.3) + i * 0.05, { y: 8 });
        if (i !== 1) { var xi = k.icon(g, 'x', x + 13.5, 416, 20, { class: 'st-ico st-ico-hot' }); k.inn(xi, at(48.4), { dur: 0.2 }); k.out(xi, at(49.6) + i * 0.09, { dur: 0.2 }); }
        var ok = k.icon(g, 'check', x + 13.5, 416, 20, { class: 'st-ico st-ico-acc' });
        k.pop(ok, at(49.7) + i * 0.09, (x + 23.5) + ' 426');
      });
      var sweep = k.rect(r3, 24, 404, 4, 50, 2, { fill: k.url('acc'), class: 'st-glow' });
      k.tl.fromTo(sweep, { x: 0, opacity: 0 }, { x: 262, opacity: 1, duration: 0.6, ease: 'power2.inOut' }, at(49.6));
      k.out(sweep, at(49.6) + 0.6, { dur: 0.2 });
      // +50%: revenue it helped grow
      var r4 = result(52, '+50%', 'fleet-insurance revenue', 'Growth the platform contributed to.');
      k.line(r4, 24, 486, 284, 486, { class: 'st-base' });
      var cd = 'M24 482 C 60 478, 80 474, 110 470 S 150 456, 176 452 S 220 436, 246 426 S 270 410, 284 404';
      var area = k.path(r4, cd + ' L284 486 L24 486 Z', { fill: k.url('area') });
      k.grad('area', [[0, c1, 0.35], [1, c1, 0]], { x1: 0, y1: 0, x2: 0, y2: 1 });
      var curve = k.path(r4, cd, { class: 'st-curve', stroke: k.url('acc') });
      var head2 = k.circle(r4, 24, 482, 4, { class: 'st-head' });
      k.draw(curve, at(52.4), 1.5, 'power2.inOut'); k.inn(area, at(53), { dur: 0.9 });
      k.each(function (t) {
        if (t < at(52) || t > at(56)) return;
        var u = k.inOut((t - at(52.4)) / 1.5), L = curve.getTotalLength(), p2 = curve.getPointAtLength(L * u);
        head2.setAttribute('cx', p2.x.toFixed(1)); head2.setAttribute('cy', p2.y.toFixed(1)); head2.style.opacity = u > 0 ? 1 : 0;
      });
      // +80%: a bigger sales team, the same engineers
      var r5 = result(56, '+80%', 'sales-team growth', 'With no extra engineering support.');
      k.text(r5, 24, 425, 'SALES', 'st-m st-dim'); k.text(r5, 24, 467, 'ENGINEERING', 'st-m st-dim');
      for (var s = 0; s < 9; s++) {
        var ic = k.icon(r5, 'user', 98 + s * 21, 410, 19, { class: 'st-ico ' + (s < 5 ? 'st-ico-w' : 'st-ico-acc') });
        if (s < 5) k.inn(ic, at(56.4) + s * 0.04, { y: 6 }); else k.pop(ic, at(57.1) + (s - 5) * 0.16, (108 + s * 21) + ' 420', { from: 0.2 });
      }
      for (var e2 = 0; e2 < 2; e2++) k.inn(k.icon(r5, 'user', 98 + e2 * 21, 452, 19, { class: 'st-ico st-ico-w' }), at(56.6) + e2 * 0.05, { y: 6 });
      k.inn(k.text(r5, 148, 467, '= THE SAME TEAM', 'st-m st-dim'), at(58), { x: -6 });

      /* ---------- 60: the stack ---------- */
      kicker(60, '04', 'The stack', 63.8);
      head(60, ['Built with'], 63.4);
      var stk = k.scene(at(60), at(64.2)), tools = ['C#', '.NET Framework', '.NET Core', 'ASP.NET MVC', 'REST APIs', 'IIS', 'SQL Server', 'Redis', 'Azure DevOps CI/CD', 'Sentry', 'Dynatrace', 'Grafana', 'Kibana', 'AI Excel analysis'];
      var dotc = [c1, c1, c1, c1, c1, c1, c2, c2, '#a78bfa', AMBER, AMBER, AMBER, AMBER, '#f472b6'];
      var cx = 24, cy = 176;
      tools.forEach(function (name, i) {
        var c = k.chip(stk, 0, 0, name, { dot: dotc[i] }), maxX = cy > 300 ? 288 : 336;
        if (cx + c.w > maxX) { cx = 24; cy += 36; }
        c.g.setAttribute('transform', 'translate(' + cx + ' ' + cy + ')');
        var ox = cx + c.w / 2;
        cx += c.w + 8;
        k.tl.fromTo(c.g, { opacity: 0, scale: k.reduce ? 1 : 1.9, svgOrigin: ox + ' ' + cy }, { opacity: 1, scale: 1, svgOrigin: ox + ' ' + cy, duration: 0.7, ease: 'expo.out' }, at(60.4) + i * 0.1);
        k.tl.to(c.g, { opacity: 0, scale: k.reduce ? 1 : 0.6, svgOrigin: ox + ' ' + cy, duration: 0.4, ease: 'power2.in' }, at(63.3) + i * 0.02);
      });
      head(61.5, ['Monitored in Sentry, Dynatrace, Grafana and Kibana.', 'Shipped through Azure DevOps CI/CD.'], 63.4, { cls: 'st-s', y: cy + 40, lh: 16, stagger: 0.06 });

      /* ---------- 64: the architecture ---------- */
      kicker(64, '05', 'The architecture', 79.6);
      head(64, ['How it fits together.'], 79.4, { cls: 'st-h st-h-m', y: 122, lh: 30 });
      var NODE = ARCH.nodes.map(function (n, i) {
        return [n[0], n[1], n[4], ['Browser', 'ASP.NET MVC · IIS', 'C# · .NET', '', '', '', ''][i], i < 3 ? 'l' : 'b', [66.4, 67.9, 69.4, 70.9, 70.9, 72.4, 73.9][i]];
      });
      var arc = k.scene(at(64), at(79.7));
      NODE.forEach(function (n) {
        var g = k.g(arc), gi = k.g(g), left = n[4] === 'l', anc = left ? 'end' : 'middle';
        k.text(gi, 0, 0, n[2], 'st-lab', { 'text-anchor': anc });
        if (n[3]) k.text(gi, 0, 13, n[3], 'st-m st-dim st-tiny', { 'text-anchor': anc });
        pin(g, 'arch', n[0], n[1], 0, 0, at(64), at(79.7));
        // (offset from the node: to its left, or under it)
        g.__dx = left ? -1 : 0; g.__r = n[2] === 'AI analysis' ? 0.13 : 0.105;
        k.inn(gi, at(n[5]) + 0.15, { dur: 0.6, x: left ? 10 : 0, y: left ? 0 : -6 });
      });
      k.each(function (t) {
        if (t < at(64) || t > at(79.7)) return;
        $$g(arc).forEach(function (g) {
          var tr = g.getAttribute('transform'); if (!tr) return;
          var m = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(tr); if (!m) return;
          api.project('arch', 0.1, 0, pp); var unit = pp[2];
          var x = +m[1] + g.__dx * (g.__r * unit + 9), y = +m[2] + (g.__dx ? 4 : g.__r * unit + 14);
          g.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
        });
      });
      head(76.2, ['Monitored end to end. Shipped by CI/CD.'], 79.4, { cls: 'st-s', y: 146, lh: 16 });

      /* ---------- 80: one report, end to end ---------- */
      kicker(80, '06', 'One report, end to end', 100.6);
      var STEPS = [
        ['Request', 'A sales rep asks for a fleet report.'], ['Web platform', 'ASP.NET MVC on IIS takes the request.'],
        ['Throttle', 'It checks capacity, then lets the work in.'], ['Fan out', 'Parallel jobs query SQL Server and Redis.'],
        ['Build', 'The results merge into one Excel report.'], ['Analyze', 'AI finds patterns, anomalies and insights.'],
        ['Deliver', 'Back to sales in minutes, not hours.']
      ];
      var rail = k.scene(at(80), at(100.8));
      var segs = STEPS.map(function (s2, i) { return k.rect(rail, 24 + i * 45, 96, 41, 2.5, 1.25, { class: 'st-seg' }); });
      k.inn(rail, at(80), { dur: 0.4 });
      k.each(function (t) {
        if (t < at(80) || t > at(101)) return;
        var cur = Math.floor((t / B - 80) / 3);
        segs.forEach(function (sg, i) { var c = i < cur ? 'st-seg past' : i === cur ? 'st-seg cur' : 'st-seg'; if (sg.getAttribute('class') !== c) sg.setAttribute('class', c); });
      });
      STEPS.forEach(function (s2, i) {
        var b0 = 80 + i * 3, b1 = i < 6 ? b0 + 2.45 : 100.6;
        head(b0 + 0.08, ['*0' + (i + 1) + '* ' + s2[0]], b1, { cls: 'st-h', y: 136, lh: 34 });
        head(b0 + 0.22, [s2[1]], b1, { cls: 'st-b', y: 160, lh: 18 });
      });
      // a ring that locks on to the part the report is in
      var NX = ARCH.nodes, NODEXY = [NX[0], NX[1], NX[2], [0, NX[3][1]], NX[5], NX[6], NX[0]];
      var ring = k.g(root), rg1 = k.circle(ring, 0, 0, 20, { class: 'st-ring' }), rg2 = k.circle(ring, 0, 0, 26, { class: 'st-ring2' });
      var twin = k.g(root), tw1 = k.circle(twin, 0, 0, 20, { class: 'st-ring' }), tw2 = k.circle(twin, 0, 0, 20, { class: 'st-ring' });
      k.tl.set(twin, { opacity: 0 }, 0); k.inn(twin, at(89.3), { dur: 0.4 }); k.out(twin, at(91.8));
      var tag = k.text(root, 0, 0, '×4 IN PARALLEL', 'st-m st-acc-t', { 'text-anchor': 'middle' });
      k.tl.set([ring, tag], { opacity: 0 }, 0);
      k.inn(ring, at(80.2), { dur: 0.4 }); k.out(ring, at(100.6));
      k.inn(tag, at(89.4), { dur: 0.4 }); k.out(tag, at(91.7));
      var pa = [0, 0, 1], pb = [0, 0, 1];
      k.each(function (t) {
        if (t < at(80) || t > at(101)) return;
        var sb = (t / B - 80) / 3, i = Math.min(6, Math.floor(sb)), u = k.inOut((t - at(80 + i * 3)) / 0.9);
        var A = NODEXY[Math.max(0, i - 1)], Bn = NODEXY[i];
        api.project('arch', Bn[0], Bn[1], pb);
        api.project('arch', A[0], A[1], pa);
        var x = i ? k.lerp(pa[0], pb[0], u) : pb[0], y = i ? k.lerp(pa[1], pb[1], u) : pb[1], R = (i === 3 ? 0 : i === 5 ? 0.15 : 0.12) * pb[2];
        var q1 = [0, 0, 1], q2 = [0, 0, 1]; api.project('arch', NX[3][0], NX[3][1], q1); api.project('arch', NX[4][0], NX[4][1], q2);
        tw1.setAttribute('cx', q1[0].toFixed(1)); tw1.setAttribute('cy', q1[1].toFixed(1)); tw2.setAttribute('cx', q2[0].toFixed(1)); tw2.setAttribute('cy', q2[1].toFixed(1));
        tw1.setAttribute('r', (0.13 * q1[2]).toFixed(1)); tw2.setAttribute('r', (0.13 * q2[2]).toFixed(1));
        ring.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
        rg1.setAttribute('r', R.toFixed(1)); rg2.setAttribute('r', R ? (R + 6 + 2 * Math.sin(t * 5)).toFixed(1) : 0);
        rg2.style.strokeDashoffset = (-t * 30).toFixed(1);
        var tp = [0, 0, 1]; api.project('arch', 0, -0.1, tp); tag.setAttribute('x', tp[0].toFixed(1)); tag.setAttribute('y', tp[1].toFixed(1));
      });

      /* ---------- 101: the end ---------- */
      kicker(102.6, 'CASE 06', 'Insurance · Sompo · 2023–26', 107.6);
      if (!gl) head(102.8, ['FLEET', 'REPORTING'], 107.6, { cls: 'st-name', x: 180, y: 250, lh: 54, anchor: 'middle' });
      k.flash(at(104), 0.9);
      var hm = head(104.2, ['Hours → *minutes.*'], 107.5, { cls: 'st-h2 st-h2-l', x: 180, y: 374, lh: 30, anchor: 'middle' });
      k.shine(hm.items[0], at(105.2), 1);
      head(105, ['Double-tap to like · Swipe up for the next project'], 107.5, { cls: 'st-s', x: 180, y: 404, lh: 16, anchor: 'middle' });

      function $$g(g) { return [].slice.call(g.children); }
    }
  });
})();
