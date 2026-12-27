# Documentation & Contributor Reference (`010-docs/`)

## Purpose

Holds user-facing documentation (illustrated user guide, local screenshots, and tool comparison), repository governance records (active plan and design decisions), and the command/pipeline reference for contributors.

## Start Here

New readers start with [030-user-guide.md](030-user-guide.md) and [040-tool-comparison.md](040-tool-comparison.md). Contributors and agents also read [010-plan.md](010-plan.md) and [020-decisions.md](020-decisions.md).

## How the Pipeline Works

```mermaid
---
title: "PresentMyDiagrams Authoring and Build Pipeline"
---
flowchart LR
  classDef default fill:#64748B1F,stroke:#64748B,stroke-width:1.5px;
  classDef c1 fill:#2563EB24,stroke:#3B82F6,stroke-width:2px;
  classDef c2 fill:#7C3AED24,stroke:#8B5CF6,stroke-width:1.5px;
  classDef c3 fill:#05966924,stroke:#10B981,stroke-width:1.5px;
  classDef c4 fill:#D9770624,stroke:#F59E0B,stroke-width:1.5px;
  classDef c5 fill:#DC262624,stroke:#EF4444,stroke-width:2px;

  Prompt["1. Describe System<br/>Plain-English prompt"]:::c1
  Json["2. Edit Diagram JSON<br/>Closed schema"]:::c2
  Layout["3. Offline Layout<br/>npm run layout"]:::c3
  Verify["4. Automated Checks<br/>npm run verify"]:::c4
  Html["5. Open Offline HTML<br/>dist/index.html"]:::c5

  Prompt -->|"AI edits"| Json
  Json -->|"card content"| Layout
  Layout -->|"positions"| Verify
  Verify -->|"builds and tests"| Html
```

## Commands

| Command | Action |
| :--- | :--- |
| `npm run dev` | Starts a local server that reloads after each edit. |
| `npm run layout -- <id>` | Sizes and places the cards of one diagram. Without `-- <id>`, it handles every diagram. |
| `npm run build` | Checks viewer types and writes `dist/index.html`. Does not check diagram files. |
| `npm run setup:browser` | Downloads Chromium (and WebKit on macOS) for PDF export and browser checks. Run once. |
| `npm run verify` | Runs [every check](../090-tests/README.md), including a fresh build. |
| `npm run export:pdf -- <id>` | Builds the viewer and writes `exports/<id>.pdf`. |
| `npm run videos:record` | Records the MP4 demo videos into `exports/videos/`. Needs `ffmpeg` and uploads nothing. |
| `npm run videos:publish` | Uploads videos to the GitHub storage issue and writes addresses into `README.md`. Needs signed-in `gh`. |
| `npm run capture:docs` | Refreshes screenshots in `010-docs/010-assets/` from `dist/index.html`. |
| `npm run capture:site` | Refreshes website PNGs, `030-og-image.png`, and template previews in `050-site/`. |

## Repository Layout

| Path | Role |
| :--- | :--- |
| [010-docs/](README.md) | User guide, tool comparison, screenshots, plan, and decisions |
| [020-app/](../020-app/README.md) | The React + React Flow + Tailwind CSS viewer bundled by Vite |
| [030-diagrams/](../030-diagrams/README.md) | Diagram JSON files, closed schema, and authoring rules |
| [040-scripts/](../040-scripts/README.md) | Offline `elkjs` layout, PDF export, screenshot, video, and website build scripts |
| [050-site/](../050-site/README.md) | Static SEO website guides and assets for `presentmydiagrams.com` |
| [090-tests/](../090-tests/README.md) | Automated structural, schema, unit, visual, navigation, export, and site checks |

## Contents

- [AGENTS.md](AGENTS.md): Scope guard and rules for plan and decision records.
- [010-assets/README.md](010-assets/README.md): Local Retina PNG screenshots captured from `dist/index.html`.
- [010-plan.md](010-plan.md): Active milestone, acceptance checks, and next runnable action.
- [020-decisions.md](020-decisions.md): Fixed project context and active architectural decisions.
- [030-user-guide.md](030-user-guide.md): Illustrated guide for viewing, navigating, and authoring diagrams.
- [040-tool-comparison.md](040-tool-comparison.md): Comparison with draw.io, Excalidraw, Mermaid, D2, and tldraw, including where each is stronger.
- [050-website-content.md](050-website-content.md): What the website says, on which page, and why.

## Navigation

- Parent: [../README.md](../README.md)
- Diagram authoring rules: [../030-diagrams/AGENTS.md](../030-diagrams/AGENTS.md)
- Verification suite: [../090-tests/README.md](../090-tests/README.md)
