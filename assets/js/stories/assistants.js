/* The AI assistant's explainer (see story.js). 92 beats, 55.2 seconds, on the score from 4.8 s: the
   problem over its quiet build, the drop on "So they got an assistant" (19.2 s in the score), and
   the cuts after it on its bars (a bar every 4 beats from the drop, the big hits every 8).

     0  cover          the particles spell the name
     8  the problem    customer support runs on questions: the same ones again and again, new
                       colleagues with it all to learn, and each one waits for an answer
    24  the assistant  on the drop: the chat. A question, and the assistant writes its answer
    32  what they ask  the people again, their questions answered: insurance business questions,
                       then the technical ones
    40  the hard part  KVKK: a person's record, out in the open, and the shield that closes round it
    48  the result     the two figures, one a bar
    56  the stack      every tool, as chips
    60  how it works   the particles draw the system, and one question runs through it, part by part
    76  my part        the backend
    84  end            back to the name

   What it says is Berkay's: the people who use it are in customer support, what they ask it most is
   insurance business questions and technical questions, and the hard part was compliance, user data
   and data protection under KVKK. The two figures (1,000+ users, about 30% faster onboarding) were
   reported by customer support management, and are shown as reported. The system is internal, so
   nothing here is measured from its code, and how its privacy works is not shown. */
