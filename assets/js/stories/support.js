/* The Support copilot explainer (see story.js). 116 beats, 69.6 seconds, on the score from 4.8 s:
   the problem over its quiet build, the drop on "So I built a copilot" (19.2 s in the score), and
   the cuts after it on its bars (a bar every 4 beats from the drop, the big hits every 8).

     0  cover          the particles spell the name
     8  the problem    the support inbox, and it never ends: too many emails, too little time to
                       read, understand and debug them, most of them leading nowhere (they grey
                       out), and a team of four engineers dealing with them (amber, then red)
    24  the copilot    on the drop: a scan runs down the inbox, and every email is read
    32  investigation  one email, and what it is checked against: the source code, the logs and
                       the past tickets; what matches lights up; an error that comes and goes (the
                       logs alone, blinking); then a cause and a fix, back up to the email
    48  the answer     the reply: rough notes, rewritten line by line in corporate language
    56  the board      every email gets an owner: one crosses the board to Done
    64  the hard part  compliance: nothing may leave (a way out to a cloud, in red); so the model
                       runs on-prem (a wall closes round it, and the way out is crossed)
    72  the result     the four engineers, back on development; nothing sent outside
    80  the stack      every tool, as chips
    84  how it works   the particles draw the system, and one email runs through it, part by part
   100  my part        end to end; the inbox again, every email read
   108  end            back to the name

   What it says is Berkay's own account (14 December 2026) and the project's page: the team of
   four engineers, what the copilot reads an email against, the mail sync every 10 minutes, the
   model on the company's own Ollama server. No customer's email, code or figure is shown: the
   emails, the code, the logs and the tickets in the pictures are drawings, not data. */
