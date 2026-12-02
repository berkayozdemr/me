/* story.js: explainer reels. A project with a story here plays it instead of the standard reel.

   An explainer is a short film in scenes: a cover with the project's name, what it does and
   why, its numbers, its stack, its architecture, and one run through its pipeline. Two layers
   tell it together, both worked out from the reel's clock (so it scrubs, pauses and loops):
     the particles  (engine.js) form one picture per scene and burst from one into the next;
                    the story says which, when, in what colour, and where the camera looks
     the drawing    one SVG over them (a 360 x 640 frame, fitted into the reel): headlines that
                    rise out of a line, labels pinned to the particles, small charts and counters

   A story is defined once (stories/<id>.js) with:
     word    the name the particles spell on the cover
     music   its music: where in the score it starts (a number; its cuts are on that part's
             beats), or a track of its own: { src, at: the second of the file the reel starts
             on (a downbeat), bpm }; the reel's beat (k.B) is then the track's
     shapes  its particle pictures: { kind: { gen | layer, fx, reg: [x, y, half w, half h] } },
             reg in the frame's units
     plan(k) its particle segments and sound events, on the beat; returns its length in beats
     fx(t)   the particles' values at time t (see engine.js, uStory), colour, camera
     build(k) its drawing: scenes and their tweens on one GSAP timeline, and per-frame updates
   Everything in seconds; k.B is a beat (0.6 s at the score's 100 BPM). */
