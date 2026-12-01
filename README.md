# berkayozdemr.github.io/me

Berkay Özdemir, AI engineer: his projects, told as a short interactive film. Live at https://berkayozdemr.github.io/me/

Plain HTML, CSS and JavaScript with no build step. GitHub Pages serves `main` from the repo root, so every push to `main` goes live in about a minute.

## How the film works
The page is a stack of chapters: the title, eleven projects and an end card. The scroll position is the film's clock. Up to about 98,000 particles (WebGL2, drawn on the GPU) fly from one shape to the next as you scroll: the name, then a shape for each project (a phone playing a Reel for xsta, a radar that finds jobs for JobScanner, a 196-room hotel, a globe with shipping routes, "98%", a neural network, a house with solar panels, an eye, a git tree, a stack of bricks, a knowledge graph), and the "BÖ" mark at the end. Each chapter's text comes in with the shape and goes out with it.

- **The title** shows the name in particles, "7+ years · AI Engineer", and "I build ..." with a phrase that decodes into the next one (RAG pipelines, agentic workflows, LLM applications and more).
- **Now building:** xsta and JobScanner come first, marked "Now building".
- **Every project** says what it is, what my role was ("My role"), the figures, and its tech stack. In the film the stack orbits the project's shape: a ring draws itself, the names launch from the centre, decode as they fly out and flare as they land, then turn with the shape (dragging turns them too).
- **Watch:** "Explore" runs the reel by itself with sound, about 100 seconds. A riser builds and the first cut lands on the score's drop; after that every cut falls on a beat (a chapter and its glide last a whole number of beats of the 100 BPM score). The small play and sound buttons in the top bar pause it and mute it.
- **Move:** scroll, swipe, the arrow keys, Page Up/Down, Home/End, or the project index ("Projects").
- **Play with it:** move the mouse to stir the particles, click or tap for a shockwave, drag sideways to turn the shape. The eye follows the cursor.
- **Keys:** Space or K play and pause, M sound, F full screen, P the project index.
- Every project has a full case study that opens in a dialog ("Open case study", or any link to `#p-...`). A URL such as `/me/#p-fleet` opens it directly, and `/me/#fleet` starts the film at that chapter.

## Files
- `index.html`: all content. Each chapter is a `<section class="ch" id="..." style="--c1:...;--c2:...">` with its text in a `.frame`. The case studies are `<article class="case" id="p-...">` blocks in `#case-studies`.
- `assets/js/film.js`: the director. The `FILM` table says, for each chapter id, which shape the particles make, how they move into it (swirl, burst, warp or rise), where it sits on screen, how it turns, how long autoplay rests on it, and the shape of its stack's orbit. It also runs the intro, the scrubbed text animations, the orbiting tech stack, the title's rotating phrase, autoplay, the keyboard, sound cues and the frame-rate governor (fewer pixels first, then fewer particles).
- `assets/js/shapes.js`: generates the particle shapes (positions, plus a few per-particle values the shaders use for effects such as lit hotel windows, comets on shipping routes or the blinking eye).
- `assets/js/engine.js`: the WebGL2 renderer: per-particle morphing on the GPU, cursor and shockwave forces, depth of field, HDR bloom, an anamorphic streak, chromatic aberration, film grain and tone mapping.
- `assets/js/audio.js`: the soundtrack and effects (Web Audio). The recordings are downloaded after the intro and decoded when sound goes on. The score starts at the film's clock, opens up during transitions and is muffled while a case study is open.
- `assets/style.css`: styles, the phone layout, reduced motion and print.
- `assets/vendor/`: GSAP 3.15.1 and SplitText (GSAP's free standard license), Lenis 1.3.29 (MIT, smooth wheel scrolling on desktop).
- `assets/fonts/`: Archivo, variable weight and width, subset to Latin and Turkish (SIL Open Font License, `OFL.txt`).
- `assets/audio/`: the score and sound effects, made for this site with ElevenLabs (Eleven Music and Sound Effects). The score was lengthened for eleven projects by playing its two middle sections twice (cut on the bar line into the drop, with a 30 ms crossfade). If a file is missing, the site synthesises a stand-in.
- `assets/og.jpg`: the preview image for links shared on social media.
- `assets/cv.pdf`: the old CV. The page no longer links to it, but old links to it still work.

## Adding a project
1. Copy one project `<section class="ch">` in `index.html`, give it a new `id`, colours and text (including its `.ch-role` and its `.ch-stack` list, which becomes the orbit), and add a matching `<article class="case" id="p-...">` in `#case-studies`. Renumber the chapters (`01 / 11`).
2. Add the `id` to the `FILM` table in `assets/js/film.js`. Reuse a shape, or write a new generator in `shapes.js`, add it to `GEN`, and raise `layers` in `Engine.create` (one texture layer per shape; there are 14 now).
3. The score is about 128 seconds. If the reel gets longer than that, the music loops.

## Fallbacks
- With "reduce motion" switched on there is no intro, the shapes dissolve into each other instead of flying, and nothing shakes or flashes.
- Without WebGL2 (or with `?lite` in the URL) the chapters are a normal page that fades in as you scroll, and the case studies still open in dialogs.
- Without JavaScript everything, including the case studies, is plain readable HTML.
- Printing gives the text of every chapter and the case studies.
