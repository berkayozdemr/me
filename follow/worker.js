/* Follow by email, for berkayoezdemir.com: a Cloudflare Worker with a D1 database.

   A visitor leaves an email address on the site and gets one email with a link. Only after
   they open it and confirm are they a follower. Every ten minutes the Worker reads the live
   site: a project id it has not seen before in assets/js/reels-data.js, or a CV file whose
   contents changed, becomes one email to every follower. Berkay hears about it first and has
   an hour to send it at once or stop it. Every email carries an unfollow link, and
   unfollowing deletes the address.

   Settings are in wrangler.jsonc, the tables in schema.sql. Emails go out through Resend when
   the secret RESEND_API_KEY is set, otherwise through Cloudflare Email Sending (the EMAIL
   binding). */

const DAY = 86400000, HOUR = 3600000;
const SORRY = 'Something went wrong. Please try again in a moment.';
const CSS = 'body{margin:0;min-height:100vh;display:grid;place-items:center;background:#000;color:#f5f6fa;font:16px/1.5 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif}' +
  'main{width:min(400px,100% - 40px);padding:32px 0;text-align:center}' +
  '.av{display:inline-grid;place-items:center;width:64px;height:64px;border-radius:50%;background:linear-gradient(135deg,#4cc9ff,#a78bfa);font-weight:900;font-size:22px}' +
  'h1{margin:18px 0 8px;font-size:24px;line-height:1.2}p{margin:0 0 20px;color:rgba(245,246,250,.7)}form{display:grid;gap:10px;margin:0 0 16px}' +
  'button,.b{display:block;width:100%;box-sizing:border-box;padding:12px 16px;border:0;border-radius:10px;background:#0095f6;color:#fff;font:inherit;font-weight:700;text-decoration:none;cursor:pointer}' +
  'button.q{background:rgba(255,255,255,.14)}.l{color:#63b3ff}';

export default {
  async fetch(req, env) {
    try { return await route(req, env); }
    catch (e) { console.error('request failed', (e && e.stack) || e); return json(req, env, { error: SORRY }, 500); }
  },
  async scheduled(event, env, ctx) { ctx.waitUntil(tick(env, Date.now())); }
};

async function route(req, env) {
  const url = new URL(req.url), path = url.pathname.replace(/\/+$/, '') || '/', m = req.method;
  if (m === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req, env) });
  if (path === '/subscribe' && m === 'POST') return subscribe(req, env);
  if (path === '/status' && m === 'POST') return status(req, env);
  if (path === '/confirm' && (m === 'GET' || m === 'POST')) return confirm(req, env, url);
  if (path === '/unsubscribe' && (m === 'GET' || m === 'POST')) return unsubscribe(req, env, url);
  if (path === '/review' && (m === 'GET' || m === 'POST')) return review(req, env, url);
  if (path === '/' && m === 'GET') return Response.redirect(env.SITE_URL + '/', 302);
  return new Response('Not found', { status: 404 });
}

