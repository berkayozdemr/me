/* The Knowledge graph explainer (see story.js). 108 beats, 64.8 seconds, on the score from 4.8 s:
   the problem over its quiet build, the drop on "So we built one graph" (19.2 s in the score), and
   the cuts after it on its bars (a bar every 4 beats from the drop, the big hits every 8).

     0  cover          the particles spell the name
     8  the problem    a year of AI papers piles up, month by month; a search returns a flat list,
                       and a list hides how papers build on each other (red)
    24  the graph      on the drop: the same papers, seen from three sides
    28  by time        the months fill in again, as the timeline view's play button does (my part)
    32  by content     the same dots glide into their topics; similar papers sit together
    40  by citation    they glide into who cites whom; one paper is followed back to its sources
    48  search         a question in plain words: full text and meaning, merged into one ranking;
                       the best matches open as a graph
    60  my part        the first topics came from clustering and changed with every run; the
                       neighbours vote; 97% in a hidden-topic test
    72  the stack      every tool, as chips
    76  how it works   the particles draw the system, and the camera follows a paper through it
    92  the team       three of us, and my four parts; what comes next
   100  end            back to the name

   Every number is the project's own, from its two repositories (the university's GitLab) and their
   README: the export of 24 November 2026 (64,513 papers in cs.AI, November 2025 to November 2026,
   and how many in each month), the import, embedding, similarity and search settings in the code,
   and my measurements of the topic assignment on that export (same date). The dots are a sample
   to draw with (one for about 500 papers; the months' heights are real, the topics and citations
   between the dots are made up), and the path, the question and the vote are examples. The team
   has since replaced the clustering with topics an LLM reads from each paper, and the reel says so. */
