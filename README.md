# Alex Profir: CV

Senior Full-Stack Engineer in Timișoara, Romania, focused on frontend and mobile. Open to remote or
hybrid work.

**[Read the CV](https://alexprofir.dev/cv)** · [Download the PDF](https://alexprofir.dev/cv.pdf) ·
[Explore the interactive site](https://alexprofir.dev) ·
[LinkedIn](https://ro.linkedin.com/in/alex-profir-410a6a221)

[![The site on a computer: a desktop with the CV open in a window, above a dock of apps](docs/images/desktop.jpg)](https://alexprofir.dev)

This repository is the source code of my CV site. On a computer it looks like a desktop, with
windows, a dock and apps. On a phone it looks like a home screen. If you only want the CV, the plain
page reads in full without JavaScript.

## What you can do on the site

| App | What it does |
|-----|--------------|
| **CV** | Read the CV, with the same content as the [plain page](https://alexprofir.dev/cv) |
| **Terminal** | Explore the CV and the site through commands, and run JavaScript and TypeScript |
| **Playground** | Write and run TypeScript, with type errors as you type. On computers only |
| **Files** | Browse the CV and the site's specs as files, and keep your own in your browser |
| **Settings** | Change the colours, wallpaper, motion, transparency and text size |

Every app also has a **Show specs** button. It lists the requirements that app was built from, each
linked to its spec in this repository.

## How it's built

The site is written in TypeScript and React, built with Vite, and tested with Vitest and Playwright.

Every feature starts as a written plan, and each requirement in the specs needs a test that names
it. Coding agents do much of the building, run by
[Alex's Software Factory](https://github.com/alex-profir/software-factory), a tool I built to take a
ticket to a reviewed pull request. I approve each plan, and sign each design, before work starts,
and I review each pull request before it merges. Automated checks on every pull request cover types,
tests, signed designs, content, accessibility and performance.

To see one small feature from start to finish, follow the CV as a PDF: its
[spec](specs/011-cv-pdf/spec.md), [plan](specs/011-cv-pdf/plan.md),
[tasks](specs/011-cv-pdf/tasks.md) and [pull request](https://github.com/alex-profir/CV/pull/61).

More detail:

- [All the specs](specs), one folder per feature
- [The rules](docs/rules.md) every change follows
- [Development](docs/development.md), how work runs and what is checked
- [The vision](docs/vision.md), what the site is for and what may come next

## Run it locally

You need Node 26, the version in `.nvmrc`, and Chromium for the PDF.

```bash
nvm use
npm ci
npx playwright install chromium
npm run build
npm run serve   # http://127.0.0.1:4173, or set PORT
```

The repository's layout, checks and tests are in [docs/development.md](docs/development.md).
