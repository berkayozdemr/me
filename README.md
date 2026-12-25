# berkayoezdemir.com

Berkay Özdemir, AI engineer: thirteen projects as a feed of short Reels. Swipe or scroll to the next project, double-tap to like, and leave a comment. Live at https://berkayoezdemir.com/

Plain HTML, CSS and JavaScript with no build step. GitHub Pages serves `main` from the repo root, so every push to `main` goes live in about a minute. Views, likes and comments are kept in a free Supabase project.

## Domain
- The site is on GitHub Pages under its own domain, `berkayoezdemir.com`. The `CNAME` file in the repo root is what tells GitHub Pages the domain, so keep it. The old address, `berkayozdemr.github.io/me/`, redirects to the domain.
- DNS is at Cloudflare. The records, all set to **DNS only** (grey cloud), so that GitHub can issue and renew the HTTPS certificate:
  - `A` records for `@`: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
  - `AAAA` records for `@` (optional): `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`
  - `CNAME` record for `www`: `berkayozdemr.github.io` (GitHub then redirects `www` to the bare domain)
- Guest names, likes and the owner key are kept per address in each browser, so on a new address a visitor starts as a new guest, and the owner key has to be opened once more on each device.

## How it works
- **The feed.** One upright reel per project, snapping into place as you swipe, scroll, use the arrow keys or the arrows beside the feed. The first reel is the profile (name, "AI Engineer · 7+ years", what I build), the last one is contact. On a phone the feed fills the screen; on a wide screen it sits in the middle, with the profile and a grid of the projects on the left and the project's details and comments on the right.
- **The reels are drawn live, not video files.** Up to ~50,000 particles (WebGL2) and the captions over them are worked out from the reel's clock, so a reel can be paused, scrubbed and looped like a video, stays sharp on any screen and weighs almost nothing. Each project reel runs 44 to 56 seconds on the 100 BPM score, and every cut lands on a beat:
  1. **Hook:** the particles burst into a big word or number (`15`, `196`, `98.3%`) and a one-line hook comes in.
  2. **Title:** they fly into the project's shape (a phone playing a Reel, a radar, a hotel, a globe, a support board, a network, a house, an eye, a git tree, bricks, a knowledge graph); its name, context and one sentence.
  3. **My role.**
  4. **Figures,** one big number at a time, counting up, each with a kick of light and a shockwave through the particles.
  5. **Built with:** the stack, one name per beat.
  6. **How it works:** the shape redraws itself as the project's pipeline; its four steps light up one at a time with a keyword and a short line, and the nodes get their names.
  7. **Outro:** the figures that came of it, and a nudge to like, comment or swipe on.
- **A reel can also be a video file.** AIDE's is: its 55-second film plays in the middle of the reel, with the film's own colours as a glow behind it, and on a phone the like, comment and share buttons sit in a row under it, so nothing covers the picture. It pauses, scrubs, loops and counts views like the other reels. The video file has no sound of its own and is always muted, so every browser lets it start by itself; its sound is a separate file that plays through the same sound system as the score, and follows the video. Site Visit Copilot's reel is a film too, the one made for the hackathon's jury: it is wide and silent, so it sits in the middle of the reel and the score plays under it. Icontact's is a silent film as well, 52.8 seconds long and cut on the score's beat (100 BPM). If a browser refuses to start the video (a phone in low power mode does), the reel shows a play button, and one tap starts it.
- **Controls:** tap to pause, hold to pause while holding (the captions hide), double-tap to like, drag the line at the bottom to scrub. Keys: ↑ ↓ (or J K) next and previous reel, Space pause, ← → 3 seconds back and forward, L like, C comments, M sound, Esc close.
- **CV.** The CV button in the profile (next to "Email me"), on the contact reel and in the profile's details downloads `assets/cv.pdf`, saved as `Berkay-Ozdemir-CV.pdf`. On a phone, swiping right on a reel does the same.
- **No sign-in, no welcome card.** The first reel starts playing at once, silently; the first tap anywhere (or the "Tap for sound" hint, or the sound button) turns the music on, because browsers only play sound after one. That first tap on a reel doesn't pause it.
- **Guests.** On the first visit everyone gets a guest name ("Curious Falcon 42") and an id, kept in their browser. The small **Your name** button at the top (just an icon on narrow phones) lets them use their real name instead, whenever they like; so does "change name" under the comment box.
- **Views.** Two seconds of a reel playing is a view. The same visitor watching the same reel again within 30 minutes counts once, and automated browsers don't count. The profile grid shows each project's views, like Instagram's Reels tab.
- **Music:** the score plays softly, and each reel starts it at its own section, on a downbeat. The sound button mutes it, and that is remembered.

