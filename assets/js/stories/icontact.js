/* The Icontact explainer (see story.js). 124 beats, 74.4 seconds, on the score from 4.8 s: why it
   was built and the problem over its quiet build, the drop on "So I built Icontact" (19.2 s in
   the score), and the cuts after it on its bars (a bar every 4 beats from the drop, the big hits
   every 8).

     0  cover          the particles spell the name
     8  why            to learn Rust and real-time AI; the problem picked for it: on a call you
                       look at a face in the middle of the screen, and the camera is above it
    24  the idea       on the drop: the eyes turn to the camera; only the eyes are changed
    32  every frame    478 points on the face; where the eyes look; a small model moves the
                       pixels of each eye; the eye stays your own
    48  the hard part  knowing when to stop: a glance away and a blink are left alone; six checks
    56  the data       no eye pictures that may be shipped, so they were rendered, and a model
                       was trained on them
    68  real time      8.1 ms a frame; too slow, and it does less
    76  private        0 bytes leave the machine
    80  the stack      every tool, as chips
    84  how it works   the particles draw the pipeline, and one picture runs through it
   100  where it is    macOS and Windows 11; only Berkay has run it, and his friends like it
   108  what it taught Rust, and fitting AI into a frame; nothing is planned next
   116  end            back to the name

   Why it was built, who has used it and what is next are Berkay's own answers. Every number is
   Icontact's own, from its repositories: the tracker's 478 points, the patch of 96 x 64, the gate's
   limits and its 150 ms fade, the 28 ms limit and the ladder are in the app's code; its 123 tests
   and 10,600 lines of Rust are counted from it; the 8 public sets of eye pictures checked, the
   18,006 rendered scenes (3,006 and 15,000), the 40 rooms, the 60,000 training steps and the
   629,811 weights are from the training records (15 and 16 November 2026); 8.1 ms a frame is the
   app's own measurement of 15 November 2026 (Apple M5 Pro, one thread, 1280 x 720), taken with the
   eye model before the one it ships: that one cost 3.3 ms for both eyes, and the one it ships was
   measured at 1.1 ms on the same machine a day later. The whole frame was not measured again, so
   8.1 stays the number, with both models' times beside it. The gaze of 10 degrees is an example. */
