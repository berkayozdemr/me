/* social.js: who is watching, views, likes and comments.

   Every visitor gets a guest name on their first visit ("Curious Falcon 42") and an id, both
   kept in their browser; they can change the name to their real one at any time.

   Views, likes and comments go to Supabase through the functions in supabase/setup.sql, which
   check everything (known reel, length, no links, a word list, rate limits). Without a key in
   config.js, they stay in this browser only. A view is two seconds of a reel playing; the same
   visitor watching the same reel again within 30 minutes counts once, and automated browsers
   (navigator.webdriver, ?debug) don't count. The owner (?owner=<key> once) can delete any
   comment and gets an "Author" badge. */
(function () {
  'use strict';
  var W = window, LS = W.localStorage, CFG = W.REELS_CONFIG || {};
  var URL_ = (CFG.supabaseUrl || '').replace(/\/+$/, ''), KEY = CFG.supabaseKey || '';
  // (?local keeps everything in this browser, for trying things out)
  var remote = !!(URL_ && KEY && W.fetch) && !/[?&]local\b/.test(location.search);

  function load(k, dflt) { try { var v = LS.getItem(k); return v ? JSON.parse(v) : dflt; } catch (e) { return dflt; } }
  function save(k, v) { try { LS.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }

  var ADJ = ['Curious', 'Brave', 'Clever', 'Swift', 'Calm', 'Bright', 'Bold', 'Witty', 'Lucky', 'Sunny', 'Cosmic', 'Gentle', 'Happy', 'Keen', 'Mighty', 'Noble', 'Quiet', 'Rapid', 'Wise', 'Jolly', 'Daring', 'Friendly', 'Golden', 'Nimble'];
  var ANIMAL = ['Falcon', 'Otter', 'Panda', 'Fox', 'Lynx', 'Dolphin', 'Owl', 'Koala', 'Tiger', 'Heron', 'Badger', 'Raven', 'Wolf', 'Gecko', 'Bison', 'Puffin', 'Lemur', 'Orca', 'Hawk', 'Moose', 'Ibex', 'Marten', 'Crane', 'Yak'];
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function guestName() { return pick(ADJ) + ' ' + pick(ANIMAL) + ' ' + (10 + Math.floor(Math.random() * 90)); }
  function uuid() {
    if (W.crypto && W.crypto.randomUUID) return W.crypto.randomUUID();
    var b = new Uint8Array(16); (W.crypto || W.msCrypto).getRandomValues(b);
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = [].map.call(b, function (x) { return (x + 256).toString(16).slice(1); }).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }

  // who is watching
  var me = load('reels.me', null), fresh = false;
  if (!me || !me.id) { me = { id: uuid(), name: guestName(), guest: true, visits: 0 }; fresh = true; }
  me.visits = (me.visits || 0) + 1;
  save('reels.me', me);

  // the owner's key: ?owner=<key> once, remembered on this device (?owner=off forgets it)
  var owner = load('reels.owner', '');
  (function () {
    var m = /[?&]owner=([^&#]+)/.exec(location.search);
    if (!m) return;
    owner = decodeURIComponent(m[1]) === 'off' ? '' : decodeURIComponent(m[1]);
    save('reels.owner', owner);
    // take it out of the address bar, so it isn't shared by accident
    var q = location.search.replace(/([?&])owner=[^&#]*&?/, '$1').replace(/[?&]$/, '');
    history.replaceState(null, '', location.pathname + q + location.hash);
  })();

  var stats = {}, listeners = [];
  function emit(reel) { listeners.forEach(function (fn) { fn(reel); }); }
  // (views stay null until the server says how many, so nothing is shown before that)
  function stat(reel) { return stats[reel] || (stats[reel] = { likes: 0, comments: 0, liked: false, views: null }); }
  var countViews = !W.navigator.webdriver && !/[?&]debug\b/.test(location.search), viewed = {};

  function rpc(fn, args) {
    var h = { 'Content-Type': 'application/json', apikey: KEY };
    // (the legacy anon key is a JWT and goes in Authorization too; a publishable key does not)
    if (/^eyJ/.test(KEY)) h.Authorization = 'Bearer ' + KEY;
    return fetch(URL_ + '/rest/v1/rpc/' + fn, { method: 'POST', headers: h, body: JSON.stringify(args || {}) })
      .then(function (r) {
        return r.text().then(function (t) {
          var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { /* not JSON */ }
          if (!r.ok) {
            var msg = j && j.message ? j.message : 'Something went wrong. Try again in a moment.';
            if (j && j.code && j.code !== 'P0001') msg = 'Something went wrong. Try again in a moment.';
            var err = new Error(msg); err.status = r.status; throw err;
          }
          return j;
        });
      });
  }

  // this browser only (no key)
  var local = load('reels.local', { likes: {}, comments: {}, next: 1 });
  local.views = local.views || {}; local.seen = local.seen || {};
  function saveLocal() { save('reels.local', local); }

  var API = {
    remote: remote,
    me: me,
    fresh: fresh,
    get owner() { return !!owner; },
    stat: stat,
    stats: stats,
    on: function (fn) { listeners.push(fn); },
    setName: function (name) {
      name = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 40);
      if (name.length < 2) return false;
      me.name = name; me.guest = false; save('reels.me', me); emit(null);
      return true;
    },
    newGuest: function () { me.name = guestName(); me.guest = true; save('reels.me', me); emit(null); return me.name; },
    load: function () {
      if (!remote) {
        Object.keys(local.likes).forEach(function (r) { var s = stat(r); s.liked = !!local.likes[r]; s.likes = s.liked ? 1 : 0; });
        Object.keys(local.comments).forEach(function (r) { stat(r).comments = local.comments[r].length; });
        Object.keys(local.views).forEach(function (r) { stat(r).views = local.views[r]; });
        emit(null);
        return Promise.resolve();
      }
      return rpc('reel_stats', { p_visitor: me.id }).then(function (rows) {
        (rows || []).forEach(function (x) {
          var s = stat(x.reel); s.likes = +x.likes; s.comments = +x.comments; s.liked = !!x.liked;
          if (x.views != null) s.views = Math.max(+x.views, s.views || 0);
        });
        emit(null);
      });
    },
    // a view (once per reel and visit)
    view: function (reel) {
      if (!countViews || viewed[reel]) return;
      viewed[reel] = true;
      var s = stat(reel);
      if (!remote) {
        if (!(Date.now() - (local.seen[reel] || 0) < 30 * 60e3)) local.views[reel] = (local.views[reel] || 0) + 1;
        local.seen[reel] = Date.now(); saveLocal();
        s.views = local.views[reel]; emit(reel);
        return;
      }
      rpc('add_view', { p_reel: reel, p_visitor: me.id }).then(function (n) {
        if (typeof n === 'number') { s.views = n; emit(reel); }
      }, function () { /* (not set up yet, or offline: the count just isn't shown) */ });
    },
    // like or unlike (the count changes at once, and goes back if the server says no)
    like: function (reel, on) {
      var s = stat(reel);
      if (s.liked === on) return Promise.resolve(s.likes);
      s.liked = on; s.likes = Math.max(0, s.likes + (on ? 1 : -1)); emit(reel);
      if (!remote) { local.likes[reel] = on; saveLocal(); return Promise.resolve(s.likes); }
      return rpc('set_like', { p_reel: reel, p_visitor: me.id, p_on: on }).then(function (n) {
        if (typeof n === 'number') { s.likes = n; emit(reel); }
        return s.likes;
      }, function (e) { s.liked = !on; s.likes = Math.max(0, s.likes + (on ? -1 : 1)); emit(reel); throw e; });
    },
    comments: function (reel, before) {
      if (!remote) return Promise.resolve((local.comments[reel] || []).slice().reverse());
      return rpc('get_comments', { p_reel: reel, p_before: before || null }).then(function (rows) { return rows || []; });
    },
    post: function (reel, body) {
      body = String(body || '').replace(/\r/g, '').trim();
      if (!body) return Promise.reject(new Error('Write something first.'));
      if (body.length > 500) return Promise.reject(new Error('Comments can be up to 500 characters.'));
      var s = stat(reel);
      if (!remote) {
        var c = { id: local.next++, name: me.name, body: body, is_owner: false, created_at: new Date().toISOString(), mine: true };
        (local.comments[reel] = local.comments[reel] || []).push(c); saveLocal();
        s.comments++; emit(reel);
        return Promise.resolve(c);
      }
      return rpc('add_comment', { p_reel: reel, p_visitor: me.id, p_name: me.name, p_body: body, p_owner_key: owner || null }).then(function (rows) {
        var c = rows && rows[0];
        if (!c) throw new Error('Something went wrong. Try again in a moment.');
        c.mine = true; s.comments++; emit(reel);
        return c;
      });
    },
    remove: function (reel, id) {
      var s = stat(reel);
      if (!remote) {
        local.comments[reel] = (local.comments[reel] || []).filter(function (c) { return c.id !== id; }); saveLocal();
        s.comments = local.comments[reel].length; emit(reel);
        return Promise.resolve(true);
      }
      return rpc('delete_comment', { p_id: id, p_owner_key: owner }).then(function (ok) {
        if (ok) { s.comments = Math.max(0, s.comments - 1); emit(reel); }
        return ok;
      });
    },
    // in this browser only, a visitor can take back their own comments
    canRemove: function (c) { return !!owner || (!remote && c.mine); }
  };
  W.Social = API;
})();
