/* film.js: runs the site as a short film you can scroll, drag and click.

   The page is a stack of chapters (the title, twelve projects, each followed by its case study,
   and the end card), each one a full screen high. The scroll position is the film's clock: F = 2.5
   means half way between the third and the fourth chapter. From F the film works out which two
   shapes the particles are between and how far along they are, where the camera is, and how far
   each chapter's text has come in or gone out (GSAP timelines, scrubbed). Explore (or Play) turns
   the scroll into a timeline that moves by itself, in step with the score.

   Each project: its shape lands on a beat and its tech stack forms an orbit around it. Then
   "Built with:" and the stack's names come at you one per beat, big, in the middle of the screen
   (the spotlight). Then a line of light sweeps across, and the particles redraw themselves as
   the project's pipeline, in the same place: its steps light up one by one, one keyword and one
   short sentence at a time, under the part that lights, while light runs along the links. The
   picture stays in the middle of the screen and the text comes in round it, so the eye never has
   to leave the middle. Every project is 32 beats (eight bars) of the score, so each one gets a
   section of the music.

   The music starts as soon as the page opens where the browser allows it, and otherwise on the
   first click, tap or key press anywhere (see audio.js).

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
     transition into this chapter (0 swirl, 1 burst, 2 warp, 3 rise; case studies 5, a glide);
     region = where the shape sits, [centre x, centre y, half width, half height] in screen units
     from -1 to 1 (P = portrait);
     hold = seconds the reel rests on it when it plays by itself (only the title and the end card
     have one; a project rests until its spotlight is over); orbit = [ring width, height / width]
     for the tech stack's ring. A project's case study is its pipeline (PIPE below, drawn by
     Shapes.pipe); see caseFilm. */
  var FILM = {
    top: { shape: 1, style: 0, sway: 0.06, gain: 0.6, region: [0, 0.14, 0.5, 0.28], regionP: [0, 0.3, 0.84, 0.18], drag: 0.4, hold: 5.2 },
    xsta: { shape: 12, style: 3, sway: 0.3, pitch: 0.04, fit: [1.0, 1.04], orbit: [1.9, 0.24] },
    jobscanner: { shape: 13, style: 0, spin: 0.05, pitch: 0.62, fit: [1.06, 1.0], orbit: [1.1, 0.56] },
    hotelops: { shape: 2, style: 3, spin: 0.16, pitch: 0.16, fit: [1.45, 1] },
    logistics: { shape: 3, style: 0, spin: 0.12, pitch: 0.3, roll: -0.41 },
    support: { shape: 14, style: 1, yaw: -0.22, pitch: 0.24, sway: 0.1, fit: [1.06, 1.06], orbit: [1.08, 0.3] },
    fleet: { shape: 4, style: 2, yaw: -0.2, fit: [1.05, 1.7], gain: 0.85, drag: 0.5 },
    assistants: { shape: 5, style: 1, sway: 0.45, pitch: 0.12 },
    sitevisit: { shape: 6, style: 3, spin: 0.1, pitch: 0.2, fit: [1.25, 1.1] },
    icontact: { shape: 7, style: 0, fit: [1.05, 1.05], drag: 0.35 },
    turkic: { shape: 8, style: 1, spin: 0.14, pitch: 0.05, fit: [1.12, 1] },
    bricktrack: { shape: 9, style: 3, spin: 0.2, pitch: 0.32, fit: [1.45, 1] },
    kg: { shape: 10, style: 2, spin: 0.1, pitch: 0.15, fit: [1.12, 1.12] },
    contact: { shape: 11, style: 0, sway: 0.16, gain: 0.42, region: [0, 0.5, 0.2, 0.19], regionP: [0, 0.46, 0.4, 0.17], drag: 0.5, hold: 6 }
  };

  /* Each project's pipeline, the second scene of every project: its nodes ([x, y, kind, step,
     name]: x -1..1, y about -0.6..0.6; kind 0 a source, 1 a model, 2 code, 3 a store, 4 a person,
     5 a result; step: which of the case study's four steps lights it) and its links ([from, to],
     lit with the node they lead to). bend: how much each link curves (0.14 if not given);
     fence: the step at which a line round everything lights (nothing leaves). The steps' words
     are in the page (each case study's list); these are only the pictures. */
  var PIPE = {
    xsta: { seed: 301, nodes: [[-0.92, 0.2, 0, 1, 'X posts'], [-0.5, -0.1, 1, 1, 'Claude'], [-0.06, 0.32, 1, 2, 'Chatterbox'], [-0.06, -0.48, 1, 3, 'Wan 2.1'], [0.36, -0.06, 2, 3, 'Remotion'], [0.7, 0.36, 4, 4, 'Telegram'], [0.93, -0.32, 5, 4, 'Instagram']],
      edges: [[0, 1], [1, 2], [1, 3], [2, 4], [3, 4], [4, 5], [5, 6]] },
    jobscanner: { seed: 302, nodes: [[-0.92, 0.22, 0, 1, 'Job boards'], [-0.56, -0.12, 2, 1, 'Adapters'], [-0.16, 0.3, 1, 2, 'E5 embeddings'], [0.08, -0.34, 2, 2, 'Visa gate'], [0.44, 0.12, 1, 3, 'Claude'], [0.72, -0.36, 5, 4, 'CV + letter'], [0.94, 0.32, 4, 4, 'Person']],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]] },
    hotelops: { seed: 303, nodes: [[-0.92, 0.34, 0, 1, 'Oracle OPERA'], [-0.92, -0.22, 0, 1, 'Devices'], [-0.5, 0.06, 2, 1, 'Adapters'], [-0.06, 0.06, 2, 2, 'Rules engine'], [0.4, 0.38, 5, 2, 'Incidents'], [0.4, -0.28, 5, 2, 'Tasks'], [0.9, 0.06, 4, 3, '4 roles'], [-0.5, -0.54, 2, 4, 'Simulator']],
      edges: [[0, 2], [1, 2], [2, 3], [3, 4], [3, 5], [4, 6], [5, 6], [7, 1]] },
    logistics: { seed: 304, nodes: [[-0.92, 0.44, 0, 1, 'Evergreen'], [-0.92, 0.02, 0, 1, 'Hapag-Lloyd'], [-0.92, -0.4, 0, 1, 'ShipsGo'], [-0.42, 0.02, 2, 2, 'Adapters'], [0.08, 0.14, 3, 2, 'Shipment model'], [-0.06, -0.46, 2, 3, 'Sync · retries'], [0.66, 0.42, 5, 4, 'Alerts'], [0.74, -0.24, 1, 4, 'AI features']],
      edges: [[0, 3], [1, 3], [2, 3], [5, 3], [3, 4], [4, 6], [4, 7]] },
    support: { seed: 305, fence: 2, nodes: [[-0.92, 0.12, 0, 1, 'Mail server'], [-0.52, 0.12, 2, 1, 'Python sync'], [-0.06, 0.12, 1, 2, 'Ollama, on-prem'], [-0.32, -0.42, 3, 2, 'Database'], [0.2, -0.42, 3, 2, 'Source code'], [0.42, 0.4, 4, 3, 'Engineer'], [0.92, 0.4, 5, 3, 'Reply'], [0.72, -0.22, 2, 4, 'Board']],
      edges: [[0, 1], [1, 2], [3, 2], [4, 2], [2, 5], [5, 6], [5, 7]] },
    fleet: { seed: 306, nodes: [[-0.92, 0.22, 4, 1, 'Sales team'], [-0.5, 0.22, 2, 1, 'Web platform'], [-0.08, 0.0, 2, 2, 'Concurrency'], [0.34, 0.32, 2, 2, 'Parallel work'], [0.34, -0.32, 3, 2, 'SQL Server'], [-0.1, -0.5, 1, 3, 'Monitoring'], [0.88, 0.0, 5, 4, 'Reports']],
      edges: [[0, 1], [1, 2], [2, 3], [2, 4], [3, 6], [4, 6], [3, 5]] },
    assistants: { seed: 307, nodes: [[-0.92, 0.34, 4, 1, 'Employees'], [-0.4, 0.34, 1, 1, 'Assistant'], [0.12, 0.34, 1, 1, 'LLM backend'], [0.64, 0.42, 5, 2, 'Answers'], [-0.92, -0.06, 4, 3, 'New colleagues'], [-0.6, -0.46, 0, 4, 'Excel files'], [0.02, -0.38, 1, 4, 'AI analysis'], [0.62, -0.38, 5, 4, 'Sales insights']],
      edges: [[0, 1], [1, 2], [2, 3], [4, 1], [5, 6], [6, 7]] },
    sitevisit: { seed: 308, nodes: [[-0.92, 0.32, 0, 1, 'Photos'], [-0.92, -0.22, 0, 1, 'Conversation'], [-0.46, 0.05, 1, 2, 'Gemini'], [-0.02, 0.05, 3, 2, 'Facts'], [0.36, 0.4, 2, 3, 'Schema checks'], [0.42, -0.3, 2, 4, 'Rules in code'], [0.9, 0.05, 5, 4, 'Checklist']],
      edges: [[0, 2], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]] },
    icontact: { seed: 309, fence: 4, nodes: [[-0.92, 0.0, 0, 1, 'Webcam'], [-0.5, 0.32, 1, 1, 'MediaPipe'], [-0.12, 0.0, 2, 1, 'Eyes, gaze'], [0.24, 0.34, 1, 2, 'ONNX model'], [0.5, -0.3, 2, 3, 'Virtual camera'], [0.92, 0.12, 5, 3, 'Meeting app']],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] },
    turkic: { seed: 310, nodes: [[-0.92, 0.0, 2, 1, 'main'], [-0.4, 0.56, 0, 1, 'Oghur'], [-0.4, 0.28, 0, 1, 'Oghuz'], [-0.4, 0.0, 0, 1, 'Kipchak'], [-0.4, -0.28, 0, 1, 'Karluk'], [-0.4, -0.56, 0, 1, 'Siberian'], [0.16, -0.16, 2, 2, 'Merge'], [0.6, 0.2, 5, 3, 'Turkic States'], [0.92, -0.42, 3, 4, 'Historical-Date']],
      edges: [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [3, 6], [4, 6], [2, 7], [6, 7], [7, 8]], bend: [0.06, 0.06, 0.04, 0.06, 0.06] },
    bricktrack: { seed: 311, nodes: [[-0.92, 0.36, 0, 1, 'Instructions'], [-0.5, 0.36, 2, 1, 'OpenCV'], [-0.08, 0.36, 3, 1, 'Step images'], [-0.92, -0.3, 0, 2, 'Build photo'], [-0.08, -0.22, 1, 2, 'Vision model'], [0.42, 0.04, 5, 3, 'Current step'], [0.9, 0.04, 5, 3, 'Next pieces'], [0.42, -0.5, 3, 4, 'Labeled photos']],
      edges: [[0, 1], [1, 2], [2, 4], [3, 4], [4, 5], [5, 6], [7, 4]] },
    kg: { seed: 312, nodes: [[-0.92, 0.0, 0, 1, 'arXiv papers'], [-0.54, 0.0, 2, 1, 'Ingestion'], [-0.12, 0.34, 3, 1, 'Neo4j graphs'], [-0.12, -0.34, 3, 2, 'Vector search'], [0.34, 0.0, 1, 3, 'RAG layer'], [0.88, 0.0, 5, 3, 'Answers'], [0.6, -0.46, 2, 4, 'Relevance, latency']],
      edges: [[0, 1], [1, 2], [1, 3], [2, 4], [3, 4], [4, 5], [4, 6]] }
  };
  var PIPE_AT = 15, pipeIds = Object.keys(PIPE);
  pipeIds.forEach(function (id, j) { if (FILM[id]) FILM[id].pipe = PIPE_AT + j; });
  // A case study is filmed as its project's pipeline, where the project's shape was, facing the
  // camera, in the project's colours the other way round. The particles glide from the shape
  // into the diagram.
  // (landscape: a project's shape and its pipeline sit in the middle of the screen, the text
  // round them; on a phone the shape is on top and the text under it. The pipeline's height and
  // centre are set by caseRegion, from the room the text over and under it leaves.)
  var PROJ_R = [0, 0.16, 0.36, 0.44], CASE_R = [0, 0.24, 0.62, 0.43];
  function caseFilm(f) {
    var o = {};
    for (var key in f) o[key] = f[key];
    o.style = 5; o.hold = 0;
    o.shape = f.pipe; o.yaw = 0.14; o.pitch = 0.06; o.roll = 0; o.spin = 0; o.sway = 0.05; o.drag = 0.2; o.gain = 1;
    o.fit = [1.02, 1.02];
    o.region = CASE_R; o.regionP = [0, 0.33, 0.94, 0.3];
    return o;
  }
  var num = 0;
  var CH = sections.map(function (s, i) {
    var cs = s.style, isCase = s.classList.contains('ch-case');
    var c1 = hexLin(cs.getPropertyValue('--c1') || '#4cc9ff'), c2 = hexLin(cs.getPropertyValue('--c2') || '#a78bfa');
    if (!isCase && s.querySelector('.ch-n')) num++;
    return {
      i: i, el: s, id: s.id, frame: s.querySelector('.frame'), isCase: isCase, num: num,
      film: FILM[s.id] || FILM.hotelops,
      side: i % 2 ? 1 : -1,
      title: s.getAttribute('data-title') || (s.querySelector('h1, h2') || {}).textContent || '',
      c1: isCase ? c2 : c1, c2: isCase ? c1 : c2,
      caseId: (s.querySelector('[data-case]') || { getAttribute: function () { return null; } }).getAttribute('data-case')
    };
  });
  var n = CH.length;
  var byId = {};
  // (side: which way the camera leans on the way in)
  CH.forEach(function (c) { byId[c.id] = c; });
  CH.forEach(function (c, i) {
    if (!c.isCase || !CH[i - 1]) return;
    c.proj = CH[i - 1]; CH[i - 1].caseCh = c;
    c.film = caseFilm(c.proj.film);
  });
  // Old addresses from the CV version of the site keep working.
  var ALIAS = { work: 'xsta', experience: 'top', skills: 'top', numbers: 'top', 'case-studies': 'xsta-case' };

  /* ---------- case studies and the project index (both modes) ---------- */
  var openCaseId = null;
  // the case studies in order: from the case study scenes in the film, from the projects on the plain page
  function caseList() {
    var film = html.classList.contains('film');
    return CH.filter(function (c) { return c.caseId && c.isCase === film; });
  }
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
    var nb = caseDlg.querySelector('[data-next-title]'); if (nb) nb.textContent = (next.proj || next).title;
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
      if (c.isCase) return;
      var li = d.createElement('li'), b = d.createElement('button'), ctx = c.el.querySelector('.ch-ctx, .ch-kicker');
      b.type = 'button'; b.setAttribute('data-go', c.i); b.style.setProperty('--accent', c.el.style.getPropertyValue('--c1'));
      b.innerHTML = '<span class="ix-n"></span><span class="ix-t"></span><span class="ix-s"></span>';
      b.querySelector('.ix-n').textContent = c.i === 0 ? '▶' : c.i === n - 1 ? '✦' : pad2(c.num);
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
      N: MOBILE ? 49152 : 98304, layers: PIPE_AT + pipeIds.length, count: MOBILE ? 32768 : 65536,
      maxDpr: 2, maxPixels: MOBILE ? 1.5e6 : 2.6e6
    });
  }
  if (!E) { liteMode(); return; }
  html.classList.add('film');

  /* ---------- a project's text, round its shape ---------- */
  // The shape is in the middle of the screen. Its name and its sentence go under it (.ch-head);
  // my role and the figures become notes in the corners round it (.ann: upper left, upper right,
  // lower right, lower left), each with a line to the shape. Once the project has landed they
  // come in one per beat (see buildTimelines and revealFrame).
  var SLOTS = ['ul', 'ur', 'lr', 'll'];
  CH.forEach(function (c) {
    if (c.isCase || !c.caseCh) return;
    var fr = c.frame, parts = ['.ch-n', '.ch-ctx', '.ch-title', '.ch-pitch'].map(function (q) { return fr.querySelector(q); }).filter(Boolean);
    if (!parts.length) return;
    var head = d.createElement('div');
    head.className = 'ch-head';
    fr.insertBefore(head, parts[0]);
    parts.forEach(function (el) { head.appendChild(el); });
    var anns = [].slice.call(fr.querySelectorAll('.ch-role, .ch-kpis li'));
    anns.forEach(function (a, j) {
      a.classList.add('ann'); a.setAttribute('data-slot', SLOTS[j % SLOTS.length]);
      var ln = d.createElement('i'); ln.className = 'ann-line'; ln.setAttribute('aria-hidden', 'true'); a.appendChild(ln);
    });
    c.head = head; c.anns = anns;
  });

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
    function (N) { return Shapes.radar(N); },
    function (N) { return Shapes.support(N); }
  ];
  // the pipelines, from layer PIPE_AT on
  pipeIds.forEach(function (id) { GEN.push(function (N) { return Shapes.pipe(N, PIPE[id]); }); });
  var ready = [], boxes = [], pts = [], namePortrait = PORTRAIT;
  function ensure(i) {
    if (ready[i]) return;
    var s = GEN[i](E.N);
    boxes[i] = s.box; E.setShape(i, s); ready[i] = true;
    // a few thousand of its points, to work out how far it reaches on screen (shapeExt)
    // (only the points that make the shape itself: not its trails, dust or sparks)
    var P = s.pos, C = s.core, step = Math.max(1, Math.floor(P.length / 4 / 3000)), q = [];
    for (var j = 0; j < P.length / 4; j += step) if (!C || C[j]) q.push(P[j * 4], P[j * 4 + 1], P[j * 4 + 2]);
    pts[i] = q;
    if (i === 1) namePortrait = PORTRAIT;
    CH.forEach(function (c) { if (c.film.shape === i) { c.expo = null; shapeVars(c); measureOrbit(c); annVars(c); caseVars(c); } });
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
  // The labels' sizes, and where each chapter's text begins (the ring keeps clear of it).
  function measureOrbit(c, labels) {
    measureEdge(c);
    var o = c.orbit;
    if (!o || !labels) return;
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
    measureSpot(c);
  }
  // (where the text starts, on a phone: the ring keeps above it; and the frame's left and right,
  // for the light's wipe)
  function measureEdge(c) {
    var fr = c.frame.getBoundingClientRect(), first = c.frame.querySelector('.ch-n, .cs-k') || c.frame.firstElementChild;
    c.edge = fr.top + (first ? first.offsetTop : 0);
    c.fl = fr.left; c.fR = fr.right;
  }
  function measureOrbits() { CH.forEach(function (c) { measureOrbit(c, true); }); }

  /* ---------- the spotlight: the stack's names, one per beat, big in the middle ---------- */
  var spot = d.createElement('div');
  spot.className = 'spot'; spot.setAttribute('aria-hidden', 'true');
  spot.innerHTML = '<i class="spot-veil"></i><p class="spot-k"><span>Built with</span><b></b></p><b class="spot-w spot-t">Built with:</b><b class="spot-w"></b><b class="spot-w"></b><i class="spot-line"></i>';
  orbitsBox.parentNode.insertBefore(spot, orbitsBox.nextSibling);
  var spotVeil = spot.querySelector('.spot-veil'), spotK = spot.querySelector('.spot-k'), spotCount = spotK.querySelector('b');
  var spotLine = spot.querySelector('.spot-line'), spotT = spot.querySelector('.spot-t'), spotW = [].slice.call(spot.querySelectorAll('.spot-w:not(.spot-t)'));
  spotW.forEach(function (w) { w.L = null; });
  // Each name's size: as big as fits (wide names smaller), measured once per layout.
  function measureSpot(c) {
    var o = c.orbit, w = spotW[0];
    if (!o) return;
    var base = clamp(Math.min(VW * 0.105, VH * 0.19), 44, 150);
    spot.style.display = 'block'; w.style.visibility = 'hidden'; w.style.transform = 'none'; w.style.fontSize = base + 'px';
    o.labels.forEach(function (L) {
      w.textContent = L.text;
      var wd = w.offsetWidth || 1, fs = Math.min(base, base * VW * 0.84 / wd);
      L.fs = fs; L.sh = w.offsetHeight * fs / base;
    });
    // "Built with:" before them, a little smaller than a name
    w.textContent = spotT.textContent;
    spotT.fs = Math.min(base * 0.82, base * VW * 0.8 / (w.offsetWidth || 1)); spotT.sh = w.offsetHeight * spotT.fs / base;
    w.textContent = ''; w.style.visibility = ''; w.style.fontSize = ''; spot.style.display = '';
  }

  /* ---------- the case study's light sweep ---------- */
  var sweep = d.createElement('i');
  sweep.className = 'sweep'; sweep.setAttribute('aria-hidden', 'true');
  orbitsBox.parentNode.insertBefore(sweep, spot);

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
    projRegion(); caseRegion();
    var y = W.scrollY;
    tops = sections.map(function (s) { return s.getBoundingClientRect().top + y; });
    if (wasPortrait !== PORTRAIT && ready[1]) { ready[1] = false; ensure(1); }
    CH.forEach(function (c) { c.expo = null; shapeVars(c); if (c.pn) c.pn.forEach(function (L) { L.w = 0; }); });
    measureOrbits();
    CH.forEach(annVars);
    CH.forEach(caseVars);
    titleWord.measure();
    if (typeof placeHint === 'function') placeHint();
  }
  // A project's shape (landscape) sits in the middle, a little high, with room under it for its
  // name and its sentence (the tallest of any project's); on a short screen it moves up, under the
  // top bar, and gets smaller.
  function projRegion() {
    if (PORTRAIT) return;
    var hh = 0;
    CH.forEach(function (c) { if (c.head) hh = Math.max(hh, c.head.offsetHeight); });
    if (!hh) return;
    var bot = 16 + hh + clamp(CHh * 0.034, 14, 36), half = Math.min(0.44 * CHh / 2, (CHh - 60 - bot) / 2);
    var cy = Math.min(0.42 * CHh, CHh - bot - half);
    PROJ_R[1] = 1 - cy / (CHh / 2); PROJ_R[3] = Math.max(0.2, half / (CHh / 2));
  }
  // A pipeline (landscape) gets the height left between its header, under the top bar, and what
  // goes under it: its names, the step's words and the link (as tall as the page makes them, the
  // tallest of any case study, so every pipeline is drawn the same size).
  function caseRegion() {
    if (PORTRAIT) return;
    var hh = 0, oh = 0, ah = 0, kh = 0;
    CH.forEach(function (c) {
      if (!c.isCase || !c.ol) return;
      var h = c.frame.querySelector('.cs-head'), a = c.frame.querySelector('.cs-cta'), k = c.frame.querySelector('.cs-kpis');
      hh = Math.max(hh, h ? h.offsetHeight : 0); oh = Math.max(oh, c.ol.offsetHeight);
      ah = Math.max(ah, a ? a.offsetHeight : 0); kh = Math.max(kh, k ? k.offsetHeight : 0);
    });
    if (!oh) return;
    // (with reduced motion the figures go in a row over the link)
    var top = 64 + hh + clamp(CHh * 0.022, 10, 24), bot = 20 + ah + 26 + (REDUCE ? kh + 14 : 0) + oh + clamp(CHh * 0.026, 14, 30) + 34;
    var half = Math.max(0.16 * CHh, (CHh - top - bot) / 2);
    CASE_R[1] = 1 - (top + half) / (CHh / 2);
    CASE_R[3] = Math.min(0.5, half / (CHh / 2));
  }
  // Tell the CSS where a chapter's shape is on screen, so the text can sit around it.
  function shapeVars(c) {
    var sh = c.film.shape;
    if (!ready[sh] || !HH) return;
    var r = region(c), s = fitScale(c, r), cy = (1 - r[1]) * CHh / 2, hh = boxes[sh][1] * s / HH * CHh / 2;
    c.frame.style.setProperty('--shape-top', (cy - hh).toFixed(1) + 'px');
    c.frame.style.setProperty('--shape-bottom', (cy + hh).toFixed(1) + 'px');
  }
  // How far a chapter's shape reaches on screen from its centre (px: left, right, up, down), at
  // rest: its points turned the way the chapter shows them (all the way round if it spins, both
  // ways if it sways) and seen from the camera. The text round it keeps clear of that.
  var YAWS8 = [0, 0.785, 1.571, 2.356, 3.142, 3.927, 4.712, 5.498];
  function shapeExt(c) {
    var f = c.film, P = pts[f.shape];
    if (!P || !HH) return null;
    var r = region(c), s = fitScale(c, r), X0 = r[0] * HW, Y0 = r[1] * HH, tn = Math.tan(FOV / 2);
    var yaws = f.spin ? YAWS8 : f.sway ? [-f.sway, 0, f.sway] : [0];
    var pc = Math.cos(f.pitch || 0), ps = Math.sin(f.pitch || 0), rc = Math.cos(f.roll || 0), rs = Math.sin(f.roll || 0);
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (var a = 0; a < yaws.length; a++) {
      var yw = yaws[a] + (f.yaw || 0), yc = Math.cos(yw), ys = Math.sin(yw);
      for (var j = 0; j < P.length; j += 3) {
        var x = P[j], y = P[j + 1], z = P[j + 2];
        var xa = yc * x + ys * z, za = -ys * x + yc * z;          // turn (yaw)
        var xb = rc * xa - rs * y, yb = rs * xa + rc * y;        // roll
        var yd = pc * yb - ps * za, zd = ps * yb + pc * za;      // tilt (pitch)
        var k = 1 / ((CAM_D - zd * s) * tn);
        var sx = (X0 + xb * s) * k / ASPECT, sy = (Y0 + yd * s) * k;
        if (sx < x0) x0 = sx; if (sx > x1) x1 = sx; if (sy < y0) y0 = sy; if (sy > y1) y1 = sy;
      }
    }
    var cx = (r[0] + 1) * CW / 2, cy = (1 - r[1]) * CHh / 2;
    return { cx: cx, cy: cy, l: cx - (x0 + 1) * CW / 2, r: (x1 + 1) * CW / 2 - cx, t: cy - (1 - y1) * CHh / 2, b: (1 - y0) * CHh / 2 - cy };
  }
  // Where the notes round a project's shape go (landscape): beside the shape, above and below the
  // band the ring's names pass through, so they never cross.
  var gN = {};
  function annVars(c) {
    var sh = c.film.shape;
    if (!c.anns || !ready[sh] || !HH) return;
    var e = shapeExt(c), r = region(c), s = fitScale(c, r), hw = boxes[sh][0] * s / HW * CW / 2;
    if (!e) return;
    var gap = clamp(CW * 0.036, 28, 60), band = 0, o = c.orbit, side = Math.max(e.l, e.r);
    if (o && o.maxW && !PORTRAIT) {
      ringSize(c, o, e.cx, e.cy, hw, gN);
      var dx = Math.max(0, side + gap - o.maxW * 0.5);
      if (dx < gN.rx) band = gN.ry * Math.sqrt(1 - dx * dx / (gN.rx * gN.rx)) + o.maxH * 0.5 + 10;
    }
    var st = c.frame.style;
    st.setProperty('--cx', e.cx.toFixed(1) + 'px'); st.setProperty('--cy', e.cy.toFixed(1) + 'px');
    st.setProperty('--hw', (side + gap).toFixed(1) + 'px'); st.setProperty('--gap', gap.toFixed(1) + 'px');
    st.setProperty('--band', Math.max(band, 16).toFixed(1) + 'px');
    st.setProperty('--sb', (e.cy + e.b).toFixed(1) + 'px');
  }
  measure();
  function region(ch) {
    var f = ch.film;
    if (PORTRAIT) return f.regionP || [0, 0.42, 0.8, 0.34];
    return f.region || PROJ_R;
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
  // the spotlight: how far the rest of the picture is dimmed (0 to 1), and the kick of each name
  var spotDim = 0, kick = 0;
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
  // A case study comes in behind the light: everything slides along with it (left to right) and
  // comes into focus; the steps inside change by themselves (caseFrame). It leaves like a project.
  function caseTimeline(ch, tl) {
    var fr = ch.frame, all = ['.cs-k', '.cs-flow', '.cs-pin', '.cs-steps', '.cs-kpis', '.cs-cta'].map(function (q) { return fr.querySelector(q); }).filter(Boolean);
    tl.fromTo(all, { opacity: 0, x: -40, filter: 'blur(6px)' }, { opacity: 1, x: 0, filter: 'blur(0px)', duration: 0.16, stagger: 0.03, ease: 'power3.out' }, 0.06);
    tl.to(all, { opacity: 0, y: -22, duration: 0.13, stagger: 0.018, ease: 'power2.in' }, 0.56);
  }
  // A project's text, by the beat once its shape has landed: the name under the shape (its
  // letters flip up), its sentence line by line, then the notes round the shape, one per beat:
  // a line draws out from the shape and the note comes in along it (a figure counts up).
  function reveal(ch) {
    var fr = ch.frame, tl = gsap.timeline({ paused: true });
    var lead = [fr.querySelector('.ch-n'), fr.querySelector('.ch-ctx')].filter(Boolean);
    var title = fr.querySelector('.ch-title'), pitch = fr.querySelector('.ch-pitch');
    tl.fromTo(lead, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.1, ease: 'power3.out' }, 0);
    if (title) {
      var st = W.SplitText.create(title, { type: 'words,chars', charsClass: 'char' }); splits.push(st);
      gsap.set(title, { perspective: 600 });
      tl.fromTo(st.chars, { opacity: 0, yPercent: 115, rotateX: -85 }, { opacity: 1, yPercent: 0, rotateX: 0, duration: 0.7, stagger: { amount: 0.28 }, ease: 'power4.out' }, 0.04);
    }
    if (pitch) {
      var sp = W.SplitText.create(pitch, { type: 'lines', mask: 'lines', linesClass: 'line' }); splits.push(sp);
      tl.fromTo(sp.lines, { yPercent: 105 }, { yPercent: 0, duration: 0.6, stagger: 0.09, ease: 'power3.out' }, BEAT);
    }
    // (on a phone the notes are under the name, one after another: they rise into place)
    (ch.anns || []).forEach(function (a, j) {
      var at = BEAT * (j ? 2 + j * 0.5 : 2), dir = /l$/.test(a.getAttribute('data-slot')) ? 1 : -1, ln = a.querySelector('.ann-line');
      var dx = PORTRAIT ? 0 : 1, dy = PORTRAIT ? 1 : 0;
      if (ln) tl.fromTo(ln, { scaleX: 0 }, { scaleX: 1, duration: 0.34, ease: 'power3.out' }, at);
      if (a.classList.contains('ch-role')) {
        var rk = a.querySelector('.role-k'), rt = a.querySelector('.role-t');
        var sr = W.SplitText.create(rt, { type: 'words', wordsClass: 'w' }); splits.push(sr);
        tl.fromTo(a, { '--bar': 0 }, { '--bar': 1, duration: 0.45, ease: 'power3.out' }, at + 0.1);
        tl.fromTo(rk, { opacity: 0, x: 16 * dir * dx, y: 8 * dy }, { opacity: 1, x: 0, y: 0, duration: 0.45, ease: 'power3.out' }, at + 0.12);
        tl.fromTo(sr.words, { opacity: 0, y: 9, filter: 'blur(5px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.4, stagger: { amount: 0.4 }, ease: 'power2.out' }, at + 0.2);
      } else {
        var body = [].slice.call(a.children).filter(function (el) { return el !== ln; });
        tl.fromTo(body, { opacity: 0, x: 22 * dir * dx, y: 12 * dy, filter: 'blur(6px)' }, { opacity: 1, x: 0, y: 0, filter: 'blur(0px)', duration: 0.5, stagger: 0.08, ease: 'power3.out' }, at + 0.12);
        var num = a.querySelector('[data-count]');
        if (num) count(num, tl, at + 0.12, 0.75);
      }
    });
    return tl;
  }
  // Each frame: how far each project's text has come in (the time since its shape landed; the
  // orbit starts on that beat).
  function revealFrame(now) {
    for (var i = 0; i < n; i++) {
      var c = CH[i];
      if (!c.rv) continue;
      var o = c.orbit, t = clamp(o && o.t0 >= 0 ? now - o.t0 : 0, 0, c.rv.duration());
      if (t !== c.rvT) { c.rvT = t; c.rv.time(t); }
    }
  }
  function buildTimelines() {
    splits.forEach(function (s) { s.revert(); }); splits = [];
    TL.forEach(function (t) { t.kill(); });
    CH.forEach(function (c) { if (c.rv) { c.rv.kill(); c.rv = null; c.rvT = -1; } });
    TL = CH.map(function (ch) {
      var fr = ch.frame, tl = gsap.timeline({ paused: true });
      var title = fr.querySelector('.ch-title, .end-title'), pitch = fr.querySelector('.ch-pitch, .end-line'), big = fr.querySelector('.ch-big');
      var role = fr.querySelector('.ch-role');
      var others = [].slice.call(fr.children).filter(function (el) { return el !== title && el !== pitch && el !== big && el !== role && !el.classList.contains('sr-only') && el.tagName !== 'H1'; });
      // a project that turns to its case study keeps its text in place while the light wipes it away
      var turn = !!ch.caseCh;
      if (REDUCE || !W.SplitText) {
        var all = others.concat([title, pitch, role].filter(Boolean));
        tl.fromTo(all, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'none' }, 0.2);
        tl.to(all, { opacity: 0, duration: 0.2, ease: 'none' }, 0.6);
      } else if (ch.isCase) caseTimeline(ch, tl);
      else if (ch.head) {
        // A project: the scroll only brings its text in and out as a whole (for the turn to its
        // pipeline, a drift into the light, which wipes it away); what is in it comes by the beat
        // once the shape has landed (ch.rv, run by revealFrame).
        var outer = [ch.head, fr.querySelector('.ch-role'), fr.querySelector('.ch-kpis')].filter(Boolean);
        tl.fromTo(outer, { opacity: 0 }, { opacity: 1, duration: 0.1, ease: 'none' }, 0.32);
        tl.to(outer, { x: -26, duration: 0.34, ease: 'power1.in' }, 0.64);
        ch.rv = reveal(ch);
      } else {
        tl.fromTo(others, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.16, stagger: 0.028, ease: 'power3.out' }, 0.14);
        if (!turn) tl.to(others, { opacity: 0, y: -22, duration: 0.13, stagger: 0.018, ease: 'power2.in' }, 0.56);
        if (title) {
          var st = W.SplitText.create(title, { type: 'words,chars', charsClass: 'char' }); splits.push(st);
          gsap.set(title, { perspective: 600 });
          tl.fromTo(st.chars, { opacity: 0, yPercent: 115, rotateX: -85 }, { opacity: 1, yPercent: 0, rotateX: 0, duration: 0.2, stagger: { amount: 0.09 }, ease: 'power4.out' }, 0.17);
          if (!turn) tl.to(st.chars, { opacity: 0, yPercent: -90, rotateX: 70, duration: 0.15, stagger: { amount: 0.06 }, ease: 'power3.in' }, 0.54);
        }
        if (pitch) {
          var sp = W.SplitText.create(pitch, { type: 'lines', mask: 'lines', linesClass: 'line' }); splits.push(sp);
          tl.fromTo(sp.lines, { yPercent: 105 }, { yPercent: 0, duration: 0.17, stagger: 0.022, ease: 'power3.out' }, 0.24);
          if (!turn) tl.to(sp.lines, { yPercent: -105, duration: 0.13, stagger: 0.015, ease: 'power2.in' }, 0.55);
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
          if (!turn) tl.to(role, { opacity: 0, y: -20, duration: 0.13, ease: 'power2.in' }, 0.565);
        }
        // the turn: a slow drift to the left and a late fade, behind the light (see sweepFrame)
        if (turn) tl.to(others.concat([title, pitch, role].filter(Boolean)), { opacity: 0, x: -34, duration: 0.3, ease: 'power2.in' }, 0.66);
        // the title's lockup: the lines draw out from the middle while the letters close up
        var idLines = fr.querySelectorAll('.id-line'), idText = fr.querySelector('.id-text');
        if (idLines.length) tl.fromTo(idLines, { scaleX: 0 }, { scaleX: 1, duration: 0.24, ease: 'power3.out' }, 0.2);
        if (idText) tl.fromTo(idText, { letterSpacing: '0.75em', opacity: 0 }, { letterSpacing: '0.24em', opacity: 1, duration: 0.26, ease: 'power3.out' }, 0.15);
      }
      // the numbers count up, and land before the chapter comes to rest (progress 0.5)
      if (!ch.rv) [].forEach.call(fr.querySelectorAll('[data-count]'), function (el, j) { count(el, tl, 0.26 + j * 0.03, 0.16); });
      tl.set({}, {}, 1);
      tl.progress(0);
      ch.p = -1;
      fr.classList.toggle('off', ch.i !== Math.round(Fv));
      return tl;
    });
  }

  /* ---------- scrolling ---------- */
  var lenis = null, F = 0, Fv = 0, jump = null, playing = false, hold = 0, gliding = false, introOn = false, introTL = null;
  var GLIDE = 2.2, GLIDE_CASE = 1.8, BEAT = 0.6, SPOT_AT = 8 * BEAT, PROJ_BEATS = 32, scrollTween = null, START = [], acc = 0;
  // How long the reel rests on chapter k when it plays by itself, how long it then takes to move
  // on, and when each chapter starts. The score is 100 BPM, a beat is 0.6 s, and the cut into a
  // project lands 1.42 s into the glide (0.78 s before it ends). From that cut: "Built with:"
  // lands on beat 7 and the stack's names on beats 8, 9, 10 ... (one per name); the turn to the
  // pipeline takes three beats; the pipeline gets the rest of the project's 32 beats (eight bars,
  // one section of the score), which ends on the next project's cut.
  function names(c) { return c && c.orbit ? c.orbit.labels.length : 0; }
  function caseBeats(c) { return PROJ_BEATS - 11 - names(c.proj); }
  function holdOf(k) {
    var c = CH[clamp(k, 0, n - 1)];
    if (c.film.hold) return c.film.hold;
    if (c.caseCh) return SPOT_AT + names(c) * BEAT - 0.78;
    if (c.isCase) return caseBeats(c) * BEAT - 1.42;
    return 5.6;
  }
  function glideOf(k) { return CH[clamp(k, 0, n - 1)].caseCh ? GLIDE_CASE : GLIDE; }
  for (var kk = 0; kk < n; kk++) { START[kk] = acc; acc += holdOf(kk) + glideOf(kk); }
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
  // (soft: an even, gentle ease for the turn to a case study, so the light crosses the screen at
  // a steady pace instead of in a rush through the middle)
  function easeCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeSine(t) { return (1 - Math.cos(Math.PI * t)) / 2; }
  function scrollToY(y, dur, done, soft) {
    if (lenis) {
      if (!dur) { lenis.scrollTo(y, { immediate: true, force: true }); if (done) done(); return; }
      lenis.scrollTo(y, { duration: dur, easing: soft ? easeSine : easeCubic, force: true, lock: false, onComplete: done });
      return;
    }
    html.classList.add('no-snap');
    if (scrollTween) scrollTween.kill();
    if (!dur) { W.scrollTo(0, y); requestAnimationFrame(function () { html.classList.remove('no-snap'); }); if (done) done(); return; }
    var o = { y: W.scrollY };
    scrollTween = gsap.to(o, { y: y, duration: dur, ease: soft ? 'sine.inOut' : 'power3.inOut', onUpdate: function () { W.scrollTo(0, o.y); }, onComplete: function () { scrollTween = null; html.classList.remove('no-snap'); if (done) done(); } });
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
    if (dist <= 1.05) {
      // between a project and its case study: the turn, as slow and even as when the reel plays
      var here = CH[Math.round(Fv)], turn = CH[k].proj === here || here.proj === CH[k];
      gliding = true; scrollToY(tops[k], opts.dur || (turn ? GLIDE_CASE : 1.5), function () { gliding = false; hold = 0; }, turn);
      return;
    }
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
  // (quiet: the caller moves the clock itself, then brings the music into step)
  function setPlaying(v, quiet) {
    if (v === playing) return;
    playing = v;
    html.classList.toggle('playing', v);
    playBtns.forEach(function (b) { b.setAttribute('aria-label', v ? 'Pause the reel' : 'Play the reel'); });
    if (v) {
      if (introOn) skipIntro();
      hold = 0;
      if (Fv > n - 1.02) go(0, { instant: true });
      playClock = clockNow();
      if (!quiet) syncScore();
    }
  }
  // Bring the score to the reel's clock (a short crossfade on the beat), and the clock to the
  // score: the beat is kept by moving the reel up to half a beat. Returns that move.
  function syncScore() {
    var eps = Sound.sync ? Sound.sync() : 0;
    playClock += eps;
    return eps;
  }
  function stopPlay() { if (playing) setPlaying(false); }
  playBtns.forEach(function (b) { b.addEventListener('click', function () { setPlaying(!playing); }); });
  // Explore: the reel starts with sound. A riser builds, and the first cut lands on its peak and
  // on the score's drop (SCORE_AT below lines the music up with this moment).
  var exploreBtn = d.querySelector('[data-explore]'), LEAD = 0.58;
  if (exploreBtn) exploreBtn.addEventListener('click', function (e) {
    e.preventDefault();
    if (Sound.supported && !(Sound.on && !Sound.blocked)) toggleSound(true);
    var was = playing;
    if (!playing) setPlaying(true, true);
    if (Math.round(Fv) === 0 && !jump && !gliding) {
      hold = holdOf(0) - LEAD; playClock = clockNow();
      var eps = syncScore();
      // if the recording takes a moment to get ready, start it that much further in, so its
      // peak still lands on the cut
      var t0 = performance.now();
      Sound.ready('riser').then(function () {
        var late = (performance.now() - t0) / 1000;
        if (playing && Math.round(Fv) === 0 && late < 1.4) Sound.riser({ offset: late + eps });
      });
    } else if (!was) syncScore();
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
  // The music is on from the start (see start()); where the browser holds it back until the first
  // click, tap or key press, a hint by the sound button says so. Turning it off is remembered.
  var soundBtn = d.querySelector('.top-sound'), soundHint = d.querySelector('.sound-hint');
  function soundUI() {
    var out = Sound.on && !Sound.blocked;
    html.classList.toggle('sound', !!out);
    html.classList.toggle('sound-wait', !!(Sound.on && Sound.blocked));
    if (soundBtn) soundBtn.setAttribute('aria-pressed', out ? 'true' : 'false');
  }
  Sound.onstate = soundUI;
  function toggleSound(want) {
    if (!Sound.supported) return;
    want = want == null ? !(Sound.on && !Sound.blocked) : want;
    Sound.enable(want);
    try { W.localStorage.setItem('reel-sound', want ? 'on' : 'off'); } catch (e) { /* private mode */ }
    soundUI();
  }
  function autoSound() {
    var pref = null;
    try { pref = W.localStorage.getItem('reel-sound'); } catch (e) { /* private mode */ }
    if (!Sound.supported || !Sound.autostart || pref === 'off' || (navigator.connection && navigator.connection.saveData)) return;
    Sound.autostart();
    soundUI();
  }
  // where the hint points: under the sound button
  function placeHint() {
    if (!soundBtn || !soundHint) return;
    var r = soundBtn.getBoundingClientRect();
    if (r.width) html.style.setProperty('--hint-r', (VW - r.left - r.width / 2).toFixed(0) + 'px');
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
    return START[k] + (f > 0.001 && k < n - 1 ? holdOf(k) + f * glideOf(k) : Math.min(hold, holdOf(k)));
  }
  Sound.clock = function () { return (playing ? playClock : filmTime) + SCORE_AT; };
  var fresh = true;
  Sound.landing = function () { return fresh; };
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
    // a case study: an address opens its scene in the film; a link in the page opens the full text
    if (/^p-/.test(id)) {
      var c = caseList().find(function (ch) { return ch.caseId === id; });
      if (!c) return false;
      if (first) { scrollToY(tops[c.i], 0); Fv = c.i; startJump(GALAXY, c, 1.8); }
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
  // Where a chapter's shape is on screen and how big a ring fits around it (on a phone, clear
  // of the text under it).
  var gA = {};
  function ringSize(ch, o, cx, cy, half, out) {
    var shape = ch.film.orbit || [1.12, 0.28], lw = o.maxW * 0.5;
    var rx = Math.max(half * shape[0], Math.min(CW * 0.17, 250)), ry;
    if (PORTRAIT) {
      rx = Math.min(rx, CW * 0.5 - lw - 8);
      ry = Math.min(rx * 0.62, Math.max(24, ch.edge - cy - o.maxH - 6));
    } else {
      rx = Math.min(rx, CW * 0.5 - lw - 18);
      ry = rx * shape[1];
    }
    out.cx = cx; out.cy = cy; out.rx = Math.max(rx, 40); out.ry = ry;
    return out;
  }
  function ringGeom(ch, o, out) {
    var f = ch.film, r = region(ch), s = fitScale(ch, r), box = boxes[f.shape] || [1, 1];
    op[0] = r[0] * HW; op[1] = r[1] * HH; op[2] = 0; px(E.project(op, oc));
    op[0] += box[0] * s; px(E.project(op, oe));
    return ringSize(ch, o, oc[0], oc[1], Math.abs(oe[0] - oc[0]), out);
  }
  function orbitFrame(t, now) {
    for (var i = 0; i < n; i++) {
      var c = CH[i], o = c.orbit;
      if (!o) continue;
      // how far the film is from this project (its own place, its case study or on the way between): 0 when there
      var b = c.caseCh, hi = b ? b.i : i;
      var dist = introOn ? 9 : !jump ? (Fv < i ? i - Fv : Fv > hi ? Fv - hi : 0)
        : c === jump.b || (b && b === jump.b) ? (jump.t >= 0.86 ? 0.12 * (1 - jump.t) / 0.14 : 9)
        : c === jump.a || (b && b === jump.a) ? 0.06 + jump.t * 1.2 : 9;
      if (dist > 0.62 || (o.t0 < 0 && !(dist < 0.22 && ready[c.film.shape]))) {
        if (o.on) { o.on = false; o.el.style.display = 'none'; }
        if (dist > 0.62) o.t0 = -1;
        continue;
      }
      // (the ring starts on the cut, which lands on a beat: keep the spotlight's names on the beat too)
      if (o.t0 < 0) { o.t0 = now + toBeat(BEAT / 2); o.spun = -1; o.titled = false; o.labels.forEach(function (L) { L.landed = false; L.hide = 0; L.el.classList.remove('lit'); }); }
      if (!o.on) { o.on = true; o.el.style.display = ''; }
      // the ring stays with the project: when the turn to the pipeline begins, its names fly
      // outwards and fade (the pipeline shows them again, as its nodes)
      var g = !b ? 0 : jump ? (jump.a === b || jump.b === b ? 1 : 0) : clamp((Fv - i - 0.04) / 0.4, 0, 1);
      ringGeom(c, o, gA);
      var cx = gA.cx, cy = gA.cy, rx = gA.rx, ry = gA.ry;
      var f = c.film, out = Math.max(clamp((dist - 0.12) / 0.3, 0, 1), g * g * (3 - 2 * g)), age = now - o.t0;
      var spin = REDUCE ? 0 : t * 0.14 + dragYaw * (f.drag == null ? 1 : f.drag);
      var draw = REDUCE ? 1 : 1 - Math.pow(1 - clamp(age / 0.9, 0, 1), 3), grow = 1 + out * 0.4;
      var gx = rx * grow, gy = ry * grow;
      o.back.setAttribute('d', 'M' + (cx - gx).toFixed(1) + ' ' + cy.toFixed(1) + 'A' + gx.toFixed(1) + ' ' + gy.toFixed(1) + ' 0 0 1 ' + (cx + gx).toFixed(1) + ' ' + cy.toFixed(1));
      o.front.setAttribute('d', 'M' + (cx + gx).toFixed(1) + ' ' + cy.toFixed(1) + 'A' + gx.toFixed(1) + ' ' + gy.toFixed(1) + ' 0 0 1 ' + (cx - gx).toFixed(1) + ' ' + cy.toFixed(1));
      o.back.style.strokeDashoffset = o.front.style.strokeDashoffset = (1 - draw).toFixed(3);
      o.el.style.opacity = ((1 - out) * (1 - 0.45 * (spotOf === c ? spotDim : 0))).toFixed(3);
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
        var a = (0.34 + 0.66 * front) * clamp(u * 5, 0, 1) * (1 - out) * (1 - (L.hide || 0));
        L.x = x; L.y = y; L.sc = sc;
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

  /* ---------- the spotlight: each frame ---------- */
  // Once a project has been on screen for seven beats, the names of its stack leave the orbit one
  // per beat: each flies from its place to the middle of the screen, growing as it comes, lands
  // on the beat (a tick and a kick of light), pushes in slowly, then goes past the camera while the
  // next one comes in. The rest of the picture steps back meanwhile. Then the case study turns in.
  var SP_IN = 0.34, SP_HOLD = 0.28, SP_OUT = 0.32, spotOf = null, spotTint = null;
  function spotFrame(now, dt) {
    var c = null, fade = 0;
    if (!introOn && !REDUCE && !jump) {
      var k = Math.round(Fv), ck = CH[k], off = Fv - k;
      if (ck && ck.caseCh && ck.orbit && ck.orbit.t0 >= 0 && off > -0.05 && off < 0.3) { c = ck; fade = clamp(1 - (off - 0.02) / 0.16, 0, 1); }
    }
    if (spotOf && spotOf !== c) { spotOf.frame.style.opacity = ''; spotOf.frame.style.filter = ''; spotOf.orbit.labels.forEach(function (L) { L.hide = 0; }); }
    spotOf = c;
    var target = 0, cnt = 0, start = 0, o = null;
    if (c) {
      o = c.orbit; cnt = o.labels.length; start = o.t0 + SPOT_AT;
      if (now > start - BEAT - SP_IN - 0.25 && now < start + (cnt - 1) * BEAT + SP_HOLD + SP_OUT * 0.6) target = fade;
      if (spotTint !== c) { spotTint = c; spot.style.setProperty('--c1', c.el.style.getPropertyValue('--c1')); spot.style.setProperty('--c2', c.el.style.getPropertyValue('--c2')); }
    }
    spotDim += (target - spotDim) * (1 - Math.exp(-dt * (target > spotDim ? 9 : 5)));
    if (spotDim < 0.002 && !target) spotDim = 0;
    // the project's own text steps back while the names come
    if (c) {
      c.frame.style.opacity = spotDim > 0.002 ? (1 - 0.86 * spotDim).toFixed(3) : '';
      c.frame.style.filter = spotDim > 0.002 && !MOBILE ? 'blur(' + (spotDim * 2.2).toFixed(2) + 'px)' : '';
    }
    spotVeil.style.opacity = (spotDim * 0.9).toFixed(3);
    var shown = [null, null], latest = -1;
    if (c) {
      for (var j = 0; j < cnt; j++) {
        var L = o.labels[j], landAt = start + j * BEAT, ph = now - landAt;
        // the name leaves its place in the orbit as it flies, and comes back after it has gone by
        L.hide = ph < -SP_IN * 0.75 ? 0 : ph < BEAT ? 1 : 1 - clamp((ph - BEAT) / 0.45, 0, 1);
        if (ph >= -SP_IN && ph < SP_HOLD + SP_OUT) shown[j % 2] = { L: L, j: j, ph: ph };
        if (ph >= 0) latest = j;
      }
      // the landing: a tick on the beat and a kick of light
      if (latest > o.spun) {
        o.spun = latest;
        if (fade > 0.5 && now - (start + latest * BEAT) < 0.15) {
          kick = 1;
          if (Sound.on) Sound.tick({ gain: 0.22, rate: 0.82 + latest * 0.07 });
        }
      }
    }
    for (var w = 0; w < 2; w++) drawWord(spotW[w], shown[w], fade);
    drawTitle(c, o, start, now, fade);
    // the label above the names ("Built with 03 / 07") and a line that draws out under each one
    spotK.style.opacity = latest >= 0 ? (spotDim * fade).toFixed(3) : 0;
    var cur = c ? o.labels[Math.max(0, latest)] : null, lp = latest >= 0 ? now - (start + latest * BEAT) : -1;
    if (cur) {
      var cnt2 = pad2(Math.max(0, latest) + 1) + ' / ' + pad2(cnt);
      if (spotCount.textContent !== cnt2) spotCount.textContent = cnt2;
      spotK.style.transform = 'translate3d(0,' + (VH / 2 - cur.sh * 0.62 - 26).toFixed(1) + 'px,0)';
      spotLine.style.transform = 'translate3d(0,' + (VH / 2 + cur.sh * 0.5 + 14).toFixed(1) + 'px,0) scaleX(' + (1 - Math.pow(1 - clamp(lp / 0.3, 0, 1), 3)).toFixed(3) + ')';
      spotLine.style.opacity = (spotDim * fade * (1 - 0.7 * clamp((lp - 0.3) / 0.3, 0, 1))).toFixed(3);
    } else spotLine.style.opacity = 0;
  }
  // "Built with:" lands one beat before the first name, then rises and shrinks into the label
  // above the names as the first one comes in.
  function drawTitle(c, o, start, now, fade) {
    var w = spotT, tph = c ? now - (start - BEAT) : -9;
    if (!c || fade <= 0 || tph < -SP_IN || tph >= BEAT) { if (w.on) { w.on = false; w.style.opacity = 0; } return; }
    if (!w.on) { w.on = true; w.style.fontSize = (w.fs || 80) + 'px'; }
    var y = VH / 2, sc = 1, op = 1, blur = 0, out = BEAT - SP_IN;
    if (tph < 0) {
      var u = clamp((tph + SP_IN) / SP_IN, 0, 1), e = 1 - Math.pow(1 - u, 3);
      y = VH / 2 + 70 * (1 - e); sc = lerp(0.62, 1, e); op = clamp(u * 2.5, 0, 1); blur = (1 - e) * 10;
    } else if (tph < out) sc = 1 + tph * 0.1;
    else {
      var v = clamp((tph - out) / SP_IN, 0, 1), e2 = v * v, L = o.labels[0];
      y = lerp(VH / 2, VH / 2 - (L && L.sh ? L.sh : 120) * 0.62 - 26, e2); sc = lerp(1 + out * 0.1, 0.16, e2); op = 1 - v;
    }
    if (tph >= 0 && !o.titled) {
      o.titled = true;
      if (fade > 0.5 && tph < 0.15) { kick = 0.7; if (Sound.on) Sound.tick({ gain: 0.2, rate: 0.7 }); }
    }
    w.style.transform = 'translate3d(' + (VW / 2).toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) translate(-50%,-50%) scale(' + sc.toFixed(4) + ')';
    w.style.opacity = (op * fade).toFixed(3);
    w.style.filter = blur > 0.05 ? 'blur(' + blur.toFixed(2) + 'px)' : '';
  }
  function drawWord(w, s, fade) {
    if (!s || fade <= 0) { if (w.on) { w.on = false; w.style.opacity = 0; } return; }
    var L = s.L, ph = s.ph, cx = VW / 2, cy = VH / 2, x = cx, y = cy, sc, op;
    if (w.L !== L) { w.L = L; w.textContent = L.text; w.style.fontSize = L.fs + 'px'; }
    w.on = true;
    if (ph < 0) {
      // from its place in the orbit, growing as it comes
      var u = clamp((ph + SP_IN) / SP_IN, 0, 1), e = 1 - Math.pow(1 - u, 3), s0 = 11 * (L.sc || 1) / L.fs;
      x = lerp(L.x || cx, cx, e); y = lerp(L.y || cy, cy, e);
      sc = lerp(s0, 1, e) * (1 + 0.05 * Math.sin(Math.PI * u)); op = clamp(u * 3, 0, 1);
    } else if (ph < SP_HOLD) { sc = 1 + ph * 0.14; op = 1; }
    else {
      // past the camera (fading fast, so it never fights the next name)
      var v = clamp((ph - SP_HOLD) / SP_OUT, 0, 1);
      sc = 1 + SP_HOLD * 0.14 + v * v * 1.8; op = (1 - v) * (1 - v) * (1 - 0.3 * v);
    }
    w.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) translate(-50%,-50%) scale(' + sc.toFixed(4) + ')';
    w.style.opacity = (op * fade).toFixed(3);
  }

  /* ---------- the case study: the pipeline, one step at a time ---------- */
  // When a case study comes to rest, its pipeline lights up step by step, on the beat: the step's
  // nodes and the links into them light (uPipe in the shader) and their names appear, while one
  // keyword and one short sentence come in for it and the last ones leave. A rail of the steps'
  // keywords shows where in the flow it is, and the numbers come with the last step. While the
  // reel plays, the steps share out the beats the case study has; scrolled to by hand, each step
  // gets five beats, then the whole flow stays lit and the rail's keywords show a step again.
  function caseInit(c) {
    var fr = c.frame;
    c.ol = fr.querySelector('.cs-steps');
    if (!c.ol) return;
    c.lis = [].slice.call(c.ol.children); c.cnt = c.lis.length;
    c.act = 0; c.lit = -1; c.pipeV = 0; c.runT = null; c.pick = -1; c.done = false;
    var flow = d.createElement('div');
    flow.className = 'cs-flow'; flow.setAttribute('aria-hidden', 'true');
    c.flowB = c.lis.map(function (li, j) {
      var b = d.createElement('button'), key = li.querySelector('b');
      b.type = 'button'; b.tabIndex = -1;
      b.innerHTML = '<i></i><span></span>';
      b.lastChild.textContent = key ? key.textContent : pad2(j + 1);
      b.addEventListener('click', function () { stopPlay(); c.pick = j; Sound.tick({ gain: 0.12, rate: 1.2 + j * 0.1 }); });
      flow.appendChild(b);
      return b;
    });
    c.ol.parentNode.insertBefore(flow, c.ol);
    // (landscape: the header over the pipeline; the step's words under the part of it that
    // lights, with a pin up to it: see caseVars)
    var k = fr.querySelector('.cs-k'), head = d.createElement('div');
    head.className = 'cs-head';
    fr.insertBefore(head, k || flow);
    if (k) head.appendChild(k);
    var sum = fr.querySelector('.cs-title');
    if (sum) head.appendChild(sum);
    head.appendChild(flow);
    c.pin = d.createElement('i'); c.pin.className = 'cs-pin'; c.pin.setAttribute('aria-hidden', 'true');
    fr.appendChild(c.pin);
    // each step: its number, and its sentence word by word (a number, marked <strong> in the
    // page, stays one piece and stands out)
    c.lis.forEach(function (li, j) {
      var num = d.createElement('i'), say = li.querySelector('span'), q = 0;
      num.className = 'cs-n'; num.setAttribute('aria-hidden', 'true');
      num.innerHTML = '<b></b><em></em>';
      num.firstChild.textContent = pad2(j + 1); num.lastChild.textContent = ' / ' + pad2(c.cnt);
      li.insertBefore(num, li.firstChild);
      if (!say) return;
      var parts = [].slice.call(say.childNodes);
      say.textContent = '';
      parts.forEach(function (nd) {
        if (nd.nodeType !== 1) {
          // (split at plain spaces only: a no-break space keeps two words together)
          nd.textContent.split(/([ \t\r\n]+)/).forEach(function (w) {
            if (!w) return;
            if (/^[ \t\r\n]+$/.test(w)) { if (say.lastChild) say.appendChild(d.createTextNode(' ')); return; }
            var s = d.createElement('span'); s.className = 'w'; s.style.setProperty('--wi', q++); s.textContent = w; say.appendChild(s);
          });
        } else {
          var s2 = d.createElement('span'); s2.className = 'w n'; s2.style.setProperty('--wi', q++); s2.appendChild(nd); say.appendChild(s2);
        }
      });
    });
    showStep(c, 0, false);
  }
  function showStep(c, act, done) {
    c.lis.forEach(function (li, j) { li.classList.toggle('on', j === act); li.classList.toggle('past', j !== act && (j < act || done)); });
    placeStep(c, act);
    c.flowB.forEach(function (b, j) { b.classList.toggle('on', j === act && !done); b.classList.toggle('past', j < act || done); });
    c.frame.classList.toggle('fin', act === c.cnt - 1 || done);
  }
  // A case study (landscape): where its pipeline reaches on screen (the header goes over it, the
  // step's words under it), and where each step's nodes are across the screen: the words come in
  // under them (kept on screen), and a pin points up at them. The figures, which come with the
  // last step, go on the other side of its words.
  var gP = [0, 0], gR = d.createRange();
  function projRest(c, x, y, out) {
    var f = c.film, r = region(c), s = fitScale(c, r), tn = Math.tan(FOV / 2);
    var yc = Math.cos(f.yaw || 0), ys = Math.sin(f.yaw || 0), pc = Math.cos(f.pitch || 0), ps = Math.sin(f.pitch || 0);
    var xa = yc * x, za = -ys * x, yd = pc * y - ps * za, zd = ps * y + pc * za, k = 1 / ((CAM_D - zd * s) * tn);
    out[0] = ((r[0] * HW + xa * s) * k / ASPECT + 1) * CW / 2;
    out[1] = (1 - (r[1] * HH + yd * s) * k) * CHh / 2;
    return out;
  }
  function caseVars(c) {
    var spec = c.proj && PIPE[c.proj.id];
    if (!spec || !c.ol || !ready[c.film.shape] || !HH) return;
    var e = shapeExt(c);
    if (!e) return;
    var st = c.frame.style, cw = c.ol.offsetWidth || 440, m = 24;
    // (the bottom: under the lowest node's name too)
    var lb = e.cy + e.b;
    for (var i = 0; i < spec.nodes.length; i++) {
      var nd = spec.nodes[i];
      projRest(c, nd[0], nd[1] - (nd[2] === 1 ? 0.105 : 0.082) * 1.5, gP);
      lb = Math.max(lb, gP[1] + 21);
    }
    st.setProperty('--pt', (e.cy - e.t).toFixed(1) + 'px');
    st.setProperty('--pb', (lb + 10).toFixed(1) + 'px');
    c.ax = []; c.nx = [];
    for (var k = 1; k <= c.cnt; k++) {
      var lo = 1e9, hi = -1e9;
      for (var j = 0; j < spec.nodes.length; j++) {
        if (spec.nodes[j][3] !== k) continue;
        projRest(c, spec.nodes[j][0], spec.nodes[j][1], gP);
        lo = Math.min(lo, gP[0]); hi = Math.max(hi, gP[0]);
      }
      var nx = lo < 1e9 ? (lo + hi) / 2 : CW / 2;
      c.nx.push(nx); c.ax.push(clamp(nx, cw / 2 + m, CW - cw / 2 - m));
    }
    // (the figures keep a little way off the last step's words: as wide as its keyword, once its
    // letters have closed up, or its sentence)
    var last = c.ax[c.cnt - 1], left = last >= CW / 2, half = cw / 2, li = c.lis[c.cnt - 1];
    var kb = li.querySelector(':scope > b'), ks = li.querySelector(':scope > span');
    if (kb && ks && kb.offsetWidth) {
      var cs = getComputedStyle(kb), fs = parseFloat(cs.fontSize) || 0, ls = parseFloat(cs.letterSpacing) || 0;
      gR.selectNodeContents(ks);
      var tw = Math.max(kb.offsetWidth - (ls + 0.01 * fs) * kb.textContent.length, gR.getBoundingClientRect().width);
      if (tw > 0) half = Math.min(half, tw / 2);
    }
    c.frame.setAttribute('data-k', left ? 'l' : 'r');
    st.setProperty('--kx', (left ? last - half - 48 : last + half + 48).toFixed(1) + 'px');
    placeStep(c, c.act || 0);
  }
  function placeStep(c, act) {
    if (!c.ax || !c.ax.length) return;
    c.frame.style.setProperty('--ax', c.ax[act].toFixed(1) + 'px');
    c.frame.style.setProperty('--nx', c.nx[act].toFixed(1) + 'px');
  }
  function caseReset(c) {
    c.runT = null; c.lit = -1; c.pick = -1; c.pipeV = 0; c.done = false;
    if (c.act !== 0 || c.wasDone) { c.act = 0; c.wasDone = false; showStep(c, 0, false); }
  }
  function caseFrame(now, dt) {
    for (var i = 0; i < n; i++) {
      var c = CH[i];
      if (!c.isCase || !c.lis) continue;
      if (REDUCE) { c.pipeV = c.cnt + 1; continue; }
      var away = Math.abs(Fv - i), at = !jump && !introOn && away < 0.1;
      if (!at) {
        if (away > 0.98 && (c.runT != null || c.pipeV > 0)) caseReset(c);
        continue;
      }
      // the steps keep the reel's clock while it plays (the case study begins at START[i]),
      // and their own once it has been scrolled to by hand
      if (c.runT == null) c.runT = now;
      var el = playing ? playClock - START[i] : now - c.runT;
      if (el < 0) continue;
      var len = (playing ? Math.max(2, Math.floor((caseBeats(c) - 4.87) / Math.max(1, c.cnt - 1))) : 5) * BEAT;
      var act = c.pick >= 0 ? c.pick : Math.min(c.cnt - 1, Math.floor(el / len));
      var done = c.pick < 0 && !playing && el >= c.cnt * len;
      if (act !== c.act || done !== c.wasDone) { c.act = act; c.wasDone = done; showStep(c, act, done); }
      if (act !== c.lit) {
        c.lit = act;
        if (Sound.on && !gliding) Sound.tick({ gain: 0.14, rate: 1.1 + act * 0.12 });
      }
      // the light: step s is lit through when uPipe reaches s, and is the current one while uPipe
      // is s (between, it hands over); after the last step all of it stays lit
      var target = done ? c.cnt + 1 : act + 1;
      c.pipeV += (target - c.pipeV) * (1 - Math.exp(-dt * (target > c.pipeV ? 9 : 5)));
      if (Math.abs(target - c.pipeV) < 1e-3) c.pipeV = target;
    }
  }

  /* ---------- the pipeline's names (DOM; placed each frame by pipeFrame) ---------- */
  // Each node's name sits under it once its step has lit, brighter while it is the current step
  // (phones show only the current step's names: there is no room for all of them).
  var pipesBox = d.createElement('div');
  pipesBox.className = 'pipes'; pipesBox.setAttribute('aria-hidden', 'true');
  stage.parentNode.insertBefore(pipesBox, orbitsBox);
  CH.forEach(function (c) {
    var spec = c.isCase && c.proj && PIPE[c.proj.id];
    if (!spec) return;
    var box = d.createElement('div');
    box.className = 'pipe-labels'; box.style.display = 'none';
    // (a case study is lit in its project's colours the other way round)
    box.style.setProperty('--c1', c.el.style.getPropertyValue('--c2'));
    box.style.setProperty('--c2', c.el.style.getPropertyValue('--c1'));
    c.pn = spec.nodes.map(function (nd) {
      var el = d.createElement('span');
      el.className = 'pn'; el.textContent = nd[4]; box.appendChild(el);
      return { el: el, x: nd[0], y: nd[1], st: nd[3], r: nd[2] === 1 ? 0.105 : 0.082, w: 0, lit: false };
    });
    pipesBox.appendChild(box);
    c.pnBox = box; c.pnOn = false;
  });
  CH.forEach(function (c) { if (c.isCase) caseInit(c); });
  var pw = [0, 0, 0], pq = [0, 0], curA = null, curB = null, curM = 0;
  function toWorld(m, x, y, z, out) {
    out[0] = m[0] * x + m[4] * y + m[8] * z + m[12];
    out[1] = m[1] * x + m[5] * y + m[9] * z + m[13];
    out[2] = m[2] * x + m[6] * y + m[10] * z + m[14];
    return out;
  }
  function pipeFrame() {
    for (var i = 0; i < n; i++) {
      var c = CH[i];
      if (!c.pn) continue;
      var vis = 0, m = null;
      if (!introOn && ready[c.film.shape]) {
        if (curA === c) { vis = 1 - clamp(curM / 0.25, 0, 1); m = E.mA; }
        else if (curB === c) { vis = clamp((curM - 0.8) / 0.2, 0, 1); m = E.mB; }
      }
      if (vis <= 0.002) { if (c.pnOn) { c.pnOn = false; c.pnBox.style.display = 'none'; } continue; }
      if (!c.pnOn) { c.pnOn = true; c.pnBox.style.display = ''; }
      // each name under its node; two side by side on one row are pushed apart till they clear
      var j, L, P = c.pn;
      for (j = 0; j < P.length; j++) {
        L = P[j];
        if (!L.w) L.w = L.el.offsetWidth;
        px(E.project(toWorld(m, L.x, L.y - L.r * 1.5, 0.03, pw), pq));
        L.px = pq[0]; L.py = pq[1];
      }
      for (var it = 0; it < 3; it++) {
        for (j = 0; j < P.length; j++) for (var q = j + 1; q < P.length; q++) {
          var A = P[j], B = P[q], dx = B.px - A.px, need = (A.w + B.w) / 2 + 6;
          if (Math.abs(A.py - B.py) > 22 || Math.abs(dx) >= need) continue;
          var push = (need - Math.abs(dx)) / 2 * (dx < 0 ? -1 : 1);
          A.px -= push; B.px += push;
        }
      }
      for (j = 0; j < P.length; j++) {
        L = P[j];
        var on = clamp(c.pipeV - L.st + 1, 0, 1), cur = on * (1 - clamp(c.pipeV - L.st, 0, 1));
        var a = vis * on * (PORTRAIT ? cur : 0.6 + 0.4 * cur);
        if (on > 0.5 !== L.lit) { L.lit = on > 0.5; L.el.classList.toggle('lit', L.lit); }
        L.el.classList.toggle('cur', cur > 0.5);
        if (a < 0.003) { if (L.a !== 0) { L.a = 0; L.el.style.opacity = 0; } continue; }
        var x = clamp(L.px, L.w / 2 + 8, CW - L.w / 2 - 8);
        L.el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + L.py.toFixed(1) + 'px,0) translate(-50%,0)';
        L.a = a; L.el.style.opacity = a.toFixed(3);
      }
    }
  }
  // While the reel plays: how long until the next beat of the score (negative when one went by
  // less than `back` seconds ago). Scrolling by hand has no beat to keep: 0.
  function toBeat(back) {
    if (!playing) return 0;
    var ph = ((playClock + SCORE_AT) % BEAT + BEAT) % BEAT;
    return ph < back ? -ph : BEAT - ph;
  }

  /* ---------- the light sweep between a project and its case study ---------- */
  // A line of light crosses the screen as the shape glides over: the project's text is wiped away
  // in front of it and the case study's steps come in behind it (scrubbed, so it runs backwards too).
  var sweepOn = false, clipped = [];
  function sweepFrame() {
    var on = false;
    if (!introOn && !jump && !REDUCE) {
      var k = Math.floor(Fv), c = CH[k], u = Fv - k;
      if (c && c.caseCh && u > 0.001 && u < 0.999) {
        on = true;
        var x = (-0.06 + 1.12 * u) * VW;
        sweep.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0)';
        sweep.style.opacity = Math.min(1, Math.sin(Math.PI * u) * 1.8).toFixed(3);
        if (sweep.c !== c) { sweep.c = c; sweep.style.setProperty('--c1', c.el.style.getPropertyValue('--c1')); sweep.style.setProperty('--c2', c.el.style.getPropertyValue('--c2')); }
        // the project's text stays right of the light, the case study's left of it
        c.frame.style.clipPath = 'inset(-600px -600px -600px ' + (x - c.fl).toFixed(1) + 'px)';
        c.caseCh.frame.style.clipPath = 'inset(-600px ' + (c.caseCh.fR - x).toFixed(1) + 'px -600px -600px)';
        if (clipped[0] !== c.frame) { clearClips(); clipped = [c.frame, c.caseCh.frame]; }
      }
    }
    if (!on && sweepOn) { sweep.style.opacity = 0; clearClips(); }
    sweepOn = on;
  }
  function clearClips() { clipped.forEach(function (f) { f.style.clipPath = ''; }); clipped = []; }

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
    curA = A; curB = B; curM = m;
    if (!ready[1]) ensure(1);

    // sounds and hits when a transition starts and lands
    var pair = A.i + '>' + B.i;
    if (pair !== lastPair) { lastPair = pair; lastM = m; }
    // (a project turning to its case study is quieter: a lighter swish, a tick instead of a hit)
    var turn = !jump && B.isCase && B.proj === A;
    if (!introOn) {
      if (lastM < 0.04 && m >= 0.04) { if (B.i === n - 1) Sound.riser(); else Sound.whoosh(1, turn ? 0.45 : 0.9); }
      if (lastM > 0.96 && m <= 0.96) Sound.whoosh(-1, turn ? 0.35 : 0.7);
      if (lastM < 0.86 && m >= 0.86) { if (turn) Sound.tick({ gain: 0.16, rate: 1.5 }); else impact(jump ? 1 : 0.8); }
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

    // engine state (the shape steps back while the spotlight is on)
    fillT(S.A, A, t); fillT(S.B, B, t);
    S.A.gain *= 1 - 0.5 * spotDim; S.B.gain *= 1 - 0.5 * spotDim;
    var arc = Math.sin(Math.PI * m), K = style === 5 ? 0.4 : 1;
    S.morph = m; S.style = REDUCE ? 4 : style;
    for (var q = 0; q < 3; q++) S.mid[q] = (S.A.pos[q] + S.B.pos[q]) / 2;

    mouseS[0] = lerp(mouseS[0], hasMouse ? mouse[0] / ASPECT : Math.sin(t * 0.21) * 0.3, 1 - Math.exp(-dt * 3));
    mouseS[1] = lerp(mouseS[1], hasMouse ? mouse[1] : Math.sin(t * 0.17) * 0.2, 1 - Math.exp(-dt * 3));
    var dist = introOn ? intro.dist : CAM_D - (REDUCE ? 0 : arc * K * (style === 2 ? 1.1 : 0.55)) - spotDim * 0.25;
    var shakeX = REDUCE ? 0 : Math.sin(t * 0.53) * 0.03 + Math.sin(t * 1.37) * 0.012, shakeY = REDUCE ? 0 : Math.sin(t * 0.41 + 2) * 0.025 + Math.sin(t * 1.13) * 0.01;
    S.cam.pos[0] = mouseS[0] * 0.28 + shakeX; S.cam.pos[1] = mouseS[1] * 0.16 + shakeY; S.cam.pos[2] = dist;
    S.cam.target[0] = shakeX * 0.4; S.cam.target[1] = shakeY * 0.4;
    S.cam.roll = REDUCE ? 0 : arc * K * 0.045 * (B.side || 1) + Math.sin(t * 0.3) * 0.006;
    S.cam.fov = FOV + (REDUCE ? 0 : arc * arc * K * (style === 2 ? 0.12 : 0.03));
    S.focus = Math.hypot(S.cam.pos[0] - lerp(S.A.pos[0], S.B.pos[0], m), S.cam.pos[1] - lerp(S.A.pos[1], S.B.pos[1], m), dist);
    S.aperture = 0.0022 + arc * K * 0.01;
    S.chaos = (REDUCE ? 0 : arc * K * 0.5) + FX.chaos;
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
    kick *= Math.exp(-dt * 7);
    P.bloom = 0.5 + arc * K * 0.25 + FX.bloom + kick * 0.25;
    P.zoom = REDUCE ? 0 : arc * arc * K * (style === 2 ? 0.14 : 0.035) + FX.zoom + kick * 0.018;
    P.aberr = REDUCE ? 0.0015 : 0.0022 + arc * K * 0.006 + FX.aberr + kick * 0.004;
    P.flash = FX.flash; mix3([1, 1, 1], col, 0.4, P.flashCol);
    S.bright = 0.55;
    // how far the pipeline on screen (if any) has lit up
    var pc = A.isCase ? A : B.isCase ? B : null;
    S.pipe = pc ? pc.pipeV || 0 : 0;

    E.render(S);

    // sound follows the film
    var onEnds = (k === 0 && m < 0.5) || k >= n - 1;
    Sound.intensity(introOn ? 0.25 : onEnds ? (k === 0 ? 0.3 : 0.45) : 0.72 + arc * K * 0.25 + spotDim * 0.08);

    // autoplay: hold, then glide to the next chapter. The glides start on the reel's own clock
    // (START), not a hold counted from the last arrival, so a late frame here and there never adds
    // up over the reel and the cuts stay on the beat to the end.
    // (with the music on, the music keeps the time: a late frame, or a slow device, would
    // otherwise leave the cuts behind the beat; a gap of more than a few seconds is the score
    // starting over, not a delay)
    if (playing && Sound.on) {
      var at = Sound.position, lag = at - SCORE_AT - playClock;
      if (at >= 0 && Math.abs(lag) < 6) playClock += lag * Math.min(1, dt * 3);
    }
    if (playing && !jump && !gliding && !introOn) {
      hold += dt;
      var hk = Math.round(Fv);
      if (playClock >= START[hk] + holdOf(hk) - 1e-3) {
        var nk = hk + 1;
        if (nk > n - 1) setPlaying(false);
        else { gliding = true; scrollToY(tops[nk], glideOf(hk), function () { gliding = false; hold = 0; }, !!CH[hk].caseCh); }
      }
    }
    if (!playing && !gliding && Math.abs(Fv - Math.round(Fv)) < 0.01) { /* resting */ }

    updateClock(dt);
    if (fresh && (playing || jump || Fv > 0.5)) { fresh = false; if (Sound.release) Sound.release(); }
    var now = performance.now() / 1000;
    spotFrame(now, dt);
    orbitFrame(t, now);
    revealFrame(now);
    caseFrame(now, dt);
    pipeFrame();
    sweepFrame();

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
    autoSound();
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
  // (the case studies' words are measured, to size the pipelines and place what goes beside them:
  // again once every font is in)
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { measure(); });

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