/* ---------- small things ---------- */
function num(v, dflt) { const n = parseInt(v, 10); return isNaN(n) ? dflt : n; }
function day(t) { return new Date(t).toISOString().slice(0, 10); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function plain(s) { return String(s == null ? '' : s).replace(/<[^>]+>/g, '').trim(); }
function hex(buf) { return Array.from(new Uint8Array(buf), function (b) { return (b + 256).toString(16).slice(1); }).join(''); }
function random() { return hex(crypto.getRandomValues(new Uint8Array(24))); }
function token(v) { return typeof v === 'string' && /^[0-9a-f]{48}$/.test(v) ? v : ''; }
async function sha(data) { return hex(await crypto.subtle.digest('SHA-256', typeof data === 'string' ? new TextEncoder().encode(data) : data)); }
function address(v) {
  v = String(v || '').trim().toLowerCase();
  return v.length <= 254 && /^[^\s@<>()\[\],;:"\\]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(v) ? v : '';
}
// the pages that may call this service: the site (and, in settings, a local copy of it)
function origins(env) { return String(env.ALLOWED_ORIGINS || env.SITE_URL).split(',').map(function (s) { return s.trim(); }); }
function cors(req, env) {
  const o = req.headers.get('Origin') || '', h = { Vary: 'Origin' };
  if (origins(env).indexOf(o) >= 0) {
    h['Access-Control-Allow-Origin'] = o; h['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
    h['Access-Control-Allow-Headers'] = 'Content-Type'; h['Access-Control-Max-Age'] = '86400';
  }
  return h;
}
function json(req, env, data, code) {
  const h = cors(req, env); h['Content-Type'] = 'application/json'; h['Cache-Control'] = 'no-store';
  return new Response(JSON.stringify(data), { status: code || 200, headers: h });
}
// what a page sent (never more than a few hundred bytes)
async function input(req) {
  try { const t = await req.text(); return (t.length < 2000 && JSON.parse(t)) || {}; } catch (e) { return {}; }
}
async function get(env, k, dflt) {
  const r = await env.DB.prepare('SELECT v FROM kv WHERE k = ?1').bind(k).first();
  return r ? JSON.parse(r.v) : dflt;
}
function put(env, k, v) {
  return env.DB.prepare('INSERT INTO kv (k, v) VALUES (?1, ?2) ON CONFLICT (k) DO UPDATE SET v = excluded.v').bind(k, JSON.stringify(v)).run();
}
// emails sent today (the email service allows only so many a day)
function count(env, t, n) {
  return env.DB.prepare('INSERT INTO kv (k, v) VALUES (?1, ?2) ON CONFLICT (k) DO UPDATE SET v = CAST(v AS INTEGER) + excluded.v').bind('sent:' + day(t), String(n)).run();
}
// Who is signing up: a hash of their IP address and a secret that changes every day, so it
// says no more than "the same visitor, today".
async function visitor(req, env, t) {
  const d = Math.floor(t / DAY);
  let salt = await get(env, 'salt', null);
  if (!salt || salt.day !== d) { salt = { day: d, v: random() }; await put(env, 'salt', salt); }
  return sha(salt.v + (req.headers.get('CF-Connecting-IP') || ''));
}

/* ---------- following and unfollowing ---------- */
async function subscribe(req, env) {
  if (origins(env).indexOf(req.headers.get('Origin') || '') < 0) return json(req, env, { error: 'Please follow from the portfolio itself.' }, 403);
  const b = await input(req), addr = address(b.email), t = Date.now(), db = env.DB;
  if (b.website) return json(req, env, { ok: true });   // (a field people never see: only bots fill it in)
  if (!addr) return json(req, env, { error: 'Please enter a valid email address.' }, 400);
  // limits: five tries an hour per visitor, and so many sign-ups and emails a day for the whole site
  const who = await visitor(req, env, t);
  const q = await db.batch([
    db.prepare('SELECT COUNT(*) AS n FROM hits WHERE ip = ?1 AND at > ?2').bind(who, t - HOUR),
    db.prepare('SELECT COUNT(*) AS n FROM hits WHERE at > ?1').bind(t - DAY),
    db.prepare('SELECT v FROM kv WHERE k = ?1').bind('sent:' + day(t)),
    db.prepare('SELECT * FROM followers WHERE email = ?1').bind(addr),
    db.prepare("SELECT v FROM kv WHERE k = 'state'")
  ]);
  if (q[0].results[0].n >= 5) return json(req, env, { error: 'That was a lot of tries. Please try again in an hour.' }, 429);
  if (q[1].results[0].n >= num(env.SIGNUPS_PER_DAY, 60) || num(q[2].results[0] && q[2].results[0].v, 0) >= num(env.DAILY_LIMIT, 90)) {
    return json(req, env, { error: 'Following is busy right now. Please try again tomorrow.' }, 429);
  }
  await db.prepare('INSERT INTO hits (ip, at) VALUES (?1, ?2)').bind(who, t).run();
  let f = q[3].results[0];
  const replyTo = (q[4].results[0] && JSON.parse(q[4].results[0].v).owner) || '';   // (answers go to Berkay)
  // Whatever state the address is in, the answer is the same, so nobody can find out here who follows.
  if (f && f.status === 'active') {
    if (t - f.mailed_at > DAY) {
      try {
        await send(env, addr, already(env, f), replyTo); await count(env, t, 1);
        await db.prepare('UPDATE followers SET mailed_at = ?1 WHERE id = ?2').bind(t, f.id).run();
      } catch (e) { console.error('reminder not sent', e && e.message); }
    }
    return json(req, env, { ok: true });
  }
  // (still waiting for the click: at most one email in ten minutes, and four in all)
  if (f && (t - f.mailed_at < 600000 || f.mails >= 4)) return json(req, env, { ok: true });
  if (!f) {
    await db.prepare('INSERT OR IGNORE INTO followers (email, token, created_at) VALUES (?1, ?2, ?3)').bind(addr, random(), t).run();
    f = await db.prepare('SELECT * FROM followers WHERE email = ?1').bind(addr).first();
  }
  try { await send(env, addr, welcome(env, f), replyTo); }
  catch (e) {
    console.error('confirmation not sent', e && e.message);
    return json(req, env, { error: 'The confirmation email could not be sent. Please try again in a moment.' }, 502);
  }
  await db.batch([
    db.prepare('UPDATE followers SET mailed_at = ?1, mails = mails + 1 WHERE id = ?2').bind(t, f.id),
    db.prepare('INSERT INTO kv (k, v) VALUES (?1, 1) ON CONFLICT (k) DO UPDATE SET v = CAST(v AS INTEGER) + 1').bind('sent:' + day(t))
  ]);
  return json(req, env, { ok: true });
}

// is this browser's follower still following? (it may have unfollowed from an email)
async function status(req, env) {
  const t = token((await input(req)).t);
  const f = t && await env.DB.prepare("SELECT id FROM followers WHERE token = ?1 AND status = 'active'").bind(t).first();
  return json(req, env, { following: !!f });
}

// The link in the first email. Opening it shows a page that confirms by itself; programs that
// only fetch the links in an email, to check them, confirm nothing.
async function confirm(req, env, url) {
  const t = token(url.searchParams.get('t')), db = env.DB;
  const f = t && await db.prepare('SELECT id, status FROM followers WHERE token = ?1').bind(t).first();
  if (!f) {
    return page(env, { title: 'This link has expired', text: 'A confirmation link works for 7 days. Follow again on my portfolio and I will send you a new one.',
      href: env.SITE_URL + '/', link: 'Open the portfolio' }, 410);
  }
  if (req.method === 'GET') {
    return page(env, { title: 'Confirm your email', text: 'One more step and you follow my portfolio.',
      post: '/confirm?t=' + t, buttons: [['yes', 'Confirm and follow']], auto: true });
  }
  if (f.status !== 'active') await db.prepare("UPDATE followers SET status = 'active', confirmed_at = ?1 WHERE id = ?2").bind(Date.now(), f.id).run();
  return Response.redirect(env.SITE_URL + '/?following=' + t, 303);
}

// The unfollow link in every email (GET: a page with one button), that button, the site's own
// Unfollow button (JSON) and a mail app's "unsubscribe" button (RFC 8058) all end here.
async function unsubscribe(req, env, url) {
  const isJson = (req.headers.get('Content-Type') || '').indexOf('application/json') >= 0;
  const t = token(url.searchParams.get('t')) || (isJson ? token((await input(req)).t) : '');
  const home = { href: env.SITE_URL + '/', link: 'Back to the portfolio' };
  if (req.method === 'GET') {
    if (!t || !(await env.DB.prepare('SELECT id FROM followers WHERE token = ?1').bind(t).first())) {
      return page(env, Object.assign({ title: 'You are not following', text: 'This link is for an address that gets no emails from my portfolio (any more). ' +
        'If one still arrives, reply to it and I will take you off by hand.' }, home), 404);
    }
    return page(env, { title: 'Unfollow?', text: 'You will get no more emails from my portfolio, and your address is deleted.',
      post: '/unsubscribe?t=' + t, buttons: [['yes', 'Unfollow']], href: env.SITE_URL + '/', link: 'Keep following' });
  }
  if (t) await env.DB.prepare('DELETE FROM followers WHERE token = ?1').bind(t).run();
  if (isJson) return json(req, env, { ok: true });
  return page(env, Object.assign({ title: 'You have unfollowed', text: 'Your address is deleted. You will get no more emails from my portfolio.' }, home));
}

/* ---------- what is new on the site ---------- */
// reels-data.js is JavaScript, not JSON, and a Worker cannot run it. This reads one of its
// plain literals (the REELS array, the PROFILE object): strings, numbers, arrays and objects.
function literal(src, start) {
  const m = start.exec(src);
  if (!m) throw new Error('not found');
  let i = m.index + m[0].length;
  function space() {
    for (;;) {
      const c = src[i];
      if (c === ' ' || c === '\n' || c === '\r' || c === '\t') i++;
      else if (c === '/' && src[i + 1] === '/') { i = src.indexOf('\n', i); if (i < 0) i = src.length; }
      else if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i) + 2; if (i < 2) throw new Error('comment'); }
      else return;
    }
  }
  function string() {
    const q = src[i++];
    let s = '';
    for (;;) {
      const c = src[i++];
      if (c === undefined) throw new Error('string');
      if (c === q) return s;
      if (c !== '\\') { s += c; continue; }
      const e = src[i++];
      if (e === 'u') { s += String.fromCharCode(parseInt(src.substr(i, 4), 16)); i += 4; }
      else s += e === 'n' ? '\n' : e === 't' ? '\t' : e;
    }
  }
  function value() {
    space();
    const c = src[i];
    if (c === '{') {
      const o = {};
      for (i++; ;) {
        space();
        if (src[i] === '}') { i++; return o; }
        let k;
        if (src[i] === '"' || src[i] === "'") k = string();
        else { const w = /^[A-Za-z_$][\w$]*/.exec(src.substr(i, 60)); if (!w) throw new Error('key'); k = w[0]; i += k.length; }
        space();
        if (src[i++] !== ':') throw new Error('colon');
        o[k] = value();
        space();
        if (src[i] === ',') i++;
      }
    }
    if (c === '[') {
      const a = [];
      for (i++; ;) {
        space();
        if (src[i] === ']') { i++; return a; }
        a.push(value());
        space();
        if (src[i] === ',') i++;
      }
    }
    if (c === '"' || c === "'") {
      let s = string();
      for (;;) {   // ('a' + 'b')
        space();
        if (src[i] !== '+') return s;
        i++; space();
        if (src[i] !== '"' && src[i] !== "'") throw new Error('expression');
        s += string();
      }
    }
    const w = /^(-?\d+(\.\d+)?|true|false|null)/.exec(src.substr(i, 40));
    if (!w) throw new Error('value');
    i += w[0].length;
    return JSON.parse(w[0]);
  }
  return value();
}
function readData(src) {
  let reels = [], profile = {};
  try { reels = literal(src, /\bREELS\s*=\s*(?=\[)/); } catch (e) { console.error('REELS not read', e.message); }
  try { profile = literal(src, /\bPROFILE\s*=\s*(?=\{)/); } catch (e) { console.error('PROFILE not read', e.message); }
  return {
    reels: (Array.isArray(reels) ? reels : []).filter(function (r) { return r && typeof r.id === 'string' && /^[\w-]+$/.test(r.id); })
      .map(function (r) { return { id: r.id, title: plain(r.title) || r.id, ctx: plain(r.ctx), pitch: plain(r.pitch) }; }),
    cv: typeof profile.cv === 'string' ? profile.cv : '',
    email: address(profile.email)
  };
}

// Every ten minutes: look at the site, send what is due, tidy up.
async function tick(env, t) {
  try { await watch(env, t); } catch (e) { console.error('watch failed', (e && e.stack) || e); }
  try { await drain(env, t); } catch (e) { console.error('drain failed', (e && e.stack) || e); }
  // sign-ups nobody confirmed within 7 days, yesterday's sign-up counts, old send counts
  await env.DB.batch([
    env.DB.prepare("DELETE FROM followers WHERE status = 'pending' AND created_at < ?1").bind(t - 7 * DAY),
    env.DB.prepare('DELETE FROM hits WHERE at < ?1').bind(t - DAY),
    env.DB.prepare("DELETE FROM kv WHERE k LIKE 'sent:%' AND k < ?1").bind('sent:' + day(t - 7 * DAY))
  ]);
}

/* What the Worker remembers about the site (one row, "state"):
   known: every project id it has ever seen; src: the data file as last read;
   owner: Berkay's address (PROFILE.email); cvPath: PROFILE.cv; cv: the CV followers know;
   pending: what is new and waits its hour (projects by id, and a CV), each with the key
   ("nonce") of its review page. */
async function watch(env, t) {
  const db = env.DB, raw = await db.prepare("SELECT v FROM kv WHERE k = 'state'").first();
  const st = raw ? JSON.parse(raw.v) : { known: null, src: {}, owner: '', cvPath: '', cv: null, broken: false, pending: { projects: {}, cv: null } };
  const first = !st.known, wait = num(env.SETTLE_MINUTES, 60) * 60000, news = [];

  // 1. the projects
  const res = await fetch(env.SITE_URL + '/assets/js/reels-data.js', { headers: st.src.etag ? { 'If-None-Match': st.src.etag } : {} });
  if (res.status !== 200 && res.status !== 304) throw new Error('reels-data.js: HTTP ' + res.status);
  const text = res.status === 200 ? await res.text() : '', hash = text ? await sha(text) : st.src.hash;
  if (hash !== st.src.hash) {
    const d = readData(text);
    if (!d.reels.length) {
      // Never act on a file that did not read right: say so once, and wait for a file that does.
      if (!st.broken && st.owner) news.push('broken');
      st.broken = true;
    } else {
      const ids = d.reels.map(function (r) { return r.id; });
      st.src = { etag: res.headers.get('ETag') || '', hash: hash };
      st.owner = d.email || st.owner; st.cvPath = d.cv; st.broken = false;
      if (first) st.known = ids;   // (the first look: everything that is there is known, and no email)
      const fresh = d.reels.filter(function (r) { return st.known.indexOf(r.id) < 0; });
      Object.keys(st.pending.projects).forEach(function (id) { if (ids.indexOf(id) < 0) delete st.pending.projects[id]; });
      fresh.forEach(function (r) {
        const p = st.pending.projects[r.id];
        if (p) { p.title = r.title; p.ctx = r.ctx; p.pitch = r.pitch; return; }
        // (more than two new projects at once looks like a mistake: those wait for Berkay's word)
        st.pending.projects[r.id] = { first: t, nonce: random(), hold: fresh.length > 2, title: r.title, ctx: r.ctx, pitch: r.pitch };
        news.push(r.id);
      });
    }
  }

  // 2. the CV: the file PROFILE.cv points to. New contents are a new CV; a new name alone is not.
  if (st.cvPath && st.known) {
    const cvUrl = new URL(st.cvPath, env.SITE_URL + '/').href;
    const r = await fetch(cvUrl, { headers: st.cv && st.cv.path === st.cvPath && st.cv.etag ? { 'If-None-Match': st.cv.etag } : {} });
    if (r.status === 304) st.pending.cv = null;
    else if (r.status === 200) {
      const h = await sha(await r.arrayBuffer()), now = { hash: h, etag: r.headers.get('ETag') || '', path: st.cvPath };
      if (first || (st.cv && st.cv.hash === h)) { st.cv = now; st.pending.cv = null; }
      else if (!st.pending.cv || st.pending.cv.hash !== h) {
        st.pending.cv = Object.assign(now, { first: t, nonce: random(), url: cvUrl });
        news.push('cv');
      }
    }
  }

  // 3. what has waited its hour goes to the followers
  for (const id of Object.keys(st.pending.projects)) {
    const p = st.pending.projects[id];
    if (p.hold || t - p.first < wait) continue;
    await announce(env, t, 'project', id, { subject: 'New project: ' + p.title, kicker: p.ctx, heading: p.title, text: p.pitch || 'There is a new project on my portfolio.',
      url: env.SITE_URL + '/#' + id, button: 'Watch the reel' });
    st.known.push(id); delete st.pending.projects[id];
  }
  const c = st.pending.cv;
  if (c && t - c.first >= wait) {
    await announce(env, t, 'cv', c.hash, { subject: 'My CV has an update', kicker: '', heading: 'A new CV', text: 'I have uploaded a new CV to my portfolio.',
      url: c.url, button: 'Download the CV' });
    st.cv = { hash: c.hash, etag: c.etag, path: c.path }; st.pending.cv = null;
  }

  // 4. remember (unless Berkay pressed a button on a review page meanwhile: then the next run starts from that)
  const next = JSON.stringify(st);
  if (!raw) await db.prepare("INSERT OR IGNORE INTO kv (k, v) VALUES ('state', ?1)").bind(next).run();
  else if (next !== raw.v) {
    const w = await db.prepare("UPDATE kv SET v = ?1 WHERE k = 'state' AND v = ?2").bind(next, raw.v).run();
    if (!w.meta.changes) return;
  }
  // 5. Berkay hears first
  for (const what of news) {
    if (!st.owner) break;
    if (what !== 'broken' && !(what === 'cv' ? st.pending.cv : st.pending.projects[what])) continue;   // (sent already: no wait is set)
    try { await send(env, st.owner, headsUp(env, st, what, wait)); } catch (e) { console.error('heads-up not sent', e && e.message); }
  }
}

// one email to every follower: written down once, then sent from the outbox a few at a time
async function announce(env, t, kind, key, body) {
  const a = await env.DB.prepare('INSERT OR IGNORE INTO announcements (kind, key, subject, body, created_at) VALUES (?1, ?2, ?3, ?4, ?5) RETURNING id')
    .bind(kind, key, body.subject, JSON.stringify(body), t).first();
  if (a) await env.DB.prepare("INSERT INTO outbox (announcement_id, follower_id) SELECT ?1, id FROM followers WHERE status = 'active'").bind(a.id).run();
}

async function drain(env, t) {
  const db = env.DB, room = Math.min(12, num(env.DAILY_LIMIT, 90) - num(await get(env, 'sent:' + day(t), 0), 0));
  if (room <= 0) return;
  const rows = (await db.prepare('SELECT o.id, f.email, f.token, a.body FROM outbox o JOIN followers f ON f.id = o.follower_id ' +
    'JOIN announcements a ON a.id = o.announcement_id ORDER BY o.id LIMIT ?1').bind(room).all()).results;
  if (!rows.length) return;
  const replyTo = (await get(env, 'state', {})).owner || '';
  let sent = 0;
  for (const r of rows) {
    if (sent) await new Promise(function (go) { setTimeout(go, 550); });   // (email services take only a few a second)
    try { await send(env, r.email, update(env, JSON.parse(r.body), r), replyTo); sent++; }
    catch (e) {
      console.error('update not sent', e && e.message);
      if (!e.permanent) break;   // (the email service is down or at its limit: the rest waits for the next run)
    }
    await db.prepare('DELETE FROM outbox WHERE id = ?1').bind(r.id).run();
  }
  if (sent) await count(env, t, sent);
}

// Berkay's page for one pending update: send it now, or don't send it.
async function review(req, env, url) {
  const n = token(url.searchParams.get('n')), db = env.DB;
  const raw = n && await db.prepare("SELECT v FROM kv WHERE k = 'state'").first();
  const st = raw ? JSON.parse(raw.v) : null;
  let it = null, id = '';
  if (st) {
    Object.keys(st.pending.projects).forEach(function (k) { if (st.pending.projects[k].nonce === n) { it = st.pending.projects[k]; id = k; } });
    if (st.pending.cv && st.pending.cv.nonce === n) it = st.pending.cv;
  }
  const home = { href: env.SITE_URL + '/', link: 'Open the portfolio' };
  if (!it) return page(env, Object.assign({ title: 'Nothing to decide here', text: 'This update was sent, stopped or taken off the site already.' }, home), 404);
  const what = id ? 'the project "' + it.title + '"' : 'the new CV';
  if (req.method === 'GET') {
    const left = Math.max(1, Math.ceil((it.first + num(env.SETTLE_MINUTES, 60) * 60000 - Date.now()) / 60000));
    return page(env, { title: 'Email your followers about ' + what + '?',
      text: it.hold ? 'It is on hold, because several new projects showed up at once. Nothing goes out until you say so.' : 'It goes out by itself in about ' + left + (left === 1 ? ' minute.' : ' minutes.'),
      post: '/review?n=' + n, buttons: [['send', 'Send it now'], ['skip', 'Don\'t send it']] });
  }
  const act = (await req.formData()).get('do');
  if (act === 'send') { it.first = 0; it.hold = false; }
  else if (act === 'skip' && id) { st.known.push(id); delete st.pending.projects[id]; }
  else if (act === 'skip') { st.cv = { hash: it.hash, etag: it.etag, path: it.path }; st.pending.cv = null; }
  else return new Response('Bad request', { status: 400 });
  const w = await db.prepare("UPDATE kv SET v = ?1 WHERE k = 'state' AND v = ?2").bind(JSON.stringify(st), raw.v).run();
  if (!w.meta.changes) return page(env, { title: 'Please try once more', text: 'The site was being checked at that very moment.', href: '/review?n=' + n, link: 'Back' }, 409);
  return page(env, Object.assign(act === 'send' ? { title: 'It is on its way', text: 'Your followers get the email about ' + what + ' within ten minutes.' }
    : { title: 'Stopped', text: 'No email goes out about ' + what + '.' }, home));
}

/* ---------- emails and pages ---------- */
async function send(env, to, m, replyTo) {
  if (env.RESEND_API_KEY) {
    const r = await fetch((env.RESEND_URL || 'https://api.resend.com') + '/emails', {
      method: 'POST', headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json', 'User-Agent': 'portfolio-follow' },
      body: JSON.stringify({ from: env.FROM_NAME + ' <' + env.FROM_EMAIL + '>', to: [to], reply_to: replyTo || undefined, subject: m.subject, text: m.text, html: m.html, headers: m.headers })
    });
    if (r.ok) return;
    const e = new Error('Resend answered ' + r.status + ': ' + (await r.text()).slice(0, 200));
    e.permanent = r.status === 400 || r.status === 422;   // (this address, or this email, will never go through)
    throw e;
  }
  if (env.EMAIL) {
    const msg = { from: { email: env.FROM_EMAIL, name: env.FROM_NAME }, to: to, subject: m.subject, text: m.text, html: m.html };
    if (replyTo) msg.replyTo = replyTo;
    if (m.headers) msg.headers = m.headers;
    try { await env.EMAIL.send(msg); }
    catch (e) { e.permanent = /^E_(VALIDATION_ERROR|RECIPIENT_SUPPRESSED|DELIVERY_FAILED)$/.test(e.code || ''); throw e; }
    return;
  }
  throw new Error('no email service is set up: add RESEND_API_KEY or the EMAIL binding');
}

// An email as plain text and as simple HTML that reads well in any mail app.
// o: { subject, kicker, heading, text, url, button, foot, unfollow }
function letter(env, o) {
  const site = env.SITE_URL.replace(/^https?:\/\//, '');
  const m = {
    subject: o.subject,
    text: (o.kicker ? o.kicker + '\n' : '') + o.heading + '\n\n' + o.text + '\n\n' + o.button + ': ' + o.url + '\n\n-- \n' + o.foot +
      (o.unfollow ? '\nUnfollow: ' + o.unfollow : '') + '\n' + env.FROM_NAME + ' · ' + site + '\n',
    html: '<!doctype html><html lang="en"><body style="margin:0;padding:24px 16px;background:#f4f5f7;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#111318">' +
      '<div style="max-width:520px;margin:0 auto;padding:28px 24px;background:#ffffff;border-radius:14px">' +
      (o.kicker ? '<p style="margin:0 0 6px;font-size:13px;letter-spacing:.04em;text-transform:uppercase;color:#6b7280">' + esc(o.kicker) + '</p>' : '') +
      '<h1 style="margin:0 0 12px;font-size:24px;line-height:1.2">' + esc(o.heading) + '</h1>' +
      '<p style="margin:0 0 22px;font-size:16px;line-height:1.5">' + esc(o.text) + '</p>' +
      '<p style="margin:0 0 26px"><a href="' + esc(o.url) + '" style="display:inline-block;padding:12px 20px;border-radius:10px;background:#0095f6;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none">' + esc(o.button) + '</a></p>' +
      '<p style="margin:0;padding-top:16px;border-top:1px solid #e5e7eb;font-size:13px;line-height:1.5;color:#6b7280">' + esc(o.foot) +
      (o.unfollow ? ' <a href="' + esc(o.unfollow) + '" style="color:#6b7280">Unfollow</a>' : '') +
      '<br>' + esc(env.FROM_NAME) + ' · <a href="' + esc(env.SITE_URL) + '/" style="color:#6b7280">' + esc(site) + '</a></p></div></body></html>'
  };
  if (o.unfollow) m.headers = { 'List-Unsubscribe': '<' + o.unfollow + '>', 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' };
  return m;
}
function unfollowUrl(env, f) { return env.SELF_URL + '/unsubscribe?t=' + f.token; }
function welcome(env, f) {
  return letter(env, { subject: 'Confirm your email to follow ' + env.FROM_NAME, heading: 'One click and you follow my portfolio',
    text: 'You asked for an email when I add a project to my portfolio or upload a new CV. Confirm your address and you get exactly those, nothing else.',
    url: env.SELF_URL + '/confirm?t=' + f.token, button: 'Confirm and follow',
    foot: 'Not you? Then ignore this email. Without the click you get nothing more, and the address is deleted after 7 days.' });
}
function already(env, f) {
  return letter(env, { subject: 'You already follow ' + env.FROM_NAME, heading: 'You are already following',
    text: 'Your address was entered on my portfolio again. You follow it already, so there is nothing to do.',
    url: env.SITE_URL + '/', button: 'Open the portfolio', foot: 'You get this email because you follow my portfolio.', unfollow: unfollowUrl(env, f) });
}
function update(env, body, f) {
  return letter(env, Object.assign({}, body, { foot: 'You get this email because you follow my portfolio.', unfollow: unfollowUrl(env, f) }));
}
function headsUp(env, st, what, wait) {
  const foot = 'Only you get this email. It comes from the Follow button on your portfolio.';
  if (what === 'broken') {
    return letter(env, { subject: 'Follower emails are paused: the project list cannot be read', heading: 'I cannot read the project list',
      text: 'assets/js/reels-data.js changed and its REELS list no longer reads as plain data, so new projects are not noticed. Emails start again by themselves once it reads right.',
      url: env.SITE_URL + '/', button: 'Open the portfolio', foot: foot });
  }
  const p = what === 'cv' ? st.pending.cv : st.pending.projects[what], name = what === 'cv' ? 'your new CV' : 'the project "' + p.title + '"';
  const mins = Math.round(wait / 60000);
  return letter(env, { subject: (p.hold ? 'On hold: ' : 'Going out soon: ') + 'an email to your followers about ' + name, heading: 'I noticed ' + name,
    text: p.hold ? 'More than two new projects showed up at once, which looks like a mistake, so no email goes to your followers until you say so.'
      : 'Your followers get an email about it in ' + mins + ' minutes. You can send it at once, or stop it.',
    url: env.SELF_URL + '/review?n=' + p.nonce, button: p.hold ? 'Send it or drop it' : 'Send it now or stop it', foot: foot });
}

// A page of this service: a title, a line, and a button or a link.
// o: { title, text, post, buttons: [[value, label]], href, link, auto }
function page(env, o, code) {
  const nonce = random().slice(0, 16), name = env.FROM_NAME;
  let act = '';
  if (o.post) {
    act += '<form method="post" action="' + esc(o.post) + '">' + o.buttons.map(function (b, i) {
      return '<button' + (i ? ' class="q"' : '') + ' name="do" value="' + esc(b[0]) + '">' + esc(b[1]) + '</button>';
    }).join('') + '</form>';
  }
  if (o.href) act += '<p><a class="' + (o.post ? 'l' : 'b') + '" href="' + esc(o.href) + '">' + esc(o.link) + '</a></p>';
  if (o.auto) act += '<script nonce="' + nonce + '">document.forms[0].submit()</script>';
  const html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<title>' + esc(o.title) + ' · ' + esc(name) + '</title><style>' + CSS + '</style></head><body><main>' +
    '<span class="av">' + esc(name.split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 2)) + '</span>' +
    '<h1>' + esc(o.title) + '</h1><p>' + esc(o.text) + '</p>' + act + '</main></body></html>';
  return new Response(html, { status: code || 200, headers: {
    'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex', 'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-" + nonce + "'; form-action 'self' " + new URL(env.SITE_URL).origin + "; base-uri 'none'; frame-ancestors 'none'"
  } });
}