(function () {
  'use strict';
  var W = window, d = document, NS = 'http://www.w3.org/2000/svg';
  var BEAT = 0.6;
  var REDUCE = !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var DEFS = {}, uid = 0;

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  function inOut(x) { x = clamp(x, 0, 1); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function expoOut(x) { x = clamp(x, 0, 1); return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x); }
  function lin(h) {
    var n = parseInt(String(h).replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(function (c) { return Math.pow(c / 255, 2.2); });
  }
  function mixc(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
  // a value that moves through keys [[t, v], ...] (eased between them; held outside)
  function keys(K, t, ease) {
    if (t <= K[0][0]) return K[0][1];
    for (var i = 1; i < K.length; i++) {
      if (t < K[i][0]) { var u = (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); return lerp(K[i - 1][1], K[i][1], (ease || inOut)(u)); }
    }
    return K[K.length - 1][1];
  }
  // a stable pseudo-random number for (i, j)
  function hash(i, j) { var x = Math.sin(i * 127.1 + (j || 0) * 311.7) * 43758.5453; return x - Math.floor(x); }

  /* ---------- film grain over the drawing (one small noise tile, made once) ---------- */
  var noiseURL = null;
  function noise() {
    if (noiseURL) return noiseURL;
    try {
      var c = d.createElement('canvas'); c.width = c.height = 128;
      var g = c.getContext('2d'), im = g.createImageData(128, 128);
      for (var i = 0; i < im.data.length; i += 4) { var v = (Math.random() * 255) | 0; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
      g.putImageData(im, 0, 0); noiseURL = c.toDataURL('image/png');
    } catch (e) { noiseURL = ''; }
    return noiseURL;
  }

  /* ---------- the drawing kit ---------- */
  function Kit(story, host, api) {
    var gsap = W.gsap, k = this;
    this.B = story.B; this.story = story; this.api = api; this.reduce = REDUCE;
    this.tl = gsap.timeline({ paused: true });
    this.every = [];
    this.id = 'st-' + story.id + '-' + (++uid);
    host.innerHTML = '';
    var svg = this.svg = this.el('svg', { class: 'st-svg', viewBox: '0 0 360 640', preserveAspectRatio: 'xMidYMid meet' }, host);
    this.defs = this.el('defs', {}, svg);
    this.grad('acc', [[0, story.c1], [1, story.c2]]);
    this.grad('hot', [[0, '#ffb020'], [1, '#ff3b4e']]);
    this.grad('white', [[0, '#ffffff'], [1, '#d8f7ff']]);
    this.root = this.el('g', {}, svg);
    // the flash and the grain cover the whole reel, not only the frame
    this.flashEl = d.createElement('div'); this.flashEl.className = 'st-flash'; host.appendChild(this.flashEl);
    var gr = d.createElement('div'); gr.className = 'st-grain';
    if (noise()) gr.style.backgroundImage = 'url(' + noise() + ')';
    host.appendChild(gr);
    gsap.set(this.flashEl, { opacity: 0 });
    void k;
  }
  var K = Kit.prototype;

  // elements
  K.el = function (tag, a, parent) {
    var e = d.createElementNS(NS, tag);
    if (a) for (var n in a) if (a[n] != null) e.setAttribute(n, a[n]);
    if (parent) parent.appendChild(e);
    return e;
  };
  K.g = function (parent, a) { return this.el('g', a, parent || this.root); };
  K.grad = function (name, stops, a) {
    var g = this.el('linearGradient', Object.assign({ id: this.id + '-' + name, x1: 0, y1: 0, x2: 1, y2: 0 }, a || {}), this.defs);
    stops.forEach(function (s) { this.el('stop', { offset: s[0], 'stop-color': s[1], 'stop-opacity': s[2] == null ? 1 : s[2] }, g); }, this);
    return 'url(#' + this.id + '-' + name + ')';
  };
  K.url = function (name) { return 'url(#' + this.id + '-' + name + ')'; };
  // text: str may hold *stars* round the words in the accent gradient and _underscores_ for hot
  K.text = function (parent, x, y, str, cls, a) {
    var t = this.el('text', Object.assign({ x: x, y: y, class: cls || '' }, a || {}), parent), self = this;
    if (a && a.fill) t.style.fill = a.fill;
    String(str).split(/(\*[^*]+\*|_[^_]+_)/).forEach(function (part) {
      if (!part) return;
      var acc = /^\*.*\*$/.test(part), hot = /^_.*_$/.test(part);
      var sp = self.el('tspan', acc ? { fill: self.url('acc') } : hot ? { fill: self.url('hot') } : null, t);
      sp.textContent = acc || hot ? part.slice(1, -1) : part;
    });
    return t;
  };
  K.width = function (t) { try { return t.getComputedTextLength(); } catch (e) { return String(t.textContent).length * 7; } };
  // lines that rise out of a line (each in its own mask); o: lh, anchor, cls
  K.lines = function (parent, x, y, lines, cls, o) {
    o = o || {};
    var g = this.g(parent), lh = o.lh || 34, items = [];
    lines.forEach(function (ln, i) {
      var yy = y + i * lh, id = this.id + '-c' + (++uid);
      var cp = this.el('clipPath', { id: id, clipPathUnits: 'userSpaceOnUse' }, this.defs);
      this.el('rect', { x: -40, y: yy - lh * 1.02, width: 440, height: lh * 1.32 }, cp);
      var m = this.g(g, { 'clip-path': 'url(#' + id + ')' });
      items.push(this.text(m, x, yy, ln, cls, o.anchor ? { 'text-anchor': o.anchor } : null));
    }, this);
    return { g: g, items: items, lh: lh };
  };
  K.rect = function (parent, x, y, w, h, rx, a) { return this.el('rect', Object.assign({ x: x, y: y, width: w, height: h, rx: rx || 0 }, a || {}), parent); };
  K.path = function (parent, dd, a) { return this.el('path', Object.assign({ d: dd }, a || {}), parent); };
  K.circle = function (parent, x, y, r, a) { return this.el('circle', Object.assign({ cx: x, cy: y, r: r }, a || {}), parent); };
  K.line = function (parent, x1, y1, x2, y2, a) { return this.path(parent, 'M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2, a); };
  // line icons on a 24 grid
  var ICONS = {
    users: 'M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.6-3.6 3.2-5.6 6.5-5.6s5.9 2 6.5 5.6M16 4.8a3.3 3.3 0 0 1 0 6.4M18.6 14.6c1.6.8 2.6 2.6 2.9 5.4',
    user: 'M12 11.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 21c.7-4 3.6-6.3 7.5-6.3s6.8 2.3 7.5 6.3',
    doc: 'M6 2.8h8.5L19 7.3v13.9H6zM14.5 2.8v4.5H19M9 12h7M9 15.5h7M9 9h3',
    x: 'M6 6l12 12M18 6 6 18',
    check: 'M4.5 12.5l5 5L19.5 7',
    eye: 'M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    alert: 'M12 3.5 22 20.5H2zM12 10v5M12 17.6v.2',
    spark: 'M12 2.5l2.1 6.2 6.4 2.3-6.4 2.3L12 19.5l-2.1-6.2-6.4-2.3 6.4-2.3zM19 16.5l.8 2.2 2.2.8-2.2.8L19 22.5l-.8-2.2-2.2-.8 2.2-.8z',
    trend: 'M3 17l6-6 4 4 8-8M15 7h6v6',
    diamond: 'M12 3l9 9-9 9-9-9z',
    bolt: 'M13 2.5 4.5 13.5H12L11 21.5l8.5-11H12z',
    bell: 'M6 16.5V11a6 6 0 1 1 12 0v5.5l1.8 2H4.2zM10 21h4'
  };
  K.icon = function (parent, name, x, y, size, a) {
    var s = (size || 24) / 24, w = this.g(parent);
    var g = this.g(w, { transform: 'translate(' + x + ' ' + y + ') scale(' + s + ')' });
    this.path(g, ICONS[name], Object.assign({ class: 'st-ico', 'stroke-width': (1.9 / s).toFixed(2) }, a || {}));
    return w;
  };
  // a pill with a label (and a dot of colour)
  K.chip = function (parent, x, y, label, o) {
    o = o || {};
    var g = this.g(parent, { class: 'st-chip' + (o.cls ? ' ' + o.cls : '') });
    var h = o.h || 26, pad = o.pad || 11, dot = o.dot ? 12 : 0;
    var bg = this.rect(g, 0, -h / 2, 10, h, h / 2, { class: 'st-chip-bg' });
    if (o.dot) this.circle(g, pad + 3, 0, 3.2, { fill: o.dot });
    var t = this.text(g, pad + dot, 0.5, label, 'st-chip-t', { 'dominant-baseline': 'middle' });
    var w = Math.ceil(this.width(t)) + pad * 2 + dot;
    bg.setAttribute('width', w);
    g.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
    return { g: g, w: w, h: h, x: x, y: y };
  };

  // timing
  K.at = function (beats) { return beats * this.B; };
  // a scene: hidden outside [t0, t1)
  K.scene = function (t0, t1, parent) {
    var g = this.g(parent);
    this.tl.set(g, { autoAlpha: 0 }, 0);
    this.tl.set(g, { autoAlpha: 1 }, t0);
    if (t1 != null) this.tl.set(g, { autoAlpha: 0 }, t1);
    return g;
  };
  // lines rise in (and later leave upwards)
  K.rise = function (L, at, o) {
    o = o || {};
    var tl = this.tl, lh = L.lh;
    L.items.forEach(function (tx, i) {
      tl.fromTo(tx, { y: REDUCE ? 0 : lh * 1.3, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: o.dur || 0.9, ease: 'expo.out' }, at + i * (o.stagger == null ? 0.08 : o.stagger));
    });
    if (o.out != null) this.leave(L, o.out);
    return L;
  };
  K.leave = function (L, at) {
    var tl = this.tl, lh = L.lh;
    L.items.forEach(function (tx, i) {
      tl.to(tx, { y: REDUCE ? 0 : -lh * 1.6, autoAlpha: 0, duration: 0.4, ease: 'power3.in' }, at + i * 0.04);
    });
  };
  // fade (and slide) in or out
  K.inn = function (e, at, o) {
    o = o || {};
    var from = { opacity: 0 }, to = { opacity: o.to == null ? 1 : o.to, duration: o.dur || 0.6, ease: o.ease || 'expo.out' };
    if (!REDUCE) { if (o.y != null) { from.y = o.y; to.y = 0; } if (o.x != null) { from.x = o.x; to.x = 0; } if (o.s != null) { from.scale = o.s; to.scale = 1; to.svgOrigin = o.origin; from.svgOrigin = o.origin; } }
    this.tl.fromTo(e, from, to, at);
    return e;
  };
  K.out = function (e, at, o) {
    o = o || {};
    var to = { opacity: 0, duration: o.dur || 0.35, ease: 'power2.in' };
    if (!REDUCE && o.y != null) to.y = o.y;
    if (!REDUCE && o.s != null) { to.scale = o.s; to.svgOrigin = o.origin; }
    this.tl.to(e, to, at);
    return e;
  };
  // pop in from small, with a little overshoot (origin: 'x y' in the frame)
  K.pop = function (e, at, origin, o) {
    o = o || {};
    this.tl.fromTo(e, { opacity: 0, scale: REDUCE ? 1 : o.from || 0.4, svgOrigin: origin }, { opacity: 1, scale: 1, svgOrigin: origin, duration: o.dur || 0.55, ease: o.ease || 'back.out(2.2)' }, at);
    return e;
  };
  // draw a path along its length
  K.draw = function (p, at, dur, ease) {
    p.setAttribute('pathLength', 1);
    p.style.strokeDasharray = '1 1';
    this.tl.fromTo(p, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: dur || 0.8, ease: ease || 'expo.out' }, at);
    return p;
  };
  // a band of light sweeps across a line of text (a copy of it, filled with a moving gradient)
  K.shine = function (tx, at, dur) {
    if (REDUCE) return;
    var id = this.id + '-sh' + (++uid), g = this.el('linearGradient', { id: id, gradientUnits: 'userSpaceOnUse', x1: -120, y1: 0, x2: 0, y2: 0 }, this.defs);
    [[0, 0], [0.45, 0], [0.5, 0.95], [0.55, 0], [1, 0]].forEach(function (st) { this.el('stop', { offset: st[0], 'stop-color': '#fff', 'stop-opacity': st[1] }, g); }, this);
    var c = tx.cloneNode(true);
    c.setAttribute('class', (c.getAttribute('class') || '') + ' st-shine'); c.style.fill = 'url(#' + id + ')';
    [].forEach.call(c.querySelectorAll('tspan'), function (sp) { sp.removeAttribute('fill'); });
    tx.parentNode.insertBefore(c, tx.nextSibling);
    this.each(function (t) {
      var u = (t - at) / (dur || 0.9);
      if (u < 0 || u > 1) { if (c.__on !== 0) { c.style.opacity = 0; c.__on = 0; } return; }
      c.__on = 1; c.style.opacity = 1;
      c.setAttribute('transform', tx.getAttribute('transform') || '');
      g.setAttribute('gradientTransform', 'translate(' + (-40 + u * 520).toFixed(1) + ' 0)');
    });
  };
  // the screen flashes white (a cut on a hit)
  K.flash = function (at, k) {
    if (REDUCE) return;
    this.tl.fromTo(this.flashEl, { opacity: (k || 1) * 0.9 }, { opacity: 0, duration: 0.5, ease: 'power2.out', immediateRender: false }, at);
  };
  // a number that counts (fmt: value -> text)
  K.count = function (t, at, dur, from, to, fmt) {
    var last = null;
    this.every.push(function (tt) {
      var u = expoOut((tt - at) / dur), v = lerp(from, to, u), s = fmt(v, u >= 1);
      if (s !== last) { t.textContent = s; last = s; }
    });
  };
  // per-frame work: fn(t, dt)
  K.each = function (fn) { this.every.push(fn); };
  // the colour-split shake of a glitch: two copies of e, offset in red and cyan, at the given hits
  K.glitch = function (e, hits, len) {
    var a = e.cloneNode(true), b = e.cloneNode(true), p = e.parentNode;
    a.setAttribute('class', (a.getAttribute('class') || '') + ' st-gl-r'); b.setAttribute('class', (b.getAttribute('class') || '') + ' st-gl-c');
    p.insertBefore(a, e); p.insertBefore(b, e);
    a.style.opacity = b.style.opacity = 0;
    [a, b].forEach(function (c) { c.querySelectorAll('tspan').forEach(function (s) { s.removeAttribute('fill'); }); });
    this.each(function (t) {
      var k = 0;
      for (var i = 0; i < hits.length; i++) { var age = t - hits[i]; if (age >= 0 && age < (len || 0.5)) k = Math.max(k, 1 - age / (len || 0.5)); }
      if (REDUCE) k = 0;
      if (!k && a.__k === 0) return;
      a.__k = k;
      var j = Math.floor(t * 30), dx = (hash(j, 1) - 0.5) * 9 * k, dy = (hash(j, 2) - 0.5) * 3 * k;
      a.setAttribute('transform', 'translate(' + (-3 * k + dx) + ' ' + dy + ')'); a.style.opacity = k ? 0.85 : 0;
      b.setAttribute('transform', 'translate(' + (3 * k - dx) + ' ' + (-dy) + ')'); b.style.opacity = k ? 0.85 : 0;
    });
  };

  /* ---------- a story, ready for reels.js ---------- */
  function make(r, def) {
    var tr = def.music && typeof def.music === 'object' ? def.music : null, B = tr && tr.bpm ? 60 / tr.bpm : BEAT;
    var st = { id: r.id, c1: r.c1, c2: r.c2, word: def.word, music: tr ? tr.at : def.music, track: null, B: B, shapes: def.shapes };
    // the plan: particle segments and sounds, as reels.js reads them
    var p = { seg: [], ev: [], steps: [], cue: {} };
    var pk = {
      B: B,
      seg: function (t0, dur, a, b, style) { p.seg.push({ t0: t0 * B, t1: (t0 + dur) * B, A: a, B: b, style: style || 0 }); },
      hold: function (t0, a) { p.seg.push({ t0: t0 * B, t1: t0 * B, A: a, B: a, style: 0 }); },
      ev: function (t, fx, k, shock, rate) { p.ev.push({ t: t * B, fx: fx, k: k || 1, shock: !!shock, rate: rate }); }
    };
    p.dur = def.plan(pk) * B;
    // (a track loops with the reel)
    if (tr) st.track = { src: tr.src, loop: [tr.at, tr.at + p.dur] };
    p.seg.sort(function (a, b) { return a.t0 - b.t0; });
    st.plan = p;
    // the pictures, in the order the film needs them (so they are built in that order)
    var order = [];
    p.seg.forEach(function (s) { [s.A, s.B].forEach(function (k2) { if (def.shapes[k2] && k2 !== 'word' && order.indexOf(k2) < 0) order.push(k2); }); });
    st.order = order;
    var L1 = lin(r.c1), L2 = lin(r.c2), u = new Float32Array(4), out = { u: u };
    st.fx = function (t) {
      out.c1 = out.c2 = null; out.cam = null; out.pipe = 0; out.chaos = 0; out.bright = 1; out.aberr = 0; out.streak = 0; out.clear = null; out.blur = 0;
      u[0] = u[1] = u[2] = u[3] = 0;
      def.fx(t, out, { B: B, keys: keys, lerp: lerp, clamp: clamp, smooth: smooth, inOut: inOut, mixc: mixc, lin: lin, c1: L1, c2: L2 });
      return out;
    };
    st.mount = function (host, api) {
      var k = new Kit(st, host, api);
      k.keys = keys; k.lerp = lerp; k.clamp = clamp; k.smooth = smooth; k.inOut = inOut; k.hash = hash;
      def.build(k);
      k.tl.set({}, {}, p.dur);
      st.kit = k;
      return k.tl;
    };
    st.update = function (t, dt) {
      var k = st.kit; if (!k) return;
      for (var i = 0; i < k.every.length; i++) k.every[i](t, dt);
    };
    return st;
  }

  W.Story = {
    define: function (id, def) { DEFS[id] = def; },
    get: function (r) { return DEFS[r.id] && W.gsap ? make(r, DEFS[r.id]) : null; },
    BEAT: BEAT
  };
})();
