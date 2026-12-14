/* The Site Visit Copilot explainer (see story.js). 124 beats, 74.4 seconds, on the score from
   4.8 s: the problem over its quiet build, the drop on "So I built a copilot" (19.2 s in the
   score), and the cuts after it on its bars (a bar every 4 beats from the drop, the big hits
   every 8).

     0  cover          the particles spell the name
     8  the problem    a consultant visits a house; afterwards a checklist of about 64 items is
                       filled at a desk, from memory, so the gaps show up too late (red): a
                       second trip
    24  the copilot    on the drop: the visit's photos come in unsorted, each is read once and
                       sorted into its slot, and the bad ones are put aside
    32  an example     the owner says gas, the photo shows an oil boiler: two facts, each with
                       its source; code spots the conflict and shows both sides
    48  on site        the checklist with a status on every row; the guide picks out what is
                       open; the guided camera takes the missing photo
    56  the homeowner  what only they can give goes to WhatsApp; the bot checks every photo
    64  the hard part  a model can make things up (an invented "wooden board", which dissolves),
                       so nothing is trusted unchecked, and code decides what code can
    72  the proof      98.3 % of 2,353 checks; 80 of 80 hard photos
    80  the stack      every tool, as chips
    84  how it works   the particles draw the pipeline, and one visit runs through it
   100  where it stands  built in one night at Big Berlin Hack; next, a real visit
   108  my part        solo build, end to end; every limit written down
   116  end            back to the name

   Every number is Site Visit Copilot's own, from its repository (berkayozdemr/onSiteAssist):
   its README and docs (pipeline.md, evaluation.md, limitations.md), the eval run of 28 November
   2026 and its git history (first commit 28 November 2026 16:45, last 29 November 06:19, Berlin
   time; 68 pull requests merged). The example is one of the planted cases of its own test set
   (visit 06, "The photos say otherwise": a transcript written by hand for testing, which passed
   in that run), not a real house. The hackathon brought no prize, and no consultant has tried
   the app on a real visit, so the reel claims neither. */
