# PresentMyDiagrams

**Stop dragging boxes. Stop pasting screenshots into slides.**

Describe a system, workflow, or plan in any language (English, German, French, Spanish, Japanese, and more) to Claude Code, Codex, or Cursor. You get clickable diagrams and live slides inside one offline HTML file (`dist/index.html`). The tool is free and MIT-licensed.

**[Try the live demo](https://presentmydiagrams.com/demo/)** · **[Browse 10 templates](https://presentmydiagrams.com/templates/)** · **[User guide and videos](010-docs/030-user-guide.md)** · **[Website](https://presentmydiagrams.com)**

## 60-second tour

<!-- video:hero -->

https://github.com/user-attachments/assets/0a58ab41-73ab-4841-b3ad-8deb7578d163

<!-- /video:hero -->

## Start in three ways

Install [Node.js 22 or newer](https://nodejs.org) and open an AI coding assistant. Keep folder paths free of `#`.

### 1. Standalone clone (recommended first run)

```bash
git clone https://github.com/kanad13/present-my-diagrams.git
cd present-my-diagrams
npm install
npm run build
```

1. Double-click `dist/index.html` to view the 10 bundled templates.
2. Open the project folder in Claude Code, Codex, or Cursor.
3. Ask for a diagram, such as: *"Draw how our checkout works."*
4. Reload `dist/index.html` after your assistant updates, lays out, and verifies the file.

### 2. No terminal (AI-assisted setup)

Paste this prompt into Claude Code, Codex, or Cursor:

> *"Clone `https://github.com/kanad13/present-my-diagrams.git` into a folder without `#` in its path, run `npm install` and `npm run build`, and tell me when `dist/index.html` is ready."*

### 3. Existing repository (Node CLI)

`@kanad13/present-my-diagrams` currently publishes to GitHub Packages (`https://npm.pkg.github.com`). GitHub Packages requires a read token (`read:packages`) in `~/.npmrc`, even for public packages. See the [user guide](010-docs/030-user-guide.md#1-install-and-open-the-viewer) for token setup and PDF export.

```bash
npm install -D @kanad13/present-my-diagrams
npx pmd init ./diagrams
npx pmd layout --dir ./diagrams && npx pmd check --dir ./diagrams && npx pmd build --dir ./diagrams
```

- **Minimal starter:**
  - Pass `--minimal` to `npx pmd init ./diagrams` to copy only the schema, hub, and building-block reference.
- **Output file:**
  - Open `diagrams/dist/index.html` in Chrome or Safari.

## Ask for a change

<!-- video:ai-update -->

https://github.com/user-attachments/assets/58129894-293b-45e3-b4f3-1d0d59e1f6b9

<!-- /video:ai-update -->

Your assistant edits structured JSON, runs offline layout without moving pinned cards, and verifies the diagram in a real browser.

## Present the same diagram as slides

<!-- video:present-and-reveal -->

https://github.com/user-attachments/assets/df0dd738-d3dc-4c97-bbfd-c78dd03fdace

<!-- /video:present-and-reveal -->

## What do you want to do?

| You want to | Say or do this | Guide |
| :--- | :--- | :--- |
| Draw a system | *"Draw how our checkout works."* | [Create with your assistant](010-docs/030-user-guide.md#3-create-and-update-diagrams-with-an-ai-agent) |
| Present it as slides | *"Make slides for new hires."* | [Present](010-docs/030-user-guide.md#4-present-walkthroughs-with-slide-view) |
| Search, zoom, and read details | Press `/`, right-drag, or click | [Explore](010-docs/030-user-guide.md#5-explore-and-inspect-diagrams) |
| Lock card placement | Drag and copy coordinates | [Arrange cards](010-docs/030-user-guide.md#6-adjust-and-pin-layouts-with-edit-layout) |
| Share or print | Send `dist/index.html` or export PDF | [Export a PDF](010-docs/030-user-guide.md#export-a-pdf) |

## Why this exists

| Alternative | Where it breaks | PresentMyDiagrams |
| :--- | :--- | :--- |
| Hand-drawn tools (`draw.io`, Lucidchart, PowerPoint) | You drag boxes and fix arrows every time systems change. | Your AI edits JSON, runs offline layout, and checks zero overlaps. |
| Static AI diagrams (chat images, plain Mermaid) | Flat pictures you cannot click, search, drill into, or present step by step. | Interactive canvas with detail drawers, search, box zoom, linked files, and live slides. |

## Built for privacy, enterprise, and Git

PresentMyDiagrams makes explicit engineering trade-offs for ownership and control.

- **Privacy-first design:**
  - The viewer runs with zero vendor servers, SaaS accounts, cloud uploads, or tracking cookies.
  - A cloud AI assistant still sends what it reads to its provider.
- **Enterprise and air-gapped hosting:**
  - Host `dist/index.html` on internal servers, intranets, SharePoint, Confluence attachments, or air-gapped networks.
  - Pair with a local or approved AI model to keep every diagram inside your organization.
- **Git-native version control:**
  - Every diagram lives as structured plain-text JSON beside your source code.
  - Diff changes in pull requests, branch alongside features, and roll back cleanly.
- **Portable offline output:**
  - One self-contained `dist/index.html` opens in Chrome or Safari with zero plugins or broken cloud links.
- **Multilingual output:**
  - Prompt in any language to create or translate diagram labels, slides, and detail panels.

## Scope and tool fit

PresentMyDiagrams focuses on structured diagrams and slide decks that stay maintained by AI assistants.

- **Freehand sketching or sticky notes:**
  - Use Excalidraw for collaborative whiteboarding.
- **Cloud vendor icons:**
  - Use draw.io when you need vendor icon packs.
- **Inline GitHub README charts:**
  - Use Mermaid for charts rendered directly inside Markdown.
- **Printable handouts:**
  - Export local landscape PDFs with `npm run export:pdf -- <id>` or `npx pmd export-pdf <id> --dir ./diagrams`.

## Key entry points

- [User guide and all 10 videos](010-docs/030-user-guide.md)
- [Tool comparison](010-docs/040-tool-comparison.md) (draw.io, Excalidraw, Mermaid, D2, tldraw)
- [Active plan](010-docs/010-plan.md) and [architectural decisions](010-docs/020-decisions.md)
- [Diagram authoring contract](030-diagrams/AGENTS.md)
- [Verification suite (`npm run verify`)](090-tests/README.md)
- [Repository rules](AGENTS.md)

## Repository map

| Folder | Role |
| :--- | :--- |
| [010-docs/](010-docs/README.md) | User guide, tool comparison, screenshots, plan, decisions, and website plan |
| [020-app/](020-app/README.md) | Single-file React Flow viewer |
| [030-diagrams/](030-diagrams/README.md) | Bundled templates, building-block reference, schema, and authoring rules |
| [040-scripts/](040-scripts/README.md) | Offline layout, CLI (`pmd`), PDF export, capture, video, and site build scripts |
| [050-site/](050-site/README.md) | Static website source for `presentmydiagrams.com` |
| [090-tests/](090-tests/README.md) | Automated checks run by `npm run verify` |

## Creator and license

[Kunal Pathak](https://www.kunal-pathak.com) created PresentMyDiagrams ([presentmydiagrams.com](https://presentmydiagrams.com)) and publishes the source at [github.com/kanad13/present-my-diagrams](https://github.com/kanad13/present-my-diagrams). The code uses the [MIT license](LICENSE). Every package bundled inside `dist/index.html` uses MIT, ISC, or BSD-3-Clause, and the viewer displays each license text under **`i`**.
