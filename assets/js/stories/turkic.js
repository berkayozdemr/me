/* The turkic-git explainer (see story.js). 96 beats, 57.6 seconds, on the score from 9.6 s: why
   it was made over the quiet build, the drop on "So I told it in git" (19.2 s in the score), and
   the cuts after it on its bars (a bar every 4 beats from the drop, the big hits every 8).

     0  cover          the particles spell the name
     8  why            to teach git branches, with a history worth following: the whole graph,
                       still dark, and one light at its root
    16  the trunk      on the drop: history is told commit by commit, upwards; main, from
                       Proto-Turkic to 840, where the trunk ends
    24  the branches   every people is a branch: the graph grows to today, 28 branches
    32  merges         a people with two roots is a merge commit (the Kazan Tatars); four of them
    40  git's words    a line that ended is an archived branch (the Danube Bulgars); four states
                       joining is an octopus merge (the Turkic Council, 2009)
    48  the hard part  git cannot date anything before 1970, so one day stands for a year
    56  the numbers    90 commits, 28 branches
    64  the stack      every tool, as chips
    68  the site       the graph you can click; one people's path back (git log kipchak/kazakh);
                       and what it is not: a teaching metaphor
    80  who it's for   anyone learning git; friends love it
    88  end            back to the name

   Every number and date is the repository's own (github.com/berkayozdemr/turkic), read from its
   history on 14 December 2026: 28 branches; 90 dated commits from c. 200 BCE to 2021, 6 of them
   merges, one an octopus merge with four parents; the git dates its commits carry (one day for
   each year). Why it was made, who it is for and what friends said are Berkay's. The graph the
   particles draw is that history itself (Shapes.gitLayout): each dot is one of its commits. */
