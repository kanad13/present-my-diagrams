# PresentMyDiagrams

**Say it. Your AI draws it. You present it.**

Describe a system, workflow, or plan in any language (English, German, French, Spanish, Japanese, and more) to Claude Code, Codex, or Cursor. You get clickable diagrams and live slides inside one offline HTML file (`dist/index.html`). The tool is free and MIT-licensed.

**[Try the live demo](https://presentmydiagrams.com/demo/)** · **[Browse 10 templates](https://presentmydiagrams.com/templates/)** · **[User guide and videos](010-docs/030-user-guide.md)** · **[Website](https://presentmydiagrams.com)**

## See it generated in 60 seconds

<!-- video:hero -->

https://github.com/user-attachments/assets/612ab764-dd81-45da-b534-0efbfbfd4a75

<!-- /video:hero -->

## Start in three ways

Install [Node.js 22.12 or newer](https://nodejs.org) and open Claude Code, Codex, or Cursor. Keep folder paths free of `#`.

### 1. Install the npm package in your repository (recommended)

No account or access token is required.

```bash
npm install -D present-my-diagrams
npx pmd init ./diagrams
npx pmd layout --dir ./diagrams && npx pmd check --dir ./diagrams && npx pmd build --dir ./diagrams
```

1. Open `diagrams/dist/index.html` in Chrome or Safari to browse the 10 bundled templates.
2. Open your repository in Claude Code, Codex, or Cursor.
3. Paste a prompt such as: *"Read diagrams/AGENTS.md. Draw our authentication flow from src/auth/ with slides, and build diagrams/dist/index.html."*
4. Commit `diagrams/030-diagrams/*.json` to Git so diagrams stay versioned beside your code.

- **Package commands and upgrades:**
  - See [1. Install and Open the Viewer](010-docs/030-user-guide.md#1-install-and-open-the-viewer) for the folder layout, full CLI table, `package.json` shortcut, PDF export, and upgrade steps.

### 2. No terminal (AI-assisted setup)

Paste this prompt into Claude Code, Codex, or Cursor:

> *"Install `present-my-diagrams` as a dev dependency, run `npx pmd init ./diagrams` and `npx pmd build --dir ./diagrams`, and tell me when `diagrams/dist/index.html` is ready."*

### 3. Clone the source repository

Clone this repository when you want to customize the viewer code or run the full browser verification suite:

```bash
git clone https://github.com/kanad13/present-my-diagrams.git
cd present-my-diagrams
npm install
npm run build
```

Double-click `dist/index.html` to view the templates. Open this folder in your AI assistant and describe your diagram.

## Ask for a change

<!-- video:ai-update -->

https://github.com/user-attachments/assets/4f500f40-d07b-413e-85e2-502905e1cbcd

<!-- /video:ai-update -->

Your assistant edits structured JSON, runs offline layout without moving pinned cards, and verifies the diagram in a real browser.

## Present the same diagram as slides

<!-- video:present-and-reveal -->

https://github.com/user-attachments/assets/e90e3491-563b-4927-97fb-f043f6c20f23

<!-- /video:present-and-reveal -->

## What do you want to do?

| You want to | Say or do this | Guide |
| :--- | :--- | :--- |
| Generate a diagram from code | *"Read diagrams/AGENTS.md. Map src/checkout/ with slides."* | [Create with your assistant](010-docs/030-user-guide.md#3-create-and-update-diagrams-with-an-ai-agent) |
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
  - A Content Security Policy inside `dist/index.html` makes the browser block background network requests.
  - A cloud AI assistant still sends what it reads to its provider.
- **Enterprise and air-gapped hosting:**
  - Host `dist/index.html` on internal web servers, intranets, file shares, or air-gapped networks.
  - SharePoint and Confluence can download HTML files instead of showing them, so test your platform first.
  - Pair with a local or approved AI model to keep every diagram inside your organization.
  - See [Using PresentMyDiagrams at work](https://presentmydiagrams.com/enterprise/) for network use, releases, licenses, and limits.
  - Report a vulnerability through the [security policy](.github/SECURITY.md).
- **Git-native version control:**
  - Every diagram lives as structured plain-text JSON beside your source code.
  - Diff changes in pull requests, branch alongside features, and roll back cleanly.
- **Portable offline output:**
  - One self-contained `dist/index.html` opens in Chrome or Safari with zero plugins or broken cloud links.
- **Multilingual output:**
  - Prompt in any language to create or translate diagram labels, slides, and detail panels.

## Scope and tool fit

PresentMyDiagrams focuses on structured diagrams and slide decks maintained by AI assistants.

- **Freehand sketching or sticky notes:**
  - Use Excalidraw for collaborative whiteboarding.
- **Cloud vendor icons:**
  - Use draw.io when you need vendor icon packs.
- **Inline GitHub README charts:**
  - Use Mermaid for charts rendered directly inside Markdown.
- **Printable handouts:**
  - Export local landscape PDFs with `npx pmd export-pdf <id> --dir ./diagrams` or `npm run export:pdf -- <id>`.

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
