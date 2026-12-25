/* reels.js: the site as a feed of Reels, one per project.

   The feed is a column of upright reels that snap into place as you swipe, scroll or press an
   arrow key. The reel in view plays; it is not a video file but drawn live: up to ~50,000
   particles (engine.js, WebGL2) and the captions over them, all worked out from the reel's
   clock, so a reel can be paused, scrubbed and looped like a video.

   A project's reel (30 to 60 seconds, on the 100 BPM score):
     hook       the particles burst into a big word or number, and the hook line comes in
     title      they fly into the project's shape; its name, where it is from and what it is
     role       what I did
     figures    one big number at a time, counting up
     built with the stack, one name per beat
     how        the shape redraws itself as the project's pipeline; its four steps light up
                one at a time, with a keyword and a short line each
     outro      the figures that came of it, and a nudge to like, comment or swipe on
   The first reel is the profile (name, title, what I build), the last one is contact.
   A project with a clip (reels-data.js) plays that video file instead: see "a clip" below.

   Tap to pause, hold to pause while holding, double-tap to like. Likes, comments and guest
   names: social.js. Music and effects: sound.js. What the reels say: reels-data.js. */
(function () {
  'use strict';
  var d = document, W = window, html = d.documentElement, gsap = W.gsap;
  var DATA = W.REELS_DATA, Social = W.Social, Sound = W.Sound, Shapes = W.Shapes;
  // (the page says where the feed starts, not the browser: some phones would put a reload back
  // where the visitor last was)
  try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) { /* kept as it is */ }
  function mq(q) { return !!(W.matchMedia && W.matchMedia(q).matches); }
  var REDUCE = mq('(prefers-reduced-motion: reduce)');
  var TOUCH = mq('(pointer: coarse)') && !mq('(pointer: fine)');
  var MOBILE = TOUCH || Math.min(W.screen.width || 1e4, W.screen.height || 1e4) < 700;
  var BEAT = 0.6, TAU = Math.PI * 2;
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function inOut(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function noop() {}
  function $(s, r) { return (r || d).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || d).querySelectorAll(s)); }
  function el(tag, cls, inner) {
    var e = d.createElement(tag);
    if (cls) e.className = cls;
    if (inner != null) e.innerHTML = inner;
    return e;
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function hexLin(h) {
    var n = parseInt(String(h).replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(function (c) { return Math.pow(c / 255, 2.2); });
  }
  function short(n) {
    n = +n || 0;
    if (n < 1000) return String(n);
    if (n < 10000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
    if (n < 1e6) return Math.round(n / 1000) + 'K';
    return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
  }
  function ago(iso) {
    var s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 60) return 'now';
    if (s < 3600) return Math.floor(s / 60) + 'm';
    if (s < 86400) return Math.floor(s / 3600) + 'h';
    if (s < 604800) return Math.floor(s / 86400) + 'd';
    return Math.floor(s / 604800) + 'w';
  }
  function initials(name) {
    var p = String(name).trim().split(/\s+/);
    return ((p[0] || '?')[0] + (p.length > 1 && isNaN(p[1]) ? p[1][0] : '')).toUpperCase();
  }
  function hue(name) { var h = 0; for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360; return h; }

  var ICON = {
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.6s-7.6-4.6-9.4-9.3C1.4 8 3.4 4.4 7 4.4c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.6 0 5.6 3.6 4.4 6.9-1.8 4.7-9.4 9.3-9.4 9.3z"/></svg>',
    comment: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 11.6a8.4 8.4 0 0 1-12.3 7.5L3.5 20.5l1.4-4.5a8.4 8.4 0 1 1 15.6-4.4z"/></svg>',
    share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.5 3 10.2 13.8M21.5 3l-6.6 18-4.7-7.2L3 9.5z"/></svg>',
    info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.1"/></svg>',
    on: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11"/></svg>',
    off: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13M16 5.5v13"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/></svg>',
    down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5.5 12.5 12 19l6.5-6.5"/></svg>',
    trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 7h15M10 7V4.5h4V7M6.5 7l1 13h9l1-13"/></svg>',
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m3.5 7 8.5 6.5L20.5 7"/></svg>',
    cv: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 3h8l4 4v14h-12z"/><path d="M14.5 3v4h4M12 10.5v6.5M9.2 14.4 12 17.2l2.8-2.8"/></svg>',
    music: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18.5V6l11-2v12.5"/><circle cx="6.5" cy="18.5" r="2.5"/><circle cx="17.5" cy="16.5" r="2.5"/></svg>',
    grid: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M9.2 3.5v17M14.8 3.5v17M3.5 9.2h17M3.5 14.8h17"/></svg>'
  };

  /* ---------- the reels ---------- */
  var P = DATA.profile;
  // the CV: one file (PROFILE.cv), saved under one name wherever it is downloaded from
  var CV_NAME = 'Berkay-Ozdemir-CV.pdf';
  function cvBtn() {
    return P.cv ? '<a class="btn" href="' + esc(P.cv) + '" download="' + CV_NAME + '" aria-label="Download my CV (PDF)">' + ICON.cv + 'CV</a>' : '';
  }
  var LIST = [{ id: 'intro', kind: 'intro', title: P.name, c1: '#4cc9ff', c2: '#a78bfa', word: ['BERKAY', 'ÖZDEMİR'] }]
    .concat(DATA.reels.map(function (r) { r.kind = 'project'; return r; }))
    .concat([{ id: 'contact', kind: 'contact', title: "Let's build the next one", c1: '#4cc9ff', c2: '#f472b6', word: ['BÖ'] }]);
  var NPROJ = DATA.reels.length;
  var byId = {};
  LIST.forEach(function (r, i) {
    r.i = i; r.film = DATA.film[r.id] || {}; r.lin1 = hexLin(r.c1); r.lin2 = hexLin(r.c2); byId[r.id] = r;
  });
  // old links (#p-fleet, #fleet-case, #top) still land on the right reel
  function fromHash(h) {
    h = String(h || '').replace(/^#/, '').replace(/^p-/, '').replace(/-case$/, '');
    if (h === 'top' || h === 'work') h = 'intro';
    return byId[h] || null;
  }

  // Each reel's timeline: segments (which two shapes the particles are between), events (a sound,
  // a kick of light, a shockwave through the particles), the pipeline's steps, and the cues for
  // the captions. Everything is on the beat (0.6 s).
  function plan(r) {
    if (r.story) return r.story.plan;
    // (a clip is as long as its video, and nothing else is planned)
    if (r.clip) return { seg: [], ev: [], steps: [], cue: {}, dur: r.clip.dur };
    var B = BEAT, p = { seg: [], ev: [], steps: [], cue: {} }, t = 0;
    function seg(t0, dur, a, b, style) { p.seg.push({ t0: t0, t1: t0 + dur, A: a, B: b, style: style }); }
    function ev(at, fx, k, shock) { p.ev.push({ t: at, fx: fx, k: k || 1, shock: !!shock }); }
    if (r.kind === 'project') {
      seg(0, 4 * B, 'scatter', 'word', 1); ev(0, 'whoosh', 0.5); ev(4 * B, 'impact', 0.55, true);
      p.cue.hook = [B, 9 * B];
      seg(9 * B, 4 * B, 'word', 'shape', r.film.style || 0); ev(9 * B, 'whoosh', 0.6); ev(13 * B, 'impact', 0.7, true);
      p.cue.title = [11 * B, 20 * B];
      p.cue.role = [20 * B, 28 * B]; ev(20 * B, 'tick', 0.35);
      t = 28 * B;
      p.cue.kpis = r.kpis.map(function () { var c = [t, t + 5 * B]; ev(t, 'impact', 0.4, true); t += 5 * B; return c; });
      var n = r.stack.length;
      p.cue.stack = [t, t + (6 + n) * B]; ev(t, 'tick', 0.4);
      p.cue.chips = r.stack.map(function (s, j) { var at = t + (3 + j) * B; ev(at, 'tick', 0.3, false); return at; });
      t += (6 + n) * B;
      seg(t, 4 * B, 'shape', 'pipe', 5); ev(t, 'whoosh', 0.45);
      p.cue.how = [t, t + 4 * B]; t += 4 * B;
      p.cue.steps = r.steps.map(function () { var c = [t, t + 6 * B]; p.steps.push(t); ev(t, 'tick', 0.45, true); t += 6 * B; return c; });
      p.cue.outro = [t, t + 8 * B];
      seg(t + 5 * B, 3 * B, 'pipe', 'scatter', 0); ev(t + 5 * B, 'whoosh', 0.35);
      t += 8 * B;
    } else if (r.kind === 'intro') {
      seg(0, 4 * B, 'scatter', 'word', 0); ev(0, 'whoosh', 0.5); ev(4 * B, 'impact', 0.6, true);
      p.cue.hi = [B, 9 * B];
      p.cue.build = []; for (var k = 0; k < 6; k++) p.cue.build.push(9 * B + k * 2 * B);
      p.cue.swipe = [21 * B, 28 * B];
      seg(25 * B, 3 * B, 'word', 'scatter', 0);
      t = 28 * B;
    } else {
      seg(0, 4 * B, 'scatter', 'word', 1); ev(0, 'whoosh', 0.5); ev(4 * B, 'impact', 0.6, true);
      p.cue.end = [B, 26 * B];
      seg(23 * B, 3 * B, 'word', 'scatter', 0);
      t = 26 * B;
    }
    p.dur = t;
    return p;
  }
  // (a project with an explainer, story.js, plays that instead of the standard reel)
  var STORIES = !!W.Story && !!W.WebGL2RenderingContext && !/[?&](lite|nostory)\b/.test(location.search);
  LIST.forEach(function (r) { r.story = STORIES && !r.clip ? W.Story.get(r) : null; r.plan = plan(r); });

  /* ---------- the page ---------- */
  var feed = $('#feed'), panel = $('#panel'), profile = $('#profile'), toastEl = $('#toast');
  var soundBtns = [], live = $('#live');

  // a caption's words (or letters), each in its own span, keeping <b>
  function splitText(node, chars) {
    var out = [];
    (function walk(n) {
      [].slice.call(n.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = d.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(function (w) {
            if (!w) return;
            if (/^\s+$/.test(w)) { frag.appendChild(d.createTextNode(w)); return; }
            var ws = el('span', 'w');
            if (chars) {
              w.split('').forEach(function (ch) { var s = el('span', 'c'); s.textContent = ch; ws.appendChild(s); out.push(s); });
            } else { ws.textContent = w; out.push(ws); }
            frag.appendChild(ws);
          });
          if (n.tagName === 'B') n.classList.add('split');
          n.replaceChild(frag, c);
        } else if (c.nodeType === 1) walk(c);
      });
    })(node);
    return out;
  }

  function railHTML(r) {
    return '<div class="rail">' +
      '<button class="act act-like" type="button" aria-pressed="false" aria-label="Like">' + ICON.heart + '<span class="n">0</span></button>' +
      '<button class="act act-comment" type="button" aria-label="Comments">' + ICON.comment + '<span class="n">0</span></button>' +
      '<button class="act act-share" type="button" aria-label="Share">' + ICON.share + '<span class="n">Share</span></button>' +
      (r.kind === 'project' ? '<button class="act act-info" type="button" aria-label="About this project">' + ICON.info + '<span class="n">About</span></button>' : '') +
      '</div>';
  }

  function capsHTML(r) {
    var h = '';
    if (r.kind === 'project') {
      h += '<div class="sc sc-hook"><p class="hook">' + r.hook + '</p></div>';
      h += '<div class="sc sc-title"><p class="kick">' + (r.tag ? '<span class="tag">' + esc(r.tag) + '</span>' : '') + esc(r.ctx) + '</p><h2 class="big">' + esc(r.title) + '</h2><p class="pitch">' + esc(r.pitch) + '</p></div>';
      h += '<div class="sc sc-role"><p class="kick">My role</p><p class="role">' + r.role + '</p></div>';
      r.kpis.forEach(function (k, j) {
        h += '<div class="sc sc-kpi" data-k="' + j + '"><p class="num' + (k[1] == null ? ' word' : '') + '">' + esc(k[0]) + '</p><p class="lbl">' + esc(k[4]) + '</p></div>';
      });
      h += '<div class="sc sc-stack"><p class="kick">Built with</p><ul class="chips">' + r.stack.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></div>';
      h += '<div class="sc sc-how"><p class="kick">How it works</p><p class="how">' + esc(r.how) + '</p></div>';
      h += '<div class="sc sc-steps"><ol class="srail">' + r.steps.map(function (s) { return '<li>' + esc(s[0]) + '</li>'; }).join('') + '</ol>' +
        r.steps.map(function (s, j) { return '<div class="step" data-k="' + j + '"><p class="kw"><span>0' + (j + 1) + '</span>' + esc(s[0]) + '</p><p class="ss">' + s[1] + '</p></div>'; }).join('') + '</div>';
      h += '<div class="sc sc-outro">' + (r.figs.length ? '<ul class="figs">' + r.figs.map(function (f) { return '<li><b>' + esc(f[0]) + '</b><span>' + esc(f[1]) + '</span></li>'; }).join('') + '</ul>' : '') +
        '<p class="cta">Double-tap to <b>like</b> · tell me what you think</p>' + (r.i < LIST.length - 2 ? '<p class="next">' + ICON.up + 'Swipe up for the next project</p>' : '') + '</div>';
    } else if (r.kind === 'intro') {
      h += '<div class="sc sc-hi"><p class="kick">Hi, I\'m Berkay</p><p class="title">' + esc(P.title) + '</p></div>';
      h += '<div class="sc sc-build"><p class="ib">I build</p><p class="phrases">' + P.build.slice(0, 6).map(function (w) { return '<span>' + esc(w) + '</span>'; }).join('') + '</p></div>';
      h += '<div class="sc sc-swipe"><p class="big2">' + NPROJ + ' projects.<br>One reel each.</p><p class="next">' + ICON.up + 'Swipe up to start</p></div>';
    } else {
      h += '<div class="sc sc-end"><p class="kick">That\'s the reel</p><h2 class="big">Let\'s build the next one.</h2>' +
        '<p class="pitch">Questions about a project, or an idea of your own? Write to me.</p>' +
        '<div class="end-cta"><a class="btn primary" href="mailto:' + esc(P.email) + '">' + ICON.mail + 'Email me</a>' +
        P.links.map(function (l) { return '<a class="btn" href="' + esc(l[1]) + '" rel="noopener" target="_blank">' + esc(l[0]) + '</a>'; }).join('') +
        cvBtn() + '</div>' +
        '<button class="again" type="button">' + ICON.down + 'Watch from the start</button></div>';
    }
    return h;
  }

  // the cover: what a reel shows before it plays (and its tile on the profile): its name
  function coverHTML(r) {
    var k, name, sub;
    if (r.kind === 'project') {
      k = '<b>' + (r.i < 10 ? '0' : '') + r.i + '</b><i></i>' + esc(r.ctx);
      name = r.cover || r.title; sub = r.hook;
    } else if (r.kind === 'intro') { k = '<b>' + NPROJ + '</b><i></i>Projects · one reel each'; name = P.name; sub = esc(P.title); }
    else { k = '<b>' + ICON.mail + '</b><i></i>Contact'; name = "Let's build the next one"; sub = 'Questions, or an idea of your own?'; }
    // (a film's cover is a still from it, behind the name)
    var still = r.clip && r.clip.thumb;
    return '<div class="poster' + (still ? ' has-still' : '') + '" aria-hidden="true">' + (still ? '<img class="still" src="' + esc(still) + '" alt="" decoding="async">' : '') + '<p class="pk">' + k + '</p><p class="pw' + (name.length > 14 ? ' long' : '') + '">' + esc(name) + '</p><p class="ps">' + sub + '</p></div>';
  }

  function metaHTML(r) {
    var desc = r.kind === 'project' ? '<b>' + esc(r.title) + '</b> ' + esc(r.pitch) :
      r.kind === 'intro' ? '<b>' + esc(P.name) + '</b> ' + esc(P.title) + '. ' + esc(P.bio) : '<b>Contact</b> ' + esc(P.email);
    var tags = r.kind === 'project' ? r.stack.slice(0, 3).map(function (s) { return '#' + s.replace(/[^A-Za-z0-9]+/g, '').toLowerCase(); }).join(' ') : '#aiengineer #portfolio';
    return '<div class="meta">' +
      '<button class="who" type="button" aria-label="Profile"><span class="av av-s">BÖ</span><b>' + esc(P.handle) + '</b>' + (r.kind === 'project' && r.tag ? '<span class="pill">' + esc(r.tag) + '</span>' : '') + '</button>' +
      '<p class="desc"><span class="txt">' + desc + ' <span class="tags">' + esc(tags) + '</span></span>' + (r.kind === 'project' ? '<button class="more" type="button">more</button>' : '') + '</p>' +
      '<p class="music">' + ICON.music + '<span>' + esc(r.clip && r.clip.sound || 'Original score · ' + P.name) + '</span></p>' +
      '</div>';
  }

  LIST.forEach(function (r) {
    var a = el('article', 'reel reel-' + r.kind);
    a.id = r.id; a.setAttribute('data-i', r.i);
    a.style.setProperty('--c1', r.c1); a.style.setProperty('--c2', r.c2);
    a.setAttribute('aria-roledescription', 'reel');
    a.setAttribute('aria-label', (r.kind === 'project' ? r.title + ', project ' + r.i + ' of ' + NPROJ : r.title));
    if (r.story) a.classList.add('has-story');
    if (r.clip) { a.classList.add('has-clip'); if (r.clip.w > r.clip.h) a.classList.add('has-wide'); }
    a.innerHTML =
      '<div class="media">' +
        coverHTML(r) +
        '<div class="labels" aria-hidden="true"></div>' +
        (r.clip ? '<canvas class="clip-glow" width="16" height="20" aria-hidden="true"></canvas>' : '') +
        '<div class="shade" aria-hidden="true"></div>' +
        (r.story ? '<div class="story" aria-hidden="true"></div>' : '') +
        (r.clip ? '<div class="clip" aria-hidden="true"></div>' : '') +
        '<div class="tap" aria-hidden="true"></div>' +
        '<div class="caps">' + (r.story || r.clip ? '' : capsHTML(r)) + '</div>' +
        '<div class="state" aria-hidden="true"></div>' +
        '<div class="hearts" aria-hidden="true"></div>' +
        metaHTML(r) +
        '<div class="scrub" role="slider" tabindex="-1" aria-label="Position in this reel" aria-valuemin="0" aria-valuemax="' + Math.round(r.plan.dur) + '" aria-valuenow="0"><i></i></div>' +
      '</div>' + railHTML(r);
    feed.appendChild(a);
    r.el = a; r.media = $('.media', a); r.caps = $('.caps', a); r.labels = $('.labels', a); r.fill = $('.scrub i', a);
  });

  /* ---------- captions: one seekable timeline per reel ---------- */
  var BLUR = !REDUCE && !MOBILE;
  function inFx(tl, e, at, o) {
    o = o || {};
    var from = { autoAlpha: 0, y: REDUCE ? 0 : (o.y == null ? 26 : o.y) }, to = { autoAlpha: 1, y: 0, duration: o.dur || 0.5, ease: o.ease || 'power3.out' };
    if (BLUR) { from.filter = 'blur(8px)'; to.filter = 'blur(0px)'; }
    tl.fromTo(e, from, to, at);
  }
  function outFx(tl, e, at) {
    var to = { autoAlpha: 0, y: REDUCE ? 0 : -20, duration: 0.32, ease: 'power2.in' };
    if (BLUR) to.filter = 'blur(6px)';
    tl.to(e, to, at);
  }
  function words(tl, e, at, stagger) {
    var w = splitText(e, false);
    if (REDUCE) { tl.fromTo(e, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, at); return; }
    tl.fromTo(w, { yPercent: 110, autoAlpha: 0, rotate: 4 }, { yPercent: 0, autoAlpha: 1, rotate: 0, duration: 0.55, stagger: stagger || 0.07, ease: 'power4.out' }, at);
  }
  function letters(tl, e, at) {
    var c = splitText(e, true);
    if (REDUCE) { tl.fromTo(e, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, at); return; }
    tl.fromTo(c, { yPercent: 115, autoAlpha: 0, rotateX: -80 }, { yPercent: 0, autoAlpha: 1, rotateX: 0, duration: 0.7, stagger: { amount: 0.3 }, ease: 'power4.out' }, at);
  }

  function timeline(r) {
    if (r.tl || !gsap) return r.tl;
    if (r.clip) { r.counts = []; return null; }
    if (r.story) {
      r.tl = r.story.mount($('.story', r.el), storyApi);
      r.el.classList.add('story-on');
      r.counts = [];
      return r.tl;
    }
    var tl = gsap.timeline({ paused: true }), c = r.plan.cue, q = function (s) { return $(s, r.caps); };
    if (r.kind === 'project') {
      var hook = q('.sc-hook'); tl.set(hook, { autoAlpha: 1 }, c.hook[0]); words(tl, q('.hook'), c.hook[0], 0.09); outFx(tl, hook, c.hook[1] - 0.4);
      var ti = q('.sc-title'); tl.set(ti, { autoAlpha: 1 }, c.title[0]);
      inFx(tl, q('.sc-title .kick'), c.title[0]); letters(tl, q('.sc-title .big'), c.title[0] + 0.1); inFx(tl, q('.sc-title .pitch'), c.title[0] + 0.7);
      outFx(tl, ti, c.title[1] - 0.4);
      var ro = q('.sc-role'); tl.set(ro, { autoAlpha: 1 }, c.role[0]);
      inFx(tl, q('.sc-role .kick'), c.role[0]); words(tl, q('.sc-role .role'), c.role[0] + 0.2, 0.045); outFx(tl, ro, c.role[1] - 0.4);
      c.kpis.forEach(function (k, j) {
        var s = q('.sc-kpi[data-k="' + j + '"]');
        tl.set(s, { autoAlpha: 1 }, k[0]);
        tl.fromTo($('.num', s), { autoAlpha: 0, scale: REDUCE ? 1 : 0.6 }, { autoAlpha: 1, scale: 1, duration: 0.6, ease: 'back.out(1.6)' }, k[0]);
        inFx(tl, $('.lbl', s), k[0] + 0.35);
        outFx(tl, s, k[1] - 0.4);
      });
      var st = q('.sc-stack'); tl.set(st, { autoAlpha: 1 }, c.stack[0]);
      inFx(tl, q('.sc-stack .kick'), c.stack[0]);
      $$('.chips li', st).forEach(function (li, j) {
        tl.fromTo(li, { autoAlpha: 0, scale: REDUCE ? 1 : 0.4, y: REDUCE ? 0 : 18 }, { autoAlpha: 1, scale: 1, y: 0, duration: 0.45, ease: 'back.out(2)' }, c.chips[j]);
      });
      outFx(tl, st, c.stack[1] - 0.4);
      var hw = q('.sc-how'); tl.set(hw, { autoAlpha: 1 }, c.how[0]);
      inFx(tl, q('.sc-how .kick'), c.how[0] + 0.2); words(tl, q('.sc-how .how'), c.how[0] + 0.4, 0.05); outFx(tl, hw, c.how[1] - 0.35);
      var sp = q('.sc-steps'), rail = $$('.srail li', sp);
      tl.set(sp, { autoAlpha: 1 }, c.steps[0][0]);
      inFx(tl, q('.srail'), c.steps[0][0], { y: 10 });
      c.steps.forEach(function (k, j) {
        var s = q('.step[data-k="' + j + '"]');
        tl.set(s, { autoAlpha: 1 }, k[0]);
        tl.fromTo(rail[j], { opacity: 0.38 }, { opacity: 1, duration: 0.3 }, k[0]);
        tl.fromTo(rail[j], { '--on': 0 }, { '--on': 1, duration: 0.3 }, k[0]);
        tl.fromTo($('.kw', s), { autoAlpha: 0, x: REDUCE ? 0 : -24 }, { autoAlpha: 1, x: 0, duration: 0.45, ease: 'power3.out' }, k[0]);
        words(tl, $('.ss', s), k[0] + 0.25, 0.04);
        if (j < c.steps.length - 1) { outFx(tl, s, k[1] - 0.35); tl.to(rail[j], { opacity: 0.7, duration: 0.3 }, k[1]); }
      });
      outFx(tl, sp, c.outro[0] - 0.05);
      var ou = q('.sc-outro'); tl.set(ou, { autoAlpha: 1 }, c.outro[0]);
      $$('.figs li', ou).forEach(function (li, j) { inFx(tl, li, c.outro[0] + 0.1 + j * 0.3); });
      inFx(tl, q('.sc-outro .cta'), c.outro[0] + 0.9);
      if (q('.sc-outro .next')) inFx(tl, q('.sc-outro .next'), c.outro[0] + 1.5);
      outFx(tl, ou, c.outro[1] - 0.45);
    } else if (r.kind === 'intro') {
      var hi = q('.sc-hi'); tl.set(hi, { autoAlpha: 1 }, c.hi[0]);
      inFx(tl, q('.sc-hi .kick'), c.hi[0]); words(tl, q('.sc-hi .title'), c.hi[0] + 0.3, 0.08); outFx(tl, hi, c.hi[1] - 0.4);
      var bu = q('.sc-build'), ph = $$('.phrases span', bu);
      tl.set(bu, { autoAlpha: 1 }, c.build[0]); inFx(tl, q('.sc-build .ib'), c.build[0]);
      ph.forEach(function (s, j) {
        var at = c.build[j];
        tl.fromTo(s, { autoAlpha: 0, yPercent: REDUCE ? 0 : 60 }, { autoAlpha: 1, yPercent: 0, duration: 0.4, ease: 'power3.out' }, at);
        if (j < ph.length - 1) tl.to(s, { autoAlpha: 0, yPercent: REDUCE ? 0 : -60, duration: 0.3, ease: 'power2.in' }, at + 2 * BEAT - 0.3);
      });
      outFx(tl, bu, c.swipe[0] - 0.35);
      var sw = q('.sc-swipe'); tl.set(sw, { autoAlpha: 1 }, c.swipe[0]);
      words(tl, q('.sc-swipe .big2'), c.swipe[0], 0.08); inFx(tl, q('.sc-swipe .next'), c.swipe[0] + 0.8);
      outFx(tl, sw, c.swipe[1] - 0.4);
    } else {
      var en = q('.sc-end'); tl.set(en, { autoAlpha: 1 }, c.end[0]);
      inFx(tl, q('.sc-end .kick'), c.end[0]); words(tl, q('.sc-end .big'), c.end[0] + 0.3, 0.08);
      inFx(tl, q('.sc-end .pitch'), c.end[0] + 1.2);
      $$('.end-cta .btn', en).forEach(function (b, j) { inFx(tl, b, c.end[0] + 1.6 + j * 0.15, { y: 14 }); });
      inFx(tl, q('.sc-end .again'), c.end[0] + 2.4);
    }
    tl.set({}, {}, r.plan.dur);
    r.tl = tl;
    // the numbers count up (worked out from the clock, see frame)
    r.counts = r.kind === 'project' ? r.kpis.map(function (k, j) { return k[1] == null ? null : { el: q('.sc-kpi[data-k="' + j + '"] .num'), k: k, at: c.kpis[j][0], last: '' }; }).filter(Boolean) : [];
    return tl;
  }
  function counts(r, t) {
    (r.counts || []).forEach(function (o) {
      var u = clamp((t - o.at - 0.05) / 1.1, 0, 1), e = 1 - Math.pow(1 - u, 3), k = o.k;
      var s = k[2] + Math.round(k[1] * e).toLocaleString('en-US') + k[3];
      if (u >= 1) s = k[0];
      if (s !== o.last) { o.el.textContent = s; o.last = s; }
    });
  }

  /* ---------- particles ---------- */
  var E = null, lite = /[?&]lite\b/.test(location.search), canvas = null;
  var REC = /[?&]debug\b/.test(location.search) && /[?&]rec\b/.test(location.search);
  var FONT = "900 {px} Archivo, 'Arial Black', 'Helvetica Neue', Arial, sans-serif";
  var PIPE_AT = 15, pipeIds = Object.keys(DATA.pipe), WORD = PIPE_AT + pipeIds.length, SY = 1.5;
  pipeIds.forEach(function (id, j) { if (DATA.film[id]) DATA.film[id].pipe = PIPE_AT + j; });
  var GEN = [
    function (N) { return Shapes.scatter(N); },
    function (N) { return Shapes.text(N, ['BERKAY', 'ÖZDEMİR'], FONT, 7, { px: 200, edge: 0.34, stretch: 'expanded' }); },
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
  pipeIds.forEach(function (id) {
    GEN.push(function (N) { var sp = DATA.pipe[id], o = {}; for (var k in sp) o[k] = sp[k]; o.sy = SY; return Shapes.pipe(N, o); });
  });
  var ready = [], boxes = [], wordFor = null, built = 0;
  // An explainer's own pictures (story.js) go in slots after WORD, filled for the reel in view.
  var STORY_AT = WORD + 1, STORY_SLOTS = 8, slotGen = [], storyFor = null;
  function ensure(i) {
    if (!E || ready[i] || i === WORD) return;
    if (i >= STORY_AT) { if (!slotGen[i]) return; var g = slotGen[i](E.N, Shapes, FONT); boxes[i] = g.box; E.setShape(i, g); ready[i] = true; return; }
    var s = GEN[i](E.N); boxes[i] = s.box; E.setShape(i, s); ready[i] = true; built++;
  }
  function setStory(r) {
    if (!E || !r.story || storyFor === r.id) return;
    storyFor = r.id; r.story.slot = {};
    var j = 0;
    Object.keys(r.story.shapes).forEach(function (kind) {
      var sh = r.story.shapes[kind];
      if (kind === 'word') return;
      if (sh.layer != null) { r.story.slot[kind] = sh.layer; return; }
      if (j >= STORY_SLOTS) return;
      var L = STORY_AT + j++;
      r.story.slot[kind] = L; slotGen[L] = sh.gen; ready[L] = false;
    });
  }
  function setWord(r) {
    if (!E || r.clip || wordFor === r.id) return;
    var lines = r.story ? r.story.word : r.word;
    var s = r.kind === 'intro' ? null : Shapes.text(E.N, lines, FONT, 11 + r.i, { px: 220, edge: 0.3, stretch: lines.join('').length > 6 ? 'normal' : 'expanded' });
    if (r.kind === 'intro') { ensure(1); s = null; }
    if (r.kind === 'contact') { ensure(11); s = null; }
    if (s) { boxes[WORD] = s.box; E.setShape(WORD, s); }
    wordFor = r.id;
  }
  function layersOf(r) {
    if (r.kind === 'intro') return [0, 1];
    if (r.kind === 'contact') return [0, 11];
    if (r.clip) return [0];
    if (r.story) return storyFor === r.id ? [0].concat(r.story.order.map(function (k) { return r.story.slot[k]; }).filter(function (L) { return L != null; })) : [0];
    return [0, r.film.shape, r.film.pipe];
  }

  var CAM_D = 6, FOV = 30 * Math.PI / 180, HH = CAM_D * Math.tan(FOV / 2), HW = HH, ASPECT = 1;
  function T() { return { layer: 0, fx: 0, pos: [0, 0, 0], rot: [0, 0, 0], scale: 1, c1: [1, 1, 1], c2: [1, 1, 1], gain: 1 }; }
  var S = {
    time: 0, A: T(), B: T(), morph: 0, style: 0, mid: [0, 0, 0],
    cam: { pos: [0, 0, CAM_D], target: [0, 0, 0], roll: 0, fov: FOV },
    focus: CAM_D, aperture: 0.0025, size: 0.0085, bright: 0.5, chaos: 0, countGain: 1, pipe: 0,
    look: [0, 0, 1], mouse: new Float32Array([9, 9, 0, 0]), trail: new Float32Array(32), shock: new Float32Array(8),
    dust: { count: MOBILE ? 600 : 900, c1: [0.1, 0.2, 0.4], c2: [0.3, 0.2, 0.5], size: 0.02, aperture: 0.055, bright: 0.4 },
    post: {
      threshold: 0.9, knee: 0.6, bloom: 0.5, streak: 0.35, exposure: 1, zoom: 0, aberr: 0.002, flash: 0, flashCol: [1, 1, 1],
      grain: 0.04, vig: 0.85, fade: 0, bg0: [0.0035, 0.0045, 0.008], bg1: [0, 0, 0], glow: [0, 0], center: [0.5, 0.5], streakCol: [0.5, 0.7, 1.0]
    }
  };
  // where each kind of picture sits in the upright frame: [x, y, half width, half height] in
  // screen units (-1 to 1, y up), above the captions
  var REG = { scatter: [0, 0.12, 1.3, 0.95], word: [0, 0.3, 0.86, 0.17], shape: [0, 0.27, 0.9, 0.31], pipe: [0, 0.32, 0.95, 0.41], intro: [0, 0.3, 0.88, 0.2], mark: [0, 0.32, 0.62, 0.22] };
  // the story's frame (360 x 640, fitted inside the reel) in world units, at the shapes' depth
  var VB = { s: 1, ox: 0, oy: 0, cw: 1, ch: 1 };
  function frameVB(cw, ch) { VB.cw = cw; VB.ch = ch; VB.s = Math.min(cw / 360, ch / 640); VB.ox = (cw - 360 * VB.s) / 2; VB.oy = (ch - 640 * VB.s) / 2; }
  function vbWorld(v, out) {
    out[0] = ((VB.ox + v[0] * VB.s) / VB.cw * 2 - 1) * HW; out[1] = (1 - (VB.oy + v[1] * VB.s) / VB.ch * 2) * HH;
    out[2] = v[2] * VB.s / VB.cw * 2 * HW; out[3] = v[3] * VB.s / VB.ch * 2 * HH;
    return out;
  }
  var vbTmp = [0, 0, 0, 0], prj = [0, 0], prj2 = [0, 0], ptA = [0, 0, 0], CLEAR = new Float32Array(4);
  // what story.js may ask of the particles: where a point of one of its pictures is on screen
  // (in the story's frame), with the camera, and how many frame units one unit of the picture is.
  // With z, the point is one of a picture the story tilts, and the tilt is applied.
  var storyApi = {
    get gl() { return !!E; },
    project: function (kind, x, y, out, z) {
      var r = cur;
      out = out || [0, 0, 1];
      if (!r || !r.story) return out;
      var sh = r.story.shapes[kind], L = kind === 'word' ? WORD : r.story.slot && r.story.slot[kind];
      var o = !E || L == null ? null : S.B.layer === L ? S.B : S.A.layer === L ? S.A : null;
      if (!o) {
        var box = sh.box || [1, 1], sc = Math.min(sh.reg[2] / box[0], sh.reg[3] / box[1]);
        out[0] = sh.reg[0] + x * sc; out[1] = sh.reg[1] - y * sc; out[2] = sc;
        return out;
      }
      if (z == null) { ptA[0] = o.pos[0] + o.scale * x; ptA[1] = o.pos[1] + o.scale * y; ptA[2] = 0; }
      else {
        // (a point of a picture the story tilts: its rotation as engine.js applies it, yaw, then roll, then pitch)
        var R = o.rot, cy = Math.cos(R[0]), sy = Math.sin(R[0]), cx = Math.cos(R[1]), sx = Math.sin(R[1]), cz = Math.cos(R[2]), sz = Math.sin(R[2]);
        var x1 = cy * x + sy * z, z1 = -sy * x + cy * z, x2 = cz * x1 - sz * y, y2 = sz * x1 + cz * y;
        ptA[0] = o.pos[0] + o.scale * x2; ptA[1] = o.pos[1] + o.scale * (cx * y2 - sx * z1); ptA[2] = o.pos[2] + o.scale * (sx * y2 + cx * z1);
      }
      E.project(ptA, prj);
      ptA[0] += o.scale * 0.1;
      E.project(ptA, prj2);
      var k = VB.cw * 0.5 / ASPECT;
      out[0] = ((prj[0] * k + VB.cw * 0.5) - VB.ox) / VB.s;
      out[1] = ((VB.ch * 0.5 - prj[1] * VB.ch * 0.5) - VB.oy) / VB.s;
      out[2] = Math.abs(prj2[0] - prj[0]) * k / VB.s / 0.1;
      return out;
    }
  };
  function placeStory(o, sh, L, r, t) {
    var w = vbWorld(sh.reg, vbTmp), box = boxes[L] || [1, 1], rot = o.rot;
    o.layer = L; o.fx = sh.fx;
    o.pos[0] = w[0]; o.pos[1] = w[1]; o.pos[2] = 0;
    o.scale = Math.min(w[2] / box[0], w[3] / box[1]);
    if (sh.sway) { rot[0] = Math.sin(t * 0.35) * sh.sway; rot[1] = Math.sin(t * 0.27 + 1) * sh.sway * 0.4; }
    if (sh.tilt) { rot[0] += sh.tilt[0]; rot[1] += sh.tilt[1]; }
    o.c1 = r.lin1; o.c2 = r.lin2;
    o.gain = sh.gain || 1;
  }
  function place(o, kind, r, t) {
    var f = r.film, L, fx, reg, rot = o.rot, fit = [1, 1];
    rot[0] = rot[1] = rot[2] = 0;
    if (r.story) {
      var sh = r.story.shapes[kind];
      if (kind === 'word') sh = r.story.shapes.word;
      if (sh && kind === 'word') { placeStory(o, sh, WORD, r, t); o.fx = 1; rot[0] = Math.sin(t * 0.4) * 0.12; rot[1] = Math.sin(t * 0.3) * 0.05; return; }
      if (sh && r.story.slot && r.story.slot[kind] != null) { placeStory(o, sh, r.story.slot[kind], r, t); return; }
      if (sh) kind = 'scatter';
    }
    if (kind === 'scatter') { L = 0; fx = 0; reg = REG.scatter; rot[0] = t * 0.05; rot[1] = 0.95; }
    else if (kind === 'word') {
      if (r.kind === 'intro') { L = 1; fx = 1; reg = REG.intro; }
      else if (r.kind === 'contact') { L = 11; fx = 11; reg = REG.mark; }
      else { L = WORD; fx = 1; reg = REG.word; }
      rot[0] = Math.sin(t * 0.4) * 0.14; rot[1] = Math.sin(t * 0.3) * 0.05;
    } else if (kind === 'shape') {
      L = f.shape; fx = L; reg = REG.shape; fit = f.fit || fit;
      rot[0] = (f.yaw || 0) + (f.spin || 0) * t + (f.sway ? Math.sin(t * 0.35) * f.sway : 0);
      rot[1] = f.pitch || 0; rot[2] = f.roll || 0;
    } else { L = f.pipe; fx = L; reg = REG.pipe; rot[0] = Math.sin(t * 0.3) * 0.025; rot[1] = 0.03; }
    var box = boxes[L] || [1, 1];
    o.layer = L; o.fx = fx;
    o.pos[0] = reg[0] * HW; o.pos[1] = reg[1] * HH; o.pos[2] = 0;
    o.scale = Math.min(reg[2] * HW / (box[0] * fit[0]), reg[3] * HH / (box[1] * fit[1]));
    o.c1 = r.lin1; o.c2 = r.lin2;
    o.gain = kind === 'scatter' ? 0.75 : (f.gain || 1);
  }
  function segAt(p, t) {
    var s = p.seg[0];
    for (var i = 0; i < p.seg.length; i++) if (p.seg[i].t0 <= t) s = p.seg[i];
    return s;
  }
  function pipeV(p, t) {
    var v = 0;
    for (var i = 0; i < p.steps.length; i++) if (t >= p.steps[i]) v = i + inOut(clamp((t - p.steps[i]) / 0.55, 0, 1));
    return v;
  }
  var shownAt = 0, tmp = [0, 0], mouse = [9, 9], mouseV = [0, 0], hasMouse = false, likeShock = null, blink = { t: 0, next: 3 };

  function stage(r, t, dt) {
    var p = r.plan, s = segAt(p, t), m = s.t1 > s.t0 ? clamp((t - s.t0) / (s.t1 - s.t0), 0, 1) : 1;
    m = inOut(m);
    var cw = canvas.clientWidth || 1, ch = canvas.clientHeight || 1;
    ASPECT = cw / ch; HW = HH * ASPECT; frameVB(cw, ch);
    place(S.A, s.A, r, t); place(S.B, m > 0 ? s.B : s.A, r, t);
    ensure(S.A.layer); ensure(S.B.layer);
    // (an explainer's particles run on its own clock, so it plays the same every time)
    var SF = r.story ? r.story.fx(t) : null;
    if (SF) S.time = t + 40; else S.time += dt;
    S.morph = m; S.style = REDUCE ? 4 : s.style;
    for (var q = 0; q < 3; q++) S.mid[q] = (S.A.pos[q] + S.B.pos[q]) / 2;
    var arc = Math.sin(Math.PI * m), K = s.style === 5 ? 0.4 : 1, tt = S.time;
    // a kick of light on the beat of each event (worked out from the clock, so it scrubs too)
    var kick = 0, flash = 0, shocks = [];
    for (var i = 0; i < p.ev.length; i++) {
      var e = p.ev[i], age = t - e.t;
      if (age < 0 || age > 1.6) continue;
      if (e.fx === 'impact' || e.fx === 'tick') kick = Math.max(kick, Math.exp(-age * 7) * e.k);
      if (e.fx === 'impact') flash = Math.max(flash, Math.exp(-age * 9) * 0.12 * e.k);
      if (e.shock) shocks.push(age);
    }
    var dist = CAM_D - (REDUCE ? 0 : arc * K * (s.style === 2 ? 1.0 : 0.5));
    var shakeX = REDUCE ? 0 : Math.sin(tt * 0.53) * 0.025 + Math.sin(tt * 1.37) * 0.01, shakeY = REDUCE ? 0 : Math.sin(tt * 0.41 + 2) * 0.02 + Math.sin(tt * 1.13) * 0.008;
    var mx = hasMouse ? mouse[0] / ASPECT : Math.sin(tt * 0.21) * 0.3, my = hasMouse ? mouse[1] : Math.sin(tt * 0.17) * 0.2;
    S.cam.pos[0] = lerp(S.cam.pos[0], mx * 0.2 + shakeX, 1 - Math.exp(-dt * 3)); S.cam.pos[1] = lerp(S.cam.pos[1], my * 0.12 + shakeY, 1 - Math.exp(-dt * 3)); S.cam.pos[2] = dist;
    S.cam.target[0] = shakeX * 0.4; S.cam.target[1] = shakeY * 0.4;
    S.cam.roll = REDUCE ? 0 : arc * K * 0.04 + Math.sin(tt * 0.3) * 0.005;
    S.cam.fov = FOV + (REDUCE ? 0 : arc * arc * K * (s.style === 2 ? 0.1 : 0.03));
    S.focus = Math.hypot(S.cam.pos[0] - lerp(S.A.pos[0], S.B.pos[0], m), S.cam.pos[1] - lerp(S.A.pos[1], S.B.pos[1], m), dist);
    S.aperture = 0.0022 + arc * K * 0.01;
    S.chaos = REDUCE ? 0 : arc * K * 0.5 + (SF && SF.chaos || 0);
    S.countGain = Math.pow(COUNT_BASE / E.count, 0.6);
    S.pipe = SF ? SF.pipe || 0 : r.kind === 'project' ? pipeV(p, t) : 0;
    S.story = SF ? SF.u : null;
    if (SF && SF.c1) { S.A.c1 = S.B.c1 = SF.c1; S.A.c2 = S.B.c2 = SF.c2; }
    // the explainer's camera: it frames a point of its picture (in the story's frame) and moves in
    if (SF && SF.cam && !REDUCE) {
      var cv = vbWorld([SF.cam[0], SF.cam[1], 0, 0], vbTmp), cd = dist * SF.cam[2];
      S.cam.target[0] = cv[0] + shakeX * 0.4; S.cam.target[1] = cv[1] + shakeY * 0.4;
      S.cam.pos[0] = cv[0] + mx * 0.08 + shakeX + (SF.cam[3] || 0); S.cam.pos[1] = cv[1] + my * 0.05 + shakeY; S.cam.pos[2] = cd;
      S.focus = cd; S.aperture = 0.0022 + arc * K * 0.01 + (SF.blur || 0);
    }
    // the eye (Icontact) looks around and blinks
    blink.next -= dt;
    if (blink.next <= 0 && !blink.t) { blink.t = 0.001; blink.next = 2.5 + Math.random() * 3.5; }
    if (blink.t) { blink.t += dt; if (blink.t > 0.22) blink.t = 0; }
    S.look[0] = hasMouse ? clamp(mouse[0] * 0.9, -1, 1) : Math.sin(tt * 0.7) * 0.6; S.look[1] = hasMouse ? clamp(mouse[1] * 1.1, -1, 1) : Math.sin(tt * 0.5) * 0.4;
    S.look[2] = blink.t ? Math.max(0.06, Math.abs(1 - blink.t / 0.11)) : 1;
    // cursor and shockwaves
    if (hasMouse && !REDUCE) { S.mouse[0] = mouse[0]; S.mouse[1] = mouse[1]; S.mouse[2] = mouseV[0]; S.mouse[3] = mouseV[1]; mouseV[0] *= 0.9; mouseV[1] *= 0.9; }
    else { S.mouse[0] = S.mouse[1] = 9; }
    E.project(S.B.pos, tmp);
    S.shock.fill(0);
    var slot = 0;
    if (!REDUCE) {
      if (likeShock) {
        var la = (performance.now() - likeShock.at) / 1000;
        if (la < 1.6) { S.shock[0] = likeShock.x; S.shock[1] = likeShock.y; S.shock[2] = la * 1.15; S.shock[3] = Math.max(0, 0.9 - la * 0.6); slot = 1; } else likeShock = null;
      }
      for (var j = shocks.length - 1; j >= 0 && slot < 2; j--, slot++) {
        S.shock[slot * 4] = tmp[0]; S.shock[slot * 4 + 1] = tmp[1]; S.shock[slot * 4 + 2] = shocks[j] * 1.15; S.shock[slot * 4 + 3] = Math.max(0, 0.55 - shocks[j] * 0.4);
      }
    }
    // light and colour
    var Q = S.post;
    var L1 = SF && SF.c1 || r.lin1, L2 = SF && SF.c2 || r.lin2;
    for (var c = 0; c < 3; c++) { Q.bg1[c] = (L1[c] * 0.6 + 0.02) * 0.05; S.dust.c1[c] = L1[c] * 0.55; S.dust.c2[c] = L2[c] * 0.55; Q.flashCol[c] = lerp(1, L1[c], 0.4); }
    Q.glow[0] = tmp[0]; Q.glow[1] = tmp[1];
    Q.center[0] = 0.5 + tmp[0] / ASPECT * 0.25; Q.center[1] = 0.5 + tmp[1] * 0.25;
    Q.bloom = 0.5 + arc * K * 0.25 + kick * 0.25;
    Q.zoom = REDUCE ? 0 : arc * arc * K * (s.style === 2 ? 0.12 : 0.03) + kick * 0.016;
    Q.aberr = REDUCE ? 0.0015 : 0.002 + arc * K * 0.005 + kick * 0.003;
    Q.flash = REDUCE ? 0 : flash;
    S.bright = 0.5;
    if (SF) {
      S.bright *= SF.bright == null ? 1 : SF.bright;
      Q.aberr += REDUCE ? 0 : SF.aberr || 0;
      Q.streak = 0.35 + (SF.streak || 0);
      // (a clearing is [x, y, half width, half height, how far in], in the story's frame, so that it
      // stays on the words it is for on any screen; the shader takes it in its own units, halves of
      // the screen's height from its middle)
      if (SF.clear) {
        var C = SF.clear;
        CLEAR[0] = ((VB.ox + C[0] * VB.s) / VB.cw * 2 - 1) * ASPECT; CLEAR[1] = 1 - (VB.oy + C[1] * VB.s) / VB.ch * 2;
        CLEAR[2] = C[2] * VB.s / VB.ch * 2; CLEAR[3] = C[3] * VB.s / VB.ch * 2;
        S.clear = CLEAR; S.clearK = C[4];
      } else S.clearK = 0;
    } else { Q.streak = 0.35; S.clearK = 0; }
    // (a new reel fades up from black, as the canvas moves to it)
    Q.fade = clamp((performance.now() - shownAt) / 350, 0, 1);
    E.render(S);
    labels(r, t, s, m);
  }

  // the pipeline's names, under its nodes, as their steps light up
  function labels(r, t, s, m) {
    if (r.kind !== 'project') return;
    var spec = DATA.pipe[r.id];
    if (!r.lab) {
      r.lab = spec.nodes.map(function (n) { var e = el('span', 'lab'); e.textContent = n[4]; r.labels.appendChild(e); return e; });
    }
    var vis = s.B === 'pipe' ? m : s.A === 'pipe' ? 1 - m : 0;
    if (vis <= 0.01) { if (r.labOn) { r.lab.forEach(function (e) { e.style.opacity = 0; }); r.labOn = false; } return; }
    r.labOn = true;
    var o = s.B === 'pipe' ? S.B : S.A, cw = canvas.clientWidth, ch = canvas.clientHeight, v = S.pipe, pt = [0, 0, 0];
    if (!r.labW || r.labCw !== cw) { r.labW = r.lab.map(function (e) { return e.offsetWidth; }); r.labH = r.lab[0] ? r.lab[0].offsetHeight : 12; r.labCw = cw; }
    // each name goes under its node, or over it where it would run into a name already placed
    var placed = [];
    spec.nodes.forEach(function (n, i) {
      var rad = (n[2] === 1 ? 0.105 : 0.082) * 1.25;
      pt[0] = o.pos[0] + o.scale * n[0]; pt[1] = o.pos[1] + o.scale * n[1] * SY; pt[2] = 0;
      E.project(pt, tmp);
      var x = (tmp[0] / ASPECT * 0.5 + 0.5) * cw, yc = (0.5 - tmp[1] * 0.5) * ch, dr = o.scale * rad / (HH * 2) * ch / Math.max(0.5, S.cam.pos[2] / CAM_D);
      var w = r.labW[i], h = r.labH, y = yc + dr + 2;
      x = clamp(x, w / 2 + 4, cw - w / 2 - 4);
      var hit = function (yy) { return placed.some(function (q) { return Math.abs(q[0] - x) < (q[2] + w) / 2 + 4 && Math.abs(q[1] - yy) < h; }); };
      if (hit(y)) { var up = yc - dr - 2 - h; if (!hit(up)) y = up; }
      placed.push([x, y, w]);
      var on = clamp(v - n[3] + 1, 0, 1), cur = on * (1 - clamp(v - n[3], 0, 1));
      var e = r.lab[i];
      e.style.transform = 'translate(' + (x - w / 2).toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
      e.style.opacity = (vis * (0.25 + 0.75 * on)).toFixed(3);
      e.classList.toggle('cur', cur > 0.5);
    });
  }

  /* ---------- playing ---------- */
  var cur = null, t = 0, lastT = 0, userPaused = false, holding = false, started = false, musicAt = 0, musicOn = false;
  var COUNT_BASE = 1;
  function playingNow() { return !!cur && !userPaused && !holding && !d.hidden; }

  function startMusic() {
    if (!cur || !started || Sound.muted || !playingNow()) { stopMusic(); return; }
    // (a clip's sound starts where its video is, once that is rolling: see clipFrame)
    if (cur.clip) {
      // (a clip without a sound of its own plays the reel's part of the score)
      if (!clipRolling(cur)) { stopMusic(); return; }
      musicAt = cur.track ? 0 : Sound.offset(cur.i); Sound.play(musicAt + cur.vid.currentTime, cur.track); musicOn = true;
      return;
    }
    // (the music under the reel: an explainer's own track, or the reel's part of the score;
    // musicAt is where the reel's t = 0 falls in it)
    musicAt = cur.story ? cur.story.music : Sound.offset(cur.i);
    Sound.play(musicAt + t, cur.story ? cur.story.track : null);
    musicOn = true;
  }
  function stopMusic() { if (musicOn || Sound.playing()) Sound.stop(); musicOn = false; }

  /* ---------- a clip: a reel that is a video file ---------- */
  // The video sits in the middle of the reel, with its own colours as a glow behind it. While it
  // plays it is the reel's clock. It is always muted, so that every browser lets it start by
  // itself; its sound is a file of its own that goes through sound.js like the other reels'
  // music, and follows the video: it starts when the video rolls, where the video is.
  function clipMount(r) {
    if (r.vid) return;
    var c = r.clip, v = d.createElement('video');
    v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
    ['muted', 'playsinline', 'webkit-playsinline', 'disablepictureinpicture', 'disableremoteplayback'].forEach(function (k) { v.setAttribute(k, ''); });
    v.width = c.w; v.height = c.h; v.tabIndex = -1;
    v.addEventListener('loadedmetadata', function () {
      if (!(v.duration > 0) || !isFinite(v.duration)) return;
      r.plan.dur = v.duration;
      if (r.track) r.track.loop[1] = v.duration;
    });
    v.addEventListener('seeked', function () { r.glowN = 0; });
    v.src = c.src;
    $('.clip', r.el).appendChild(v);
    r.vid = v;
    r.track = c.audio ? { src: c.audio, loop: [0, c.dur] } : null;
    r.glow = REDUCE ? null : $('.clip-glow', r.el).getContext('2d');
    r.glowN = 0; r.syncAt = 0;
  }
  function clipRolling(r) { var v = r.vid; return !!v && !v.paused && !v.seeking && v.readyState > 2; }
  // play() is asked for once at a time. A browser can refuse it (a phone in low power mode
  // does): the reel then shows the play button, and the next tap or key press starts it.
  function clipPlay(r) {
    var v = r.vid;
    if (!v || r.asked || v.error) return;
    r.asked = true;
    var p = v.play();
    if (!p || !p.then) { r.asked = false; return; }
    p.then(function () { r.asked = false; }, function (e) {
      r.asked = false;
      if (e && e.name === 'NotAllowedError' && cur === r) { r.blocked = true; r.el.classList.add('blocked'); }
    });
  }
  function clipSeek(r, x) {
    if (!r.vid) return;
    try { r.vid.currentTime = x; } catch (e) { /* not loaded yet: it starts at 0 */ }
    r.glowN = 0;
  }
  function clipStop(r) {
    if (r.vid) r.vid.pause();
    r.blocked = false;
    r.el.classList.remove('clip-on'); r.el.classList.remove('blocked');
  }
  // each frame of the clip in view: play or pause it, read the reel's clock from it, and keep
  // its sound with it (a jump, a loop or a wait for more of the file stops the sound, and it
  // starts again from where the video is then)
  function clipFrame(r, now) {
    var v = r.vid, play = playingNow();
    if (play && v.paused) { if (!r.blocked) clipPlay(r); } else if (!play && !v.paused) v.pause();
    if (play && clipRolling(r)) {
      t = clamp(v.currentTime, 0, r.plan.dur);
      if (started && !Sound.muted) {
        var mp = musicOn ? Sound.position() : null;
        if (!musicOn || (mp != null && Math.abs(mp - musicAt - t) > 0.3 && now - r.syncAt > 1500)) { r.syncAt = now; startMusic(); }
      }
    } else if (musicOn) stopMusic();
  }
  // the picture: shown once the video has a frame, and its colours behind it
  function clipDraw(r) {
    var v = r.vid, has = !!v && v.readyState > 1;
    if (has !== r.clipOn) { r.clipOn = has; r.el.classList.toggle('clip-on', has); }
    // (the glow follows the picture, a third of the frames at half strength, so it changes
    // softly; a paused video is drawn a few times after a jump, and then left alone)
    if (!has || !r.glow || (v.paused && r.glowN > 12) || r.glowN++ % 3) return;
    try { r.glow.globalAlpha = r.glowN > 1 ? 0.5 : 1; r.glow.drawImage(v, 0, 0, 16, 20); } catch (e) { r.glow = null; }
  }
  // (a tap or a key press, for a clip the browser didn't let start by itself; it is heard before
  // anything else, also while the guide holds every input, and that tap only starts the clip)
  var unblockAt = -1e9;
  function clipUnblock() {
    if (!cur || !cur.blocked) return;
    cur.blocked = false; cur.el.classList.remove('blocked'); unblockAt = performance.now();
    if (!userPaused) clipPlay(cur);
  }
  ['pointerup', 'touchend', 'keydown'].forEach(function (k) { W.addEventListener(k, clipUnblock, true); });

  function activate(r) {
    if (cur === r) return;
    var prev = cur;
    if (prev) { prev.el.classList.remove('on'); prev.el.classList.remove('lit'); if (prev.clip) clipStop(prev); }
    cur = r; t = 0; lastT = 0; userPaused = false;
    r.el.classList.add('on');
    timeline(r);
    if (r.tl) r.tl.time(0, true);
    counts(r, 0);
    if (r.clip) {
      // (a clip needs no particles: the canvas waits outside the page for the next reel)
      clipMount(r); r.clipOn = null; clipSeek(r, 0);
      if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
    } else if (E) {
      r.media.insertBefore(canvas, r.media.firstChild); shownAt = performance.now();
      setStory(r); setWord(r); (r.story ? layersOf(r).slice(0, 2) : layersOf(r)).forEach(ensure);
    }
    stateIcon(null);
    if (started) startMusic();
    // (the next explainer's track loads while this reel plays, and so does a clip next to it)
    var nx = LIST[r.i + 1];
    if (nx && nx.story && nx.story.track) Sound.prefetch(nx.story.track);
    [LIST[r.i - 1], nx].forEach(function (n) { if (n && n.clip) { clipMount(n); Sound.prefetch(n.track); } });
    syncPanel();
    profileActive();
    live.textContent = r.kind === 'project' ? r.title + '. ' + r.pitch : r.title;
  }

  function seek(x) {
    if (!cur) return;
    t = clamp(x, 0, cur.plan.dur - 0.01); lastT = t;
    if (cur.clip) { clipSeek(cur, t); return; }
    if (started) startMusic();
  }

  function stateIcon(kind) {
    if (!cur) return;
    var s = $('.state', cur.el);
    s.innerHTML = kind ? ICON[kind] : '';
    s.classList.remove('show'); void s.offsetWidth;
    if (kind) s.classList.add('show');
    cur.el.classList.toggle('paused', !!userPaused);
  }
  function setPaused(p) {
    userPaused = p;
    // (a clip is started here, in the tap itself, where a browser that held it back allows it)
    if (cur && cur.clip && !p && !holding) clipPlay(cur);
    if (p) stopMusic(); else startMusic();
    stateIcon(p ? 'pause' : 'play');
  }

  var last = 0, gov = { t: 0, n: 0, slow: 0, fast: 0 };
  var recording = false;
  function frame(now) {
    requestAnimationFrame(frame);
    var dt = last ? Math.min(0.1, (now - last) / 1000) : 0.016; last = now;
    if (!cur || d.hidden || recording) return;
    var r = cur, dur = r.plan.dur;
    if (r.clip) {
      // (a clip is its own clock, and a view of it is two seconds of its video rolling)
      clipFrame(r, now);
      if (!r.viewed && playingNow() && clipRolling(r) && (r.watched = (r.watched || 0) + dt) >= 2) { r.viewed = true; Social.view(r.id); }
      draw(r, t, dt);
      if (E) idleBuild();
      return;
    }
    if (playingNow()) {
      // a view: two seconds of the reel playing (once per reel and visit)
      if (!r.viewed && (r.watched = (r.watched || 0) + dt) >= 2) { r.viewed = true; Social.view(r.id); }
      // (the clock follows the music while it plays, so the cuts stay on the beat)
      var mp = musicOn ? Sound.position() : null;
      if (mp != null) t = mp - musicAt; else t += dt;
      if (t >= dur) {
        // loop: the music plays on (it is still on the beat), the reel starts over; an explainer
        // starts its own music again, so its cuts stay on its beats
        t -= dur; lastT = 0; musicAt += dur;
        if (r.tl) r.tl.time(0, true);
        if (r.story && started) startMusic();
      }
      // sounds on the beat (only when playing through, not when scrubbing)
      if (started) {
        r.plan.ev.forEach(function (ev) {
          if (ev.t > lastT && ev.t <= t && ev.t > 0) {
            if (ev.fx === 'whoosh') Sound.fx('whoosh', 0.35 * ev.k);
            else if (ev.fx === 'impact') Sound.fx('impact', 0.4 * ev.k);
            else if (ev.fx === 'riser') Sound.fx('riser', 0.4 * ev.k);
            else Sound.fx('tick', 0.5 * ev.k, ev.rate || 1.25);
          }
        });
      }
      lastT = t;
    }
    draw(r, t, playingNow() ? dt : dt * 0.25);
    if (E) { governor(dt); idleBuild(); }
  }
  // one frame of reel r at time t (also used to record the preview, frame by frame)
  function draw(r, t, dt) {
    if (r.tl) r.tl.time(t, true);
    counts(r, t);
    r.fill.style.transform = 'scaleX(' + (t / r.plan.dur).toFixed(4) + ')';
    if (r.clip) { clipDraw(r); return; }
    if (E) {
      stage(r, t, dt);
      if (!r.el.classList.contains('lit')) r.el.classList.add('lit');
    }
    if (r.story) r.story.update(t, dt);
  }

  // Keep the frame rate: fewer pixels first, then fewer particles; back up when there is room.
  function governor(dt) {
    gov.t += dt; gov.n++;
    if (gov.t < 1.5) return;
    var avg = gov.t / gov.n * 1000;
    gov.t = 0; gov.n = 0;
    if (avg > 24) { gov.slow++; gov.fast = 0; } else if (avg < 14) { gov.fast++; gov.slow = 0; } else { gov.slow = gov.fast = 0; }
    if (gov.slow >= 2) {
      gov.slow = 0;
      if (E.quality > 0.6) E.quality = Math.max(0.6, E.quality - 0.15);
      else if (E.count > 12288) E.count = Math.max(12288, Math.round(E.count * 0.75 / 512) * 512);
    } else if (gov.fast >= 3) {
      gov.fast = 0;
      if (E.count < COUNT_BASE) E.count = Math.min(COUNT_BASE, Math.round(E.count * 1.25 / 512) * 512);
      else if (E.quality < 1) E.quality = Math.min(1, E.quality + 0.1);
    }
  }
  // build the shapes of the reels round the one in view, one per frame
  var idleGap = 0;
  function idleBuild() {
    if (!cur) return;
    if (cur.story && storyFor === cur.id) {
      if (idleGap-- > 0) return;
      var ls0 = layersOf(cur);
      for (var q = 0; q < ls0.length; q++) if (!ready[ls0[q]]) { ensure(ls0[q]); idleGap = 3; return; }
    }
    if (built >= GEN.length) return;
    for (var k = 0; k < 4; k++) {
      var r = LIST[cur.i + (k % 2 ? -1 : 1) * Math.ceil((k + 1) / 2)];
      if (!r) continue;
      var ls = layersOf(r);
      for (var j = 0; j < ls.length; j++) if (!ready[ls[j]]) { ensure(ls[j]); return; }
    }
    for (var i = 0; i < GEN.length; i++) if (!ready[i]) { ensure(i); return; }
  }

  /* ---------- the feed: which reel is in view ---------- */
  var booted = false;
  var io = new IntersectionObserver(function (entries) {
    if (!booted) return;
    var best = null;
    entries.forEach(function (en) { if (en.isIntersecting && en.intersectionRatio > 0.6) best = en.target; });
    if (best) activate(LIST[+best.getAttribute('data-i')]);
  }, { root: feed, threshold: [0.6, 0.9] });
  LIST.forEach(function (r) { io.observe(r.el); });

  // (where the feed is headed: a move made while it is still on its way goes on from there, so two
  // quick presses of a key move two reels)
  var aim = 0, aimAt = -1e9;
  function goTo(i, instant) {
    i = clamp(i, 0, LIST.length - 1);
    aim = i; aimAt = performance.now();
    var r = LIST[i];
    feed.scrollTo({ top: r.el.offsetTop, behavior: instant || REDUCE ? 'auto' : 'smooth' });
    if (instant) activate(r);
  }
  function step(k) { if (cur) goTo((performance.now() - aimAt < 800 ? aim : cur.i) + k); }

  // One wheel or trackpad gesture moves one reel. A gesture is a burst of wheel events with no
  // pause in it: the notches of one turn of a mouse wheel, or a trackpad's swipe and the second or
  // more it coasts afterwards. So after a move the wheel is held until it has been still for a
  // moment (timed by the events' own clock, which a busy page doesn't stretch).
  var WHEEL_REST = 200, wheelAcc = 0, wheelLast = -1e9, wheelHeld = false;
  function wheelGesture(t, dy, mode) {
    var gap = t - wheelLast;
    wheelLast = t;
    if (gap > WHEEL_REST) { wheelHeld = false; wheelAcc = 0; }
    if (wheelHeld) return 0;
    wheelAcc += dy * (mode === 1 ? 30 : mode === 2 ? 600 : 1);
    if (Math.abs(wheelAcc) <= 40) return 0;
    var k = wheelAcc > 0 ? 1 : -1;
    wheelAcc = 0; wheelHeld = true;
    return k;
  }
  feed.addEventListener('wheel', function (e) {
    if (TOUCH) return;
    e.preventDefault();
    var k = wheelGesture(e.timeStamp || performance.now(), e.deltaY, e.deltaMode);
    if (k) step(k);
  }, { passive: false });

  /* ---------- tap, double-tap, hold, scrub ---------- */
  var tapTimer = 0, lastTap = 0, quietTap = false, holdTimer = 0, downAt = null;
  function onTap(r, e, quiet) {
    var now = performance.now(), rect = r.media.getBoundingClientRect();
    var x = e.clientX - rect.left, y = e.clientY - rect.top;
    if (now - lastTap < 300) {
      clearTimeout(tapTimer); lastTap = 0;
      heartBurst(r, x, y);
      if (E) likeShock = { x: (x / rect.width * 2 - 1) * ASPECT, y: 1 - y / rect.height * 2, at: now };
      like(r, true);
      return;
    }
    lastTap = now;
    // (a tap that only turned the sound on, started a clip the browser had held back, or closed
    // the name box, doesn't pause; a second tap right after it still makes a double-tap like)
    if (quiet || now - unblockAt < 500) return;
    tapTimer = setTimeout(function () { setPaused(!userPaused); }, 260);
  }
  feed.addEventListener('pointerdown', function (e) {
    var tap = e.target.closest('.tap');
    if (!tap || e.button > 0) return;
    downAt = { x: e.clientX, y: e.clientY, t: performance.now(), held: false };
    clearTimeout(holdTimer);
    holdTimer = setTimeout(function () {
      if (!downAt) return;
      downAt.held = true; holding = true; stopMusic(); if (cur) cur.el.classList.add('holding');
    }, 380);
  });
  function endHold() {
    clearTimeout(holdTimer);
    if (holding) { holding = false; if (cur) cur.el.classList.remove('holding'); startMusic(); }
  }
  feed.addEventListener('pointerup', function (e) {
    var tap = e.target.closest('.tap'), was = downAt, quiet = quietTap; downAt = null; quietTap = false;
    var held = was && was.held;
    endHold();
    if (!tap || !was || held) return;
    if (Math.hypot(e.clientX - was.x, e.clientY - was.y) > 12) return;
    onTap(LIST[+tap.closest('.reel').getAttribute('data-i')], e, quiet);
  });
  feed.addEventListener('pointercancel', function () { downAt = null; quietTap = false; endHold(); });
  feed.addEventListener('contextmenu', function (e) { if (e.target.closest('.tap')) e.preventDefault(); });
  // the cursor stirs the particles
  feed.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse' || !cur) return;
    var rect = cur.media.getBoundingClientRect();
    var x = ((e.clientX - rect.left) / rect.width * 2 - 1) * ASPECT, y = 1 - (e.clientY - rect.top) / rect.height * 2;
    if (x < -ASPECT || x > ASPECT || y < -1 || y > 1) { hasMouse = false; return; }
    if (hasMouse) { mouseV[0] = (x - mouse[0]) * 60; mouseV[1] = (y - mouse[1]) * 60; }
    mouse[0] = x; mouse[1] = y; hasMouse = true;
  });
  feed.addEventListener('pointerleave', function () { hasMouse = false; });

  // scrubbing: drag along the bar at the bottom of the reel
  var scrubbing = null;
  feed.addEventListener('pointerdown', function (e) {
    var sb = e.target.closest('.scrub');
    if (!sb || !cur) return;
    e.preventDefault();
    scrubbing = sb; sb.setPointerCapture(e.pointerId); cur.el.classList.add('scrubbing');
    scrubTo(e);
  });
  function scrubTo(e) {
    var rect = scrubbing.getBoundingClientRect();
    seek(clamp((e.clientX - rect.left) / rect.width, 0, 1) * cur.plan.dur);
  }
  feed.addEventListener('pointermove', function (e) { if (scrubbing) scrubTo(e); });
  feed.addEventListener('pointerup', function () { if (scrubbing) { scrubbing = null; if (cur) cur.el.classList.remove('scrubbing'); } });

  /* ---------- swipe left for the profile, right for the CV (touch) ---------- */
  // A sideways swipe on a reel: the reel leans with the finger and the profile (from the right)
  // or the CV (from the left) peeks in; past the line, or with a quick flick, it happens.
  var sw = null, edgeL = $('.edge-l'), edgeR = $('.edge-r');
  function lean(dx, letGo) {
    var k = clamp(Math.abs(dx) / 70, 0, 1), m = cur && cur.media;
    if (m) {
      m.style.transition = letGo ? 'transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1)' : 'none';
      m.style.transform = dx ? 'translateX(' + (dx * 0.16).toFixed(1) + 'px)' : '';
    }
    edgeR.style.transition = edgeL.style.transition = letGo ? 'opacity 0.3s, transform 0.3s, background-color 0.2s' : 'background-color 0.2s';
    edgeR.style.opacity = dx < 0 ? k : 0; edgeR.style.setProperty('--k', dx < 0 ? k : 0); edgeR.classList.toggle('go', dx <= -70);
    edgeL.style.opacity = dx > 0 ? k : 0; edgeL.style.setProperty('--k', dx > 0 ? k : 0); edgeL.classList.toggle('go', dx >= 70);
  }
  feed.addEventListener('pointerdown', function (e) {
    sw = e.pointerType !== 'mouse' && cur && e.target.closest('.tap') ? { x: e.clientX, y: e.clientY, t: performance.now(), on: false } : null;
  });
  feed.addEventListener('pointermove', function (e) {
    if (!sw) return;
    var dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    if (!sw.on) {
      if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)) { sw = null; return; }   // (a scroll)
      if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
      sw.on = true; clearTimeout(holdTimer);   // (sideways: neither a hold nor a tap)
    }
    lean(dx);
  });
  feed.addEventListener('pointerup', function (e) {
    var s = sw; sw = null;
    if (!s || !s.on) return;
    var dx = e.clientX - s.x, fast = Math.abs(dx) / Math.max(1, performance.now() - s.t) > 0.45;
    lean(0, true);
    if (Math.abs(dx) >= 70 || (Math.abs(dx) > 36 && fast)) { if (dx < 0) openProfile(); else getCV(); }
  });
  feed.addEventListener('pointercancel', function () { if (sw) { if (sw.on) lean(0, true); sw = null; } });
  // swiping right on the profile takes you back
  (function () {
    var s = null;
    profile.addEventListener('pointerdown', function (e) { s = e.pointerType !== 'mouse' && !wide ? { x: e.clientX, y: e.clientY } : null; });
    profile.addEventListener('pointerup', function (e) {
      if (!s) return;
      var dx = e.clientX - s.x, dy = e.clientY - s.y; s = null;
      if (dx > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) closeProfile();
    });
    profile.addEventListener('pointercancel', function () { s = null; });
  })();
  function getCV() {
    if (!P.cv) { toast('My CV is on its way. Email me and I\'ll send it.'); return; }
    var a = d.createElement('a');
    a.href = P.cv; a.download = CV_NAME;
    d.body.appendChild(a); a.click(); a.remove();   // (the click below says that it is downloading)
  }
  // the CV button in the profile is in the page itself: it follows PROFILE.cv like the others
  (function () {
    var b = $('.pf-cv', profile); if (!b) return;
    if (P.cv) { b.href = P.cv; b.download = CV_NAME; } else b.remove();
  })();
  // a download can start without a sign of it, so every CV button says that it did
  d.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('a[download]')) toast('Downloading my CV');
  });

  /* ---------- the guide: a hand showing the gestures, on the first visit ---------- */
  // Once per device, as soon as the first reel plays: swipe up for the next project, left for the
  // profile, right for the CV; on a computer, scroll for the next one. It stays for five seconds
  // and holds every swipe, tap, scroll and key meanwhile (a tap still turns the sound on); a bar
  // fills as it runs, and then it fades and the visitor goes on.
  var guide = (function () {
    var LS = W.localStorage, KEY = 'reels.guided', HOLD = 5000, ghost = $('.gesture'), bar = $('.gs-bar i', ghost);
    try { if (LS.getItem(KEY) || /[?&](rec|nohint)\b/.test(location.search)) return null; } catch (e) { return null; }
    var timers = [], tries = 0, on = false;
    var hand = '<svg viewBox="0 0 48 48" aria-hidden="true"><path class="gs-palm" d="M16.5 26 9.8 21.7a3.3 3.3 0 0 0-4.4 4.8l8.2 10.7c2.6 3.5 5.9 6.3 11 6.3h6.2c6.4 0 11.5-5 11.5-11.5V29H16.5z"/>' +
      '<rect x="36.7" y="22" width="5.6" height="12" rx="2.8"/><rect x="30.4" y="18.6" width="6.4" height="14" rx="3.2"/><rect x="23.6" y="16" width="6.8" height="16" rx="3.4"/><rect x="16.5" y="3" width="7" height="27" rx="3.5"/></svg>';
    var mouse = '<svg viewBox="0 0 48 48" aria-hidden="true"><rect class="gs-mouse" x="14" y="5" width="20" height="34" rx="10"/><rect class="gs-wheel" x="22.5" y="11" width="3" height="7" rx="1.5"/></svg>';
    $('.gs-hand', ghost).innerHTML = TOUCH ? hand : mouse;
    // every input waits while the guide runs (caught before anything else sees it)
    var HELD = ['pointerdown', 'pointerup', 'click', 'dblclick', 'contextmenu', 'touchstart', 'touchmove', 'touchend', 'wheel', 'keydown', 'keyup'];
    function held(e) {
      if (!on) return;
      // (a tap or a key may still turn the sound on: browsers only allow that from such an event)
      if ((e.type === 'pointerup' || e.type === 'touchend' || e.type === 'keydown') && (!started || !(Sound.unlocked || Sound.muted || !Sound.supported))) begin();
      if (e.cancelable) e.preventDefault();
      e.stopPropagation();
    }
    function lock(x) { HELD.forEach(function (k) { if (x) W.addEventListener(k, held, { capture: true, passive: false }); else W.removeEventListener(k, held, { capture: true }); }); }
    function stop() {
      timers.forEach(clearTimeout); timers = [];
      if (!on) return;
      on = false; lock(false); ghost.classList.remove('on');
      setTimeout(function () { ghost.hidden = true; ghost.className = 'gesture'; bar.style.transition = 'none'; bar.style.transform = ''; }, 450);
    }
    function step(kind, text, at) {
      timers.push(setTimeout(function () {
        // (restarted, so every step plays its own animation from the top)
        ghost.className = 'gesture on'; void ghost.offsetWidth; ghost.className = 'gesture on ' + kind;
        $('.gs-cap', ghost).textContent = text;
      }, at));
    }
    function show() {
      if (d.hidden) { d.addEventListener('visibilitychange', function again() { if (d.hidden) return; d.removeEventListener('visibilitychange', again); timers.push(setTimeout(show, 400)); }); return; }
      if (html.classList.contains('panel-open') || html.classList.contains('profile-open') || !$('#me-pop').hidden) {
        if (++tries < 15) timers.push(setTimeout(show, 1000));
        return;
      }
      try { LS.setItem(KEY, '1'); } catch (e) { /* private mode */ }
      on = true; lock(true); ghost.hidden = false;
      bar.style.transition = 'none'; bar.style.transform = 'scaleX(0)'; void bar.offsetWidth;
      bar.style.transition = 'transform ' + HOLD + 'ms linear'; bar.style.transform = 'scaleX(1)';
      if (TOUCH) {
        step('up', 'Swipe up for the next project', 0);
        step('left', 'Swipe left for my profile', HOLD / 3);
        step('right', 'Swipe right for my CV', HOLD * 2 / 3);
        live.textContent = 'Tip: swipe up for the next project, left for my profile, right for my CV.';
      } else {
        step('wheel', 'Scroll or press ↓ for the next project', 0);
        live.textContent = 'Tip: scroll or press the down arrow for the next project.';
      }
      timers.push(setTimeout(stop, HOLD));
    }
    // (started by boot, once the first reel is playing)
    return function () { timers.push(setTimeout(show, 600)); };
  })();

  function heartBurst(r, x, y) {
    var h = el('span', 'burst', ICON.heart);
    h.style.left = x + 'px'; h.style.top = y + 'px';
    h.style.setProperty('--rot', (Math.random() * 30 - 15).toFixed(0) + 'deg');
    $('.hearts', r.el).appendChild(h);
    setTimeout(function () { h.remove(); }, 1000);
  }

  /* ---------- likes, comments, share ---------- */
  function like(r, on) {
    var s = Social.stat(r.id);
    if (on == null) on = !s.liked;
    if (on && !s.liked) { var b = $('.act-like', r.el); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
    Social.like(r.id, on).catch(function (e) { toast(e.message); });
  }
  function paint(id) {
    LIST.forEach(function (r) {
      if (id && r.id !== id) return;
      var s = Social.stat(r.id), lb = $('.act-like', r.el);
      lb.classList.toggle('liked', s.liked); lb.setAttribute('aria-pressed', s.liked ? 'true' : 'false');
      lb.setAttribute('aria-label', (s.liked ? 'Unlike' : 'Like') + ' (' + s.likes + ')');
      $('.n', lb).textContent = short(s.likes);
      $('.act-comment .n', r.el).textContent = short(s.comments);
      $('.act-comment', r.el).setAttribute('aria-label', 'Comments (' + s.comments + ')');
      var tile = $('.tile[data-i="' + r.i + '"]', profile);
      if (tile) {
        var v = $('.tl-views', tile);
        v.hidden = s.views == null;
        if (s.views != null) { $('b', v).textContent = short(s.views); tile.setAttribute('aria-label', 'Watch ' + r.title + ', ' + s.views + (s.views === 1 ? ' view' : ' views')); }
      }
    });
    var tl = 0, tc = 0;
    LIST.forEach(function (r) { var s = Social.stat(r.id); tl += s.likes; tc += s.comments; });
    $$('[data-stat="likes"]').forEach(function (e) { e.textContent = short(tl); });
    $$('[data-stat="comments"]').forEach(function (e) { e.textContent = short(tc); });
    if (cur && (!id || id === cur.id)) $('.pn-ccount', panel).textContent = Social.stat(cur.id).comments ? '(' + Social.stat(cur.id).comments + ')' : '';
    $$('.me-name').forEach(function (e) { e.textContent = Social.me.name; });
    paintMe();
  }
  Social.on(paint);

  function share(r) {
    var url = location.origin + location.pathname + (r.kind === 'intro' ? '' : '#' + r.id);
    var title = r.kind === 'project' ? r.title + ' · ' + P.name : P.name + ' · ' + P.title;
    if (navigator.share && TOUCH) { navigator.share({ title: title, url: url }).catch(noop); return; }
    var done = function () { toast('Link copied'); };
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, function () { prompt('Copy this link', url); });
    else prompt('Copy this link', url);
  }

  feed.addEventListener('click', function (e) {
    var b = e.target.closest('button, a');
    if (!b) return;
    var r = LIST[+b.closest('.reel').getAttribute('data-i')];
    if (b.classList.contains('act-like')) { if (!started) begin(); like(r); }
    else if (b.classList.contains('act-comment')) openPanel(r, 'comments');
    else if (b.classList.contains('act-share')) share(r);
    else if (b.classList.contains('act-info') || b.classList.contains('more')) openPanel(r, 'details');
    else if (b.classList.contains('who')) openProfile();
    else if (b.classList.contains('again')) goTo(0);
  });

  var toastT = 0;
  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }

  /* ---------- the panel: a project's details and its comments ---------- */
  var panelFor = null, comments = [], openedAt = 0, wide = mq('(min-width: 1100px)');
  W.matchMedia('(min-width: 1100px)').addEventListener('change', function (e) { wide = e.matches; syncPanel(); });

  function detailsHTML(r) {
    if (r.kind !== 'project') {
      return '<div class="pn-about"><p>' + esc(P.bio) + '</p>' +
        '<p class="pn-links"><a class="btn primary" href="mailto:' + esc(P.email) + '">' + ICON.mail + 'Email me</a>' +
        P.links.map(function (l) { return '<a class="btn" href="' + esc(l[1]) + '" rel="noopener" target="_blank">' + esc(l[0]) + '</a>'; }).join('') +
        cvBtn() + '</p>' +
        (r.kind === 'intro' ? '<p class="pn-hint">Say hi in the comments. Your name shows as you choose it.</p>' : '') + '</div>';
    }
    var h = '<p class="pn-meta">' + esc(r.meta) + '</p><p class="pn-sum">' + esc(r.about) + '</p>';
    h += '<div class="pn-role"><b>My role</b><span>' + r.role + '</span></div>';
    var shown = r.kpis.map(function (k) { return k[0]; });
    var figs = r.kpis.map(function (k) { return [k[0], k[4]]; }).concat(r.figs.filter(function (f) { return shown.indexOf(f[0]) < 0; }));
    if (figs.length) h += '<ul class="pn-kpis">' + figs.map(function (f) { return '<li><b>' + esc(f[0]) + '</b><span>' + esc(f[1]) + '</span></li>'; }).join('') + '</ul>';
    h += '<h4>How it works</h4><ol class="pn-steps">' + r.steps.map(function (s) { return '<li><b>' + esc(s[0]) + '</b><span>' + s[1] + '</span></li>'; }).join('') + '</ol>';
    r.more.forEach(function (m) { h += '<h4>' + esc(m[0]) + '</h4><ul class="pn-list">' + m[1].map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>'; });
    h += '<h4>Stack</h4><p class="pn-stack">' + esc(r.fullStack || r.stack.join(', ')) + '</p>';
    if (r.links.length) h += '<p class="pn-links">' + r.links.map(function (l, j) { return '<a class="btn' + (j ? '' : ' primary') + '" href="' + esc(l[1]) + '" rel="noopener" target="_blank">' + esc(l[0]) + '</a>'; }).join('') + '</p>';
    if (r.caseNote) h += '<p class="pn-note">' + esc(r.caseNote) + '</p>';
    return h;
  }

  function syncPanel() {
    if (!cur) return;
    if (wide) fillPanel(cur);
    else if (html.classList.contains('panel-open') && panelFor !== cur) closePanel();
  }
  var loadT = 0;
  function fillPanel(r) {
    if (panelFor === r) return;
    panelFor = r;
    panel.style.setProperty('--c1', r.c1); panel.style.setProperty('--c2', r.c2);
    $('.pn-title', panel).textContent = r.kind === 'project' ? r.title : r.kind === 'intro' ? P.name : 'Contact';
    $('.pn-ctx', panel).textContent = r.kind === 'project' ? r.ctx : r.kind === 'intro' ? P.title : P.email;
    $('.pn-details', panel).innerHTML = detailsHTML(r);
    $('.pn-scroll', panel).scrollTop = 0;
    $('.pn-ccount', panel).textContent = '';
    paint(r.id);
    $('.pn-list-c', panel).innerHTML = '<li class="c-empty">Loading comments…</li>';
    $('.pn-morec', panel).hidden = true;
    clearTimeout(loadT);
    loadT = setTimeout(function () { loadComments(r); }, wide ? 350 : 0);
    var f = $('.pn-form', panel); f.classList.remove('busy'); $('.pn-err', panel).textContent = '';
  }
  function loadComments(r, more) {
    var before = more && comments.length ? comments[comments.length - 1].id : null;
    return Social.comments(r.id, before).then(function (rows) {
      if (panelFor !== r) return;
      comments = more ? comments.concat(rows) : rows;
      renderComments();
      $('.pn-morec', panel).hidden = !(Social.remote && rows.length === 50);
    }, function () {
      if (panelFor !== r) return;
      $('.pn-list-c', panel).innerHTML = '<li class="c-empty">Comments could not be loaded. Try again in a moment.</li>';
    });
  }
  function commentHTML(c) {
    var name = c.name || 'Guest';
    return '<li class="cm" data-id="' + c.id + '"><span class="av av-c" style="--h:' + hue(name) + '">' + esc(initials(name)) + '</span>' +
      '<div class="cm-b"><p class="cm-h"><b>' + esc(name) + '</b>' + (c.is_owner ? '<span class="badge">Author</span>' : '') + '<time datetime="' + esc(c.created_at) + '">' + ago(c.created_at) + '</time>' +
      (Social.canRemove(c) ? '<button class="cm-del" type="button" aria-label="Delete this comment">' + ICON.trash + '</button>' : '') + '</p>' +
      '<p class="cm-t">' + esc(c.body) + '</p></div></li>';
  }
  function renderComments() {
    var ul = $('.pn-list-c', panel), r = panelFor;
    ul.innerHTML = comments.length ? comments.map(commentHTML).join('') :
      '<li class="c-empty">' + (r && r.kind === 'intro' ? 'No comments yet. Say hi!' : 'No comments yet. Be the first to say what you think.') + '</li>';
  }

  function openPanel(r, mode) {
    if (!started) begin();
    if (!wide && cur !== r) activate(r);
    fillPanel(r);
    panel.setAttribute('data-mode', mode);
    html.classList.add('panel-open');
    openedAt = performance.now();
    if (mode === 'comments') {
      $('.pn-comments', panel).scrollIntoView({ block: 'start' });
      if (!TOUCH) setTimeout(function () { $('.pn-input', panel).focus({ preventScroll: true }); }, wide ? 0 : 300);
    } else $('.pn-scroll', panel).scrollTop = 0;
    if (!wide) $('.pn-close', panel).focus({ preventScroll: true });
  }
  function closePanel() {
    if (!html.classList.contains('panel-open')) return;
    html.classList.remove('panel-open');
    if (!wide && cur) { var b = $('.act-comment', cur.el); if (b) b.focus({ preventScroll: true }); }
  }
  $('.pn-close', panel).addEventListener('click', closePanel);
  $('.pn-backdrop').addEventListener('click', closePanel);
  $('.pn-morec', panel).addEventListener('click', function () { if (panelFor) loadComments(panelFor, true); });
  $('.pn-list-c', panel).addEventListener('click', function (e) {
    var b = e.target.closest('.cm-del');
    if (!b || !panelFor) return;
    var li = b.closest('.cm'), id = +li.getAttribute('data-id'), r = panelFor;
    if (!confirm('Delete this comment?')) return;
    Social.remove(r.id, id).then(function () {
      comments = comments.filter(function (c) { return c.id !== id; }); renderComments(); toast('Comment deleted');
    }, function (err) { toast(err.message); });
  });

  // writing a comment
  var form = $('.pn-form', panel), input = $('.pn-input', panel), err = $('.pn-err', panel);
  function grow() { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 120) + 'px'; }
  input.addEventListener('input', function () { grow(); err.textContent = ''; form.classList.toggle('has', !!input.value.trim()); });
  input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit')); } });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var r = panelFor, body = input.value.trim();
    if (!r || !body || form.classList.contains('busy')) return;
    // (a field people can't see, and a minimum time: bots fill in everything at once)
    if ($('.pn-hp', form).value || performance.now() - openedAt < 1200) { input.value = ''; grow(); return; }
    form.classList.add('busy'); err.textContent = '';
    Social.post(r.id, body).then(function (c) {
      form.classList.remove('busy', 'has'); input.value = ''; grow();
      if (panelFor === r) { comments.unshift(c); renderComments(); $('.pn-list-c', panel).scrollIntoView({ block: 'start', behavior: 'smooth' }); }
    }, function (x) { form.classList.remove('busy'); err.textContent = x.message; });
  });
  // the name comments go under
  var nameBox = $('.pn-name', panel);
  $('.pn-as', panel).addEventListener('click', function () {
    nameBox.hidden = false; var i = $('input', nameBox); i.value = Social.me.guest ? '' : Social.me.name; i.focus();
  });
  nameBox.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = $('input', nameBox).value;
    if (!v.trim()) { nameBox.hidden = true; return; }
    if (!Social.setName(v)) { toast('Please use at least 2 characters.'); return; }
    nameBox.hidden = true; toast('You comment as ' + Social.me.name + ' now');
  });
  $('.pn-name .ghost', panel).addEventListener('click', function () { nameBox.hidden = true; });

  /* ---------- the profile ---------- */
  function profileActive() {
    $$('.tile', profile).forEach(function (t) { t.classList.toggle('on', cur && +t.getAttribute('data-i') === cur.i); });
  }
  (function buildGrid() {
    var g = $('.pf-grid', profile);
    LIST.forEach(function (r) {
      if (r.kind !== 'project') return;
      var name = r.cover || r.title, longest = Math.max.apply(null, name.split(/\s+/).map(function (w) { return w.length; }));
      var b = el('button', 'tile' + (longest > 9 || name.length > 16 ? ' long' : ''));
      b.type = 'button'; b.setAttribute('data-i', r.i);
      b.style.setProperty('--c1', r.c1); b.style.setProperty('--c2', r.c2);
      // (the name is sized so its longest word fits the tile: words never break in the middle)
      b.style.setProperty('--len', Math.max(5, longest));
      b.setAttribute('aria-label', 'Watch ' + r.title);
      // (the same cover as the reel: its number and its name; a film shows a still from it, and
      // says that it is a film, so it stands apart from the drawn reels)
      var still = r.clip && r.clip.thumb;
      if (still) b.classList.add('film');
      b.innerHTML = (still ? '<img class="still" src="' + esc(still) + '" alt="" decoding="async"><span class="tl-film">Film</span>' : '') + '<span class="tl-n">' + (r.i < 10 ? '0' : '') + r.i + '</span><span class="tl-word">' + esc(name) + '</span><span class="tl-title">' + esc(String(r.ctx).split(' · ')[0]) + '</span><span class="tl-views" hidden>' + ICON.play + '<b>0</b></span>';
      g.appendChild(b);
    });
    g.addEventListener('click', function (e) {
      var b = e.target.closest('.tile'); if (!b) return;
      closeProfile(); goTo(+b.getAttribute('data-i'));
      if (!started) begin();
    });
  })();
  function openProfile() { if (wide) return; html.classList.add('profile-open'); $('.pf-close', profile).focus({ preventScroll: true }); }
  function closeProfile() { html.classList.remove('profile-open'); }
  $('.pf-close', profile).addEventListener('click', closeProfile);
  $('.pf-backdrop').addEventListener('click', closeProfile);
  $$('.open-profile').forEach(function (b) { b.addEventListener('click', openProfile); });
  $('.nav-prev').addEventListener('click', function () { step(-1); });
  $('.nav-next').addEventListener('click', function () { step(1); });

  /* ---------- sound ---------- */
  // Browsers play sound only after the visitor's first tap, click or key press. Until then the
  // reel plays silently, the sound button shows "off" and a small hint offers the sound.
  var hint = $('.unmute');
  hint.innerHTML = ICON.off + '<span>Tap for sound</span>';
  function paintSound() {
    var on = started && !Sound.muted;
    soundBtns.forEach(function (b) {
      b.innerHTML = on ? ICON.on : ICON.off;
      b.setAttribute('aria-label', on ? 'Sound on. Turn it off' : 'Sound off. Turn it on');
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    hint.hidden = started || Sound.muted || !Sound.supported;
  }
  function soundOn() {
    Sound.unlock();
    if (Sound.muted) Sound.setMuted(false);
    if (started) { paintSound(); startMusic(); } else begin();
  }
  soundBtns = $$('.sound');
  soundBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      if (!started || Sound.muted) { soundOn(); return; }
      Sound.setMuted(true); paintSound(); stopMusic();
    });
  });
  hint.addEventListener('click', soundOn);

  function begin() {
    Sound.unlock();
    if (!started) {
      started = true; paintSound();
      // (sound is allowed from here on, so the sound of a clip next to this reel can load)
      if (cur) [LIST[cur.i - 1], LIST[cur.i + 1]].forEach(function (n) { if (n && n.clip) Sound.prefetch(n.track); });
    }
    startMusic();
  }
  // the first tap, click or key press anywhere turns the sound on (and if the browser didn't
  // allow it then, the next one tries again)
  function wake(e) {
    if (started && (Sound.unlocked || Sound.muted || !Sound.supported)) return;
    var x = e.target && e.target.closest ? e.target : null;
    if (x && x.closest('.sound, .unmute')) return;
    if (!started && e.type === 'pointerup' && x && x.closest('.tap')) quietTap = true;
    begin();
  }
  ['pointerup', 'touchend', 'keydown'].forEach(function (k) { d.addEventListener(k, wake, true); });
  paintSound();

  /* ---------- your name (optional, from the button at the top) ---------- */
  var meBtn = $('.me-btn'), mePop = $('#me-pop'), meIn = $('#me-input');
  function paintMe() {
    var me = Social.me;
    $('.me-label', meBtn).textContent = me.guest ? 'Your name' : me.name;
    $('.me-ini', meBtn).textContent = me.guest ? '' : initials(me.name);
    meBtn.style.setProperty('--h', hue(me.name));
    meBtn.classList.toggle('set', !me.guest);
    meBtn.setAttribute('aria-label', me.guest ? 'Add your name (optional)' : 'Your name: ' + me.name + '. Change it');
    $('.me-note', mePop).hidden = !me.guest;
    $('.me-now', mePop).textContent = me.name;
    $('.me-guest', mePop).hidden = me.guest;
  }
  function openMe() {
    mePop.hidden = false; meBtn.setAttribute('aria-expanded', 'true');
    meIn.value = Social.me.guest ? '' : Social.me.name;
    meIn.focus({ preventScroll: true });
  }
  function closeMe(back) {
    if (mePop.hidden) return;
    mePop.hidden = true; meBtn.setAttribute('aria-expanded', 'false');
    if (back) meBtn.focus({ preventScroll: true });
  }
  meBtn.addEventListener('click', function () { if (mePop.hidden) openMe(); else closeMe(); });
  mePop.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = meIn.value.trim();
    if (!v || v === Social.me.name) { closeMe(true); return; }
    if (!Social.setName(v)) { toast('Please use at least 2 characters.'); return; }
    closeMe(true); toast('Hi ' + Social.me.name + '! Your comments show this name.');
  });
  $('.me-guest', mePop).addEventListener('click', function () { Social.newGuest(); closeMe(true); toast('You are ' + Social.me.name + ' now'); });
  mePop.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); closeMe(true); } });
  // a tap outside closes it (and only closes it)
  d.addEventListener('pointerdown', function (e) {
    if (mePop.hidden || e.target.closest('#me-pop, .me-btn')) return;
    closeMe();
    if (e.target.closest('.tap')) quietTap = true;
  }, true);

  /* ---------- keys ---------- */
  d.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || e.target.isContentEditable) { if (e.key === 'Escape') e.target.blur(); return; }
    var k = e.key;
    if (k === 'Escape') { closePanel(); closeProfile(); return; }
    if (k === 'ArrowDown' || k === 'PageDown' || k === 'j' || k === 'J') { e.preventDefault(); step(1); }
    else if (k === 'ArrowUp' || k === 'PageUp' || k === 'k' || k === 'K') { e.preventDefault(); step(-1); }
    else if (k === 'Home') { e.preventDefault(); goTo(0); }
    else if (k === 'End') { e.preventDefault(); goTo(LIST.length - 1); }
    else if (k === ' ' && !(e.target.closest && e.target.closest('button, a'))) { e.preventDefault(); if (performance.now() - unblockAt > 500) setPaused(!userPaused); }
    else if (k === 'ArrowRight') { e.preventDefault(); seek(t + 3); }
    else if (k === 'ArrowLeft') { e.preventDefault(); seek(t - 3); }
    else if (k === 'm' || k === 'M') soundBtns[0].click();
    else if ((k === 'l' || k === 'L') && cur) like(cur);
    else if ((k === 'c' || k === 'C') && cur) openPanel(cur, 'comments');
  });
  d.addEventListener('visibilitychange', function () {
    if (d.hidden) { stopMusic(); Sound.suspend(); if (cur && cur.vid) cur.vid.pause(); }
    else { Sound.resume(); startMusic(); }
  });

  /* ---------- start ---------- */
  function startEngine() {
    if (lite || !W.Engine || !Shapes) return;
    canvas = d.createElement('canvas'); canvas.className = 'gl'; canvas.setAttribute('aria-hidden', 'true');
    E = W.Engine.create(canvas, {
      N: 49152, layers: STORY_AT + STORY_SLOTS, count: MOBILE ? 32768 : 45056,
      // (?debug&rec: recording a preview frame by frame, so sharper than a phone can afford)
      maxDpr: REC ? 3 : 2, maxPixels: REC ? 2.2e6 : MOBILE ? 1.1e6 : 1.6e6
    });
    if (!E) { canvas = null; return; }
    COUNT_BASE = E.count;
    html.classList.add('gl-on');
    E.onRestore = function () { ready = []; built = 0; wordFor = null; storyFor = null; if (cur && !cur.clip) { setStory(cur); setWord(cur); layersOf(cur).slice(0, 2).forEach(ensure); } };
  }

  function boot() {
    startEngine();
    // The feed opens at the top. A link to one reel (the share button's) opens on that reel, and
    // then the address goes back to the site's own, so a reload, or opening the site later, starts
    // at the top again (a reload of an older address that still names a reel does too).
    var nav = W.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
    var first = (nav && nav.type === 'reload' ? null : fromHash(location.hash)) || LIST[0];
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    feed.scrollTop = first.el.offsetTop;
    booted = true;
    activate(first);
    requestAnimationFrame(frame);
    Social.load().catch(function () { /* the counts stay at 0 */ });
    paint(null);
    if (guide) guide();
  }
  // (for testing: ?debug exposes the clock)
  if (/[?&]debug\b/.test(location.search)) {
    W.__reels = { seek: seek, step: step, goTo: goTo, get t() { return t; }, get cur() { return cur; }, get E() { return E; }, S: S, ready: ready, boxes: boxes, pause: setPaused, begin: begin,
      // recording: hold the clock and draw exactly the frame at time x (every shape built first)
      // (the live loop stops drawing meanwhile, and nothing lowers the quality)
      render: function (x, fps) {
        if (!cur) return;
        recording = true; userPaused = true; shownAt = -1e6;
        if (cur.clip) { cur.vid.pause(); clipSeek(cur, x); }
        else if (E) { setStory(cur); setWord(cur); layersOf(cur).forEach(ensure); E.quality = 1; E.count = COUNT_BASE; }
        t = x; lastT = x; draw(cur, x, 1 / (fps || 30));
      },
      wheel: wheelGesture,
      events: function () { return cur ? { dur: cur.plan.dur, music: cur.story ? cur.story.music : Sound.offset(cur.i), track: cur.story && cur.story.track ? cur.story.track.src : cur.track ? cur.track.src : null, bpm: 60 / (cur.story ? cur.story.B : BEAT), ev: cur.plan.ev } : null; } };
  }
  // (an address naming a reel, typed in while the site is open, goes to it, and is the site's own again)
  W.addEventListener('hashchange', function () {
    var r = fromHash(location.hash);
    if (!r) return;
    if (r !== cur) goTo(r.i);
    history.replaceState(null, '', location.pathname + location.search);
  });
  var fontsReady = d.fonts && d.fonts.load ? Promise.race([Promise.all([d.fonts.load("900 100px Archivo"), d.fonts.load("900 100px Archivo", 'ÖİĞŞ')]), new Promise(function (ok) { setTimeout(ok, 1500); })]) : Promise.resolve();
  fontsReady.then(boot, boot);
})();
