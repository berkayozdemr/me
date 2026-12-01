/* Page behaviour: opening trailer, reveal-on-scroll, counters, chapter HUD,
   case-study dialog and copy-email. Works with or without the particle stage. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- counters ---------- */
  function fmt(n, dec) { return dec ? n.toFixed(dec) : Math.round(n).toLocaleString('en-US'); }
  function count(el) {
    if (el.dataset.done) return; el.dataset.done = '1';
    var to = parseFloat(el.dataset.count), dec = (el.dataset.count.split('.')[1] || '').length;
    var pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
    if (reduce) { el.textContent = pre + fmt(to, dec) + suf; return; }
    var t0 = performance.now(), dur = 1400;
    (function step(now) {
      var p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = pre + fmt(to * e, dec) + suf;
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* ---------- reveal on scroll ---------- */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.classList.add('in');
      en.target.querySelectorAll('[data-count]').forEach(count);
      io.unobserve(en.target);
    });
  }, { threshold: 0.18, rootMargin: '0px 0px -8% 0px' }) : null;
  document.querySelectorAll('.reveal').forEach(function (el, i) {
    if (io && !root.classList.contains('print')) io.observe(el); else el.classList.add('in');
  });

  /* ---------- opening trailer ---------- */
  var hero = document.querySelector('.hero');
  var typed = document.querySelector('[data-type]');
  var timers = [];
  function finishIntro() {
    timers.forEach(clearTimeout); timers = [];
    root.classList.remove('intro', 'intro-1', 'intro-2');
    root.classList.add('intro-done');
    if (typed) typed.textContent = typed.dataset.full;
    removeEventListener('wheel', finishIntro); removeEventListener('touchstart', finishIntro); removeEventListener('keydown', finishIntro);
  }
  if (typed) typed.dataset.full = typed.textContent.trim();
  var canIntro = !reduce && root.classList.contains('gl') && !location.hash && (window.scrollY || 0) < 40;
  if (canIntro && hero) {
    root.classList.add('intro');
    typed.textContent = '';
    timers.push(setTimeout(function () { root.classList.add('intro-1'); }, 1500));
    timers.push(setTimeout(function () {
      root.classList.add('intro-2');
      var full = typed.dataset.full, i = 0;
      (function tick() {
        i += 2; typed.textContent = full.slice(0, i);
        if (i < full.length) timers.push(setTimeout(tick, 22));
      })();
    }, 2100));
    timers.push(setTimeout(finishIntro, 5200));
    var skip = document.querySelector('.skip-intro');
    if (skip) skip.addEventListener('click', finishIntro);
    addEventListener('wheel', finishIntro, { passive: true });
    addEventListener('touchstart', finishIntro, { passive: true });
    addEventListener('keydown', finishIntro);
  } else {
    finishIntro();
  }

  /* ---------- chapter HUD for the project spots ---------- */
  var hud = document.querySelector('.hud');
  var spots = Array.prototype.slice.call(document.querySelectorAll('.spot'));
  function updateHud() {
    if (!hud) return;
    var mid = innerHeight * 0.5, on = null;
    spots.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) on = s; });
    if (!on) { hud.classList.remove('on'); return; }
    hud.classList.add('on');
    hud.querySelector('.hud-n').textContent = String(spots.indexOf(on) + 1).padStart(2, '0');
    hud.querySelector('.hud-t').textContent = on.querySelector('h3').textContent;
    var r = on.getBoundingClientRect();
    hud.style.setProperty('--p', Math.max(0, Math.min(1, (mid - r.top) / r.height)).toFixed(3));
  }
  if (hud) {
    hud.querySelector('.hud-total').textContent = String(spots.length).padStart(2, '0');
    addEventListener('scroll', function () { requestAnimationFrame(updateHud); }, { passive: true });
    updateHud();
  }

  /* ---------- case studies open in a dialog; without JS the links scroll to them ---------- */
  var dlg = document.getElementById('case-dialog');
  if (dlg && typeof dlg.showModal === 'function') {
    var body = dlg.querySelector('.dialog-body');
    var countEl = dlg.querySelector('.dialog-count');
    var ids = Array.prototype.map.call(document.querySelectorAll('.case'), function (a) { return a.id; });
    var current = null, opener = null;
    var show = function (id) {
      var src = document.getElementById(id);
      if (!src || !src.classList.contains('case')) return false;
      finishIntro();
      var copy = src.cloneNode(true);
      copy.removeAttribute('id');
      var h = copy.querySelector('h3');
      if (h) h.id = 'case-dialog-title';
      dlg.querySelector('.dialog-mail').href = 'mailto:berkayozdemir764@gmail.com?subject=' + encodeURIComponent('About ' + (h ? h.textContent : 'your project'));
      body.replaceChildren(copy);
      current = id;
      countEl.textContent = (ids.indexOf(id) + 1) + ' / ' + ids.length;
      if (!dlg.open) dlg.showModal();
      body.scrollTop = 0;
      if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
      return true;
    };
    var close = function () { if (dlg.open) dlg.close(); };
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#p-"]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      if (show(a.getAttribute('href').slice(1))) { e.preventDefault(); opener = a; }
    });
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg || e.target.closest('[data-close]')) close();
      var step = e.target.closest('[data-step]');
      if (step) show(ids[(ids.indexOf(current) + Number(step.dataset.step) + ids.length) % ids.length]);
    });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') show(ids[(ids.indexOf(current) + 1) % ids.length]);
      if (e.key === 'ArrowLeft') show(ids[(ids.indexOf(current) - 1 + ids.length) % ids.length]);
    });
    dlg.addEventListener('close', function () {
      current = null;
      if (/^#p-/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
      if (opener) { opener.focus({ preventScroll: true }); opener = null; }
    });
    if (/^#p-/.test(location.hash)) show(location.hash.slice(1));
    addEventListener('hashchange', function () {
      if (/^#p-/.test(location.hash)) show(location.hash.slice(1)); else close();
    });
  }

  /* ---------- copy email ---------- */
  var copyBtn = document.querySelector('.copy-email');
  if (copyBtn && navigator.clipboard) {
    copyBtn.hidden = false;
    copyBtn.addEventListener('click', function () {
      navigator.clipboard.writeText(copyBtn.dataset.email).then(function () {
        copyBtn.textContent = 'Copied ✓';
        setTimeout(function () { copyBtn.textContent = 'Copy email'; }, 1800);
      });
    });
  }
})();