## Views, likes and comments (Supabase)
- `assets/js/config.js` holds the project URL and its publishable key (and `followUrl`, see "Follow by email"). Both are public by design: the key can only call the functions in `supabase/setup.sql`, which check everything. Empty the key to keep views, likes and comments in each visitor's own browser instead.
- `supabase/setup.sql` creates the tables and the functions (paste it into Supabase's SQL editor and run it; running it again is safe, and is how you update it). Visitors cannot read or write the tables directly. Views are capped at 60 an hour per visitor and 5,000 an hour for the whole site. A comment is refused if it has a link, a word from a short list of spam and abuse words (English and Turkish), a long run of one character, the name "Berkay"/"Özdemir", or comes too fast (one per 20 seconds and 8 an hour per visitor, 60 an hour for the whole site). The same visitor can't post the same comment twice in a day.
- **Moderation:** comments go public at once. To remove one, delete its row in Supabase (Table Editor → `comments`), or open the site once with `?owner=<your key>` on the address (the key is printed at the end of `setup.sql`, and stays in the `owner_key` table): that device then shows a delete button on every comment, and your own comments get an "Author" badge. `?owner=off` forgets the key on that device.
- `?local` keeps views, likes and comments in the browser for one visit, for trying things out without touching the real data.
- Supabase can pause a free project after about a week without activity. If that ever happens, likes and comments stop loading until you restore it from the Supabase dashboard (nothing is lost).

## Follow by email
- **What visitors see.** A blue **Follow** button on the profile and a small one next to the handle on every reel. It asks for an email address and sends one email with a link; only after that link is confirmed is the address a follower (double opt-in). The button then reads "Following", and opens a box with **Unfollow**. Every email ends with an unfollow link, and unfollowing deletes the address. `privacy.html` says all of this to visitors: keep it in step when something here changes.
- **What followers get.** One email when a project is added, and one when a new CV is uploaded. Nothing has to be sent by hand: every ten minutes the service reads the live site. A project id in `REELS` (`assets/js/reels-data.js`) that it has not seen before is a new project; new contents in the file `PROFILE.cv` points to (`assets/cv.pdf`) are a new CV. Renaming the file, or changing a project that is already there, sends nothing.
- **Berkay hears first.** When it notices something, the service emails the address in `PROFILE.email`, with a link to a page with two buttons: **Send it now** and **Don't send it**. Without a press, followers get the email an hour later. Three or more new projects at once look like a mistake, so those are held until "Send it now" is pressed. If the `REELS` list can no longer be read, it says so once and waits.
- **Where it runs.** `follow/worker.js` is a Cloudflare Worker (`portfolio-follow`, at `follow.berkayoezdemir.com`) with a D1 database of the same name (`follow/schema.sql`: followers, what is still to be sent, and what it last saw on the site). Its settings are in `follow/wrangler.jsonc`: the sender address, at most 90 emails and 60 sign-ups a day, five sign-up tries an hour per visitor, the hour of waiting. The followers are in the `followers` table (Cloudflare dashboard → Storage & Databases → D1).
- **Sending.** Emails go out through Resend when the Worker has the secret `RESEND_API_KEY`, otherwise through Cloudflare Email Sending (a `send_email` binding named `EMAIL`, which reaches other people's addresses only on the Workers Paid plan). Without either, the Follow box answers that the confirmation email could not be sent.
- **Changing it.** Edit `follow/worker.js` and deploy it from `follow/` with `npx wrangler deploy` (put the database's id in `wrangler.jsonc` first; `npx wrangler d1 execute portfolio-follow --remote --file schema.sql` creates the tables). The Worker cannot run `reels-data.js`, it reads `REELS` and `PROFILE` as plain data: keep them to strings, numbers, arrays and objects.
- **Switching it off.** Empty `followUrl` in `assets/js/config.js`: the Follow buttons are gone, and "Email me" is the blue button again.

## Files
- `index.html`: the page: the profile, the feed (filled in by `reels.js`), the details and comments panel, the name box, and the projects as plain text for visitors without JavaScript.
- `assets/js/reels-data.js`: **all the words.** One entry per project, in feed order: the hook word and line, the title, context, sentence, role, figures, stack, the four steps of its pipeline, its links and its full case study (shown in the details panel). `FILM` says which shape draws each project and how it turns; `PIPE` draws its pipeline. `PROFILE` is the header, the first reel and the contact reel (set `cv` to a file path to show a CV button).
- `assets/js/reels.js`: the director: builds the reels, plans each reel's timeline (on the beat), drives the particles and the captions from the reel's clock, the feed, gestures, likes, comments, the profile and the panel.
- `assets/js/social.js`: guest names, views, likes and comments (Supabase, or this browser only).
- `assets/js/follow.js` and `assets/follow.css`: the Follow buttons and the box that asks for an email address. `follow/`: the service behind them (see "Follow by email"). `privacy.html`: the privacy note the box links to.
- `assets/js/sound.js`: the music and sound effects (Web Audio).
- `assets/js/shapes.js`: generates the particle shapes and the pipelines. `assets/js/engine.js`: the WebGL2 renderer (per-particle morphing on the GPU, pipelines that light up step by step, cursor and shockwave forces, depth of field, bloom, film grain).
- `assets/reels.css`: the styles (phone, tablet and wide screen; reduced motion).
- `assets/vendor/gsap.min.js`: GSAP 3.15.1 (the caption timelines).
- `assets/fonts/`: Archivo, variable weight and width, subset to Latin and Turkish (SIL Open Font License, `OFL.txt`).
- `assets/audio/`: the score and sound effects, made for this site with ElevenLabs, and `aide.mp3`, the sound of AIDE's film.
- `assets/video/aide.mp4`: AIDE's film, the picture only (from `site/video/aide.mp4` in the AIDE repository, not encoded again).
- `assets/video/sitevisit.mp4`: Site Visit Copilot's film, made for the jury of Big Berlin Hack, with the demo's address, a street address and phone numbers taken out. Its earlier drawn explainer is still in `assets/js/stories/sitevisit.js`: to bring it back, remove the project's `clip` and add that script to `index.html` again.
- `assets/video/icontact.mp4`: Icontact's film. The eyes in it are Berkay's own, cropped from a webcam recording and corrected by the app; the rendered eyes are from its training data, and the call picture is AI-made. Its earlier drawn explainer is still in `assets/js/stories/icontact.js`, and comes back the same way as Site Visit Copilot's.
- `assets/thumbs/`: a still from each film, for its tile in the profile grid (with a "Film" label) and for the cover its reel shows until the video starts. The drawn reels have their name there instead.
- `assets/og.jpg`: the preview image for shared links. `assets/cv.pdf`: the CV that every CV button downloads. To publish a new CV, replace this file and keep its name, so its address (`https://berkayoezdemir.com/assets/cv.pdf`) never changes.

## Adding a project
1. Add an entry to `REELS` in `assets/js/reels-data.js` (copy one). Its `id` must be one word.
2. Give it a shape in `FILM` (reuse one, or write a generator in `shapes.js` and add it to `GEN` in `reels.js`) and a pipeline in `PIPE` (its nodes' step numbers match the four steps).
3. Add the id to the two lists of reels in `supabase/setup.sql` (`reel_ok` and `reel_stats`) and run the script again in Supabase, so the new reel can get views, likes and comments.
4. The reel's timing is worked out from its content; nothing needs timing by hand.
5. The number of projects and their order are also written out by hand in a few places, so bring them in line: in `index.html` the two page descriptions, the number in the profile, the list in the structured data (`hasPart`) and the text version in `<noscript>`; the line "13 projects, one reel each." in the share image `assets/og.jpg`; and the `CASE 02` style labels in `assets/js/stories/<id>.js` (two per file), which follow a project's place in the feed.
6. Once it is live, followers get an email about it by themselves, an hour after Berkay gets a heads-up (see "Follow by email").

To show a video instead of a drawn reel, give the entry a `clip` and skip step 2: `clip: { src, audio, dur, w, h, thumb, sound }`, where `src` is the video without a sound track (`ffmpeg -i film.mp4 -an -c:v copy -movflags +faststart assets/video/<id>.mp4`), `audio` is its sound as a file of its own (leave it out for a silent film, and the score plays; `ffmpeg -i film.mp4 -vn -b:a 128k assets/audio/<id>.mp3`), `dur` its length in seconds, `w` and `h` its size, `thumb` a still from the film (`ffmpeg -ss 41 -i film.mp4 -frames:v 1 -vf crop=860:1147:18:203,scale=720:960 -q:v 3 assets/thumbs/<id>.jpg`: 3:4, cropped close enough to read at about 120 pixels wide, with nothing important in the bottom third, where the name goes), and `sound` the line next to the note at the bottom of the reel. The entry still needs its words, which the details panel and the text version show. Also add the project to the text version in `index.html` (inside `<noscript>`), to its counts and to its list for search engines.

## Fallbacks
- Without WebGL2 (or with `?lite` in the address) each reel shows its hook word as a still picture behind the captions; everything else works.
- With "reduce motion" switched on, the particles dissolve instead of flying, nothing shakes or flashes, and the captions fade in.
- Without JavaScript the page shows every project as plain text.
