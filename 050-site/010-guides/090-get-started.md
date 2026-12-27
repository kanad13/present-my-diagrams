---
slug: get-started
order: 9
nav: Get started
title: Install present-my-diagrams CLI or clone | PresentMyDiagrams
description: Install present-my-diagrams from public npm with zero tokens, scaffold a diagrams folder, prompt your AI assistant, upgrade safely, and export PDFs.
h1: Make your first diagram
lead: Install Node.js 22.12 or newer and open Claude Code, Codex, or Cursor. Keep folder paths free of `#`.
---

## Option 1: Install in any repository (recommended)

`present-my-diagrams` installs directly from public npm with zero tokens or account setup. It provides the `pmd` CLI so diagrams live beside your code without copying viewer source files.

```
npm install -D present-my-diagrams
npx pmd init ./diagrams
npx pmd layout --dir ./diagrams
npx pmd check --dir ./diagrams
npx pmd build --dir ./diagrams
```

Open `diagrams/dist/index.html` in Chrome or Safari to browse all 10 bundled templates.

### What `init` creates

- **AI instruction files:**
  - `diagrams/AGENTS.md` and `diagrams/README.md` show Claude Code, Codex, and Cursor the exact `pmd` commands.
  - `diagrams/030-diagrams/AGENTS.md` provides standalone authoring rules with zero external repository links.
- **Diagrams and schema:**
  - `diagrams/030-diagrams/010-schema.json` enforces valid structure.
  - All 10 templates ship by default; pass `--minimal` for only the schema, hub, and building-block reference.
  - Run `npx pmd init .` to place the workspace at your repository root.

### Prompt your AI assistant

Open your repository in Claude Code, Codex, or Cursor and ask in any language (English, German, French, Spanish, Japanese, and more):

| Goal | Example prompt |
| :--- | :--- |
| Map existing code | *"Read diagrams/AGENTS.md. Map our auth flow from src/auth/ with slides and build diagrams/dist/index.html."* |
| Adapt a template | *"Adapt 040-multi-az-vpc for our production VPC in eu-central-1 and rebuild."* |
| Translate a deck | *"Translate this diagram and its slide notes into German and rebuild."* |
| Add a linked detail view | *"Let readers click the database card to open its table schema."* |

@video(ai-update "Ask in any language; your assistant updates the diagram, lays it out, and opens the new card.")

### CLI command reference

| Command | Action |
| :--- | :--- |
| `npx pmd init [dir] [--minimal]` | Scaffold a `030-diagrams/` workspace. |
| `npx pmd layout [id] [--dir <path>]` | Size cards and place unpinned nodes without moving pinned cards. |
| `npx pmd check [--dir <path>]` | Validate JSON files, ports, and cross-diagram links. |
| `npx pmd build [--dir <path>]` | Bundle `030-diagrams/` into `dist/index.html`. |
| `npx pmd export-pdf <id> [--dir <path>]` | Print one landscape PDF page per slide (requires Playwright). |
| `npx pmd --version` / `--help` | Show installed version or usage. |

Omit `--dir` when running commands directly inside `./diagrams`.

### Automate and upgrade

Add one script to your repository's `package.json`:

```
"diagrams": "pmd layout --dir ./diagrams && pmd check --dir ./diagrams && pmd build --dir ./diagrams"
```

- **Version control:**
  - Commit `diagrams/030-diagrams/*.json` to Git so changes diff cleanly in pull requests.
- **Upgrade anytime:**
  - Run `npm install -D present-my-diagrams@latest && npx pmd build --dir ./diagrams`.
  - Upgrades refresh the viewer and CLI without touching your diagram files.

### Optional PDF export

Install Playwright and Chromium once in your repository to print local PDFs:

```
npm install -D playwright
npx playwright install chromium
npx pmd export-pdf 020-start-here-hub --dir ./diagrams
```

On Linux, add `--with-deps` to `npx playwright install`.

## Option 2: No terminal (AI-assisted setup)

Paste this prompt into Claude Code, Codex, or Cursor:

```
Install present-my-diagrams as a dev dependency, run npx pmd init ./diagrams and npx pmd build --dir ./diagrams, and tell me when diagrams/dist/index.html is ready.
```

## Option 3: Clone the source repository

Clone the source repository when you want to edit viewer components or run the full browser verification suite:

```
git clone https://github.com/kanad13/present-my-diagrams.git
cd present-my-diagrams
npm install
npm run build
```

Double-click `dist/index.html` to explore the templates.

## Privacy and enterprise note

PresentMyDiagrams sends zero data anywhere and needs no account. Host `dist/index.html` on internal servers or air-gapped networks. Pair with a local or approved AI model to keep every file inside your organization. A cloud AI assistant still sends what it reads to its provider.
