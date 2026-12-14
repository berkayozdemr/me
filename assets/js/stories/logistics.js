/* The AI logistics platform's explainer (see story.js). 124 beats, 74.4 seconds, on the score from
   100.8 s: the problem over its quiet build, the drop on "So I fixed the clocks" (115.2 s in the
   score), and the cuts after it on its bars (a bar every 4 beats, the big hits every 8).

     0  cover          the particles spell what it does: nine sources in, one model out
     8  the problem    nine sources, each its own kind of window; some print the port's own clock
                       with no time zone on it, and it was saved as if it were UTC (two clocks)
    24  the fix        on the drop: the globe, every port on its own time zone; the port table
    32  an example     the two clocks again, the second put right; then one sailing from the side:
                       where each date is from, a stop that is not the arrival, one code per port
    48  the hard part  nine scrapers; each a different door; two guarded; they change unannounced
    64  the proof      the shipments checked against a carrier's own website; the tests
    72  in production  the globe and its routes: what runs every day
    80  the stack      every tool, as chips
    84  how it works   the particles draw the system, and one request runs through it, part by part
   100  where it goes  every finished sailing, kept for the ETA AI
   108  my part        what of it is Berkay's
   116  end            back to the cover

   Every number is the product's own, from its repository (December 2026): the scraper list, the
   generated port table, the test files, and the live comparisons its commits record. The clock
   example (Mundra) is the one its own documentation uses; the stop taken for an arrival is a real
   case, shown without its shipment. The project is under NDA: no company, customer, carrier or
   vendor is named here, and no shipment or container number is shown. */