(function () {
  'use strict';
  var Story = window.Story, Shapes = window.Shapes;
  if (!Story || !Shapes || !Shapes.kg) return;

  var M = Shapes.kg();
  // where the four pictures of the papers sit in the frame, and how big a unit of them is there
  var REG = [164, 330, 132, 119], SC = Math.min(REG[2] / M.box[0], REG[3] / M.box[1]);
  function fx(x) { return REG[0] + x * SC; }
  function fy(y) { return REG[1] - y * SC; }
  // the system, as particles: [x, y, kind, step, name]; kinds 0 card, 1 orb, 2 hexagon,
  // 3 database, 4 person, 5 chart. Steps light up in order (the run's steps).
  var ARCH = {
    seed: 496, sy: 1, gh: 1.1, box: [0.66, 0.74],
    nodes: [
      [0, 0.6, 0, 1, 'arXiv'], [-0.36, 0.3, 1, 2, 'SPECTER2'], [0.36, 0.3, 1, 3, 'LLM'],
      [0, 0, 3, 4, 'Neo4j'], [0, -0.3, 2, 5, 'FastAPI'], [0, -0.6, 5, 6, 'Desktop app']
    ],
    edges: [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [4, 5]],
    bend: [0.14, -0.14, 0.14, -0.14, 0, 0]
  };
  function num(lines, seed) {
    return function (N, S, FONT) { return S.text(N, lines, FONT, seed, { px: 220, edge: 0.32, stretch: 'expanded' }); };
  }
  function int(v) { return Math.round(v).toLocaleString('en-US'); }
  function lin(x) { return x; }
  // the papers of the first m months (m may be a fraction)
  var MONTHS = M.months, TOTAL = MONTHS.reduce(function (s, c) { return s + c; }, 0);
  function upTo(m) {
    var s = 0;
    for (var i = 0; i < MONTHS.length; i++) s += MONTHS[i] * Math.min(1, Math.max(0, m - i));
    return s;
  }
  // the path that is followed back: its dots' middle (where the camera goes), by citation
  var CH = [].concat.apply([], M.chain).map(function (id) { return M.P[id].cite; });
  var CHX = CH.reduce(function (s, c) { return s + c[0]; }, 0) / CH.length, CHY = CH.reduce(function (s, c) { return s + c[1]; }, 0) / CH.length;
  // how far the months have filled in, 0 to 1, at time t: all there but while they pile up (8-12)
  // and while the timeline view plays them again (28-32)
  function filled(t, B, keys) {
    var b = t / B;
    if (b < 12) return keys([[8.7 * B, 0], [11.5 * B, 1]], t, lin);
    if (b >= 28 && b < 32) return keys([[28.25 * B, 1], [28.7 * B, 0], [29 * B, 0], [31.3 * B, 1]], t, lin);
    return 1;
  }

  Story.define('kg', {
    word: ['KNOWLEDGE', 'GRAPH'],
    music: 4.8,
    shapes: {
      word: { reg: [180, 262, 140, 58] },
      time: { gen: function (N, S) { return S.kgTime(N); }, fx: 96, reg: REG, box: M.box, sway: 0.02 },
      list: { gen: function (N, S) { return S.kgList(N); }, fx: 97, reg: REG, box: M.box, sway: 0.02 },
      top: { gen: function (N, S) { return S.kgTopic(N); }, fx: 98, reg: REG, box: M.box, sway: 0.02 },
      cite: { gen: function (N, S) { return S.kgCite(N); }, fx: 99, reg: REG, box: M.box, sway: 0.02 },
      n97: { gen: num(['97%'], 96), fx: 1, reg: [170, 252, 124, 70] },
      arch: { gen: function (N, S) { return S.pipe(N, ARCH); }, fx: 15, reg: [172, 330, 132, 176], box: ARCH.box, sway: 0.012, gain: 1.3 }
    },

    // the particles' film and the sounds, in beats
    plan: function (k) {
      k.seg(0, 3, 'scatter', 'word', 1);
      k.ev(0, 'whoosh', 0.5); k.ev(3, 'impact', 0.45, true); k.ev(7.3, 'whoosh', 0.4);
      // the problem: a year piles up; the list; what it hides
      k.seg(8, 1.6, 'word', 'time', 0); k.ev(8, 'impact', 0.5, true);
      for (var i = 0; i < 13; i++) k.ev(8.75 + i * 0.215, 'tick', 0.17, false, 1.1 + i * 0.04);
      k.seg(12, 1.8, 'time', 'list', 5); k.ev(11.7, 'whoosh', 0.4); k.ev(12, 'impact', 0.4, true);
      k.ev(16, 'whoosh', 0.35);
      [16.6, 17.4, 18.2].forEach(function (b) { k.ev(b, 'tick', 0.34, false, 0.75); });
      [20, 21, 22, 23].forEach(function (b, j) { k.ev(b, 'impact', 0.45 + j * 0.08, true); });
      k.ev(21.25, 'riser', 0.75);
      // the drop: one graph
      k.seg(24, 2, 'list', 'time', 1); k.ev(24, 'impact', 1, true);
      [25.2, 25.5, 25.8].forEach(function (b, j) { k.ev(b, 'tick', 0.3, false, 1.2 + j * 0.15); });
      // by time: play
      k.ev(28, 'impact', 0.5, true); k.ev(28.9, 'tick', 0.45, false, 1.6);
      for (var p = 0; p < 13; p++) k.ev(29 + p * 0.177, 'tick', 0.14, false, 1.1 + p * 0.04);
      // by content
      k.seg(32, 1.8, 'time', 'top', 5); k.ev(31.6, 'whoosh', 0.5); k.ev(32, 'impact', 0.8, true);
      k.ev(36, 'impact', 0.5, true); [36.6, 37.2].forEach(function (b) { k.ev(b, 'tick', 0.3, false, 1.4); });
      // by citation; one paper, back to its sources
      k.seg(40, 1.8, 'top', 'cite', 5); k.ev(39.6, 'whoosh', 0.5); k.ev(40, 'impact', 0.8, true);
      for (var v = 0; v < 6; v++) k.ev(40.7 + v * 0.4, 'tick', 0.2, false, 1.2 + (v % 3) * 0.15);
      k.ev(44, 'impact', 0.5, true); [45.2, 46.1, 47].forEach(function (b, j) { k.ev(b, 'tick', 0.4, false, 1.5 - j * 0.2); k.ev(b - 0.1, 'whoosh', 0.16); });
      // search
      k.seg(48, 1.6, 'cite', 'top', 5); k.ev(47.6, 'whoosh', 0.45); k.ev(48, 'impact', 0.8, true);
      k.ev(52, 'impact', 0.55, true); k.ev(52.3, 'whoosh', 0.3);
      [52.6, 52.9, 53.2, 53.5, 53.8, 54.1, 54.4].forEach(function (b, j) { k.ev(b, 'tick', 0.22, false, 1.2 + j * 0.06); });
      k.seg(56, 1.8, 'top', 'cite', 5); k.ev(55.6, 'whoosh', 0.5); k.ev(56, 'impact', 0.85, true);
      [57.8, 58.2, 58.6].forEach(function (b) { k.ev(b, 'tick', 0.3, false, 1.5); });
      // my part: the topics change with every run; the vote; the number
      k.seg(60, 1.6, 'cite', 'top', 5); k.ev(59.6, 'whoosh', 0.5); k.ev(60, 'impact', 0.7, true);
      [62.2, 62.7, 63.2, 63.7].forEach(function (b) { k.ev(b, 'tick', 0.3, false, 0.7); });
      k.ev(64, 'impact', 0.8, true); k.ev(65.2, 'tick', 0.4, false, 1.2); k.ev(66.8, 'tick', 0.5, false, 1.7); k.ev(66.9, 'whoosh', 0.3);
      k.seg(68, 1.4, 'top', 'n97', 1); k.ev(67.5, 'whoosh', 0.4); k.ev(68, 'impact', 0.85, true);
      // the stack
      k.seg(72, 1.6, 'n97', 'scatter', 1); k.ev(71.5, 'whoosh', 0.5); k.ev(72, 'impact', 0.6, true);
      [72.6, 73.2, 73.8, 74.4].forEach(function (b) { k.ev(b, 'tick', 0.3, false, 1.6); });
      // how it works: the system, and a paper through it
      k.seg(75.5, 2.5, 'scatter', 'arch', 2); k.ev(75.4, 'whoosh', 0.6); k.ev(76, 'impact', 0.7, true);
      [78, 80, 82, 84, 86, 88].forEach(function (b) { k.ev(b, 'tick', 0.5, false, 1.1); k.ev(b - 0.2, 'whoosh', 0.18); });
      k.ev(88, 'impact', 0.5, true);
      // the team, and what comes next
      k.seg(92, 2, 'arch', 'cite', 1); k.ev(91.6, 'whoosh', 0.5); k.ev(92, 'impact', 0.7, true);
      [92.9, 93.5, 94.1, 94.7].forEach(function (b, j) { k.ev(b, 'tick', 0.34, false, 1.1 + j * 0.1); });
      k.ev(96, 'impact', 0.55, true); k.ev(96.3, 'riser', 0.45);
      // and back to the name
      k.seg(100, 3, 'cite', 'word', 1); k.ev(100, 'whoosh', 0.55); k.ev(101.25, 'riser', 0.6); k.ev(104, 'impact', 1, true);
      return 108;
    },

    // the particles' values at time t
    fx: function (t, o, h) {
      var B = h.B, b = t / B, keys = h.keys;
      // uStory.x: by time, how much of the year is still to come (so 0 everywhere else: all of it is there)
      o.u[0] = 1 - filled(t, B, keys);
      // the topics' colours come on as the dots glide into them, and stay
      o.u[2] = b < 32 ? 0 : keys([[32.3 * B, 0], [33.7 * B, 1]], t);
      if (b >= 44 && b < 48) {
        // one paper, and back to its sources, hop by hop (and all of it gone before the dots glide on)
        o.u[1] = keys([[44.3 * B, 0], [45 * B, 1], [45.2 * B, 1], [45.8 * B, 2], [46.1 * B, 2], [46.7 * B, 3], [47 * B, 3], [47.45 * B, 4], [47.6 * B, 4], [47.95 * B, 0]], t);
      } else if (b >= 52 && b < 60) {
        // the question: the closest dots; then, by citation, what they cite; then all back
        o.u[3] = keys([[52.3 * B, 0], [54.6 * B, 1], [57.6 * B, 1], [59 * B, 2], [59.5 * B, 2], [59.95 * B, 0]], t, lin);
      } else if (b >= 60 && b < 72) {
        // the first clustering: loose dots, and new topics with every run; then the vote puts one right, and all
        o.u[0] = keys([[60.9 * B, 0], [61.5 * B, 1], [61.7 * B, 1], [62.2 * B, 2], [63.8 * B, 2], [64.3 * B, 1], [66.9 * B, 1], [67.6 * B, 0]], t);
        o.u[1] = keys([[64.5 * B, 0], [65.3 * B, 1], [66 * B, 1], [66.8 * B, 2]], t);
      }
      // colour: the strain turns the list amber, then red, until the drop
      var m = b < 24 ? keys([[19.8 * B, 0], [21.6 * B, 0.5], [23 * B, 1]], t) : 0;
      if (m > 0) {
        var AMB = [1, 0.37, 0.02], RED = [1, 0.02, 0.045], RED2 = [1, 0.15, 0.04];
        if (m < 0.5) { o.c1 = h.mixc(h.c1, AMB, m * 2); o.c2 = h.mixc(h.c2, AMB, m * 2); }
        else { o.c1 = h.mixc(AMB, RED, (m - 0.5) * 2); o.c2 = h.mixc(AMB, RED2, (m - 0.5) * 2); }
      }
      var ab = 0;
      [20, 21, 22, 23].forEach(function (x) { var a = t - x * B; if (a >= 0) ab = Math.max(ab, Math.exp(-a * 5)); });
      if (b >= 20 && b < 24) { o.chaos = 0.1 + ab * 0.5; o.aberr = ab * 0.012; }
      o.bright = keys([[23.1 * B, 1], [23.75 * B, 0.2], [24 * B, 1.35], [25.5 * B, 1]], t);
      [24, 56, 76, 104].forEach(function (x) { var a = t - x * B; if (a >= 0 && a < 3) o.streak = Math.max(o.streak, 1.4 * Math.exp(-a * 1.8)); });
      // the system lights up one step at a time as a paper goes through it
      var pv = 0;
      if (b >= 76) [78, 80, 82, 84, 86, 88].forEach(function (x, i) { if (b >= x) pv = i + h.inOut((t - x * B) / 0.55); });
      o.pipe = pv;
      // the camera
      var cam = [180, 320, 1, 0], zi = 0;
      if (b < 8) cam[2] = keys([[0, 1], [8 * B, 0.92]], t, h.smooth);
      else if (b < 24) cam[2] = keys([[8 * B, 1.1], [19.6 * B, 0.98], [23.4 * B, 0.9]], t, h.smooth);
      else if (b < 32) cam[2] = keys([[24 * B, 1.12], [31.6 * B, 0.98]], t, h.smooth);
      else if (b < 40) cam[2] = keys([[32 * B, 1.06], [40 * B, 0.96]], t, h.smooth);
      else if (b < 48) {
        // (in on the path that is followed back, and out again)
        zi = keys([[43.7 * B, 0], [45 * B, 1], [47.1 * B, 1], [47.9 * B, 0]], t);
        cam[0] = h.lerp(180, fx(CHX) + 14, zi); cam[1] = h.lerp(320, fy(CHY) - 4, zi);
        cam[2] = h.lerp(keys([[40 * B, 1.06], [44 * B, 0.98]], t, h.smooth), 0.66, zi); cam[3] = Math.sin(t * 0.4) * 0.05 * zi;
      }
      else if (b < 56) {
        // (in on the question as its ripple goes out)
        zi = keys([[51.6 * B, 0], [52.8 * B, 1], [55.2 * B, 1], [56 * B, 0.3]], t);
        cam[0] = h.lerp(180, fx(M.ask[0]) + 46, zi); cam[1] = h.lerp(320, fy(M.ask[1]) + 22, zi);
        cam[2] = h.lerp(keys([[48 * B, 1.06], [52 * B, 0.98]], t, h.smooth), 0.66, zi);
      }
      else if (b < 60) cam[2] = keys([[56 * B, 1.08], [60 * B, 0.96]], t, h.smooth);
      else if (b < 68) {
        // (in on the loose dot as its neighbours vote)
        zi = keys([[63.8 * B, 0], [65 * B, 1], [67 * B, 1], [67.9 * B, 0.4]], t);
        cam[0] = h.lerp(180, fx(M.vote.top[0]) + 40, zi); cam[1] = h.lerp(320, fy(M.vote.top[1]) - 6, zi);
        cam[2] = h.lerp(keys([[60 * B, 1.06], [64 * B, 0.98]], t, h.smooth), 0.64, zi);
      }
      else if (b < 72) cam[2] = keys([[68 * B, 1.08], [72 * B, 0.98]], t, h.smooth);
      else if (b < 78) cam[2] = b < 76 ? 1 : keys([[76 * B, 1.06], [78 * B, 1]], t, h.smooth);
      else if (b < 92) {
        // on each part as the paper reaches it (each move takes 0.7 s from its step); out to the whole
        // system for the last two bars
        var P = [[78, 172, 222, 0.68], [80, 122, 272, 0.68], [82, 222, 272, 0.68], [84, 172, 330, 0.7], [86, 172, 384, 0.68], [88, 172, 436, 0.68], [90, 180, 320, 1]];
        var K0 = [], K1 = [], K2 = [];
        P.forEach(function (q) { K0.push([q[0] * B, q[1]]); K1.push([q[0] * B, q[2]]); K2.push([q[0] * B, q[3]]); });
        var shift = function (K) { var out = []; K.forEach(function (p2, i) { if (i) out.push([p2[0], K[i - 1][1]]); out.push([p2[0] + 0.7, p2[1]]); }); return out; };
        cam[0] = keys(shift(K0), t); cam[1] = keys(shift(K1), t); cam[2] = keys(shift(K2), t);
        cam[3] = Math.sin(t * 0.4) * 0.1 * (b < 90 ? 1 : 0);
        o.blur = b < 90 ? 0.006 : 0.002;
      }
      else if (b < 100) cam[2] = keys([[92 * B, 1.1], [100 * B, 0.94]], t, h.smooth);
      else cam[2] = keys([[102 * B, 1.02], [108 * B, 0.94]], t, h.smooth);
      o.cam = cam;
      // the headline's band, kept clear of particles while the camera is close
      var ck = 0;
      if (b >= 40 && b < 68) ck = zi;
      else if (b >= 78 && b < 90.8) ck = h.clamp((b - 78) / 0.6, 0, 1) * h.clamp((90.8 - b) / 0.6, 0, 1);
      if (ck > 0) o.clear = b < 72 ? [180, 121.6, 192, 51.2, ck] : [180, 40, 192, 133, ck * 1.12];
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
      function sub(b, text, outB) { return head(b, [text], outB, { cls: 'st-s', y: 186, lh: 16 }); }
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
      // a pinned label: text (lines), hidden until it comes in
      function tag(scene, kind, x, y, dx, dy, lines, cls, from, to, anchor) {
        var g = k.g(scene), gi = k.g(g);
        [].concat(lines).forEach(function (s, i) { k.text(gi, 0, i * 11, s, i ? 'st-m st-tiny st-dim' : cls, anchor ? { 'text-anchor': anchor } : null); });
        pin(g, kind, x, y, dx, dy, at(from), at(to));
        k.tl.set(gi, { opacity: 0 }, 0);
        return gi;
      }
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
      // a HUD line with an icon
      function iconLine(parent, y, icon, text, cls, icls) {
        var g = k.g(parent);
        k.icon(g, icon, 24, y - 10, 13, { class: 'st-ico ' + (icls || 'st-ico-acc') });
        k.text(g, 44, y, text, 'st-m ' + (cls || 'st-w'));
        return g;
      }
      // HUD lines that come in one after another: [icon, text, cls, icls], at the beats given
      function lines(parent, y0, items, beats, dy) {
        items.forEach(function (q, i) {
          var g = iconLine(parent, y0 + i * (dy || 18), q[0], q[1], q[2], q[3]);
          k.tl.set(g, { opacity: 0 }, 0); k.inn(g, at(beats[i]), { x: -6, dur: 0.4 });
        });
      }
      // "my part", small, over a HUD block
      function mine(parent, y, text) {
        var g = k.g(parent);
        k.icon(g, 'user', 24, y - 9.5, 11, { class: 'st-ico st-ico-acc' });
        k.text(g, 40, y, text, 'st-m st-acc-t');
        return g;
      }

      /* ---------- 0: the cover ---------- */
      kicker(0.3, 'CASE 12', 'University project · 2026', 7.4);
      // (without WebGL the name is set in type: smaller than the other reels', it is a long word)
      function name(b, outB) { head(b, ['KNOWLEDGE', 'GRAPH'], outB, { cls: 'st-name', x: 180, y: 246, lh: 44, anchor: 'middle' }).items.forEach(function (tx) { tx.style.fontSize = '40px'; }); }
      if (!gl) name(0.4, 7.4);
      var cs = head(3.2, ['AI research on arXiv,', '*as one graph.*'], 7.3, { cls: 'st-sub', x: 180, y: 372, lh: 24, anchor: 'middle' });
      k.shine(cs.items[1], at(4.4), 1.1);

      /* ---------- 8: the problem ---------- */
      kicker(8, '01', 'The problem', 23.5);
      head(8, ['AI papers', '*never stop coming.*'], 11.6);
      sub(8.3, 'This is one year of arXiv’s cs.AI.', 11.6);
      // the year's ends, under the axis, and the count as the months pile up
      var T = M.T, yr = k.scene(at(8.6), at(12.2));
      k.inn(tag(yr, 'time', T.x0, T.y0, -4, 16, 'NOV 2025', 'st-m st-tiny st-w', 8.6, 12.2), at(8.9), { dur: 0.4 });
      k.inn(tag(yr, 'time', T.x0 + (T.n - 1) * T.dx, T.y0, 4, 16, 'NOV 2026', 'st-m st-tiny st-w', 8.6, 12.2, 'end'), at(11.3), { dur: 0.4 });
      k.tl.to(yr, { opacity: 0, duration: 0.3 }, at(11.8));
      var cnt = k.scene(at(8.6), at(12));
      var cn = row(cnt, 484, 'PAPERS');
      row(cnt, 502, 'ONE DOT').textContent = 'ABOUT 500 PAPERS';
      k.each(function (t) {
        if (t < at(8.6) || t > at(12)) return;
        var s = int(upTo(filled(t, B, k.keys) * 14));
        if (cn.textContent !== s) cn.textContent = s;
      });
      k.inn(cnt, at(8.8), { y: 6, dur: 0.5 });
      k.out(cnt, at(11.6), { y: 6, dur: 0.3 });
      head(12, ['A search returns', '_a flat list._'], 15.6);
      sub(12.3, 'Title after title, page after page.', 15.6);
      head(16, ['But papers', '*build on each other.*'], 19.6);
      var slip = k.scene(at(16.2), at(20));
      k.text(slip, 24, 462, 'A LIST DOES NOT SHOW', 'st-m st-dim');
      ['HOW A FIELD GREW', 'WHAT BELONGS TOGETHER', 'WHO BUILT ON WHOM'].forEach(function (s, i) {
        var g = k.g(slip);
        k.text(g, 24, 484 + i * 17, '✕', 'st-m st-hot');
        k.text(g, 40, 484 + i * 17, s, 'st-m st-w');
        k.inn(g, at(16.6 + i * 0.8), { x: -6, dur: 0.4 });
      });
      k.out(slip, at(19.7), { y: 6, dur: 0.3 });
      var nb = head(20, ['A list', '_hides all of it._'], 23.4);
      k.glitch(nb.items[1], shakeAt, 0.45);
      k.glitch(nb.items[0], [at(20), at(22)], 0.3);

      /* ---------- 24: the graph ---------- */
      k.flash(at(24), 1);
      kicker(24, '02', 'The graph', 27.6);
      var sb = head(24.15, ['So we built', '*one graph.*'], 27.6, { cls: 'st-h st-xl', y: 126, lh: 42 });
      k.shine(sb.items[1], at(25), 1);
      head(25, ['The same papers, seen from three sides.'], 27.5, { cls: 'st-s', y: 196, lh: 16 });
      var pil = k.scene(at(24.6), at(27.9)), px = 24;
      [['By time', c2], ['By content', c1], ['By citation', '#34d399']].forEach(function (q, i) {
        var ch = k.chip(pil, 0, 0, q[0], { dot: q[1] });
        ch.g.setAttribute('transform', 'translate(' + px + ' 488)');
        k.pop(ch.g, at(25.2) + i * 0.3 * B, (px + ch.w / 2) + ' 488');
        px += ch.w + 6;
      });
      k.out(pil, at(27.6), { y: 6, dur: 0.3 });

      /* ---------- 28: by time ---------- */
      kicker(28, '03', 'By time', 31.6);
      head(28, ['By time:', '*when it appeared.*'], 31.6);
      sub(28.3, 'Press play, and watch a field grow.', 31.6);
      // the play button and the slider under the axis, as in the app's timeline view
      var pl = k.scene(at(28.3), at(32)), plg = k.g(pl), pli = k.g(plg);
      var track = k.line(pli, 0, 0, 100, 0, { class: 'st-hair' }), thumb = k.circle(pli, 0, 0, 4.2, { class: 'st-head' });
      var play = k.path(pli, 'M-19 -5.5L-10 0L-19 5.5Z', { class: 'st-tick' });
      var pa0 = [0, 0, 1], pa1 = [0, 0, 1];
      k.each(function (t) {
        if (t < at(28.3) || t > at(32)) return;
        api.project('time', T.x0, T.y0, pa0); api.project('time', T.x0 + (T.n - 1) * T.dx, T.y0, pa1);
        var w = pa1[0] - pa0[0], f = k.clamp(filled(t, B, k.keys) * 14 / 13, 0, 1);
        plg.setAttribute('transform', 'translate(' + pa0[0].toFixed(1) + ' ' + (pa0[1] + 17).toFixed(1) + ')');
        track.setAttribute('d', 'M0 0L' + w.toFixed(1) + ' 0'); thumb.setAttribute('cx', (w * f).toFixed(1));
      });
      k.tl.set(pli, { opacity: 0 }, 0); k.inn(pli, at(28.5), { dur: 0.4 });
      k.tl.to(play, { scale: 1.5, svgOrigin: '-14.5 0', duration: 0.12, yoyo: true, repeat: 1, ease: 'power2.out' }, at(28.9));
      k.out(pli, at(31.6), { dur: 0.3 });
      var tv = k.scene(at(28.5), at(32));
      mine(tv, 478, 'MY PART: THE TIMELINE VIEW');
      lines(tv, 498, [['check', 'PAPERS IN COLUMNS, BY YEAR'], ['check', 'A SLIDER HIDES WHAT CAME LATER']], [29.3, 30.1], 17);
      k.inn(tv, at(28.7), { y: 6, dur: 0.5 });
      k.out(tv, at(31.6), { y: 6, dur: 0.3 });

      /* ---------- 32: by content ---------- */
      kicker(32, '04', 'By content', 39.6);
      head(32.1, ['By content:', '*what it is about.*'], 35.6);
      sub(32.4, 'An LLM reads each paper and names what is in it.', 35.6);
      var ct = k.scene(at(32.6), at(36));
      k.text(ct, 24, 466, 'FROM THE FULL TEXT', 'st-m st-dim');
      row(ct, 486, 'TOPICS').textContent = '1 TO 3 A PAPER';
      row(ct, 504, 'METHODS').textContent = '1 TO 3 A PAPER';
      row(ct, 522, 'THE SAME IDEA, NAMED TWICE').textContent = 'MERGED';
      k.inn(ct, at(33), { y: 6, dur: 0.5 });
      k.out(ct, at(35.6), { y: 6, dur: 0.3 });
      head(36, ['Similar papers', '*sit together.*'], 39.6);
      sub(36.3, 'SPECTER2 turns each one into 768 numbers.', 39.6);
      var sm = k.scene(at(36.4), at(40));
      k.text(sm, 24, 466, 'SIMILAR-TO LINKS', 'st-m st-dim');
      var s1 = row(sm, 486, 'ITS NEAREST PAPERS'); k.count(s1, at(36.6), 0.8, 0, 16, function (v) { return 'UP TO ' + Math.round(v); });
      row(sm, 504, 'COSINE SIMILARITY').textContent = '0.95 OR MORE';
      k.inn(sm, at(36.5), { y: 6, dur: 0.5 });
      k.out(sm, at(39.6), { y: 6, dur: 0.3 });

      /* ---------- 40: by citation ---------- */
      kicker(40, '05', 'By citation', 47.6);
      head(40.1, ['By citation:', '*who cites whom.*'], 43.6);
      sub(40.4, 'And how: the LLM names the kind of use.', 43.6);
      var vb = k.scene(at(40.5), at(44));
      k.text(vb, 24, 466, 'HOW A PAPER USES THE ONE IT CITES', 'st-m st-dim');
      ['EXTENDS', 'REPLACES', 'APPLIES', 'EVALUATES', 'COMPARES', 'MENTIONS'].forEach(function (nm, i) {
        var tx = k.text(vb, 24 + (i % 3) * 92, 488 + Math.floor(i / 3) * 18, nm, 'st-m ' + (i < 5 ? 'st-w' : 'st-dim'));
        k.inn(tx, at(40.7 + i * 0.4), { y: 5, dur: 0.4 });
      });
      k.out(vb, at(43.6), { y: 6, dur: 0.3 });
      head(44, ['Follow one paper', '*to its sources.*'], 47.5);
      sub(44.3, 'An example path, three hops back.', 47.5);
      // the paper, and the kind of use on the links of its path (examples)
      var pth = k.scene(at(44.4), at(48)), Q = M.q.cite;
      k.inn(tag(pth, 'cite', Q[0], Q[1], 0, 20, 'A NEW PAPER', 'st-lab', 44.4, 48, 'middle'), at(45), { y: 6, dur: 0.4 });
      // (one word a hop, on its longest link, so that the words do not crowd)
      var USE = [0, 0, 'extends', 'applies', 'compares'], WHEN = [0, 0, 45.5, 46.4, 47.2];
      [2, 3, 4].forEach(function (dep) {
        var e = M.E.filter(function (q) { return q.depth === dep; }).map(function (q) {
          var U = M.P[q.u].cite, V = M.P[q.v].cite;
          return { U: U, V: V, len: Math.hypot(V[0] - U[0], V[1] - U[1]) };
        }).sort(function (e1, e2) { return e2.len - e1.len; })[0];
        if (!e) return;
        // (beside the link, on the side away from the path's middle)
        var mx = (e.U[0] + e.V[0]) / 2, my = (e.U[1] + e.V[1]) / 2, nx = -(e.V[1] - e.U[1]) / e.len, ny = (e.V[0] - e.U[0]) / e.len;
        if ((mx + nx - CHX) * (mx + nx - CHX) + (my + ny - CHY) * (my + ny - CHY) < (mx - nx - CHX) * (mx - nx - CHX) + (my - ny - CHY) * (my - ny - CHY)) { nx = -nx; ny = -ny; }
        k.inn(tag(pth, 'cite', mx, my, nx * 13, -ny * 13 + 3, USE[dep], 'st-m st-tiny st-acc-t', 44.4, 48, nx > 0.35 ? 'start' : nx < -0.35 ? 'end' : 'middle'), at(WHEN[dep]), { dur: 0.4 });
      });
      k.tl.to(pth, { opacity: 0, duration: 0.3 }, at(47.5));

      /* ---------- 48: search ---------- */
      kicker(48, '06', 'Search', 59.6);
      head(48.1, ['Ask it in', '*plain words.*'], 51.6);
      sub(48.4, 'A keyword works. So does a whole question.', 51.6);
      var qs = k.scene(at(48.5), at(52));
      k.text(qs, 24, 470, 'AN EXAMPLE', 'st-m st-dim');
      k.rect(qs, 24, 480, 264, 30, 15, { class: 'st-chip-bg' });
      var qt = k.text(qs, 38, 499, '', 'st-chip-t'), QTXT = 'How do agents remember long chats?';
      k.each(function (t) {
        if (t < at(48.5) || t > at(52)) return;
        var n = Math.round(k.clamp((t - at(49)) / (at(51) - at(49)), 0, 1) * QTXT.length), s = QTXT.slice(0, n) + (n < QTXT.length && Math.floor(t * 4) % 2 ? '|' : '');
        if (qt.textContent !== s) qt.textContent = s;
      });
      k.inn(qs, at(48.7), { y: 6, dur: 0.5 });
      k.out(qs, at(51.6), { y: 6, dur: 0.3 });
      head(52, ['Two searches,', '*one ranking.*'], 55.6);
      sub(52.3, 'By the words and by the meaning, merged by rank.', 55.6);
      var two = k.scene(at(52.4), at(56));
      row(two, 478, 'FULL TEXT').textContent = 'TITLE AND ABSTRACT';
      row(two, 496, 'MEANING').textContent = 'SPECTER2 VECTORS';
      row(two, 514, 'MERGED BY', 'st-acc-t').textContent = 'RECIPROCAL RANK';
      k.inn(two, at(52.6), { y: 6, dur: 0.5 });
      k.out(two, at(55.6), { y: 6, dur: 0.3 });
      var qm = k.scene(at(52.3), at(56));
      k.inn(tag(qm, 'top', M.ask[0], M.ask[1] + M.askR + 0.02, 0, -5, 'THE QUESTION', 'st-m st-tiny st-w', 52.3, 56, 'middle'), at(52.5), { dur: 0.4 });
      k.tl.to(qm, { opacity: 0, duration: 0.3 }, at(55.5));
      head(56, ['The best matches', '*open as a graph.*'], 59.6);
      sub(56.3, 'With their topics, methods and citations.', 59.6);
      var og = k.scene(at(56.4), at(60));
      var o1 = row(og, 484, 'PAPERS TO START FROM'); k.count(o1, at(56.6), 0.9, 0, 25, function (v) { return 'THE TOP ' + Math.round(v); });
      lines(og, 506, [['spark', 'DOUBLE-CLICK A NODE TO GO DEEPER']], [57.8]);
      k.inn(og, at(56.5), { y: 6, dur: 0.5 });
      k.out(og, at(59.6), { y: 6, dur: 0.3 });

      /* ---------- 60: my part: the topics ---------- */
      k.flash(at(60), 0.85);
      kicker(60, '07', 'My part', 71.6);
      head(60.1, ['The first topics', '_kept changing._'], 63.6);
      sub(60.4, 'They came from clustering. Every run gave new ones.', 63.6);
      var tr = k.scene(at(60.6), at(64));
      k.text(tr, 24, 466, 'MEASURED ON 64,513 PAPERS', 'st-m st-dim');
      row(tr, 486, 'TWO RUNS AGREE (ARI)', 'st-hot').textContent = '0.73 OF 1';
      row(tr, 504, 'PAPERS IN NO CLUSTER', 'st-hot').textContent = '45%';
      row(tr, 522, 'MOVED OFF THEIR CLUSTER', 'st-hot').textContent = '12%';
      [].slice.call(tr.children).forEach(function (e, i) { if (i) { k.tl.set(e, { opacity: 0 }, 0); k.inn(e, at(61.4 + Math.floor((i - 1) / 2) * 0.5), { dur: 0.4 }); } });
      k.inn(tr, at(60.8), { y: 6, dur: 0.5 });
      k.out(tr, at(63.6), { y: 6, dur: 0.3 });
      head(64, ['So I let the', '*neighbours vote.*'], 67.6);
      sub(64.3, 'A loose paper takes the topic of its 15 nearest.', 67.6);
      var vs = k.scene(at(64.4), at(68)), VT = M.vote.top;
      var vl1 = tag(vs, 'top', VT[0], VT[1], -9, 3, 'NO CLUSTER', 'st-m st-tiny st-w', 64.4, 68, 'end'), vl2 = tag(vs, 'top', VT[0], VT[1], -9, 3, 'PLACED', 'st-m st-tiny st-acc-t', 64.4, 68, 'end');
      k.inn(vl1, at(65.2), { x: 6, dur: 0.4 }); k.tl.to(vl1, { opacity: 0, duration: 0.3 }, at(66.7)); k.tl.to(vl2, { opacity: 1, duration: 0.3 }, at(66.9));
      k.tl.to(vs, { opacity: 0, duration: 0.3 }, at(67.5));
      var vh = k.scene(at(64.5), at(68));
      lines(vh, 478, [['check', 'CLUSTER MEMBERS KEEP THEIR TOPIC'], ['check', 'A CLOSE CALL GETS A SECOND TOPIC'], ['check', 'A FIXED SEED: SAME PAPERS, SAME TOPICS']], [65, 65.9, 66.8]);
      k.out(vh, at(67.6), { y: 6, dur: 0.3 });
      // the number
      var res = k.scene(at(68), at(72) - 0.03);
      if (!gl) { var nn = k.text(res, 180, 280, '97%', 'st-num', { 'text-anchor': 'middle' }); k.pop(nn, at(68), '180 250', { from: 1.4, ease: 'expo.out' }); }
      head(68.25, ['placed in the right topic'], 71.55, { parent: res, cls: 'st-h2', y: 362, lh: 25 });
      head(68.5, ['In a test with hidden topics. Before: 83.5%.'], 71.6, { parent: res, cls: 'st-s', y: 384, lh: 16 });
      row(res, 430, 'TWO RUNS AGREE (ARI)').textContent = '0.73 → 0.87';
      row(res, 448, 'MOVED OFF THEIR CLUSTER').textContent = '12% → 0%';
      var later = k.text(res, 24, 478, 'LATER THE TEAM MOVED TO TOPICS AN LLM READS', 'st-m st-tiny st-dim');
      k.tl.set(later, { opacity: 0 }, 0); k.inn(later, at(69.8), { dur: 0.5 });
      k.tl.to(res, { opacity: 0, duration: 0.3 }, at(71.6));

      /* ---------- 72: the stack ---------- */
      kicker(72, '08', 'The stack', 75.8);
      head(72, ['Built with'], 75.4);
      var stk = k.scene(at(72), at(76.2)), tools = ['Python', 'FastAPI', 'Neo4j', 'SPECTER2', 'Electron', 'React', 'Cytoscape.js', 'Docker', 'GitLab CI', 'Vitest', 'Ruff'];
      var dotc = ['#38bdf8', '#34d399', '#38bdf8', c1, '#94a3b8', '#38bdf8', c2, '#38bdf8', '#fb923c', '#34d399', '#a78bfa'];
      var sx = 24, sy = 176;
      tools.forEach(function (name, j) {
        var c = k.chip(stk, 0, 0, name, { dot: dotc[j] }), maxX = sy > 300 ? 288 : 336;
        if (sx + c.w > maxX) { sx = 24; sy += 36; }
        c.g.setAttribute('transform', 'translate(' + sx + ' ' + sy + ')');
        var ox = sx + c.w / 2;
        sx += c.w + 8;
        k.tl.fromTo(c.g, { opacity: 0, scale: k.reduce ? 1 : 1.9, svgOrigin: ox + ' ' + sy }, { opacity: 1, scale: 1, svgOrigin: ox + ' ' + sy, duration: 0.7, ease: 'expo.out' }, at(72.4) + j * 0.09);
        k.tl.to(c.g, { opacity: 0, scale: k.reduce ? 1 : 0.6, svgOrigin: ox + ' ' + sy, duration: 0.4, ease: 'power2.in' }, at(75.3) + j * 0.02);
      });
      head(73.5, ['Lint and tests on every merge request,', 'in both repositories. I set that up.'], 75.4, { cls: 'st-s', y: sy + 40, lh: 16, stagger: 0.06 });

      /* ---------- 76: how it works, a paper through it ---------- */
      kicker(76, '09', 'How it works', 91.6);
      head(76, ['How it fits together.'], 77.8, { cls: 'st-h st-h-m', y: 122, lh: 30 });
      // [node, name, what, where the label goes (l left, b below, r below and right-aligned), when it lights]
      var NODE = [
        [ARCH.nodes[0], 'arXiv', 'cs.AI papers', 'b', 78], [ARCH.nodes[1], 'SPECTER2', 'embeddings', 'b', 80],
        [ARCH.nodes[2], 'LLM', 'reads the text', 'r', 82], [ARCH.nodes[3], 'Neo4j', 'the graph', 'l', 84],
        [ARCH.nodes[4], 'FastAPI', 'search', 'l', 86], [ARCH.nodes[5], 'Desktop app', 'Electron + React', 'b', 88]
      ];
      var arc = k.scene(at(76), at(92.4));
      NODE.forEach(function (n) {
        var g = k.g(arc), gi = k.g(g), side = n[3], anc = side === 'b' ? 'middle' : 'end';
        k.text(gi, 0, 0, n[1], 'st-lab', { 'text-anchor': anc });
        var sb2 = k.text(gi, 0, 13, n[2], 'st-m st-dim st-tiny', { 'text-anchor': anc });
        // (once the camera is out on the whole system, the names alone, so that they do not crowd)
        k.tl.to(sb2, { opacity: 0, duration: 0.4 }, at(90));
        pin(g, 'arch', n[0][0], n[0][1], 0, 0, at(76), at(92.4));
        g.__dx = side === 'l' ? -1 : 0; g.__rx = side === 'r' ? 1 : 0; g.__r = n[0][2] === 1 ? 0.13 : 0.105; g.__anc = anc;
        k.tl.set(gi, { opacity: 0 }, 0);
        k.inn(gi, at(n[4]) + 0.15, { dur: 0.6, x: side === 'l' ? 10 : 0, y: side === 'l' ? 0 : -6 });
      });
      k.each(function (t) {
        if (t < at(76) || t > at(92.4)) return;
        [].slice.call(arc.children).forEach(function (g) {
          if (g.__dx == null) return;
          var trf = g.getAttribute('transform'); if (!trf) return;
          var mm = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(trf); if (!mm) return;
          api.project('arch', 0.1, 0, pp); var unit = pp[2];
          var x = +mm[1] + g.__dx * (g.__r * unit + 9) + g.__rx * g.__r * unit, y = +mm[2] + (g.__dx ? 4 : g.__r * unit + 14);
          g.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
          // (during the run, a label that leaves the picture fades out: up into the step's headline,
          // down into the caption, or off either side)
          var op = 1;
          if (t >= at(78)) {
            if (!g.__w) g.__w = [].slice.call(g.querySelectorAll('text')).map(function (tx) { return tx.getComputedTextLength(); });
            var w = t >= at(90.3) ? g.__w[0] : Math.max.apply(null, g.__w), lx = g.__anc === 'end' ? x - w : x - w / 2;
            op = k.clamp((y - 178) / 26, 0, 1) * k.clamp((500 - y - 13) / 20, 0, 1) * k.clamp((lx - 4) / 14, 0, 1) * k.clamp((296 - lx - w) / 14, 0, 1);
          }
          if (g.__op !== op) { g.style.opacity = op; g.__op = op; }
        });
      });
      var STEPS = [
        ['Import', 'cs.AI papers from arXiv, month by month.'], ['Embed', 'SPECTER2 turns each one into a vector.'],
        ['Read', 'An LLM reads it: topics, methods, citations.'], ['Graph', 'Papers, topics and methods, linked in Neo4j.'],
        ['Search', 'Full text and vectors, merged by rank.'], ['Explore', 'The desktop app draws it, three ways.']
      ];
      var rail = k.scene(at(78), at(91.8)), SW = (264 - 5 * 4) / 6;
      var segs = STEPS.map(function (s2, j) { return k.rect(rail, 24 + j * (SW + 4), 96, SW, 2.5, 1.25, { class: 'st-seg' }); });
      k.inn(rail, at(78), { dur: 0.4 });
      k.each(function (t) {
        if (t < at(78) || t > at(92)) return;
        var curStep = Math.min(5, Math.floor((t / B - 78) / 2));
        segs.forEach(function (sg, j) { var c = j < curStep ? 'st-seg past' : j === curStep ? 'st-seg cur' : 'st-seg'; if (sg.getAttribute('class') !== c) sg.setAttribute('class', c); });
      });
      STEPS.forEach(function (s2, j) {
        var b0 = 78 + j * 2, b1 = j < 5 ? b0 + 1.6 : 91.6;
        head(b0 + 0.08, ['*0' + (j + 1) + '* ' + s2[0]], b1, { cls: 'st-h', y: 136, lh: 34 });
        head(b0 + 0.22, [s2[1]], b1, { cls: 'st-b', y: 160, lh: 18 });
      });
      // a ring that locks on to the part the paper is in
      var NX = ARCH.nodes;
      var ring = k.g(root), rg1 = k.circle(ring, 0, 0, 20, { class: 'st-ring' }), rg2 = k.circle(ring, 0, 0, 26, { class: 'st-ring2' });
      k.tl.set(ring, { opacity: 0 }, 0);
      k.inn(ring, at(78.2), { dur: 0.4 }); k.out(ring, at(90));
      var pa = [0, 0, 1], pb = [0, 0, 1];
      k.each(function (t) {
        if (t < at(78) || t > at(91)) return;
        var j = Math.min(5, Math.floor((t / B - 78) / 2)), u = k.inOut((t - at(78 + j * 2)) / 0.7);
        var A = NX[Math.max(0, j - 1)], Bn = NX[j];
        api.project('arch', Bn[0], Bn[1], pb);
        api.project('arch', A[0], A[1], pa);
        var x = j ? k.lerp(pa[0], pb[0], u) : pb[0], y = j ? k.lerp(pa[1], pb[1], u) : pb[1], R = (Bn[2] === 1 ? 0.15 : 0.12) * pb[2];
        ring.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
        rg1.setAttribute('r', R.toFixed(1)); rg2.setAttribute('r', (R + 6 + 2 * Math.sin(t * 5)).toFixed(1));
        rg2.style.strokeDashoffset = (-t * 30).toFixed(1);
      });

      /* ---------- 92: the team ---------- */
      kicker(92, '10', 'The team', 99.6);
      head(92.15, ['A team of three.', '*My part:*'], 95.6);
      var mp = k.scene(at(92.4), at(96));
      lines(mp, 468, [['check', 'THE DESKTOP APP’S SHELL, LOCKED DOWN'], ['check', 'CI FOR BOTH REPOSITORIES'], ['check', 'TOPIC ASSIGNMENT, MEASURED'], ['check', 'THE TIMELINE VIEW']], [92.9, 93.5, 94.1, 94.7]);
      k.out(mp, at(95.6), { y: 6, dur: 0.3 });
      head(96, ['Still', '*in the making.*'], 99.6);
      sub(96.3, 'A university project at Hochschule Hof, in its second sprint.', 99.6);
      var nx = k.scene(at(96.4), at(100));
      k.text(nx, 24, 466, 'NEXT', 'st-m st-dim');
      lines(nx, 486, [['diamond', 'ANSWERS WITH THEIR SOURCES (RAG)', 'st-w', 'st-ico-w'], ['diamond', 'THE FULL DECADE OF PAPERS', 'st-w', 'st-ico-w'], ['diamond', 'RELEVANCE AND SPEED, MEASURED', 'st-w', 'st-ico-w']], [96.8, 97.4, 98]);
      k.inn(nx, at(96.5), { y: 6, dur: 0.5 });
      k.out(nx, at(99.6), { y: 6, dur: 0.3 });

      /* ---------- 100: the end ---------- */
      kicker(101.6, 'CASE 12', 'University project · 2026', 107.6);
      if (!gl) name(101.8, 107.6);
      k.flash(at(104), 0.9);
      var hm = head(104.2, ['Three views.', '*One graph.*'], 107.5, { cls: 'st-h2 st-h2-l', x: 180, y: 368, lh: 30, anchor: 'middle' });
      k.shine(hm.items[1], at(105.2), 1);
      head(105, ['Double-tap to like · Swipe up for the next project'], 107.5, { cls: 'st-s', x: 180, y: 428, lh: 16, anchor: 'middle' });
    }
  });
})();
