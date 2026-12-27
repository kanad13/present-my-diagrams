---
slug: get-started
order: 9
nav: Get started
title: Install PresentMyDiagrams standalone or CLI | PresentMyDiagrams
description: Set up PresentMyDiagrams with a zero-terminal AI prompt, a standalone clone, or the Node CLI using --dir and Playwright PDF export.
h1: Make your first diagram
lead: Install Node.js 22 or newer and open Claude Code, Codex, or Cursor. Keep folder paths free of `#`.
---

## Option 1: No terminal (AI-assisted setup)

Paste this prompt into Claude Code, Codex, or Cursor:

```
Clone https://github.com/kanad13/present-my-diagrams.git into a folder without # in the path, run npm install and npm run build, and tell me when dist/index.html is ready to open.
```

Double-click `dist/index.html` to browse the 10 bundled templates. Then describe your system in any language (English, German, French, Spanish, Japanese, and more).

## Option 2: Standalone clone (recommended first run)

Run these commands once to install the viewer, templates, and checks with zero registry tokens:

```
git clone https://github.com/kanad13/present-my-diagrams.git
cd present-my-diagrams
npm install
npm run build
```

Open `dist/index.html` in Chrome or Safari. Open the `present-my-diagrams` folder in your AI assistant and ask for a diagram:

| You say | You get |
| :--- | :--- |
| *"Draw how our checkout works."* | An interactive diagram to search and zoom |
| *"Make slides that walk new hires through it."* | A presentation opening on Slide 1 |
| *"Reveal the flow one piece at a time."* | Step-by-step animated slide reveals |
| *"Let people click into payments for detail."* | A linked second diagram with a **Back to** button |

@video(ai-update "Ask in any language; your assistant updates the diagram, lays it out, and opens the new card.")

## Option 3: Existing repository (Node CLI)

`@kanad13/present-my-diagrams` provides the `pmd` CLI so diagrams live beside your code without copying viewer files.

- **Registry token requirement:**
  - GitHub Packages (`https://npm.pkg.github.com`) hosts this package.
  - GitHub requires a Personal Access Token with `read:packages` scope, even for public packages.
  - Add these lines to your user `~/.npmrc` and never commit tokens:

```
@kanad13:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=YOUR_GITHUB_TOKEN
```

Install the package and initialize a workspace (pass `--minimal` for only the schema, hub, and building-block reference):

```
npm install -D @kanad13/present-my-diagrams
npx pmd init ./diagrams
```

Run `layout`, `check`, and `build` from your repository root with `--dir` (or omit `--dir` inside `./diagrams`):

```
npx pmd layout --dir ./diagrams
npx pmd check --dir ./diagrams
npx pmd build --dir ./diagrams
```

Open `diagrams/dist/index.html` in Chrome or Safari. Install Playwright and Chromium once for local PDF export:

```
npm install -D playwright
npx playwright install chromium
npx pmd export-pdf 020-start-here-hub --dir ./diagrams
```

On Linux, add `--with-deps` to `npx playwright install`.

## Privacy and enterprise note

PresentMyDiagrams sends zero data anywhere and needs no account. Host `dist/index.html` on internal servers or air-gapped networks. Pair with a local or approved AI model to keep every file inside your organization. A cloud AI assistant still sends what it reads to its provider.
