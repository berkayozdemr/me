/* The HotelOps explainer (see story.js). 124 beats, 74.4 seconds, on the score from 4.8 s: the
   problem over its quiet build, the drop on "So I built one platform" (19.2 s in the score), and
   the cuts after it on its bars (a bar every 4 beats from the drop, the big hits every 8).

     0  cover          the particles spell the name
     8  the problem    a building runs on many systems, every team on its own screen: empty rooms
                       cooled all day (ice blue), then alerts nobody sees (red)
    24  the platform   on the drop: a scan rises through the hotel's floors, and every room and
                       device shows up in one picture
    32  an example     an empty room with the air conditioning on: a rule waits five minutes and
                       raises an alert that carries the fix; then the alert is worked and closed
    48  housekeeping   the cleaning board: tasks that create themselves, ranked, and why
    56  security       every camera blurred; unmasking takes a password, lasts five minutes, and
                       is logged
    64  the hard part  PDPL: a guest's name, shown and never stored (it dissolves); then many IoT
                       vendors, each behind its own adapter
    72  the proof      the tests, then the security review
    80  the stack      every tool, as chips; three languages
    84  how it works   the particles draw the system, and one signal runs through it, part by part
   100  where it goes  three hotels in Riyadh and a hospital; for German Cyber-Systems
   108  my part        founding engineer, end to end; every decision written down
   116  end            back to the name

   Every number is HotelOps' own, from its repository: the simulated hotel its seed builds, the
   rule catalog, the housekeeping weights, the CI run of 10 October 2026 and the security review
   of 8 October 2026. Where it is going is Berkay's. The example is how the product handles that
   case (its demo script), not an incident at a real hotel. */
