# berkayozdemr.github.io/me

Personal CV and portfolio site of Berkay Özdemir. Live at https://berkayozdemr.github.io/me/

Plain HTML, CSS and JavaScript, no libraries and no build step. GitHub Pages serves `main` from the repo root, so every push to `main` goes live in about a minute.

## How the page works
The page plays like a short commercial. A WebGL particle swarm sits behind the content and morphs into a new shape for each scene as you scroll: your name in the opening trailer, a ring for the numbers, then one shape per project (a 196-room hotel, a globe with shipping routes, "98%", a neural network, a house with solar panels, an eye, a git tree, a brick, a knowledge graph), and "LET'S TALK" at the end.

- `index.html`: all content. Scenes are `<section class="scene" data-shape="..." data-place="top|side|center" data-c1="#..." data-c2="#...">`. `data-shape` is a built-in shape name from `assets/cinema.js` or `text:ANY TEXT`. The CV sections (experience, education, skills, languages) keep the CV's wording.
- Project case studies are `<article class="case" id="p-...">` blocks in `#case-studies`. Any link to `#p-...` opens that case study in a dialog (previous/next, arrow keys), and a URL such as `/me/#p-fleet` opens it directly. Without JavaScript the links scroll to the articles instead.
- To add a project: copy a `<section class="scene spot">` block (pick a shape and colours) and add a matching case-study article and a `.jump` link.
- `assets/cinema.js`: the particle engine (WebGL, ~9,000 particles on desktop, ~3,600 on phones).
- `assets/site.js`: the opening trailer, reveal-on-scroll, counters, chapter display, case-study dialog, copy-email.
- `assets/style.css`: styles, phone layout, reduced-motion and print rules.
- `assets/cv.pdf`: the downloadable CV. To update it, replace this file (keep the name).

## Fallbacks
- Visitors with "reduce motion" switched on get the same shapes, standing still, and no trailer.
- Without WebGL the name is shown as normal text and everything else works.
- Without JavaScript all content, including the case studies, is plain readable HTML.
- Printing gives the CV: header, experience, education, skills and the case studies, without the animation.

`assets/fonts/` holds Carlito (SIL Open Font License, `OFL.txt`), used by the earlier design; the current design uses each device's system font.