(function () {
  'use strict';
  var Story = window.Story;
  if (!Story) return;

  // what kind each of the nine sources is, window by window (Shapes.doors draws them in this order)
  var TYPE = ['API', 'WEB PAGE', 'API', 'API', 'API', 'WEB PAGE', 'WEB PAGE', 'TRACKING', 'TRACKING'];
  // Totals from the live system, when there are any to show: { asOf: '14 DEC 2026', rows: [[label, n], ...] }.
  // None are shown until they have been read from it.
  var LIVE = null;
  // the example's clock: 23:10 at the port, which is 17:40 UTC (India is five and a half hours ahead)
  var K = 23 + 10 / 60, UTC = K - 5.5;
  // the system, as particles: [x, y, kind, step, name]; kinds 0 card, 1 orb, 2 hexagon, 3 database.
  // The link back from the carrier lights up with the step after it (its answer comes back).
  var ARCH = {
    seed: 457, sy: 1, gh: 1.1, box: [0.66, 0.74],
    nodes: [
      [0.36, 0.62, 0, 1, 'Request'], [-0.4, 0.2, 1, 4, 'Carrier'], [0, 0.34, 2, 2, 'Queue'],
      [0, 0.06, 2, 3, 'Scraper'], [-0.36, -0.22, 0, 5, 'One model'], [0.36, -0.22, 3, 6, 'Port table'],
      [0, -0.52, 3, 7, 'Sailings']
    ],
    edges: [[0, 2], [2, 3], [3, 1], [1, 3], [3, 4], [4, 5], [5, 6]],
    bend: [0.14, 0, 0.3, 0.3, -0.14, 0.14, 0.14],
    estep: [null, null, null, 5, null, null, null]
  };
  function num(lines, seed) {
    return function (N, Shapes, FONT) { return Shapes.text(N, lines, FONT, seed, { px: 220, edge: 0.32, stretch: 'expanded' }); };
  }
  function int(v) { return Math.round(v).toLocaleString('en-US'); }
  function lin(x) { return x; }
  function hhmm(h) { var m = ((Math.round(h * 60) % 1440) + 1440) % 1440; return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + (m % 60)).slice(-2); }
  // the second clock: it shows the port's time as if it were UTC, and is then turned back to the true time
  function utcAt(keys, t, B) { return keys([[33.2 * B, K], [35 * B, UTC]], t); }
  // the sailing: where the ship is (1 the port of loading, 2 the stop on the way, 3 the port of discharge)
  function shipAt(keys, t, B) { return keys([[38.5 * B, 1], [41.3 * B, 2], [43.8 * B, 2], [45.8 * B, 3]], t); }

  Story.define('logistics', {
    word: ['9 IN 1'],
    music: 100.8,
    shapes: {
      word: { reg: [180, 262, 152, 70] },
      doors: { gen: function (N, S) { return S.doors(N); }, fx: 54, reg: [164, 322, 132, 112], sway: 0.02 },
      clocks: { gen: function (N, S) { return S.clocks(N); }, fx: 55, reg: [164, 326, 132, 90], sway: 0.015 },
      // (the standard reel's globe, with this story's effect; it faces the Indian Ocean when uStory.x is K)
      globe: { layer: 3, fx: 56, reg: [168, 332, 118, 118], tilt: [3.27, 0.32], sway: 0.2 },
      sail: { gen: function (N, S) { return S.sail(N); }, fx: 57, reg: [164, 336, 134, 67], sway: 0.012 },
      n9: { gen: num(['9'], 97), fx: 1, reg: [170, 252, 124, 74] },
      n177: { gen: num(['177'], 98), fx: 1, reg: [170, 252, 124, 74] },
      n1000: { gen: num(['1,000+'], 99), fx: 1, reg: [168, 252, 132, 66] },
      arch: { gen: function (N, S) { return S.pipe(N, ARCH); }, fx: 15, reg: [172, 330, 132, 176], box: ARCH.box, sway: 0.012, gain: 1.3 }
    },

    // the particles' film and the sounds, in beats
    plan: function (k) {
      k.seg(0, 3, 'scatter', 'word', 1);
      k.ev(0, 'whoosh', 0.5); k.ev(3, 'impact', 0.45, true); k.ev(7.3, 'whoosh', 0.4);
      // the problem: the nine windows open; the port's clock; saved as if it were UTC; nobody knew
      k.seg(8, 2.5, 'word', 'doors', 0); k.ev(8, 'impact', 0.5, true);
      for (var i = 0; i < 9; i++) k.ev(8.5 + i * 0.36, 'tick', 0.2, false, 1.1 + i * 0.05);
      k.ev(12, 'whoosh', 0.35);
      k.seg(16, 2, 'doors', 'clocks', 1); k.ev(15.6, 'whoosh', 0.45); k.ev(16, 'impact', 0.55, true);
      [16.8, 17.6, 18.4].forEach(function (b) { k.ev(b, 'tick', 0.34, false, 0.75); });
      [20, 21, 22, 23].forEach(function (b, j) { k.ev(b, 'impact', 0.45 + j * 0.08, true); });
      k.ev(21.25, 'riser', 0.75);
      // the drop: the globe, and the time zones sweep over it
      k.seg(24, 2.2, 'clocks', 'globe', 1); k.ev(24, 'impact', 1, true);
      for (var s = 0; s < 8; s++) k.ev(25 + s * 0.4, 'tick', 0.16, false, 1.1 + s * 0.08);
      k.ev(28, 'impact', 0.5, true);
      [28.5, 28.9, 29.3].forEach(function (b) { k.ev(b, 'tick', 0.3, false, 1.4); });
      // the example: the clock is turned back; then the sailing
      k.seg(32, 2, 'globe', 'clocks', 1); k.ev(31.5, 'whoosh', 0.45); k.ev(32, 'impact', 0.7, true);
      for (var c = 0; c < 6; c++) k.ev(33.3 + c * 0.3, 'tick', 0.3, false, 1.5 - c * 0.12);
      k.ev(35.1, 'tick', 0.5, false, 1.7);
      k.seg(36, 1.8, 'clocks', 'sail', 1); k.ev(35.6, 'whoosh', 0.4); k.ev(36, 'impact', 0.6, true);
      for (var x = 0; x < 8; x++) k.ev(36.8 + x * 0.19, 'tick', 0.22, false, 1.0 + x * 0.06);
      k.ev(38.5, 'whoosh', 0.3);
      k.ev(40, 'impact', 0.6, true); k.ev(42, 'tick', 0.45, false, 0.6); k.ev(43.5, 'tick', 0.45, false, 1.6); k.ev(43.8, 'whoosh', 0.3);
      k.ev(44, 'impact', 0.5, true); k.ev(45.8, 'tick', 0.45, false, 1.6);
      // the hard part: the number, then the nine windows again; the guards; the changes
      k.seg(48, 1.4, 'sail', 'n9', 1); k.ev(47.5, 'whoosh', 0.5); k.ev(48, 'impact', 0.85, true);
      k.seg(52, 2, 'n9', 'doors', 1); k.ev(51.6, 'whoosh', 0.45); k.ev(52, 'impact', 0.7, true);
      for (var v = 0; v < 9; v++) k.ev(52.7 + v * 0.22, 'tick', 0.16, false, 1.2 + (v % 3) * 0.15);
      k.ev(56, 'impact', 0.6, true); k.ev(56.7, 'tick', 0.42, false, 0.6);
      [57.4, 58.1, 58.8].forEach(function (b) { k.ev(b, 'tick', 0.34, false, 1.3); });
      k.ev(60, 'impact', 0.55, true);
      for (var g = 0; g < 9; g++) k.ev(60.5 + g * 0.3, 'tick', 0.2, false, 0.8 + (g % 3) * 0.2);
      // the proof, one number a bar
      k.seg(64, 1.4, 'doors', 'n177', 1); k.ev(63.5, 'whoosh', 0.5); k.ev(64, 'impact', 0.85, true);
      k.seg(68, 1.4, 'n177', 'n1000', 2); k.ev(67.5, 'whoosh', 0.35); k.ev(68, 'impact', 0.7, true);
      // in production: the globe and its routes
      k.seg(72, 2, 'n1000', 'globe', 1); k.ev(71.5, 'whoosh', 0.4); k.ev(72, 'impact', 0.85, true);
      k.ev(76, 'impact', 0.5, true); [76.6, 77.2, 77.8].forEach(function (b) { k.ev(b, 'tick', 0.32, false, 1.4); });
      // the stack
      k.seg(80, 1.6, 'globe', 'scatter', 1); k.ev(79.5, 'whoosh', 0.5); k.ev(80, 'impact', 0.5, true);
      [80.6, 81.2, 81.8, 82.4].forEach(function (b) { k.ev(b, 'tick', 0.3, false, 1.6); });
      // how it works: the system, and one request through it
      k.seg(83.5, 2.5, 'scatter', 'arch', 2); k.ev(83.4, 'whoosh', 0.6); k.ev(84, 'impact', 0.85, true);
      [86, 88, 90, 92, 94, 96, 98].forEach(function (b) { k.ev(b, 'tick', 0.5, false, 1.1); k.ev(b - 0.2, 'whoosh', 0.18); });
      // where it is going: the globe again
      k.seg(100, 2, 'arch', 'globe', 1); k.ev(99.6, 'whoosh', 0.5); k.ev(100, 'impact', 0.7, true);
      k.ev(104, 'impact', 0.55, true);
      // my part: its time zones come back
      k.ev(107.6, 'whoosh', 0.5); k.ev(108, 'impact', 0.7, true);
      k.ev(112, 'impact', 0.5, true); k.ev(112.3, 'riser', 0.45);
      // and back to the cover
      k.seg(116, 3, 'globe', 'word', 1); k.ev(116, 'whoosh', 0.55); k.ev(117.25, 'riser', 0.6); k.ev(120, 'impact', 1, true);
      return 124;
    },

    // the particles' values at time t. (One set of values serves the picture that leaves and the one
    // that comes, so each scene's are chosen to read the same to both: see engine.js, fx 54-57.)
    fx: function (t, o, h) {
      var B = h.B, b = t / B, keys = h.keys, u = o.u;
      if (b < 16) {
        // the windows open, one after another, and start to answer
        u[0] = keys([[8.3 * B, 0], [11.6 * B, 9]], t, lin);
        u[1] = keys([[10.4 * B, 0], [12.4 * B, 1]], t);
      } else if (b < 24) {
        // two clocks: the port's, and the one that was saved. Both say 23:10 (the second in red), and the
        // time is copied straight across
        u[0] = K; u[1] = K;
        u[3] = keys([[17 * B, 0], [17.8 * B, 1], [23 * B, 1], [23.7 * B, 0]], t);
      } else if (b < 32) {
        // the globe: its time zones sweep in
        u[0] = K; u[1] = K;
        u[3] = keys([[25 * B, 0], [28.4 * B, 1]], t, lin);
      } else if (b < 36) {
        // the clocks again: the second is turned back to the true time, and is right
        u[0] = K; u[1] = utcAt(keys, t, B);
        u[2] = keys([[34.6 * B, 0], [35.2 * B, 1]], t); u[3] = 1;
      } else if (b < 49.6) {
        // one sailing: the boxes come aboard; to the stop on the way, which is taken for the arrival
        // and put right; on to the port of discharge
        u[0] = K; u[1] = UTC;
        u[2] = shipAt(keys, t, B);
        u[3] = keys([[36.6 * B, 1], [38.3 * B, 2], [41.6 * B, 2], [42.1 * B, 3], [43 * B, 3], [43.6 * B, 4]], t);
      } else if (b < 66) {
        // the nine windows again, all open: the guards come up on two of them; then what they show changes
        u[0] = 9; u[1] = 1;
        u[2] = keys([[56.3 * B, 0], [57.1 * B, 1], [59.5 * B, 1], [60.1 * B, 0]], t);
        u[3] = b < 60.3 ? 0 : keys([[60.3 * B, 1.0001], [63.2 * B, 2]], t, lin);
      } else {
        // the globe: its routes, turning slowly; for "my part" its time zones come back
        u[0] = K + Math.max(0, t - 72 * B) * 0.1;
        u[3] = b < 108 ? 2 : keys([[108.3 * B, 2], [110 * B, 1]], t);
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
      [24, 48, 84, 120].forEach(function (x) { var a = t - x * B; if (a >= 0 && a < 3) o.streak = Math.max(o.streak, 1.4 * Math.exp(-a * 1.8)); });
      // the system lights up one step at a time as one request goes through it
      var pv = 0;
      if (b >= 84) [86, 88, 90, 92, 94, 96, 98].forEach(function (x, i) { if (b >= x) pv = i + h.inOut((t - x * B) / 0.55); });
      o.pipe = pv;
      // the camera
      var cam = [180, 320, 1, 0];
      if (b < 8) cam[2] = keys([[0, 1], [8 * B, 0.92]], t, h.smooth);
      else if (b < 16) cam[2] = keys([[8 * B, 1.1], [16 * B, 0.97]], t, h.smooth);
      else if (b < 24) cam[2] = keys([[16 * B, 1.08], [19.6 * B, 0.98], [23.4 * B, 0.9]], t, h.smooth);
      else if (b < 32) cam[2] = keys([[24 * B, 1.12], [31.6 * B, 0.98]], t, h.smooth);
      else if (b < 36) cam[2] = keys([[32 * B, 1.06], [36 * B, 0.96]], t, h.smooth);
      else if (b < 48) {
        // (with the ship, a little ahead of it; out to the whole route at the end)
        var zi = keys([[36 * B, 0], [37.4 * B, 1], [46.2 * B, 1], [47.7 * B, 0]], t);
        var shipX = 164 + 134 * 0.66 * (u[2] - 2);
        cam[0] = h.lerp(180, shipX + 26, zi); cam[1] = h.lerp(320, 334, zi); cam[2] = h.lerp(0.98, 0.6, zi);
      }
      else if (b < 52) cam[2] = keys([[48 * B, 1.08], [52 * B, 0.98]], t, h.smooth);
      else if (b < 64) {
        // (towards the two guarded windows while their guards are up)
        var zg = keys([[56 * B, 0], [57.2 * B, 1], [59.4 * B, 1], [60.2 * B, 0]], t);
        var nb1 = 52 + Math.floor((b - 52) / 4) * 4, dz = keys([[nb1 * B, 1.06], [(nb1 + 4) * B, 0.98]], t, h.smooth);
        cam[0] = h.lerp(180, 192, zg); cam[1] = h.lerp(320, 322, zg); cam[2] = h.lerp(dz, 0.95, zg);
      }
      else if (b < 80) { var nb = 64 + Math.floor((b - 64) / 4) * 4; cam[2] = keys([[nb * B, 1.08], [(nb + 4) * B, 0.98]], t, h.smooth); }
      else if (b < 86) cam[2] = b < 84 ? 1 : keys([[84 * B, 1.06], [86 * B, 1]], t, h.smooth);
      else if (b < 100) {
        // on each part as the request reaches it (each move takes 0.7 s from its step); out to the
        // whole system for the last step
        var P = [[86, 222, 216, 0.68], [88, 172, 272, 0.68], [90, 172, 326, 0.68], [92, 128, 300, 0.7], [94, 122, 366, 0.7], [96, 222, 384, 0.68], [98, 180, 320, 1]];
        var K0 = [], K1 = [], K2 = [];
        P.forEach(function (q) { K0.push([q[0] * B, q[1]]); K1.push([q[0] * B, q[2]]); K2.push([q[0] * B, q[3]]); });
        var shift = function (KK) { var out = []; KK.forEach(function (p2, i) { if (i) out.push([p2[0], KK[i - 1][1]]); out.push([p2[0] + 0.7, p2[1]]); }); return out; };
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
      if (b >= 36 && b < 48) ck = h.clamp((b - 36.6) / 0.8, 0, 1) * h.clamp((47.6 - b) / 0.6, 0, 1);
      else if (b >= 86 && b < 98.8) ck = h.clamp((b - 86) / 0.6, 0, 1) * h.clamp((98.8 - b) / 0.6, 0, 1);
      if (ck > 0) o.clear = b < 80 ? [180, 121.6, 192, 51.2, ck] : [180, 40, 192, 133, ck * 1.12];
    },

    // the drawing
    build: function (k) {
      var B = k.B, at = function (b) { return b * B; }, root = k.root, api = k.api, gl = api.gl;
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
      // (fade: a centred label that fades out as it nears either side of the frame, for a picture the camera moves over)
      function pin(el, kind, x, y, dx, dy, from, to, fade) { pinned.push({ el: el, kind: kind, x: x, y: y, dx: dx, dy: dy, from: from, to: to, fade: fade }); }
      var pp = [0, 0, 1];
      k.each(function (t) {
        for (var i = 0; i < pinned.length; i++) {
          var q = pinned[i];
          if (t < q.from || t > q.to) continue;
          api.project(q.kind, q.x, q.y, pp, 0);
          q.el.setAttribute('transform', 'translate(' + (pp[0] + q.dx).toFixed(1) + ' ' + (pp[1] + q.dy).toFixed(1) + ')');
          if (q.fade) {
            if (!q.w) q.w = Math.max.apply(null, [].slice.call(q.el.querySelectorAll('text')).map(function (tx) { return k.width(tx); })) || 60;
            var op = k.clamp((pp[0] + q.dx - q.w / 2 - 6) / 16, 0, 1) * k.clamp((306 - pp[0] - q.dx - q.w / 2) / 16, 0, 1);
            if (q.op !== op) { q.el.style.opacity = op; q.op = op; }
          }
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
      // HUD rows that come in one after another: [label, value, class]
      function rows(parent, y0, list, b0, step) {
        list.forEach(function (q, i) {
          var g = k.g(parent);
          row(g, y0 + i * 18, q[0], q[2]).textContent = q[1];
          k.tl.set(g, { opacity: 0 }, 0); k.inn(g, at(b0 + i * (step == null ? 0.5 : step)), { x: -6, dur: 0.4 });
        });
      }
      // the two clocks' labels: a name and the time each shows (b: a function of t for a time that moves)
      var CL = window.Shapes.clocksLayout;
      function clockLabels(b0, b1, names, times, cls) {
        var sc = k.scene(at(b0), at(b1));
        return [0, 1].map(function (i) {
          var g = k.g(sc), gi = k.g(g);
          k.text(gi, 0, 0, names[i], 'st-m st-tiny st-dim', { 'text-anchor': 'middle' });
          var tx = k.text(gi, 0, 15, times[i], 'st-lab ' + cls[i], { 'text-anchor': 'middle' });
          pin(g, 'clocks', CL.x[i], CL.y - CL.r - 0.05, 0, 14, at(b0), at(b1));
          k.tl.set(gi, { opacity: 0 }, 0); k.inn(gi, at(b0 + 0.9 + i * 0.3), { y: 5, dur: 0.5 });
          k.out(gi, at(b1 - 0.5), { dur: 0.3 });
          return tx;
        });
      }

      /* ---------- 0: the cover ---------- */
      kicker(0.3, 'CASE 04', 'Stealth startup · 2026', 7.4);
      if (!gl) head(0.4, ['9 IN 1'], 7.4, { cls: 'st-name', x: 180, y: 268, lh: 54, anchor: 'middle' });
      var cs = head(3.2, ['Container tracking,', '*on times you can trust.*'], 7.3, { cls: 'st-sub', x: 180, y: 372, lh: 24, anchor: 'middle' });
      k.shine(cs.items[1], at(4.4), 1.1);

      /* ---------- 8: the problem ---------- */
      kicker(8, '01', 'The problem', 23.5);
      head(8, ['Every carrier', '*has its own way.*'], 11.6);
      head(8.3, ['Seven ocean carriers and two tracking services.'], 11.6, { cls: 'st-s', y: 186, lh: 16 });
      var own = k.scene(at(8.6), at(12));
      k.text(own, 24, 462, 'EACH WITH ITS OWN', 'st-m st-dim');
      ['EVENT NAMES', 'PORT CODES', 'DATE FORMATS', 'CLOCK'].forEach(function (nm, i) {
        var tx = k.text(own, i % 2 ? 160 : 24, 484 + Math.floor(i / 2) * 17, nm, 'st-m ' + (i === 3 ? 'st-hot' : 'st-w'));
        k.inn(tx, at(9.2 + i * 0.5), { y: 5, dur: 0.4 });
      });
      k.out(own, at(11.7), { y: 6, dur: 0.3 });
      head(12, ['Some print', '_the port’s clock._'], 15.6);
      head(12.3, ['A time, with no time zone on it.'], 15.6, { cls: 'st-s', y: 186, lh: 16 });
      var sent = k.scene(at(12.4), at(16));
      k.text(sent, 24, 444, 'AN EXAMPLE: WHAT A CARRIER SENDS', 'st-m st-dim');
      rows(sent, 464, [['EVENT', 'VESSEL DEPARTED'], ['PORT', 'MUNDRA'], ['TIME', '28 AUG · 23:10'], ['TIME ZONE', 'NOT GIVEN', 'st-hot']], 12.7, 0.6);
      k.inn(sent, at(12.5), { y: 6, dur: 0.5 });
      k.out(sent, at(15.6), { y: 6, dur: 0.3 });
      head(16, ['It was saved', '_as if it were UTC._'], 19.6);
      head(16.3, ['Mundra is in India, five and a half hours ahead.'], 19.6, { cls: 'st-s', y: 186, lh: 16 });
      clockLabels(16, 24, ['THE PORT’S CLOCK', 'SAVED AS UTC'], ['23:10', '23:10'], ['st-w', 'st-hot']);
      var off = k.scene(at(16.4), at(20));
      rows(off, 470, [['SAVED AS', '23:10 UTC', 'st-hot'], ['THE TRUE TIME', '17:40 UTC'], ['OFF BY', '5 H 30 MIN', 'st-hot']], 16.8, 0.8);
      k.out(off, at(19.6), { y: 6, dur: 0.3 });
      var nb = head(20, ['Wrong ATDs,', '_and nobody knew._'], 23.4);
      head(20.3, ['ATD: the actual time a vessel departed.'], 23.4, { cls: 'st-s', y: 186, lh: 16 });
      k.glitch(nb.items[1], shakeAt, 0.45);
      k.glitch(nb.items[0], [at(20), at(22)], 0.3);
      var plan = k.scene(at(20.4), at(23.6));
      var pl = iconLine(plan, 484, 'alert', 'THE TEAM WAS PLANNING ON THOSE TIMES', 'st-hot', 'st-ico-hot');
      k.tl.set(pl, { opacity: 0 }, 0); k.inn(pl, at(20.8), { x: -6, dur: 0.4 });
      k.out(plan, at(23.3), { y: 6, dur: 0.3 });

      /* ---------- 24: the fix ---------- */
      k.flash(at(24), 1);
      kicker(24, '02', 'The fix', 31.6);
      var sb = head(24.15, ['So I fixed', '*the clocks.*'], 27.6, { cls: 'st-h st-xl', y: 126, lh: 42 });
      k.shine(sb.items[1], at(25), 1);
      head(25, ['Every port is read in its own time zone.'], 27.5, { cls: 'st-s', y: 196, lh: 16 });
      head(28, ['*14,996 ports,*', 'one table.'], 31.6);
      head(28.3, ['Built from three public lists of the world’s ports.'], 31.6, { cls: 'st-s', y: 186, lh: 16 });
      var tb = k.scene(at(28), at(32));
      [['PORT CODES', 14996, function (v) { return int(v); }], ['TIME ZONES', 334, function (v) { return int(v); }]].forEach(function (q, i) {
        var n = row(tb, 484 + i * 18, q[0]);
        k.count(n, at(28.3) + i * 0.2, 1, 0, q[1], q[2]);
      });
      row(tb, 520, 'ZONE RULES').textContent = 'TZDATA 2026C';
      k.inn(tb, at(28.2), { y: 6, dur: 0.5 });
      k.out(tb, at(31.6), { y: 6, dur: 0.3 });

      /* ---------- 32: an example ---------- */
      kicker(32, '03', 'An example', 47.6);
      head(32.1, ['Mundra, 23:10,', '*is 17:40 UTC.*'], 35.6);
      head(32.4, ['The port’s zone turns its clock into the real time.'], 35.6, { cls: 'st-s', y: 186, lh: 16 });
      var ct = clockLabels(32, 36, ['MUNDRA', 'UTC'], ['23:10', '23:10'], ['st-w', 'st-hot']);
      k.each(function (t) {
        if (t < at(32) || t > at(36)) return;
        var s = hhmm(utcAt(k.keys, t, B)), c = 'st-lab ' + (t < at(34.9) ? 'st-hot' : 'st-acc-t');
        if (ct[1].textContent !== s) ct[1].textContent = s;
        if (ct[1].getAttribute('class') !== c) ct[1].setAttribute('class', c);
      });
      var zn = k.scene(at(32.4), at(36));
      rows(zn, 470, [['PORT', 'MUNDRA · INMUN'], ['ZONE', 'ASIA/KOLKATA · UTC+5:30'], ['SAVED AS', '28 AUG · 17:40 UTC', 'st-acc-t']], 32.8, 0.9);
      k.out(zn, at(35.6), { y: 6, dur: 0.3 });
      // one sailing: its three ports, named for what they are
      var SL = window.Shapes.sailLayout, pt = k.scene(at(36.6), at(47.95));
      ['LOADING', 'A STOP ON THE WAY', 'DISCHARGE'].forEach(function (nm, i) {
        var g = k.g(pt), gi = k.g(g);
        k.text(gi, 0, 0, nm, 'st-m st-tiny st-w', { 'text-anchor': 'middle' });
        pin(g, 'sail', SL.x[i], SL.y - 0.33, 0, 8, at(36.6), at(48), true);
        k.tl.set(gi, { opacity: 0 }, 0); k.inn(gi, at(37.2 + i * 0.3), { y: 5, dur: 0.4 });
      });
      // (what the stop is taken for, and then what it is; and the arrival, at the last port)
      [[1, 'MARKED AS ARRIVED', 'st-hot', 42.1, 43.5], [1, 'ONLY A STOP', 'st-acc-t', 43.6, 45], [2, 'ARRIVED', 'st-acc-t', 45.9, 47.7]].forEach(function (q) {
        var g = k.g(pt), gi = k.g(g);
        k.text(gi, 0, 0, q[1], 'st-m st-tiny ' + q[2], { 'text-anchor': 'middle' });
        pin(g, 'sail', SL.x[q[0]], SL.y + SL.ring + 0.1, 0, 0, at(36.6), at(48), true);
        k.tl.set(gi, { opacity: 0 }, 0); k.inn(gi, at(q[3]), { y: 4, dur: 0.3 }); k.out(gi, at(q[4]), { dur: 0.25 });
      });
      head(36.1, ['Every date says', '*where it is from.*'], 39.6);
      head(36.4, ['A stand-in is never passed off as the real time.'], 39.6, { cls: 'st-s', y: 186, lh: 16 });
      var srcs = k.scene(at(36.4), at(40));
      k.text(srcs, 24, 462, 'A DEPARTURE TIME, TAKEN FROM', 'st-m st-dim');
      rows(srcs, 484, [['VESSEL DEPARTED', 'THE REAL TIME', 'st-acc-t'], ['CONTAINER LOADED', 'A STAND-IN', 'st-amber'], ['SCHEDULE DATE', 'A STAND-IN', 'st-amber']], 36.9, 0.6);
      k.inn(srcs, at(36.5), { y: 6, dur: 0.5 });
      k.out(srcs, at(39.6), { y: 6, dur: 0.3 });
      head(40, ['A stop on the way', '*is not the arrival.*'], 43.6);
      head(40.3, ['A real case, found in the data and fixed.'], 43.6, { cls: 'st-s', y: 186, lh: 16 });
      var stp = k.scene(at(40.4), at(44));
      rows(stp, 470, [['MARKED AS ARRIVED IN', 'SINGAPORE', 'st-hot'], ['REACHED HAMBURG', '54 DAYS LATER'], ['NOW', 'ONLY THE LAST PORT COUNTS', 'st-acc-t']], 41.4, 0.9);
      k.out(stp, at(43.6), { y: 6, dur: 0.3 });
      head(44, ['One port,', '*one code.*'], 47.6);
      head(44.3, ['Whichever carrier reports it.'], 47.6, { cls: 'st-s', y: 186, lh: 16 });
      var cd = k.scene(at(44.4), at(48));
      rows(cd, 470, [['A CODE SENT FOR HAMBURG', 'DEHBG'], ['IN THE UN’S LIST, THAT IS', 'HERZBERG', 'st-hot'], ['SAVED AS', 'DEHAM', 'st-acc-t']], 44.7, 0.7);
      k.out(cd, at(47.6), { y: 6, dur: 0.3 });

      /* ---------- 48: the hard part ---------- */
      k.flash(at(48), 0.85);
      kicker(48, '04', 'The hard part', 63.6);
      function result(b, big, label, sub) {
        var g = k.scene(at(b), at(b + 4) - 0.03);
        if (!gl) { var n = k.text(g, 180, 280, big, 'st-num', { 'text-anchor': 'middle' }); k.pop(n, at(b), '180 250', { from: 1.4, ease: 'expo.out' }); }
        head(b + 0.25, [].concat(label), b + 3.55, { parent: g, cls: 'st-h2', y: 362, lh: 25 });
        if (sub) head(b + 0.5, [sub], b + 3.6, { parent: g, cls: 'st-s', y: 384, lh: 16 });
        return g;
      }
      var r0 = result(48, '9', 'different scrapers', 'Not three interfaces. Nine, each built its own way.');
      rows(r0, 430, [['CARRIER APIS', '4'], ['CARRIER WEBSITES', '3'], ['TRACKING SERVICES', '2']], 48.9, 0.4);
      head(52.1, ['Each one,', '*a different door.*'], 55.6);
      head(52.4, ['An API with a login, a web page, a feed of JSON.'], 55.6, { cls: 'st-s', y: 186, lh: 16 });
      // what kind each window is, under it
      var DL = window.Shapes.doorsLayout, dn = k.scene(at(52.4), at(63.95));
      TYPE.forEach(function (nm, i) {
        var g = k.g(dn), gi = k.g(g);
        k.text(gi, 0, 0, nm, 'st-m st-tiny ' + (nm === 'TRACKING' ? 'st-acc-t' : 'st-w'), { 'text-anchor': 'middle' });
        pin(g, 'doors', DL.x[i % 3], DL.y[(i / 3) | 0] - DL.hh - 0.02, 0, 9, at(52.4), at(64));
        k.tl.set(gi, { opacity: 0 }, 0); k.inn(gi, at(52.9 + DL.order.indexOf(i) * 0.22), { y: -4, dur: 0.4 });
      });
      var alike = k.scene(at(52.6), at(56));
      k.text(alike, 24, 462, 'NO TWO ALIKE', 'st-m st-dim');
      rows(alike, 484, [['ANSWERS IN', 'JSON OR HTML'], ['TIMES ON', 'UTC OR THE PORT’S CLOCK'], ['PORTS AS', 'CODES, OR NAMES ONLY']], 53.2, 0.6);
      k.inn(alike, at(52.8), { y: 6, dur: 0.5 });
      k.out(alike, at(55.6), { y: 6, dur: 0.3 });
      head(56, ['Some doors', '_are guarded._'], 59.6);
      head(56.3, ['Two carriers sit behind a bot check.'], 59.6, { cls: 'st-s', y: 186, lh: 16 });
      var ways = k.scene(at(56.4), at(60));
      k.text(ways, 24, 462, 'THREE WAYS IN, TRIED IN ORDER', 'st-m st-dim');
      ['ONE PROXY SESSION PER SHIPMENT', 'PASS THE CHECK, IN THE SAME SESSION', 'A LAST-RESORT SERVICE'].forEach(function (s2, i) {
        var g = k.g(ways);
        k.text(g, 24, 484 + i * 17, String(i + 1), 'st-m st-acc-t');
        k.text(g, 40, 484 + i * 17, s2, 'st-m st-w');
        k.tl.set(g, { opacity: 0 }, 0); k.inn(g, at(57.4 + i * 0.7), { x: -6, dur: 0.4 });
      });
      k.out(ways, at(59.6), { y: 6, dur: 0.3 });
      head(60, ['And they change', '*without a word.*'], 63.6);
      head(60.3, ['Three changes caught in autumn 2026:'], 63.6, { cls: 'st-s', y: 186, lh: 16 });
      var chg = k.scene(at(60.4), at(64));
      ['AN API MOVED TO A NEW VERSION', '“NOT FOUND” BECAME AN ERROR CODE', 'A DATE LEFT THE PAGE AFTER UNLOADING'].forEach(function (s2, i) {
        var g = iconLine(chg, 472 + i * 19, 'alert', s2, 'st-w', 'st-ico-hot');
        k.tl.set(g, { opacity: 0 }, 0); k.inn(g, at(60.8 + i * 0.8), { x: -6, dur: 0.4 });
      });
      k.out(chg, at(63.6), { y: 6, dur: 0.3 });

      /* ---------- 64: the proof ---------- */
      kicker(64, '05', 'The proof', 71.6);
      var r1 = result(64, '177', 'real shipments, checked', 'Against the carrier’s own tracking website.');
      rows(r1, 430, [['RULES FOUND WRONG', '6'], ['FIXED', '6'], ['BUGS IN THE CODE', '0', 'st-acc-t']], 64.9, 0.4);
      var r2 = result(68, '1,000+', 'automated tests', 'Unit tests, live checks, and runs over the API.');
      rows(r2, 430, [['TEST FILES', '65'], ['AGAINST LIVE CARRIERS', '23'], ['END TO END, OVER THE API', '22']], 68.9, 0.4);

      /* ---------- 72: in production ---------- */
      kicker(72, '06', 'In production', 79.6);
      head(72.1, ['In use,', '*every day.*'], 75.6);
      head(72.4, ['Each shipment is checked again on a schedule.'], 75.6, { cls: 'st-s', y: 186, lh: 16 });
      var pr = k.scene(at(72.4), at(76));
      rows(pr, 484, [['RE-CHECKED', 'DAILY OR EVERY 3 DAYS'], ['HISTORY KEPT', '365 DAYS'], ['EACH CUSTOMER', 'ITS OWN DATA']], 72.8, 0.5);
      k.out(pr, at(75.6), { y: 6, dur: 0.3 });
      if (LIVE) {
        head(76, ['The numbers,', '*live.*'], 79.6);
        head(76.3, ['Totals from the running system, ' + LIVE.asOf + '.'], 79.6, { cls: 'st-s', y: 186, lh: 16 });
        var lv = k.scene(at(76.2), at(80));
        LIVE.rows.forEach(function (q, i) {
          var n = row(lv, 484 + i * 18, q[0]);
          k.count(n, at(76.4) + i * 0.2, 1.2, 0, q[1], function (v2) { return int(v2); });
        });
        k.inn(lv, at(76.3), { y: 6, dur: 0.5 });
        k.out(lv, at(79.6), { y: 6, dur: 0.3 });
      } else {
        head(76, ['A carrier is down?', '*A backup answers.*'], 79.6);
        head(76.3, ['Two tracking services stand behind the carriers.'], 79.6, { cls: 'st-s', y: 186, lh: 16 });
        var fbk = k.scene(at(76.4), at(80));
        ['THE CARRIER IS ASKED FIRST', 'NO ANSWER: A TRACKING SERVICE', 'A CARRIER’S OWN DATA ALWAYS WINS'].forEach(function (s2, i) {
          var g = iconLine(fbk, 472 + i * 19, 'check', s2, i === 2 ? 'st-acc-t' : 'st-w');
          k.tl.set(g, { opacity: 0 }, 0); k.inn(g, at(76.7 + i * 0.6), { x: -6, dur: 0.4 });
        });
        k.out(fbk, at(79.6), { y: 6, dur: 0.3 });
      }

      /* ---------- 80: the stack ---------- */
      kicker(80, '07', 'The stack', 83.8);
      head(80, ['Built with'], 83.4);
      var c1 = k.story.c1, c2 = k.story.c2;
      var stk = k.scene(at(80), at(84.2)), tools = ['TypeScript', 'Node.js', 'Fastify', 'BullMQ', 'Redis', 'TimescaleDB', 'Drizzle', 'Zod', 'Vitest', 'Playwright', 'Docker', 'GitLab CI'];
      var dotc = ['#38bdf8', '#34d399', '#94a3b8', '#f43f5e', '#f43f5e', '#fbbf24', '#a78bfa', '#38bdf8', '#34d399', '#34d399', '#38bdf8', c2 || c1];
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
      head(81.5, ['With its own time-zone rules, tzdata 2026c,', 'newer than the ones Node.js ships with.'], 83.4, { cls: 'st-s', y: sy + 40, lh: 16, stagger: 0.06 });

      /* ---------- 84: how it works, one request through it ---------- */
      kicker(84, '08', 'How it works', 99.6);
      head(84, ['How it fits together.'], 85.8, { cls: 'st-h st-h-m', y: 122, lh: 30 });
      // [node, name, what, where the label goes (l left, R right, b below, r below and right-aligned), when it lights]
      var NODE = [
        [ARCH.nodes[0], 'Request', 'a container or B/L', 'r', 86], [ARCH.nodes[1], 'Carrier', 'API or website', 'b', 92],
        [ARCH.nodes[2], 'Queue', 'scheduled', 'R', 88], [ARCH.nodes[3], 'Scraper', 'one of nine', 'r', 90],
        [ARCH.nodes[4], 'One model', 'the same for all', 'b', 94], [ARCH.nodes[5], 'Port table', 'codes + time zones', 'r', 96],
        [ARCH.nodes[6], 'Sailings', 'one row each', 'r', 98]
      ];
      var arc = k.scene(at(84), at(100.4));
      NODE.forEach(function (n) {
        var g = k.g(arc), gi = k.g(g), side = n[3], anc = side === 'b' ? 'middle' : side === 'R' ? 'start' : 'end';
        k.text(gi, 0, 0, n[1], 'st-lab', { 'text-anchor': anc });
        var sub = k.text(gi, 0, 13, n[2], 'st-m st-dim st-tiny', { 'text-anchor': anc });
        // (once the camera is out on the whole system, the names alone, so that they do not crowd)
        k.tl.to(sub, { opacity: 0, duration: 0.4 }, at(98));
        pin(g, 'arch', n[0][0], n[0][1], 0, 0, at(84), at(100.4));
        g.__dx = side === 'l' ? -1 : side === 'R' ? 1 : 0; g.__rx = side === 'r' ? 1 : 0; g.__r = n[0][2] === 1 ? 0.13 : 0.105; g.__anc = anc;
        k.tl.set(gi, { opacity: 0 }, 0);
        k.inn(gi, at(n[4]) + 0.15, { dur: 0.6, x: side === 'l' ? 10 : side === 'R' ? -10 : 0, y: side === 'l' || side === 'R' ? 0 : -6 });
      });
      k.each(function (t) {
        if (t < at(84) || t > at(100.4)) return;
        [].slice.call(arc.children).forEach(function (g) {
          if (g.__dx == null) return;
          var tr = g.getAttribute('transform'); if (!tr) return;
          var mm = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(tr); if (!mm) return;
          api.project('arch', 0.1, 0, pp); var unit = pp[2];
          var x = +mm[1] + g.__dx * (g.__r * unit + 9) + g.__rx * g.__r * unit, y = +mm[2] + (g.__dx ? 4 : g.__r * unit + 14);
          g.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
        });
        // (during the run, a label that leaves the picture fades out: up into the step's headline,
        // down into the caption, or off either side)
        [].slice.call(arc.children).forEach(function (g) {
          var tr = g.getAttribute('transform'), mm = tr && /translate\(([-\d.]+) ([-\d.]+)\)/.exec(tr), op = 1;
          if (t >= at(86) && mm) {
            // (its width: of the name and what it is; of the name alone once that has gone)
            if (!g.__w) g.__w = [].slice.call(g.querySelectorAll('text')).map(function (tx) { return tx.getComputedTextLength(); });
            var x = +mm[1], y = +mm[2], w = t >= at(98.3) ? g.__w[0] : Math.max.apply(null, g.__w), lx = g.__anc === 'end' ? x - w : g.__anc === 'start' ? x : x - w / 2;
            op = k.clamp((y - 178) / 26, 0, 1) * k.clamp((500 - y - 13) / 20, 0, 1) * k.clamp((lx - 4) / 14, 0, 1) * k.clamp((296 - lx - w) / 14, 0, 1);
          }
          if (g.__op !== op) { g.style.opacity = op; g.__op = op; }
        });
      });
      var STEPS = [
        ['Request', 'A container or B/L number comes in.'], ['Queue', 'It is scheduled: daily, or every 3 days.'],
        ['Scraper', 'The carrier’s own scraper takes the job.'], ['Carrier', 'Its API or website answers, its own way.'],
        ['One model', 'Every answer is turned into one shape.'], ['Ports', 'Each port gets one code and its time zone.'],
        ['Sailing', 'A finished sailing is kept as one clean row.']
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
      // a ring that locks on to the part the request is in
      var NX = ARCH.nodes, ON = [0, 2, 3, 1, 4, 5, 6];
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
      kicker(100, '09', 'Where it’s going', 107.6);
      head(100.15, ['Every sailing, kept', '*for the ETA AI.*'], 103.6);
      head(100.5, ['One clean row for each finished sailing.'], 103.6, { cls: 'st-s', y: 186, lh: 16 });
      var eta = k.scene(at(100.4), at(104));
      k.text(eta, 24, 462, 'EACH ROW HOLDS', 'st-m st-dim');
      ['THE VESSEL AND ITS TWO PORTS', 'THE REAL DEPARTURE AND ARRIVAL', 'WHERE EACH DATE IS FROM'].forEach(function (s2, i) {
        var g = iconLine(eta, 484 + i * 17, 'check', s2, 'st-w');
        k.tl.set(g, { opacity: 0 }, 0); k.inn(g, at(100.9 + i * 0.6), { x: -6, dur: 0.4 });
      });
      k.out(eta, at(103.6), { y: 6, dur: 0.3 });
      head(104, ['Next: an ETA', '*learned from them.*'], 107.6);
      head(104.3, ['When will the container really arrive?'], 107.6, { cls: 'st-b', y: 190, lh: 18 });

      /* ---------- 108: my part ---------- */
      kicker(108, '10', 'My part', 115.6);
      head(108.15, ['Founding engineer.', '*My part: the data.*'], 111.6);
      head(108.5, ['In a small team, on the code that reads the carriers.'], 111.6, { cls: 'st-s', y: 186, lh: 16 });
      var mp = k.scene(at(108.4), at(112));
      ['THE ENGINES FOR THREE OF THE CARRIERS', 'THE WAY PAST THE BOT CHECKS', 'THE PORT AND TIME-ZONE TABLE', 'THE RECORD OF EVERY SAILING'].forEach(function (s2, i) {
        var g = iconLine(mp, 466 + i * 17, 'check', s2, 'st-w');
        k.tl.set(g, { opacity: 0 }, 0); k.inn(g, at(108.8 + i * 0.5), { x: -6, dur: 0.4 });
      });
      k.out(mp, at(111.6), { y: 6, dur: 0.3 });
      head(112, ['Checked against', '*the real world.*'], 115.6);
      head(112.4, ['The saved times, set beside a carrier’s own website.'], 115.6, { cls: 'st-s', y: 186, lh: 16 });
      var rw = k.scene(at(112.4), at(116));
      rows(rw, 484, [['ON THE TEAM SINCE', 'MAY 2026'], ['LIVE CHECK, 2 DEC 2026', '29 PORT TIMES'], ['THAT MATCH', '29', 'st-acc-t']], 112.8, 0.5);
      k.out(rw, at(115.6), { y: 6, dur: 0.3 });

      /* ---------- 116: the end ---------- */
      kicker(117.6, 'CASE 04', 'Stealth startup · 2026', 123.6);
      if (!gl) head(117.8, ['9 IN 1'], 123.6, { cls: 'st-name', x: 180, y: 268, lh: 54, anchor: 'middle' });
      k.flash(at(120), 0.9);
      var hm = head(120.2, ['Nine sources.', '*One clock.*'], 123.5, { cls: 'st-h2 st-h2-l', x: 180, y: 368, lh: 30, anchor: 'middle' });
      k.shine(hm.items[1], at(121.2), 1);
      head(121, ['Double-tap to like · Swipe up for the next project'], 123.5, { cls: 'st-s', x: 180, y: 428, lh: 16, anchor: 'middle' });
    }
  });
})();
