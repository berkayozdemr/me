# berkayozdemr.github.io/me

Personal CV and portfolio site of Berkay Özdemir. Live at https://berkayozdemr.github.io/me/

Plain HTML and CSS, no build step. GitHub Pages serves `main` from the repo root, so every push to `main` goes live in about a minute.

## Layout
- `index.html`: all content. Header with an "At a glance" panel for recruiters, a filterable projects grid, project case studies, then the CV sections (professional experience, education, skills, languages) in the CV's wording, and contact.
- Project case studies are `<article class="case" id="p-...">` blocks in the `#case-studies` section. Any link to `#p-...` opens that case study in a dialog (with previous/next), and the URL can be shared to open it directly. Without JavaScript the links scroll to the articles instead. To add a project: add a card to `#project-grid` (its `data-tags` drive the filter chips: `ai`, `fullstack`, `open`, `uni`) and a matching case-study article.
- `assets/style.css`: styles. Light and dark themes, phone layout, the case-study dialog, and a print stylesheet (prints the CV sections and case studies, not the cards).
- `assets/cv.pdf`: the downloadable CV. To update it, replace this file (keep the name).
- `assets/fonts/`: Carlito, an open-source font metric-compatible with Calibri (the CV's font), licensed under the SIL Open Font License (`OFL.txt`). Visitors who have Calibri installed use it directly and download nothing.
