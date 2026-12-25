/* reels-data.js: what the reels say. One entry per project, in feed order.
   word: the particle headline the reel opens on; hook: the first caption (<b> = stands out).
   kpis: [shown, count up to, prefix, suffix, label]; steps: the four steps of its pipeline
   (keyword, sentence); figs: figures that come with the last step. The rest is the
   project page (details panel). FILM and PIPE say how the particles draw it.
   clip: a project whose reel is a video file instead: { src, audio (its sound, as a file of
   its own; without one the score plays), dur (seconds), w, h, thumb (a still from the film,
   3:4, for its tile and its cover), sound (the line next to the note at the bottom, for a
   clip with its own sound) }. */
(function () {
  'use strict';
  var REELS = [
    {
      id: "aide",
      title: "AIDE",
      c1: "#9d6bff",
      c2: "#fad644",
      ctx: "Open-source IDE · 2026",
      tag: "",
      word: ["AIDE"],
      hook: "Stop waiting. <b>Watch your AI code.</b>",
      pitch: "A desktop app that shows each change your AI coding agent makes before it is made, and explains what it does and why.",
      role: "<b>My own product.</b> The idea and every product decision. The code and the video were made with Claude, at my direction.",
      kpis: [
        ["3", 3, "", "", "kinds of reader: new to coding, learning a new tech, keeping an eye on the AI"],
        ["3", 3, "", "", "languages: English, German and Turkish"],
        ["230+", 230, "", "+", "automated tests, run on Windows for every pull request"]
      ],
      stack: ["TypeScript", "Electron", "React", "Monaco", "Shiki", "Claude Code hooks", "Vitest"],
      how: "The screen next to your coding agent: every change waits for you.",
      steps: [
        ["Connect", "AIDE adds hooks to Claude Code. You keep prompting where you always do."],
        ["Hold", "Each change to a file is held, and shown before it is made."],
        ["Explain", "The code is typed out, and Hex, a pixel wizard, says what it does and why."],
        ["Next", "You press <b>Next</b>, and Claude Code goes on. Or you step in."]
      ],
      figs: [
        ["2", "systems: Mac and Windows"],
        ["0", "files of your project changed by AIDE itself"]
      ],
      links: [["Get AIDE", "https://ki-ide.com"], ["Code", "https://github.com/berkayozdemr/aide"]],
      note: "Open source",
      full: "AIDE: watch your AI code, and understand every step",
      meta: "My own product · 2026 · Open source (MIT)",
      about: "AIDE is a quiet desktop app for watching and learning what your AI coding agent does. You keep prompting in Claude Code as you do now, and AIDE is the screen next to it. It shows each change before it is made, typed out letter by letter, the way a person would write it. Next to the code stands Hex, a small pixel wizard, who says what the change does and why, and Claude Code waits until you press Next. When you have seen enough, you fast-forward one step or the rest of the request. AIDE itself never changes your project's files. It is free and open source, for Macs with Apple silicon and for Windows, at ki-ide.com.",
      more: [
        ["How it works", [
          "Connect adds hooks to Claude Code's settings. Each hook passes its event to AIDE over a private socket; on Windows, over a port that only this computer can reach, with a secret that is new at each start. When AIDE is closed, the hooks do nothing.",
          "Changes to files become steps, and each step is held. The finished text goes into the editor hidden and appears at the pace of someone typing, about 15 keys a second, so the colours are right from the first letter.",
          "Hex explains each step in a sentence or two: what it does, and why. Claude Code writes these notes itself, and is told who is reading.",
          "Three kinds of reader: new to coding (everyday words, and a short lesson for every new idea), learning a new tech (what is particular to it, next to what you know), and keeping an eye on the AI (a line each, and a yellow \"Check this\" for guesses, risks and things you didn't ask for).",
          "Next approves the change on screen. Fast-forward lets one step or the whole request go ahead, and a countdown can let each step go by itself after enough time to read it.",
          "Shell commands that can change the project's files are held too: a parser for shell and PowerShell reads each command, and holds the ones it can't judge.",
          "Select code in a step and ask about it. A copy of the conversation answers, and it can only read files.",
          "English, German and Turkish, in the app and in what Hex says. 230+ automated tests drive the real app, and GitHub runs them on Windows for every pull request."
        ]]
      ],
      fullStack: "TypeScript, Electron, React, Zustand, Monaco, Shiki, ripgrep, Claude Code hooks, Vite, Vitest, Playwright, GitHub Actions",
      caseNote: "Version 0.1.2, an early release. The video is a demo: the app in it is real, and Claude Code's side is scripted.",
      clip: { src: "assets/video/aide.mp4", audio: "assets/audio/aide.mp3", dur: 55, w: 1080, h: 1350, thumb: "assets/thumbs/aide.jpg", sound: "Original sound · AIDE" }
    },
    {
      id: "xsta",
      title: "xsta",
      c1: "#f472b6",
      c2: "#fb923c",
      ctx: "AI video studio · 2026",
      tag: "",
      word: ["AI", "REELS"],
      hook: "Funny posts in. <b>Voiced Reels</b> out.",
      pitch: "Turns the funniest posts on X into voiced, captioned Instagram Reels.",
      role: "<b>My own product, end to end.</b> Pipeline, AI, voices, video and the review bot.",
      kpis: [
        ["11", 11, "", "", "kinds of channel"],
        ["3", 3, "", "", "audiences: US, UK and Turkish"],
        ["1,100+", 1100, "", "+", "automated tests"]
      ],
      stack: ["Python", "Claude API", "Chatterbox TTS", "Remotion", "Wan 2.1", "Telegram Bot API", "Instagram API"],
      how: "An AI studio for Instagram Reels, with me in the loop.",
      steps: [
        ["Pick", "Claude picks the funniest posts and writes the script."],
        ["Voice", "A voice model reads it, on my own GPU."],
        ["Render", "Remotion builds the Reel. Wan 2.1 draws the acted scenes."],
        ["Publish", "I press Publish in Telegram. It posts at peak hours."]
      ],
      figs: [
        ["3,239", "viral posts in its corpus, sorted by Claude"],
        ["3", "kinds of video: text, voiced and acted"]
      ],
      links: [],
      note: "Private repo",
      full: "xsta: an AI studio for Instagram Reels",
      meta: "My own product · 2026 · Private repository",
      about: "xsta turns the funniest posts on X into voiced, captioned Instagram Reels. Every Instagram account is a channel with its own audience, language, voices, time zone and posting hours. One PC runs them all, and one Telegram chat is where I review every video before it goes out.",
      more: [
        ["How it works", [
          "A worker and a Telegram bot share one SQLite database. Every post becomes a job that moves through clear states, and a step that fails is retried, so stopping and starting is always safe.",
          "A corpus keeps every Turkish post on X with 5,000 likes or more, read in 20-minute slices, along with Ekşi Sözlük entries and the hits of rival pages. Claude sorts each post by kind, and every channel takes the best of its kind first, by likes, shares and replies.",
          "Claude picks the posts, judges their pictures with privacy rules, and writes a short script in the channel's own voice.",
          "A Chatterbox voice model reads the script on my GPU, and Remotion renders the Reel: the post as a card, the best replies, burned-in captions and music.",
          "For acted videos, Claude plans the characters and the shots, and Wan 2.1 draws them as 3D cartoon scenes.",
          "In Telegram I press Publish, Redo (with notes) or Skip. Approved videos go out in each audience's best hours through the official Instagram API, and an admin page shows every channel at a glance.",
          "Every video credits the author of the post it tells.",
          "Every step is stored to train a model later: what Claude picked and why, my reviews and the reasons for each skip, and each Reel's numbers after 1, 3, 7, 14 and 30 days. One video in six is a trial of a post Claude turned down, so the data can show when Claude was wrong."
        ]]
      ],
      fullStack: "Python, Claude API, twitterapi.io, Apify, Chatterbox TTS, PyTorch with CUDA, Remotion (React), Wan 2.1, Telegram Bot API, Instagram API, SQLite, Cloudflare Tunnel",
      caseNote: "Private repository: happy to show it running."
    },
    {
      id: "jobscanner",
      title: "JobScanner",
      c1: "#2dd4bf",
      c2: "#fde047",
      ctx: "AI job search · 2026",
      tag: "",
      word: ["15"],
      hook: "<b>200,000+</b> open jobs. <b>1</b> list, ranked for you.",
      pitch: "AI job search for students: 15 job boards in one place, ranked against your CV.",
      role: "<b>Founder and only engineer.</b> The corpus, the filters, the ranking, the AI and the price.",
      kpis: [
        ["200,000+", 200000, "", "+", "open jobs in its corpus"],
        ["15", 15, "", "", "job boards and hiring systems"],
        ["9,000+", 9000, "", "+", "automated tests"]
      ],
      stack: ["Python", "FastAPI", "Claude API", "Multilingual E5", "ONNX Runtime", "SQLite", "Chrome extension"],
      how: "AI job search for students, with a person in the loop.",
      steps: [
        ["Gather", "<b>15</b> job boards and hiring systems feed one corpus of <b>200,000+</b> jobs."],
        ["Filter", "Copies merged by meaning. Too old, too far or the wrong level: out."],
        ["Rank", "A local model ranks the rest against your CV, at no cost."],
        ["Tailor", "Claude tailors your CV and letter, every claim checked. You submit."]
      ],
      figs: [
        ["€9.90", "a month, against up to €50 for similar tools"],
        ["11", "countries with visa rules"]
      ],
      links: [],
      note: "Private repo",
      full: "JobScanner: AI job search with a person in the loop",
      meta: "Founder · 2026 · Private repository",
      about: "JobScanner is AI job search for students, and a much cheaper one. Instead of searching LinkedIn and job sites one by one, it brings 15 job boards and hiring systems into one corpus of 200,000+ open jobs, drops the ones that would filter you out, and ranks the rest against your CV. Claude then tailors your CV for each job and helps you answer the application form's questions. Nothing is sent on its own: you review every application and press submit. It is public, and a couple of students and friends use it.",
      more: [
        ["What I built", [
          "Adapters for 15 job boards and hiring systems (Greenhouse, Lever, Ashby, Workday, SmartRecruiters, Personio and more) that bring every opening into one job model. The poller also finds new companies in the links it reads.",
          "A corpus of 200,000+ open jobs from 10,000+ companies in SQLite, with copies merged by meaning: a multilingual E5 model on ONNX Runtime spots the same job twice.",
          "Filters for age, distance, level and language, and a visa gate with researched rules for 11 countries, so jobs that would filter you out never reach your list.",
          "A free matching stage: a local model reads your CV and every job. Two people's lists went from 96% the same to 10%.",
          "Claude, only when you ask: a CV tailored to the job, a cover letter, and help with the application form's questions. Every claim is checked against your CV, and a draft that fails is never shown.",
          "Costs kept low for students: ranking costs nothing, preparations are capped at 25 a person a month with a ceiling for the whole site each day, and it costs €9.90 a month where similar tools charge up to €50.",
          "A FastAPI web app, a CV studio, and a browser extension that keeps track of the applications a person sends, with 9,000+ automated tests."
        ]]
      ],
      fullStack: "Python 3.12, FastAPI, Jinja, SQLite, Claude API, OpenAI API, multilingual E5 on ONNX Runtime, pypdf, APScheduler, Caddy, Sentry, a Chrome extension",
      caseNote: "Private repository: happy to walk through it."
    },
    {
      id: "hotelops",
      title: "HotelOps",
      c1: "#fbbf24",
      c2: "#fb7185",
      ctx: "Smart hospitality · 2026",
      tag: "",
      word: ["196"],
      hook: "Hotels and hospitals. <b>One</b> platform for every room.",
      pitch: "A smart hospitality platform for hotels and hospitals: security, automation, observability and control in one place.",
      role: "<b>Founding engineer.</b> Product, architecture, code and deployment, end to end.",
      kpis: [
        ["3,642", 3642, "", "", "automated tests, passing in CI"],
        ["31", 31, "", "", "security findings from a review, every one fixed"],
        ["4", 4, "", "", "sites underway: 3 hotels in Riyadh and a hospital"]
      ],
      stack: ["TypeScript", "NestJS", "React", "PostgreSQL", "Prisma", "Docker", "Playwright"],
      how: "One platform that sees every room, and acts on what it sees.",
      steps: [
        ["Connect", "Oracle OPERA and many IoT vendors, each behind its own adapter."],
        ["Decide", "<b>10</b> rules with grace periods turn signals into alerts and tasks."],
        ["Act", "Each alert carries its fix. Every step goes on an audit trail."],
        ["Protect", "Guest names read live, never stored. Cameras blurred by default."]
      ],
      figs: [
        ["196", "rooms in its simulated hotel, at up to 60× speed"],
        ["3", "languages: English, Turkish, Arabic"]
      ],
      links: [],
      note: "Client project",
      full: "HotelOps",
      meta: "Client project for German Cyber-Systems · 2026 · Founding engineer",
      about: "HotelOps is a smart hospitality platform for hotels and hospitals. A building runs on many systems from many vendors (bookings, air conditioning, lights, door locks, cameras, plate readers) and none of them talk to each other, so every team works on its own screen and things slip through. HotelOps brings them into one platform for security, automation, observability and control: it joins what the bookings know with what the building says, watches every room with rules, and turns what it finds into alerts and cleaning tasks that carry their fix. Staff find their work more efficient: they control and communicate from one platform, and tasks create themselves. It is underway for 3 hotels in Riyadh and a hospital, a client project for German Cyber-Systems, for the UAE market. I built it as the founding engineer, end to end.",
      more: [
        ["What I built", [
          "Ports and adapters for Oracle OPERA and many IoT vendors (air conditioning, lights, locks, presence, windows, energy, curtains, cameras, plate readers), so every vendor becomes one shape, with mock-adapter isolation enforced in CI.",
          "One room context that joins the bookings with the building's signals, and a rules engine of 10 rules with grace periods and duplicate suppression that raises alerts and housekeeping tasks.",
          "Alerts that carry their fix (eco mode for an empty room that is still cooled), a lifecycle from open to closed, and an audit trail that nobody can edit.",
          "Cleaning tasks that create themselves when a guest checks out, ranked by a score that says why: a checkout with a guest arriving the same day goes first.",
          "Privacy and security for Saudi Arabia's PDPL: guest names read live from the PMS and never stored; cameras blurred, and unmasked only with a password, for 5 minutes, on the record; 4 roles and time-limited emergency access.",
          "A simulated hotel of 196 rooms and 1,379 devices that runs at up to 60× speed, 3,642 automated tests (93 of them end to end in a browser), and a security review whose 31 findings were all fixed.",
          "English, Turkish and Arabic, with Arabic mirrored right to left. Staging on Railway, production self-hosted with Coolify."
        ]]
      ],
      fullStack: "TypeScript, Node.js, NestJS, React, PostgreSQL, Prisma, REST/OpenAPI, Docker, GitHub Actions, Vitest, Playwright, Tailwind, Railway, Coolify",
      caseNote: "Client project: the code is private, but I'm happy to walk through the architecture."
    },
    {
      id: "logistics",
      title: "AI logistics platform",
      c1: "#22d3ee",
      c2: "#3b82f6",
      ctx: "Logistics AI · Stealth startup, Hamburg · 2026",
      tag: "",
      word: ["9 IN 1"],
      hook: "<b>9</b> sources. <b>1</b> clock.",
      pitch: "Container tracking from nine carrier sources, on departure and arrival times the team can trust.",
      role: "<b>Founding engineer.</b> Carrier scrapers, ports and time zones, and the record of every sailing.",
      kpis: [
        ["9", 9, "", "", "sources in one shipment model: 7 ocean carriers, 2 tracking services"],
        ["14,996", 14996, "", "", "port codes in one table, with their time zones"],
        ["177", 177, "", "", "real shipments checked against a carrier's own website"]
      ],
      stack: ["TypeScript", "Node.js", "Fastify", "BullMQ", "Redis", "TimescaleDB", "Docker"],
      how: "Nine sources in, one shipment model out, and every time on one clock.",
      steps: [
        ["Sources", "<b>9</b> of them: carrier APIs, carrier websites, tracking services."],
        ["Scrape", "A scraper for each, on a schedule, with a fallback."],
        ["Normalise", "One model: one code per port, every time in UTC."],
        ["Keep", "Each finished sailing is a clean row for the ETA AI."]
      ],
      figs: [
        ["1,000+", "automated tests"],
        ["334", "time zones in the port table"]
      ],
      links: [],
      note: "Under NDA",
      full: "AI logistics intelligence platform",
      meta: "Stealth startup, Hamburg · 2026 · Founding engineer",
      about: "A container-tracking platform for a logistics startup. A customer registers a container or bill-of-lading number, and the service asks the ocean carrier on a schedule and keeps every answer in one shipment model. It reads nine sources, seven ocean carriers and two tracking services (among them Evergreen, Hapag-Lloyd and ShipsGo), and each has its own interface: APIs, websites that have to be scraped, and two behind a bot check. Before, the team was planning on departure times (ATDs) that were wrong, and nobody knew: some carriers print the port's own clock with no time zone on it, and it was saved as if it were UTC. I rebuilt how times and ports are read: a port's time is converted with the port's own time zone, a port gets one code whichever carrier reports it, and every date records where it came from. Each finished sailing is kept as one clean row, the training data for the ETA model that comes next. It is in production.",
      more: [
        ["What I built", [
          "The engines for three of the ocean carriers, each a different kind of source: a carrier's data API, a JSON feed behind a bot check, and a website that has to be scraped.",
          "The way in for the carriers behind a bot check: one proxy session per shipment, the check passed in that same session, then a last-resort service, tried in that order.",
          "A generated table of 14,996 port codes and 334 time zones, built from the World Port Index, UN/LOCODE and Wikidata, with time-zone rules from tzdata 2026c (newer than the ones Node.js ships with).",
          "Port-local times: where a carrier prints the port's own clock with no time zone, the time is converted with the port's zone. A departure from Mundra at 23:10 is 17:40 UTC, not 23:10 UTC.",
          "One code per port: a code that is not the port (one carrier sends DEHBG for Hamburg, which is Herzberg in the UN's list) is replaced by the port's own (DEHAM).",
          "The record of every sailing: one row per finished sailing with the vessel, its two ports, the real departure and arrival, and where each date came from (the vessel's own event, or a stand-in such as the container being loaded).",
          "Arrivals that are arrivals: a stop at a transshipment port no longer closes a shipment. In one real case a container had been marked as arrived 54 days before it reached its port.",
          "Checks against the real world: 177 real shipments compared with a carrier's own tracking website. Six rules turned out wrong for real data and were fixed; the comparison found no bug in the code."
        ]]
      ],
      fullStack: "TypeScript, Node.js, Fastify, BullMQ, Redis, TimescaleDB (PostgreSQL), Drizzle, Zod, Vitest, Playwright, Docker, GitLab CI",
      caseNote: "Under NDA: no code or company name can be shared."
    },
    {
      id: "support",
      title: "Support copilot",
      c1: "#fb923c",
      c2: "#a5b4fc",
      ctx: "Insurance · Sompo · 2023 – 2026",
      tag: "",
      word: ["ON", "PREM"],
      hook: "Support emails, debugged by <b>AI</b>. Nothing leaves.",
      pitch: "An AI copilot that debugs B2B support emails and drafts the replies, on the company's own server.",
      role: "<b>I built it end to end:</b> React, .NET, the mail sync and the AI.",
      kpis: [
        ["4", 4, "", "", "engineers, back on revenue-making development"],
        ["On-prem", null, "", "", "no email or code leaves the company"],
        ["10 min", 10, "", " min", "mail sync: new emails in, replies out"]
      ],
      stack: ["React", ".NET", "Python", "Ollama", "RAG"],
      how: "Every support email debugged, answered and tracked, by an AI that stays inside the company.",
      steps: [
        ["Sync", "Every <b>10</b> minutes, a Python job syncs the mail."],
        ["Debug", "On-prem AI debugs each email against the code, the logs and past tickets."],
        ["Answer", "It suggests a fix and a reply in corporate language."],
        ["Track", "Every email gets an owner and a reminder."]
      ],
      figs: [
        ["0", "emails or code sent outside the company"]
      ],
      links: [],
      note: "Internal system",
      full: "Support copilot",
      meta: "Sompo, insurance · 2023 – 2026 · Built end to end",
      about: "B2B customers write to support by email. There were too many emails and too little time to read, understand and debug each one, and most of the effort went into emails that led nowhere: a team of four engineers dealt with them. The support copilot reads every email first. It investigates it against the source code, the logs, past tickets and database records, suggests likely causes, debugging steps and a solution, and drafts the reply in corporate language. A board like Jira makes sure no email is missed and no two people work on the same one. Bringing AI into an insurance company is tricky because of compliance, so the model runs on the company's own Ollama server: no email and no code leaves the company. The four engineers no longer have to deal with these emails, and work on revenue-making development instead.",
      more: [
        ["What I built", [
          "A React app and a .NET backend for the support engineers.",
          "A Python job that runs every 10 minutes: it reads the inbox and outbox tables and checks the mail server for new emails and for replies waiting to be sent.",
          "The investigation: for each email the AI retrieves the source code, the logs, the past tickets and the database records that match (RAG) and suggests likely causes, debugging steps and a solution. Intermittent errors are the most challenging to debug.",
          "Help with the answer: the reply is rewritten in corporate language before it goes out.",
          "A board like Jira: every email has an owner and a status, reminders make sure none is missed, and everyone sees who is working on what, so no email is handled twice.",
          "Compliance: the model runs on an Ollama server the company hosts itself, so no email and no code leaves the company."
        ]],
        ["What changed", [
          "A team of four engineers used to deal with these emails. They no longer have to, and work on revenue-making development."
        ]]
      ],
      fullStack: "React, .NET, Python, Ollama (hosted by the company), RAG over source code, logs, past tickets and database records",
      caseNote: "Internal system: the code is private."
    },
    {
      id: "fleet",
      title: "Fleet reporting",
      c1: "#34d399",
      c2: "#22d3ee",
      ctx: "Insurance · Sompo · 2023 – 2026",
      tag: "",
      word: ["MINUTES"],
      hook: "Sales reports: hours → <b>minutes</b>.",
      pitch: "Sales-critical reporting, rebuilt to run in minutes instead of hours, with AI analysis on top.",
      role: "<b>I led the redesign end to end:</b> a web platform with adaptive concurrency, then AI that analyzes the reports.",
      kpis: [
        ["98%", 98, "", "%", "faster report generation"],
        ["~99%", 99, "~", "%", "fewer emergency interventions"],
        ["+50%", 50, "+", "%", "fleet-insurance revenue it contributed to"]
      ],
      stack: ["C#", ".NET", "SQL Server", "Redis", "Azure DevOps", "Dynatrace", "Grafana", "AI analysis"],
      how: "Reports that took hours, rebuilt to run in minutes, then analyzed by AI.",
      steps: [
        ["Rebuild", "Hours-long reports, rebuilt as a scalable web platform."],
        ["Throttle", "Adaptive concurrency adds or holds back work by capacity."],
        ["Watch", "Monitoring in Sentry, Dynatrace and Grafana."],
        ["Analyze", "AI finds patterns, anomalies and insights in the Excel reports for sales."]
      ],
      figs: [
        ["3–4 / week", "crashes eliminated"],
        ["80%", "sales-team growth without more engineering support"]
      ],
      links: [],
      note: "Internal system",
      full: "Fleet reporting platform",
      meta: "Sompo, insurance · 2023 – 2026 · Led the redesign end to end",
      about: "Sales-critical fleet-insurance reporting ran for hours, failed regularly and needed manual engineering intervention. I led the end-to-end redesign and rebuilt it as a scalable web platform with adaptive concurrency control that throttles or increases parallel workloads based on available capacity. Then I added AI analysis of the Excel reports for the sales teams.",
      more: [
        ["Why it mattered", [
          "Resilient workload management, failure handling and monitoring replaced the weekly crashes.",
          "The sales team could grow by 80% without proportional engineering support.",
          "AI analysis of the Excel reports surfaces patterns, anomalies and actionable insights for the sales teams.",
          "Recognized by senior stakeholders."
        ]]
      ],
      fullStack: "C#, .NET Framework, .NET Core, ASP.NET MVC, SQL Server, REST APIs, Redis, IIS, Azure DevOps CI/CD, Sentry, Dynatrace, Grafana, Kibana, AI-powered Excel analysis",
      caseNote: "Internal system: the code is private."
    },
    {
      id: "assistants",
      title: "AI assistant",
      c1: "#c084fc",
      c2: "#f472b6",
      ctx: "Insurance · Sompo · 2023 – 2026",
      tag: "",
      word: ["1,000+"],
      hook: "<b>1,000+</b> users. <b>~30%</b> faster onboarding.",
      pitch: "A privacy-aware internal AI assistant for customer support at an insurer.",
      role: "<b>Backend and AI.</b> I built the assistant's backend.",
      kpis: [
        ["1,000+", 1000, "", "+", "users in customer support"],
        ["~30%", 30, "~", "%", "faster onboarding, as reported by support management"]
      ],
      stack: ["LLM integration", "Python", ".NET"],
      how: "An internal assistant that answers customer support's questions.",
      steps: [
        ["Ask", "Customer support asks it insurance business and technical questions."],
        ["Answer", "A privacy-aware LLM backend, which I built, answers them."],
        ["Relieve", "Fewer repetitive questions reach the support teams."],
        ["Onboard", "New colleagues ramp up about <b>30%</b> faster."]
      ],
      figs: [
        ["1,000+", "users in customer support"]
      ],
      links: [],
      note: "Internal system",
      full: "Internal AI assistant",
      meta: "Sompo, insurance · 2023 – 2026 · LLM backend",
      about: "A privacy-aware internal AI assistant for customer support at Sompo, an insurer. More than 1,000 people in customer support use it, and what they ask it most is insurance business questions and technical questions. I built its backend. The hard part was compliance and data protection: handling user data under KVKK, Turkey's data protection law. Customer support management reported fewer repetitive support questions and about 30% faster onboarding for new colleagues.",
      more: [
        ["What I built", [
          "The backend of a privacy-aware internal AI assistant: the part between the chat and the language model, in Python and .NET.",
          "Built privacy-aware, for compliance: user data handled under KVKK, Turkey's data protection law."
        ]],
        ["What came of it", [
          "1,000+ users in customer support, as reported by customer support management.",
          "Fewer repetitive support questions.",
          "About 30% faster onboarding ramp-up for new colleagues, as reported by customer support management."
        ]]
      ],
      fullStack: "LLM integration, Python, .NET",
      caseNote: "Internal system: the code is private."
    },
    {
      id: "sitevisit",
      title: "Site Visit Copilot",
      c1: "#facc15",
      c2: "#34d399",
      ctx: "Big Berlin Hack · Reonic track · Nov 2026",
      tag: "",
      word: ["98.3%"],
      hook: "Site-visit checklists, filled from <b>photos</b>.",
      pitch: "A phone and tablet app that fills energy consultants' site-visit checklists from photos and conversation.",
      role: "<b>Solo build.</b> App, evidence pipeline, evaluation and deployment.",
      kpis: [
        ["490", 490, "", "", "unit tests, CI on every PR"],
        ["8", 8, "", "", "step evidence pipeline"],
        ["Cloud Run", null, "", "", "deployed, autoscaling"]
      ],
      stack: ["TypeScript", "Hono", "React 19", "Gemini", "ClickHouse", "Cloud Run", "Vonage"],
      how: "The checklist filled on site, with the evidence behind every answer.",
      steps: [
        ["Capture", "A guided camera and voice notes, even offline."],
        ["Extract", "<b>8</b> steps turn photos and talk into sourced facts."],
        ["Check", "Every model reply is checked against a schema."],
        ["Decide", "Code, not the model, sets each answer and the verdict."]
      ],
      figs: [
        ["98.3%", "of 2,353 checks on my own test set"],
        ["80 / 80", "hard photos handled right"]
      ],
      links: [
        ["Code", "https://github.com/berkayozdemr/onSiteAssist"]
      ],
      note: "",
      full: "Site Visit Copilot",
      meta: "Big Berlin Hack, Reonic track · November 2026 · Solo build",
      about: "Energy consultants fill a checklist of about 64 items after each site visit, at a desk and from memory, so gaps are found when closing them needs a second trip. Site Visit Copilot is a phone and tablet web app that fills the checklist on site from unsorted photos and the conversation transcript, shows where every answer came from, and closes gaps before the consultant leaves. I built it in one night at Big Berlin Hack, for Reonic's track. It has not been on a real visit yet: its test photos are generated, so the next step is a pilot with real ones.",
      more: [
        ["What it does", [
          "An eight-step pipeline turns photos and transcript into small facts with one source each, then fills the checklist only from those facts. Only four steps call a model.",
          "Code, not the model, decides each answer's status, nine risk flags and the feasibility verdict. Every model reply is checked against a Zod schema and every quote against the transcript.",
          "A guided camera that checks focus and light and gives a hint, voice notes, offline mode, and a WhatsApp/SMS chatbot that asks the homeowner for what only they can give, checks every photo they send and answers in their language (tried in German, Turkish and English).",
          "On 20 test visits with planted traps, 2,314 of 2,353 checks are right (98.3%) and 120 of the 130 planted cases pass in full. All 80 deliberately hard photos are handled without an invented detail.",
          "A CRM integration API with signed webhooks, roles and SMS sign-in, plus ops and accuracy pages with cost per visit."
        ]]
      ],
      fullStack: "TypeScript, Node 22, Hono, React 19, Vite, Tailwind, Zod, Gemini, ClickHouse, Google Cloud Run & Cloud Storage, Vonage, Vitest, PWA",
      caseNote: "The eval numbers come from one run on test visits I wrote, with generated photos: a regression set, not a benchmark. The photos in the video are Reonic's examples.",
      clip: { src: "assets/video/sitevisit.mp4", dur: 119.567, w: 1920, h: 1080, thumb: "assets/thumbs/sitevisit.jpg" }
    },
    {
      id: "icontact",
      title: "Icontact",
      c1: "#60a5fa",
      c2: "#e0f2fe",
      ctx: "Open source · Nov 2026",
      tag: "",
      word: ["EYE", "CONTACT"],
      hook: "Look at your screen. They see you <b>look at them</b>.",
      pitch: "Eye-contact correction for your webcam, on your own processor. Built to learn Rust and real-time AI.",
      role: "<b>My open-source project.</b> I built it to learn Rust and how to run AI in real time.",
      kpis: [
        ["5.9 ms", null, "", "", "a frame on one CPU thread, on an Apple M5 Pro"],
        ["478", 478, "", "", "face points found in every picture"],
        ["123", 123, "", "", "automated tests"]
      ],
      stack: ["Rust", "ONNX Runtime", "MediaPipe", "PyTorch", "Blender"],
      how: "Eye contact on video calls, worked out on your own processor.",
      steps: [
        ["Find", "<b>478</b> points on your face, in every picture."],
        ["Read", "Where your eyes look, and how far to turn them."],
        ["Turn", "A small model moves the pixels of each eye."],
        ["Stop", "<b>6</b> checks decide when to leave the eyes alone."]
      ],
      figs: [
        ["0", "bytes leave your machine: no networking code"],
        ["2", "platforms: macOS and Windows 11"]
      ],
      links: [
        ["Code", "https://github.com/berkayozdemr/icontact"]
      ],
      note: "Learning project",
      full: "Icontact",
      meta: "Open source · November 2026 · Built to learn Rust and real-time AI",
      about: "Icontact is eye-contact correction for your webcam, on macOS and Windows 11. On a video call you look at the other person's face in the middle of your screen, and the camera sits above it, so to them you look away. Icontact turns your eyes back to the camera, live: it finds 478 points on your face in every picture, reads where your eyes look, and a small model moves the pixels of each eye. The eye stays your own, and the rest of the picture passes through untouched. When a correction would look wrong (a glance away, a blink, a turned head) it leaves the eyes alone. It runs on the processor alone and has no networking code. I built it in November 2026 to learn Rust and how to run AI in real time. Only I have run it so far, on one MacBook and one Windows 11 PC, and my friends like it. Nothing more is planned: it was built to learn, and the code is open.",
      more: [
        ["What I built", [
          "A pipeline that runs on every camera picture, 30 times a second: a face tracker (Google's MediaPipe models, converted to ONNX) finds 478 points, the gaze is read from where each iris sits in its eye, a small model says where each pixel of a 96 × 64 eye patch comes from, and the two patches are laid back into the picture.",
          "A gate of six checks that decides, every frame, how strongly to correct: how far the eyes would have to turn, how far sideways, the head's angle, whether the eye is open, how sure the tracker is, and your own slider. It fades over 150 ms and never snaps.",
          "My own training data, because every public set of real eye pictures I checked (8 of them) is for research only: 18,006 rendered scenes with 8 gaze directions for every eye, lit by 40 photographed rooms. The model trained on them has 629,811 weights and is 2.5 MB.",
          "Real time on the processor alone: 5.9 ms a frame on one thread of an Apple M5 Pro at 1280 × 720, against a hard limit of 28 ms. The eye model takes 1.0 ms of that, for both eyes. On a slower machine, a ladder of four levels does less work instead of switching the correction off and on.",
          "A camera that meeting apps can pick: through OBS's virtual camera on macOS, and a camera of its own on Windows 11. Seen working in Microsoft Teams on both.",
          "No networking code at all: no telemetry, no update check, no account. All three models are built into the app, so it is one file.",
          "10,600 lines of Rust in 7 crates, with 123 automated tests, run on macOS and Windows in GitHub Actions."
        ]]
      ],
      fullStack: "Rust, ONNX Runtime, Google MediaPipe face models, egui, nokhwa, CoreMediaIO (through OBS), Media Foundation, PyTorch, Blender, GitHub Actions",
      caseNote: "A learning project: only I have run it, on one MacBook and one Windows 11 PC. Zoom, FaceTime, browsers, glasses, dim rooms and slow machines are not tried yet. The eyes in the film are mine, from a webcam recording corrected by the app; the call picture in it is AI-made.",
      clip: { src: "assets/video/icontact.mp4", dur: 52.8, w: 1080, h: 1350, thumb: "assets/thumbs/icontact.jpg" }
    },
    {
      id: "turkic",
      title: "turkic-git",
      c1: "#f87171",
      c2: "#fbbf24",
      ctx: "Side project · 2026",
      tag: "",
      word: ["GIT", "LOG"],
      hook: "Turkic history, told as a <b>git repo</b>.",
      pitch: "The history of the Turkic peoples, told as a git repository.",
      role: "<b>My side project.</b> The history, commit by commit, and the graph.",
      kpis: [
        ["90", 90, "", "", "dated commits, from c. 200 BCE to 2021"],
        ["28", 28, "", "", "branches, each with its own README"],
        ["6", 6, "", "", "merge commits, one an octopus merge"]
      ],
      stack: ["Git", "Branches & merges", "Commit trailers", "Python", "SVG", "JavaScript", "GitHub Pages"],
      how: "The history of the Turkic peoples, told as a git repository.",
      steps: [
        ["Trunk", "main is the common trunk. Peoples branch off by language."],
        ["Merge", "Merge commits mark peoples of mixed origin."],
        ["Octopus", "An octopus merge: the Organization of Turkic States."],
        ["Date", "Years live in commit messages, since git starts at <b>1970</b>."]
      ],
      figs: [
        ["5", "language groups: Oghur, Oghuz, Kipchak, Karluk, Siberian"]
      ],
      links: [
        ["Open the graph", "https://berkayozdemr.github.io/turkic/"],
        ["Repository", "https://github.com/berkayozdemr/turkic"]
      ],
      note: "",
      full: "turkic-git",
      meta: "Side project · 2026",
      about: "The history of the Turkic peoples, told as a git repository. I made it to teach git branches, with a history worth following. main is the common trunk, from Proto-Turkic around 200 BCE to 840 CE; every people is a branch, grouped the way linguists group the languages (Oghur, Oghuz, Kipchak, Karluk, Siberian); merge commits mark peoples that formed from more than one line, such as the Kazan Tatars; a line that ended, the Danube Bulgars, is an archived branch; and an octopus merge with four parents founds the Turkic Council, today the Organization of Turkic States. It is 90 dated commits on 28 branches, with a graph you can click on the web. It is for anyone learning git, and for anyone curious about the history. Friends love it.",
      more: [
        ["Details", [
          "Every branch has its own README with a short summary of that people: their own name, where they live today, the events on the branch and links to sources.",
          "Git cannot store dates before 1970, so each commit's historical year is in its subject and a Historical-Date: trailer, while the git timestamps are a scaled stand-in (one day for each year) that keeps the order right.",
          "The site is one self-contained page that a Python script writes: an SVG graph where every branch opens that people's page, with no framework and no build tools.",
          "Try it: git log --graph --oneline --all, then git log --oneline kipchak/kazakh for one people's path back to the root."
        ]]
      ],
      fullStack: "Git (branches, merge commits, an octopus merge, commit trailers), Python, SVG, HTML, CSS, JavaScript, GitHub Pages",
      caseNote: "A teaching metaphor: peoples don't split as cleanly as branches."
    },
    {
      id: "bricktrack",
      title: "BrickTrack",
      c1: "#ef4444",
      c2: "#facc15",
      ctx: "University project · Hochschule Hof · 2026",
      tag: "",
      word: ["STEP ?"],
      hook: "Which LEGO step is this? <b>One photo</b> tells.",
      pitch: "Recognising from a photo which LEGO instruction step a build is on.",
      role: "<b>Team of three.</b> My part: the data, from preprocessing to the baseline evaluation.",
      kpis: [
        ["63%", 63, "", "%", "of 310 test photos land on the exact step"],
        ["98%", 98, "", "%", "land within one step"],
        ["310", 310, "", "", "labeled photos, 31 for each of the first 10 steps"]
      ],
      stack: ["Python", "OpenCV", "PyTorch", "DINOv3", "FastAPI", "pgvector", "Docker"],
      how: "Which instruction step a LEGO build is on, from one photo.",
      steps: [
        ["Clean", "OpenCV cuts the model out of the photo, onto white."],
        ["Embed", "DINOv3, pretrained, turns it into <b>3,840</b> numbers."],
        ["Search", "pgvector finds the <b>5</b> closest labeled photos."],
        ["Rerank", "Patch by patch, the best match names the step."]
      ],
      figs: [
        ["119 / 124", "exact on steps 1 to 4"],
        ["26 / 93", "exact on steps 8 to 10, which differ by one small piece"]
      ],
      links: [],
      note: "In progress",
      full: "BrickTrack: LEGO Assembly Progress Recognition",
      meta: "University project, Hochschule Hof · 2026 – ongoing · Team of three",
      about: "BrickTrack tells from one photo which instruction step a LEGO build is on, and shows that step's picture from the instructions. It is a university project at Hochschule Hof by a team of three, on one set of 198 pieces and its first 10 steps. A photo is cut down to the model with OpenCV, a pretrained DINOv3 model turns it into 3,840 numbers, pgvector finds the closest labeled photos, and a patch-by-patch comparison names the step. In a first baseline on 310 labeled photos (13 December 2026), 63% land on the exact step and 98% within one step; the last steps, which differ by one small piece, are the ones it mixes up. My part is the data: the preprocessing algorithm, the dataset's manifest, the instruction reference images and the baseline evaluation.",
      more: [
        ["My part", [
          "The preprocessing algorithm: a colour seed finds the model, GrabCut adds its pale pieces, and the photo comes out cropped, on white, at 512 × 512.",
          "The dataset's manifest and the 10 instruction reference images.",
          "The baseline evaluation: leave-one-out over all 310 labeled photos, with the method the service runs.",
          "In progress, not merged yet: a capture plan for photos in other light and on other backgrounds, synthetic renders from Blender, and a phone app with Expo."
        ]],
        ["What the first baseline says", [
          "195 of the 310 photos land on the exact step, and 304 within one step.",
          "Steps 1 to 4: 119 of 124 exact. Steps 8 to 10: 26 of 93, because they add only small pieces.",
          "Every photo so far was taken on one desk in room light, so other light and other backgrounds are not tested yet."
        ]]
      ],
      fullStack: "Python, OpenCV, PyTorch, DINOv3 (ViT-B/16), FastAPI, PostgreSQL with pgvector, Docker, nginx. In progress: Blender for synthetic renders, Expo for a phone app.",
      caseNote: "The numbers are a first baseline from 13 December 2026, not a benchmark: 310 photos of one set's first 10 steps, all from one desk in room light. The code is on the university's GitLab."
    },
    {
      id: "kg",
      title: "Knowledge graph",
      c1: "#a78bfa",
      c2: "#38bdf8",
      ctx: "University project · Hochschule Hof · 2026",
      tag: "",
      word: ["3 VIEWS"],
      hook: "<b>64,513</b> AI papers. One graph.",
      pitch: "A research explorer for AI papers on arXiv: one graph, seen by time, by content and by citation.",
      role: "<b>One of a team of three.</b> The desktop app's shell, CI for both repositories, the topic assignment study and the timeline view.",
      kpis: [
        ["64,513", 64513, "", "", "AI papers from one year of arXiv, in the export of November 2026"],
        ["97%", 97, "", "%", "placed in the right topic by my neighbour vote, in a test with hidden topics (83.5% before)"],
        ["3", 3, "", "", "views of the same papers: time, content, citation"]
      ],
      stack: ["Python", "Neo4j", "FastAPI", "SPECTER2", "Electron", "React"],
      how: "One graph of AI papers, seen by time, by content and by citation.",
      steps: [
        ["Import", "arXiv's cs.AI papers, month by month, in batches of <b>500</b>."],
        ["Embed", "SPECTER2 turns each paper into <b>768</b> numbers. Similar papers get linked."],
        ["Read", "An LLM reads each paper: its topics, its methods, and how it uses what it cites."],
        ["Search", "Full text and meaning, merged by rank. The top <b>25</b> open as a graph."]
      ],
      figs: [
        ["0.87", "agreement between two topic runs (adjusted Rand index), up from 0.73"],
        ["6", "kinds of citation use the LLM tells apart"]
      ],
      links: [],
      note: "In progress",
      full: "Multi-Perspective Knowledge Graph for AI Research",
      meta: "University project, Hochschule Hof · Team of three · 2026 – ongoing",
      about: "A desktop research explorer for AI papers on arXiv. New papers never stop coming, and a search gives back a flat list that hides how they relate. This project puts the same papers into one graph and shows it three ways: by time (when a paper appeared), by content (its topics and methods, and the papers most similar to it) and by citation (who cites whom, and how). A pipeline imports arXiv's cs.AI papers month by month, SPECTER2 turns each one into a vector, an LLM reads the full text for topics, methods and the kind of use behind each citation, and Neo4j holds the graph. A hybrid search (full text and vectors, merged by rank) opens the best matches as a graph in a desktop app built with Electron and React. We are a team of three at Hochschule Hof. The project is in its second sprint: answers with their sources (RAG), the full decade of papers and a measured evaluation of relevance and speed come next.",
      more: [
        ["What I built", [
          "The desktop app's skeleton in Electron and React: the main process makes every HTTP call, the renderer runs sandboxed behind a strict content security policy, and the window shows the backend's health live.",
          "GitLab CI for both repositories, on every merge request: ESLint, Vitest and a build for the app, Ruff and pytest for the backend.",
          "A study and rework of the topic assignment, measured on 64,513 papers. The first clustering (UMAP and HDBSCAN) left 45% of the papers in no cluster, and its reassignment step moved 12% of the cluster members off their own cluster. I replaced that step with a vote of each loose paper's 15 nearest cluster members: in a test with hidden topics it places 97% correctly (the nearest cluster centre: 83.5%), cluster members keep their topic (12% moved before, 0% after), with 30 neighbours instead of 15 two runs agree at 0.87 (adjusted Rand index) instead of 0.73, and a fixed seed gives the same topics for the same papers. The team has since moved to topics that an LLM reads from each paper.",
          "The timeline view: papers in columns by publication year with their topics and methods above them, a slider that hides everything published later, and a play button that lets the graph grow, covered by 17 unit tests."
        ]]
      ],
      fullStack: "Python, FastAPI, Neo4j (graph, vector and full-text indexes), SPECTER2 embeddings, an LLM for topics, methods and citation use, Docker, nginx, Electron, React, Cytoscape.js, GitLab CI, Vitest, Ruff, pytest",
      caseNote: "University project: the code is on the university's GitLab and not public, but I'm happy to walk through it."
    }
  ];

  /* How each project is drawn in particles (layer numbers: see GEN in reels.js). */
  var FILM = {
    top: { shape: 1, style: 0, sway: 0.06, gain: 0.6, region: [0, 0.14, 0.5, 0.28], regionP: [0, 0.3, 0.84, 0.18], drag: 0.4 },
    xsta: { shape: 12, style: 3, sway: 0.3, pitch: 0.04, fit: [1.0, 1.04], orbit: [1.9, 0.24] },
    jobscanner: { shape: 13, style: 0, spin: 0.05, pitch: 0.62, fit: [1.06, 1.0], orbit: [1.1, 0.56] },
    hotelops: { shape: 2, style: 3, spin: 0.16, pitch: 0.16, fit: [1.45, 1] },
    logistics: { shape: 3, style: 0, spin: 0.12, pitch: 0.3, roll: -0.41 },
    support: { shape: 14, style: 1, yaw: -0.22, pitch: 0.24, sway: 0.1, fit: [1.06, 1.06], orbit: [1.08, 0.3] },
    fleet: { shape: 4, style: 2, yaw: -0.2, fit: [1.05, 1.7], gain: 0.85, drag: 0.5 },
    assistants: { shape: 5, style: 1, sway: 0.45, pitch: 0.12 },
    sitevisit: { shape: 6, style: 3, spin: 0.1, pitch: 0.2, fit: [1.25, 1.1] },
    icontact: { shape: 7, style: 0, fit: [1.05, 1.05], drag: 0.35 },
    turkic: { shape: 8, style: 1, spin: 0.14, pitch: 0.05, fit: [1.12, 1] },
    bricktrack: { shape: 9, style: 3, spin: 0.2, pitch: 0.32, fit: [1.45, 1] },
    kg: { shape: 10, style: 2, spin: 0.1, pitch: 0.15, fit: [1.12, 1.12] },
    contact: { shape: 11, style: 0, sway: 0.16, gain: 0.42, region: [0, 0.5, 0.2, 0.19], regionP: [0, 0.46, 0.4, 0.17], drag: 0.5 }
  };

  /* Each project's pipeline: nodes [x, y, kind, step, name], links [from, to]. */
  var PIPE = {
    xsta: { seed: 301, nodes: [[-0.92, 0.2, 0, 1, 'X posts'], [-0.5, -0.1, 1, 1, 'Claude'], [-0.06, 0.32, 1, 2, 'Chatterbox'], [-0.06, -0.48, 1, 3, 'Wan 2.1'], [0.36, -0.06, 2, 3, 'Remotion'], [0.7, 0.36, 4, 4, 'Telegram'], [0.93, -0.32, 5, 4, 'Instagram']],
      edges: [[0, 1], [1, 2], [1, 3], [2, 4], [3, 4], [4, 5], [5, 6]] },
    jobscanner: { seed: 302, nodes: [[-0.92, 0.22, 0, 1, 'Job boards'], [-0.56, -0.12, 2, 1, 'Adapters'], [-0.16, 0.3, 1, 2, 'E5 embeddings'], [0.08, -0.34, 2, 2, 'Visa gate'], [0.44, 0.12, 1, 3, 'Claude'], [0.72, -0.36, 5, 4, 'CV + letter'], [0.94, 0.32, 4, 4, 'Person']],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]] },
    hotelops: { seed: 303, nodes: [[-0.92, 0.34, 0, 1, 'Oracle OPERA'], [-0.92, -0.22, 0, 1, 'Devices'], [-0.5, 0.06, 2, 1, 'Adapters'], [-0.06, 0.06, 2, 2, 'Rules engine'], [0.4, 0.38, 5, 2, 'Incidents'], [0.4, -0.28, 5, 2, 'Tasks'], [0.9, 0.06, 4, 3, '4 roles'], [-0.5, -0.54, 2, 4, 'Simulator']],
      edges: [[0, 2], [1, 2], [2, 3], [3, 4], [3, 5], [4, 6], [5, 6], [7, 1]] },
    logistics: { seed: 304, nodes: [[-0.92, 0.44, 0, 1, 'Carrier APIs'], [-0.92, 0.02, 0, 1, 'Carrier websites'], [-0.92, -0.4, 0, 1, 'Tracking services'], [-0.42, 0.02, 2, 2, 'Scrapers'], [0.08, 0.14, 3, 3, 'Shipment model'], [-0.06, -0.46, 2, 2, 'Schedule · queue'], [0.66, 0.42, 3, 4, 'Sailings'], [0.74, -0.24, 1, 4, 'ETA AI, next']],
      edges: [[0, 3], [1, 3], [2, 3], [5, 3], [3, 4], [4, 6], [4, 7]] },
    support: { seed: 305, fence: 2, nodes: [[-0.92, 0.12, 0, 1, 'Mail server'], [-0.52, 0.12, 2, 1, 'Python sync'], [-0.06, 0.12, 1, 2, 'Ollama, on-prem'], [-0.32, -0.42, 3, 2, 'Logs · tickets'], [0.2, -0.42, 3, 2, 'Source code'], [0.42, 0.4, 4, 3, 'Engineer'], [0.92, 0.4, 5, 3, 'Reply'], [0.72, -0.22, 2, 4, 'Board']],
      edges: [[0, 1], [1, 2], [3, 2], [4, 2], [2, 5], [5, 6], [5, 7]] },
    fleet: { seed: 306, nodes: [[-0.92, 0.3, 4, 1, 'Sales team'], [-0.54, 0.3, 2, 1, 'Web platform'], [-0.08, 0.02, 2, 2, 'Concurrency'], [0.2, 0.4, 2, 2, 'Parallel work'], [0.2, -0.2, 3, 2, 'SQL Server'], [-0.46, -0.42, 2, 3, 'Monitoring'], [0.58, 0.14, 5, 2, 'Excel reports'], [0.5, -0.5, 1, 4, 'AI analysis'], [0.92, -0.18, 5, 4, 'Insights']],
      edges: [[0, 1], [1, 2], [2, 3], [2, 4], [3, 6], [4, 6], [2, 5], [6, 7], [7, 8]] },
    assistants: { seed: 307, nodes: [[-0.92, 0.26, 4, 1, 'Customer support'], [-0.48, 0.26, 0, 1, 'Assistant'], [-0.04, 0.02, 1, 2, 'LLM backend'], [0.46, 0.34, 5, 2, 'Answers'], [0.1, -0.48, 4, 3, 'Support teams'], [0.9, -0.14, 4, 4, 'New colleagues']],
      edges: [[0, 1], [1, 2], [2, 3], [2, 4], [3, 5]] },
    sitevisit: { seed: 308, nodes: [[-0.92, 0.32, 0, 1, 'Photos'], [-0.92, -0.22, 0, 1, 'Conversation'], [-0.46, 0.05, 1, 2, 'Gemini'], [-0.02, 0.05, 3, 2, 'Facts'], [0.36, 0.4, 2, 3, 'Schema checks'], [0.42, -0.3, 2, 4, 'Rules in code'], [0.9, 0.05, 5, 4, 'Checklist']],
      edges: [[0, 2], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]] },
    icontact: { seed: 309, fence: 4, nodes: [[-0.92, 0.0, 0, 1, 'Webcam'], [-0.5, 0.32, 1, 1, 'MediaPipe'], [-0.12, 0.0, 2, 1, 'Eyes, gaze'], [0.24, 0.34, 1, 2, 'ONNX model'], [0.5, -0.3, 2, 3, 'Virtual camera'], [0.92, 0.12, 5, 3, 'Meeting app']],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] },
    turkic: { seed: 310, nodes: [[-0.92, 0.0, 2, 1, 'main'], [-0.4, 0.56, 0, 1, 'Oghur'], [-0.4, 0.28, 0, 1, 'Oghuz'], [-0.4, 0.0, 0, 1, 'Kipchak'], [-0.4, -0.28, 0, 1, 'Karluk'], [-0.4, -0.56, 0, 1, 'Siberian'], [0.16, -0.16, 2, 2, 'Merge'], [0.6, 0.2, 5, 3, 'Turkic States'], [0.92, -0.42, 3, 4, 'Historical-Date']],
      edges: [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [3, 6], [4, 6], [2, 7], [6, 7], [7, 8]], bend: [0.06, 0.06, 0.04, 0.06, 0.06] },
    bricktrack: { seed: 311, nodes: [[-0.92, 0.3, 0, 1, 'Build photo'], [-0.5, 0.3, 2, 1, 'OpenCV'], [-0.08, 0.3, 1, 2, 'DINOv3'], [-0.08, -0.38, 0, 3, 'Labeled photos'], [0.34, 0.0, 3, 3, 'pgvector'], [0.62, -0.42, 2, 4, 'Patch rerank'], [0.9, 0.1, 5, 4, 'Current step']],
      edges: [[0, 1], [1, 2], [2, 4], [3, 4], [4, 5], [5, 6]] },
    kg: { seed: 312, nodes: [[-0.92, 0.0, 0, 1, 'arXiv papers'], [-0.54, 0.0, 2, 1, 'Import'], [-0.12, 0.34, 1, 2, 'SPECTER2'], [-0.12, -0.34, 1, 3, 'LLM'], [0.34, 0.0, 3, 3, 'Neo4j graph'], [0.88, 0.0, 5, 4, 'Desktop app'], [0.6, -0.46, 2, 4, 'Hybrid search']],
      edges: [[0, 1], [1, 2], [1, 3], [2, 4], [3, 4], [4, 6], [6, 5]] }
  };

  /* The profile: the header, the first reel and the last one. */
  var PROFILE = {
    name: 'Berkay Özdemir',
    handle: 'berkayozdemr',
    title: 'AI Engineer · 7+ years',
    bio: 'I build RAG pipelines, agentic workflows, LLM apps, MCP integrations and full-stack platforms.',
    build: ['RAG pipelines', 'agentic workflows', 'LLM applications', 'MCP integrations', 'AI automation', 'distributed systems', 'full-stack platforms'],
    email: 'berkayozdemir764@gmail.com',
    links: [['GitHub', 'https://github.com/berkayozdemr'], ['LinkedIn', 'https://www.linkedin.com/in/berkayyozdemirr/']],
    // a CV to download (leave empty for no CV button)
    cv: 'assets/cv.pdf'
  };

  window.REELS_DATA = { profile: PROFILE, reels: REELS, film: FILM, pipe: PIPE };
})();