(function () {
  'use strict';
  var Story = window.Story;
  if (!Story) return;

  // the pipeline, as particles: [x, y, kind, step, name]; kinds 0 card, 1 orb, 2 hexagon,
  // 3 database, 4 person, 5 chart. Steps light up in order (the run's steps).
  var ARCH = {
    seed: 820, sy: 1, gh: 1.1, box: [0.66, 0.74],
    nodes: [
      [0, 0.62, 0, 1, 'Camera'], [0, 0.34, 1, 2, 'Face tracker'],
      [-0.36, 0.1, 2, 3, 'Gaze + gate'], [0.36, 0.02, 1, 4, 'Eye model'],
      [0, -0.22, 2, 5, 'Composite'],
      [-0.36, -0.52, 5, 6, 'Virtual camera'], [0.36, -0.52, 4, 7, 'Meeting app']
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]],
    bend: [0, 0.14, 0, 0.14, -0.14, 0]
  };
  function num(lines, seed) {
    return function (N, Shapes, FONT) { return Shapes.text(N, lines, FONT, seed, { px: 220, edge: 0.32, stretch: 'expanded' }); };
  }
  function int(v) { return Math.round(v).toLocaleString('en-US'); }
  function lin(x) { return x; }
  // where the eyes really look while you look at your screen (right, up), and when they glance away
  var DOWN = [0.04, -0.85], AWAY = [1.0, -0.15];
  // the two eyes, and the camera's close look at the left one (in the frame)
  var EYES = [160, 318, 128, 78], LX = 104, LY = 318, LZ = 0.6;

  Story.define('icontact', {
    word: ['ICONTACT'],
    music: 4.8,
    shapes: {
      word: { reg: [180, 262, 152, 70] },
      call: { gen: function (N, S) { return S.icCall(N); }, fx: 78, reg: [164, 334, 130, 100], sway: 0.03 },
      eyes: { gen: function (N, S) { return S.icEyes(N); }, fx: 80, reg: EYES, sway: 0.02 },
      face: { gen: function (N, S) { return S.icFace(N); }, fx: 79, reg: [164, 322, 100, 124], sway: 0.05 },
      wall: { gen: function (N, S) { return S.icWall(N); }, fx: 81, reg: [162, 326, 128, 124], sway: 0.015 },
      n81: { gen: num(['8.1'], 821), fx: 1, reg: [168, 252, 124, 70] },
      n0: { gen: num(['0'], 822), fx: 1, reg: [170, 252, 124, 74] },
      arch: { gen: function (N, S) { return S.pipe(N, ARCH); }, fx: 15, reg: [172, 330, 132, 176], box: ARCH.box, sway: 0.012, gain: 1.3 }
    },

    // the particles' film and the sounds, in beats
    plan: function (k) {
      k.seg(0, 3, 'scatter', 'word', 1);
      k.ev(0, 'whoosh', 0.5); k.ev(3, 'impact', 0.45, true); k.ev(7.3, 'whoosh', 0.4);
      // why, and the problem: the call; your eyes on their face; the camera up there
      k.seg(8, 2.5, 'word', 'call', 0); k.ev(8, 'impact', 0.5, true);
      k.ev(12, 'whoosh', 0.35); k.ev(12.6, 'tick', 0.4, false, 1.3);
      k.ev(16, 'whoosh', 0.45);
      for (var i = 0; i < 5; i++) k.ev(16.5 + i * 0.4, 'tick', 0.2, false, 0.9 + i * 0.1);
      // so to them, you look away
      k.seg(20, 1.5, 'call', 'eyes', 1);
      [20, 21, 22, 23].forEach(function (b, j) { k.ev(b, 'impact', 0.45 + j * 0.08, true); });
      k.ev(21.25, 'riser', 0.75);
      // the drop: the eyes turn to the camera
      k.ev(24, 'impact', 1, true);
      [25.2, 25.5, 25.8, 26.1].forEach(function (b) { k.ev(b, 'tick', 0.26, false, 1.5); });
      // only the eyes
      k.seg(28, 2, 'eyes', 'face', 1); k.ev(27.6, 'whoosh', 0.45); k.ev(28, 'impact', 0.5, true);
      k.ev(29.6, 'tick', 0.4, false, 1.4);
      // every frame: the points; the gaze; the model; your own eye
      k.ev(32, 'impact', 0.7, true);
      for (var s = 0; s < 8; s++) k.ev(32.6 + s * 0.32, 'tick', 0.16, false, 1.1 + s * 0.08);
      k.seg(36, 2, 'face', 'eyes', 2); k.ev(35.6, 'whoosh', 0.45); k.ev(36, 'impact', 0.5, true);
      k.ev(40, 'impact', 0.6, true); k.ev(40.4, 'tick', 0.36, false, 1.2); k.ev(41.3, 'tick', 0.36, false, 1.4); k.ev(42, 'whoosh', 0.3);
      k.ev(44, 'impact', 0.5, true);
      [44.8, 45.6, 46.4].forEach(function (b) { k.ev(b, 'tick', 0.34, false, 1.3); });
      // the hard part: a glance away, a blink
      k.ev(47.6, 'whoosh', 0.4); k.ev(48, 'impact', 0.8, true);
      k.ev(49.1, 'whoosh', 0.3); k.ev(49.4, 'tick', 0.4, false, 0.7); k.ev(51.4, 'tick', 0.4, false, 0.7);
      k.ev(52, 'impact', 0.5, true);
      for (var c = 0; c < 6; c++) k.ev(52.7 + c * 0.35, 'tick', 0.26, false, 1.2 + c * 0.06);
      // the data: none to ship (the eyes go); rendered; trained
      k.seg(56, 1.6, 'eyes', 'scatter', 4); k.ev(55.6, 'whoosh', 0.5); k.ev(56, 'impact', 0.85, true);
      k.seg(60, 2, 'scatter', 'wall', 1); k.ev(59.6, 'whoosh', 0.4); k.ev(60, 'impact', 0.7, true);
      for (var w = 0; w < 9; w++) k.ev(60.4 + w * 0.26, 'tick', 0.16, false, 1.2 + (w % 3) * 0.15);
      k.ev(64, 'impact', 0.55, true); k.ev(64.8, 'riser', 0.4); k.ev(66.2, 'impact', 0.6, true);
      // real time: the number; then the ladder
      k.seg(68, 1.4, 'wall', 'n81', 1); k.ev(67.5, 'whoosh', 0.4); k.ev(68, 'impact', 0.85, true);
      k.seg(72, 1.6, 'n81', 'eyes', 2); k.ev(71.5, 'whoosh', 0.35); k.ev(72, 'impact', 0.5, true);
      [73, 73.8, 74.6].forEach(function (b) { k.ev(b, 'tick', 0.32, false, 0.9); });
      // private
      k.seg(76, 1.4, 'eyes', 'n0', 1); k.ev(75.5, 'whoosh', 0.35); k.ev(76, 'impact', 0.7, true);
      // the stack
      k.seg(80, 1.6, 'n0', 'scatter', 1); k.ev(79.5, 'whoosh', 0.5); k.ev(80, 'impact', 0.5, true);
      [80.6, 81.2, 81.8, 82.4].forEach(function (b) { k.ev(b, 'tick', 0.3, false, 1.6); });
      // how it works: the pipeline, and one picture through it
      k.seg(83.5, 2.5, 'scatter', 'arch', 2); k.ev(83.4, 'whoosh', 0.6); k.ev(84, 'impact', 0.85, true);
      [86, 88, 90, 92, 94, 96, 98].forEach(function (b) { k.ev(b, 'tick', 0.5, false, 1.1); k.ev(b - 0.2, 'whoosh', 0.18); });
      // where it is
      k.seg(100, 2, 'arch', 'call', 1); k.ev(99.6, 'whoosh', 0.5); k.ev(100, 'impact', 0.7, true);
      [100.9, 101.5, 102.1].forEach(function (b, j) { k.ev(b, 'tick', 0.36, false, 1.1 + j * 0.12); });
      k.ev(104, 'impact', 0.55, true);
      // what it taught me: the eyes again, looking at you
      k.seg(108, 2, 'call', 'eyes', 1); k.ev(107.6, 'whoosh', 0.5); k.ev(108, 'impact', 0.7, true);
      k.ev(112, 'impact', 0.5, true); k.ev(112.3, 'riser', 0.45);
      // and back to the name
      k.seg(116, 3, 'eyes', 'word', 1); k.ev(116, 'whoosh', 0.55); k.ev(117.25, 'riser', 0.6); k.ev(120, 'impact', 1, true);
      return 124;
    },

    // the particles' values at time t
    fx: function (t, o, h) {
      var B = h.B, b = t / B, keys = h.keys, u = o.u;
      // (each picture reads uStory its own way, so the values change over from one picture's to the
      // next one's half-way through the flight between them)
      if (b < 20.75) {
        // the call: your eyes on their face; the gap up to the camera; nobody gets eye contact
        u[1] = keys([[12.3 * B, 0], [13.1 * B, 1]], t); u[2] = keys([[16.3 * B, 0], [18.3 * B, 1]], t, lin);
        u[0] = keys([[18.6 * B, 0], [19.6 * B, 1]], t);
      } else if (b < 29) {
        // the eyes, looking down at the screen; on the drop Icontact turns them to the camera
        u[0] = DOWN[0]; u[1] = DOWN[1]; u[2] = keys([[24 * B, 0], [24.7 * B, 1]], t); u[3] = 1;
      } else if (b < 37) {
        // the face: only its eyes are changed; then, from the start, its points are found; the head turns a little
        // (the eyes, on their way out and back in, read these as looking straight ahead)
        u[0] = keys([[34.5 * B, 0], [35.2 * B, 0.34], [35.9 * B, 0]], t);
        u[1] = b < 32 ? keys([[31.7 * B, 0], [32.1 * B, 1]], t, lin) : keys([[32.5 * B, 1], [34.6 * B, 0]], t, lin);
        u[2] = keys([[29.3 * B, 0], [30.1 * B, 1], [31.7 * B, 1], [32.1 * B, 0]], t); u[3] = 1;
      } else if (b < 58) {
        // the eyes: they drop to the screen, and are read; turned by the model; then a glance away and a blink,
        // both left alone
        var away = keys([[49 * B, 0], [49.5 * B, 1], [50.4 * B, 1], [50.9 * B, 0]], t), dn = keys([[37 * B, 0], [37.7 * B, 1]], t);
        u[0] = h.lerp(DOWN[0], AWAY[0], away) * dn; u[1] = h.lerp(DOWN[1], AWAY[1], away) * dn;
        u[2] = b < 48 ? keys([[42 * B, 0], [43.4 * B, 1]], t)
          : keys([[49.05 * B, 1], [49.4 * B, 0], [50.6 * B, 0], [51 * B, 1], [51.25 * B, 1], [51.45 * B, 0], [51.8 * B, 0], [52.1 * B, 1]], t, lin);
        u[3] = keys([[51.3 * B, 1], [51.5 * B, 0], [51.7 * B, 0], [51.95 * B, 1]], t);
        o.pipe = keys([[40.2 * B, 0], [40.9 * B, 1], [41.3 * B, 1], [42 * B, 2], [45.2 * B, 2], [45.9 * B, 3], [47.2 * B, 3], [47.8 * B, 4]], t);
      } else if (b < 70) {
        // the rendered eyes come in, each looking one of eight ways; then the model turns them all
        u[0] = keys([[60.2 * B, 0], [62.6 * B, 35]], t, lin); u[1] = (b - 56) * 0.55; u[2] = keys([[65.2 * B, 0], [66.4 * B, 1]], t);
      } else if (b < 84) {
        // the eyes, turned, steady
        u[0] = DOWN[0]; u[1] = DOWN[1]; u[2] = 1; u[3] = 1;
      } else if (b >= 108) {
        // the eyes again, looking at you (as the call leaves, it reads these as nothing marked); a blink
        u[2] = keys([[110 * B, 0], [111 * B, 1]], t);
        u[3] = keys([[113.3 * B, 1], [113.5 * B, 0], [113.65 * B, 0], [113.9 * B, 1]], t);
      }
      // (the call again, 100 to 108: as it was at first, with nothing marked)
      // colour: the strain turns it amber, then red, until the drop
      var m = b < 24 ? keys([[18.8 * B, 0], [20.4 * B, 0.5], [23 * B, 1]], t) : 0;
      if (m > 0) {
        var AMB = [1, 0.37, 0.02], RED = [1, 0.02, 0.045], RED2 = [1, 0.15, 0.04];
        if (m < 0.5) { o.c1 = h.mixc(h.c1, AMB, m * 2); o.c2 = h.mixc(h.c2, AMB, m * 2); }
        else { o.c1 = h.mixc(AMB, RED, (m - 0.5) * 2); o.c2 = h.mixc(AMB, RED2, (m - 0.5) * 2); }
      }
      // the strain: turbulence and colour fringes on every hit; darkness just before the drop
      var ab = 0;
      [20, 21, 22, 23].forEach(function (x) { var a = t - x * B; if (a >= 0) ab = Math.max(ab, Math.exp(-a * 5)); });
      if (b >= 20 && b < 24) { o.chaos = 0.06 + ab * 0.4; o.aberr = ab * 0.012; }
      o.bright = keys([[23.1 * B, 1], [23.75 * B, 0.2], [24 * B, 1.35], [25.5 * B, 1]], t);
      [24, 60, 84, 120].forEach(function (x) { var a = t - x * B; if (a >= 0 && a < 3) o.streak = Math.max(o.streak, 1.4 * Math.exp(-a * 1.8)); });
      // the pipeline lights up one step at a time as one picture goes through it
      if (b >= 84 && b < 108) {
        var pv = 0;
        [86, 88, 90, 92, 94, 96, 98].forEach(function (x, i) { if (b >= x) pv = i + h.inOut((t - x * B) / 0.55); });
        o.pipe = pv;
      }
      // the camera
      var cam = [180, 320, 1, 0];
      if (b < 8) cam[2] = keys([[0, 1], [8 * B, 0.92]], t, h.smooth);
      else if (b < 20) cam[2] = keys([[8 * B, 1.1], [16 * B, 1], [20 * B, 0.94]], t, h.smooth);
      else if (b < 24) cam[2] = keys([[20 * B, 1.04], [23.4 * B, 0.9]], t, h.smooth);
      else if (b < 28) cam[2] = keys([[24 * B, 1.14], [28 * B, 0.98]], t, h.smooth);
      else if (b < 36) { var fb = b < 32 ? 28 : 32; cam[2] = keys([[fb * B, 1.08], [(fb + 4) * B, 0.96]], t, h.smooth); }
      else if (b < 48) {
        // (to the left eye for the model's work, and back out)
        var zi = keys([[39.6 * B, 0], [40.8 * B, 1], [47 * B, 1], [48 * B, 0]], t);
        cam[0] = h.lerp(180, LX, zi); cam[1] = h.lerp(320, LY, zi);
        cam[2] = h.lerp(keys([[36 * B, 1.08], [40 * B, 0.98]], t, h.smooth), LZ, zi); cam[3] = Math.sin(t * 0.4) * 0.04 * zi;
      }
      else if (b < 56) { var gb = b < 52 ? 48 : 52; cam[2] = keys([[gb * B, 1.06], [(gb + 4) * B, 0.97]], t, h.smooth); }
      else if (b < 60) cam[2] = keys([[56 * B, 1.04], [60 * B, 0.96]], t, h.smooth);
      else if (b < 68) cam[2] = keys([[60 * B, 1.08], [64 * B, 1], [68 * B, 0.95]], t, h.smooth);
      else if (b < 80) { var nb = 68 + Math.floor((b - 68) / 4) * 4; cam[2] = keys([[nb * B, 1.08], [(nb + 4) * B, 0.98]], t, h.smooth); }
      else if (b < 86) cam[2] = b < 84 ? 1 : keys([[84 * B, 1.06], [86 * B, 1]], t, h.smooth);
      else if (b < 100) {
        // on each part as the picture reaches it (each move takes 0.7 s from its step), and back out
        // to the whole pipeline at the end
        var P = [[86, 172, 216, 0.66], [88, 172, 272, 0.66], [90, 122, 320, 0.68], [92, 222, 336, 0.68], [94, 172, 384, 0.66], [96, 122, 444, 0.66], [98, 222, 444, 0.66]];
        var K0 = [], K1 = [], K2 = [];
        P.forEach(function (q) { K0.push([q[0] * B, q[1]]); K1.push([q[0] * B, q[2]]); K2.push([q[0] * B, q[3]]); });
        var shift = function (K) { var out = []; K.forEach(function (p2, i) { if (i) out.push([p2[0], K[i - 1][1]]); out.push([p2[0] + 0.7, p2[1]]); }); return out; };
        cam[0] = keys(shift(K0), t); cam[1] = keys(shift(K1), t); cam[2] = keys(shift(K2), t);
        var back = h.clamp((t - 99.2 * B) / (0.8 * B), 0, 1);
        if (back > 0) { cam[0] = h.lerp(cam[0], 180, back); cam[1] = h.lerp(cam[1], 320, back); cam[2] = h.lerp(cam[2], 1, back); }
        cam[3] = Math.sin(t * 0.4) * 0.1 * (1 - back);
        o.blur = 0.006 * (1 - back) + 0.002 * back;
      }
      else if (b < 108) cam[2] = keys([[100 * B, 1.06], [108 * B, 0.94]], t, h.smooth);
      else if (b < 116) cam[2] = keys([[108 * B, 1.12], [116 * B, 0.94]], t, h.smooth);
      else cam[2] = keys([[118 * B, 1.02], [124 * B, 0.94]], t, h.smooth);
      o.cam = cam;
      // the headline's band, kept clear of particles while the camera is close
      var ck = 0;
      if (b >= 40 && b < 48) ck = h.clamp((b - 40.4) / 0.8, 0, 1) * h.clamp((47.6 - b) / 0.6, 0, 1);
      else if (b >= 86 && b < 99.4) ck = h.clamp((b - 86) / 0.6, 0, 1) * h.clamp((99.4 - b) / 0.6, 0, 1);
      if (ck > 0) o.clear = b < 80 ? [180, 121.6, 192, 51.2, ck] : [180, 40, 192, 133, ck * 1.12];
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
      // a label on a pinned point: a name, and under it a smaller line; shown from b to outB
      function tag(kind, x, y, dx, dy, name, sub, b, outB, o) {
        o = o || {};
        var g = k.g(root), gi = k.g(g), anc = o.anchor || 'start';
        k.text(gi, 0, 0, name, o.cls || 'st-lab', { 'text-anchor': anc });
        if (sub) k.text(gi, 0, 12, sub, 'st-m st-tiny ' + (o.subcls || 'st-dim'), { 'text-anchor': anc });
        pin(g, kind, x, y, dx, dy, at(b) - 0.2, at(outB) + 0.6);
        k.tl.set(g, { opacity: 0 }, 0); k.tl.set(g, { opacity: 1 }, at(b));
        k.tl.set(gi, { opacity: 0 }, 0); k.inn(gi, at(b), { x: anc === 'end' ? 6 : -6, dur: 0.5 }); k.out(g, at(outB), { dur: 0.35 });
        return g;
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
      function iconLine(parent, y, icon, text, cls, icls, x) {
        var g = k.g(parent);
        k.icon(g, icon, x || 24, y - 10, 13, { class: 'st-ico ' + (icls || 'st-ico-acc') });
        k.text(g, (x || 24) + 20, y, text, 'st-m ' + (cls || 'st-w'));
        return g;
      }
      // HUD lines that come in one after another: [icon, text, when, its class, the icon's class]
      function lines(parent, y0, dy, list) {
        return list.map(function (q, i) {
          var g = iconLine(parent, y0 + i * dy, q[0], q[1], q[3], q[4]);
          k.tl.set(g, { opacity: 0 }, 0); k.inn(g, at(q[2]), { x: -6, dur: 0.4 });
          return g;
        });
      }

      /* ---------- 0: the cover ---------- */
      kicker(0.3, 'CASE 09', 'Open source · 2026', 7.4);
      if (!gl) head(0.4, ['ICONTACT'], 7.4, { cls: 'st-name', x: 180, y: 268, lh: 54, anchor: 'middle' });
      var cs = head(3.2, ['Eye contact for video calls.', '*Built to learn Rust.*'], 7.3, { cls: 'st-sub', x: 180, y: 372, lh: 24, anchor: 'middle' });
      k.shine(cs.items[1], at(4.4), 1.1);

      /* ---------- 8: why, and the problem ---------- */
      kicker(8, '01', 'Why', 23.5);
      head(8, ['I wanted to learn', '*Rust.*'], 11.6);
      head(8.3, ['And how to run AI in real time.'], 11.6, { cls: 'st-s', y: 186, lh: 16 });
      var why = k.scene(at(8.6), at(12));
      k.text(why, 24, 466, 'SO I PICKED A PROBLEM WITH A DEADLINE', 'st-m st-dim');
      row(why, 488, 'A NEW CAMERA PICTURE EVERY').textContent = '33 MS';
      row(why, 506, 'TO DO IT ALL ON').textContent = 'THE PROCESSOR';
      k.inn(why, at(9), { y: 6, dur: 0.5 });
      k.out(why, at(11.6), { y: 6, dur: 0.3 });
      var CL = S.icCallLayout;
      head(12, ['On a call, you look', '*at their face.*'], 15.6);
      head(12.3, ['It is in the middle of your screen.'], 15.6, { cls: 'st-s', y: 186, lh: 16 });
      tag('call', CL.look[0] + 0.2, CL.look[1], 4, 3, 'YOUR EYES', 'ARE HERE', 13, 19.7);
      head(16, ['The camera is', '_up there._'], 19.6);
      head(16.3, ['So your eyes never meet it.'], 19.6, { cls: 'st-s', y: 186, lh: 16 });
      tag('call', CL.cam[0] + 0.08, CL.cam[1], 4, 3, 'THE CAMERA', null, 16.5, 19.7, { cls: 'st-lab st-hot-s' });
      var gap = k.scene(at(16.4), at(20));
      k.text(gap, 24, 484, 'THE GAP BETWEEN THE TWO', 'st-m st-dim');
      row(gap, 506, 'WHAT ICONTACT CLOSES', 'st-w').textContent = '5° TO 15°';
      k.inn(gap, at(17.4), { y: 6, dur: 0.5 });
      k.out(gap, at(19.6), { y: 6, dur: 0.3 });
      var nb = head(20, ['So to them,', '_you look away._'], 23.4);
      k.glitch(nb.items[1], shakeAt, 0.45);
      k.glitch(nb.items[0], [at(20), at(22)], 0.3);
      head(20.4, ['On every call. All day.'], 23.4, { cls: 'st-s', y: 186, lh: 16 });

      /* ---------- 24: the idea ---------- */
      k.flash(at(24), 1);
      kicker(24, '02', 'The idea', 31.6);
      var sb = head(24.15, ['So I built', '*Icontact.*'], 27.6, { cls: 'st-h st-xl', y: 126, lh: 42 });
      k.shine(sb.items[1], at(25), 1);
      head(25, ['It turns your eyes back to the camera, live.'], 27.5, { cls: 'st-s', y: 196, lh: 16 });
      var pil = k.scene(at(24.6), at(27.9)), px = 24, py = 478;
      [['Open source', c2], ['Written in Rust', '#fb923c'], ['No graphics card', c1], ['Nothing leaves', '#34d399']].forEach(function (q, i) {
        var ch = k.chip(pil, 0, 0, q[0], { dot: q[1] });
        if (px + ch.w > 288) { px = 24; py += 30; }
        ch.g.setAttribute('transform', 'translate(' + px + ' ' + py + ')');
        k.pop(ch.g, at(25.2) + i * 0.3 * B, (px + ch.w / 2) + ' ' + py);
        px += ch.w + 8;
      });
      k.out(pil, at(27.6), { y: 6, dur: 0.3 });
      head(28, ['*Only the eyes*', 'are changed.'], 31.6);
      head(28.3, ['The rest of the picture passes through as it came.'], 31.6, { cls: 'st-s', y: 186, lh: 16 });
      var only = k.scene(at(28.4), at(32));
      k.text(only, 24, 466, 'IN EVERY PICTURE', 'st-m st-dim');
      row(only, 488, 'THE TWO EYES', 'st-acc-t').textContent = 'TURNED';
      row(only, 506, 'EVERYTHING ELSE').textContent = 'UNTOUCHED';
      k.inn(only, at(29.4), { y: 6, dur: 0.5 });
      k.out(only, at(31.6), { y: 6, dur: 0.3 });

      /* ---------- 32: every frame ---------- */
      kicker(32, '03', 'Every frame', 47.6);
      head(32.1, ['First, *478 points*', 'on your face.'], 35.6);
      head(32.4, ['Found again in every picture, 30 times a second.'], 35.6, { cls: 'st-s', y: 186, lh: 16 });
      var trk = k.scene(at(32.4), at(36));
      k.text(trk, 24, 466, 'THE FACE TRACKER', 'st-m st-dim');
      var pf = row(trk, 488, 'POINTS FOUND', 'st-acc-t');
      k.each(function (t) {
        if (t < at(32) || t > at(36)) return;
        var s = int(478 * k.clamp((t - at(32.5)) / (at(34.6) - at(32.5)), 0, 1));
        if (pf.textContent !== s) pf.textContent = s;
      });
      row(trk, 506, 'AND WITH THEM').textContent = 'HEAD ANGLE · EYES OPEN';
      row(trk, 524, 'THE MODELS').textContent = 'GOOGLE MEDIAPIPE';
      k.inn(trk, at(32.6), { y: 6, dur: 0.5 });
      k.out(trk, at(35.6), { y: 6, dur: 0.3 });
      head(36, ['Then,', '*where you look.*'], 39.6);
      head(36.3, ['Read from where each iris sits between the lids.'], 39.6, { cls: 'st-s', y: 186, lh: 16 });
      var gz = k.scene(at(36.6), at(40));
      k.text(gz, 24, 466, 'THE GAZE, IN THIS EXAMPLE', 'st-m st-dim');
      row(gz, 488, 'THE EYES LOOK', 'st-hot').textContent = '10° BELOW THE CAMERA';
      row(gz, 506, 'THE TURN NEEDED', 'st-acc-t').textContent = '10° UP';
      k.inn(gz, at(37.6), { y: 6, dur: 0.5 });
      k.out(gz, at(39.6), { y: 6, dur: 0.3 });
      head(40, ['A small model', '*moves the pixels.*'], 43.6);
      head(40.3, ['One eye at a time, as a patch of 96 × 64.'], 43.6, { cls: 'st-s', y: 186, lh: 16 });
      var EL = S.icEyesLayout;
      tag('eyes', -EL.ex - EL.bw, EL.bh, 2, -6, '96 × 64', null, 40.7, 47.3, { cls: 'st-m st-w' });
      tag('eyes', -EL.ex + EL.bw, -EL.bh, -2, 13, 'WHERE THE IRIS REALLY IS', null, 42, 45, { cls: 'st-m st-tiny st-hot-s', anchor: 'end' });
      var mdl = k.scene(at(40.4), at(44));
      k.text(mdl, 24, 470, 'THE EYE MODEL', 'st-m st-dim');
      lines(mdl, 492, 18, [['doc', 'IT IS GIVEN THE PATCH AND THE TURN', 40.6, 'st-w'], ['spark', 'IT SAYS WHERE EACH PIXEL COMES FROM', 41.4, 'st-w']]);
      k.out(mdl, at(43.6), { y: 6, dur: 0.3 });
      head(44, ['So the eye', '*stays your own.*'], 47.6);
      head(44.3, ['Nothing is painted in. Your own pixels move.'], 47.6, { cls: 'st-s', y: 186, lh: 16 });
      var own = k.scene(at(44.4), at(48));
      lines(own, 474, 18, [['check', 'THE LIDS MOVE WITH THE GAZE', 44.8, 'st-w'], ['check', 'THE REFLECTION KEEPS ITS SIZE', 45.6, 'st-w'], ['check', 'A TURN OF ZERO CHANGES NOTHING', 46.4, 'st-w']]);
      k.out(own, at(47.6), { y: 6, dur: 0.3 });

      /* ---------- 48: the hard part ---------- */
      kicker(48, '04', 'The hard part', 55.6);
      head(48.1, ['It has to know', '*when to stop.*'], 51.6);
      head(48.4, ['A missed correction is fine. A creepy one is not.'], 51.6, { cls: 'st-s', y: 186, lh: 16 });
      var stop = k.scene(at(48.4), at(52));
      var str = row(stop, 470, 'THE CORRECTION', 'st-acc-t');
      // (its strength, as the eyes show it: see fx)
      var SK = [[49.05, 1], [49.4, 0], [50.6, 0], [51, 1], [51.25, 1], [51.45, 0], [51.8, 0], [52.1, 1]].map(function (q) { return [at(q[0]), q[1]]; });
      k.each(function (t) {
        if (t < at(48) || t > at(52)) return;
        var v = Math.round(k.keys(SK, t, lin) * 100), s = v + '%', cls = 'st-m ' + (v > 50 ? 'st-acc-t' : 'st-hot');
        if (str.textContent !== s) str.textContent = s;
        if (str.getAttribute('class') !== cls) str.setAttribute('class', cls);
      });
      lines(stop, 494, 18, [['eye', 'A GLANCE AWAY: LEFT ALONE', 49.4, 'st-w', 'st-ico-w'], ['eye', 'A BLINK: LEFT ALONE', 51.4, 'st-w', 'st-ico-w']]);
      k.inn(stop, at(48.6), { y: 6, dur: 0.5 });
      k.out(stop, at(51.6), { y: 6, dur: 0.3 });
      head(52, ['Six checks,', '*every frame.*'], 55.6);
      head(52.3, ['It fades over 150 ms, and never snaps.'], 55.6, { cls: 'st-s', y: 186, lh: 16 });
      var six = k.scene(at(52.4), at(56));
      ['THE TURN NEEDED', 'TURNED SIDEWAYS', 'THE HEAD’S ANGLE', 'THE EYE IS OPEN', 'THE TRACKER IS SURE', 'YOUR OWN SLIDER'].forEach(function (s, i) {
        var g = iconLine(six, 474 + Math.floor(i / 2) * 18, 'check', s, 'st-w', null, i % 2 ? 160 : 24);
        k.tl.set(g, { opacity: 0 }, 0); k.inn(g, at(52.7 + i * 0.35), { x: -6, dur: 0.4 });
      });
      k.out(six, at(55.6), { y: 6, dur: 0.3 });

      /* ---------- 56: the data ---------- */
      k.flash(at(56), 0.85);
      kicker(56, '05', 'The data', 67.6);
      head(56.1, ['No eye pictures', '_I could ship._'], 59.6);
      head(56.4, ['Every public set of real eyes I checked is research-only.'], 59.6, { cls: 'st-s', y: 186, lh: 16 });
      var none = k.scene(at(56.4), at(60));
      row(none, 484, 'PUBLIC SETS CHECKED').textContent = '8';
      row(none, 502, 'FREE TO SHIP', 'st-hot').textContent = '0';
      k.inn(none, at(56.8), { y: 6, dur: 0.5 });
      k.out(none, at(59.6), { y: 6, dur: 0.3 });
      head(60.1, ['So I rendered', '*my own.*'], 63.6);
      head(60.4, ['Random people, in photographed rooms, some in glasses.'], 63.6, { cls: 'st-s', y: 186, lh: 16 });
      var ren = k.scene(at(60.4), at(64));
      var rs = row(ren, 484, 'RENDERED SCENES', 'st-acc-t'); k.count(rs, at(60.5), 1.6, 0, 18006, function (v) { return int(v); });
      row(ren, 502, 'GAZES FOR EVERY EYE').textContent = '8';
      row(ren, 520, 'ROOMS THAT LIGHT THEM').textContent = '40';
      k.inn(ren, at(60.5), { y: 6, dur: 0.5 });
      k.out(ren, at(63.6), { y: 6, dur: 0.3 });
      head(64.1, ['I trained a model', '*to turn them.*'], 67.6);
      head(64.4, ['It sees one picture and an angle, and must draw the other.'], 67.6, { cls: 'st-s', y: 186, lh: 16 });
      var trn = k.scene(at(64.4), at(68));
      var ts = row(trn, 484, 'TRAINING STEPS'); k.count(ts, at(64.5), 1.4, 0, 60000, function (v) { return int(v); });
      row(trn, 502, 'WEIGHTS').textContent = '629,811';
      row(trn, 520, 'THE WHOLE MODEL', 'st-acc-t').textContent = '2.5 MB';
      k.inn(trn, at(64.5), { y: 6, dur: 0.5 });
      k.out(trn, at(67.6), { y: 6, dur: 0.3 });

      /* ---------- 68: real time ---------- */
      kicker(68, '06', 'Real time', 75.6);
      function result(b, big, label, sub) {
        var g = k.scene(at(b), at(b + 4) - 0.03);
        if (!gl) { var n = k.text(g, 180, 280, big, 'st-num', { 'text-anchor': 'middle' }); k.pop(n, at(b), '180 250', { from: 1.4, ease: 'expo.out' }); }
        head(b + 0.25, [].concat(label), b + 3.55, { parent: g, cls: 'st-h2', y: 362, lh: 25 });
        if (sub) head(b + 0.5, [sub], b + 3.6, { parent: g, cls: 'st-s', y: 384, lh: 16 });
        return g;
      }
      var r1 = result(68, '8.1', 'milliseconds a frame', 'The whole pipeline, on one CPU thread.');
      row(r1, 426, 'FINDING THE FACE').textContent = '4.1 MS';
      row(r1, 443, 'THE EYE MODEL, BOTH EYES').textContent = '3.3 MS';
      row(r1, 460, 'THE MODEL IT SHIPS NOW').textContent = '1.1 MS';
      row(r1, 477, 'THE HARD LIMIT', 'st-acc-t').textContent = '28 MS';
      k.text(r1, 24, 497, 'MEASURED ON AN APPLE M5 PRO, AT 1280 × 720', 'st-m st-dim st-tiny');
      head(72, ['Too slow? It', '*does less.*'], 75.6);
      head(72.3, ['It never switches the correction off and on: that flickers.'], 75.6, { cls: 'st-s', y: 186, lh: 16 });
      var lad = k.scene(at(72.4), at(76));
      k.text(lad, 24, 452, 'ONE STEP DOWN AT A TIME', 'st-m st-dim');
      var rungs = ['EVERYTHING, EVERY FRAME', 'FACE POINTS EVERY 2ND FRAME', 'EYE MODEL EVERY 2ND FRAME', '15 PICTURES A SECOND'].map(function (s, i) {
        k.text(lad, 24, 472 + i * 16, String(i + 1), 'st-m st-dim');
        return k.text(lad, 42, 472 + i * 16, s, 'st-m st-dim');
      });
      k.each(function (t) {
        if (t < at(72) || t > at(76)) return;
        var cur = t < at(73) ? 0 : t < at(73.8) ? 1 : t < at(74.6) ? 2 : 3;
        rungs.forEach(function (tx, i) { var c = 'st-m ' + (i === cur ? 'st-acc-t' : i < cur ? 'st-dim' : 'st-w'); if (tx.getAttribute('class') !== c) tx.setAttribute('class', c); });
      });
      k.inn(lad, at(72.5), { y: 6, dur: 0.5 });
      k.out(lad, at(75.6), { y: 6, dur: 0.3 });

      /* ---------- 76: private ---------- */
      kicker(76, '07', 'Private', 79.6);
      var r2 = result(76, '0', 'bytes leave your machine', 'The app has no networking code at all.');
      row(r2, 430, 'TELEMETRY').textContent = 'NONE';
      row(r2, 448, 'UPDATE CHECKS').textContent = 'NONE';
      row(r2, 466, 'ACCOUNT', 'st-acc-t').textContent = 'NONE';

      /* ---------- 80: the stack ---------- */
      kicker(80, '08', 'The stack', 83.8);
      head(80, ['Built with'], 83.4);
      var stk = k.scene(at(80), at(84.2)), tools = ['Rust', 'ONNX Runtime', 'MediaPipe', 'egui', 'nokhwa', 'CoreMediaIO', 'Media Foundation', 'PyTorch', 'Blender', 'GitHub Actions'];
      var dotc = ['#fb923c', '#94a3b8', '#34d399', '#38bdf8', '#a78bfa', '#94a3b8', '#38bdf8', '#f43f5e', '#fb923c', '#a78bfa'];
      var sx = 24, sy = 176;
      tools.forEach(function (name, j) {
        var c = k.chip(stk, 0, 0, name, { dot: dotc[j] }), maxX = sy > 300 ? 288 : 336;
        if (sx + c.w > maxX) { sx = 24; sy += 36; }
        c.g.setAttribute('transform', 'translate(' + sx + ' ' + sy + ')');
        var ox = sx + c.w / 2;
        sx += c.w + 8;
        k.tl.fromTo(c.g, { opacity: 0, scale: k.reduce ? 1 : 1.9, svgOrigin: ox + ' ' + sy }, { opacity: 1, scale: 1, svgOrigin: ox + ' ' + sy, duration: 0.7, ease: 'expo.out' }, at(80.4) + j * 0.1);
        k.tl.to(c.g, { opacity: 0, scale: k.reduce ? 1 : 0.6, svgOrigin: ox + ' ' + sy, duration: 0.4, ease: 'power2.in' }, at(83.3) + j * 0.02);
      });
      head(81.5, ['All three models are built into the app,', 'so it is one file.'], 83.4, { cls: 'st-s', y: sy + 40, lh: 16, stagger: 0.06 });

      /* ---------- 84: how it works, one picture through it ---------- */
      kicker(84, '09', 'How it works', 99.6);
      head(84, ['Follow one frame.'], 85.8, { cls: 'st-h st-h-m', y: 122, lh: 30 });
      // [node, name, what, where the label goes (l left, b below, r below and right-aligned, a above and
      // right-aligned), when it lights]
      var NODE = [
        [ARCH.nodes[0], 'Camera', 'your webcam', 'l', 86], [ARCH.nodes[1], 'Face tracker', '478 points', 'l', 88],
        [ARCH.nodes[2], 'Gaze + gate', 'how far · how strongly', 'b', 90], [ARCH.nodes[3], 'Eye model', '629,811 weights', 'a', 92],
        [ARCH.nodes[4], 'Composite', 'two patches back', 'l', 94], [ARCH.nodes[5], 'Virtual camera', 'shared memory', 'b', 96],
        [ARCH.nodes[6], 'Meeting app', 'Teams', 'r', 98]
      ];
      var arc = k.scene(at(84), at(100.4));
      NODE.forEach(function (n) {
        var g = k.g(arc), gi = k.g(g), side = n[3], anc = side === 'b' ? 'middle' : 'end';
        k.text(gi, 0, 0, n[1], 'st-lab', { 'text-anchor': anc });
        k.text(gi, 0, 13, n[2], 'st-m st-dim st-tiny', { 'text-anchor': anc });
        pin(g, 'arch', n[0][0], n[0][1], 0, 0, at(84), at(100.4));
        g.__dx = side === 'l' ? -1 : 0; g.__rx = side === 'r' || side === 'a' ? 1 : 0; g.__up = side === 'a'; g.__r = n[0][2] === 1 ? 0.15 : 0.12; g.__anc = anc;
        k.tl.set(gi, { opacity: 0 }, 0);
        k.inn(gi, at(n[4]) + 0.15, { dur: 0.6, x: side === 'l' ? 10 : 0, y: side === 'l' ? 0 : -6 });
      });
      k.each(function (t) {
        if (t < at(84) || t > at(100.4)) return;
        [].slice.call(arc.children).forEach(function (g) {
          if (g.__dx == null) return;
          var tr = g.getAttribute('transform'); if (!tr) return;
          var mm = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(tr); if (!mm) return;
          api.project('arch', 0.1, 0, pp); var unit = pp[2];
          var x = +mm[1] + g.__dx * (g.__r * unit + 16) + g.__rx * g.__r * unit, y = +mm[2] + (g.__dx ? 4 : g.__up ? -(g.__r * unit + 24) : g.__r * unit + 20);
          g.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
        });
        // (during the run, a label that leaves the picture fades out: up into the step's headline,
        // down into the caption, or off either side)
        [].slice.call(arc.children).forEach(function (g) {
          var tr = g.getAttribute('transform'), mm = tr && /translate\(([-\d.]+) ([-\d.]+)\)/.exec(tr), op = 1;
          if (t >= at(86) && mm) {
            if (!g.__w) g.__w = [].slice.call(g.querySelectorAll('text')).map(function (tx) { return tx.getComputedTextLength(); });
            var x = +mm[1], y = +mm[2], w = Math.max.apply(null, g.__w), lx = g.__anc === 'end' ? x - w : x - w / 2;
            op = k.clamp((y - 178) / 26, 0, 1) * k.clamp((500 - y - 13) / 20, 0, 1) * k.clamp((lx - 4) / 14, 0, 1) * k.clamp((296 - lx - w) / 14, 0, 1);
          }
          if (g.__op !== op) { g.style.opacity = op; g.__op = op; }
        });
      });
      var STEPS = [
        ['Camera', 'A picture arrives, 30 times a second.'], ['Face', '478 points give the head’s angle and blinks.'],
        ['Gaze', 'How far to turn the eyes, and how strongly.'], ['Model', 'For each eye, where every pixel comes from.'],
        ['Lay back', 'Two patches go back in. The rest is untouched.'], ['Camera out', 'Shared memory: the newest picture wins.'],
        ['The call', 'Teams sees one more camera to pick.']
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
      // a ring that locks on to the part the picture is in
      var NX = ARCH.nodes;
      var ring = k.g(root), rg1 = k.circle(ring, 0, 0, 20, { class: 'st-ring' }), rg2 = k.circle(ring, 0, 0, 26, { class: 'st-ring2' });
      k.tl.set(ring, { opacity: 0 }, 0);
      k.inn(ring, at(86.2), { dur: 0.4 }); k.out(ring, at(99.2));
      var pa = [0, 0, 1], pb = [0, 0, 1];
      k.each(function (t) {
        if (t < at(86) || t > at(100)) return;
        var j = Math.min(6, Math.floor((t / B - 86) / 2)), u = k.inOut((t - at(86 + j * 2)) / 0.7);
        var A = NX[Math.max(0, j - 1)], Bn = NX[j];
        api.project('arch', Bn[0], Bn[1], pb);
        api.project('arch', A[0], A[1], pa);
        var x = j ? k.lerp(pa[0], pb[0], u) : pb[0], y = j ? k.lerp(pa[1], pb[1], u) : pb[1], R = (Bn[2] === 1 ? 0.15 : 0.12) * pb[2];
        ring.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
        rg1.setAttribute('r', R.toFixed(1)); rg2.setAttribute('r', (R + 6 + 2 * Math.sin(t * 5)).toFixed(1));
        rg2.style.strokeDashoffset = (-t * 30).toFixed(1);
      });

      /* ---------- 100: where it is ---------- */
      kicker(100, '10', 'Where it is', 107.6);
      head(100.15, ['It runs on *macOS*', '*and Windows 11.*'], 103.6);
      head(100.5, ['Seen working in Microsoft Teams on both.'], 103.6, { cls: 'st-s', y: 186, lh: 16 });
      var os = k.scene(at(100.4), at(104));
      lines(os, 474, 18, [['check', 'MACOS: THROUGH OBS’S CAMERA', 100.9, 'st-w'], ['check', 'WINDOWS 11: A CAMERA OF ITS OWN', 101.5, 'st-w'], ['check', 'SET UP WITH ONE COMMAND', 102.1, 'st-w']]);
      k.out(os, at(103.6), { y: 6, dur: 0.3 });
      head(104, ['Only I have run it.', '*My friends like it.*'], 107.6);
      head(104.3, ['On one MacBook and one Windows 11 PC, so far.'], 107.6, { cls: 'st-s', y: 186, lh: 16 });
      var nt = k.scene(at(104.4), at(108));
      k.text(nt, 24, 470, 'NOT TRIED YET', 'st-m st-dim');
      lines(nt, 492, 18, [['x', 'ZOOM, FACETIME, BROWSERS', 104.8, 'st-w', 'st-ico-w'], ['x', 'GLASSES, DIM ROOMS, SLOW MACHINES', 105.4, 'st-w', 'st-ico-w']]);
      k.inn(nt, at(104.6), { y: 6, dur: 0.5 });
      k.out(nt, at(107.6), { y: 6, dur: 0.3 });

      /* ---------- 108: what it taught me ---------- */
      kicker(108, '11', 'What it taught me', 115.6);
      head(108.15, ['It taught me', '*Rust.*'], 111.6);
      head(108.5, ['And how to fit AI into 28 ms a frame.'], 111.6, { cls: 'st-s', y: 186, lh: 16 });
      var mp = k.scene(at(108.4), at(112));
      row(mp, 484, 'BUILT').textContent = 'NOV 2026';
      row(mp, 502, 'RUST').textContent = '10,600 LINES · 7 CRATES';
      var tn = row(mp, 520, 'AUTOMATED TESTS', 'st-acc-t'); k.count(tn, at(108.8), 1.2, 0, 123, function (v) { return int(v); });
      k.inn(mp, at(108.6), { y: 6, dur: 0.5 });
      k.out(mp, at(111.6), { y: 6, dur: 0.3 });
      head(112, ['What’s next?', '*Nothing.*'], 115.6);
      head(112.4, ['It was built to learn. The code is open.'], 115.6, { cls: 'st-b', y: 190, lh: 18 });
      var lic = k.scene(at(112.6), at(116));
      row(lic, 484, 'LICENCE').textContent = 'MIT OR APACHE-2.0';
      row(lic, 502, 'CODE', 'st-acc-t').textContent = 'GITHUB.COM/BERKAYOZDEMR/ICONTACT';
      k.inn(lic, at(112.8), { y: 6, dur: 0.5 });
      k.out(lic, at(115.6), { y: 6, dur: 0.3 });

      /* ---------- 116: the end ---------- */
      kicker(117.6, 'CASE 09', 'Open source · 2026', 123.6);
      if (!gl) head(117.8, ['ICONTACT'], 123.6, { cls: 'st-name', x: 180, y: 268, lh: 54, anchor: 'middle' });
      k.flash(at(120), 0.9);
      var hm = head(120.2, ['You look at your screen.', '*They see you look at them.*'], 123.5, { cls: 'st-h2', x: 166, y: 364, lh: 28, anchor: 'middle' });
      k.shine(hm.items[1], at(121.2), 1);
      head(121, ['Double-tap to like · Swipe up for the next project'], 123.5, { cls: 'st-s', x: 180, y: 428, lh: 16, anchor: 'middle' });
    }
  });
})();
