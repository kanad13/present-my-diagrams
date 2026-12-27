# PresentMyDiagrams

**Your AI assistant draws the diagram. You click through it and present it.**

Describe a system or a process in plain English to Claude Code, Codex, or Cursor. You get interactive diagrams and slide walkthroughs in one HTML file that opens offline. It is free and MIT-licensed.

**[Try the live demo](https://presentmydiagrams.com/demo/)** · **[How to do each task, with videos](010-docs/030-user-guide.md)** · **[Website](https://presentmydiagrams.com)**

## One-minute tour

<!-- video:hero -->

https://github.com/user-attachments/assets/0a58ab41-73ab-4841-b3ad-8deb7578d163

<!-- /video:hero -->

## Start in three steps

You need [Node.js 22 or newer](https://nodejs.org) and an AI coding assistant.

1. **Get it.** Run these once:

   ```bash
   git clone https://github.com/kanad13/present-my-diagrams.git
   cd present-my-diagrams
   npm install
   npm run build
   ```

2. **Look.** Double-click `dist/index.html` to open the sample diagrams.
3. **Ask.** Open the `present-my-diagrams` folder in your assistant and say *"Draw how our checkout works."* The assistant reads the rules in this folder, draws, checks, and rebuilds. Reload `dist/index.html` to see your diagram.

To use it inside an existing repository instead, install the package from GitHub Packages. GitHub asks for an access token even for public packages, so [set up npm for GitHub Packages](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry) first. The `init` command creates the `diagrams` folder, and `pmd` arranges, checks, and builds its diagrams:

```bash
npx @kanad13/present-my-diagrams init ./diagrams
cd diagrams && npx pmd layout && npx pmd check && npx pmd build
```

## Ask for a change

<!-- video:ai-update -->

https://github.com/user-attachments/assets/58129894-293b-45e3-b4f3-1d0d59e1f6b9

<!-- /video:ai-update -->

The assistant updates the diagram file, arranges the cards without moving the ones you pinned, and checks the result in a real browser.

## Present the same diagram

<!-- video:present-and-reveal -->

https://github.com/user-attachments/assets/df0dd738-d3dc-4c97-bbfd-c78dd03fdace

<!-- /video:present-and-reveal -->

## What do you want to do?

| You want to | Say or do this | Watch and learn |
| :--- | :--- | :--- |
| Draw a system | *"Draw how our checkout works."* | [Create with your assistant](010-docs/030-user-guide.md#3-create-and-update-diagrams-with-an-ai-agent) |
| Walk people through it | *"Make slides for new hires."* | [Present](010-docs/030-user-guide.md#4-present-walkthroughs-with-slide-view) |
| Find and read details | Search, zoom, and click | [Explore](010-docs/030-user-guide.md#5-explore-and-inspect-diagrams) |
| Place a card yourself | Drag it and copy its position | [Arrange cards](010-docs/030-user-guide.md#6-adjust-and-pin-layouts-with-edit-layout) |
| Send it to someone | Send the HTML file, or export a PDF | [Export a PDF](010-docs/030-user-guide.md#export-a-pdf) |

## Why This Exists

| What you use today | Where it breaks | What PresentMyDiagrams does instead |
| :--- | :--- | :--- |
| Hand-drawn tools (`draw.io`, Lucidchart, PowerPoint) | You place every box by hand and redo the layout whenever code or processes change. | Your AI agent edits structured JSON, runs offline layout, and verifies zero overlaps. |
| Static AI diagrams (chat images, plain Mermaid) | Dead pictures you cannot click, search, drill into, or present step by step. | Interactive canvas with detail drawers, search, box zoom, drill-down links, and live slides. |

## Limits

- **No shared editing:** the [live demo](https://presentmydiagrams.com/demo/) is read-only. Your own diagrams stay on your computer.
- **No freehand drawing:** no pen, sticky notes, or cloud icon packs. The assistant writes the content and the layout engine places it.
- **No PowerPoint:** `npm run export:pdf -- <id>` makes a PDF on your computer.

## Where to go next

- [User guide](010-docs/030-user-guide.md): every task, with a video
- [Tool comparison](010-docs/040-tool-comparison.md): draw.io, Excalidraw, Mermaid, D2, and tldraw
- [Repository rules](AGENTS.md) for people and AI assistants who change this project

## Repository map

| Folder | What is in it |
| :--- | :--- |
| [010-docs/](010-docs/README.md) | User guide, plan, and decisions |
| [020-app/](020-app/README.md) | The viewer |
| [030-diagrams/](030-diagrams/README.md) | Your diagrams and the bundled samples |
| [040-scripts/](040-scripts/README.md) | Layout, build, export, and capture commands |
| [050-site/](050-site/README.md) | The website |
| [090-tests/](090-tests/README.md) | Checks: run `npm run verify` |

## Creator and License

[Kunal Pathak](https://www.kunal-pathak.com) created PresentMyDiagrams ([presentmydiagrams.com](https://presentmydiagrams.com)) and publishes the source at [github.com/kanad13/present-my-diagrams](https://github.com/kanad13/present-my-diagrams). The code uses the [MIT license](LICENSE). Every package inside `dist/index.html` uses the MIT, ISC, or BSD-3-Clause license, and the file carries each license text. Select **`i`** in the bottom-left bar to view credits and licenses.
