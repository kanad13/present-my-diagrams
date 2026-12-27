# PresentMyDiagrams

**Use agents to visualize work by agents.**

Architecture, processes, and workflows change fast in an agentic world. Open this free, MIT-licensed open-source repository, point your AI coding agent (Claude Code, Codex, or Cursor) at it, describe what you want in plain English, and get interactive diagrams and walkthrough presentations in one offline HTML file. Never draw a diagram by hand again: your agent keeps diagrams and presentations in sync automatically.

**[Try the live interactive demo](https://presentmydiagrams.com/demo/)** (hosts the public sample diagrams; your own diagrams stay on your computer).

## Full Walkthrough

Press play for a two-minute silent tour covering the AI workflow, step-by-step slides, drill-down navigation, zoom, search, dark mode, and layout pinning.

<!-- video:hero -->

https://github.com/user-attachments/assets/924d3bcb-6d8f-42f3-90dd-06bd90c2b30a

<!-- /video:hero -->

**What the walkthrough shows (text summary):**
- Describe a change in plain English and the AI agent updates the JSON, computes the layout, and verifies the build.
- Present step-by-step revealing slides over the exact same interactive canvas, then switch to **Overview** at any time.
- Click cards, line buttons, and port buttons to open the **Detail Drawer**, or click **Open** on a card to drill into a deeper diagram and return to the exact slide.
- Use the top-left **Diagrams** dropdown to switch between multiple diagrams and decks inside one offline `dist/index.html` file.

## Why This Exists

| What you use today | Where it breaks | What PresentMyDiagrams does instead |
| :--- | :--- | :--- |
| Hand-drawn tools (`draw.io`, Lucidchart, PowerPoint) | You place every box by hand and redo the layout whenever code or processes change. | Your AI agent edits structured JSON, runs offline layout, and verifies zero overlaps. |
| Static AI diagrams (chat images, plain Mermaid) | Dead pictures you cannot click, search, drill into, or present step by step. | Interactive canvas with detail drawers, search, box zoom, drill-down links, and live slides. |

## What You Can Ask Your Agent

| You say | Your agent builds | How readers use it |
| :--- | :--- | :--- |
| *"Draw how our checkout works."* | Interactive system diagram | Pan, zoom, search (`/`), hover neighbors, and click cards, lines, or ports for details. |
| *"Make slides to walk new hires through it."* | Walkthrough deck on the same canvas | Press `→` / `←` to step through slides; click **Overview** to explore and **Present Slides** to resume. |
| *"Explain it one piece at a time."* | Step-by-step revealing deck | Press `→` to reveal cards and delayed reply lines while the camera stays still. |
| *"Let people click into payments for detail."* | Linked multi-level diagrams | Click **Open** on a card to jump to a deeper diagram; click **Back to** to return to the exact slide and step. |
| *"Export this deck for email."* | Local PDF export (`npm run export:pdf`) | One page per slide (all steps revealed) or per diagram. |

## See Every Interaction in Action

Each silent MP4 opens with a summary card and pairs with a text walkthrough so both humans and AI agents get every detail.

### 1. Ask for a change and let the agent update it

**Prompt:** *"Add a Loyalty Program card connected to Order App."*

<!-- video:ai-update -->

https://github.com/user-attachments/assets/4026ab70-5117-4966-ab67-7a26d639a5c0

<!-- /video:ai-update -->

1. The agent adds the new card and edge to the diagram JSON in `030-diagrams/`.
2. `npm run layout` sizes and places every card without moving cards that you pinned.
3. `npm run verify` checks the rendered HTML in a real browser. Reload `dist/index.html` to see the updated diagram.

### 2. Switch between diagrams, search, and inspect details

<!-- video:switch-and-explore -->

https://github.com/user-attachments/assets/16738188-dd64-49dc-847f-e117b8c1f8ba

<!-- /video:switch-and-explore -->

1. Open the **Diagrams** dropdown at the top left to switch between every bundled diagram and deck inside `dist/index.html`.
2. Press `/` (or `Cmd/Ctrl+K`) to search cards by title, tag, subtitle, or ID and jump straight to a match.
3. Hover a card in Overview to highlight direct neighbors, or click any card, line button, or port button to open the **Detail Drawer** on the right.

### 3. Present slides over the exact same live diagram

<!-- video:present-and-reveal -->

https://github.com/user-attachments/assets/87f3af22-7a1d-4f16-9b10-f150f523c6f2

<!-- /video:present-and-reveal -->

1. Slides frame one part of the diagram and dim the rest while keeping the camera still across reveal steps.
2. Press `→` (`Next`) to reveal upcoming cards and delayed reply lines one step at a time.
3. Click **Overview** (or press `Esc` / `0`) to explore the entire diagram freely, then click **Present Slides** to resume the exact step.

### 4. Drill into deeper diagrams and zoom to any area

<!-- video:drill-and-zoom -->

https://github.com/user-attachments/assets/37175806-e49f-47b7-bac6-4ed417c315ee

<!-- /video:drill-and-zoom -->

1. Click **Open** on a linked card to jump into a deeper diagram; click **Back to** at the top left (or browser Back) to return to the exact slide and step.
2. **Right-drag** a box around any region to zoom smoothly into it.
3. **Double right-click** to reset back to the active slide or the full diagram.

### 5. Customize dark mode and pin manual layout tweaks

<!-- video:theme-and-pin -->

https://github.com/user-attachments/assets/c9e094f2-5140-4046-9da9-8a3816be3eb6

<!-- /video:theme-and-pin -->

1. Toggle **Theme** (`System`, `Light`, or `Dark`) in the top bar.
2. Drag any card to adjust spacing, then open **Edit Layout** in the top bar and click **Copy Positions**.
3. Paste that JSON to your AI agent so future runs of `npm run layout` keep those cards pinned in place.

![Dark mode view of the Multi-AZ High-Availability VPC diagram](010-docs/010-assets/060-dark-mode-vpc.png)

## Inside `dist/index.html`: Screen Map

When you open the [live demo](https://presentmydiagrams.com/demo/) or double-click `dist/index.html`, five control zones appear:

- **Top bar:**
  - **Brand & Diagrams** dropdown (top left): Switch between all bundled diagrams and decks inside the single HTML file.
  - **Search** (`/` or `Cmd/Ctrl+K`): Find any card by title, tag, subtitle, or ID and center the camera on it.
- **Canvas:**
  - **Hover** a card in Overview for its quick note and neighbor highlighting.
  - **Click** a card, line button, or port button to open the **Detail Drawer** on the right.
  - **Click Open** on a linked card to jump to a deeper diagram; click **Back to** (top left) to return to the exact slide and step.
  - **Right-drag** a box to zoom in; **double right-click** to reset the zoom.
- **Bottom-center bar (on diagrams with slides):**
  - **Prev / Next** (`←` / `→`) step through reveal steps and slides.
  - **Slide X / Y** counter opens a slide picker to jump directly to any slide.
  - **Overview / Present Slides** (`Esc` or `0`) toggles between full-canvas exploration and slide presentation over the same diagram.
- **Bottom-left bar:**
  - Zoom slider, zoom presets, **`?`** (all keyboard and mouse shortcuts), and **`i`** (overview, website, GitHub, creator website, and licenses).
- **Bottom-right dock (above React Flow attribution):**
  - **Map**: Show or hide the minimap directly above the dock.
  - **Settings** (gear icon): Cycle **Theme** (`System`, `Light`, `Dark`), toggle **Pause Motion**, or open **Edit Layout** (drag cards and **Copy Positions**).

## Try It Locally in 30 Seconds

You need [Node.js 22 or newer](https://nodejs.org), which includes `npm`. Clone into a folder whose path has no `#` character.

1. Run `npm install && npm run build`.
2. Double-click `dist/index.html`. It opens **Start Here: Diagram & Slide Hub** with zero servers, accounts, or network requests.
3. Slide 1 displays an overview card and all 10 templates (C4 Container, Multi-AZ VPC, Multi-Plane Cloud App, Event-Driven Microservices, Dual-Path RAG Pipeline, Orders Data Model, Cross-Functional Swimlane, Release Promotion Policy, Presentation Slide Layouts, and Building Block Reference). Click **Open** on any card and return with the **Back to** pill.
4. Or install the Node CLI package from GitHub Packages (`@kanad13/present-my-diagrams`) in any existing repository:
   ```bash
   npx @kanad13/present-my-diagrams init ./diagrams
   cd diagrams && npx pmd layout && npx pmd check && npx pmd build
   ```
4. Open the folder with your AI coding agent (Claude Code, Codex, or Cursor) and describe your system in plain English:
   - *"Draw our checkout flow: API, payment retry queue, orders table, and the fraud scoring we plan to add."*
   - *"Make slides that walk new hires through our checkout flow."*
   - *"Explain our checkout flow one piece at a time, and let people click into payments."*

## Boundaries (What This Is Not)

- **Not a hosted collaborative editor:** The [live demo](https://presentmydiagrams.com/demo/) serves a read-only demo of the public samples. Your own diagrams, layout, checks, and PDF export run 100% locally in one offline HTML file with no servers or multi-user editing.
- **Not a freehand drawing tool:** No drawing pen, sticky notes, or cloud icon packs. Your AI agent writes closed-schema JSON and an offline layout engine places every card.
- **Not PowerPoint:** Export runs through `npm run export:pdf -- <id>` on your machine. There are no in-browser export buttons and no `.pptx` export.

## Where to Go Next

- **Use every control and workflow:** [User guide](010-docs/030-user-guide.md)
- **Commands, pipeline diagram, and folder layout:** [Documentation & contributor reference](010-docs/README.md)
- **Compare with draw.io, Excalidraw, Mermaid, D2, and tldraw:** [Tool comparison](010-docs/040-tool-comparison.md)
- **Read the diagram format and templates:** [Diagrams & templates index](030-diagrams/README.md), [authoring rules](030-diagrams/AGENTS.md), and [schema](030-diagrams/010-schema.json)
- **Change the viewer or scripts:** [Repository rules](AGENTS.md), [viewer architecture](020-app/README.md#architecture-and-how-to-extend), [scripts](040-scripts/README.md), [website source](050-site/README.md), and [checks](090-tests/README.md)
- **Plan and design decisions:** [Plan](010-docs/010-plan.md) and [decisions](010-docs/020-decisions.md)

## Creator and License

[Kunal Pathak](https://www.kunal-pathak.com) created PresentMyDiagrams ([presentmydiagrams.com](https://presentmydiagrams.com)) and publishes the source at [github.com/kanad13/present-my-diagrams](https://github.com/kanad13/present-my-diagrams). The code uses the [MIT license](LICENSE). Every package inside `dist/index.html` uses the MIT, ISC, or BSD-3-Clause license, and the file carries each license text. Select **`i`** in the bottom-left bar to view credits and licenses.
