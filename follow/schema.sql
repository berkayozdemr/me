-- The tables of the follow service (a Cloudflare D1 database). Running this again is safe.

-- One row per address. 'pending' until the link in the confirmation email is opened, then
-- 'active'. Unfollowing deletes the row; a pending row is deleted after 7 days.
CREATE TABLE IF NOT EXISTS followers (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending',
  token TEXT NOT NULL UNIQUE,              -- the key in this follower's confirm and unfollow links
  created_at INTEGER NOT NULL,             -- when they signed up (milliseconds)
  confirmed_at INTEGER,                    -- when they confirmed
  mailed_at INTEGER NOT NULL DEFAULT 0,    -- the last confirmation (or "you already follow") email
  mails INTEGER NOT NULL DEFAULT 0         -- confirmation emails sent so far
);

-- One row per email to all followers: a new project (key: its id) or a new CV (key: the
-- file's hash). The same project or the same file is never announced twice.
CREATE TABLE IF NOT EXISTS announcements (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL,
  key TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE (kind, key)
);

-- Who still has to get which announcement. A row goes when its email is sent.
CREATE TABLE IF NOT EXISTS outbox (
  id INTEGER PRIMARY KEY,
  announcement_id INTEGER NOT NULL REFERENCES announcements (id) ON DELETE CASCADE,
  follower_id INTEGER NOT NULL REFERENCES followers (id) ON DELETE CASCADE
);

-- Sign-up tries of the last day, for the rate limits (ip: a salted hash, never the address itself).
CREATE TABLE IF NOT EXISTS hits (ip TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS hits_at ON hits (at);

-- Small things the service remembers: what it last saw on the site ('state'), the day's
-- salt ('salt') and the emails sent per day ('sent:2026-12-25').
CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL);