(function () {
  'use strict';
  var Story = window.Story;
  if (!Story) return;

  // the system, as particles: [x, y, kind, step, name]; kinds 0 card, 1 orb, 2 hexagon, 4 person.
  // Steps light up in order (the run's steps). The last link lights up last: the answer, from the
  // model back to the person who asked.
  var ARCH = {
    seed: 467, sy: 1, gh: 1.1, box: [0.66, 0.74],
    nodes: [[-0.14, 0.6, 4, 1, 'Support'], [0.06, 0.29, 0, 2, 'Assistant'], [-0.14, -0.03, 2, 3, 'Backend'], [0.06, -0.37, 1, 4, 'LLM']],
    edges: [[0, 1], [1, 2], [2, 3], [3, 0]],
    bend: [-0.14, 0.14, -0.14, 0.72],
    estep: [null, null, null, 5]
  };
  // the run's steps, in beats (the backend, my part, gets two bars)
  var RUN = [62, 64, 66, 70, 72];
  function num(lines, seed) {
    return function (N, Shapes, FONT) { return Shapes.text(N, lines, FONT, seed, { px: 220, edge: 0.32, stretch: 'expanded' }); };
  }
  function lin(x) { return x; }

  Story.define('assistants', {
    word: ['AI', 'ASSISTANT'],
    music: 4.8,
    shapes: {
      word: { reg: [180, 262, 150, 78] },
      askers: { gen: function (N, S) { return S.askers(N); }, fx: 66, reg: [162, 328, 134, 124], sway: 0.02 },
      chat: { gen: function (N, S) { return S.chat(N); }, fx: 67, reg: [160, 334, 108, 126], sway: 0.02 },
      guard: { gen: function (N, S) { return S.guard(N); }, fx: 68, reg: [160, 338, 102, 116], sway: 0.03 },
      n1000: { gen: num(['1,000+'], 107), fx: 1, reg: [168, 252, 132, 66] },
      n30: { gen: num(['~30%'], 108), fx: 1, reg: [168, 252, 126, 70] },
      arch: { gen: function (N, S) { return S.pipe(N, ARCH); }, fx: 15, reg: [172, 330, 132, 176], box: ARCH.box, sway: 0.012, gain: 1.3 }
    },

    // the particles' film and the sounds, in beats
    plan: function (k) {
      k.seg(0, 3, 'scatter', 'word', 1);
      k.ev(0, 'whoosh', 0.5); k.ev(3, 'impact', 0.45, true); k.ev(7.3, 'whoosh', 0.4);
      // the problem: the people and their questions, one after another; then the strain
      k.seg(8, 2.5, 'word', 'askers', 0); k.ev(8, 'impact', 0.5, true);
      for (var i = 0; i < 10; i++) k.ev(9.6 + i * 0.6, 'tick', 0.18, false, 1.15 + (i % 4) * 0.08);
      k.ev(12, 'whoosh', 0.35); k.ev(16, 'whoosh', 0.45);
      [20, 21, 22, 23].forEach(function (b, j) { k.ev(b, 'impact', 0.45 + j * 0.08, true); });
      k.ev(21.25, 'riser', 0.75);
      // the drop: the chat. A question comes in, and the assistant writes
      k.seg(24, 1.4, 'askers', 'chat', 1); k.ev(24, 'impact', 1, true);
      k.ev(25.2, 'tick', 0.4, false, 1.5);
      for (var s = 0; s < 5; s++) k.ev(26.9 + s * 0.22, 'tick', 0.14, false, 1.2 + s * 0.06);
      k.ev(28, 'impact', 0.5, true); k.ev(28.4, 'tick', 0.4, false, 1.5);
      for (var s2 = 0; s2 < 5; s2++) k.ev(29.7 + s2 * 0.24, 'tick', 0.14, false, 1.2 + s2 * 0.06);
      // what they ask: the people again, answered; one kind of question, then the other
      k.seg(32, 1.5, 'chat', 'askers', 1); k.ev(31.5, 'whoosh', 0.45); k.ev(32, 'impact', 0.7, true);
      [33, 33.4, 33.8, 34.2].forEach(function (b, j) { k.ev(b, 'tick', 0.3, false, 1.2 + j * 0.1); });
      k.ev(36, 'impact', 0.5, true); k.ev(36.7, 'tick', 0.36, false, 1.5);
      // the hard part: the record, and the shield that closes round it
      k.seg(40, 2, 'askers', 'guard', 1); k.ev(39.6, 'whoosh', 0.5); k.ev(40, 'impact', 0.9, true);
      [40.9, 41.4, 41.9].forEach(function (b) { k.ev(b, 'tick', 0.32, false, 0.75); });
      k.ev(44, 'impact', 0.55, true); k.ev(44.1, 'whoosh', 0.35); k.ev(46.5, 'tick', 0.5, false, 0.6); k.ev(46.6, 'impact', 0.4, true);
      // the result, one figure a bar
      k.seg(48, 1.4, 'guard', 'n1000', 1); k.ev(47.5, 'whoosh', 0.4); k.ev(48, 'impact', 0.85, true);
      k.seg(52, 1.4, 'n1000', 'n30', 2); k.ev(51.5, 'whoosh', 0.35); k.ev(52, 'impact', 0.7, true);
      // the stack
      k.seg(56, 1.6, 'n30', 'scatter', 1); k.ev(55.5, 'whoosh', 0.5); k.ev(56, 'impact', 0.5, true);
      [56.6, 57.2, 57.8].forEach(function (b) { k.ev(b, 'tick', 0.3, false, 1.6); });
      // how it works: the system, and one question through it
      k.seg(59.5, 2.5, 'scatter', 'arch', 2); k.ev(59.4, 'whoosh', 0.6); k.ev(60, 'impact', 0.85, true);
      RUN.forEach(function (b) { k.ev(b, 'tick', 0.5, false, 1.1); k.ev(b - 0.2, 'whoosh', 0.18); });
      k.ev(68, 'tick', 0.36, false, 1.4);
      // my part: the people again, their questions answered as they come
      k.seg(76, 1.5, 'arch', 'askers', 1); k.ev(75.6, 'whoosh', 0.5); k.ev(76, 'impact', 0.7, true);
      k.ev(80, 'impact', 0.5, true); k.ev(80.3, 'riser', 0.45);
      // and back to the name
      k.seg(84, 3, 'askers', 'word', 1); k.ev(84, 'whoosh', 0.55); k.ev(85.25, 'riser', 0.6); k.ev(88, 'impact', 1, true);
      return 92;
    },

    // the particles' values at time t
    fx: function (t, o, h) {
      var B = h.B, b = t / B, keys = h.keys;
      // uStory.x: the chat's talk while it is up (24-32); otherwise the floor's clock, in seconds (past
      // 5 from the chat's end on, so the chat leaves with all of its talk said)
      o.u[0] = b >= 24 && b < 32 ? keys([[25.2 * B, 0], [26 * B, 1], [26.8 * B, 2], [28 * B, 3], [28.4 * B, 3], [29 * B, 3.5], [29.6 * B, 4], [31 * B, 5]], t, lin) : t;
      // uStory.y: the questions come, then the strain (the people); the record, the shield, the lock (the guard)
      if (b < 24) o.u[1] = keys([[9.4 * B, 0], [15.6 * B, 1], [19.8 * B, 1], [23 * B, 2]], t, lin);
      else if (b < 32) o.u[1] = 2;
      else if (b < 40) o.u[1] = 1;
      else if (b < 48) o.u[1] = keys([[40.7 * B, 0], [41.7 * B, 1], [44.1 * B, 1], [45.9 * B, 2], [46.4 * B, 2], [47 * B, 3]], t);
      else o.u[1] = b < 76 ? 3 : 1;
      // uStory.z: the assistant answers (a wave), and then goes on answering
      o.u[2] = b < 32 ? 0 : b < 40 ? keys([[32.9 * B, 0], [34.7 * B, 1], [35.2 * B, 1], [36 * B, 2]], t, lin) : 2;
      // uStory.w: insurance business questions, then the technical ones, then both
      o.u[3] = b < 32 ? 0 : b < 40 ? keys([[33.2 * B, 0], [34 * B, 1], [36.2 * B, 1], [37 * B, 2], [38.8 * B, 2], [39.5 * B, 3]], t) : 3;
      // colour: the strain turns it all amber, then red, until the drop
      var m = b < 24 ? keys([[19.8 * B, 0], [21.6 * B, 0.5], [23 * B, 1]], t) : 0;
      if (m > 0) {
        var AMB = [1, 0.37, 0.02], RED = [1, 0.02, 0.045], RED2 = [1, 0.15, 0.04];
        if (m < 0.5) { o.c1 = h.mixc(h.c1, AMB, m * 2); o.c2 = h.mixc(h.c2, AMB, m * 2); }
        else { o.c1 = h.mixc(AMB, RED, (m - 0.5) * 2); o.c2 = h.mixc(AMB, RED2, (m - 0.5) * 2); }
      }
      // the strain: turbulence and colour fringes on every hit; darkness just before the drop
      var ab = 0;
      [20, 21, 22, 23].forEach(function (x) { var a = t - x * B; if (a >= 0) ab = Math.max(ab, Math.exp(-a * 5)); });
      if (b >= 20 && b < 24) { o.chaos = ab * 0.08; o.aberr = ab * 0.012; }
      o.bright = keys([[23.1 * B, 1], [23.75 * B, 0.2], [24 * B, 1.35], [25.5 * B, 1]], t);
      [24, 40, 60, 88].forEach(function (x) { var a = t - x * B; if (a >= 0 && a < 3) o.streak = Math.max(o.streak, 1.4 * Math.exp(-a * 1.8)); });
      // the system lights up one step at a time as one question goes through it
      var pv = 0;
      if (b >= 60) RUN.forEach(function (x, i) { if (b >= x) pv = i + h.inOut((t - x * B) / 0.55); });
      o.pipe = pv;
      // the camera
      var cam = [180, 320, 1, 0];
      if (b < 8) cam[2] = keys([[0, 1], [8 * B, 0.92]], t, h.smooth);
      else if (b < 24) cam[2] = keys([[8 * B, 1.1], [19.6 * B, 0.98], [23.4 * B, 0.9]], t, h.smooth);
      else if (b < 32) cam[2] = keys([[24 * B, 1.12], [31.6 * B, 0.97]], t, h.smooth);
      else if (b < 40) cam[2] = keys([[32 * B, 1.1], [40 * B, 0.96]], t, h.smooth);
      else if (b < 48) cam[2] = keys([[40 * B, 1.1], [48 * B, 0.95]], t, h.smooth);
      else if (b < 56) { var nb = 48 + Math.floor((b - 48) / 4) * 4; cam[2] = keys([[nb * B, 1.08], [(nb + 4) * B, 0.98]], t, h.smooth); }
      else if (b < 62) cam[2] = b < 60 ? 1 : keys([[60 * B, 1.06], [62 * B, 1]], t, h.smooth);
      else if (b < 76) {
        // on each part as the question reaches it (each move takes 0.7 s from its step); out to the
        // whole system as the answer goes back
        var P = [[62, 186, 214, 0.7], [64, 212, 270, 0.7], [66, 190, 330, 0.7], [70, 212, 398, 0.7], [72, 180, 320, 1]];
        var K0 = [], K1 = [], K2 = [];
        P.forEach(function (q) { K0.push([q[0] * B, q[1]]); K1.push([q[0] * B, q[2]]); K2.push([q[0] * B, q[3]]); });
        var shift = function (K) { var out = []; K.forEach(function (p2, i) { if (i) out.push([p2[0], K[i - 1][1]]); out.push([p2[0] + 0.7, p2[1]]); }); return out; };
        cam[0] = keys(shift(K0), t); cam[1] = keys(shift(K1), t); cam[2] = keys(shift(K2), t);
        cam[3] = Math.sin(t * 0.4) * 0.1 * (b < 72 ? 1 : 0);
        o.blur = b < 72 ? 0.006 : 0.002;
      }
      else if (b < 84) cam[2] = keys([[76 * B, 1.1], [84 * B, 0.94]], t, h.smooth);
      else cam[2] = keys([[86 * B, 1.02], [92 * B, 0.94]], t, h.smooth);
      o.cam = cam;
      // the headline's band, kept clear of particles while the camera is close (up past the top of
      // the frame: the parts the camera has left behind would otherwise sit on the profile bar)
      var ck = b >= 62 && b < 73.4 ? h.clamp((b - 62) / 0.6, 0, 1) * h.clamp((73.4 - b) / 0.6, 0, 1) : 0;
      if (ck > 0) o.clear = [180, 40, 192, 133, ck * 1.12];
    },

    // the drawing
    build: function (k) {
      var B = k.B, at = function (b) { return b * B; }, root = k.root, api = k.api, gl = api.gl;
      var c1 = k.story.c1, TEC = '#4dd9ff';
      function head(b, lines, outB, o) {
        o = o || {};
        var L = k.lines(o.parent || root, o.x == null ? 24 : o.x, o.y || 120, lines, o.cls || 'st-h', { lh: o.lh || 34, anchor: o.anchor });
        return k.rise(L, at(b), { out: outB == null ? null : at(outB), stagger: o.stagger });
      }
      // a scene's group: shown between two beats (its own fades are on a group inside the one that
      // shows and hides it, so that the film can be scrubbed backwards into it)
      function scene(b0, b1) { return k.g(k.scene(at(b0), at(b1))); }
      function sub(b, line, outB, o) { return head(b, [line], outB, Object.assign({ cls: 'st-s', y: 186, lh: 16 }, o || {})); }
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
      // a label that stays pinned to a point of a particle picture (ux: moved along by that much of
      // the picture's own size, so that it clears a part of it at any zoom)
      var pinned = [];
      function pin(el, kind, x, y, dx, dy, from, to, ux) { pinned.push({ el: el, kind: kind, x: x, y: y, dx: dx, dy: dy, from: from, to: to, ux: ux || 0 }); }
      var pp = [0, 0, 1];
      k.each(function (t) {
        for (var i = 0; i < pinned.length; i++) {
          var q = pinned[i];
          if (t < q.from || t > q.to) continue;
          api.project(q.kind, q.x, q.y, pp);
          q.el.__x = pp[0] + q.dx + q.ux * pp[2]; q.el.__y = pp[1] + q.dy;
          q.el.setAttribute('transform', 'translate(' + q.el.__x.toFixed(1) + ' ' + q.el.__y.toFixed(1) + ')');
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
      // HUD lines that come in one after another: [icon, text, text's class, icon's class, when]
      function lines(parent, y0, L, dy) {
        L.forEach(function (q, i) {
          var g = iconLine(parent, y0 + i * (dy || 18), q[0], q[1], q[2], q[3]);
          k.tl.set(g, { opacity: 0 }, 0); k.inn(g, at(q[4]), { x: -6, dur: 0.4 });
        });
      }

      /* ---------- 0: the cover ---------- */
      kicker(0.3, 'CASE 07', 'Insurance · Sompo · 2023–26', 7.4);
      if (!gl) head(0.4, ['AI', 'ASSISTANT'], 7.4, { cls: 'st-h st-xl', x: 180, y: 240, lh: 44, anchor: 'middle' });
      var cs = head(3.2, ['An AI assistant for', '*customer support.*'], 7.3, { cls: 'st-sub', x: 180, y: 382, lh: 24, anchor: 'middle' });
      k.shine(cs.items[1], at(4.4), 1.1);

      /* ---------- 8: the problem ---------- */
      kicker(8, '01', 'The problem', 23.5);
      head(8, ['Customer support', '*runs on questions.*'], 11.6);
      sub(8.3, 'At an insurer, there is a lot to know.', 11.6);
      head(12, ['The same ones,', '_again and again._'], 15.6);
      sub(12.3, 'Repetitive questions keep coming back.', 15.6);
      head(16, ['New colleagues', '_have it all to learn._'], 19.6);
      sub(16.3, 'Getting up to speed takes time.', 19.6);
      var nb = head(20, ['Each one waits', '_for an answer._'], 23.4);
      k.glitch(nb.items[1], shakeAt, 0.45);
      k.glitch(nb.items[0], [at(20), at(22)], 0.3);
      var op = scene(9.4, 24);
      k.text(op, 24, 484, 'QUESTIONS, WAITING', 'st-m st-dim');
      var bar = k.rect(op, 24, 494, 264, 3, 1.5, { class: 'st-track' }), fill = k.rect(op, 24, 494, 264, 3, 1.5, { fill: k.url('hot') });
      void bar;
      k.each(function (t) {
        if (t < at(9.4) || t > at(24)) return;
        var v = k.clamp((t - at(9.4)) / (at(15.6) - at(9.4)), 0, 1);
        fill.setAttribute('width', (264 * v).toFixed(1));
      });
      k.inn(op, at(9.4), { y: 6, dur: 0.5 });
      k.out(op, at(23.4), { y: 6, dur: 0.3 });

      /* ---------- 24: the assistant ---------- */
      k.flash(at(24), 1);
      kicker(24, '02', 'The assistant', 31.6);
      var sb = head(24.15, ['So they got', '*an assistant.*'], 27.6, { cls: 'st-h st-xl', y: 126, lh: 42 });
      k.shine(sb.items[1], at(25), 1);
      sub(25, 'An internal AI assistant. I built its backend.', 27.5, { y: 196 });
      head(28, ['Ask in plain words.', '*It answers.*'], 31.6);
      sub(28.3, 'Insurance business or technical: both.', 31.6);
      // what kind of question each one is, over its bubble
      var CL = window.Shapes.chatLayout, tags = scene(24.8, 32);
      [[0, 'INSURANCE BUSINESS', 25.3, 'st-acc-t'], [2, 'TECHNICAL', 28.5, null]].forEach(function (q) {
        var m = CL.msgs[q[0]], g = k.g(tags), gi = k.g(g);
        var tx = k.text(gi, 0, 0, q[1], 'st-m st-tiny ' + (q[3] || ''), { 'text-anchor': 'end' });
        if (!q[3]) tx.style.fill = TEC;
        pin(g, 'chat', m.x + m.hw - 0.02, m.y + m.hh, 0, -6, at(24.8), at(32));
        k.tl.set(gi, { opacity: 0 }, 0); k.inn(gi, at(q[2]), { y: 4, dur: 0.4 });
      });
      k.out(tags, at(31.6), { dur: 0.3 });

      /* ---------- 32: what they ask ---------- */
      kicker(32, '03', 'What they ask', 39.6);
      head(32.1, ['*Insurance*', 'questions.'], 35.6);
      sub(32.4, 'The business side: one of the two kinds asked most.', 35.6);
      var th = head(36, ['And *technical*', 'questions.'], 39.6).items[0].querySelector('tspan[fill]');
      // (in the colour its questions have in the picture)
      if (th) th.setAttribute('fill', TEC);
      sub(36.3, 'The other. It answers both.', 39.6);
      var kd = scene(33, 40);
      k.text(kd, 24, 474, 'ASKED MOST', 'st-m st-dim');
      var k1 = k.chip(kd, 24, 496, 'Insurance business', { dot: c1 }), k2 = k.chip(kd, 24 + k1.w + 8, 496, 'Technical', { dot: TEC });
      k.pop(k1.g, at(33.4), (24 + k1.w / 2) + ' 496');
      k.pop(k2.g, at(36.4), (24 + k1.w + 8 + k2.w / 2) + ' 496');
      k.inn(kd, at(33.1), { y: 6, dur: 0.4 });
      k.out(kd, at(39.6), { y: 6, dur: 0.3 });

      /* ---------- 40: the hard part ---------- */
      k.flash(at(40), 0.85);
      kicker(40, '04', 'The hard part', 47.6);
      head(40.1, ['The hard part:', '*KVKK.*'], 43.6);
      sub(40.4, 'Turkey’s data protection law.', 43.6);
      var hp = scene(40.6, 44);
      k.text(hp, 24, 462, 'AT AN INSURER, THAT MEANS', 'st-m st-dim');
      lines(hp, 484, [['check', 'COMPLIANCE', 'st-w', null, 40.9], ['check', 'USER DATA', 'st-w', null, 41.4], ['check', 'DATA PROTECTION', 'st-w', null, 41.9]]);
      k.out(hp, at(43.6), { y: 6, dur: 0.3 });
      head(44, ['So it was built', '*privacy-aware.*'], 47.6);
      sub(44.3, 'At an insurer, that is not optional.', 47.6);
      // the record's name, on it; and the law's, by the lock once it shuts
      var GL = window.Shapes.guardLayout, gt = scene(40.8, 48);
      var ud = k.g(gt), udi = k.g(ud);
      var u1 = k.text(udi, 0, 0, 'USER DATA', 'st-m st-tiny st-hot'), u2 = k.text(udi, 0, 0, 'USER DATA', 'st-m st-tiny st-acc-t');
      k.tl.set(u2, { opacity: 0 }, 0);
      k.tl.to(u1, { opacity: 0, duration: 0.4 }, at(45.2)); k.tl.to(u2, { opacity: 1, duration: 0.4 }, at(45.2));
      pin(ud, 'guard', GL.card[0] - GL.card[2] + 0.02, GL.card[1] - GL.card[3], 0, 11, at(40.8), at(48));
      k.tl.set(udi, { opacity: 0 }, 0); k.inn(udi, at(41.3), { y: -4, dur: 0.4 });
      var lw = k.g(gt), lwi = k.g(lw);
      k.text(lwi, 0, 0, 'KVKK', 'st-lab');
      pin(lw, 'guard', GL.lock[0], GL.lock[1], 9, 4, at(40.8), at(48), 0.14);
      k.tl.set(lwi, { opacity: 0 }, 0); k.inn(lwi, at(46.7), { x: -6, dur: 0.4 });
      k.out(gt, at(47.6), { dur: 0.3 });

      /* ---------- 48: the result ---------- */
      kicker(48, '05', 'The result', 55.6);
      function result(b, big, label, sb2) {
        var g = k.scene(at(b), at(b + 4) - 0.03);
        if (!gl) { var n = k.text(g, 180, 280, big, 'st-num', { 'text-anchor': 'middle' }); k.pop(n, at(b), '180 250', { from: 1.4, ease: 'expo.out' }); }
        head(b + 0.25, [].concat(label), b + 3.55, { parent: g, cls: 'st-h2', y: 362, lh: 25 });
        if (sb2) head(b + 0.5, [sb2], b + 3.6, { parent: g, cls: 'st-s', y: 384, lh: 16 });
        return g;
      }
      var r1 = result(48, '1,000+', 'people use it', 'All of them in customer support.');
      row(r1, 430, 'REPORTED BY').textContent = 'SUPPORT MANAGEMENT';
      lines(r1, 452, [['check', 'FEWER REPETITIVE SUPPORT QUESTIONS', 'st-w', null, 49.4]]);
      var r2 = result(52, '~30%', 'faster onboarding', 'New colleagues get up to speed sooner.');
      row(r2, 430, 'REPORTED BY').textContent = 'SUPPORT MANAGEMENT';
      // the ramp-up time, before and with the assistant (the second bar is about 30% shorter)
      k.text(r2, 24, 452, 'RAMP-UP TIME, BEFORE', 'st-m st-dim');
      k.rect(r2, 24, 459, 264, 4, 2, { class: 'st-track' });
      k.rect(r2, 24, 459, 264, 4, 2, { fill: 'rgba(255,255,255,0.6)' });
      k.text(r2, 24, 484, 'WITH THE ASSISTANT', 'st-m st-w');
      var sh = k.text(r2, 288, 484, 'ABOUT 30% SHORTER', 'st-m st-acc-t', { 'text-anchor': 'end' });
      k.tl.set(sh, { opacity: 0 }, 0); k.inn(sh, at(53) + 0.7, { x: 6, dur: 0.4 });
      k.rect(r2, 24, 491, 264, 4, 2, { class: 'st-track' });
      var rb = k.rect(r2, 24, 491, 264, 4, 2, { fill: k.url('acc') });
      k.each(function (t) {
        if (t < at(52) || t > at(56)) return;
        var v = 1 - 0.3 * k.inOut((t - at(53)) / 0.9);
        rb.setAttribute('width', (264 * v).toFixed(1));
      });

      /* ---------- 56: the stack ---------- */
      kicker(56, '06', 'The stack', 59.8);
      head(56, ['Built with'], 59.4);
      var stk = scene(56, 60.2), tools = ['LLM integration', 'Python', '.NET'], dotc = [c1, '#38bdf8', '#a78bfa'];
      var sx = 24, sy = 176;
      tools.forEach(function (name, j) {
        var c = k.chip(stk, 0, 0, name, { dot: dotc[j] });
        if (sx + c.w > 336) { sx = 24; sy += 36; }
        c.g.setAttribute('transform', 'translate(' + sx + ' ' + sy + ')');
        var ox = sx + c.w / 2;
        sx += c.w + 8;
        k.tl.fromTo(c.g, { opacity: 0, scale: k.reduce ? 1 : 1.9, svgOrigin: ox + ' ' + sy }, { opacity: 1, scale: 1, svgOrigin: ox + ' ' + sy, duration: 0.7, ease: 'expo.out' }, at(56.6 + j * 0.6));
        k.tl.to(c.g, { opacity: 0, scale: k.reduce ? 1 : 0.6, svgOrigin: ox + ' ' + sy, duration: 0.4, ease: 'power2.in' }, at(59.3) + j * 0.02);
      });
      head(58, ['A backend between the chat', 'and the language model.'], 59.4, { cls: 'st-s', y: sy + 40, lh: 16, stagger: 0.06 });

      /* ---------- 60: how it works, one question through it ---------- */
      kicker(60, '07', 'How it works', 75.6);
      head(60, ['How it fits together.'], 61.8, { cls: 'st-h st-h-m', y: 122, lh: 30 });
      // [node, name, what, when it lights]: the names go to the right of their parts
      var NODE = [
        [ARCH.nodes[0], 'Customer support', '1,000+ people', RUN[0]], [ARCH.nodes[1], 'Assistant', 'the chat', RUN[1]],
        [ARCH.nodes[2], 'Backend', 'my part', RUN[2]], [ARCH.nodes[3], 'LLM', 'the model', RUN[3]]
      ];
      var arc = scene(60, 76.4), labs = [];
      NODE.forEach(function (n, i) {
        var g = k.g(arc), gi = k.g(g);
        k.text(gi, 0, 0, n[1], 'st-lab');
        var sb3 = k.text(gi, 0, 13, n[2], 'st-m st-tiny ' + (i === 2 ? 'st-w' : 'st-dim'));
        // (once the camera is out on the whole system, the names alone, so that they do not crowd)
        if (i !== 2) k.tl.to(sb3, { opacity: 0, duration: 0.4 }, at(72));
        pin(g, 'arch', n[0][0], n[0][1], 9, 0, at(60), at(76.4), n[0][2] === 1 ? 0.13 : 0.105);
        k.tl.set(gi, { opacity: 0 }, 0);
        k.inn(gi, at(n[3]) + 0.15, { dur: 0.6, x: -8 });
        labs.push(g);
      });
      // the way back: the answer, on its curve
      var lp = k.g(arc), lpi = k.g(lp);
      k.text(lpi, 0, 0, 'ANSWER', 'st-m st-acc-t', { 'text-anchor': 'end' });
      pin(lp, 'arch', -0.47, 0.13, -7, 3, at(60), at(76.4));
      k.tl.set(lpi, { opacity: 0 }, 0);
      k.inn(lpi, at(73.3), { dur: 0.5 });
      // (during the run, a label that leaves the picture fades out: up into the step's headline, down
      // into the caption, or off the side)
      k.each(function (t) {
        if (t < at(60) || t > at(76.4)) return;
        labs.forEach(function (g) {
          var op2 = 1;
          if (t >= at(62) && g.__x != null) {
            if (!g.__w) g.__w = Math.max.apply(null, [].slice.call(g.querySelectorAll('text')).map(function (tx) { return tx.getComputedTextLength(); }));
            op2 = k.clamp((g.__y - 182) / 22, 0, 1) * k.clamp((498 - g.__y - 13) / 20, 0, 1) * k.clamp((300 - g.__x - g.__w) / 12, 0, 1);
          }
          if (g.__op !== op2) { g.style.opacity = op2; g.__op = op2; }
        });
      });
      var STEPS = [
        ['Ask', 'Someone in support has a question.'], ['Assistant', 'They type it into the chat.'],
        ['Backend', 'My part. Privacy-aware, for KVKK.'], ['Model', 'The language model writes the answer.'],
        ['Answer', 'Back to the person who asked.']
      ];
      var END = 75.6, rail = scene(62, END + 0.2);
      var segs = STEPS.map(function (s2, j) { return k.rect(rail, 24 + j * 54, 96, 50, 2.5, 1.25, { class: 'st-seg' }); });
      k.inn(rail, at(62), { dur: 0.4 });
      function stepAt(t) { var j = -1; RUN.forEach(function (x, i) { if (t >= at(x)) j = i; }); return j; }
      k.each(function (t) {
        if (t < at(62) || t > at(END + 0.4)) return;
        var curStep = stepAt(t);
        segs.forEach(function (sg, j) { var c = j < curStep ? 'st-seg past' : j === curStep ? 'st-seg cur' : 'st-seg'; if (sg.getAttribute('class') !== c) sg.setAttribute('class', c); });
      });
      STEPS.forEach(function (s2, j) {
        var b0 = RUN[j], b1 = j < 4 ? RUN[j + 1] - 0.4 : END;
        head(b0 + 0.08, ['*0' + (j + 1) + '* ' + s2[0]], b1, { cls: 'st-h', y: 136, lh: 34 });
        head(b0 + 0.22, [s2[1]], b1, { cls: 'st-b', y: 160, lh: 18 });
      });
      // a ring that locks on to the part the question is in (the last step: back with the person)
      var NX = ARCH.nodes, ON = [0, 1, 2, 3, 0];
      var ring = k.g(root), rg1 = k.circle(ring, 0, 0, 20, { class: 'st-ring' }), rg2 = k.circle(ring, 0, 0, 26, { class: 'st-ring2' });
      k.tl.set(ring, { opacity: 0 }, 0);
      k.inn(ring, at(62.2), { dur: 0.4 }); k.out(ring, at(75.2));
      var pa = [0, 0, 1], pb = [0, 0, 1];
      k.each(function (t) {
        if (t < at(62) || t > at(76)) return;
        var j = Math.max(0, stepAt(t)), u = k.inOut((t - at(RUN[j])) / (j === 4 ? 1.2 : 0.7));
        var A = NX[ON[Math.max(0, j - 1)]], Bn = NX[ON[j]];
        api.project('arch', Bn[0], Bn[1], pb);
        api.project('arch', A[0], A[1], pa);
        var x = j ? k.lerp(pa[0], pb[0], u) : pb[0], y = j ? k.lerp(pa[1], pb[1], u) : pb[1], R = (Bn[2] === 1 ? 0.15 : 0.12) * pb[2];
        // (the answer goes back along its curve, out to the left)
        if (j === 4) x -= Math.sin(Math.PI * u) * 0.3 * pb[2];
        ring.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
        rg1.setAttribute('r', R.toFixed(1)); rg2.setAttribute('r', (R + 6 + 2 * Math.sin(t * 5)).toFixed(1));
        rg2.style.strokeDashoffset = (-t * 30).toFixed(1);
      });

      /* ---------- 76: my part ---------- */
      kicker(76, '08', 'My part', 83.6);
      head(76.15, ['Backend', '*and AI.*'], 79.6);
      sub(76.5, 'I built the assistant’s backend.', 79.6);
      var mp = scene(76.4, 80);
      row(mp, 484, 'WHERE').textContent = 'SOMPO, INSURANCE';
      row(mp, 502, 'WHEN').textContent = '2023 – 2026';
      row(mp, 520, 'FOR').textContent = 'CUSTOMER SUPPORT';
      k.inn(mp, at(76.6), { y: 6, dur: 0.5 });
      k.out(mp, at(79.6), { y: 6, dur: 0.3 });
      head(80, ['Fewer repeated', '*questions.*'], 83.6);
      head(80.4, ['And new colleagues up to speed sooner.'], 83.6, { cls: 'st-b', y: 190, lh: 18 });

      /* ---------- 84: the end ---------- */
      kicker(85.6, 'CASE 07', 'Insurance · Sompo · 2023–26', 91.6);
      if (!gl) head(85.8, ['AI', 'ASSISTANT'], 91.6, { cls: 'st-h st-xl', x: 180, y: 240, lh: 44, anchor: 'middle' });
      k.flash(at(88), 0.9);
      var hm = head(88.2, ['1,000+ people.', '*One assistant.*'], 91.5, { cls: 'st-h2 st-h2-l', x: 180, y: 380, lh: 30, anchor: 'middle' });
      k.shine(hm.items[1], at(89.2), 1);
      head(89, ['Double-tap to like · Swipe up for the next project'], 91.5, { cls: 'st-s', x: 180, y: 440, lh: 16, anchor: 'middle' });
    }
  });
})();
