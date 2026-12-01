/* film.js: runs the site as a short film you can scroll, drag and click.

   The page is a stack of chapters (the title, eleven projects and the end card), each one a full
   screen high. The scroll position is the film's clock: F = 2.5 means half way between the third
   and the fourth chapter. From F the film works out which two shapes the particles are between
   and how far along they are, where the camera is, and how far each chapter's text has come in or
   gone out (GSAP timelines, scrubbed). Explore (or Play) turns the scroll into a timeline that moves
   by itself, in step with the score. Around each project's shape its tech stack orbits in 3D.

   Without WebGL2 (or with ?lite in the URL) the chapters stay a plain, readable page. */
(function () {
  'use strict';
  var d = document, html = d.documentElement, W = window, gsap = W.gsap;
  function mq(q) { return !!(W.matchMedia && W.matchMedia(q).matches); }
  var REDUCE = mq('(prefers-reduced-motion: reduce)');
  var TOUCH = mq('(pointer: coarse)') && !mq('(pointer: fine)');
  var SMALL = Math.min(W.screen.width || 1e4, W.screen.height || 1e4) < 700;
  var MOBILE = TOUCH || SMALL;
  // Score and effects made for this site with ElevenLabs (see README); synthesised if missing.
  W.REEL_AUDIO = W.REEL_AUDIO || { score: 'assets/audio/score.mp3', whoosh: 'assets/audio/whoosh.mp3', impact: 'assets/audio/impact.mp3', riser: 'assets/audio/riser.mp3', tick: 'assets/audio/tick.mp3' };
  var Sound = W.Sound || { supported: false, on: false, enable: function () { return Promise.resolve(false); }, ready: function () { return Promise.resolve(); }, intensity: noop, whoosh: noop, impact: noop, riser: noop, tick: noop, shock: noop, duck: noop };
  function noop() {}
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function hexLin(h) {
    var n = parseInt(String(h).trim().replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(function (c) { return Math.pow(c / 255, 2.2); });
  }
  function mix3(a, b, t, out) { out = out || [0, 0, 0]; for (var i = 0; i < 3; i++) out[i] = a[i] + (b[i] - a[i]) * t; return out; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  var TAU = Math.PI * 2;

  var sections = [].slice.call(d.querySelectorAll('.ch'));
  var caseDlg = d.getElementById('case-dialog'), indexDlg = d.getElementById('index-dialog');
  var casesBox = d.getElementById('case-studies');

  /* How each chapter is filmed. shape = layer in the engine (see GEN below); style = the
     transition into this chapter (0 swirl, 1 burst, 2 warp, 3 rise); region = where the shape sits,
     [centre x, centre y, half width, half height] in screen units from -1 to 1 (P = portrait);
     hold = seconds the reel rests on it when it plays by itself (a chapter and its glide make
     whole bars of the score, so every cut lands on a beat); orbit = [ring width, height / width]
     for the tech stack's ring. */
  var FILM = {
    top: { shape: 1, style: 0, sway: 0.06, gain: 0.6, region: [0, 0.14, 0.5, 0.28], regionP: [0, 0.3, 0.84, 0.18], drag: 0.4, hold: 5.2 },
    xsta: { shape: 12, style: 3, sway: 0.3, pitch: 0.04, fit: [1.0, 1.04], hold: 7.4, orbit: [1.9, 0.24] },
    jobscanner: { shape: 13, style: 0, spin: 0.05, pitch: 0.62, fit: [1.06, 1.0], hold: 7.4, orbit: [1.1, 0.56] },
    hotelops: { shape: 2, style: 3, spin: 0.16, pitch: 0.16, fit: [1.45, 1] },
    logistics: { shape: 3, style: 0, spin: 0.12, pitch: 0.3, roll: -0.41 },
    fleet: { shape: 4, style: 2, yaw: -0.2, fit: [1.05, 1.7], gain: 0.85, drag: 0.5 },
    assistants: { shape: 5, style: 1, sway: 0.45, pitch: 0.12 },
    sitevisit: { shape: 6, style: 3, spin: 0.1, pitch: 0.2, fit: [1.25, 1.1] },
    icontact: { shape: 7, style: 0, fit: [1.05, 1.05], drag: 0.35 },
    turkic: { shape: 8, style: 1, spin: 0.14, pitch: 0.05, fit: [1.12, 1] },
    bricktrack: { shape: 9, style: 3, spin: 0.2, pitch: 0.32, fit: [1.45, 1] },
    kg: { shape: 10, style: 2, spin: 0.1, pitch: 0.15, fit: [1.12, 1.12] },
    contact: { shape: 11, style: 0, sway: 0.16, gain: 0.42, region: [0, 0.5, 0.2, 0.19], regionP: [0, 0.46, 0.4, 0.17], drag: 0.5, hold: 6 }
  };

  var CH = sections.map(function (s, i) {
    var cs = s.style;
    return {
      i: i, el: s, id: s.id, frame: s.querySelector('.frame'),
      film: FILM[s.id] || FILM.hotelops,
      side: i % 2 ? 1 : -1,
      title: s.getAttribute('data-title') || (s.querySelector('h1, h2') || {}).textContent || '',
      c1: hexLin(cs.getPropertyValue('--c1') || '#4cc9ff'), c2: hexLin(cs.getPropertyValue('--c2') || '#a78bfa'),
      caseId: (s.querySelector('[data-case]') || { getAttribute: function () { return null; } }).getAttribute('data-case')
    };
  });
  var n = CH.length;
  var byId = {};
  // side: where the shape sits (1 right, -1 left); the text takes the other half.
  CH.forEach(function (c) { byId[c.id] = c; c.el.setAttribute('data-text', c.side > 0 ? 'left' : 'right'); });
  // Old addresses from the CV version of the site keep working.
  var ALIAS = { work: 'hotelops', experience: 'top', skills: 'top', numbers: 'top', 'case-studies': 'hotelops' };

  /* ---------- case studies and the project index (both modes) ---------- */
  var openCaseId = null;
  function caseList() { return CH.filter(function (c) { return c.caseId; }); }
  function openCase(id, fromFilm) {
    var art = casesBox && casesBox.querySelector('#' + id);
    if (!art || !caseDlg) return false;
    var body = caseDlg.querySelector('.dlg-body'), list = caseList(), idx = list.findIndex(function (c) { return c.caseId === id; });
    body.innerHTML = art.innerHTML;
    var h = body.querySelector('h3'); if (h) h.id = 'case-dialog-title';
    var ch = list[idx];
    if (ch) caseDlg.style.setProperty('--accent', ch.el.style.getPropertyValue('--c1'));
    caseDlg.querySelector('.dlg-count').textContent = pad2(idx + 1) + ' / ' + pad2(list.length);
    var next = list[(idx + 1) % list.length];
    var nb = caseDlg.querySelector('[data-next-title]'); if (nb) nb.textContent = next.title;
    openCaseId = id;
    if (!caseDlg.open) { if (caseDlg.showModal) caseDlg.showModal(); else caseDlg.setAttribute('open', ''); }
    body.scrollTop = 0;
    caseDlg.querySelector('.dlg-close').focus({ preventScroll: true });
    setHash(id);
    if (hooks.caseOpen) hooks.caseOpen(ch, fromFilm);
    return true;
  }
  function stepCase(dir) {
    var list = caseList(), idx = list.findIndex(function (c) { return c.caseId === openCaseId; });
    var c = list[(idx + dir + list.length) % list.length];
    Sound.tick();
    openCase(c.caseId);
  }
  var hooks = {}, quietFocus = false;
  function setHash(id) {
    try { history.replaceState(null, '', id && id !== 'top' ? '#' + id : location.pathname + location.search); } catch (e) { /* file:// */ }
  }
  if (caseDlg) {
    caseDlg.addEventListener('click', function (e) {
      if (e.target === caseDlg) caseDlg.close();
      var b = e.target.closest('[data-step]');
      if (b) stepCase(+b.getAttribute('data-step'));
      if (e.target.closest('[data-close]')) caseDlg.close();
    });
    caseDlg.addEventListener('close', function () {
      var id = openCaseId; openCaseId = null;
      if (hooks.caseClose) hooks.caseClose(id);
    });
    caseDlg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') stepCase(1); else if (e.key === 'ArrowLeft') stepCase(-1);
    });
  }
  // the project index ("Projects" in the top bar)
  if (indexDlg) {
    var ol = indexDlg.querySelector('.index-list');
    CH.forEach(function (c) {
      var li = d.createElement('li'), b = d.createElement('button'), ctx = c.el.querySelector('.ch-ctx, .ch-kicker');
      b.type = 'button'; b.setAttribute('data-go', c.i); b.style.setProperty('--accent', c.el.style.getPropertyValue('--c1'));
      b.innerHTML = '<span class="ix-n"></span><span class="ix-t"></span><span class="ix-s"></span>';
      b.querySelector('.ix-n').textContent = c.i === 0 ? '▶' : c.i === n - 1 ? '✦' : pad2(c.i);
      b.querySelector('.ix-t').textContent = c.title;
      b.querySelector('.ix-s').textContent = ctx ? ctx.textContent : '';
      li.appendChild(b); ol.appendChild(li);
    });
    indexDlg.addEventListener('click', function (e) {
      if (e.target === indexDlg || e.target.closest('[data-close]')) { indexDlg.close(); return; }
      var b = e.target.closest('[data-go]');
      if (!b) return;
      var k = +b.getAttribute('data-go'), f = CH[k].frame.querySelector('a[href], button');
      indexDlg.close();
      if (hooks.go) hooks.go(k); else CH[k].el.scrollIntoView();
      // carry the focus to the chapter picked, so the next Tab continues from there
      if (f) { quietFocus = true; f.focus({ preventScroll: true }); quietFocus = false; }
    });
  }
  function openIndex() { if (indexDlg && !indexDlg.open) { indexDlg.showModal(); Sound.tick(); if (hooks.indexOpen) hooks.indexOpen(); } }
  d.addEventListener('click', function (e) {
    var o = e.target.closest('[data-open="index"]');
    if (o) { e.preventDefault(); openIndex(); }
  });

  /* ---------- the title's rotating word (both modes) ---------- */
  // "I build ..." cycles through what I build; each new phrase decodes letter by letter while
  // the box eases to its width. Runs only while the title is on screen, and not at all for
  // reduced motion (screen readers get the whole list once, from a hidden sentence).
  var titleWord = (function () {
    var el = d.querySelector('.title-word');
    var api = { measure: noop, on: function (fn) { isOn = fn; } }, isOn = function () { return true; };
    if (!el || REDUCE) return api;
    var words = (el.getAttribute('data-words') || el.textContent).split('|'), k = 0, from = '', to = el.textContent, T0 = 0, raf = 0, widths = [];
    var GL = 'abcdefghijklmnopqrstuvwxyz0123456789<>/#+=*';
    api.measure = function () {
      var m = el.cloneNode(false);
      m.style.cssText = 'position:absolute;visibility:hidden;width:auto;white-space:nowrap';
      el.parentNode.appendChild(m);
      widths = words.map(function (w) { m.textContent = w; return m.getBoundingClientRect().width; });
      m.remove();
      el.style.width = Math.ceil(widths[k] + 2) + 'px';
    };
    function frame(now) {
      var u = Math.min(1, (now - T0) / 900), L = Math.round(from.length + (to.length - from.length) * Math.min(1, u * 1.7)), str = '';
      for (var i = 0; i < L; i++) {
        var p = i / Math.max(1, L);
        if (u >= 0.32 + 0.62 * p) str += to[i] || '';
        else if (u >= 0.28 * p) str += (to[i] || from[i]) === ' ' ? ' ' : GL[(Math.random() * GL.length) | 0];
        else str += from[i] || '';
      }
      el.textContent = u >= 1 ? to : str;
      if (u < 1) raf = requestAnimationFrame(frame);
    }
    function step() {
      setTimeout(step, 2600);
      if (!isOn()) return;
      from = el.textContent; k = (k + 1) % words.length; to = words[k];
      if (widths[k]) el.style.width = Math.ceil(widths[k] + 2) + 'px';
      T0 = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
    }
    setTimeout(step, 2600);
    return api;
  })();

  /* ---------- choose the mode ---------- */
  var E = null, lite = /[?&]lite\b/.test(location.search);
  if (!lite && gsap && W.Engine && W.Shapes) {
    E = W.Engine.create(d.getElementById('stage'), {
      N: MOBILE ? 49152 : 98304, layers: 14, count: MOBILE ? 32768 : 65536,
      maxDpr: 2, maxPixels: MOBILE ? 1.5e6 : 2.6e6
    });
  }
  if (!E) { liteMode(); return; }
  html.classList.add('film');

  /* ---------- shapes ---------- */
  var FONT = "900 {px} Archivo, 'Arial Black', 'Helvetica Neue', Arial, sans-serif";
  var PORTRAIT = W.innerWidth / W.innerHeight < 0.95;
  var GEN = [
    function (N) { return Shapes.scatter(N); },
    function (N) { return Shapes.text(N, PORTRAIT ? ['BERKAY', 'ÖZDEMİR'] : ['BERKAY ÖZDEMİR'], FONT, 7, { px: 200, edge: 0.34, stretch: 'expanded' }); },
    function (N) { return Shapes.hotel(N); },
    function (N) { return Shapes.globe(N); },
    function (N) { return Shapes.speed(N, FONT); },
    function (N) { return Shapes.network(N); },
    function (N) { return Shapes.house(N); },
    function (N) { return Shapes.eye(N); },
    function (N) { return Shapes.tree(N); },
    function (N) { return Shapes.bricks(N); },
    function (N) { return Shapes.graph(N); },
    function (N) { return Shapes.mark(N, FONT); },
    function (N) { return Shapes.reel(N); },
    function (N) { return Shapes.radar(N); }
  ];
  var ready = [], boxes = [], namePortrait = PORTRAIT;
  function ensure(i) {
    if (ready[i]) return;
    var s = GEN[i](E.N);
    boxes[i] = s.box; E.setShape(i, s); ready[i] = true;
    if (i === 1) namePortrait = PORTRAIT;
    CH.forEach(function (c) { if (c.film.shape === i) { c.expo = null; shapeVars(c); measureOrbit(c); } });
  }
  E.onRestore = function () { ready = []; };
  // Build the rest in the background, one per frame, nearest chapter first.
  function backgroundBuild() {
    var k = Math.round(Fv), best = -1, bestD = 1e9;
    for (var i = 0; i < GEN.length; i++) {
      if (ready[i]) continue;
      var c = CH.findIndex(function (ch) { return ch.film.shape === i; }), dd = c < 0 ? 50 : Math.abs(c - k);
      if (dd < bestD) { bestD = dd; best = i; }
    }
    if (best >= 0) ensure(best);
  }
  var GALAXY = { i: -1, film: { shape: 0, style: 0, spin: 0.02, pitch: 0.95, gain: 0.85, fixed: 1.1 }, c1: hexLin('#4cc9ff'), c2: hexLin('#a78bfa'), side: 1 };

  /* ---------- the tech stack in orbit (DOM; moved each frame by orbitFrame) ---------- */
  // Each project's stack list becomes labels on a ring around its shape. The list itself stays
  // in the page for screen readers; the orbit is decoration (aria-hidden).
  var SVGNS = 'http://www.w3.org/2000/svg', stage = d.getElementById('stage');
  var orbitsBox = d.createElement('div');
  orbitsBox.className = 'orbits'; orbitsBox.setAttribute('aria-hidden', 'true');
  stage.parentNode.insertBefore(orbitsBox, stage.nextSibling);
  CH.forEach(function (c) {
    var items = [].slice.call(c.el.querySelectorAll('.ch-stack li'));
    if (!items.length) return;
    var el = d.createElement('div'), svg = d.createElementNS(SVGNS, 'svg'), back = d.createElementNS(SVGNS, 'path'), front = d.createElementNS(SVGNS, 'path');
    el.className = 'orbit';
    el.style.setProperty('--c1', c.el.style.getPropertyValue('--c1'));
    el.style.setProperty('--c2', c.el.style.getPropertyValue('--c2'));
    svg.setAttribute('class', 'orbit-ring');
    back.setAttribute('class', 'ring-back'); front.setAttribute('class', 'ring-front');
    back.setAttribute('pathLength', '1'); front.setAttribute('pathLength', '1');
    svg.appendChild(back); svg.appendChild(front); el.appendChild(svg);
    var comet = d.createElement('i'); comet.className = 'orbit-comet'; el.appendChild(comet);
    var o = { el: el, back: back, front: front, comet: comet, labels: [], t0: -1, on: false, maxW: 0, maxH: 0, edge: 0 };
    items.forEach(function (li, j) {
      var lab = d.createElement('span'), b = d.createElement('b'), txt = li.textContent.trim();
      lab.className = 'orb'; lab.appendChild(d.createElement('i')); b.textContent = txt; lab.appendChild(b); el.appendChild(lab);
      o.labels.push({ el: lab, b: b, text: txt, th: j / items.length * TAU, shown: txt, landed: false, scrT: 0 });
    });
    el.style.display = 'none';
    orbitsBox.appendChild(el);
    c.orbit = o;
  });
  // The labels' sizes, and where the chapter's text begins (the ring keeps clear of it).
  function measureOrbit(c, labels) {
    var o = c.orbit;
    if (!o) return;
    if (labels) {
      // (an orbit that is off has display: none, so show it unseen for a moment to measure it)
      var shown = o.el.style.display;
      o.el.style.visibility = 'hidden'; o.el.style.display = '';
      o.maxW = 0; o.maxH = 0;
      o.labels.forEach(function (L) {
        L.b.style.minWidth = ''; L.b.textContent = L.text; L.shown = L.text;
        o.maxW = Math.max(o.maxW, L.el.offsetWidth); o.maxH = Math.max(o.maxH, L.el.offsetHeight);
        L.b.style.minWidth = L.b.offsetWidth + 'px';
      });
      o.el.style.display = shown; o.el.style.visibility = '';
    }
    var fr = c.frame.getBoundingClientRect(), first = c.frame.querySelector('.ch-n') || c.frame.firstElementChild;
    o.edge = PORTRAIT ? fr.top + (first ? first.offsetTop : 0) : c.side > 0 ? fr.right : fr.left;
  }
  function measureOrbits() { CH.forEach(function (c) { measureOrbit(c, true); }); }

  /* ---------- layout ---------- */
  var VW, VH, ASPECT, HH, HW, CW, CHh, tops = [], CAM_D = 6, FOV = 30 * Math.PI / 180;
  function measure() {
    VW = W.innerWidth; VH = W.innerHeight;
    // the stage can be taller than the visible window on phones (it covers the hidden address bar)
    CW = stage.clientWidth || VW; CHh = stage.clientHeight || VH;
    ASPECT = CW / CHh;
    var wasPortrait = PORTRAIT;
    PORTRAIT = VW / VH < 0.95;
    html.classList.toggle('portrait', PORTRAIT);
    HH = CAM_D * Math.tan(FOV / 2); HW = HH * ASPECT;
    var y = W.scrollY;
    tops = sections.map(function (s) { return s.getBoundingClientRect().top + y; });
    if (wasPortrait !== PORTRAIT && ready[1]) { ready[1] = false; ensure(1); }
    CH.forEach(function (c) { c.expo = null; shapeVars(c); });
    measureOrbits();
    titleWord.measure();
  }
  // Tell the CSS where a chapter's shape is on screen, so the text can sit around it.
  function shapeVars(c) {
    var sh = c.film.shape;
    if (!ready[sh] || !HH) return;
    var r = region(c), s = fitScale(c, r), cy = (1 - r[1]) * CHh / 2, hh = boxes[sh][1] * s / HH * CHh / 2;
    c.frame.style.setProperty('--shape-top', (cy - hh).toFixed(1) + 'px');
    c.frame.style.setProperty('--shape-bottom', (cy + hh).toFixed(1) + 'px');
  }
  measure();
  function region(ch) {
    var f = ch.film;
    if (PORTRAIT) return f.regionP || [0, 0.42, 0.8, 0.34];
    return f.region || [ch.side * 0.45, 0.02, 0.4, 0.62];
  }
  function fitScale(ch, r) {
    var f = ch.film, box = boxes[f.shape] || [1, 1], fit = f.fit || [1, 1];
    if (f.fixed) return f.fixed;
    return Math.min(r[2] * HW / (box[0] * fit[0]), r[3] * HH / (box[1] * fit[1]));
  }

  /* ---------- engine state ---------- */
  function T() { return { layer: 0, fx: 0, pos: [0, 0, 0], rot: [0, 0, 0], scale: 1, c1: [1, 1, 1], c2: [1, 1, 1], gain: 1 }; }
  var S = {
    time: 0, A: T(), B: T(), morph: 0, style: 0, mid: [0, 0, 0],
    cam: { pos: [0, 0, CAM_D], target: [0, 0, 0], roll: 0, fov: FOV },
    focus: CAM_D, aperture: 0.0025, size: MOBILE ? 0.0085 : 0.0075, bright: 0.55, chaos: 0, countGain: 1,
    look: [0, 0, 1], mouse: new Float32Array([9, 9, 0, 0]), trail: new Float32Array(32), shock: new Float32Array(8),
    dust: { count: MOBILE ? 1100 : 2400, c1: [0.1, 0.2, 0.4], c2: [0.3, 0.2, 0.5], size: 0.02, aperture: 0.055, bright: 0.45 },
    post: {
      threshold: 0.9, knee: 0.6, bloom: 0.5, streak: 0.42, exposure: 1, zoom: 0, aberr: 0.0022, flash: 0, flashCol: [1, 1, 1],
      grain: 0.045, vig: 0.9, fade: 0, bg0: [0.0035, 0.0045, 0.008], bg1: [0, 0, 0], glow: [0, 0], center: [0.5, 0.5], streakCol: [0.5, 0.7, 1.0]
    }
  };
  // short-lived extras added on top (flashes, kicks), tweened by GSAP
  var FX = { flash: 0, aberr: 0, zoom: 0, chaos: 0, bloom: 0, shake: 0 };
  var dragYaw = 0, dragV = 0, gaze = [0, 0], blink = { t: 0, next: 3 };
  var tmp = [0, 0];

  function fillT(o, ch, time) {
    var f = ch.film, r = ch.i < 0 ? [0, 0, 1, 1] : region(ch), s = fitScale(ch, r);
    o.layer = f.shape; o.fx = f.shape;
    o.pos[0] = r[0] * HW; o.pos[1] = r[1] * HH; o.pos[2] = 0;
    o.rot[0] = (f.yaw || 0) + (f.spin || 0) * time + (f.sway ? Math.sin(time * 0.35) * f.sway : 0) + dragYaw * (f.drag == null ? 1 : f.drag);
    o.rot[1] = (f.pitch || 0) + mouseS[1] * 0.06;
    o.rot[2] = f.roll || 0;
    o.scale = s;
    o.c1 = ch.c1; o.c2 = ch.c2;
    o.gain = (f.gain || 1) * expo(ch);
  }
  // Keep the light per pixel about the same on every screen. A shape drawn smaller (a phone, a
  // narrow window) packs its particles closer together and would glow much brighter than on a
  // 16:9 desktop, where the looks were set.
  var K_SIZE = 0;
  function expo(ch) {
    if (ch.i < 0 || ch.film.shape === 1 || ch.film.fixed || !boxes[ch.film.shape]) return 1;
    if (ch.expo != null) return ch.expo;
    if (!K_SIZE) K_SIZE = (65536 * 0.0075 * 0.0075) / (COUNT_BASE * S.size * S.size);
    var f = ch.film, box = boxes[f.shape], fit = f.fit || [1, 1], r = f.region || [0, 0.02, 0.4, 0.62];
    var sRef = Math.min(r[2] * HH * 16 / 9 / (box[0] * fit[0]), r[3] * HH / (box[1] * fit[1]));
    var sNow = fitScale(ch, region(ch));
    return (ch.expo = clamp(Math.pow(sNow * sNow / (sRef * sRef) * K_SIZE, 0.7), 0.45, 1));
  }

  /* ---------- chapter text: one scrubbed timeline per chapter ---------- */
  var TL = [], splits = [];
  function count(el, tl, at, dur) {
    var to = +el.getAttribute('data-count'), pre = el.getAttribute('data-prefix') || '', suf = el.getAttribute('data-suffix') || '', o = { v: 0 };
    var fmt = function () { el.textContent = pre + Math.round(o.v).toLocaleString('en-US') + suf; };
    tl.fromTo(o, { v: 0 }, { v: to, duration: dur, ease: 'power2.out', onUpdate: fmt, onStart: fmt }, at);
  }
  function buildTimelines() {
    splits.forEach(function (s) { s.revert(); }); splits = [];
    TL.forEach(function (t) { t.kill(); });
    TL = CH.map(function (ch) {
      var fr = ch.frame, tl = gsap.timeline({ paused: true });
      var title = fr.querySelector('.ch-title, .end-title'), pitch = fr.querySelector('.ch-pitch, .end-line'), big = fr.querySelector('.ch-big');
      var role = fr.querySelector('.ch-role');
      var others = [].slice.call(fr.children).filter(function (el) { return el !== title && el !== pitch && el !== big && el !== role && !el.classList.contains('sr-only') && el.tagName !== 'H1'; });
      if (REDUCE || !W.SplitText) {
        var all = others.concat([title, pitch, role].filter(Boolean));
        tl.fromTo(all, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'none' }, 0.2);
        tl.to(all, { opacity: 0, duration: 0.2, ease: 'none' }, 0.6);
      } else {
        tl.fromTo(others, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.16, stagger: 0.028, ease: 'power3.out' }, 0.14);
        tl.to(others, { opacity: 0, y: -22, duration: 0.13, stagger: 0.018, ease: 'power2.in' }, 0.56);
        if (title) {
          var st = W.SplitText.create(title, { type: 'words,chars', charsClass: 'char' }); splits.push(st);
          gsap.set(title, { perspective: 600 });
          tl.fromTo(st.chars, { opacity: 0, yPercent: 115, rotateX: -85 }, { opacity: 1, yPercent: 0, rotateX: 0, duration: 0.2, stagger: { amount: 0.09 }, ease: 'power4.out' }, 0.17);
          tl.to(st.chars, { opacity: 0, yPercent: -90, rotateX: 70, duration: 0.15, stagger: { amount: 0.06 }, ease: 'power3.in' }, 0.54);
        }
        if (pitch) {
          var sp = W.SplitText.create(pitch, { type: 'lines', mask: 'lines', linesClass: 'line' }); splits.push(sp);
          tl.fromTo(sp.lines, { yPercent: 105 }, { yPercent: 0, duration: 0.17, stagger: 0.022, ease: 'power3.out' }, 0.24);
          tl.to(sp.lines, { yPercent: -105, duration: 0.13, stagger: 0.015, ease: 'power2.in' }, 0.55);
        }
        if (big) {
          tl.fromTo(big, { opacity: 0, x: -ch.side * 80 }, { opacity: 1, x: 0, duration: 0.36, ease: 'power2.out' }, 0.12);
          tl.to(big, { opacity: 0, x: ch.side * 80, duration: 0.3, ease: 'power2.in' }, 0.56);
        }
        // My role: the accent bar grows, the label slides in, the words come into focus one by one.
        if (role) {
          var rk = role.querySelector('.role-k'), rt = role.querySelector('.role-t');
          var sr = W.SplitText.create(rt, { type: 'words', wordsClass: 'w' }); splits.push(sr);
          tl.fromTo(role, { opacity: 0, '--bar': 0 }, { opacity: 1, '--bar': 1, duration: 0.2, ease: 'power3.out' }, 0.2);
          tl.fromTo(rk, { opacity: 0, x: -16 }, { opacity: 1, x: 0, duration: 0.14, ease: 'power3.out' }, 0.22);
          tl.fromTo(sr.words, { opacity: 0, y: 9, filter: 'blur(5px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.11, stagger: { amount: 0.11 }, ease: 'power2.out' }, 0.25);
          tl.to(role, { opacity: 0, y: -20, duration: 0.13, ease: 'power2.in' }, 0.565);
        }
        // the title's lockup: the lines draw out from the middle while the letters close up
        var idLines = fr.querySelectorAll('.id-line'), idText = fr.querySelector('.id-text');
        if (idLines.length) tl.fromTo(idLines, { scaleX: 0 }, { scaleX: 1, duration: 0.24, ease: 'power3.out' }, 0.2);
        if (idText) tl.fromTo(idText, { letterSpacing: '0.75em', opacity: 0 }, { letterSpacing: '0.24em', opacity: 1, duration: 0.26, ease: 'power3.out' }, 0.15);
      }
      // the numbers count up, and land before the chapter comes to rest (progress 0.5)
      [].forEach.call(fr.querySelectorAll('[data-count]'), function (el, j) { count(el, tl, 0.26 + j * 0.03, 0.16); });
      tl.set({}, {}, 1);
      tl.progress(0);
      ch.p = -1;
      fr.classList.toggle('off', ch.i !== Math.round(Fv));
      return tl;
    });
  }

  /* ---------- scrolling ---------- */
  var lenis = null, F = 0, Fv = 0, jump = null, playing = false, hold = 0, gliding = false, introOn = false, introTL = null;
  var GLIDE = 2.2, scrollTween = null, START = [], acc = 0;
  // How long the reel rests on chapter k when it plays by itself, and when each chapter starts.
  function holdOf(k) { return CH[clamp(k, 0, n - 1)].film.hold || 5.6; }
  for (var kk = 0; kk < n; kk++) { START[kk] = acc; acc += holdOf(kk) + GLIDE; }
  if (!TOUCH && !REDUCE && W.Lenis) {
    lenis = new W.Lenis({ lerp: 0.085, wheelMultiplier: 0.85, smoothWheel: true, syncTouch: false, autoRaf: false });
  }
  if (TOUCH && !REDUCE) html.classList.add('snap');
  function yNow() { return lenis ? lenis.scroll : W.scrollY; }
  function yToF(y) {
    if (y <= tops[0]) return 0;
    for (var k = 0; k < n - 1; k++) if (y < tops[k + 1]) return k + (y - tops[k]) / Math.max(1, tops[k + 1] - tops[k]);
    return n - 1;
  }
  function scrollToY(y, dur, done) {
    if (lenis) {
      if (!dur) { lenis.scrollTo(y, { immediate: true, force: true }); if (done) done(); return; }
      lenis.scrollTo(y, { duration: dur, easing: function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }, force: true, lock: false, onComplete: done });
      return;
    }
    html.classList.add('no-snap');
    if (scrollTween) scrollTween.kill();
    if (!dur) { W.scrollTo(0, y); requestAnimationFrame(function () { html.classList.remove('no-snap'); }); if (done) done(); return; }
    var o = { y: W.scrollY };
    scrollTween = gsap.to(o, { y: y, duration: dur, ease: 'power3.inOut', onUpdate: function () { W.scrollTo(0, o.y); }, onComplete: function () { scrollTween = null; html.classList.remove('no-snap'); if (done) done(); } });
  }
  // Move to chapter k. Neighbours glide; far chapters cut straight there with a direct morph.
  function go(k, opts) {
    opts = opts || {};
    k = clamp(k | 0, 0, n - 1);
    if (introOn) skipIntro();
    var dist = Math.abs(k - Fv);
    if (dist < 0.01) return;
    Sound.tick();
    if (REDUCE || opts.instant) { scrollToY(tops[k], 0); Fv = k; return; }
    if (dist <= 1.05) { gliding = true; scrollToY(tops[k], opts.dur || 1.5, function () { gliding = false; hold = 0; }); return; }
    startJump(chapterAt(Fv), CH[k], 1.5);
    scrollToY(tops[k], 0);
  }
  function chapterAt(x) { return CH[clamp(Math.round(x), 0, n - 1)]; }
  function startJump(a, b, dur) {
    jump = { a: a, b: b, t: 0, dur: dur, style: b.film.style, whoosh: false, hit: false };
  }
  hooks.go = function (k) { go(k); };

  /* ---------- the intro: the galaxy, then the name ---------- */
  var intro = { m: 0, dist: 13 };
  var letterbox = d.querySelector('.letterbox');
  function playIntro() {
    introOn = true;
    html.classList.add('intro');
    var tl = gsap.timeline({ onComplete: endIntro });
    tl.to(S.post, { fade: 1, duration: 1.6, ease: 'power2.out' }, 0.1)
      .fromTo(intro, { dist: 13 }, { dist: CAM_D, duration: 3.8, ease: 'power3.inOut' }, 0)
      .add(function () { Sound.whoosh(1, 0.8); }, 1.1)
      .fromTo(intro, { m: 0 }, { m: 1, duration: 2.5, ease: 'power2.inOut' }, 1.1)
      .add(function () { impact(1); }, 3.35)
      .to(letterbox, { '--lb': 0, duration: 1.2, ease: 'power3.inOut' }, 3.3)
      .fromTo(TL[0], { progress: 0 }, { progress: 0.5, duration: 1.5, ease: 'none' }, 3.1)
      .add(function () { html.classList.remove('intro'); }, 3.6);
    introTL = tl;
  }
  function endIntro() {
    introOn = false; introTL = null;
    html.classList.remove('intro');
    gsap.set(letterbox, { '--lb': 0 }); S.post.fade = 1;
    Fv = 0;
  }
  function skipIntro() { if (introTL) introTL.progress(1); }

  // The hit at the end of a transition: flash, aberration and a bloom kick.
  function impact(k) {
    if (REDUCE) return;
    Sound.impact(k);
    gsap.fromTo(FX, { flash: 0.1 * k, aberr: 0.01 * k, bloom: 0.4 * k, chaos: 0.4 * k }, { flash: 0, aberr: 0, bloom: 0, chaos: 0, duration: 1.1, ease: 'expo.out', overwrite: true });
  }

  /* ---------- pointer: stir, shockwaves, drag to turn ---------- */
  var mouse = [9, 9], mouseS = [0, 0], mouseV = [0, 0], hasMouse = false, lastTrail = 0, trailI = 0;
  var drag = null, shocks = [{ x: 0, y: 0, r: 9, s: 0 }, { x: 0, y: 0, r: 9, s: 0 }], shockI = 0;
  function toScreen(e, out) { out[0] = (e.clientX / CW * 2 - 1) * ASPECT; out[1] = 1 - e.clientY / CHh * 2; return out; }
  function isUI(t) { return !!(t.closest && t.closest('a, button, input, dialog, .top, .frame.live > *')); }
  W.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
      hasMouse = true; var x0 = mouse[0], y0 = mouse[1]; toScreen(e, mouse);
      if (x0 < 8) { mouseV[0] = lerp(mouseV[0], (mouse[0] - x0) * 60, 0.3); mouseV[1] = lerp(mouseV[1], (mouse[1] - y0) * 60, 0.3); }
    }
    if (drag && drag.id === e.pointerId) {
      var dx = e.clientX - drag.x;
      if (!drag.on && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(e.clientY - drag.y)) { drag.on = true; html.classList.add('dragging'); }
      if (drag.on) { var v = (e.clientX - drag.lx) * 0.006; dragYaw += v; dragV = v; drag.lx = e.clientX; }
    }
  }, { passive: true });
  d.addEventListener('pointerleave', function () { hasMouse = false; mouse[0] = mouse[1] = 9; });
  d.addEventListener('pointerdown', function (e) {
    if (e.button > 0 || isUI(e.target) || introOn && e.pointerType !== 'mouse') return;
    var p = toScreen(e, [0, 0]), sh = shocks[shockI++ % 2];
    if (!REDUCE) { sh.x = p[0]; sh.y = p[1]; sh.r = 0; sh.s = 1; Sound.shock(); }
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, on: false };
    if (eyeOn > 0.5 && Math.hypot(p[0] - eyeScreen[0], p[1] - eyeScreen[1]) < 0.4) blink.t = 0.001;
  });
  W.addEventListener('pointerup', function () { drag = null; html.classList.remove('dragging'); });
  W.addEventListener('pointercancel', function () { drag = null; html.classList.remove('dragging'); });

  /* ---------- playing ---------- */
  var playBtns = [].slice.call(d.querySelectorAll('[data-play]')), playClock = 0;
  function setPlaying(v) {
    if (v === playing) return;
    playing = v;
    html.classList.toggle('playing', v);
    playBtns.forEach(function (b) { b.setAttribute('aria-label', v ? 'Pause the reel' : 'Play the reel'); });
    if (v) {
      if (introOn) skipIntro();
      hold = 0;
      if (Fv > n - 1.02) go(0, { instant: true });
      playClock = clockNow();
    }
  }
  function stopPlay() { if (playing) setPlaying(false); }
  playBtns.forEach(function (b) { b.addEventListener('click', function () { setPlaying(!playing); }); });
  // Explore: the reel starts with sound. A riser builds, and the first cut lands on its peak and
  // on the score's drop (SCORE_AT below lines the music up with this moment).
  var exploreBtn = d.querySelector('[data-explore]'), LEAD = 0.58;
  if (exploreBtn) exploreBtn.addEventListener('click', function (e) {
    e.preventDefault();
    if (Sound.supported && !Sound.on) toggleSound(true);
    if (!playing) setPlaying(true);
    if (Math.round(Fv) === 0 && !jump && !gliding) {
      hold = holdOf(0) - LEAD; playClock = clockNow();
      // if the recording takes a moment to get ready, start it that much further in, so its
      // peak still lands on the cut
      var t0 = performance.now();
      Sound.ready('riser').then(function () {
        var late = (performance.now() - t0) / 1000;
        if (playing && Math.round(Fv) === 0 && late < 1.4) Sound.riser({ offset: late });
      });
    }
  });
  // Any scrolling by hand takes over from the autoplay (and from a glide in progress).
  ['wheel', 'touchstart'].forEach(function (ev) {
    W.addEventListener(ev, function (e) {
      if (ev === 'touchstart' && e.target.closest && e.target.closest('.top, button, a, dialog')) return;
      if (introOn) skipIntro();
      stopPlay();
      if (gliding) { gliding = false; if (scrollTween) { scrollTween.kill(); scrollTween = null; html.classList.remove('no-snap'); } }
    }, { passive: true });
  });

  /* ---------- sound ---------- */
  var soundBtn = d.querySelector('.top-sound');
  function toggleSound(want) {
    if (!Sound.supported) return;
    want = want == null ? !Sound.on : want;
    Sound.enable(want);
    html.classList.toggle('sound', want);
    if (soundBtn) soundBtn.setAttribute('aria-pressed', want ? 'true' : 'false');
  }
  if (soundBtn) { if (!Sound.supported) soundBtn.hidden = true; soundBtn.addEventListener('click', function () { toggleSound(); }); }
  // Fetch the recordings once the intro is over, so Explore can start them without a wait.
  if (Sound.prefetch && !(navigator.connection && navigator.connection.saveData)) setTimeout(function () { Sound.prefetch(); }, 4500);

  /* ---------- full screen (F) ---------- */
  function toggleFull() {
    if (!d.fullscreenEnabled) return;
    if (d.fullscreenElement) d.exitFullscreen(); else html.requestFullscreen().catch(noop);
  }
  d.addEventListener('fullscreenchange', function () { html.classList.toggle('full', !!d.fullscreenElement); });

  /* ---------- the reel's clock ---------- */
  // Seconds into the reel as if it had played by itself to this point. The score starts here
  // when sound is turned on; while the reel plays, the clock simply runs. SCORE_AT puts the first
  // cut on the score's drop, the downbeat of bar 9 at 19.2 s (100 BPM, bars of 2.4 s from 0).
  var lastCur = -1, filmTime = 0, SCORE_AT = 12.53;
  function clockNow() {
    var k = clamp(Math.floor(Fv + 1e-4), 0, n - 1), f = Fv - k;
    return START[k] + (f > 0.001 && k < n - 1 ? holdOf(k) + f * GLIDE : Math.min(hold, holdOf(k)));
  }
  Sound.clock = function () { return (playing ? playClock : filmTime) + SCORE_AT; };
  function updateClock(dt) {
    var cur = Math.round(Fv);
    filmTime = clockNow();
    if (playing) playClock += dt; else playClock = filmTime;
    if (cur !== lastCur) {
      lastCur = cur;
      CH.forEach(function (c) { c.frame.classList.toggle('live', c.i === cur); });
    }
  }

  /* ---------- keyboard ---------- */
  d.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    if ((caseDlg && caseDlg.open) || (indexDlg && indexDlg.open)) return;
    // Space on a focused button or link is that control's own (except Explore, which has started the reel)
    var tag = (e.target.tagName || '').toLowerCase(), onControl = (tag === 'button' || tag === 'a' || tag === 'input') && !e.target.hasAttribute('data-explore');
    var k = Math.round(Fv), key = e.key;
    if (introOn && key !== 'Tab') skipIntro();
    if (key === ' ' && !onControl || key === 'k') { e.preventDefault(); setPlaying(!playing); return; }
    if (key === 'ArrowDown' || key === 'ArrowRight' || key === 'PageDown' || key === 'j' || key === 'l') { e.preventDefault(); stopPlay(); go(k + 1); }
    else if (key === 'ArrowUp' || key === 'ArrowLeft' || key === 'PageUp' || key === 'h') { e.preventDefault(); stopPlay(); go(k - 1); }
    else if (key === 'Home') { e.preventDefault(); stopPlay(); go(0); }
    else if (key === 'End') { e.preventDefault(); stopPlay(); go(n - 1); }
    else if (key === 'm') toggleSound();
    else if (key === 'f') toggleFull();
    else if (key === 'p' || key === 'c') { e.preventDefault(); openIndex(); }
  });
  // Tabbing into a chapter that is not on screen brings it on screen.
  d.addEventListener('focusin', function (e) {
    if (quietFocus) return;
    var sec = e.target.closest && e.target.closest('.ch');
    if (!sec) return;
    var c = byId[sec.id];
    if (c && Math.abs(c.i - Fv) > 0.3) { stopPlay(); go(c.i); }
  });

  /* ---------- links inside the page ---------- */
  d.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || a.hasAttribute('data-open')) return;
    var id = a.getAttribute('href').slice(1);
    if (route(id)) e.preventDefault();
  });
  function route(id, first) {
    if (!id) return false;
    id = ALIAS[id] || id.replace(/^spot-/, '');
    if (/^p-/.test(id)) {
      var c = CH.find(function (ch) { return ch.caseId === id; });
      if (!c) return false;
      if (first) { scrollToY(tops[c.i], 0); Fv = c.i; startJump(GALAXY, c, 1.8); setTimeout(function () { openCase(id, true); }, 900); }
      else openCase(id, true);
      return true;
    }
    if (byId[id]) {
      if (first) { scrollToY(tops[byId[id].i], 0); Fv = byId[id].i; startJump(GALAXY, byId[id], 1.8); }
      else { stopPlay(); go(byId[id].i); }
      return true;
    }
    return false;
  }
  hooks.caseOpen = function (ch) {
    stopPlay();
    if (lenis) lenis.stop();
    Sound.duck(true);
    if (ch && Math.round(Fv) !== ch.i) { startJump(chapterAt(Fv), ch, 1.2); scrollToY(tops[ch.i], 0); }
  };
  hooks.caseClose = function () {
    if (lenis) lenis.start();
    Sound.duck(false);
    setHash(CH[Math.round(Fv)].id);
    var b = CH[Math.round(Fv)].frame.querySelector('[data-case]');
    if (b) b.focus({ preventScroll: true });
  };
  hooks.indexOpen = function () { stopPlay(); };
  titleWord.on(function () { return !introOn && !jump && Math.round(Fv) === 0; });

  /* ---------- snapping (wheel and trackpad, desktop) ---------- */
  var snapTimer = 0, lastDir = 1;
  function trySnap() {
    if (!lenis || playing || gliding || jump || introOn || (caseDlg && caseDlg.open)) return;
    var Ft = yToF(lenis.targetScroll), k = Math.floor(Ft), f = Ft - k;
    if (f < 0.002 || f > 0.998) return;
    var to = lastDir > 0 ? (f > 0.14 ? k + 1 : k) : (f < 0.86 ? k : k + 1);
    to = clamp(to, 0, n - 1);
    gliding = true;
    scrollToY(tops[to], 0.7 + Math.abs(to - Ft) * 0.9, function () { gliding = false; });
  }
  W.addEventListener('wheel', function (e) {
    if (Math.abs(e.deltaY) > 0.5) lastDir = e.deltaY > 0 ? 1 : -1;
    clearTimeout(snapTimer); snapTimer = setTimeout(trySnap, 200);
  }, { passive: true });

  /* ---------- the tech stack in orbit: each frame ---------- */
  // When a project lands, its ring draws itself around the shape and the stack's names launch
  // from the centre one after another, spiralling out to their places while their letters
  // decode; each one flares as it lands. Then they orbit with the shape (and turn with it when
  // it is dragged), dimmer and softer behind it. Leaving the chapter flings them outwards.
  var oc = [0, 0], oe = [0, 0], op = [0, 0, 0], GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&*+<>/=';
  function px(out) { out[0] = (out[0] / ASPECT + 1) * 0.5 * CW; out[1] = (1 - out[1]) * 0.5 * CHh; return out; }
  function scramble(L, q, now) {
    if (now - L.scrT < 0.045) return;
    L.scrT = now;
    var keep = Math.floor(q * L.text.length), str = L.text.slice(0, keep);
    for (var i = keep; i < L.text.length; i++) str += L.text[i] === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0];
    L.b.textContent = str; L.shown = str;
  }
  function land(L, j) {
    L.el.classList.remove('lit'); void L.el.offsetWidth; L.el.classList.add('lit');
    if (Sound.on && !gliding && !jump) Sound.tick({ gain: 0.12, rate: 0.9 + j * 0.07 });
  }
  function orbitFrame(t) {
    var now = performance.now() / 1000;
    for (var i = 0; i < n; i++) {
      var c = CH[i], o = c.orbit;
      if (!o) continue;
      // how far the film is from this chapter: 0 when it rests on it
      var dist = introOn ? 9 : !jump ? Math.abs(Fv - i)
        : c === jump.b ? (jump.t >= 0.86 ? 0.12 * (1 - jump.t) / 0.14 : 9)
        : c === jump.a ? 0.06 + jump.t * 1.2 : 9;
      if (dist > 0.62 || (o.t0 < 0 && !(dist < 0.22 && ready[c.film.shape]))) {
        if (o.on) { o.on = false; o.el.style.display = 'none'; }
        if (dist > 0.62) o.t0 = -1;
        continue;
      }
      if (o.t0 < 0) { o.t0 = now; o.labels.forEach(function (L) { L.landed = false; L.el.classList.remove('lit'); }); }
      if (!o.on) { o.on = true; o.el.style.display = ''; }
      var f = c.film, r = region(c), s = fitScale(c, r), box = boxes[f.shape] || [1, 1], shape = f.orbit || [1.12, 0.28];
      var out = clamp((dist - 0.12) / 0.3, 0, 1), age = now - o.t0;
      // the centre of the shape on screen, and its half width (so the ring follows the camera)
      op[0] = r[0] * HW; op[1] = r[1] * HH; op[2] = 0; px(E.project(op, oc));
      op[0] += box[0] * s; px(E.project(op, oe));
      var cx = oc[0], cy = oc[1], half = Math.abs(oe[0] - cx), lw = o.maxW * 0.5;
      var rx = Math.max(half * shape[0], Math.min(CW * 0.17, 250)), ry;
      if (PORTRAIT) {
        rx = Math.min(rx, CW * 0.5 - lw - 8);
        ry = Math.min(rx * 0.62, Math.max(24, o.edge - cy - o.maxH - 6));
      } else {
        var room = c.side > 0 ? cx - o.edge : o.edge - cx, far = c.side > 0 ? CW - cx : cx;
        rx = Math.min(rx, room - lw - 22, far - lw - 14);
        ry = rx * shape[1];
      }
      rx = Math.max(rx, 40);
      var spin = REDUCE ? 0 : t * 0.14 + dragYaw * (f.drag == null ? 1 : f.drag);
      var draw = REDUCE ? 1 : 1 - Math.pow(1 - clamp(age / 0.9, 0, 1), 3), grow = 1 + out * 0.4;
      var gx = rx * grow, gy = ry * grow;
      o.back.setAttribute('d', 'M' + (cx - gx).toFixed(1) + ' ' + cy.toFixed(1) + 'A' + gx.toFixed(1) + ' ' + gy.toFixed(1) + ' 0 0 1 ' + (cx + gx).toFixed(1) + ' ' + cy.toFixed(1));
      o.front.setAttribute('d', 'M' + (cx + gx).toFixed(1) + ' ' + cy.toFixed(1) + 'A' + gx.toFixed(1) + ' ' + gy.toFixed(1) + ' 0 0 1 ' + (cx - gx).toFixed(1) + ' ' + cy.toFixed(1));
      o.back.style.strokeDashoffset = o.front.style.strokeDashoffset = (1 - draw).toFixed(3);
      o.el.style.opacity = (1 - out).toFixed(3);
      // a spark that runs around the ring
      var ct = spin * 2.6 + age * 0.9, cd = Math.cos(ct);
      o.comet.style.transform = 'translate3d(' + (cx + gx * Math.sin(ct)).toFixed(1) + 'px,' + (cy + gy * cd).toFixed(1) + 'px,0)';
      o.comet.style.opacity = REDUCE ? 0 : (draw * (0.35 + 0.65 * (cd + 1) / 2)).toFixed(3);
      for (var j = 0; j < o.labels.length; j++) {
        var L = o.labels[j], la = age - (REDUCE ? 0 : 0.2 + j * 0.11), u = clamp(la / (REDUCE ? 0.5 : 0.8), 0, 1);
        var e = REDUCE ? 1 : 1 - Math.pow(1 - u, 4);
        var th = L.th + spin - (1 - e) * 2.4, rad = e * (1 + out * 0.7);
        var sx = Math.sin(th), depth = Math.cos(th), front = (depth + 1) / 2;
        var x = cx + rx * rad * sx, y = cy + ry * rad * depth;
        var sc = (0.8 + 0.2 * front) * (0.55 + 0.45 * e);
        var a = (0.34 + 0.66 * front) * clamp(u * 5, 0, 1) * (1 - out);
        L.el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) translate(-50%,-50%) scale(' + sc.toFixed(3) + ')';
        L.el.style.opacity = a.toFixed(3);
        L.el.style.zIndex = depth > 0 ? 3 : 1;
        L.el.style.filter = depth < -0.2 && !REDUCE ? 'blur(' + ((-depth - 0.2) * 1.4).toFixed(2) + 'px)' : '';
        if (REDUCE) continue;
        var q = clamp((la - 0.2) / 0.5, 0, 1);
        if (q < 1) scramble(L, q, now);
        else if (L.shown !== L.text) { L.b.textContent = L.text; L.shown = L.text; }
        if (u >= 1 && !L.landed) { L.landed = true; if (out < 0.5) land(L, j); }
      }
    }
  }

  /* ---------- the frame loop ---------- */
  var lastM = 0, lastPair = '', lastT = -1, hashTimer = 0, hashK = -1, restK = -1, gov = { t: 0, n: 0, slow: 0, fast: 0 };
  var eyeOn = 0, eyeScreen = [0, 0], col = [0, 0, 0], col2 = [0, 0, 0];
  var QUALITY_MIN = 0.6, COUNT_MIN = MOBILE ? 16384 : 24576, COUNT_BASE = E.count;

  function tick(time, dtMs) {
    var dt = Math.min(0.1, dtMs / 1000);
    if (lenis) lenis.raf(time * 1000);
    S.time += dt * (REDUCE ? 0.25 : 1);
    var t = S.time;

    // where the film is
    F = yToF(yNow());
    if (jump) {
      jump.t += dt / jump.dur;
      if (jump.t >= 1) { jump = null; Fv = F; }
    } else if (!introOn) {
      var kf = 1 - Math.exp(-dt * (lenis ? 20 : 9));
      Fv += (F - Fv) * kf;
      if (Math.abs(F - Fv) < 2e-4) Fv = F;
      if (Math.abs(F - Fv) > 1.6 && !gliding) { startJump(chapterAt(Fv), chapterAt(F), 1.3); }
    }

    // which two shapes, and how far between them
    var A, B, m, style, k = 0;
    if (introOn) { A = GALAXY; B = CH[0]; m = intro.m; style = 0; }
    else if (jump) { A = jump.a; B = jump.b; m = jump.t; style = jump.style; }
    else {
      k = clamp(Math.floor(Fv), 0, n - 1); var f = Fv - k;
      if (k >= n - 1) { k = n - 1; f = 0; }
      A = CH[k]; B = CH[Math.min(n - 1, k + 1)]; m = clamp((f - 0.1) / 0.8, 0, 1); style = B.film.style;
    }
    if (m <= 0) B = A;
    ensure(A.film.shape); ensure(B.film.shape);
    if (!ready[1]) ensure(1);

    // sounds and hits when a transition starts and lands
    var pair = A.i + '>' + B.i;
    if (pair !== lastPair) { lastPair = pair; lastM = m; }
    if (!introOn) {
      if (lastM < 0.04 && m >= 0.04) { if (B.i === n - 1) Sound.riser(); else Sound.whoosh(1, 0.9); }
      if (lastM > 0.96 && m <= 0.96) Sound.whoosh(-1, 0.7);
      if (lastM < 0.86 && m >= 0.86) impact(jump ? 1 : 0.8);
    }
    lastM = m;

    // chapter text
    if (introOn) { /* the intro drives the title */ }
    else if (jump) {
      for (var i = 0; i < n; i++) {
        var p = CH[i] === jump.a ? 0.5 + clamp(jump.t / 0.45, 0, 1) * 0.5 : CH[i] === jump.b ? clamp((jump.t - 0.5) / 0.5, 0, 1) * 0.5 : (i < jump.b.i ? 1 : 0);
        if (jump.a === GALAXY && CH[i] !== jump.b) p = i < jump.b.i ? 1 : 0;
        setP(i, p);
      }
    } else for (var j = 0; j < n; j++) setP(j, clamp(Fv - j + 0.5, 0, 1));

    // drag inertia, then a slow return to the shot's own angle (a turn in one chapter
    // should not leave the next chapters' shapes turned)
    if (!drag || !drag.on) { dragYaw += dragV; dragV *= Math.pow(0.9, dt * 60); dragYaw *= Math.exp(-dt * 0.45); }

    // engine state
    fillT(S.A, A, t); fillT(S.B, B, t);
    var arc = Math.sin(Math.PI * m);
    S.morph = m; S.style = REDUCE ? 4 : style;
    for (var q = 0; q < 3; q++) S.mid[q] = (S.A.pos[q] + S.B.pos[q]) / 2;

    mouseS[0] = lerp(mouseS[0], hasMouse ? mouse[0] / ASPECT : Math.sin(t * 0.21) * 0.3, 1 - Math.exp(-dt * 3));
    mouseS[1] = lerp(mouseS[1], hasMouse ? mouse[1] : Math.sin(t * 0.17) * 0.2, 1 - Math.exp(-dt * 3));
    var dist = introOn ? intro.dist : CAM_D - (REDUCE ? 0 : arc * (style === 2 ? 1.1 : 0.55));
    var shakeX = REDUCE ? 0 : Math.sin(t * 0.53) * 0.03 + Math.sin(t * 1.37) * 0.012, shakeY = REDUCE ? 0 : Math.sin(t * 0.41 + 2) * 0.025 + Math.sin(t * 1.13) * 0.01;
    S.cam.pos[0] = mouseS[0] * 0.28 + shakeX; S.cam.pos[1] = mouseS[1] * 0.16 + shakeY; S.cam.pos[2] = dist;
    S.cam.target[0] = shakeX * 0.4; S.cam.target[1] = shakeY * 0.4;
    S.cam.roll = REDUCE ? 0 : arc * 0.045 * (B.side || 1) + Math.sin(t * 0.3) * 0.006;
    S.cam.fov = FOV + (REDUCE ? 0 : arc * arc * (style === 2 ? 0.12 : 0.03));
    S.focus = Math.hypot(S.cam.pos[0] - lerp(S.A.pos[0], S.B.pos[0], m), S.cam.pos[1] - lerp(S.A.pos[1], S.B.pos[1], m), dist);
    S.aperture = 0.0022 + arc * 0.01;
    S.chaos = (REDUCE ? 0 : arc * 0.5) + FX.chaos;
    S.countGain = Math.pow(COUNT_BASE / E.count, 0.6);

    // the eye looks at the cursor and blinks
    eyeOn = (A.film.shape === 7 ? 1 - m : 0) + (B.film.shape === 7 ? m : 0);
    if (eyeOn > 0.01) {
      E.project(A.film.shape === 7 ? S.A.pos : S.B.pos, eyeScreen);
      var gx = hasMouse ? (mouse[0] - eyeScreen[0]) * 1.1 : Math.sin(t * 0.7) * 0.6, gy = hasMouse ? (mouse[1] - eyeScreen[1]) * 1.3 : Math.sin(t * 0.5) * 0.4;
      var gl = Math.hypot(gx, gy); if (gl > 1) { gx /= gl; gy /= gl; }
      gaze[0] = lerp(gaze[0], gx, 1 - Math.exp(-dt * 8)); gaze[1] = lerp(gaze[1], gy, 1 - Math.exp(-dt * 8));
      blink.next -= dt;
      if (blink.next <= 0 && !blink.t) { blink.t = 0.001; blink.next = 2.5 + Math.random() * 3.5; }
      if (blink.t) { blink.t += dt; if (blink.t > 0.22) blink.t = 0; }
      var open = blink.t ? Math.abs(1 - blink.t / 0.11) : 1;
      S.look[0] = gaze[0]; S.look[1] = gaze[1]; S.look[2] = REDUCE ? 1 : Math.max(0.06, open);
    }

    // cursor, trail and shockwaves
    if (hasMouse && !REDUCE) {
      S.mouse[0] = mouse[0]; S.mouse[1] = mouse[1]; S.mouse[2] = mouseV[0]; S.mouse[3] = mouseV[1];
      mouseV[0] *= 0.9; mouseV[1] *= 0.9;
      if (time - lastTrail > 0.04) {
        lastTrail = time;
        var sp = Math.min(1, Math.hypot(mouseV[0], mouseV[1]) * 0.25), ti = (trailI++ % 8) * 4;
        S.trail[ti] = mouse[0]; S.trail[ti + 1] = mouse[1]; S.trail[ti + 2] = 0; S.trail[ti + 3] = sp;
      }
    } else { S.mouse[0] = S.mouse[1] = 9; }
    for (var tr = 0; tr < 8; tr++) S.trail[tr * 4 + 3] *= Math.pow(0.93, dt * 60);
    for (var s2 = 0; s2 < 2; s2++) {
      var sh = shocks[s2]; sh.r += dt * 1.15; sh.s = Math.max(0, sh.s - dt * 0.75);
      S.shock[s2 * 4] = sh.x; S.shock[s2 * 4 + 1] = sh.y; S.shock[s2 * 4 + 2] = sh.r; S.shock[s2 * 4 + 3] = sh.s;
    }

    // light and colour
    var P = S.post;
    mix3(A.c1, B.c1, m, col); mix3(A.c2, B.c2, m, col2);
    for (var c = 0; c < 3; c++) { P.bg1[c] = (col[c] * 0.6 + 0.02) * 0.045; S.dust.c1[c] = col[c] * 0.55; S.dust.c2[c] = col2[c] * 0.55; }
    E.project([lerp(S.A.pos[0], S.B.pos[0], m), lerp(S.A.pos[1], S.B.pos[1], m), 0], tmp);
    P.glow[0] = tmp[0]; P.glow[1] = tmp[1];
    P.center[0] = 0.5 + tmp[0] / ASPECT * 0.5 * 0.5; P.center[1] = 0.5 + tmp[1] * 0.25;
    P.bloom = 0.5 + arc * 0.25 + FX.bloom;
    P.zoom = REDUCE ? 0 : arc * arc * (style === 2 ? 0.14 : 0.035) + FX.zoom;
    P.aberr = REDUCE ? 0.0015 : 0.0022 + arc * 0.006 + FX.aberr;
    P.flash = FX.flash; mix3([1, 1, 1], col, 0.4, P.flashCol);
    S.bright = 0.55;

    E.render(S);

    // sound follows the film
    var onEnds = (k === 0 && m < 0.5) || k >= n - 1;
    Sound.intensity(introOn ? 0.25 : onEnds ? (k === 0 ? 0.3 : 0.45) : 0.72 + arc * 0.25);

    // autoplay: hold, then glide to the next chapter
    if (playing && !jump && !gliding && !introOn) {
      hold += dt;
      if (hold >= holdOf(Math.round(Fv))) {
        var nk = Math.round(Fv) + 1;
        if (nk > n - 1) setPlaying(false);
        else { gliding = true; scrollToY(tops[nk], GLIDE, function () { gliding = false; hold = 0; }); }
      }
    }
    if (!playing && !gliding && Math.abs(Fv - Math.round(Fv)) < 0.01) { /* resting */ }

    updateClock(dt);
    orbitFrame(t, dt);

    // remember where we are in the address bar once the film rests on a chapter
    var rk = Math.round(Fv);
    if (!introOn && !jump && Math.abs(Fv - rk) < 0.01 && rk !== restK && rk !== hashK && !openCaseId) {
      hashK = rk; clearTimeout(hashTimer);
      hashTimer = setTimeout(function () { hashK = -1; if (Math.round(Fv) === rk && !openCaseId) { restK = rk; setHash(CH[rk].id); } }, 500);
    }

    // build the remaining shapes when there is time
    if (!introOn || intro.m > 0.98 || S.time > 0.5) backgroundBuild();

    governor(dt);
  }

  function setP(i, p) {
    var c = CH[i];
    if (Math.abs(c.p - p) < 1e-4) return;
    c.p = p; TL[i].progress(p);
    // fully out: hide the whole frame (masked lines would still cast their shadows)
    c.frame.classList.toggle('off', p <= 0.001 || p >= 0.999);
  }

  // Keep the frame rate: fewer pixels first, then fewer particles; back up when there is room.
  function governor(dt) {
    if (d.hidden) return;
    gov.t += dt; gov.n++;
    if (gov.t < 1.5) return;
    var avg = gov.t / gov.n * 1000;
    gov.t = 0; gov.n = 0;
    if (avg > 24) { gov.slow++; gov.fast = 0; } else if (avg < 13) { gov.fast++; gov.slow = 0; } else { gov.slow = gov.fast = 0; }
    if (gov.slow >= 2) {
      gov.slow = 0;
      if (E.quality > QUALITY_MIN) E.quality = Math.max(QUALITY_MIN, E.quality - 0.15);
      else if (E.count > COUNT_MIN) E.count = Math.max(COUNT_MIN, Math.round(E.count * 0.75 / 512) * 512);
    } else if (gov.fast >= 3) {
      gov.fast = 0;
      if (E.count < E.N) E.count = Math.min(E.N, Math.round(E.count * 1.25 / 512) * 512);
      else if (E.quality < 1) E.quality = Math.min(1, E.quality + 0.1);
    }
  }

  /* ---------- start ---------- */
  var resizeTimer = 0, lastW = W.innerWidth, lastH = W.innerHeight;
  W.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      var w = W.innerWidth, h = W.innerHeight, k = Math.round(Fv);
      // On phones the address bar changes the height while scrolling: only re-measure then.
      var minor = w === lastW && Math.abs(h - lastH) < 160;
      lastW = w; lastH = h;
      measure();
      if (minor) return;
      buildTimelines();
      if (lenis) lenis.resize();
      if (!playing && !jump) scrollToY(tops[k], 0);
      lastCur = -1;
    }, 160);
  });

  function start() {
    measure();
    ensure(0); ensure(1); measure();
    buildTimelines();
    if (lenis) lenis.on('scroll', function () { /* read each frame */ });
    gsap.ticker.lagSmoothing(500, 33);
    gsap.ticker.add(tick);
    html.classList.add('ready');
    var h = decodeURIComponent((location.hash || '').slice(1));
    if (h && route(h, true)) { S.post.fade = 1; gsap.set(letterbox, { '--lb': 0 }); return; }
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    scrollToY(0, 0);
    if (REDUCE) { S.post.fade = 1; gsap.set(letterbox, { '--lb': 0 }); Fv = 0; return; }
    playIntro();
  }

  var fontsReady = d.fonts && d.fonts.load ? Promise.all([
    d.fonts.load("900 200px Archivo", 'BERKAY ÖZDEMİR 98% BÖ'),
    d.fonts.load("800 40px Archivo"), d.fonts.load("400 18px Archivo")
  ]) : Promise.resolve();
  Promise.race([fontsReady, new Promise(function (r) { setTimeout(r, 1800); })]).then(start, start);

  /* ---------- the plain page (no WebGL2) ---------- */
  function liteMode() {
    html.classList.add('lite');
    hooks.go = function (k) { CH[k].el.scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth' }); };
    d.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#p-"]');
      if (a && openCase(a.getAttribute('href').slice(1))) e.preventDefault();
    });
    hooks.caseClose = function () { setHash(''); };
    if ('IntersectionObserver' in W && !REDUCE) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
      }, { threshold: 0.15 });
      sections.forEach(function (s) { io.observe(s); });
    } else sections.forEach(function (s) { s.classList.add('in'); });
    var h = (location.hash || '').slice(1);
    if (/^p-/.test(h)) setTimeout(function () { openCase(h); }, 300);
    titleWord.on(function () { var r = CH[0].el.getBoundingClientRect(); return r.bottom > 80 && r.top < W.innerHeight - 80; });
  }
})();