(function () {
  'use strict';
  var Story = window.Story;
  if (!Story) return;

  // the hotel's floors are tilted: [yaw, pitch]
  var TILT = [-0.6, 0.5];
  // the system, as particles: [x, y, kind, step, name]; kinds 0 card, 1 orb, 2 hexagon,
  // 3 database, 4 person, 5 chart. Steps light up in order (the run's steps). The last link
  // lights up last: control, from the staff back to the devices.
  var ARCH = {
    seed: 433, sy: 1, gh: 1.1, box: [0.66, 0.74],
    nodes: [
      [0.36, 0.62, 2, 1, 'Devices'], [-0.36, 0.62, 0, 3, 'PMS'], [0, 0.34, 2, 2, 'Adapters'],
      [0, 0.06, 3, 3, 'Room context'], [-0.36, -0.22, 1, 4, 'Rules'], [0.36, -0.22, 0, 5, 'Alerts'],
      [0, -0.52, 4, 6, 'Staff']
    ],
    edges: [[0, 2], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0]],
    bend: [0.14, -0.14, 0, 0.14, -0.14, 0.14, 0.62],
    estep: [null, 3, null, null, null, null, 7]
  };
  function num(lines, seed) {
    return function (N, Shapes, FONT) { return Shapes.text(N, lines, FONT, seed, { px: 220, edge: 0.32, stretch: 'expanded' }); };
  }
  function int(v) { return Math.round(v).toLocaleString('en-US'); }
  function lin(x) { return x; }
  // time that runs at k between s0 and s1 (slowing down, and back up, over r)
  function slowed(t, s0, s1, r, k) {
    var c = function (v, hi) { return Math.min(Math.max(v, 0), hi); };
    var a = c(t - s0, r), m = c(t - s0 - r, s1 - s0 - 2 * r), u = c(t - s1 + r, r);
    return t - (1 - k) * (a * a / (2 * r) + m + u - u * u / (2 * r));
  }
  // the room the example follows: A-318, on the Main Building's third floor
  var ROOM = 69;
  // where the camera looks for it (so that it sits left of the middle, with room for its label), and
  // for the main lobby's camera (in the frame)
  var RX = 109, RY = 319, RZ = 0.62, LX = 92, LY = 252;

  Story.define('hotelops', {
    word: ['HOTEL', 'OPS'],
    music: 4.8,
    shapes: {
      word: { reg: [180, 262, 152, 70] },
      floors: { gen: function (N, S) { return S.floors(N); }, fx: 50, reg: [164, 330, 134, 160], tilt: TILT, sway: 0.02 },
      board: { gen: function (N, S) { return S.board(N); }, fx: 51, reg: [160, 338, 136, 120], sway: 0.02 },
      cams: { gen: function (N, S) { return S.cams(N); }, fx: 52, reg: [160, 330, 136, 130], sway: 0.015 },
      guest: { gen: num(['GUEST', 'NAME'], 97), fx: 1, reg: [168, 310, 128, 80] },
      n3642: { gen: num(['3,642'], 98), fx: 1, reg: [168, 252, 132, 66] },
      n31: { gen: num(['31'], 99), fx: 1, reg: [170, 252, 124, 74] },
      arch: { gen: function (N, S) { return S.pipe(N, ARCH); }, fx: 15, reg: [172, 330, 132, 176], box: ARCH.box, sway: 0.012, gain: 1.3 },
      sites: { gen: function (N, S) { return S.sites(N); }, fx: 53, reg: [160, 350, 134, 96], sway: 0.012 }
    },

    // the particles' film and the sounds, in beats
    plan: function (k) {
      k.seg(0, 3, 'scatter', 'word', 1);
      k.ev(0, 'whoosh', 0.5); k.ev(3, 'impact', 0.45, true); k.ev(7.3, 'whoosh', 0.4);
      // the problem: the hotel and its systems; the slips; the alerts nobody sees
      k.seg(8, 2.5, 'word', 'floors', 0); k.ev(8, 'impact', 0.5, true);
      for (var i = 0; i < 6; i++) k.ev(9 + i * 0.45, 'tick', 0.2, false, 1.2 + i * 0.05);
      k.ev(12, 'whoosh', 0.35); k.ev(16, 'whoosh', 0.45);
      [16.6, 17.4, 18.2].forEach(function (b) { k.ev(b, 'tick', 0.34, false, 0.75); });
      [20, 21, 22, 23].forEach(function (b, j) { k.ev(b, 'impact', 0.45 + j * 0.08, true); });
      k.ev(21.25, 'riser', 0.75);
      // the drop: one platform; the scan rises through the floors
      k.ev(24, 'impact', 1, true);
      for (var s = 0; s < 8; s++) k.ev(24.5 + s * 0.32, 'tick', 0.16, false, 1.1 + s * 0.08);
      k.ev(28, 'impact', 0.5, true);
      [28.5, 28.9, 29.3].forEach(function (b) { k.ev(b, 'tick', 0.3, false, 1.4); });
      // the example: to the room; the wait; the alert; the fix; worked and closed
      k.ev(31.5, 'whoosh', 0.45); k.ev(32, 'impact', 0.7, true);
      k.ev(36, 'impact', 0.5, true);
      [36.6, 37.1, 37.6, 38.1].forEach(function (b) { k.ev(b, 'tick', 0.3, false, 1.0); });
      k.ev(38.8, 'impact', 0.6, true);
      k.ev(40, 'impact', 0.6, true); k.ev(41.2, 'tick', 0.45, false, 1.6); k.ev(41.3, 'whoosh', 0.3);
      k.ev(44, 'impact', 0.5, true);
      [44.6, 45.3, 46, 46.7].forEach(function (b) { k.ev(b, 'tick', 0.36, false, 1.3); });
      // the cleaning board
      k.seg(48, 2, 'floors', 'board', 1); k.ev(47.6, 'whoosh', 0.45); k.ev(48, 'impact', 0.8, true);
      k.ev(52, 'impact', 0.5, true); [52.6, 53.1, 53.6].forEach(function (b) { k.ev(b, 'tick', 0.32, false, 1.4); });
      // the cameras
      k.seg(56, 2, 'board', 'cams', 1); k.ev(55.6, 'whoosh', 0.5); k.ev(56, 'impact', 0.95, true);
      k.ev(60, 'impact', 0.55, true); k.ev(60.9, 'tick', 0.42, false, 0.6); k.ev(61.7, 'tick', 0.45, false, 1.6); k.ev(61.8, 'whoosh', 0.3);
      // the hard part: a name, shown and gone; then the vendors
      k.seg(64, 1.2, 'cams', 'guest', 1); k.ev(63.5, 'whoosh', 0.5); k.ev(64, 'impact', 0.85, true);
      k.seg(66.4, 1.5, 'guest', 'scatter', 4); k.ev(66.4, 'whoosh', 0.55);
      k.seg(68, 2, 'scatter', 'floors', 1); k.ev(67.6, 'whoosh', 0.3); k.ev(68, 'impact', 0.7, true);
      for (var v = 0; v < 9; v++) k.ev(68.6 + v * 0.3, 'tick', 0.16, false, 1.2 + (v % 3) * 0.15);
      // the proof, one number a bar
      k.seg(72, 1.4, 'floors', 'n3642', 1); k.ev(71.5, 'whoosh', 0.4); k.ev(72, 'impact', 0.85, true);
      k.seg(76, 1.4, 'n3642', 'n31', 2); k.ev(75.5, 'whoosh', 0.35); k.ev(76, 'impact', 0.7, true);
      // the stack
      k.seg(80, 1.6, 'n31', 'scatter', 1); k.ev(79.5, 'whoosh', 0.5); k.ev(80, 'impact', 0.5, true);
      [80.6, 81.2, 81.8, 82.4].forEach(function (b) { k.ev(b, 'tick', 0.3, false, 1.6); });
      // how it works: the system, and one signal through it
      k.seg(83.5, 2.5, 'scatter', 'arch', 2); k.ev(83.4, 'whoosh', 0.6); k.ev(84, 'impact', 0.85, true);
      [86, 88, 90, 92, 94, 96, 98].forEach(function (b) { k.ev(b, 'tick', 0.5, false, 1.1); k.ev(b - 0.2, 'whoosh', 0.18); });
      // where it is going
      k.seg(100, 2, 'arch', 'sites', 1); k.ev(99.6, 'whoosh', 0.5); k.ev(100, 'impact', 0.7, true);
      [100.7, 101.3, 101.9, 102.8].forEach(function (b, j) { k.ev(b, 'tick', 0.36, false, 1.1 + j * 0.12); });
      k.ev(104, 'impact', 0.55, true);
      // my part: the hotel again, every room seen
      k.seg(108, 2, 'sites', 'floors', 1); k.ev(107.6, 'whoosh', 0.5); k.ev(108, 'impact', 0.7, true);
      k.ev(112, 'impact', 0.5, true); k.ev(112.3, 'riser', 0.45);
      // and back to the name
      k.seg(116, 3, 'floors', 'word', 1); k.ev(116, 'whoosh', 0.55); k.ev(117.25, 'riser', 0.6); k.ev(120, 'impact', 1, true);
      return 124;
    },

    // the particles' values at time t
    fx: function (t, o, h) {
      var B = h.B, b = t / B, keys = h.keys;
      // (uStory.x is the hotel's clock throughout: the floors' guests and the board's cards move on it)
      o.u[0] = t * 2.2;
      if (b < 24) {
        // the problem: empty rooms cooled anyway, then alerts nobody sees
        o.u[1] = keys([[15.4 * B, 0], [19.4 * B, 1], [22.8 * B, 2]], t, lin);
      } else if (b < 32) {
        // the drop: the scan rises; the cooled rooms are flagged once it has seen them
        o.u[1] = keys([[29.5 * B, 1], [31.8 * B, 0.5]], t); o.u[2] = keys([[24.15 * B, 0], [27.4 * B, 1]], t, lin);
      } else if (b < 48) {
        // the example: to A-318 (the rest dim), its fix at 41, and back out
        o.u[1] = keys([[32 * B, 0.5], [47 * B, 0]], t); o.u[2] = 1;
        o.u[3] = keys([[32.2 * B, 0], [33.8 * B, 1], [41.2 * B, 1], [42.4 * B, 2], [45.8 * B, 2], [47.4 * B, 3]], t);
      } else if (b < 56) {
        // the board: the top card explains itself, and the board's clock all but stops meanwhile (so
        // the card, just come in, stays at the top of Dirty while it says why)
        o.u[1] = keys([[52.4 * B, 0], [53.2 * B, 1], [55.2 * B, 1], [55.8 * B, 0]], t);
        o.u[0] = slowed(t, 52.4 * B, 55.2 * B, 0.4 * B, 0.12) * 2.2;
      } else if (b < 64) {
        // the cameras: all blurred; the lobby's picked, then unmasked
        o.u[1] = keys([[60 * B, 0], [60.8 * B, 1]], t); o.u[2] = 1;
        o.u[3] = keys([[61.7 * B, 0], [62.5 * B, 1]], t);
      } else if (b < 66) {
        // (the cameras stay as they were while they turn into the name)
        o.u[1] = 1; o.u[2] = 1; o.u[3] = 1;
      } else if (b < 72) {
        // the vendors: the scan again, and every device reports
        o.u[2] = keys([[68.3 * B, 0], [71 * B, 1]], t, lin);
      } else if (b >= 99 && b < 108) {
        // the sites: their lights come on, one by one (uStory.w; the floors read it as their room put right)
        o.u[3] = keys([[100.4 * B, 0], [102.4 * B, 3], [103 * B, 3], [103.6 * B, 4]], t, lin);
      } else if (b >= 108) { o.u[2] = 1; o.u[3] = 4; }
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
      // the system lights up one step at a time as one signal goes through it
      var pv = 0;
      if (b >= 84) [86, 88, 90, 92, 94, 96, 98].forEach(function (x, i) { if (b >= x) pv = i + h.inOut((t - x * B) / 0.55); });
      o.pipe = pv;
      // the camera
      var cam = [180, 320, 1, 0];
      if (b < 8) cam[2] = keys([[0, 1], [8 * B, 0.92]], t, h.smooth);
      else if (b < 24) cam[2] = keys([[8 * B, 1.1], [19.6 * B, 0.98], [23.4 * B, 0.9]], t, h.smooth);
      else if (b < 32) cam[2] = keys([[24 * B, 1.12], [31.6 * B, 0.98]], t, h.smooth);
      else if (b < 48) {
        // (to A-318, and back out)
        var zi = keys([[31.6 * B, 0], [33.6 * B, 1], [45.4 * B, 1], [47.6 * B, 0]], t);
        cam[0] = h.lerp(180, RX, zi); cam[1] = h.lerp(320, RY, zi); cam[2] = h.lerp(0.98, RZ, zi); cam[3] = Math.sin(t * 0.4) * 0.05 * zi;
      }
      else if (b < 56) cam[2] = keys([[48 * B, 1.06], [56 * B, 0.95]], t, h.smooth);
      else if (b < 64) {
        // (to the lobby's camera, as it is unmasked)
        var zc = keys([[60 * B, 0], [61.4 * B, 1], [63.4 * B, 1], [64 * B, 0.6]], t);
        cam[0] = h.lerp(180, LX, zc); cam[1] = h.lerp(320, LY, zc); cam[2] = h.lerp(keys([[56 * B, 1.06], [60 * B, 0.98]], t, h.smooth), 0.62, zc);
      }
      else if (b < 72) { var nb0 = b < 68 ? 64 : 68; cam[2] = keys([[nb0 * B, 1.08], [(nb0 + 4) * B, 0.96]], t, h.smooth); }
      else if (b < 80) { var nb = 72 + Math.floor((b - 72) / 4) * 4; cam[2] = keys([[nb * B, 1.08], [(nb + 4) * B, 0.98]], t, h.smooth); }
      else if (b < 86) cam[2] = b < 84 ? 1 : keys([[84 * B, 1.06], [86 * B, 1]], t, h.smooth);
      else if (b < 100) {
        // on each part as the signal reaches it (each move takes 0.7 s from its step); out to the
        // whole system for the last link
        var P = [[86, 222, 216, 0.68], [88, 172, 272, 0.68], [90, 160, 300, 0.74], [92, 122, 384, 0.68], [94, 222, 384, 0.68], [96, 172, 444, 0.68], [98, 180, 320, 1]];
        var K0 = [], K1 = [], K2 = [];
        P.forEach(function (q) { K0.push([q[0] * B, q[1]]); K1.push([q[0] * B, q[2]]); K2.push([q[0] * B, q[3]]); });
        var shift = function (K) { var out = []; K.forEach(function (p2, i) { if (i) out.push([p2[0], K[i - 1][1]]); out.push([p2[0] + 0.7, p2[1]]); }); return out; };
        cam[0] = keys(shift(K0), t); cam[1] = keys(shift(K1), t); cam[2] = keys(shift(K2), t);
        cam[3] = Math.sin(t * 0.4) * 0.1 * (b < 98 ? 1 : 0);
        o.blur = b < 98 ? 0.006 : 0.002;
      }
      else if (b < 108) cam[2] = keys([[100 * B, 1.06], [108 * B, 0.94]], t, h.smooth);
      else if (b < 116) cam[2] = keys([[108 * B, 1.12], [116 * B, 0.92]], t, h.smooth);
      else cam[2] = keys([[118 * B, 1.02], [124 * B, 0.94]], t, h.smooth);
      o.cam = cam;
      // the headline's band, kept clear of particles while the camera is close
      var ck = 0;
      if (b >= 32 && b < 48) ck = h.clamp((b - 32.4) / 0.8, 0, 1) * h.clamp((47.4 - b) / 0.6, 0, 1);
      else if (b >= 86 && b < 98.8) ck = h.clamp((b - 86) / 0.6, 0, 1) * h.clamp((98.8 - b) / 0.6, 0, 1);
      // (during the run, up past the top of the frame, and harder: the parts the camera has left
      // behind would otherwise sit on the profile bar, and the part the signal is in is bright)
      if (ck > 0) o.clear = b < 80 ? [180, 121.6, 192, 51.2, ck] : [180, 40, 192, 133, ck * 1.12];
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

      /* ---------- 0: the cover ---------- */
      kicker(0.3, 'CASE 03', 'Client project · 2026', 7.4);
      if (!gl) head(0.4, ['HOTEL', 'OPS'], 7.4, { cls: 'st-name', x: 180, y: 240, lh: 54, anchor: 'middle' });
      var cs = head(3.2, ['One platform for', '*hotels and hospitals.*'], 7.3, { cls: 'st-sub', x: 180, y: 372, lh: 24, anchor: 'middle' });
      k.shine(cs.items[1], at(4.4), 1.1);

      /* ---------- 8: the problem ---------- */
      kicker(8, '01', 'The problem', 23.5);
      head(8, ['A building runs on', '*many systems.*'], 11.6);
      head(8.3, ['From many vendors, and none of them talk.'], 11.6, { cls: 'st-s', y: 186, lh: 16 });
      var sys = k.scene(at(8.6), at(12));
      k.text(sys, 24, 462, 'SEPARATE SYSTEMS', 'st-m st-dim');
      ['PMS · BOOKINGS', 'AIR CONDITIONING', 'LIGHTING', 'DOOR LOCKS', 'CAMERAS', 'PLATE READERS'].forEach(function (nm, i) {
        var tx = k.text(sys, i % 2 ? 160 : 24, 484 + Math.floor(i / 2) * 17, nm, 'st-m st-w');
        k.inn(tx, at(9 + i * 0.45), { y: 5, dur: 0.4 });
      });
      k.out(sys, at(11.7), { y: 6, dur: 0.3 });
      head(12, ['Every team', '_on its own screen._'], 15.6);
      head(12.3, ['Front desk, housekeeping, security, maintenance.'], 15.6, { cls: 'st-s', y: 186, lh: 16 });
      head(16, ['So things', '_slip through._'], 19.6);
      var slip = k.scene(at(16.2), at(20));
      k.text(slip, 24, 462, 'NOBODY SEES', 'st-m st-dim');
      ['AN EMPTY ROOM, COOLED ALL DAY', 'A CLEANER AT AN OCCUPIED ROOM', 'AN UNKNOWN CAR IN THE GARAGE'].forEach(function (s, i) {
        var g = k.g(slip);
        k.text(g, 24, 484 + i * 17, '✕', 'st-m st-hot');
        k.text(g, 40, 484 + i * 17, s, 'st-m st-w');
        k.inn(g, at(16.6 + i * 0.8), { x: -6, dur: 0.4 });
      });
      k.out(slip, at(19.7), { y: 6, dur: 0.3 });
      var nb = head(20, ['Alerts that', '_nobody sees._'], 23.4);
      k.glitch(nb.items[1], shakeAt, 0.45);
      k.glitch(nb.items[0], [at(20), at(22)], 0.3);

      /* ---------- 24: the platform ---------- */
      k.flash(at(24), 1);
      kicker(24, '02', 'The platform', 31.6);
      var sb = head(24.15, ['So I built', '*one platform.*'], 27.6, { cls: 'st-h st-xl', y: 126, lh: 42 });
      k.shine(sb.items[1], at(25), 1);
      head(25, ['For hotels and hospitals alike.'], 27.5, { cls: 'st-s', y: 196, lh: 16 });
      // its four parts, as chips
      var pil = k.scene(at(24.6), at(27.9)), px = 24, py = 488;
      [['Security', c2], ['Automation', c1], ['Observability', '#38bdf8'], ['Control', '#34d399']].forEach(function (q, i) {
        var ch = k.chip(pil, 0, 0, q[0], { dot: q[1] });
        if (px + ch.w > 288) { px = 24; py += 30; }
        ch.g.setAttribute('transform', 'translate(' + px + ' ' + py + ')');
        k.pop(ch.g, at(25.2) + i * 0.3 * B, (px + ch.w / 2) + ' ' + py);
        px += ch.w + 8;
      });
      k.out(pil, at(27.6), { y: 6, dur: 0.3 });
      head(28, ['*Every room,*', 'one picture.'], 31.6);
      head(28.3, ['What the bookings know, and what the building says.'], 31.6, { cls: 'st-s', y: 186, lh: 16 });
      var hb = k.scene(at(28), at(32));
      k.text(hb, 24, 462, 'IN ITS SIMULATED HOTEL', 'st-m st-dim');
      [['ROOMS', 196, function (v) { return int(v); }], ['DEVICES', 1379, function (v) { return int(v); }], ['CLOCK, UP TO', 60, function (v) { return Math.round(v) + '×'; }]].forEach(function (q, i) {
        var n = row(hb, 484 + i * 18, q[0]);
        k.count(n, at(28.3) + i * 0.2, 1, 0, q[1], q[2]);
      });
      k.inn(hb, at(28.2), { y: 6, dur: 0.5 });

      /* ---------- 32: an example ---------- */
      kicker(32, '03', 'An example', 47.6);
      head(32.1, ['An empty room,', '*the AC still on.*'], 35.6);
      head(32.4, ['Ten rules watch every room, all the time.'], 35.6, { cls: 'st-s', y: 186, lh: 16 });
      // the room's label, pinned to it: what is wrong, then what was done
      var RM = window.Shapes.floorsRoom(ROOM, [0, 0, 0, 0, 0]);
      var rl = k.g(root), rli = k.g(rl);
      k.text(rli, 0, 0, 'A-318', 'st-lab');
      var st1 = k.text(rli, 0, 13, 'EMPTY · AC ON', 'st-m st-hot st-tiny'), st2 = k.text(rli, 0, 13, 'EMPTY · ECO MODE', 'st-m st-acc-t st-tiny');
      k.tl.set(st2, { opacity: 0 }, 0);
      k.tl.to(st1, { opacity: 0, duration: 0.3 }, at(41.4)); k.tl.to(st2, { opacity: 1, duration: 0.3 }, at(41.5));
      pin(rl, 'floors', RM[0], RM[1], 16, -4, at(32), at(47.8), RM[2]);
      k.tl.set(rl, { opacity: 0 }, 0);
      k.inn(rli, at(33.4), { x: -6, dur: 0.5 }); k.tl.set(rl, { opacity: 1 }, at(33.3)); k.out(rl, at(45.4), { dur: 0.4 });
      // the rule
      var rule = k.scene(at(32.6), at(36));
      k.text(rule, 24, 462, 'THE RULE', 'st-m st-dim');
      row(rule, 484, 'WHEN').textContent = 'HVAC ON, ROOM VACANT';
      row(rule, 502, 'WAIT').textContent = '5 MINUTES';
      row(rule, 520, 'THEN').textContent = 'ALERT · ENERGY · MEDIUM';
      k.inn(rule, at(33), { y: 6, dur: 0.5 });
      k.out(rule, at(35.6), { y: 6, dur: 0.3 });
      head(36, ['It waits', '*5 minutes.*'], 39.6);
      head(36.3, ['So a guest who stepped out raises nothing.'], 39.6, { cls: 'st-s', y: 186, lh: 16 });
      var wait = k.scene(at(36.2), at(40));
      var gv = row(wait, 484, 'GRACE PERIOD', 'st-w');
      k.each(function (t) {
        if (t < at(36.2) || t > at(40)) return;
        var left = 300 * (1 - k.clamp((t - at(36.4)) / (at(38.6) - at(36.4)), 0, 1)), s = Math.floor(left / 60) + ':' + ('0' + Math.floor(left % 60)).slice(-2);
        if (gv.textContent !== s) gv.textContent = s;
      });
      var al = iconLine(wait, 508, 'alert', 'ALERT RAISED · A-318 · ENERGY', 'st-hot', 'st-ico-hot');
      k.tl.set(al, { opacity: 0 }, 0); k.inn(al, at(38.8), { x: -6, dur: 0.4 });
      k.inn(wait, at(36.3), { y: 6, dur: 0.4 });
      k.out(wait, at(39.6), { y: 6, dur: 0.3 });
      head(40, ['The alert', '*brings the fix.*'], 43.6);
      head(40.3, ['One press puts the room in eco mode.'], 43.6, { cls: 'st-s', y: 186, lh: 16 });
      var fix = k.scene(at(40.3), at(44));
      var bt = k.chip(fix, 24, 486, 'Activate Eco Mode', { dot: '#34d399' });
      k.pop(bt.g, at(40.6), (24 + bt.w / 2) + ' 486');
      k.tl.to(bt.g, { scale: 0.92, svgOrigin: (24 + bt.w / 2) + ' 486', duration: 0.12, yoyo: true, repeat: 1, ease: 'power2.out' }, at(41.2));
      var ap = iconLine(fix, 522, 'check', 'APPLIED TO THE ROOM’S AC', 'st-w');
      k.tl.set(ap, { opacity: 0 }, 0); k.inn(ap, at(41.6), { x: -6, dur: 0.4 });
      k.out(fix, at(43.6), { y: 6, dur: 0.3 });
      head(44, ['Then it is', '*worked and closed.*'], 47.6);
      head(44.3, ['Each step on a trail that nobody can edit.'], 47.6, { cls: 'st-s', y: 186, lh: 16 });
      var lc = k.scene(at(44.2), at(48));
      ['ASSIGNED', 'ACKNOWLEDGED', 'RESOLVED', 'CLOSED'].forEach(function (s, i) {
        var g = iconLine(lc, 458 + i * 18, 'check', s, i === 3 ? 'st-acc-t' : 'st-w');
        k.tl.set(g, { opacity: 0 }, 0); k.inn(g, at(44.6 + i * 0.7), { x: -6, dur: 0.4 });
      });
      var aud = k.text(lc, 288, 530, 'IN THE AUDIT TRAIL', 'st-m st-dim st-tiny', { 'text-anchor': 'end' });
      k.tl.set(aud, { opacity: 0 }, 0); k.inn(aud, at(46.9), { dur: 0.4 });
      k.out(lc, at(47.6), { y: 6, dur: 0.3 });

      /* ---------- 48: housekeeping ---------- */
      kicker(48, '04', 'Housekeeping', 55.6);
      head(48.1, ['Cleaning tasks', '*create themselves.*'], 51.6);
      head(48.4, ['A guest checks out, and the room joins the board.'], 51.6, { cls: 'st-s', y: 186, lh: 16 });
      // the columns' names, over them
      var BL = window.Shapes.boardLayout, cols = k.scene(at(48.6), at(55.9));
      ['DIRTY', 'PICK-UP', 'CLEAN', 'INSPECTED'].forEach(function (nm, i) {
        var g = k.g(cols), gi = k.g(g);
        k.text(gi, 0, 0, nm, 'st-m st-w st-tiny', { 'text-anchor': 'middle' });
        pin(g, 'board', BL.cx[i], BL.cy + BL.hh + 0.05, 0, 0, at(48.6), at(56), 0);
        k.inn(gi, at(49.2 + i * 0.25), { y: -5, dur: 0.4 });
      });
      head(52, ['Ranked, and', '*it says why.*'], 55.6);
      head(52.3, ['A checkout with a guest arriving today goes first.'], 55.6, { cls: 'st-s', y: 186, lh: 16 });
      var why = k.scene(at(52.4), at(56));
      k.text(why, 24, 466, 'WHY THIS ROOM IS FIRST', 'st-m st-dim');
      row(why, 486, 'CHECKOUT CLEAN').textContent = '+400';
      row(why, 504, 'ARRIVAL TODAY').textContent = '+300';
      row(why, 522, 'PRIORITY', 'st-acc-t').textContent = 'HIGH';
      k.inn(why, at(52.6), { y: 6, dur: 0.5 });
      k.out(why, at(55.6), { y: 6, dur: 0.3 });

      /* ---------- 56: security ---------- */
      kicker(56, '05', 'Security', 63.6);
      head(56.1, ['Cameras', '*stay blurred.*'], 59.6);
      head(56.4, ['Watching the property is the job, not the faces.'], 59.6, { cls: 'st-s', y: 186, lh: 16 });
      // the cameras' names, on their frames
      var CL = window.Shapes.camsLayout, cn = k.scene(at(56.6), at(63.9));
      ['CAM 12 · LOBBY', 'CAM 14 · SERVERS', 'CAM 15 · STAFF', 'CAM 09 · SPA', 'CAM 11 · GARAGE', 'CAM 13 · LAUNDRY'].forEach(function (nm, i) {
        var g = k.g(cn), gi = k.g(g);
        k.text(gi, 0, 0, nm, 'st-m st-tiny st-w');
        pin(g, 'cams', CL.x[i % 2] - CL.hw + 0.075, CL.y[(i / 2) | 0] + CL.hh - 0.055, 0, 3, at(56.6), at(64), 0);
        k.inn(gi, at(57.2 + i * 0.15), { dur: 0.4 });
        if (i) k.tl.to(g, { opacity: 0, duration: 0.4 }, at(60));
      });
      head(60, ['Unmasking takes', '*a password.*'], 63.6);
      head(60.3, ['It lasts 5 minutes, logged with your name.'], 63.6, { cls: 'st-s', y: 186, lh: 16 });
      var um = k.scene(at(60.4), at(64));
      var w1 = iconLine(um, 470, 'x', 'WRONG PASSWORD · STILL BLURRED', 'st-hot', 'st-ico-hot');
      var w2 = iconLine(um, 490, 'check', 'UNMASKED', 'st-acc-t');
      var tl2 = k.text(um, 288, 490, '', 'st-m st-w', { 'text-anchor': 'end' });
      var w3 = iconLine(um, 510, 'eye', 'LOGGED: WHO, WHICH CAMERA, HOW LONG', 'st-dim', 'st-ico-w');
      [w1, w2, w3].forEach(function (g, i) { k.tl.set(g, { opacity: 0 }, 0); k.inn(g, at([60.9, 61.7, 62.4][i]), { x: -6, dur: 0.4 }); });
      k.tl.set(tl2, { opacity: 0 }, 0); k.inn(tl2, at(61.7), { dur: 0.3 });
      k.each(function (t) {
        if (t < at(61.7) || t > at(64)) return;
        var left = 300 - (t - at(61.7)), s = Math.floor(left / 60) + ':' + ('0' + Math.floor(left % 60)).slice(-2) + ' LEFT';
        if (tl2.textContent !== s) tl2.textContent = s;
      });
      k.out(um, at(63.6), { y: 6, dur: 0.3 });

      /* ---------- 64: the hard part ---------- */
      k.flash(at(64), 0.85);
      kicker(64, '06', 'The hard part', 71.6);
      head(64.1, ['Saudi privacy law,', '*PDPL.*'], 67.6);
      head(64.4, ['So guest names are never stored.'], 67.6, { cls: 'st-s', y: 186, lh: 16 });
      var pd = k.scene(at(64.6), at(68));
      [['check', 'READ LIVE FROM THE PMS', 'st-w', 'st-ico-acc'], ['check', 'SHOWN TO WHO MAY SEE IT', 'st-w', 'st-ico-acc'], ['x', 'NEVER WRITTEN DOWN', 'st-hot', 'st-ico-hot']].forEach(function (q, i) {
        var g = iconLine(pd, 466 + i * 20, q[0], q[1], q[2], q[3]);
        k.tl.set(g, { opacity: 0 }, 0); k.inn(g, at([64.9, 65.6, 66.4][i]), { x: -6, dur: 0.4 });
      });
      k.out(pd, at(67.6), { y: 6, dur: 0.3 });
      head(68, ['And many', '*IoT vendors.*'], 71.6);
      head(68.3, ['Each one behind its own adapter.'], 71.6, { cls: 'st-s', y: 186, lh: 16 });
      var ven = k.scene(at(68.4), at(72));
      k.text(ven, 24, 462, 'SEVEN DEVICES IN EVERY ROOM, AND MORE', 'st-m st-dim');
      ['HVAC', 'LIGHTS', 'LOCK', 'PRESENCE', 'WINDOW', 'ENERGY', 'CURTAINS', 'CAMERAS', 'PLATE READER'].forEach(function (nm, i) {
        var tx = k.text(ven, 24 + (i % 3) * 92, 484 + Math.floor(i / 3) * 17, nm, 'st-m ' + (i < 7 ? 'st-w' : 'st-acc-t'));
        k.inn(tx, at(68.6) + i * 0.3 * B, { y: 5, dur: 0.4 });
      });
      k.out(ven, at(71.6), { y: 6, dur: 0.3 });

      /* ---------- 72: the proof ---------- */
      kicker(72, '07', 'The proof', 79.6);
      function result(b, big, label, sub) {
        var g = k.scene(at(b), at(b + 4) - 0.03);
        if (!gl) { var n = k.text(g, 180, 280, big, 'st-num', { 'text-anchor': 'middle' }); k.pop(n, at(b), '180 250', { from: 1.4, ease: 'expo.out' }); }
        head(b + 0.25, [].concat(label), b + 3.55, { parent: g, cls: 'st-h2', y: 362, lh: 25 });
        if (sub) head(b + 0.5, [sub], b + 3.6, { parent: g, cls: 'st-s', y: 384, lh: 16 });
        return g;
      }
      var r1 = result(72, '3,642', 'automated tests', 'Every one passing in CI, on every change.');
      row(r1, 430, 'UNIT AND INTEGRATION').textContent = '3,549';
      row(r1, 448, 'END TO END, IN A BROWSER').textContent = '93';
      var r2 = result(76, '31', 'security findings', 'From a code review. Every one fixed.');
      row(r2, 430, 'HIGH AND MEDIUM').textContent = '6';
      row(r2, 448, 'LOW AND INFO').textContent = '25';
      row(r2, 466, 'STILL OPEN', 'st-acc-t').textContent = '0';

      /* ---------- 80: the stack ---------- */
      kicker(80, '08', 'The stack', 83.8);
      head(80, ['Built with'], 83.4);
      var stk = k.scene(at(80), at(84.2)), tools = ['TypeScript', 'NestJS', 'React', 'PostgreSQL', 'Prisma', 'Docker', 'Vitest', 'Playwright', 'Tailwind', 'OpenAPI', 'GitHub Actions', 'Railway', 'Coolify'];
      var dotc = ['#38bdf8', '#f43f5e', '#38bdf8', '#94a3b8', '#a78bfa', '#38bdf8', '#34d399', '#34d399', '#38bdf8', '#94a3b8', '#a78bfa', c1, c2];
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
      head(81.5, ['In English, Turkish and Arabic,', 'with Arabic mirrored right to left.'], 83.4, { cls: 'st-s', y: sy + 40, lh: 16, stagger: 0.06 });

      /* ---------- 84: how it works, one signal through it ---------- */
      kicker(84, '09', 'How it works', 99.6);
      head(84, ['How it fits together.'], 85.8, { cls: 'st-h st-h-m', y: 122, lh: 30 });
      // [node, name, what, where the label goes (l left, b below, r below and right-aligned, a above and
      // right-aligned), when it lights]
      var NODE = [
        [ARCH.nodes[0], 'IoT devices', 'many vendors', 'r', 86], [ARCH.nodes[1], 'PMS', 'Oracle OPERA', 'b', 90],
        [ARCH.nodes[2], 'Adapters', 'one per vendor', 'l', 88], [ARCH.nodes[3], 'Room context', 'bookings + signals', 'b', 90],
        [ARCH.nodes[4], 'Rules', '10 · with grace periods', 'l', 92], [ARCH.nodes[5], 'Alerts + tasks', 'with the fix', 'a', 94],
        [ARCH.nodes[6], 'Staff', '4 roles · audit trail', 'r', 96]
      ];
      var arc = k.scene(at(84), at(100.4));
      NODE.forEach(function (n) {
        var g = k.g(arc), gi = k.g(g), side = n[3], anc = side === 'b' ? 'middle' : 'end';
        k.text(gi, 0, 0, n[1], 'st-lab', { 'text-anchor': anc });
        var sub = k.text(gi, 0, 13, n[2], 'st-m st-dim st-tiny', { 'text-anchor': anc });
        // (once the camera is out on the whole system, the names alone, so that they do not crowd)
        k.tl.to(sub, { opacity: 0, duration: 0.4 }, at(98));
        pin(g, 'arch', n[0][0], n[0][1], 0, 0, at(84), at(100.4));
        g.__dx = side === 'l' ? -1 : 0; g.__rx = side === 'r' || side === 'a' ? 1 : 0; g.__up = side === 'a'; g.__r = n[0][2] === 1 ? 0.13 : 0.105; g.__anc = anc;
        k.tl.set(gi, { opacity: 0 }, 0);
        k.inn(gi, at(n[4]) + 0.15, { dur: 0.6, x: side === 'l' ? 10 : 0, y: side === 'l' ? 0 : -6 });
      });
      // the loop: control, from the staff back to the devices (inside its curve)
      var lp = k.g(arc), lpi = k.g(lp);
      k.text(lpi, 0, 0, 'CONTROL', 'st-m st-acc-t', { 'text-anchor': 'end' });
      pin(lp, 'arch', 0.415, -0.4, 0, 0, at(84), at(100.4)); lp.__anc = 'end';
      k.tl.set(lpi, { opacity: 0 }, 0);
      k.inn(lpi, at(98) + 0.2, { dur: 0.5 });
      k.each(function (t) {
        if (t < at(84) || t > at(100.4)) return;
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
          if (t >= at(86) && mm) {
            // (its width: of the name and what it is; of the name alone once that has gone)
            if (!g.__w) g.__w = [].slice.call(g.querySelectorAll('text')).map(function (tx) { return tx.getComputedTextLength(); });
            var x = +mm[1], y = +mm[2], w = t >= at(98.3) ? g.__w[0] : Math.max.apply(null, g.__w), lx = g.__anc === 'end' ? x - w : x - w / 2;
            op = k.clamp((y - 178) / 26, 0, 1) * k.clamp((500 - y - 13) / 20, 0, 1) * k.clamp((lx - 4) / 14, 0, 1) * k.clamp((296 - lx - w) / 14, 0, 1);
          }
          if (g.__op !== op) { g.style.opacity = op; g.__op = op; }
        });
      });
      var STEPS = [
        ['Signal', 'A device reports: the AC is on.'], ['Adapter', 'Any vendor, turned into one shape.'],
        ['Context', 'Joined with the booking: nobody is in.'], ['Rule', 'Five minutes later, still on: an alert.'],
        ['Alert', 'To the right role, with the fix on it.'], ['Staff', 'They act, and it is on the record.'],
        ['Control', 'Eco mode goes back to the room.']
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
      // a ring that locks on to the part the signal is in (the last step: the devices again)
      var NX = ARCH.nodes, ON = [0, 2, 3, 4, 5, 6, 0];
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

      /* ---------- 100: where it is going ---------- */
      kicker(100, '10', 'Where it’s going', 107.6);
      head(100.15, ['Underway for', '*3 hotels in Riyadh*'], 103.6);
      head(102.6, ['*and a hospital.*'], 103.6, { y: 188 });
      var SL = window.Shapes.sitesLayout, sl = k.scene(at(100.4), at(107.9));
      ['HOTEL', 'HOTEL', 'HOTEL', 'HOSPITAL'].forEach(function (nm, i) {
        var g = k.g(sl), gi = k.g(g);
        k.text(gi, 0, 0, nm, 'st-m st-tiny ' + (i === 3 ? 'st-acc-t' : 'st-w'), { 'text-anchor': 'middle' });
        pin(g, 'sites', SL[i].x, -0.6, 0, 16, at(100.4), at(108), 0);
        k.tl.set(gi, { opacity: 0 }, 0); k.inn(gi, at(i < 3 ? 100.9 + i * 0.6 : 103), { y: 5, dur: 0.4 });
      });
      head(104, ['For German', '*Cyber-Systems,*'], 107.6);
      head(104.3, ['for the UAE market.'], 107.6, { cls: 'st-b', y: 190, lh: 18 });
      var fb = k.scene(at(104.4), at(108));
      k.text(fb, 24, 470, 'FOR THE STAFF, ONE PLATFORM', 'st-m st-dim');
      ['TO CONTROL AND COMMUNICATE', 'WITH TASKS THAT RUN THEMSELVES', 'SO THE WORK IS MORE EFFICIENT'].forEach(function (s, i) {
        var g = iconLine(fb, 490 + i * 17, 'check', s, 'st-w');
        k.tl.set(g, { opacity: 0 }, 0); k.inn(g, at(104.8 + i * 0.5), { x: -6, dur: 0.4 });
      });
      k.out(fb, at(107.6), { y: 6, dur: 0.3 });

      /* ---------- 108: my part ---------- */
      kicker(108, '11', 'My part', 115.6);
      head(108.15, ['Founding engineer,', '*end to end.*'], 111.6);
      head(108.5, ['Product, architecture, code and deployment.'], 111.6, { cls: 'st-s', y: 186, lh: 16 });
      var mp = k.scene(at(108.4), at(112));
      row(mp, 484, 'BUILT').textContent = 'JUL – OCT 2026';
      var prn = row(mp, 502, 'PULL REQUESTS, MERGED'); k.count(prn, at(108.8), 1.2, 0, 133, function (v) { return int(v); });
      row(mp, 520, 'LIVE ON').textContent = 'STAGING AND SELF-HOSTED';
      k.inn(mp, at(108.6), { y: 6, dur: 0.5 });
      k.out(mp, at(111.6), { y: 6, dur: 0.3 });
      head(112, ['Every decision,', '*written down.*'], 115.6);
      head(112.4, ['159 of them, each with its reason.'], 115.6, { cls: 'st-b', y: 190, lh: 18 });

      /* ---------- 116: the end ---------- */
      kicker(117.6, 'CASE 03', 'Client project · 2026', 123.6);
      if (!gl) head(117.8, ['HOTEL', 'OPS'], 123.6, { cls: 'st-name', x: 180, y: 240, lh: 54, anchor: 'middle' });
      k.flash(at(120), 0.9);
      var hm = head(120.2, ['One platform.', '*Every room.*'], 123.5, { cls: 'st-h2 st-h2-l', x: 180, y: 368, lh: 30, anchor: 'middle' });
      k.shine(hm.items[1], at(121.2), 1);
      head(121, ['Double-tap to like · Swipe up for the next project'], 123.5, { cls: 'st-s', x: 180, y: 428, lh: 16, anchor: 'middle' });
    }
  });
})();