(function () {
  'use strict';
  var Story = window.Story, GL = window.Shapes && window.Shapes.gitLayout;
  if (!Story || !GL) return;

  // where the graph sits in the frame, and so where its lanes and years are
  var REG = [164, 323, 124, 128], SC = Math.min(REG[2] / GL.box[0], REG[3] / GL.box[1]);
  function fX(lane) { return REG[0] + GL.X(lane) * SC; }
  function fY(yr) { return REG[1] - GL.Y(yr) * SC; }
  // the camera's stops: a point of the graph (px, py) shown at (sx, sy) of the frame, from that close
  function aim(px, py, sx, sy, z) { return [px + (180 - sx) * z, py + (320 - sy) * z, z]; }
  var W552 = GL.when(552), W732 = GL.when(732), W840 = GL.when(840);
  var TRUNK = aim(fX(7), REG[1] - (-1 + 0.135 * 1.74) * SC, 190, 332, 0.6);
  var TATAR = aim(fX(2), fY(1420), 146, 330, 0.6);
  var DANUBE = aim(fX(0), fY(864), 112, 326, 0.62);
  var CROWN = aim(fX(9), REG[1] - 0.8 * SC, 170, 300, 0.5);
  // its stays: [stop, in from, in by, out from, out by] (beats)
  var VISITS = [[TRUNK, 16, 17.6, 23.3, 24.8], [TATAR, 31.7, 33.4, 35.4, 37], [DANUBE, 39.7, 41.2, 43.2, 44.4], [CROWN, 43.7, 44.7, 47.3, 48.05]];

  function num(lines, seed) {
    return function (N, Shapes, FONT) { return Shapes.text(N, lines, FONT, seed, { px: 220, edge: 0.32, stretch: 'expanded' }); };
  }
  function lin(x) { return x; }
  // straight-line keys [[t, v], ...]
  function line(K, t) {
    if (t <= K[0][0]) return K[0][1];
    for (var i = 1; i < K.length; i++) if (t < K[i][0]) return K[i - 1][1] + (K[i][1] - K[i - 1][1]) * (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]);
    return K[K.length - 1][1];
  }
  // how far the history has been told, by the beat (0 c. 200 BCE, 1 today): the root alone, the
  // trunk commit by commit (552 at 18.5, 732 at 20, 840 at 22), then the branches to today
  var NOW = [[16.1, 0.004], [17, 0.012], [18.5, W552], [20, W732], [22, W840], [24, W840], [30, 1.02]];
  function nowAt(b) { return line(NOW, b); }
  // every commit's year, in order, and the year every branch starts
  var YEARS = [2009, 2009, 2019, 2021], STARTS = [2009];
  GL.branches.forEach(function (B) { B.c.forEach(function (y) { YEARS.push(y); }); STARTS.push(B.c[0]); });
  YEARS.sort(function (a, b) { return a - b; }); STARTS.sort(function (a, b) { return a - b; });
  function upTo(list, yr) { var n = 0; while (n < list.length && list[n] <= yr) n++; return n; }

  Story.define('turkic', {
    word: ['TURKIC', 'GIT'],
    music: 9.6,
    shapes: {
      word: { reg: [180, 262, 152, 70] },
      graph: { gen: function (N, S) { return S.gitgraph(N); }, fx: 84, reg: REG, box: GL.box, sway: 0.012 },
      n1970: { gen: num(['1970'], 111), fx: 1, reg: [166, 322, 126, 60] },
      n90: { gen: num(['90'], 112), fx: 1, reg: [170, 252, 118, 72] },
      n28: { gen: num(['28'], 113), fx: 1, reg: [170, 252, 118, 72] }
    },

    // the particles' film and the sounds, in beats
    plan: function (k) {
      k.seg(0, 3, 'scatter', 'word', 1);
      k.ev(0, 'whoosh', 0.5); k.ev(3, 'impact', 0.45, true); k.ev(7.3, 'whoosh', 0.4);
      // why: the graph, still dark
      k.seg(8, 2.5, 'word', 'graph', 0); k.ev(8, 'impact', 0.5, true);
      [9.2, 9.8, 10.4].forEach(function (b, j) { k.ev(b, 'tick', 0.3, false, 1.2 + j * 0.15); });
      k.ev(12, 'whoosh', 0.4); k.ev(13.25, 'riser', 0.75);
      // the drop: the trunk, commit by commit
      k.ev(16, 'impact', 1, true);
      [18.5, 18.92, 19.58, 20, 20.2].forEach(function (b, j) { k.ev(b, 'tick', 0.36, false, 1.05 + j * 0.1); });
      k.ev(20, 'impact', 0.45, true); k.ev(22, 'impact', 0.6, true);
      // the branches, to today
      k.ev(23.6, 'whoosh', 0.5); k.ev(24, 'impact', 0.9, true);
      for (var i = 0; i < 12; i++) k.ev(24.5 + i * 0.44, 'tick', 0.17, false, 1.05 + i * 0.06);
      k.ev(28, 'impact', 0.5); k.ev(30, 'impact', 0.6);     // (no shockwave under the pinned names)
      // merges: one, then all four
      k.ev(31.6, 'whoosh', 0.45); k.ev(32, 'impact', 0.7, true); k.ev(33.4, 'tick', 0.45, false, 1.5);
      k.ev(36, 'impact', 0.5, true);
      [36.7, 37.3, 37.9, 38.5].forEach(function (b, j) { k.ev(b, 'tick', 0.34, false, 1.15 + j * 0.1); });
      // the archived branch, then the octopus merge
      k.ev(39.6, 'whoosh', 0.4); k.ev(40, 'impact', 0.7, true); k.ev(41.3, 'tick', 0.45, false, 0.6);
      k.ev(43.7, 'whoosh', 0.4); k.ev(44, 'impact', 0.6, true);
      [44.5, 44.7, 44.9, 45.1].forEach(function (b, j) { k.ev(b, 'tick', 0.26, false, 1.1 + j * 0.12); });
      k.ev(45.35, 'impact', 0.7, true); k.ev(46.5, 'tick', 0.4, false, 1.4); k.ev(46.85, 'tick', 0.4, false, 1.7);
      // the hard part: 1970
      k.seg(48, 1.2, 'graph', 'n1970', 1); k.ev(47.6, 'whoosh', 0.5); k.ev(48, 'impact', 0.9, true);
      k.ev(50, 'tick', 0.45, false, 0.6);
      k.seg(52, 1.6, 'n1970', 'graph', 1); k.ev(51.6, 'whoosh', 0.4); k.ev(52, 'impact', 0.6, true);
      [52.9, 53.5, 54.1].forEach(function (b) { k.ev(b, 'tick', 0.32, false, 1.4); });
      // the numbers, one a bar
      k.seg(56, 1.4, 'graph', 'n90', 1); k.ev(55.5, 'whoosh', 0.4); k.ev(56, 'impact', 0.85, true);
      k.seg(60, 1.4, 'n90', 'n28', 2); k.ev(59.5, 'whoosh', 0.35); k.ev(60, 'impact', 0.7, true);
      // the stack
      k.seg(64, 1.6, 'n28', 'scatter', 1); k.ev(63.5, 'whoosh', 0.5); k.ev(64, 'impact', 0.5, true);
      [64.6, 65.2, 65.8, 66.4].forEach(function (b) { k.ev(b, 'tick', 0.3, false, 1.6); });
      // the site: the graph again
      k.seg(67.5, 2.5, 'scatter', 'graph', 2); k.ev(67.4, 'whoosh', 0.6); k.ev(68, 'impact', 0.85, true);
      k.ev(72, 'impact', 0.6);
      [72.8, 73.3, 73.8, 74.3].forEach(function (b, j) { k.ev(b, 'tick', 0.32, false, 1.5 - j * 0.12); });
      k.ev(76, 'impact', 0.5);
      // who it is for
      k.ev(80, 'impact', 0.7);
      [80.9, 81.4, 81.9].forEach(function (b) { k.ev(b, 'tick', 0.3, false, 1.3); });
      k.ev(84, 'impact', 0.55); k.ev(84.3, 'riser', 0.45);
      // and back to the name
      k.seg(88, 3, 'graph', 'word', 1); k.ev(88, 'whoosh', 0.55); k.ev(89.25, 'riser', 0.6); k.ev(92, 'impact', 1, true);
      return 96;
    },

    // the particles' values at time t
    fx: function (t, o, h) {
      var B = h.B, b = t / B, keys = h.keys;
      // uStory.x: how far the history has been told
      o.u[0] = nowAt(b);
      // uStory.y: what is picked, and uStory.w: how far the rest dims for it
      var pk = 0, foc = 0;
      if (b >= 32 && b < 36) { pk = 1; foc = keys([[32.2 * B, 0], [33.4 * B, 1], [35.3 * B, 1], [35.9 * B, 0]], t); }
      else if (b >= 36 && b < 40) { pk = 5; foc = keys([[36.1 * B, 0], [36.9 * B, 0.72], [39.2 * B, 0.72], [39.85 * B, 0]], t); }
      else if (b >= 40 && b < 44) { pk = 6; foc = keys([[40.2 * B, 0], [41.2 * B, 1], [43.2 * B, 1], [43.85 * B, 0]], t); }
      else if (b >= 44 && b < 48) { pk = 8; foc = keys([[44.1 * B, 0], [44.7 * B, 0.85], [47.5 * B, 0.85], [47.95 * B, 0]], t); }
      else if (b >= 72 && b < 76) { pk = 7; foc = keys([[72.1 * B, 0], [72.9 * B, 1], [75.3 * B, 1], [75.9 * B, 0]], t); }
      o.u[1] = pk; o.u[3] = foc;
      // uStory.z: the octopus merge (four links rise and join, then Uzbekistan's, and the new name)
      o.u[2] = b < 44 ? 0 : keys([[44.3 * B, 0], [45.5 * B, 1], [45.7 * B, 1], [46.9 * B, 2]], t, lin);
      // the build towards the drop: a little turbulence, then dark, then bright
      if (b >= 12 && b < 16) o.chaos = keys([[12 * B, 0], [15.7 * B, 0.22]], t);
      o.bright = keys([[15.1 * B, 1], [15.75 * B, 0.25], [16 * B, 1.35], [17.5 * B, 1]], t);
      [16, 24, 48, 68, 92].forEach(function (x) { var a = t - x * B; if (a >= 0 && a < 3) o.streak = Math.max(o.streak, 1.4 * Math.exp(-a * 1.8)); });
      // the camera: wide, a slow push in over each scene
      var z = 1;
      if (b < 8) z = keys([[0, 1], [8 * B, 0.92]], t, h.smooth);
      else if (b < 16) z = keys([[8 * B, 1.1], [15.6 * B, 0.97]], t, h.smooth);
      else if (b < 24) z = 1;
      else if (b < 32) z = keys([[24 * B, 1.04], [32 * B, 0.97]], t, h.smooth);
      else if (b < 48) z = 0.98;
      else if (b < 64) { var nb = 48 + Math.floor((b - 48) / 4) * 4; z = keys([[nb * B, 1.08], [(nb + 4) * B, 0.98]], t, h.smooth); }
      else if (b < 68) z = 1;
      else if (b < 72) z = keys([[68 * B, 1.08], [72 * B, 0.99]], t, h.smooth);
      else if (b < 80) z = keys([[72 * B, 0.99], [80 * B, 0.95]], t, h.smooth);
      else if (b < 88) z = keys([[80 * B, 1.08], [88 * B, 0.95]], t, h.smooth);
      else z = keys([[90 * B, 1.02], [96 * B, 0.94]], t, h.smooth);
      var cam = [180, 320, z, 0], near = 0, top = 0, rest = 0;
      // (and its stays close to one part of the graph)
      VISITS.forEach(function (v) {
        if (b < v[1] || b > v[4]) return;
        var kk = keys([[v[1] * B, 0], [v[2] * B, 1], [v[3] * B, 1], [v[4] * B, 0]], t), s = v[0];
        cam[0] = h.lerp(cam[0], s[0], kk); cam[1] = h.lerp(cam[1], s[1], kk); cam[2] = h.lerp(cam[2], s[2], kk);
        near = Math.max(near, kk);
        if (s === CROWN) top = kk; else rest = Math.max(rest, kk);
      });
      cam[3] = Math.sin(t * 0.4) * 0.05 * near;
      o.cam = cam;
      o.blur = near * 0.003;
      // kept clear of particles while the camera is close: the headline's band (and the line under it), or, at the top of the
      // graph (where nothing of it is behind the headline), the band of the rows below
      if (top > rest) o.clear = [180, 500, 192, 32, top - rest];
      else if (rest > 0) o.clear = [180, 134, 192, 70, rest - top];
    },

    // the drawing
    build: function (k) {
      var B = k.B, at = function (b) { return b * B; }, root = k.root, api = k.api, gl = api.gl;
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
      // a label that stays pinned to a point of the graph: a lane and a year (or the graph's own x, y)
      var pinned = [], pp = [0, 0, 1];
      function pin(el, x, y, dx, dy, from, to) { pinned.push({ el: el, x: x, y: y, dx: dx, dy: dy, from: at(from), to: at(to) }); }
      k.each(function (t) {
        for (var i = 0; i < pinned.length; i++) {
          var q = pinned[i];
          if (t < q.from || t > q.to) continue;
          api.project('graph', q.x, q.y, pp);
          q.el.setAttribute('transform', 'translate(' + (pp[0] + q.dx).toFixed(1) + ' ' + (pp[1] + q.dy).toFixed(1) + ')');
        }
      });
      // a name (and a line under it) at a commit: side 'l' ends left of it, 'r' starts right of it, 'm' centred
      function label(parent, lane, yr, name, note, side, b0, b1, o) {
        o = o || {};
        var g = k.g(parent), gi = k.g(g), anc = side === 'l' ? 'end' : side === 'm' ? 'middle' : 'start';
        var nm = k.text(gi, 0, 0, name, o.cls || 'st-lab', { 'text-anchor': anc });
        // (its note: under it, or, inline, after it on the same line: before it where it ends left)
        if (note && o.inline) k.text(gi, (Math.round(k.width(nm)) + 7) * (side === 'l' ? -1 : 1), 0, note, 'st-m st-tiny ' + (o.ncls || 'st-dim'), { 'text-anchor': anc });
        else if (note) k.text(gi, 0, 12, note, 'st-m st-tiny ' + (o.ncls || 'st-dim'), { 'text-anchor': anc });
        pin(g, GL.X(lane), o.y == null ? GL.Y(yr) : o.y, o.dx == null ? (side === 'l' ? -9 : side === 'r' ? 9 : 0) : o.dx, o.dy == null ? 1 : o.dy, b0 - 0.5, b1 + 0.6);
        k.tl.set(gi, { opacity: 0 }, 0);
        k.inn(gi, at(b0), { x: side === 'l' ? 6 : side === 'r' ? -6 : 0, dur: 0.45 });
        k.out(gi, at(b1), { dur: 0.3 });
        return g;
      }
      // a HUD row: a label on the left and a value on the right
      function row(parent, y, label2, cls) {
        k.text(parent, 24, y, label2, 'st-m st-dim');
        return k.text(parent, 288, y, '', 'st-m ' + (cls || 'st-w'), { 'text-anchor': 'end' });
      }
      // a HUD line with an icon
      function iconLine(parent, y, icon, text, cls, icls) {
        var g = k.g(parent);
        k.icon(g, icon, 24, y - 10, 13, { class: 'st-ico ' + (icls || 'st-ico-acc') });
        k.text(g, 44, y, text, 'st-m ' + (cls || 'st-w'));
        return g;
      }
      // rows that come in one by one, at the given beats
      function stagger(els, beats) { els.forEach(function (e, i) { k.tl.set(e, { opacity: 0 }, 0); k.inn(e, at(beats[i]), { x: -6, dur: 0.4 }); }); }
      // the language groups' names, over their lanes (in the colours the graph gives them)
      var GROUPS = [['OGHUR', 0.5, '#c3a6ff'], ['KIPCHAK', 4, '#56d4dd'], ['KARLUK', 9.6, '#f5c451'], ['OGHUZ', 12.5, '#ff7b72'], ['SIBERIAN', 16.5, '#79b8ff']];
      function groups(b0, b1, step) {
        var sc = k.scene(at(b0 - 0.6), at(b1 + 0.7));
        GROUPS.forEach(function (q, i) {
          var g = k.g(sc), gi = k.g(g);
          k.text(gi, 0, 0, q[0], 'st-m st-tiny', { 'text-anchor': 'middle', fill: q[2] });
          pin(g, GL.X(q[1]), GL.tipY, 0, -9, b0 - 0.6, b1 + 0.7);
          k.tl.set(gi, { opacity: 0 }, 0);
          k.inn(gi, at(b0 + i * step), { y: 5, dur: 0.4 }); k.out(gi, at(b1), { dur: 0.3 });
        });
      }

      /* ---------- 0: the cover ---------- */
      kicker(0.3, 'CASE 11', 'Side project · 2026', 7.4);
      if (!gl) head(0.4, ['TURKIC', 'GIT'], 7.4, { cls: 'st-name', x: 180, y: 240, lh: 54, anchor: 'middle' });
      var cs = head(3.2, ['2,200 years of Turkic history,', '*told as a git repository.*'], 7.3, { cls: 'st-sub', x: 180, y: 372, lh: 24, anchor: 'middle' });
      k.shine(cs.items[1], at(4.4), 1.1);

      /* ---------- 8: why ---------- */
      kicker(8, '01', 'Why I made it', 15.5);
      head(8, ['I wanted to teach', '*git branches.*'], 11.6);
      sub(8.3, 'Forks, merges, an octopus merge, an archived branch.', 11.6);
      var verbs = k.scene(at(8.6), at(12)), vx = 24;
      ['git branch', 'git merge', 'git log --graph'].forEach(function (v, i) {
        var ch = k.chip(verbs, 0, 0, v, { dot: [k.story.c1, k.story.c2, '#7ee787'][i] });
        ch.g.setAttribute('transform', 'translate(' + vx + ' 494)');
        k.pop(ch.g, at(9.2 + i * 0.6), (vx + ch.w / 2) + ' 494');
        vx += ch.w + 8;
      });
      k.out(verbs, at(11.6), { y: 6, dur: 0.3 });
      head(12, ['With a history', '*worth following.*'], 15.6);
      sub(12.3, 'The Turkic peoples: one root, many branches.', 15.6);
      var span = k.scene(at(12.4), at(16));
      row(span, 484, 'FROM').textContent = 'c. 200 BCE';
      row(span, 502, 'TO').textContent = '2021';
      row(span, 520, 'TOLD IN', 'st-acc-t').textContent = 'ONE GIT REPOSITORY';
      k.inn(span, at(12.6), { y: 6, dur: 0.5 });
      k.out(span, at(15.5), { y: 6, dur: 0.3 });

      /* ---------- 16: the trunk ---------- */
      k.flash(at(16), 1);
      kicker(16, '02', 'The trunk', 23.6);
      var sb = head(16.15, ['So I told it', '*in git.*'], 19.6, { cls: 'st-h st-xl', y: 126, lh: 42 });
      k.shine(sb.items[1], at(17), 1);
      head(17, ['Every event is a commit. Time runs upwards.'], 19.5, { cls: 'st-s', y: 196, lh: 16 });
      // the command, typed
      var cmd = k.scene(at(16.5), at(20)), CMD = '$ git log --graph --all';
      var ct = k.text(cmd, 24, 490, '', 'st-m st-w');
      k.each(function (t) {
        if (t < at(16.5) || t > at(20)) return;
        var n = Math.round(k.clamp((t - at(16.7)) / (at(18.1) - at(16.7)), 0, 1) * CMD.length), s = CMD.slice(0, n) + (n < CMD.length || Math.floor(t * 3) % 2 ? '▌' : '');
        if (ct.textContent !== s) ct.textContent = s;
      });
      k.text(cmd, 24, 510, 'THE WHOLE HISTORY, COMMIT BY COMMIT', 'st-m st-dim st-tiny');
      k.inn(cmd, at(16.6), { y: 6, dur: 0.4 }); k.out(cmd, at(19.6), { y: 6, dur: 0.3 });
      // main's commits, named as they land
      var tr = k.g(root);
      label(tr, 7, -200, 'c. 200 BCE', 'PROTO-TURKIC', 'r', 17.2, 23.3, { dx: 12, dy: 3 });
      label(tr, 1, 0, 'c. 0 CE', 'OGHUR SPLITS', 'r', 17.9, 23.3, { dy: -12, inline: true });
      label(tr, 7, 552, '552', 'GÖKTÜRK KHAGANATE', 'l', 18.5, 23.3, { dy: 4, inline: true });
      label(tr, 7, 732, '732', 'ORKHON INSCRIPTIONS', 'l', 20, 23.3, { dy: -2, inline: true });
      label(tr, 7, 840, '840', 'THE TRUNK ENDS', 'l', 22, 23.3, { dx: 14, dy: -30 });
      head(20, ['*main* is the', 'common trunk.'], 23.6);
      sub(20.3, 'It ends in 840. Everything after lives on branches.', 23.6);
      var mn = k.scene(at(20.4), at(24));
      row(mn, 484, 'ON MAIN').textContent = '7 COMMITS';
      row(mn, 502, 'FROM').textContent = 'c. 200 BCE · PROTO-TURKIC';
      row(mn, 520, 'TO').textContent = '840 CE · THE KHAGANATE FALLS';
      k.inn(mn, at(20.6), { y: 6, dur: 0.5 }); k.out(mn, at(23.5), { y: 6, dur: 0.3 });

      /* ---------- 24: the branches ---------- */
      kicker(24, '03', 'The branches', 31.6);
      head(24.1, ['Every people', '*is a branch.*'], 27.6);
      sub(24.4, 'Grouped by language, the way linguists group them.', 27.6);
      groups(26, 31.4, 0.5);
      // the year the telling has reached, and what exists by then
      var grow = k.scene(at(24.3), at(32));
      var gy = row(grow, 484, 'YEAR'), gb = row(grow, 502, 'BRANCHES'), gc = row(grow, 520, 'COMMITS');
      k.each(function (t) {
        if (t < at(24.3) || t > at(32)) return;
        var w = nowAt(t / B), yr = Math.round(GL.year(Math.min(w, 1)));
        var s = w >= 1 ? 'TODAY' : yr < 1000 ? yr + ' CE' : String(yr);
        if (gy.textContent !== s) gy.textContent = s;
        var nb = String(upTo(STARTS, yr)), nc = String(upTo(YEARS, yr));
        if (gb.textContent !== nb) gb.textContent = nb;
        if (gc.textContent !== nc) gc.textContent = nc;
      });
      k.inn(grow, at(24.4), { y: 6, dur: 0.5 }); k.out(grow, at(31.6), { y: 6, dur: 0.3 });
      head(28, ['*28* branches,', 'up to today.'], 31.6);
      sub(28.3, 'From oghuz/turkish to siberian/sakha.', 31.6);

      /* ---------- 32: merges ---------- */
      kicker(32, '04', 'Merges', 39.6);
      head(32.1, ['Two lines,', '*one people.*'], 35.6);
      sub(32.4, 'A people with two roots is a merge commit.', 35.6);
      var mg = k.g(root);
      label(mg, 2, 1420, 'Kazan Tatars', 'MERGE · c. 1420', 'r', 33.4, 35.3, { dx: 12, dy: -3, ncls: 'st-acc-t' });
      label(mg, 1, 1236, 'VOLGA BULGARS', null, 'l', 32.9, 35.3, { cls: 'st-m st-tiny st-w', dy: 3 });
      label(mg, 4, 1303, 'KIPCHAKS', null, 'r', 33.1, 35.3, { cls: 'st-m st-tiny st-w', dy: 3 });
      var m1 = k.scene(at(32.6), at(36));
      row(m1, 480, 'PARENT 1').textContent = 'KIPCHAK SPEAKERS ON THE VOLGA';
      row(m1, 498, 'PARENT 2').textContent = 'VOLGA BULGAR HERITAGE';
      row(m1, 516, 'MERGED', 'st-acc-t').textContent = 'c. 1420 · THE KAZAN TATARS';
      k.text(m1, 288, 532, 'HOW MUCH OF EACH IS DEBATED', 'st-m st-dim st-tiny', { 'text-anchor': 'end' });
      k.inn(m1, at(32.9), { y: 6, dur: 0.5 }); k.out(m1, at(35.6), { y: 6, dur: 0.3 });
      head(36, ['*Four peoples*', 'are merges.'], 39.6);
      sub(36.3, 'Each with a second parent from another line.', 39.6);
      var m4 = k.scene(at(36.4), at(40)), rows4 = [];
      [['TATAR', 'KIPCHAK + VOLGA BULGAR · c. 1420'], ['UYGHUR', 'KARLUK + OLD UYGHUR · c. 1450'], ['UZBEK', 'KARLUK + KIPCHAK · 1500'], ['KYRGYZ', 'KIPCHAK + YENISEI KYRGYZ · c. 1515']].forEach(function (q, i) {
        var g = k.g(m4);
        k.text(g, 24, 468 + i * 18, q[0], 'st-m st-acc-t');
        k.text(g, 288, 468 + i * 18, q[1], 'st-m st-w', { 'text-anchor': 'end', style: 'letter-spacing:0.03em' });
        rows4.push(g);
      });
      stagger(rows4, [36.7, 37.3, 37.9, 38.5]);
      k.out(m4, at(39.6), { y: 6, dur: 0.3 });

      /* ---------- 40: git has the words ---------- */
      kicker(40, '05', 'Git has the words', 47.6);
      head(40.1, ['A line that ended:', '_an archived branch._'], 43.6);
      sub(40.4, 'The Danube Bulgars became Slavic-speaking.', 43.6);
      var ar = k.g(root);
      label(ar, 0, 864, 'Danube Bulgars', '864 CE · ARCHIVED', 'r', 41.2, 43.3, { dx: 13, y: GL.Y(864) + 0.07, dy: 0, ncls: 'st-hot' });
      var a1 = k.scene(at(40.6), at(44));
      row(a1, 484, 'BRANCH').textContent = 'oghur/danube-bulgar';
      row(a1, 502, '681 CE').textContent = 'A BULGAR STATE ON THE DANUBE';
      row(a1, 520, '864 CE', 'st-hot').textContent = 'NO TURKIC DESCENDANT';
      k.inn(a1, at(40.9), { y: 6, dur: 0.5 }); k.out(a1, at(43.6), { y: 6, dur: 0.3 });
      head(44, ['Four states join:', '*an octopus merge.*'], 47.6);
      sub(44.3, 'One commit with four parents: the Turkic Council.', 47.6);
      // the members' names, up their lanes
      var mem = k.scene(at(44.2), at(48.2));
      [[5, 'KAZAKHSTAN', 44.5], [6, 'KYRGYZSTAN', 44.7], [12, 'AZERBAIJAN', 44.9], [13, 'TURKEY', 45.1], [10, 'UZBEKISTAN', 46.5]].forEach(function (q) {
        var g = k.g(mem), gi = k.g(g), tx = k.text(gi, 0, 0, q[1], 'st-m st-tiny ' + (q[0] === 10 ? 'st-acc-t' : 'st-w'), { 'text-anchor': 'end' });
        tx.setAttribute('transform', 'rotate(-90)');
        pin(g, GL.X(q[0]), GL.Y(1975), 9, 0, 44, 48.3);
        k.tl.set(gi, { opacity: 0 }, 0);
        k.inn(gi, at(q[2]), { dur: 0.4 }); k.out(gi, at(47.5), { dur: 0.25 });
      });
      var oc = k.scene(at(44.6), at(48)), rowsO = [];
      [['2009', 'THE TURKIC COUNCIL · 4 PARENTS'], ['2019', 'UZBEKISTAN JOINS · A MERGE'], ['2021', 'ORGANIZATION OF TURKIC STATES']].forEach(function (q, i) {
        var g = k.g(oc); row(g, 484 + i * 18, q[0], i === 0 ? 'st-acc-t' : 'st-w').textContent = q[1]; rowsO.push(g);
      });
      stagger(rowsO, [45.4, 46.5, 46.85]);
      k.out(oc, at(47.45), { y: 6, dur: 0.25 });

      /* ---------- 48: the hard part ---------- */
      k.flash(at(48), 0.85);
      kicker(48, '06', 'The hard part', 55.6);
      head(48.1, ['Git can’t date', '_before 1970._'], 51.6);
      sub(48.4, 'And this history starts around 200 BCE.', 51.6);
      if (!gl) { var n70 = k.scene(at(48), at(52)), t70 = k.text(n70, 180, 350, '1970', 'st-num', { 'text-anchor': 'middle' }); k.pop(t70, at(48), '180 320', { from: 1.4, ease: 'expo.out' }); }
      var h1 = k.scene(at(48.6), at(52));
      row(h1, 480, 'FIRST COMMIT').textContent = 'c. 200 BCE';
      row(h1, 498, 'GIT’S CLOCK STARTS').textContent = '1 JAN 1970';
      var tooEarly = iconLine(h1, 518, 'x', 'ABOUT 2,170 YEARS TOO EARLY', 'st-hot', 'st-ico-hot');
      k.tl.set(tooEarly, { opacity: 0 }, 0); k.inn(tooEarly, at(50), { x: -6, dur: 0.4 });
      k.inn(h1, at(48.8), { y: 6, dur: 0.5 }); k.out(h1, at(51.6), { y: 6, dur: 0.3 });
      head(52, ['So one day', '*stands for a year.*'], 55.6);
      sub(52.3, 'The order stays right. The real year is in the message.', 55.6);
      var h2 = k.scene(at(52.4), at(56)), rowsD = [];
      k.text(h2, 24, 464, 'THE REAL YEAR', 'st-m st-dim st-tiny');
      k.text(h2, 288, 464, 'THE DATE GIT STORES', 'st-m st-dim st-tiny', { 'text-anchor': 'end' });
      [['c. 200 BCE', '11 MAR 1972'], ['552 CE', '2 APR 1974'], ['2021', '10 APR 1978']].forEach(function (q, i) {
        var g = k.g(h2); k.text(g, 24, 484 + i * 18, q[0], 'st-m st-w'); k.text(g, 288, 484 + i * 18, q[1], 'st-m st-acc-t', { 'text-anchor': 'end' });
        k.line(g, 110, 480.6 + i * 18, 196, 480.6 + i * 18, { class: 'st-hair', 'stroke-dasharray': '2 4', opacity: 0.6 });
        rowsD.push(g);
      });
      stagger(rowsD, [52.9, 53.5, 54.1]);
      k.inn(h2, at(52.6), { dur: 0.4 }); k.out(h2, at(55.6), { y: 6, dur: 0.3 });

      /* ---------- 56: the numbers ---------- */
      kicker(56, '07', 'The numbers', 63.6);
      function result(b, big, lab, note) {
        var g = k.scene(at(b), at(b + 4) - 0.03);
        if (!gl) { var n = k.text(g, 180, 280, big, 'st-num', { 'text-anchor': 'middle' }); k.pop(n, at(b), '180 250', { from: 1.4, ease: 'expo.out' }); }
        head(b + 0.25, [].concat(lab), b + 3.55, { parent: g, cls: 'st-h2', y: 362, lh: 25 });
        if (note) head(b + 0.5, [note], b + 3.6, { parent: g, cls: 'st-s', y: 384, lh: 16 });
        return g;
      }
      var r1 = result(56, '90', 'dated commits', 'Each one an event, from c. 200 BCE to 2021.');
      row(r1, 430, 'MERGE COMMITS').textContent = '6';
      row(r1, 448, 'PARENTS OF THE OCTOPUS MERGE').textContent = '4';
      var r2 = result(60, '28', 'branches', 'Each has a README: who, where, dates, sources.');
      row(r2, 430, 'LANGUAGE GROUPS').textContent = '5';
      row(r2, 448, 'ARCHIVED').textContent = '1';

      /* ---------- 64: the stack ---------- */
      kicker(64, '08', 'The stack', 67.8);
      head(64, ['Built with'], 67.4);
      var stk = k.scene(at(64), at(68.2)), tools = ['Git', 'Branches', 'Merge commits', 'Octopus merge', 'Commit trailers', 'Python', 'SVG', 'HTML & CSS', 'JavaScript', 'GitHub Pages'];
      var dotc = [k.story.c1, '#56d4dd', '#c3a6ff', '#7ee787', k.story.c2, '#79b8ff', '#f5c451', '#ff7b72', '#f5c451', '#94a3b8'];
      var sx = 24, sy = 176;
      tools.forEach(function (name, j) {
        var c = k.chip(stk, 0, 0, name, { dot: dotc[j] }), maxX = sy > 300 ? 288 : 336;
        if (sx + c.w > maxX) { sx = 24; sy += 36; }
        c.g.setAttribute('transform', 'translate(' + sx + ' ' + sy + ')');
        var ox = sx + c.w / 2;
        sx += c.w + 8;
        k.tl.fromTo(c.g, { opacity: 0, scale: k.reduce ? 1 : 1.9, svgOrigin: ox + ' ' + sy }, { opacity: 1, scale: 1, svgOrigin: ox + ' ' + sy, duration: 0.7, ease: 'expo.out' }, at(64.3) + j * 0.07);
        k.tl.to(c.g, { opacity: 0, scale: k.reduce ? 1 : 0.6, svgOrigin: ox + ' ' + sy, duration: 0.4, ease: 'power2.in' }, at(67.3) + j * 0.02);
      });
      head(65.5, ['One Python script writes the whole page:', 'no framework, no build tools.'], 67.4, { cls: 'st-s', y: sy + 40, lh: 16, stagger: 0.06 });

      /* ---------- 68: the site ---------- */
      kicker(68, '09', 'The site', 79.6);
      head(68.1, ['A graph', '*you can click.*'], 71.6);
      sub(68.4, 'Every branch opens that people’s page.', 71.6);
      var s1 = k.scene(at(68.6), at(72)), on1 = [];
      k.text(s1, 24, 464, 'ON EVERY BRANCH', 'st-m st-dim');
      ['THEIR OWN NAME, AND WHERE THEY LIVE', 'THE KEY DATES ON THE BRANCH', 'SOURCES, AND CREDITED PHOTOS'].forEach(function (s, i) { on1.push(iconLine(s1, 486 + i * 18, 'check', s, 'st-w')); });
      stagger(on1, [69, 69.5, 70]);
      k.inn(s1, at(68.8), { dur: 0.4 }); k.out(s1, at(71.6), { y: 6, dur: 0.3 });
      head(72, ['One people,', '*one path back.*'], 75.6);
      sub(72.3, 'git log kipchak/kazakh: from today to Proto-Turkic.', 75.6);
      var kz = k.g(root);
      label(kz, 5, 2026, 'KAZAKH', null, 'm', 72.6, 75.4, { cls: 'st-m st-tiny st-w', y: GL.tipY, dy: -9 });
      var s2 = k.scene(at(72.4), at(76)), log = [];
      [['1991', 'INDEPENDENCE OF KAZAKHSTAN'], ['c. 1465', 'THE KAZAKH KHANATE'], ['1242', 'THE GOLDEN HORDE'], ['552 CE', 'THE GÖKTÜRK KHAGANATE']].forEach(function (q, i) {
        var g = k.g(s2); row(g, 464 + i * 17, q[0]).textContent = q[1]; log.push(g);
      });
      stagger(log, [72.8, 73.3, 73.8, 74.3]);
      var back = k.text(s2, 288, 532, '15 COMMITS BACK TO c. 200 BCE', 'st-m st-acc-t st-tiny', { 'text-anchor': 'end' });
      k.tl.set(back, { opacity: 0 }, 0); k.inn(back, at(74.8), { dur: 0.4 });
      k.out(s2, at(75.6), { y: 6, dur: 0.3 });
      head(76, ['It’s a', '*teaching metaphor.*'], 79.6);
      sub(76.3, 'Peoples mixed far more than a graph can show.', 79.6);
      var s3 = k.scene(at(76.4), at(80)), cav = [];
      ['LANGUAGE GROUPS, NOT GENETICS', 'DEBATED ORIGINS ARE MARKED DEBATED', 'NO SPLIT WAS EVER THIS CLEAN'].forEach(function (s, i) { cav.push(iconLine(s3, 480 + i * 18, 'check', s, 'st-w')); });
      stagger(cav, [76.7, 77.3, 77.9]);
      k.out(s3, at(79.6), { y: 6, dur: 0.3 });

      /* ---------- 80: who it is for ---------- */
      kicker(80, '10', 'Who it’s for', 87.6);
      head(80.15, ['For anyone', '*learning git.*'], 83.6);
      sub(80.5, 'And anyone curious about the history.', 83.6);
      var s4 = k.scene(at(80.4), at(84)), tryit = [];
      k.text(s4, 24, 464, 'TRY IT', 'st-m st-dim');
      ['$ git log --graph --oneline --all', '$ git log --oneline kipchak/kazakh', '$ git log --merges --oneline --all'].forEach(function (s, i) {
        tryit.push(k.text(s4, 24, 486 + i * 18, s, 'st-m st-w', { style: 'letter-spacing:0.04em' }));
      });
      stagger(tryit, [80.9, 81.4, 81.9]);
      k.inn(s4, at(80.6), { dur: 0.4 }); k.out(s4, at(83.6), { y: 6, dur: 0.3 });
      var fl = head(84, ['Friends', '*love it.*'], 87.6);
      k.shine(fl.items[1], at(85), 1);
      sub(84.3, 'Open source, with the graph live on the web.', 87.6);
      var s5 = k.scene(at(84.4), at(88));
      row(s5, 484, 'CODE').textContent = 'github.com/berkayozdemr/turkic';
      row(s5, 502, 'GRAPH', 'st-acc-t').textContent = 'berkayozdemr.github.io/turkic';
      k.inn(s5, at(84.6), { y: 6, dur: 0.5 }); k.out(s5, at(87.6), { y: 6, dur: 0.3 });

      /* ---------- 88: the end ---------- */
      kicker(89.6, 'CASE 11', 'Side project · 2026', 95.6);
      if (!gl) head(89.8, ['TURKIC', 'GIT'], 95.6, { cls: 'st-name', x: 180, y: 240, lh: 54, anchor: 'middle' });
      k.flash(at(92), 0.9);
      var hm = head(92.2, ['History, in', '*version control.*'], 95.5, { cls: 'st-h2 st-h2-l', x: 180, y: 368, lh: 30, anchor: 'middle' });
      k.shine(hm.items[1], at(93.2), 1);
      head(93, ['Double-tap to like · Swipe up for the next project'], 95.5, { cls: 'st-s', x: 180, y: 428, lh: 16, anchor: 'middle' });
    }
  });
})();
