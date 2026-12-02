-- Views, likes and comments for the reels (berkayozdemr.github.io/me).
-- Paste all of this into Supabase: SQL Editor -> New query -> Run. Running it again is safe.
--
-- How it is protected: visitors use the public "anon" key, which can do nothing with the
-- tables directly. Everything goes through the functions below, which check every view, like
-- and comment (known reel, length, no links, a short word list, rate limits) before saving it.
--
-- Moderation: delete a comment's row in Table Editor -> comments, or open the site once with
-- ?owner=<your key> (the key is printed at the end of this script) to get a delete button on
-- every comment, and an "Author" badge on your own.

create extension if not exists pgcrypto;

create table if not exists public.likes (
  reel text not null,
  visitor uuid not null,
  created_at timestamptz not null default now(),
  primary key (reel, visitor)
);

create table if not exists public.comments (
  id bigint generated always as identity primary key,
  reel text not null,
  visitor uuid not null,
  name text not null,
  body text not null,
  is_owner boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists comments_reel_idx on public.comments (reel, created_at desc);
create index if not exists comments_visitor_idx on public.comments (visitor, created_at desc);

-- One row per view: a visitor watched a reel for two seconds.
create table if not exists public.views (
  id bigint generated always as identity primary key,
  reel text not null,
  visitor uuid not null,
  created_at timestamptz not null default now()
);
create index if not exists views_reel_idx on public.views (reel);
create index if not exists views_visitor_idx on public.views (visitor, reel, created_at desc);
create index if not exists views_time_idx on public.views (created_at);

-- The owner's key (one row). Kept in a table nobody but these functions can read.
create table if not exists public.owner_key (
  id boolean primary key default true check (id),
  key text not null
);
insert into public.owner_key (key) values (encode(gen_random_bytes(18), 'hex')) on conflict (id) do nothing;

alter table public.likes enable row level security;
alter table public.comments enable row level security;
alter table public.owner_key enable row level security;
alter table public.views enable row level security;
revoke all on public.likes, public.comments, public.owner_key, public.views from anon, authenticated;

-- The reels that exist (likes and comments for anything else are refused).
create or replace function public.reel_ok(p_reel text) returns boolean
language sql immutable as $$
  select p_reel = any (array['intro','xsta','jobscanner','hotelops','logistics','support','fleet',
    'assistants','sitevisit','icontact','turkic','bricktrack','kg','contact'])
$$;

create or replace function public.is_owner(p_key text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(p_key, '') <> '' and exists (select 1 from owner_key where key = p_key)
$$;

-- Views, likes, comments and whether this visitor liked it, for every reel.
-- (dropped first, because running this again must be able to change what it returns)
drop function if exists public.reel_stats(uuid);
create function public.reel_stats(p_visitor uuid)
returns table (reel text, likes bigint, comments bigint, liked boolean, views bigint)
language sql stable security definer set search_path = public as $$
  with r as (select unnest(array['intro','xsta','jobscanner','hotelops','logistics','support','fleet',
    'assistants','sitevisit','icontact','turkic','bricktrack','kg','contact']) as reel)
  select r.reel,
    (select count(*) from likes l where l.reel = r.reel),
    (select count(*) from comments c where c.reel = r.reel),
    exists (select 1 from likes l where l.reel = r.reel and l.visitor = p_visitor),
    (select count(*) from views v where v.reel = r.reel)
  from r
$$;

-- A view. The same visitor watching the same reel again within 30 minutes (it loops, or they
-- scroll back) counts once; at most 60 views an hour per visitor and 5,000 for the whole site.
create or replace function public.add_view(p_reel text, p_visitor uuid)
returns bigint
language plpgsql security definer set search_path = public as $$
begin
  if not reel_ok(p_reel) or p_visitor is null then raise exception 'unknown reel'; end if;
  if not exists (select 1 from views where visitor = p_visitor and reel = p_reel and created_at > now() - interval '30 minutes')
    and (select count(*) from views where visitor = p_visitor and created_at > now() - interval '1 hour') < 60
    and (select count(*) from views where created_at > now() - interval '1 hour') < 5000 then
    insert into views (reel, visitor) values (p_reel, p_visitor);
  end if;
  return (select count(*) from views where reel = p_reel);
end $$;

create or replace function public.set_like(p_reel text, p_visitor uuid, p_on boolean)
returns bigint
language plpgsql security definer set search_path = public as $$
begin
  if not reel_ok(p_reel) or p_visitor is null then raise exception 'unknown reel'; end if;
  if p_on then
    -- (a flood guard: a visitor can like at most 60 times an hour)
    if (select count(*) from likes where visitor = p_visitor and created_at > now() - interval '1 hour') >= 60 then
      raise exception 'slow down';
    end if;
    insert into likes (reel, visitor) values (p_reel, p_visitor) on conflict do nothing;
  else
    delete from likes where reel = p_reel and visitor = p_visitor;
  end if;
  return (select count(*) from likes where reel = p_reel);
end $$;

-- Newest first, 50 at a time (p_before: the id of the last one already shown).
create or replace function public.get_comments(p_reel text, p_before bigint default null)
returns table (id bigint, name text, body text, is_owner boolean, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select id, name, body, is_owner, created_at from comments
  where reel = p_reel and (p_before is null or id < p_before)
  order by id desc limit 50
$$;

create or replace function public.add_comment(p_reel text, p_visitor uuid, p_name text, p_body text, p_owner_key text default null)
returns table (id bigint, name text, body text, is_owner boolean, created_at timestamptz)
language plpgsql security definer set search_path = public as $$
declare
  n text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  b text := btrim(regexp_replace(coalesce(p_body, ''), '[ \t]+', ' ', 'g'));
  own boolean := is_owner(p_owner_key);
  low text;
begin
  if not reel_ok(p_reel) or p_visitor is null then raise exception 'unknown reel'; end if;
  if char_length(n) < 2 or char_length(n) > 40 then raise exception 'Please use a name of 2 to 40 characters.'; end if;
  if char_length(b) < 1 or char_length(b) > 500 then raise exception 'Comments can be up to 500 characters.'; end if;
  b := regexp_replace(b, '\n{3,}', E'\n\n', 'g');
  if not own then
    low := lower(n || ' ' || b);
    -- links and contact spam
    if low ~ '(https?://|www\.|\m[a-z0-9-]+\.(com|net|org|io|ru|xyz|top|info|biz|link|click|shop|site|online|ly|me)\M|t\.me/|@[a-z0-9_]{4,}\.)' then
      raise exception 'Links are not allowed in comments.';
    end if;
    -- a short list of spam and abuse words (English and Turkish)
    if low ~ '(viagra|cialis|casino|bahis|bet365|porn|onlyfans|xxx|crypto ?giveaway|forex|escort|bitcoin|seo service|backlink|amk|aq\M|siktir|sikerim|orospu|yarrak|pi[cç]\M|ananı|fuck|shit|cunt|nigg|whore|bitch)' then
      raise exception 'Please keep it friendly.';
    end if;
    if b ~ '(.)\1{11,}' then raise exception 'That looks like spam.'; end if;
    -- impersonation: only the owner can post as Berkay
    if lower(n) ~ '(berkay|özdemir|ozdemir)' then raise exception 'Please pick another name.'; end if;
    -- rate limits: one comment per 20 seconds and 8 an hour per visitor, 60 an hour for the whole site
    if exists (select 1 from comments c where c.visitor = p_visitor and c.created_at > now() - interval '20 seconds') then
      raise exception 'You are commenting fast. Try again in a few seconds.';
    end if;
    if (select count(*) from comments c where c.visitor = p_visitor and c.created_at > now() - interval '1 hour') >= 8 then
      raise exception 'That is a lot of comments. Try again later.';
    end if;
    if (select count(*) from comments c where c.created_at > now() - interval '1 hour') >= 60 then
      raise exception 'Comments are busy right now. Try again later.';
    end if;
    if exists (select 1 from comments c where c.visitor = p_visitor and lower(c.body) = lower(b) and c.created_at > now() - interval '1 day') then
      raise exception 'You already posted that.';
    end if;
  end if;
  return query insert into comments as c (reel, visitor, name, body, is_owner)
    values (p_reel, p_visitor, n, b, own)
    returning c.id, c.name, c.body, c.is_owner, c.created_at;
end $$;

create or replace function public.delete_comment(p_id bigint, p_owner_key text)
returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not is_owner(p_owner_key) then raise exception 'not allowed'; end if;
  delete from comments where id = p_id;
  return found;
end $$;

-- Only these functions are open to visitors.
revoke all on function public.is_owner(text) from public, anon, authenticated;
grant execute on function public.reel_stats(uuid) to anon, authenticated;
grant execute on function public.set_like(text, uuid, boolean) to anon, authenticated;
grant execute on function public.add_view(text, uuid) to anon, authenticated;
grant execute on function public.get_comments(text, bigint) to anon, authenticated;
grant execute on function public.add_comment(text, uuid, text, text, text) to anon, authenticated;
grant execute on function public.delete_comment(bigint, text) to anon, authenticated;

-- Your owner key: open https://berkayozdemr.github.io/me/?owner=<key> once on each device you
-- moderate from. Keep it to yourself.
select key as your_owner_key from public.owner_key;