(function () {
  'use strict';
  var Story = window.Story;
  if (!Story) return;

  // the pipeline, as particles: [x, y, kind, step, name]; kinds 0 card, 1 orb, 2 hexagon,
  // 3 database, 4 person, 5 chart. Steps light up in order (the run's steps). The last link
  // lights up last: a fix on site, from the checklist back to a new photo.
  var ARCH = {
    seed: 441, sy: 1, gh: 1.1, box: [0.66, 0.74],
    nodes: [
      [-0.36, 0.62, 0, 1, 'Photos'], [0.36, 0.62, 0, 2, 'Conversation'], [0, 0.34, 1, 1, 'Gemini'],
      [0, 0.06, 3, 3, 'Facts'], [-0.36, -0.22, 1, 4, 'Fill'], [0.36, -0.22, 2, 5, 'Code'],
      [0, -0.52, 5, 6, 'Checklist']
    ],
    edges: [[0, 2], [1, 2], [2, 3], [3, 4], [4, 5], [3, 5], [5, 6], [6, 0]],
    bend: [-0.14, 0.14, 0, 0.14, 0.1, -0.14, 0.14, 0.62],
    estep: [null, 2, null, null, null, null, null, 7]
  };
  function num(lines, seed) {
    return function (N, Shapes, FONT) { return Shapes.text(N, lines, FONT, seed, { px: 220, edge: 0.32, stretch: 'expanded' }); };
  }
  function int(v) { return Math.round(v).toLocaleString('en-US'); }
  function lin(x) { return x; }

  Story.define('sitevisit', {
    word: ['SITE VISIT', 'COPILOT'],
    music: 4.8,
    shapes: {
      word: { reg: [180, 262, 146, 68] },
      house: { layer: 6, fx: 6, reg: [166, 322, 88, 100], tilt: [-0.55, 0.2], sway: 0.14 },
      list: { gen: function (N, S) { return S.svList(N); }, fx: 72, reg: [170, 326, 96, 118], sway: 0.03 },
      pile: { gen: function (N, S) { return S.svPile(N); }, fx: 73, reg: [160, 318, 112, 124], sway: 0.025 },
      versus: { gen: function (N, S) { return S.svVersus(N); }, fx: 74, reg: [160, 322, 128, 100], sway: 0.02 },
      cam: { gen: function (N, S) { return S.svCam(N); }, fx: 75, reg: [160, 322, 96, 126], sway: 0.02 },
      chat: { gen: function (N, S) { return S.svChat(N); }, fx: 76, reg: [112, 332, 84, 124], sway: 0.02 },
      invent: { gen: num(['WOODEN', 'BOARD?'], 87), fx: 1, reg: [168, 318, 126, 78] },
      n983: { gen: num(['98.3%'], 88), fx: 1, reg: [168, 252, 132, 62] },
      arch: { gen: function (N, S) { return S.pipe(N, ARCH); }, fx: 15, reg: [172, 330, 132, 176], box: ARCH.box, sway: 0.012, gain: 1.3 }
    },

    // the particles' film and the sounds, in beats
    plan: function (k) {
      var i;
      k.seg(0, 3, 'scatter', 'word', 1);
      k.ev(0, 'whoosh', 0.5); k.ev(3, 'impact', 0.45, true); k.ev(7.3, 'whoosh', 0.4);
      // the problem: the house; the checklist, filled from memory; its gaps
      k.seg(8, 2.5, 'word', 'house', 0); k.ev(8, 'impact', 0.5, true);
      [9.2, 9.8, 10.4].forEach(function (b, j) { k.ev(b, 'tick', 0.26, false, 1.2 + j * 0.1); });
      k.seg(12, 2, 'house', 'list', 1); k.ev(11.6, 'whoosh', 0.35); k.ev(12, 'impact', 0.45, true);
      for (i = 0; i < 8; i++) k.ev(13 + i * 0.34, 'tick', 0.16, false, 1.15 + i * 0.05);
      k.ev(16, 'whoosh', 0.45);
      [16.6, 17.4, 18.2].forEach(function (b) { k.ev(b, 'tick', 0.34, false, 0.75); });
      [20, 21, 22, 23].forEach(function (b, j) { k.ev(b, 'impact', 0.45 + j * 0.08, true); });
      k.ev(21.25, 'riser', 0.75);
      // the drop: the copilot; the photos come in, are read and sorted
      k.seg(24, 2, 'list', 'pile', 1); k.ev(24, 'impact', 1, true);
      k.ev(28, 'impact', 0.5, true);
      for (i = 0; i < 12; i++) k.ev(28.35 + i * 0.155, 'tick', 0.15, false, 1.1 + i * 0.06);
      k.ev(30, 'whoosh', 0.32); k.ev(31.1, 'tick', 0.42, false, 0.6);
      // the example: the sentence; the photo; the conflict; both sides
      k.seg(32, 2, 'pile', 'versus', 1); k.ev(31.6, 'whoosh', 0.45); k.ev(32, 'impact', 0.7, true);
      k.ev(34.5, 'tick', 0.4, false, 1.3);
      k.ev(36, 'impact', 0.5, true); k.ev(38.4, 'tick', 0.4, false, 1.3);
      k.ev(40, 'impact', 0.7, true); k.ev(40.6, 'tick', 0.45, false, 0.6);
      k.ev(44, 'impact', 0.5, true);
      [44.7, 45.4, 46.1].forEach(function (b) { k.ev(b, 'tick', 0.34, false, 1.3); });
      // on site: the checklist with its statuses; the guided camera
      k.seg(48, 2, 'versus', 'list', 1); k.ev(47.6, 'whoosh', 0.45); k.ev(48, 'impact', 0.8, true);
      [49.4, 49.8, 50.2].forEach(function (b, j) { k.ev(b, 'tick', 0.36, false, 1.0 + j * 0.15); });
      k.seg(52, 1.8, 'list', 'cam', 2); k.ev(51.6, 'whoosh', 0.4); k.ev(52, 'impact', 0.5, true);
      k.ev(54.3, 'tick', 0.4, false, 1.5); k.ev(54.9, 'impact', 0.6, true);
      // the homeowner: the chat, message by message
      k.seg(56, 1.6, 'cam', 'chat', 1); k.ev(55.6, 'whoosh', 0.5); k.ev(56, 'impact', 0.9, true);
      [57.6, 58.6, 60.5, 61.8, 62.8].forEach(function (b, j) { k.ev(b, 'tick', 0.36, false, j === 1 ? 0.7 : 1.3 + (j === 4 ? 0.3 : 0)); });
      k.ev(60, 'impact', 0.5, true);
      // the hard part: something made up, shown and gone; then the part that code decides
      k.seg(64, 1.2, 'chat', 'invent', 1); k.ev(63.5, 'whoosh', 0.5); k.ev(64, 'impact', 0.85, true);
      k.seg(66.4, 1.5, 'invent', 'scatter', 4); k.ev(66.4, 'whoosh', 0.55);
      k.seg(68, 2, 'scatter', 'list', 1); k.ev(67.6, 'whoosh', 0.3); k.ev(68, 'impact', 0.7, true);
      [68.8, 69.3, 69.8].forEach(function (b) { k.ev(b, 'tick', 0.3, false, 1.4); });
      // the proof, one a bar
      k.seg(72, 1.4, 'list', 'n983', 1); k.ev(71.5, 'whoosh', 0.4); k.ev(72, 'impact', 0.85, true);
      k.seg(76, 1.6, 'n983', 'pile', 2); k.ev(75.5, 'whoosh', 0.35); k.ev(76, 'impact', 0.7, true);
      k.ev(77.3, 'tick', 0.4, false, 0.6);
      for (i = 0; i < 6; i++) k.ev(77.9 + i * 0.16, 'tick', 0.16, false, 1.3 + i * 0.07);
      // the stack
      k.seg(80, 1.6, 'pile', 'scatter', 1); k.ev(79.5, 'whoosh', 0.5); k.ev(80, 'impact', 0.5, true);
      [80.6, 81.2, 81.8, 82.4].forEach(function (b) { k.ev(b, 'tick', 0.3, false, 1.6); });
      // how it works: the pipeline, and one visit through it
      k.seg(83.5, 2.5, 'scatter', 'arch', 2); k.ev(83.4, 'whoosh', 0.6); k.ev(84, 'impact', 0.85, true);
      [86, 88, 90, 92, 94, 96, 98].forEach(function (b) { k.ev(b, 'tick', 0.5, false, 1.1); k.ev(b - 0.2, 'whoosh', 0.18); });
      // where it stands
      k.seg(100, 2, 'arch', 'house', 1); k.ev(99.6, 'whoosh', 0.5); k.ev(100, 'impact', 0.7, true);
      k.ev(104, 'impact', 0.55, true);
      [104.8, 105.4, 106].forEach(function (b) { k.ev(b, 'tick', 0.3, false, 1.2); });
      // my part: the checklist again, its open rows closed one by one
      k.seg(108, 2, 'house', 'list', 1); k.ev(107.6, 'whoosh', 0.5); k.ev(108, 'impact', 0.7, true);
      [109.6, 110.5, 111.4].forEach(function (b, j) { k.ev(b, 'tick', 0.36, false, 1.2 + j * 0.15); });
      k.ev(112, 'impact', 0.5, true); k.ev(112.3, 'riser', 0.45);
      // and back to the name
      k.seg(116, 3, 'list', 'word', 1); k.ev(116, 'whoosh', 0.55); k.ev(117.25, 'riser', 0.6); k.ev(120, 'impact', 1, true);
      return 124;
    },

    // the particles' values at time t
    fx: function (t, o, h) {
      var B = h.B, b = t / B, keys = h.keys;
      if (b >= 12 && b < 24) {
        // the checklist, from memory: it fills, but not all of it; the gaps show, then press
        o.u[1] = keys([[12.9 * B, 0], [15.7 * B, 1]], t, lin);
        o.u[3] = keys([[16.3 * B, 0], [17.6 * B, 1], [20 * B, 1], [21.2 * B, 2]], t);
      } else if (b >= 24 && b < 32) {
        // the photos: read one by one, sorted, the bad ones put aside
        o.u[2] = keys([[28.3 * B, 0], [30.2 * B, 1]], t, lin);
        o.u[1] = keys([[29.9 * B, 0], [31.5 * B, 1]], t, lin);
        o.u[3] = keys([[31 * B, 0], [31.7 * B, 1]], t);
      } else if (b >= 32 && b < 48) {
        // the example: the sentence is found, the photo is read, the two disagree, the photo is pre-selected
        o.u[1] = keys([[32.7 * B, 0], [34.7 * B, 1]], t, lin);
        o.u[2] = keys([[36.2 * B, 0], [38.5 * B, 1]], t, lin);
        o.u[3] = keys([[40.1 * B, 0], [40.9 * B, 1], [44.2 * B, 1], [45.2 * B, 2]], t);
      } else if (b >= 48 && b < 52) {
        // the checklist, by the copilot: a status on every row, and the guide picks out the open ones
        o.u[1] = 1; o.u[2] = 1; o.u[0] = keys([[49.2 * B, 0], [50.2 * B, 1]], t);
      } else if (b >= 52 && b < 56) {
        // the camera: into the outline and into focus, then the photo is taken
        o.u[1] = keys([[52.9 * B, 0], [54.4 * B, 1]], t); o.u[2] = keys([[54.8 * B, 0], [55.7 * B, 1]], t, lin);
      } else if (b >= 56 && b < 64.6) {
        // the chat: its five messages
        o.u[1] = keys([[57.4 * B, 0], [57.9 * B, 1], [58.4 * B, 1], [58.9 * B, 2], [60.3 * B, 2], [60.8 * B, 3], [61.6 * B, 3], [62.1 * B, 4], [62.6 * B, 4], [63.1 * B, 5]], t, lin);
      } else if (b >= 68 && b < 72) {
        // what code decides: the statuses stand out
        o.u[1] = 1; o.u[2] = 1; o.u[0] = -keys([[68.6 * B, 0], [69.6 * B, 1]], t);
      } else if (b >= 76 && b < 80) {
        // the hard photos: the bad ones flagged, the good ones ticked
        o.u[1] = 1; o.u[3] = keys([[76.9 * B, 0], [77.6 * B, 1], [77.8 * B, 1], [79 * B, 2.4]], t, lin);
      } else if (b >= 108 && b < 116.6) {
        // the checklist once more: its open rows are closed on site, and the rest confirmed
        o.u[1] = 1; o.u[2] = 1; o.u[3] = keys([[109.4 * B, 0], [109.9 * B, 1], [110.3 * B, 1], [110.8 * B, 2], [111.2 * B, 2], [111.7 * B, 3], [112.6 * B, 3], [113.6 * B, 4]], t);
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
      if (b >= 20 && b < 24) { o.chaos = 0.1 + ab * 0.5; o.aberr = ab * 0.012; }
      o.bright = keys([[23.1 * B, 1], [23.75 * B, 0.2], [24 * B, 1.35], [25.5 * B, 1]], t);
      [24, 56, 84, 120].forEach(function (x) { var a = t - x * B; if (a >= 0 && a < 3) o.streak = Math.max(o.streak, 1.4 * Math.exp(-a * 1.8)); });
      // the pipeline lights up one step at a time as one visit goes through it
      var pv = 0;
      if (b >= 84) [86, 88, 90, 92, 94, 96, 98].forEach(function (x, i) { if (b >= x) pv = i + h.inOut((t - x * B) / 0.55); });
      o.pipe = pv;
      // the camera
      var cam = [180, 320, 1, 0], nb;
      if (b < 8) cam[2] = keys([[0, 1], [8 * B, 0.92]], t, h.smooth);
      else if (b < 12) cam[2] = keys([[8 * B, 1.1], [12 * B, 0.98]], t, h.smooth);
      else if (b < 24) cam[2] = keys([[12 * B, 1.08], [19.6 * B, 0.98], [23.4 * B, 0.9]], t, h.smooth);
      else if (b < 32) cam[2] = keys([[24 * B, 1.12], [31.6 * B, 0.98]], t, h.smooth);
      else if (b < 48) { nb = 32 + Math.floor((b - 32) / 4) * 4; cam[2] = keys([[nb * B, 1.05], [(nb + 4) * B, 0.97]], t, h.smooth); }
      else if (b < 52) cam[2] = keys([[48 * B, 1.06], [52 * B, 0.97]], t, h.smooth);
      else if (b < 56) cam[2] = keys([[52 * B, 1.08], [54.7 * B, 1], [54.95 * B, 0.94], [56 * B, 0.97]], t, h.smooth);
      else if (b < 64) cam[2] = keys([[56 * B, 1.06], [64 * B, 0.96]], t, h.smooth);
      else if (b < 80) { nb = 64 + Math.floor((b - 64) / 4) * 4; cam[2] = keys([[nb * B, 1.08], [(nb + 4) * B, 0.97]], t, h.smooth); }
      else if (b < 86) cam[2] = b < 84 ? 1 : keys([[84 * B, 1.06], [86 * B, 1]], t, h.smooth);
      else if (b < 100) {
        // on each part as the visit reaches it (each move takes 0.7 s from its step); out to the
        // whole pipeline for the last link
        var P = [[86, 128, 220, 0.7], [88, 216, 220, 0.7], [90, 172, 300, 0.72], [92, 126, 384, 0.68], [94, 220, 384, 0.68], [96, 172, 440, 0.68], [98, 180, 320, 1]];
        var K0 = [], K1 = [], K2 = [];
        P.forEach(function (q) { K0.push([q[0] * B, q[1]]); K1.push([q[0] * B, q[2]]); K2.push([q[0] * B, q[3]]); });
        var shift = function (K) { var out = []; K.forEach(function (p2, i) { if (i) out.push([p2[0], K[i - 1][1]]); out.push([p2[0] + 0.7, p2[1]]); }); return out; };
        cam[0] = keys(shift(K0), t); cam[1] = keys(shift(K1), t); cam[2] = keys(shift(K2), t);
        cam[3] = Math.sin(t * 0.4) * 0.1 * (b < 98 ? 1 : 0);
        o.blur = b < 98 ? 0.006 : 0.002;
      }
      else if (b < 108) cam[2] = keys([[100 * B, 1.06], [108 * B, 0.94]], t, h.smooth);
      else if (b < 116) cam[2] = keys([[108 * B, 1.1], [116 * B, 0.95]], t, h.smooth);
      else cam[2] = keys([[118 * B, 1.02], [124 * B, 0.94]], t, h.smooth);
      o.cam = cam;
      // the headline's band, kept clear of particles while the camera is close (during the run, up
      // past the top of the frame: the parts the camera has left behind would otherwise sit on the
      // profile bar)
      if (b >= 86 && b < 98.8) o.clear = [180, 40, 192, 133, h.clamp((b - 86) / 0.6, 0, 1) * h.clamp((98.8 - b) / 0.6, 0, 1) * 1.12];
    },

    // the drawing
    build: function (k) {
      var B = k.B, at = function (b) { return b * B; }, root = k.root, api = k.api, gl = api.gl;
      var c1 = k.story.c1, c2 = k.story.c2, S = window.Shapes;
      function head(b, lines, outB, o) {
        o = o || {};
        var L = k.lines(o.parent || root, o.x == null ? 24 : o.x, o.y || 120, lines, o.cls || 'st-h', { lh: o.lh || 34, anchor: o.anchor });
        return k.rise(L, at(b), { out: outB == null ? null : at(outB), stagger: o.stagger });
      }
      // a headline's small line under it
      function sub(b, text, outB) { return head(b, [].concat(text), outB, { cls: 'st-s', y: 186, lh: 16, stagger: 0.06 }); }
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
      // big words drawn as text where there are no particles to spell them (smaller than the other reels'
      // names: 'SITE VISIT' is a long line)
      function big(b, lines, outB, x, y) {
        var L = head(b, lines, outB, { cls: 'st-name', x: x, y: y, lh: 46, anchor: 'middle' });
        L.items.forEach(function (tx) { tx.style.fontSize = '42px'; });
        return L;
      }
      // a label that stays pinned to a point of a particle picture
      var pinned = [];
      function pin(el, kind, x, y, dx, dy, from, to) { pinned.push({ el: el, kind: kind, x: x, y: y, dx: dx, dy: dy, from: from, to: to }); }
      var pp = [0, 0, 1];
      k.each(function (t) {
        for (var i = 0; i < pinned.length; i++) {
          var q = pinned[i];
          if (t < q.from || t > q.to) continue;
          api.project(q.kind, q.x, q.y, pp, q.flat ? undefined : 0);
          q.el.setAttribute('transform', 'translate(' + (pp[0] + q.dx).toFixed(1) + ' ' + (pp[1] + q.dy).toFixed(1) + ')');
        }
      });
      // text pinned to a picture, shown from beat b0 to b1: returns the inner group, to animate
      function tag(kind, x, y, lines, cls, anchor, b0, b1, o) {
        o = o || {};
        var g = k.g(o.parent || root), gi = k.g(g);
        [].concat(lines).forEach(function (s, i) { k.text(gi, 0, i * (o.lh || 10), s, cls, { 'text-anchor': anchor || null, fill: o.fill || null }); });
        pin(g, kind, x, y, o.dx || 0, o.dy || 0, at(b0) - 0.3, at(b1) + 0.3);
        k.tl.set(g, { autoAlpha: 0 }, 0); k.tl.set(g, { autoAlpha: 1 }, at(b0) - 0.02); k.tl.set(g, { autoAlpha: 0 }, at(b1));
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
      // HUD lines that come in one after another: [[icon, text, cls, icon cls], ...] at the beats in bs
      function lines(parent, y0, dy, L, bs) {
        return L.map(function (q, i) {
          var g = iconLine(parent, y0 + i * dy, q[0], q[1], q[2], q[3]);
          k.tl.set(g, { opacity: 0 }, 0); k.inn(g, at(bs[i]), { x: -6, dur: 0.4 });
          return g;
        });
      }

      /* ---------- 0: the cover ---------- */
      kicker(0.3, 'CASE 08', 'Big Berlin Hack · 2026', 7.4);
      if (!gl) big(0.4, ['SITE VISIT', 'COPILOT'], 7.4, 180, 244);
      var cs = head(3.2, ['The site-visit checklist,', '*filled from photos.*'], 7.3, { cls: 'st-sub', x: 180, y: 372, lh: 24, anchor: 'middle' });
      k.shine(cs.items[1], at(4.4), 1.1);

      /* ---------- 8: the problem ---------- */
      kicker(8, '01', 'The problem', 23.5);
      head(8, ['A consultant', '*visits a house.*'], 11.6);
      sub(8.3, 'To plan solar panels and a heat pump.', 11.6);
      var vis = k.scene(at(8.6), at(12));
      k.text(vis, 24, 462, 'ON EVERY VISIT', 'st-m st-dim');
      ['PHOTOS, UNSORTED', 'MEASUREMENTS', 'A LONG CONVERSATION'].forEach(function (nm, i) {
        var tx = k.text(vis, 24, 484 + i * 17, nm, 'st-m st-w');
        k.inn(tx, at(9.2 + i * 0.6), { y: 5, dur: 0.4 });
      });
      k.out(vis, at(11.6), { y: 6, dur: 0.3 });
      head(12, ['Then a checklist,', '_from memory._'], 15.6);
      sub(12.3, 'Filled at a desk, after the visit.', 15.6);
      var chk = k.scene(at(12.5), at(16));
      var n64 = row(chk, 484, 'ITEMS TO FILL');
      k.count(n64, at(12.8), 1.4, 0, 64, function (v) { return 'ABOUT ' + Math.round(v); });
      row(chk, 502, 'FILLED').textContent = 'AT A DESK, LATER';
      k.inn(chk, at(12.6), { y: 6, dur: 0.5 });
      k.out(chk, at(15.6), { y: 6, dur: 0.3 });
      head(16, ['So the gaps', '_show up too late._'], 19.6);
      var slip = k.scene(at(16.2), at(20));
      k.text(slip, 24, 462, 'FOR EXAMPLE', 'st-m st-dim');
      ['A PHOTO THAT CAME OUT BLURRED', 'A FUSE NOBODY WROTE DOWN', 'A ROOF THAT COULD BE ASBESTOS'].forEach(function (s, i) {
        var g = k.g(slip);
        k.text(g, 24, 484 + i * 17, '✕', 'st-m st-hot');
        k.text(g, 40, 484 + i * 17, s, 'st-m st-w');
        k.inn(g, at(16.6 + i * 0.8), { x: -6, dur: 0.4 });
      });
      k.out(slip, at(19.7), { y: 6, dur: 0.3 });
      var nb = head(20, ['Closing one means', '_a second trip._'], 23.4);
      k.glitch(nb.items[1], shakeAt, 0.45);
      k.glitch(nb.items[0], [at(20), at(22)], 0.3);

      /* ---------- 24: the copilot ---------- */
      k.flash(at(24), 1);
      kicker(24, '02', 'The copilot', 31.6);
      var sb = head(24.15, ['So I built', '*a copilot.*'], 27.6, { cls: 'st-h st-xl', y: 126, lh: 42 });
      k.shine(sb.items[1], at(25), 1);
      head(25, ['It fills the checklist on site, before you leave.'], 27.5, { cls: 'st-s', y: 196, lh: 16 });
      // what goes in, and what comes out, as chips
      var pil = k.scene(at(24.6), at(27.9)), px = 24, py = 474;
      [['Photos', c1], ['The conversation', '#38bdf8'], ['A filled checklist', c2], ['Its evidence', '#c4b5fd']].forEach(function (q, i) {
        var ch = k.chip(pil, 0, 0, q[0], { dot: q[1] });
        if (px + ch.w > 288) { px = 24; py += 28; }
        ch.g.setAttribute('transform', 'translate(' + px + ' ' + py + ')');
        k.pop(ch.g, at(25.2) + i * 0.3 * B, (px + ch.w / 2) + ' ' + py);
        px += ch.w + 8;
      });
      k.out(pil, at(27.6), { y: 6, dur: 0.3 });
      head(28, ['*Photos in,*', 'unsorted.'], 31.6);
      sub(28.3, 'Each is read once, and sorted into its slot.', 31.6);
      var PL = S.svPileLayout;
      // (the two that are put aside, named under them)
      [[7, 'A CAT'], [10, 'BLURRED']].forEach(function (q) {
        var gi = tag('pile', ((q[0] % 3) - 1) * PL.dx, PL.y0 - Math.floor(q[0] / 3) * PL.dy - PL.hh, q[1], 'st-m st-tiny st-hot', 'middle', 31.2, 32, { dy: 9 });
        k.inn(gi, at(31.25), { y: -4, dur: 0.3 });
      });
      var fv = k.scene(at(28.2), at(32));
      k.text(fv, 24, 468, 'A FULL VISIT', 'st-m st-dim');
      row(fv, 486, 'PHOTOS').textContent = 'ABOUT 48';
      row(fv, 502, 'MODEL CALLS').textContent = '60 TO 70';
      row(fv, 518, 'TIME').textContent = 'ABOUT 2 MINUTES';
      k.inn(fv, at(28.3), { y: 6, dur: 0.5 });
      k.out(fv, at(31.6), { y: 6, dur: 0.3 });

      /* ---------- 32: an example ---------- */
      kicker(32, '03', 'An example', 47.6);
      var VS = S.svVersusLayout;
      // the two sources' names, over them, and the fact each gives, in its pill
      [[VS.bx, 'THE CONVERSATION', 32.6], [VS.px, 'A PHOTO', 36.1]].forEach(function (q) {
        var gi = tag('versus', q[0] - VS.hw + 0.02, VS.cy + VS.hh, q[1], 'st-m st-tiny st-dim', null, q[2], 47.7, { dy: -6 });
        k.inn(gi, at(q[2]), { y: 4, dur: 0.4 });
      });
      var f1 = tag('versus', VS.bx, VS.py, 'fuel = gas', 'st-m st-w', 'middle', 34.3, 47.7, { dy: 3.5 });
      k.inn(f1, at(34.4), { dur: 0.4, s: 0.6, origin: '0 0' });
      var f2 = tag('versus', VS.px, VS.py, 'fuel = oil', 'st-m st-w', 'middle', 38.2, 47.7, { dy: 3.5 });
      k.inn(f2, at(38.3), { dur: 0.4, s: 0.6, origin: '0 0' });
      k.tl.to(f1, { opacity: 0.45, duration: 0.4 }, at(44.6));
      var note = k.text(root, 24, 444, 'A TEST VISIT WRITTEN FOR IT, NOT A REAL HOUSE', 'st-m st-tiny st-w');
      k.tl.set(note, { opacity: 0 }, 0); k.inn(note, at(33), { dur: 0.5 }); k.out(note, at(47.5), { dur: 0.3 });
      head(32.1, ['The owner says', '*“It’s gas.”*'], 35.6);
      sub(32.4, 'A fact, with the exact sentence it came from.', 35.6);
      var e1 = k.scene(at(32.6), at(36));
      k.text(e1, 24, 466, 'FACT 1', 'st-m st-dim');
      row(e1, 484, 'SOURCE').textContent = 'THE CONVERSATION';
      row(e1, 500, 'QUOTE').textContent = '“GAS. IT’S GAS.”';
      row(e1, 516, 'SAID BY').textContent = 'THE HOMEOWNER';
      k.inn(e1, at(33), { y: 6, dur: 0.5 }); k.out(e1, at(35.6), { y: 6, dur: 0.3 });
      head(36, ['The photo shows', '_an oil boiler._'], 39.6);
      sub(36.3, 'A second fact, from the photo of the cellar.', 39.6);
      var e2 = k.scene(at(36.2), at(40));
      k.text(e2, 24, 466, 'FACT 2', 'st-m st-dim');
      row(e2, 484, 'SOURCE').textContent = 'PHOTO IMG_6007';
      row(e2, 500, 'SHOWS').textContent = 'OIL BOILER, TWO TANKS';
      row(e2, 516, 'READ BY').textContent = 'GEMINI, ONCE';
      k.inn(e2, at(36.4), { y: 6, dur: 0.5 }); k.out(e2, at(39.6), { y: 6, dur: 0.3 });
      head(40, ['Code spots', '*the conflict.*'], 43.6);
      sub(40.3, 'No model decides this: the two facts are compared.', 43.6);
      var e3 = k.scene(at(40.2), at(44));
      row(e3, 484, 'STATUS', 'st-amber').textContent = 'CONFLICT';
      row(e3, 500, 'PRE-SELECTED').textContent = 'THE PHOTO’S SIDE';
      row(e3, 516, 'SHOWN AS, AT MOST').textContent = '60% CERTAIN';
      k.inn(e3, at(40.5), { y: 6, dur: 0.5 }); k.out(e3, at(43.6), { y: 6, dur: 0.3 });
      head(44, ['Both sides,', '*with evidence.*'], 47.6);
      sub(44.3, 'So the consultant asks again, while still there.', 47.6);
      var e4 = k.scene(at(44.2), at(48));
      lines(e4, 482, 17, [['check', 'THE SENTENCE, WORD FOR WORD', 'st-w'], ['check', 'THE PHOTO IT WAS READ FROM', 'st-w'], ['check', 'SETTLED BEFORE LEAVING', 'st-acc-t']], [44.7, 45.4, 46.1]);
      k.out(e4, at(47.6), { y: 6, dur: 0.3 });

      /* ---------- 48: on site ---------- */
      kicker(48, '04', 'On site', 55.6);
      head(48.1, ['A guide shows', '*what is open.*'], 51.6);
      sub(48.4, 'Every answer has a status. Open ones come first.', 51.6);
      var LL = S.svListLayout;
      // the open rows, named beside them, the most important first
      [[6, 'CONFLICT', 49.4], [4, 'MISSING', 49.8], [9, 'MISSING', 50.2]].forEach(function (q) {
        var gi = tag('list', -LL.hw, LL.y0 - q[0] * LL.dy, q[1], 'st-m st-tiny', 'end', q[2], 52, { dx: -7, dy: 3, fill: q[1] === 'MISSING' ? '#ff5a64' : '#bd80ff' });
        k.inn(gi, at(q[2]), { x: -6, dur: 0.4 });
      });
      var leg = k.scene(at(48.5), at(52));
      k.text(leg, 24, 466, 'A STATUS ON EVERY ROW, SET BY CODE', 'st-m st-dim');
      [['FILLED', c2, 24, 486], ['NEEDS A LOOK', c1, 150, 486], ['MISSING', '#ff5a64', 24, 504], ['CONFLICT', '#bd80ff', 150, 504]].forEach(function (q, i) {
        var g = k.g(leg);
        k.circle(g, q[2] + 4, q[3] - 3.4, 3.4, { fill: q[1] });
        k.text(g, q[2] + 14, q[3], q[0], 'st-m st-w');
        k.inn(g, at(48.8 + i * 0.2), { x: -5, dur: 0.4 });
      });
      k.out(leg, at(51.6), { y: 6, dur: 0.3 });
      head(52, ['A guided camera', '*fills the gap.*'], 55.6);
      sub(52.3, 'It checks focus and light, and gives a hint.', 55.6);
      var CL = S.svCamLayout;
      var what = tag('cam', 0, CL.cy + CL.gh, 'OPEN METER CABINET', 'st-m st-tiny st-w', 'middle', 52.7, 56, { dy: -6 });
      k.inn(what, at(52.8), { y: 4, dur: 0.4 });
      ['SHARP', 'BRIGHT'].forEach(function (nm, i) {
        var gi = tag('cam', 0.1, CL.by[i], nm, 'st-m st-tiny st-dim', null, 52.9, 56, { dy: 3 });
        k.inn(gi, at(53 + i * 0.2), { x: -4, dur: 0.4 });
      });
      var hud = k.scene(at(52.6), at(56));
      var hv = row(hud, 484, 'HINT'), sv = row(hud, 502, 'PHOTO', 'st-acc-t');
      k.each(function (t) {
        if (t < at(52.6) || t > at(56)) return;
        var s1 = t < at(54.3) ? '“MOVE RIGHT.”' : '“GOOD, HOLD STILL.”', s2 = t < at(54.95) ? '' : 'TAKEN, SLOT FILLED';
        if (hv.textContent !== s1) hv.textContent = s1;
        if (sv.textContent !== s2) sv.textContent = s2;
      });
      k.inn(hud, at(52.9), { y: 6, dur: 0.5 }); k.out(hud, at(55.6), { y: 6, dur: 0.3 });

      /* ---------- 56: the homeowner ---------- */
      k.flash(at(56), 0.7);
      kicker(56, '05', 'The homeowner', 63.6);
      head(56.1, ['The homeowner', '*gets a WhatsApp.*'], 59.6);
      sub(56.4, 'For the few things only they can give.', 59.6);
      head(60, ['The bot checks', '*every photo.*'], 63.6);
      sub(60.3, 'Not usable? It says what to do differently.', 63.6);
      var CH = S.svChatLayout;
      // what each message is, beside it
      [[0, ['THE BOT ASKS', 'FOR A PHOTO'], 'st-w', 57.6], [1, ['TOO DARK'], 'st-hot', 58.7], [2, ['IT SAYS WHAT', 'TO CHANGE'], 'st-w', 60.5], [3, ['A BETTER ONE'], 'st-w', 61.8], [4, ['USABLE'], 'st-acc-t', 62.8]].forEach(function (q) {
        var gi = tag('chat', 0.66, CH[q[0]][1], q[1], 'st-m st-tiny ' + q[2], null, q[3], 63.8, { dy: q[1].length > 1 ? -2 : 3 });
        k.inn(gi, at(q[3]), { x: -6, dur: 0.4 });
      });
      var chn = k.scene(at(56.6), at(64));
      row(chn, 492, 'SENT BY').textContent = 'WHATSAPP, OR SMS';
      row(chn, 510, 'ANSWERS IN').textContent = 'THE HOMEOWNER’S LANGUAGE';
      k.inn(chn, at(56.8), { y: 6, dur: 0.5 }); k.out(chn, at(63.6), { y: 6, dur: 0.3 });

      /* ---------- 64: the hard part ---------- */
      k.flash(at(64), 0.85);
      kicker(64, '06', 'The hard part', 71.6);
      head(64.1, ['A model can', '_make things up._'], 67.6);
      sub(64.4, ['In a test run, a photo too dark to read', 'still gave a “wooden meter board”.'], 67.6);
      if (!gl) big(64.4, ['WOODEN', 'BOARD?'], 66.6, 168, 310);
      var tr = k.scene(at(64.6), at(68));
      k.text(tr, 24, 446, 'SO NOTHING IS TRUSTED UNCHECKED', 'st-m st-dim');
      lines(tr, 466, 18, [['check', 'EVERY REPLY MUST FIT A SCHEMA', 'st-w'], ['check', 'EVERY QUOTE MUST BE IN THE TALK', 'st-w'], ['x', 'AN UNUSABLE PHOTO GIVES NO FACTS', 'st-hot', 'st-ico-hot']], [64.9, 65.6, 66.4]);
      k.out(tr, at(67.6), { y: 6, dur: 0.3 });
      head(68, ['And code decides', '*what code can.*'], 71.6);
      sub(68.3, 'Status, risk flags and the verdict use no model.', 71.6);
      var cd = k.scene(at(68.4), at(72));
      [['STEPS IN THE PIPELINE', 8], ['OF THEM, CALLING A MODEL', 4], ['RISK RULES, IN PLAIN CODE', 9]].forEach(function (q, i) {
        var n = row(cd, 480 + i * 17, q[0], i === 2 ? 'st-acc-t' : 'st-w');
        k.count(n, at(68.7) + i * 0.25, 0.8, 0, q[1], function (v) { return String(Math.round(v)); });
      });
      k.inn(cd, at(68.6), { y: 6, dur: 0.5 }); k.out(cd, at(71.6), { y: 6, dur: 0.3 });

      /* ---------- 72: the proof ---------- */
      kicker(72, '07', 'The proof', 79.6);
      var r1 = k.scene(at(72), at(76) - 0.03);
      if (!gl) { var n1 = k.text(r1, 180, 280, '98.3%', 'st-num', { 'text-anchor': 'middle' }); k.pop(n1, at(72), '180 250', { from: 1.4, ease: 'expo.out' }); }
      head(72.25, ['of 2,353 checks right'], 75.55, { parent: r1, cls: 'st-h2', y: 362, lh: 25 });
      head(72.5, ['On 20 test visits with planted traps.'], 75.6, { parent: r1, cls: 'st-s', y: 384, lh: 16 });
      row(r1, 426, 'PLANTED TRAPS PASSED').textContent = '120 / 130';
      row(r1, 443, 'RISK FLAGS RIGHT').textContent = '117 / 119';
      row(r1, 460, 'PHOTOS IN THE RIGHT SLOT').textContent = '139 / 149';
      k.text(r1, 24, 484, 'ITS OWN TEST SET, ONE RUN: NOT A BENCHMARK', 'st-m st-tiny st-dim');
      head(76, ['*80 of 80*', 'hard photos.'], 79.6);
      sub(76.3, 'Blur, glare, a finger on the lens, look-alikes.', 79.6);
      var r2 = k.scene(at(76.2), at(80));
      row(r2, 484, 'INVENTED DETAILS', 'st-acc-t').textContent = '0';
      row(r2, 501, 'WHATSAPP CHATS RIGHT').textContent = '34 / 36';
      var ut = row(r2, 518, 'UNIT TESTS'); k.count(ut, at(76.6), 1.1, 0, 490, function (v) { return int(v); });
      k.inn(r2, at(76.5), { y: 6, dur: 0.5 }); k.out(r2, at(79.6), { y: 6, dur: 0.3 });

      /* ---------- 80: the stack ---------- */
      kicker(80, '08', 'The stack', 83.8);
      head(80, ['Built with'], 83.4);
      var stk = k.scene(at(80), at(84.2)), tools = ['TypeScript', 'Node 22', 'Hono', 'React 19', 'Vite', 'Tailwind', 'Zod', 'Gemini', 'ClickHouse', 'Cloud Run', 'Vonage', 'Gradium', 'Vitest', 'PWA'];
      var dotc = ['#38bdf8', '#34d399', '#fb923c', '#38bdf8', '#a78bfa', '#38bdf8', '#94a3b8', c1, c1, '#38bdf8', '#a78bfa', '#f472b6', c2, '#94a3b8'];
      var sx = 24, sy = 176;
      tools.forEach(function (name, j) {
        var c = k.chip(stk, 0, 0, name, { dot: dotc[j] }), maxX = sy > 300 ? 288 : 336;
        if (sx + c.w > maxX) { sx = 24; sy += 36; }
        c.g.setAttribute('transform', 'translate(' + sx + ' ' + sy + ')');
        var ox = sx + c.w / 2;
        sx += c.w + 8;
        k.tl.fromTo(c.g, { opacity: 0, scale: k.reduce ? 1 : 1.9, svgOrigin: ox + ' ' + sy }, { opacity: 1, scale: 1, svgOrigin: ox + ' ' + sy, duration: 0.7, ease: 'expo.out' }, at(80.4) + j * 0.09);
        k.tl.to(c.g, { opacity: 0, scale: k.reduce ? 1 : 0.6, svgOrigin: ox + ' ' + sy, duration: 0.4, ease: 'power2.in' }, at(83.3) + j * 0.02);
      });
      head(81.5, ['One server on Cloud Run runs the pipeline.', 'The phone never sees a key.'], 83.4, { cls: 'st-s', y: sy + 40, lh: 16, stagger: 0.06 });

      /* ---------- 84: how it works, one visit through it ---------- */
      kicker(84, '09', 'How it works', 99.6);
      head(84, ['How it fits together.'], 85.8, { cls: 'st-h st-h-m', y: 122, lh: 30 });
      // [node, name, what, where the label goes (l left, b below, r below and right-aligned, a above and
      // right-aligned), when it lights]
      var NODE = [
        [ARCH.nodes[0], 'Photos', 'unsorted', 'b', 86], [ARCH.nodes[1], 'Conversation', 'the transcript', 'r', 88],
        [ARCH.nodes[2], 'Gemini', 'reads each once', 'l', 86], [ARCH.nodes[3], 'Facts', 'one source each', 'b', 90],
        [ARCH.nodes[4], 'Gemini', 'fills from facts', 'b', 92], [ARCH.nodes[5], 'Code', 'status · 9 risk rules', 'b', 94],
        [ARCH.nodes[6], 'Checklist', 'with its evidence', 'r', 96]
      ];
      var arc = k.scene(at(84), at(100.4));
      NODE.forEach(function (n) {
        var g = k.g(arc), gi = k.g(g), side = n[3], anc = side === 'b' ? 'middle' : 'end';
        k.text(gi, 0, 0, n[1], 'st-lab', { 'text-anchor': anc });
        var sb2 = k.text(gi, 0, 13, n[2], 'st-m st-dim st-tiny', { 'text-anchor': anc });
        // (once the camera is out on the whole pipeline, the names alone, so that they do not crowd)
        k.tl.to(sb2, { opacity: 0, duration: 0.4 }, at(98));
        pinned.push({ el: g, kind: 'arch', x: n[0][0], y: n[0][1], dx: 0, dy: 0, from: at(84), to: at(100.4), flat: true });
        g.__dx = side === 'l' ? -1 : 0; g.__rx = side === 'r' || side === 'a' ? 1 : 0; g.__up = side === 'a'; g.__r = n[0][2] === 1 ? 0.13 : 0.105; g.__anc = anc;
        k.tl.set(gi, { opacity: 0 }, 0);
        k.inn(gi, at(n[4]) + 0.15, { dur: 0.6, x: side === 'l' ? 10 : 0, y: side === 'l' ? 0 : -6 });
      });
      // the loop: a fix on site, from the checklist back to a new photo (beside its curve)
      var lp = k.g(arc), lpi = k.g(lp);
      k.text(lpi, 0, 0, 'A FIX', 'st-m st-acc-t st-tiny', { 'text-anchor': 'middle' });
      k.text(lpi, 0, 10, 'ON SITE', 'st-m st-acc-t st-tiny', { 'text-anchor': 'middle' });
      pinned.push({ el: lp, kind: 'arch', x: -0.5, y: 0.2, dx: 0, dy: 0, from: at(84), to: at(100.4), flat: true }); lp.__anc = 'middle';
      k.tl.set(lpi, { opacity: 0 }, 0);
      k.inn(lpi, at(98) + 0.2, { dur: 0.5 });
      k.each(function (t) {
        if (t < at(84) || t > at(100.4)) return;
        [].slice.call(arc.children).forEach(function (g) {
          if (g.__dx == null) return;
          var tr2 = g.getAttribute('transform'); if (!tr2) return;
          var mm = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(tr2); if (!mm) return;
          api.project('arch', 0.1, 0, pp); var unit = pp[2];
          var x = +mm[1] + g.__dx * (g.__r * unit + 9) + g.__rx * g.__r * unit, y = +mm[2] + (g.__dx ? 4 : g.__up ? -(g.__r * unit + 20) : g.__r * unit + 14);
          g.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
        });
        // (during the run, a label that leaves the picture fades out: up into the step's headline,
        // down into the caption, or off either side)
        [].slice.call(arc.children).forEach(function (g) {
          var tr2 = g.getAttribute('transform'), mm = tr2 && /translate\(([-\d.]+) ([-\d.]+)\)/.exec(tr2), op = 1;
          if (t >= at(86) && mm) {
            // (its width: of the name and what it is; of the name alone once that has gone)
            if (!g.__w) g.__w = [].slice.call(g.querySelectorAll('text')).map(function (tx) { return tx.getComputedTextLength(); });
            var x = +mm[1], y = +mm[2], w = t >= at(98.3) && g.__dx != null ? g.__w[0] : Math.max.apply(null, g.__w), lx = g.__anc === 'end' ? x - w : x - w / 2;
            op = k.clamp((y - 178) / 26, 0, 1) * k.clamp((500 - y - 13) / 20, 0, 1) * k.clamp((lx - 4) / 14, 0, 1) * k.clamp((296 - lx - w) / 14, 0, 1);
          }
          if (g.__op !== op) { g.style.opacity = op; g.__op = op; }
        });
      });
      var STEPS = [
        ['Photos', 'Gemini looks at each photo, once.'], ['Talk', 'And reads the conversation, quote by quote.'],
        ['Facts', 'Both become small facts, one source each.'], ['Fill', 'Each item is filled from facts only.'],
        ['Check', 'Code compares the sources and sets the status.'], ['Checklist', 'Every answer opens its evidence.'],
        ['Fix', 'A new photo re-runs only what it touches.']
      ];
      var rail = k.scene(at(86), at(99.8));
      var segs = STEPS.map(function (s2, j) { return k.rect(rail, 24 + j * 38.6, 96, 34.6, 2.5, 1.25, { class: 'st-seg' }); });
      k.inn(rail, at(86), { dur: 0.4 });
      k.each(function (t) {
        if (t < at(86) || t > at(100)) return;
        var curStep = Math.floor((t / B - 86) / 2);
        segs.forEach(function (sg, j) { var c = j < curStep ? 'st-seg past' : j === curStep ? 'st-seg cur' : 'st-seg'; if (sg.getAttribute('class') !== c) sg.setAttribute('class', c); });
      });
      STEPS.forEach(function (s2, j) {
        var b0 = 86 + j * 2, b1 = j < 6 ? b0 + 1.6 : 99.6;
        head(b0 + 0.08, ['*0' + (j + 1) + '* ' + s2[0]], b1, { cls: 'st-h', y: 136, lh: 34 });
        head(b0 + 0.22, [s2[1]], b1, { cls: 'st-b', y: 160, lh: 18 });
      });
      // a ring that locks on to the part the visit is in (the last step: the photos again)
      var NX = ARCH.nodes, ON = [0, 1, 3, 4, 5, 6, 0];
      var ring = k.g(root), rg1 = k.circle(ring, 0, 0, 20, { class: 'st-ring' }), rg2 = k.circle(ring, 0, 0, 26, { class: 'st-ring2' });
      k.tl.set(ring, { opacity: 0 }, 0);
      k.inn(ring, at(86.2), { dur: 0.4 }); k.out(ring, at(99.2));
      var pa = [0, 0, 1], pb = [0, 0, 1];
      k.each(function (t) {
        if (t < at(86) || t > at(100)) return;
        var j = Math.min(6, Math.floor((t / B - 86) / 2)), u = k.inOut((t - at(86 + j * 2)) / 0.7);
        var A = NX[ON[Math.max(0, j - 1)]], Bn = NX[ON[j]];
        api.project('arch', Bn[0], Bn[1], pb);
        api.project('arch', A[0], A[1], pa);
        var x = j ? k.lerp(pa[0], pb[0], u) : pb[0], y = j ? k.lerp(pa[1], pb[1], u) : pb[1], R = (Bn[2] === 1 ? 0.15 : 0.12) * pb[2];
        ring.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
        rg1.setAttribute('r', R.toFixed(1)); rg2.setAttribute('r', (R + 6 + 2 * Math.sin(t * 5)).toFixed(1));
        rg2.style.strokeDashoffset = (-t * 30).toFixed(1);
      });

      /* ---------- 100: where it stands ---------- */
      kicker(100, '10', 'Where it stands', 107.6);
      head(100.15, ['Built', '*in one night.*'], 103.6);
      sub(100.5, 'At Big Berlin Hack, for Reonic’s track.', 103.6);
      var ng = k.scene(at(100.4), at(104));
      row(ng, 484, 'FIRST COMMIT').textContent = '28 NOV 2026, 16:45';
      row(ng, 501, 'LAST COMMIT').textContent = '29 NOV 2026, 06:19';
      var prn = row(ng, 518, 'PULL REQUESTS, MERGED', 'st-acc-t'); k.count(prn, at(100.9), 1.2, 0, 68, function (v) { return int(v); });
      k.inn(ng, at(100.6), { y: 6, dur: 0.5 }); k.out(ng, at(103.6), { y: 6, dur: 0.3 });
      head(104, ['Next:', '*a real visit.*'], 107.6);
      sub(104.3, 'So far it has only seen generated photos.', 107.6);
      var nx = k.scene(at(104.4), at(108));
      k.text(nx, 24, 462, 'WHAT A PILOT STILL NEEDS', 'st-m st-dim');
      ['REAL PHOTOS, FROM REAL HOUSES', 'AN EXPERT TO CONFIRM 2 THRESHOLDS', 'THE EXPORT WRITTEN BACK TO THE CRM'].forEach(function (s, i) {
        var g = k.g(nx);
        k.text(g, 24, 484 + i * 17, '→', 'st-m st-acc-t');
        k.text(g, 40, 484 + i * 17, s, 'st-m st-w');
        k.inn(g, at(104.8 + i * 0.6), { x: -6, dur: 0.4 });
      });
      k.out(nx, at(107.6), { y: 6, dur: 0.3 });

      /* ---------- 108: my part ---------- */
      kicker(108, '11', 'My part', 115.6);
      head(108.15, ['Solo build,', '*end to end.*'], 111.6);
      sub(108.5, 'App, pipeline, evaluation and deployment.', 111.6);
      var mp = k.scene(at(108.4), at(112));
      row(mp, 484, 'LIVE ON').textContent = 'GOOGLE CLOUD RUN';
      row(mp, 501, 'CODE').textContent = 'OPEN SOURCE, MIT';
      row(mp, 518, 'SECURITY SCAN, OPEN ISSUES', 'st-acc-t').textContent = '0';
      k.inn(mp, at(108.6), { y: 6, dur: 0.5 }); k.out(mp, at(111.6), { y: 6, dur: 0.3 });
      head(112, ['Every limit,', '*written down.*'], 115.6);
      sub(112.4, 'What the numbers do not prove, too.', 115.6);

      /* ---------- 116: the end ---------- */
      kicker(117.6, 'CASE 08', 'Big Berlin Hack · 2026', 123.6);
      if (!gl) big(117.8, ['SITE VISIT', 'COPILOT'], 123.6, 180, 244);
      k.flash(at(120), 0.9);
      var hm = head(120.2, ['Checklist filled.', '*Before you leave.*'], 123.5, { cls: 'st-h2 st-h2-l', x: 180, y: 368, lh: 30, anchor: 'middle' });
      k.shine(hm.items[1], at(121.2), 1);
      head(121, ['Double-tap to like · Swipe up for the next project'], 123.5, { cls: 'st-s', x: 180, y: 428, lh: 16, anchor: 'middle' });
    }
  });
})();
