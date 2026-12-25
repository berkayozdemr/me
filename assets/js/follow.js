/* follow.js: the Follow button.

   A visitor leaves an email address, gets one email with a link, and after opening it follows
   the portfolio: an email when a project is added or a new CV is uploaded. The addresses are
   kept by the small service in follow/ (see the README); this file is the buttons, the box and
   what this browser remembers: that a link is on its way, or that it follows (with the key
   that lets it unfollow). Without followUrl in config.js there is no Follow button at all. */
(function () {
  'use strict';
  var W = window, d = document, API = String((W.REELS_CONFIG || {}).followUrl || '').replace(/\/+$/, '');
  var box = d.getElementById('follow');
  if (!API || !box || !box.showModal || !W.fetch) return;
  function $(s, r) { return (r || d).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || d).querySelectorAll(s)); }
  var SORRY = 'Something went wrong. Please try again in a moment.';
  var ICON = {
    add: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="8.3" r="3.6"/><path d="M3 19.5c1.2-3.6 3.8-5.4 7-5.4 1.2 0 2.3.25 3.3.75M18 13.5v6M15 16.5h6"/></svg>',
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m3.5 7 8.5 6.5L20.5 7"/></svg>',
    ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5 9.5 17 19 7.5"/></svg>'
  };

  // { s: '' } not following, { s: 'pending', at } the link is on its way, { s: 'on', t } following
  var KEY = 'reels.follow', me = null;
  try { me = JSON.parse(W.localStorage.getItem(KEY)); } catch (e) { /* private mode */ }
  if (!me || (me.s === 'pending' && !(Date.now() - me.at < 7 * 864e5)) || (me.s === 'on' && !me.t)) me = { s: '' };   // (a link works for 7 days)
  function remember(v) {
    me = v;
    try { if (v.s) W.localStorage.setItem(KEY, JSON.stringify(v)); else W.localStorage.removeItem(KEY); } catch (e) { /* private mode */ }
    paint();
  }

  function call(path, body) {
    return fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) {
      return r.json().catch(function () { return null; }).then(function (j) {
        if (!r.ok || !j) throw new Error((j && j.error) || SORRY);
        return j;
      });
    }, function () { throw new Error('That did not go through. Check your connection and try again.'); });
  }

  var toastEl = d.getElementById('toast'), toastT = 0;
  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('show'); }, 4200);
  }

  /* ---------- the buttons ---------- */
  // On the profile, Follow is the blue button now, so "Email me" next to it turns grey.
  var row = $('.pf-follow'), mail = $('.pf-actions .btn.primary');
  if (row) { row.hidden = false; if (mail) mail.classList.remove('primary'); }
  // On every reel, a small one next to the handle (until this browser follows).
  $$('.reel .meta .who').forEach(function (who) {
    var wrap = d.createElement('div'), b = d.createElement('button');
    wrap.className = 'who-row'; b.type = 'button'; b.className = 'fl-pill fl-open'; b.setAttribute('aria-haspopup', 'dialog');
    who.parentNode.insertBefore(wrap, who); wrap.appendChild(who); wrap.appendChild(b);
  });
  function paint() {
    $$('.fl-open').forEach(function (b) {
      if (b.classList.contains('fl-pill')) { b.hidden = me.s === 'on'; b.textContent = me.s === 'pending' ? 'Requested' : 'Follow'; return; }
      b.classList.toggle('primary', !me.s);
      b.innerHTML = me.s === 'on' ? ICON.ok + 'Following' : me.s === 'pending' ? ICON.mail + 'Check your inbox' : ICON.add + 'Follow';
    });
  }

  /* ---------- the box ---------- */
  var form = $('form', box), input = $('#fl-email'), err = $('.fl-err', box), go = $('[type="submit"]', form), sentTo = '';
  function show(view) {
    $$('[data-view]', box).forEach(function (x) { x.hidden = x.getAttribute('data-view') !== view; });
    $('.fl-addr', box).textContent = sentTo || 'your address';
    err.textContent = '';
  }
  d.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('.fl-open')) return;
    show(me.s === 'on' ? 'on' : me.s === 'pending' ? 'sent' : 'form');
    box.showModal();
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = input.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { err.textContent = 'Please enter a valid email address.'; input.focus(); return; }
    err.textContent = ''; go.disabled = true;
    call('/subscribe', { email: v, website: form.elements.website.value }).then(function () {
      sentTo = v; input.value = '';
      remember({ s: 'pending', at: Date.now() }); show('sent'); $('[data-view="sent"] .fl-done', box).focus();
    }, function (x) { err.textContent = x.message; }).then(function () { go.disabled = false; });
  });
  input.addEventListener('input', function () { err.textContent = ''; });
  $('.fl-again', box).addEventListener('click', function () { show('form'); input.focus(); });
  $('.fl-off', box).addEventListener('click', function () {
    var b = this; b.disabled = true;
    call('/unsubscribe', { t: me.t }).then(function () {
      remember({ s: '' }); box.close(); toast('Unfollowed. You will get no more emails.');
    }, function (x) { toast(x.message); }).then(function () { b.disabled = false; });
  });
  $$('.fl-x, .fl-done', box).forEach(function (b) { b.addEventListener('click', function () { box.close(); }); });
  box.addEventListener('click', function (e) { if (e.target === box) box.close(); });   // (a tap beside the box)
  // (typing here must not reach the reels' keys: L likes, Space pauses, ...)
  box.addEventListener('keydown', function (e) { e.stopPropagation(); });

  /* ---------- coming back ---------- */
  // from the link in the confirmation email: ?following=<key>
  var back = /[?&]following=([0-9a-f]{48})(?=&|$)/.exec(location.search);
  if (back) {
    history.replaceState(null, '', location.pathname + location.search.replace(/([?&])following=[^&]*&?/, '$1').replace(/[?&]$/, '') + location.hash);
    call('/status', { t: back[1] }).then(function (j) {
      if (j.following) { remember({ s: 'on', t: back[1] }); toast('You\'re following. I\'ll email you when there is something new.'); }
      else toast('That link has expired. Press Follow for a new one.');
    }, function () { remember({ s: 'on', t: back[1] }); });   // (no connection just now: the next visit checks)
  } else if (me.s === 'on') {
    // (they may have unfollowed from an email since the last visit)
    setTimeout(function () { call('/status', { t: me.t }).then(function (j) { if (!j.following) remember({ s: '' }); }, function () { /* offline */ }); }, 4000);
  }
  paint();
})();