(function () {
  'use strict';
  var Story = window.Story;
  if (!Story) return;

  // the system, as particles: [x, y, kind, step, name]; kinds 0 card, 1 orb, 2 hexagon,
  // 3 database, 4 person, 5 chart. Steps light up in order (the run's steps). The last two links
  // light up last: the reply, back to the model to be rewritten, and then out through the sync.
  // The line round it all lights with the last step: all of it runs inside the company.
  var ARCH = {
    seed: 455, sy: 1, gh: 1.1, box: [0.66, 0.8], fence: 7,
    nodes: [
      [0, 0.62, 0, 1, 'Mail server'], [0, 0.34, 2, 1, 'Python sync'], [0, 0.06, 5, 2, 'Board'],
      [-0.36, -0.22, 3, 3, 'Code, logs, tickets'], [0.36, -0.22, 1, 4, 'Model'], [0, -0.52, 4, 5, 'Engineer']
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 4], [5, 0]],
    bend: [0, 0, 0.14, 0.14, 0.14, 0.3, -0.5],
    estep: [null, null, null, null, null, 6, 7]
  };
  function num(lines, seed) {
    return function (N, Shapes, FONT) { return Shapes.text(N, lines, FONT, seed, { px: 220, edge: 0.32, stretch: 'expanded' }); };
  }
  function lin(x) { return x; }

  Story.define('support', {
    word: ['SUPPORT', 'COPILOT'],
    music: 4.8,
    shapes: {
      word: { reg: [180, 262, 152, 70] },
      inbox: { gen: function (N, S) { return S.inbox(N); }, fx: 60, reg: [164, 322, 118, 128], sway: 0.02, gain: 1.2 },
      probe: { gen: function (N, S) { return S.probe(N); }, fx: 61, reg: [164, 326, 132, 130], sway: 0.015 },
      reply: { gen: function (N, S) { return S.reply(N); }, fx: 63, reg: [164, 326, 110, 124], sway: 0.03 },
      board: { layer: 14, fx: 62, reg: [164, 330, 134, 100], box: [0.98, 0.7], sway: 0.02 },
      onprem: { gen: function (N, S) { return S.onprem(N); }, fx: 64, reg: [164, 336, 128, 134], sway: 0.012 },
      n4: { gen: num(['4'], 95), fx: 1, reg: [170, 252, 124, 78] },
      n0: { gen: num(['0'], 96), fx: 1, reg: [170, 252, 124, 78] },
      arch: { gen: function (N, S) { return S.pipe(N, ARCH); }, fx: 15, reg: [172, 330, 132, 176], box: ARCH.box, sway: 0.012, gain: 1.3 }
    },

    // the particles' film and the sounds, in beats
    plan: function (k) {
      k.seg(0, 3, 'scatter', 'word', 1);
      k.ev(0, 'whoosh', 0.5); k.ev(3, 'impact', 0.45, true); k.ev(7.3, 'whoosh', 0.4);
      // the problem: the inbox; an email, and another; they lead nowhere; four engineers on mail
      k.seg(8, 2.5, 'word', 'inbox', 0); k.ev(8, 'impact', 0.5, true);
      for (var i = 0; i < 7; i++) k.ev(9 + i * 0.4, 'tick', 0.2, false, 1.2 + i * 0.05);
      k.ev(12, 'whoosh', 0.35);
      [12.6, 13.4, 14.2].forEach(function (b) { k.ev(b, 'tick', 0.32, false, 1.0); });
      k.ev(16, 'whoosh', 0.45);
      [16.6, 17.2, 17.8, 18.4].forEach(function (b) { k.ev(b, 'tick', 0.3, false, 0.7); });
      [20, 21, 22, 23].forEach(function (b, j) { k.ev(b, 'impact', 0.45 + j * 0.08, true); });
      k.ev(21.25, 'riser', 0.75);
      // the drop: the copilot reads the inbox, top to bottom
      k.ev(24, 'impact', 1, true);
      for (var s = 0; s < 9; s++) k.ev(24.5 + s * 0.34, 'tick', 0.16, false, 1.1 + s * 0.07);
      k.ev(28, 'impact', 0.5, true);
      [28.6, 29.1, 29.6].forEach(function (b) { k.ev(b, 'tick', 0.3, false, 1.4); });
      // the investigation: three sources; what matches; an error that comes and goes; the finding
      k.seg(32, 1.5, 'inbox', 'probe', 1); k.ev(31.5, 'whoosh', 0.45); k.ev(32, 'impact', 0.7, true);
      [33.4, 34, 34.6].forEach(function (b, j) { k.ev(b, 'tick', 0.36, false, 1.0 + j * 0.15); });
      k.ev(36, 'impact', 0.5, true);
      [36.9, 37.7, 38.5].forEach(function (b) { k.ev(b, 'tick', 0.34, false, 1.5); });
      k.ev(40, 'impact', 0.6, true);
      [40.8, 41.3, 42.1, 42.5, 43.2].forEach(function (b) { k.ev(b, 'tick', 0.26, false, 0.65); });
      k.ev(44, 'impact', 0.55, true); k.ev(44.3, 'whoosh', 0.3);
      [44.9, 45.5, 46.1].forEach(function (b) { k.ev(b, 'tick', 0.36, false, 1.3); });
      // the reply
      k.seg(48, 1.6, 'probe', 'reply', 1); k.ev(47.6, 'whoosh', 0.45); k.ev(48, 'impact', 0.8, true);
      for (var w = 0; w < 6; w++) k.ev(50.5 + w * 0.36, 'tick', 0.18, false, 1.3 + w * 0.06);
      k.ev(52, 'impact', 0.5, true); k.ev(53.1, 'tick', 0.45, false, 1.6); k.ev(54.4, 'whoosh', 0.45);
      // the board
      k.seg(56, 1.5, 'reply', 'board', 1); k.ev(55.6, 'whoosh', 0.5); k.ev(56, 'impact', 0.9, true);
      k.ev(58.8, 'tick', 0.4, false, 1.2); k.ev(60, 'impact', 0.55, true); k.ev(61.4, 'tick', 0.4, false, 1.4); k.ev(62.1, 'tick', 0.45, false, 1.7);
      // the hard part: the way out; the wall
      k.seg(64, 1.5, 'board', 'onprem', 1); k.ev(63.5, 'whoosh', 0.5); k.ev(64, 'impact', 0.85, true);
      [65, 65.8, 66.6].forEach(function (b) { k.ev(b, 'tick', 0.32, false, 0.7); });
      k.ev(67.2, 'riser', 0.4);
      k.ev(68, 'impact', 0.75, true); k.ev(68.2, 'whoosh', 0.4); k.ev(70.2, 'tick', 0.5, false, 0.6); k.ev(70.9, 'tick', 0.4, false, 1.5);
      // the result, one number a bar
      k.seg(72, 1.4, 'onprem', 'n4', 1); k.ev(71.5, 'whoosh', 0.4); k.ev(72, 'impact', 0.85, true);
      k.seg(76, 1.4, 'n4', 'n0', 2); k.ev(75.5, 'whoosh', 0.35); k.ev(76, 'impact', 0.7, true);
      // the stack
      k.seg(80, 1.6, 'n0', 'scatter', 1); k.ev(79.5, 'whoosh', 0.5); k.ev(80, 'impact', 0.5, true);
      [80.6, 81.1, 81.6, 82.1, 82.6].forEach(function (b) { k.ev(b, 'tick', 0.3, false, 1.6); });
      // how it works: the system, and one email through it
      k.seg(83.5, 2.5, 'scatter', 'arch', 2); k.ev(83.4, 'whoosh', 0.6); k.ev(84, 'impact', 0.85, true);
      [86, 88, 90, 92, 94, 96, 98].forEach(function (b) { k.ev(b, 'tick', 0.5, false, 1.1); k.ev(b - 0.2, 'whoosh', 0.18); });
      // my part: the inbox again, every email read
      k.seg(100, 2, 'arch', 'inbox', 1); k.ev(99.6, 'whoosh', 0.5); k.ev(100, 'impact', 0.7, true);
      k.ev(104, 'impact', 0.5, true); k.ev(104.3, 'riser', 0.45);
      [104.7, 105.2, 105.7, 106.2].forEach(function (b) { k.ev(b, 'tick', 0.3, false, 1.4); });
      // and back to the name
      k.seg(108, 3, 'inbox', 'word', 1); k.ev(108, 'whoosh', 0.55); k.ev(109.25, 'riser', 0.6); k.ev(112, 'impact', 1, true);
      return 116;
    },

    // the particles' values at time t
    fx: function (t, o, h) {
      var B = h.B, b = t / B, keys = h.keys;
      if (b < 32) {
        // the inbox: emails keep coming, faster and faster (uStory.x: how many so far); most lead nowhere
        // (y); the strain (w); then, on the drop, the copilot reads them (z), and they come at an even pace
        o.u[0] = keys([[8 * B, 0], [12 * B, 1.6], [16 * B, 4.2], [20 * B, 8], [24 * B, 13.4], [28 * B, 14.6], [32 * B, 15.4]], t, lin);
        o.u[1] = keys([[16.3 * B, 0], [18.2 * B, 1]], t);
        o.u[3] = keys([[19.6 * B, 0], [21.6 * B, 0.5], [23 * B, 1], [24 * B, 1], [25.5 * B, 0]], t);
        o.u[2] = keys([[24.15 * B, 0], [27.6 * B, 1]], t, lin);
      } else if (b < 48) {
        // one email: its three sources come in (x); the search (y); the logs alone, their error coming and
        // going (z); the finding (w)
        o.u[0] = keys([[33.1 * B, 0], [34.9 * B, 3]], t, lin);
        o.u[1] = keys([[36.2 * B, 0], [39.2 * B, 1]], t, lin);
        o.u[2] = keys([[40 * B, 0], [40.8 * B, 1], [43.3 * B, 1], [44 * B, 0]], t);
        o.u[3] = keys([[44.2 * B, 0], [45.4 * B, 1]], t);
      } else if (b < 56) {
        // the reply: rewritten (y), ticked (w), sent (z)
        o.u[1] = keys([[50.4 * B, 0], [52.6 * B, 1]], t, lin);
        o.u[3] = keys([[53 * B, 0], [53.6 * B, 1]], t);
        o.u[2] = keys([[54.4 * B, 0], [55.9 * B, 1]], t, lin);
      } else if (b < 64) {
        // the board: one email comes in, is read, is taken by an owner, is answered, is done (x)
        o.u[0] = keys([[56.3 * B, 0.02], [57.2 * B, 0.13], [58.8 * B, 0.35], [59.6 * B, 0.46], [61.3 * B, 0.68], [62.2 * B, 0.8], [64 * B, 0.88]], t, lin);
      } else if (b < 72) {
        // where the model runs: the wall closes (y), and the way out is crossed (z)
        o.u[1] = keys([[68.1 * B, 0], [70.1 * B, 1]], t);
        o.u[2] = keys([[70.1 * B, 0], [70.7 * B, 1]], t);
      } else if (b >= 99) {
        // the inbox again: every email read, at an even pace
        o.u[0] = 20 + (t - 100 * B) * 0.55; o.u[1] = 1; o.u[2] = 1;
      }
      // the strain: turbulence and colour fringes on every hit; darkness just before the drop
      var hits = [20, 21, 22, 23], ab = 0;
      hits.forEach(function (x) { var a = t - x * B; if (a >= 0) ab = Math.max(ab, Math.exp(-a * 5)); });
      if (b >= 20 && b < 24) { o.chaos = 0.08 + ab * 0.4; o.aberr = ab * 0.012; }
      o.bright = keys([[23.1 * B, 1], [23.75 * B, 0.2], [24 * B, 1.35], [25.5 * B, 1]], t);
      [24, 64, 84, 112].forEach(function (x) { var a = t - x * B; if (a >= 0 && a < 3) o.streak = Math.max(o.streak, 1.4 * Math.exp(-a * 1.8)); });
      // the system lights up one step at a time as one email goes through it
      var pv = 0;
      if (b >= 84) [86, 88, 90, 92, 94, 96, 98].forEach(function (x, i) { if (b >= x) pv = i + h.inOut((t - x * B) / 0.55); });
      o.pipe = pv;
      // the camera
      var cam = [180, 320, 1, 0];
      if (b < 8) cam[2] = keys([[0, 1], [8 * B, 0.92]], t, h.smooth);
      else if (b < 24) cam[2] = keys([[8 * B, 1.1], [19.6 * B, 0.98], [23.4 * B, 0.9]], t, h.smooth);
      else if (b < 32) cam[2] = keys([[24 * B, 1.12], [31.6 * B, 0.98]], t, h.smooth);
      else if (b < 48) {
        // (in on the logs while their error comes and goes, and back out)
        var zl = keys([[39.8 * B, 0], [41.2 * B, 1], [43.2 * B, 1], [44.4 * B, 0]], t);
        cam[0] = h.lerp(180, 166, zl); cam[1] = h.lerp(320, 372, zl);
        cam[2] = h.lerp(keys([[32 * B, 1.08], [40 * B, 0.97], [44 * B, 1.04], [48 * B, 0.96]], t, h.smooth), 0.66, zl);
        cam[3] = Math.sin(t * 0.4) * 0.04 * zl;
      }
      else if (b < 56) cam[2] = keys([[48 * B, 1.07], [56 * B, 0.95]], t, h.smooth);
      else if (b < 64) cam[2] = keys([[56 * B, 1.06], [64 * B, 0.95]], t, h.smooth);
      else if (b < 72) cam[2] = keys([[64 * B, 1.08], [68 * B, 0.99], [68 * B + 0.01, 1.05], [72 * B, 0.96]], t, h.smooth);
      else if (b < 80) { var nb = 72 + Math.floor((b - 72) / 4) * 4; cam[2] = keys([[nb * B, 1.08], [(nb + 4) * B, 0.98]], t, h.smooth); }
      else if (b < 86) cam[2] = b < 84 ? 1 : keys([[84 * B, 1.06], [86 * B, 1]], t, h.smooth);
      else if (b < 100) {
        // on each part as the email reaches it (each move takes 0.7 s from its step); out to the
        // whole system for the last step
        var P = [[86, 172, 252, 0.7], [88, 172, 322, 0.68], [90, 122, 384, 0.68], [92, 222, 384, 0.68], [94, 172, 440, 0.68], [96, 214, 404, 0.72], [98, 180, 320, 1]];
        var K0 = [], K1 = [], K2 = [];
        P.forEach(function (q) { K0.push([q[0] * B, q[1]]); K1.push([q[0] * B, q[2]]); K2.push([q[0] * B, q[3]]); });
        var shift = function (K) { var out = []; K.forEach(function (p2, i) { if (i) out.push([p2[0], K[i - 1][1]]); out.push([p2[0] + 0.7, p2[1]]); }); return out; };
        cam[0] = keys(shift(K0), t); cam[1] = keys(shift(K1), t); cam[2] = keys(shift(K2), t);
        cam[3] = Math.sin(t * 0.4) * 0.1 * (b < 98 ? 1 : 0);
        o.blur = b < 98 ? 0.006 : 0.002;
      }
      else if (b < 108) cam[2] = keys([[100 * B, 1.1], [108 * B, 0.94]], t, h.smooth);
      else cam[2] = keys([[110 * B, 1.02], [116 * B, 0.94]], t, h.smooth);
      o.cam = cam;
      // the headline's band, kept clear of particles while the camera is close
      var ck = 0;
      if (b >= 40 && b < 44.4) ck = h.clamp((b - 40.4) / 0.8, 0, 1) * h.clamp((44.2 - b) / 0.6, 0, 1);
      else if (b >= 86 && b < 98.8) ck = h.clamp((b - 86) / 0.6, 0, 1) * h.clamp((98.8 - b) / 0.6, 0, 1);
      // (up past the top of the frame, for the email above the logs on a tall phone; during the run,
      // harder too: the parts the camera has left behind would otherwise sit on the profile bar, and
      // the part the email is in is bright)
      if (ck > 0) o.clear = b < 80 ? [180, 50, 192, 150, ck] : [180, 40, 192, 133, ck * 1.12];
    },

    // the drawing
    build: function (k) {
      var B = k.B, at = function (b) { return b * B; }, root = k.root, api = k.api, gl = api.gl;
      var c1 = k.story.c1, c2 = k.story.c2, GREEN = '#34d399';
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
      // a name pinned to a point of a picture, coming in at b (anchor: start, middle or end)
      function tag(scene, kind, x, y, dx, dy, text, b, from, to, cls, anchor) {
        var g = k.g(scene), gi = k.g(g);
        k.text(gi, 0, 0, text, cls || 'st-m st-tiny st-w', { 'text-anchor': anchor || 'middle' });
        pin(g, kind, x, y, dx, dy, at(from), at(to));
        k.tl.set(gi, { opacity: 0 }, 0); k.inn(gi, at(b), { y: 4, dur: 0.4 });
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
      function iconLine(parent, y, icon, text, cls, icls) {
        var g = k.g(parent);
        k.icon(g, icon, 24, y - 10, 13, { class: 'st-ico ' + (icls || 'st-ico-acc') });
        k.text(g, 44, y, text, 'st-m ' + (cls || 'st-w'));
        return g;
      }
      // HUD lines that come in one after another: [icon, text, class, icon class], at the beats bs
      function list(scene, y0, dy, items, bs) {
        items.forEach(function (q, i) {
          var g = iconLine(scene, y0 + i * dy, q[0], q[1], q[2], q[3]);
          k.tl.set(g, { opacity: 0 }, 0); k.inn(g, at(bs[i]), { x: -6, dur: 0.4 });
        });
      }

      /* ---------- 0: the cover ---------- */
      kicker(0.3, 'CASE 06', 'Insurance · Sompo · 2023–26', 7.4);
      if (!gl) head(0.4, ['SUPPORT', 'COPILOT'], 7.4, { cls: 'st-name', x: 180, y: 240, lh: 54, anchor: 'middle' });
      var cs = head(3.2, ['Support emails,', '*debugged by AI.*'], 7.3, { cls: 'st-sub', x: 180, y: 372, lh: 24, anchor: 'middle' });
      k.shine(cs.items[1], at(4.4), 1.1);

      /* ---------- 8: the problem ---------- */
      kicker(8, '01', 'The problem', 23.5);
      head(8, ['Too many', '_support emails._'], 11.6);
      head(8.3, ['B2B customers write in, and every one wants an answer.'], 11.6, { cls: 'st-s', y: 186, lh: 16 });
      var IL = window.Shapes.inboxLayout, inb = k.scene(at(8.6), at(19.9));
      tag(inb, 'inbox', -IL.fhw + 0.04, IL.fy + IL.fhh, 0, -6, 'SUPPORT INBOX', 9.4, 8.6, 20, 'st-m st-tiny st-dim', 'start');
      k.out(inb, at(19.5), { dur: 0.3 });
      head(12, ['Too little time', '_to debug them._'], 15.6);
      head(12.3, ['Each one has to be read, understood and debugged.'], 15.6, { cls: 'st-s', y: 186, lh: 16 });
      var each = k.scene(at(12.2), at(16));
      k.text(each, 24, 464, 'FOR EVERY EMAIL', 'st-m st-dim');
      list(each, 484, 17, [['doc', 'READ IT', 'st-w', 'st-ico-w'], ['eye', 'UNDERSTAND IT', 'st-w', 'st-ico-w'], ['bolt', 'DEBUG IT', 'st-hot', 'st-ico-hot']], [12.6, 13.4, 14.2]);
      k.inn(each, at(12.3), { y: 6, dur: 0.4 });
      k.out(each, at(15.6), { y: 6, dur: 0.3 });
      head(16, ['Too much effort,', '_mostly for nothing._'], 19.6);
      head(16.3, ['Most emails led nowhere, and still took the work.'], 19.6, { cls: 'st-s', y: 186, lh: 16 });
      var now = k.scene(at(16.3), at(20));
      k.text(now, 24, 466, 'IN GREY', 'st-m st-dim');
      k.text(now, 288, 466, 'EMAILS THAT LED NOWHERE', 'st-m st-w', { 'text-anchor': 'end' });
      k.inn(now, at(17), { y: 6, dur: 0.5 });
      k.out(now, at(19.6), { y: 6, dur: 0.3 });
      var nb = head(20, ['4 engineers,', '_dealing with mail._'], 23.4);
      k.glitch(nb.items[1], shakeAt, 0.45);
      k.glitch(nb.items[0], [at(20), at(22)], 0.3);
      head(20.3, ['A whole team, on the support inbox.'], 23.4, { cls: 'st-s', y: 186, lh: 16 });

      /* ---------- 24: the copilot ---------- */
      k.flash(at(24), 1);
      kicker(24, '02', 'The copilot', 31.6);
      var sb = head(24.15, ['So I built', '*a copilot.*'], 27.6, { cls: 'st-h st-xl', y: 126, lh: 42 });
      k.shine(sb.items[1], at(25), 1);
      head(25, ['An AI that reads every support email first.'], 27.5, { cls: 'st-s', y: 196, lh: 16 });
      // what it does, as chips
      var pil = k.scene(at(24.6), at(27.9)), px = 24, py = 476;
      [['Reads', c1], ['Debugs', c2], ['Drafts the reply', '#38bdf8'], ['Tracks', GREEN]].forEach(function (q, i) {
        var ch = k.chip(pil, 0, 0, q[0], { dot: q[1] });
        if (px + ch.w > 288) { px = 24; py += 30; }
        ch.g.setAttribute('transform', 'translate(' + px + ' ' + py + ')');
        k.pop(ch.g, at(25.2) + i * 0.3 * B, (px + ch.w / 2) + ' ' + py);
        px += ch.w + 8;
      });
      k.out(pil, at(27.6), { y: 6, dur: 0.3 });
      head(28, ['*Every email,*', 'read and debugged.'], 31.6);
      head(28.3, ['Before an engineer has to open it.'], 31.6, { cls: 'st-s', y: 186, lh: 16 });
      var sync = k.scene(at(28), at(32));
      k.text(sync, 24, 462, 'THE MAIL SYNC, A PYTHON JOB', 'st-m st-dim');
      row(sync, 484, 'RUNS EVERY').textContent = '10 MINUTES';
      row(sync, 502, 'NEW EMAILS').textContent = 'PULLED IN';
      row(sync, 520, 'REPLIES WAITING').textContent = 'SENT OUT';
      k.inn(sync, at(28.3), { y: 6, dur: 0.5 });
      k.out(sync, at(31.5), { y: 6, dur: 0.3 });

      /* ---------- 32: the investigation ---------- */
      kicker(32, '03', 'The investigation', 47.6);
      head(32.1, ['One email,', '*three sources.*'], 35.6);
      head(32.4, ['It retrieves what matters for this email (RAG).'], 35.6, { cls: 'st-s', y: 186, lh: 16 });
      // the panels' names, in their top bands
      var PL = window.Shapes.probeLayout, pan = k.scene(at(32.6), at(47.9));
      ['CODE', 'LOGS', 'TICKETS'].forEach(function (nm, i) {
        var g = tag(pan, 'probe', PL.px[i], PL.py + PL.phh, 0, 10.5, nm, 33.5 + i * 0.6, 32.6, 48, 'st-m st-tiny st-w');
        if (i !== 1) { k.tl.to(g, { opacity: 0.25, duration: 0.4 }, at(40.2)); k.tl.to(g, { opacity: 1, duration: 0.4 }, at(43.6)); }
      });
      k.out(pan, at(47.5), { dur: 0.3 });
      var src = k.scene(at(32.6), at(36));
      k.text(src, 24, 464, 'WHAT IT READS THE EMAIL AGAINST', 'st-m st-dim');
      list(src, 484, 17, [['check', 'THE SOURCE CODE', 'st-w'], ['check', 'THE LOGS', 'st-w'], ['check', 'THE PAST TICKETS', 'st-w']], [33.4, 34, 34.6]);
      k.inn(src, at(32.8), { y: 6, dur: 0.4 });
      k.out(src, at(35.6), { y: 6, dur: 0.3 });
      head(36, ['It finds', '*what matches.*'], 39.6);
      head(36.3, ['The code, the log lines and the ticket that fit.'], 39.6, { cls: 'st-s', y: 186, lh: 16 });
      var mt = k.scene(at(36.3), at(40));
      row(mt, 484, 'IN THE CODE').textContent = 'WHAT HANDLES THE CASE';
      row(mt, 502, 'IN THE LOGS').textContent = 'THE SAME ERROR';
      row(mt, 520, 'IN THE TICKETS').textContent = 'ONE LIKE IT';
      [].slice.call(mt.children).forEach(function (e, i) { k.tl.set(e, { opacity: 0 }, 0); k.inn(e, at([36.9, 37.7, 38.5][Math.floor(i / 2)]), { y: 5, dur: 0.4 }); });
      k.out(mt, at(39.6), { y: 6, dur: 0.3 });
      head(40, ['Hardest of all:', '_intermittent errors._'], 43.6, { cls: 'st-h st-h-m', y: 118, lh: 31 });
      head(40.3, ['There one moment, gone the next.'], 43.6, { cls: 'st-s', y: 180, lh: 16 });
      var im = k.scene(at(40.4), at(44));
      list(im, 490, 18, [['alert', 'THE SAME ERROR, NOW AND THEN', 'st-hot', 'st-ico-hot'], ['eye', 'VERY CHALLENGING TO DEBUG', 'st-w', 'st-ico-w']], [40.9, 42.1]);
      k.out(im, at(43.6), { y: 6, dur: 0.3 });
      head(44, ['Then it suggests', '*a cause and a fix.*'], 47.6);
      head(44.3, ['For the engineer: where to look, and what to do.'], 47.6, { cls: 'st-s', y: 186, lh: 16 });
      var sg = k.scene(at(44.3), at(48));
      k.text(sg, 24, 464, 'WHAT THE ENGINEER GETS', 'st-m st-dim');
      list(sg, 484, 17, [['check', 'LIKELY CAUSES', 'st-w'], ['check', 'DEBUGGING STEPS', 'st-w'], ['check', 'A SOLUTION', 'st-acc-t']], [44.9, 45.5, 46.1]);
      k.inn(sg, at(44.5), { y: 6, dur: 0.4 });
      k.out(sg, at(47.6), { y: 6, dur: 0.3 });

      /* ---------- 48: the answer ---------- */
      kicker(48, '04', 'The answer', 55.6);
      head(48.1, ['The reply, in', '*corporate language.*'], 51.6, { cls: 'st-h st-h-m', y: 118, lh: 31 });
      head(48.4, ['Rough notes go in. A reply a customer can read comes out.'], 51.6, { cls: 'st-s', y: 180, lh: 16 });
      var rw = k.scene(at(48.4), at(56));
      var rv = row(rw, 484, 'THE DRAFT');
      k.each(function (t) {
        if (t < at(48.4) || t > at(56)) return;
        var s = t < at(50.4) ? 'ROUGH NOTES' : t < at(52.5) ? 'BEING REWRITTEN' : 'IN CORPORATE LANGUAGE';
        if (rv.textContent !== s) { rv.textContent = s; rv.setAttribute('class', 'st-m ' + (t < at(52.5) ? 'st-w' : 'st-acc-t')); }
      });
      list(rw, 503, 18, [['check', 'READY FOR THE ENGINEER', 'st-w'], ['check', 'SENT WITH THE NEXT MAIL SYNC', 'st-w']], [53.1, 54.5]);
      k.inn(rw, at(48.8), { y: 6, dur: 0.4 });
      k.out(rw, at(55.6), { y: 6, dur: 0.3 });
      head(52, ['A head start,', '*not a blank page.*'], 55.6);
      head(52.3, ['The engineer starts from an answer, and replies faster.'], 55.6, { cls: 'st-s', y: 186, lh: 16 });

      /* ---------- 56: the board ---------- */
      kicker(56, '05', 'The board', 63.6);
      head(56.1, ['Every email', '*gets an owner.*'], 59.6);
      head(56.4, ['On a board like Jira, with a status for each.'], 59.6, { cls: 'st-s', y: 186, lh: 16 });
      var cols = k.scene(at(56.6), at(63.9));
      ['INBOX', 'IN PROGRESS', 'DONE'].forEach(function (nm, i) { tag(cols, 'board', [-0.68, 0, 0.68][i], 0.7, 0, -7, nm, 57 + i * 0.25, 56.6, 64, 'st-m st-tiny st-w'); });
      k.out(cols, at(63.5), { dur: 0.3 });
      var bd = k.scene(at(56.6), at(60));
      var bs = row(bd, 490, 'THIS EMAIL');
      k.each(function (t) {
        if (t < at(56.6) || t > at(64)) return;
        var s = t < at(57.2) ? 'NEW' : t < at(58.8) ? 'READ BY THE COPILOT' : t < at(61.3) ? 'TAKEN BY AN OWNER' : t < at(62.1) ? 'ANSWERED' : 'DONE';
        [bs, bs2].forEach(function (e) { if (e && e.textContent !== s) e.textContent = s; });
      });
      k.inn(bd, at(56.9), { y: 6, dur: 0.4 });
      k.out(bd, at(59.6), { y: 6, dur: 0.3 });
      head(60, ['None missed.', '*None done twice.*'], 63.6);
      head(60.3, ['Reminders, and everyone sees who is on what.'], 63.6, { cls: 'st-s', y: 186, lh: 16 });
      var bd2 = k.scene(at(60), at(64));
      var bs2 = row(bd2, 490, 'THIS EMAIL', 'st-acc-t');
      list(bd2, 510, 18, [['bell', 'A REMINDER, SO NONE IS MISSED', 'st-w', 'st-ico-w']], [60.6]);
      k.inn(bd2, at(60.1), { dur: 0.3 });
      k.out(bd2, at(63.6), { y: 6, dur: 0.3 });

      /* ---------- 64: the hard part ---------- */
      k.flash(at(64), 0.85);
      kicker(64, '06', 'The hard part', 71.6);
      head(64.1, ['The hard part:', '_compliance._'], 67.6);
      head(64.4, ['Bringing AI into an insurance company is tricky.'], 67.6, { cls: 'st-s', y: 186, lh: 16 });
      var OL = window.Shapes.onpremLayout, op = k.scene(at(64.6), at(71.9));
      ['EMAILS', 'CODE', 'LOGS', 'TICKETS'].forEach(function (nm, i) { tag(op, 'onprem', OL.src[i][0], OL.src[i][1] - 0.1, 0, 11, nm, 65 + i * 0.2, 64.6, 72, 'st-m st-tiny st-w'); });
      tag(op, 'onprem', 0, OL.sy - 0.3, 0, 12, 'THE MODEL', 65.2, 64.6, 72, 'st-m st-tiny st-acc-t');
      var og = tag(op, 'onprem', OL.cloud[0] - 0.3, OL.cloud[1], 0, 3, 'OUTSIDE', 65.6, 64.6, 72, 'st-m st-tiny st-hot', 'end');
      k.tl.to(og, { opacity: 0.35, duration: 0.5 }, at(70.4));
      tag(op, 'onprem', -OL.whw + 0.05, OL.wy + OL.whh, 0, -6, 'THE COMPANY', 69.4, 64.6, 72, 'st-m st-tiny st-acc-t', 'start');
      k.out(op, at(71.5), { dur: 0.3 });
      var lv = k.scene(at(64.6), at(68));
      list(lv, 490, 18, [['x', 'A CUSTOMER’S EMAIL MAY NOT LEAVE', 'st-hot', 'st-ico-hot'], ['x', 'NEITHER MAY THE SOURCE CODE', 'st-hot', 'st-ico-hot']], [65, 65.8]);
      k.out(lv, at(67.6), { y: 6, dur: 0.3 });
      head(68, ['So the model runs', '*on-prem.*'], 71.6);
      head(68.3, ['On the company’s own Ollama server.'], 71.6, { cls: 'st-s', y: 186, lh: 16 });
      var ins = k.scene(at(68.4), at(72));
      list(ins, 490, 18, [['check', 'NO EMAIL LEAVES THE COMPANY', 'st-w'], ['check', 'NO CODE LEAVES THE COMPANY', 'st-w']], [70.2, 70.9]);
      k.out(ins, at(71.6), { y: 6, dur: 0.3 });

      /* ---------- 72: the result ---------- */
      kicker(72, '07', 'The result', 79.6);
      function result(b, big, label, sub) {
        var g = k.scene(at(b), at(b + 4) - 0.03);
        if (!gl) { var n = k.text(g, 180, 280, big, 'st-num', { 'text-anchor': 'middle' }); k.pop(n, at(b), '180 250', { from: 1.4, ease: 'expo.out' }); }
        head(b + 0.25, [].concat(label), b + 3.55, { parent: g, cls: 'st-h2', y: 362, lh: 25 });
        if (sub) head(b + 0.5, [].concat(sub), b + 3.6, { parent: g, cls: 'st-s', y: 384, lh: 16, stagger: 0.06 });
        return g;
      }
      var r1 = result(72, '4', 'engineers, back to building', ['The team that dealt with these emails', 'no longer has to.']);
      row(r1, 448, 'BEFORE').textContent = 'DEALING WITH SUPPORT EMAILS';
      row(r1, 466, 'NOW', 'st-acc-t').textContent = 'REVENUE-MAKING DEVELOPMENT';
      var r2 = result(76, '0', 'emails or code sent outside', 'Everything it reads stays inside the company.');
      row(r2, 430, 'THE MODEL').textContent = 'OLLAMA';
      row(r2, 448, 'HOSTED BY', 'st-acc-t').textContent = 'THE COMPANY ITSELF';

      /* ---------- 80: the stack ---------- */
      kicker(80, '08', 'The stack', 83.8);
      head(80, ['Built with'], 83.4);
      var stk = k.scene(at(80), at(84.2)), tools = ['React', '.NET', 'Python', 'Ollama', 'RAG'];
      var dotc = ['#38bdf8', '#a78bfa', '#facc15', c1, c2];
      var sx = 24, sy = 176;
      tools.forEach(function (name, j) {
        var c = k.chip(stk, 0, 0, name, { dot: dotc[j] }), maxX = sy > 300 ? 288 : 336;
        if (sx + c.w > maxX) { sx = 24; sy += 36; }
        c.g.setAttribute('transform', 'translate(' + sx + ' ' + sy + ')');
        var ox = sx + c.w / 2;
        sx += c.w + 8;
        k.tl.fromTo(c.g, { opacity: 0, scale: k.reduce ? 1 : 1.9, svgOrigin: ox + ' ' + sy }, { opacity: 1, scale: 1, svgOrigin: ox + ' ' + sy, duration: 0.7, ease: 'expo.out' }, at(80.6) + j * 0.5 * B);
        k.tl.to(c.g, { opacity: 0, scale: k.reduce ? 1 : 0.6, svgOrigin: ox + ' ' + sy, duration: 0.4, ease: 'power2.in' }, at(83.3) + j * 0.02);
      });
      head(81.5, ['A React app, a .NET backend, a Python mail sync,', 'and RAG on a model the company hosts.'], 83.4, { cls: 'st-s', y: sy + 40, lh: 16, stagger: 0.06 });

      /* ---------- 84: how it works, one email through it ---------- */
      kicker(84, '09', 'How it works', 99.6);
      head(84, ['How it fits together.'], 85.8, { cls: 'st-h st-h-m', y: 122, lh: 30 });
      // [node, name, what, where the label goes (l left, b below, r below and right-aligned, a above and
      // right-aligned), when it lights]
      var NODE = [
        [ARCH.nodes[0], 'Mail server', 'B2B customers write in', 'l', 86], [ARCH.nodes[1], 'Python sync', 'every 10 minutes', 'l', 86],
        [ARCH.nodes[2], 'Board', 'an owner, a status', 'l', 88], [ARCH.nodes[3], 'Code, logs, tickets', 'retrieved (RAG)', 'b', 90],
        [ARCH.nodes[4], 'Model', 'Ollama, on-prem', 'r', 92], [ARCH.nodes[5], 'Engineer', 'checks and decides', 'b', 94]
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
      // the line round it all: nothing it reads leaves (at its foot)
      var lp = k.g(arc), lpi = k.g(lp);
      k.text(lpi, 0, 0, 'ALL INSIDE THE COMPANY', 'st-m st-tiny st-acc-t', { 'text-anchor': 'middle' });
      pin(lp, 'arch', 0, -0.68, 0, 13, at(84), at(100.4)); lp.__anc = 'middle';
      k.tl.set(lpi, { opacity: 0 }, 0);
      k.inn(lpi, at(98) + 0.4, { dur: 0.5 });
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
        ['Sync', 'Every 10 minutes, new emails come in.'], ['Board', 'The email lands on the board.'],
        ['Retrieve', 'RAG pulls the code, logs and tickets.'], ['Debug', 'The model suggests a cause and a fix.'],
        ['Engineer', 'An owner takes it, checks and decides.'], ['Reply', 'Rewritten in corporate language.'],
        ['Send', 'The next sync sends it. Done.']
      ];
      var rail = k.scene(at(86), at(99.8));
      var segs = STEPS.map(function (s2, j) { return k.rect(rail, 24 + j * 38.6, 96, 34.6, 2.5, 1.25, { class: 'st-seg' }); });
      k.inn(rail, at(86), { dur: 0.4 });
      k.each(function (t) {
        if (t < at(86) || t > at(100)) return;
        var curStep = Math.floor((t / B - 86) / 2);
        segs.forEach(function (sg2, j) { var c = j < curStep ? 'st-seg past' : j === curStep ? 'st-seg cur' : 'st-seg'; if (sg2.getAttribute('class') !== c) sg2.setAttribute('class', c); });
      });
      STEPS.forEach(function (s2, j) {
        var b0 = 86 + j * 2, b1 = j < 6 ? b0 + 1.6 : 99.6;
        head(b0 + 0.08, ['*0' + (j + 1) + '* ' + s2[0]], b1, { cls: 'st-h', y: 136, lh: 34 });
        head(b0 + 0.22, [s2[1]], b1, { cls: 'st-b', y: 160, lh: 18 });
      });
      // a ring that locks on to the part the email is in (the reply: the model again; the last step: the
      // mail server)
      var NX = ARCH.nodes, ON = [1, 2, 3, 4, 5, 4, 0];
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

      /* ---------- 100: my part ---------- */
      kicker(100, '10', 'My part', 107.6);
      head(100.15, ['I built it', '*end to end.*'], 103.6);
      head(100.5, ['React, .NET, the mail sync and the AI.'], 103.6, { cls: 'st-s', y: 186, lh: 16 });
      var mp = k.scene(at(100.4), at(104));
      row(mp, 484, 'WHERE').textContent = 'SOMPO, INSURANCE';
      row(mp, 502, 'WHEN').textContent = '2023 – 2026';
      row(mp, 520, 'FOR').textContent = 'B2B SUPPORT';
      k.inn(mp, at(100.6), { y: 6, dur: 0.5 });
      k.out(mp, at(103.6), { y: 6, dur: 0.3 });
      head(104, ['From the inbox', '*to the answer.*'], 107.6);
      head(104.3, ['Every part of it, and how they fit.'], 107.6, { cls: 'st-s', y: 186, lh: 16 });
      var pt = k.scene(at(104.3), at(108));
      list(pt, 466, 17, [['check', 'THE REACT APP AND THE .NET BACKEND', 'st-w'], ['check', 'THE PYTHON MAIL SYNC', 'st-w'], ['check', 'THE INVESTIGATION: RAG, ON-PREM', 'st-w'], ['check', 'THE BOARD AND ITS REMINDERS', 'st-w']], [104.7, 105.2, 105.7, 106.2]);
      k.out(pt, at(107.6), { y: 6, dur: 0.3 });

      /* ---------- 108: the end ---------- */
      kicker(109.6, 'CASE 06', 'Insurance · Sompo · 2023–26', 115.6);
      if (!gl) head(109.8, ['SUPPORT', 'COPILOT'], 115.6, { cls: 'st-name', x: 180, y: 240, lh: 54, anchor: 'middle' });
      k.flash(at(112), 0.9);
      var hm = head(112.2, ['Debugged by AI.', '*Nothing leaves.*'], 115.5, { cls: 'st-h2 st-h2-l', x: 180, y: 368, lh: 30, anchor: 'middle' });
      k.shine(hm.items[1], at(113.2), 1);
      head(113, ['Double-tap to like · Swipe up for the next project'], 115.5, { cls: 'st-s', x: 180, y: 428, lh: 16, anchor: 'middle' });
    }
  });
})();
