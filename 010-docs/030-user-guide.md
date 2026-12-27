# PresentMyDiagrams User Guide

PresentMyDiagrams lets your AI assistant draw diagrams and slides. You describe a process in one sentence, and you get one file that opens in your browser. This guide pairs short silent videos with steps you can run.

<!-- video:hero -->

https://github.com/user-attachments/assets/1e68f70d-c131-473a-a971-bced29a0ef57

<!-- /video:hero -->

## What do you want to do?

| Goal | Section |
| :--- | :--- |
| Install standalone or inside an existing repo | [1. Install and Open the Viewer](#1-install-and-open-the-viewer) |
| Pick between diagram, deck, reveal, or linked files | [2. Choose Your Outcome](#2-choose-your-outcome) |
| Create or edit a diagram with an AI assistant | [3. Create and Update Diagrams with an AI Agent](#3-create-and-update-diagrams-with-an-ai-agent) |
| Present slides or export a PDF | [4. Present Walkthroughs with Slide View](#4-present-walkthroughs-with-slide-view) |
| Search, zoom, read details, change theme, or use shortcuts | [5. Explore and Inspect Diagrams](#5-explore-and-inspect-diagrams) |
| Drag cards and lock their positions | [6. Adjust and Pin Layouts with Edit Layout](#6-adjust-and-pin-layouts-with-edit-layout) |
| Learn every card, table, group, port, and line kind | [7. Visual Building Blocks](#7-visual-building-blocks) |
| Solve common problems | [8. Troubleshooting](#8-troubleshooting) |

## 1. Install and Open the Viewer

Install [Node.js 22.12 or newer](https://nodejs.org) (which includes `npm`) and open an AI coding assistant such as Claude Code, Codex, or Cursor. Keep folder paths free of `#`.

### Quickest: install, then ask

1. Run `npm install -g present-my-diagrams`.
2. Open Claude Code, Codex, or Cursor in your folder and ask: *"Use PresentMyDiagrams to draw how a pizza order gets to my door, as slides. Then open it."*

Keep the name PresentMyDiagrams in your sentence. Without the name, the assistant draws something else. If `npm install -g` reports `EACCES`, follow [npm's guide to permission errors](https://docs.npmjs.com/resolving-eacces-permissions-errors-when-installing-packages-globally).

### Option A: Set up the folder by hand

Run `present-my-diagrams` from public npm with zero tokens or account setup. The commands add only a `diagrams/` folder. In a JavaScript project, `npm install -D present-my-diagrams` also pins the version.

```bash
npx -y present-my-diagrams init ./diagrams
npx -y present-my-diagrams layout --dir ./diagrams
npx -y present-my-diagrams check --dir ./diagrams
npx -y present-my-diagrams build --dir ./diagrams
```

Open `diagrams/dist/index.html` in Chrome or Safari. The viewer opens on **Start Here**, which shows an everyday example. Press **Next** for links to nine templates and the building-block reference. Use **Diagrams** at the top left to switch files anytime.

<!-- video:pick-a-template -->

https://github.com/user-attachments/assets/c4c6f0c1-652e-4739-8df5-2b5ca7716c09

<!-- /video:pick-a-template -->

![Start Here slide 1: a pizza order drawn as step cards](010-assets/010-start-here-slide.png)

- **What `init` creates:**
  - `diagrams/AGENTS.md` and `diagrams/README.md` tell Claude Code, Codex, and Cursor how to run `pmd`.
  - `diagrams/030-diagrams/AGENTS.md` holds standalone authoring rules with zero external repository links.
  - `diagrams/030-diagrams/010-schema.json` describes the diagram format, next to the bundled templates.
  - Pass `--minimal` to get only the schema, the sample hub, and the building-block reference.
  - Run `npx -y present-my-diagrams init .` to place the workspace at the repository root.
- **CLI command reference:**

| Command | Purpose |
| :--- | :--- |
| `npx -y present-my-diagrams init [dir] [--minimal]` | Scaffold a `030-diagrams/` workspace with all templates or the minimal starter set. |
| `npx -y present-my-diagrams layout [id] [--dir <path>]` | Size cards from text and place unpinned nodes without moving pinned cards. |
| `npx -y present-my-diagrams check [--dir <path>]` | Validate every file in `030-diagrams/` against `010-schema.json` and links. |
| `npx -y present-my-diagrams build [--dir <path>]` | Bundle `030-diagrams/` into `dist/index.html` for offline viewing. It keeps a page that another tool built there. |
| `npx -y present-my-diagrams export-pdf <id> [--dir <path>]` | Print one diagram or deck to `exports/<id>.pdf` (requires Playwright). |
| `npx -y present-my-diagrams --version` / `--help` | Print the installed version or command usage. |

- **Shortcut in `package.json`:**

```json
{
  "scripts": {
    "diagrams": "pmd layout --dir ./diagrams && pmd check --dir ./diagrams && pmd build --dir ./diagrams"
  }
}
```

- **Diagrams from your existing repo:**
  - *"Read diagrams/AGENTS.md. Map our authentication flow from src/auth/ with slides and build diagrams/dist/index.html."*
  - *"Adapt 040-multi-az-vpc to our production setup, and rebuild."*
  - Commit `diagrams/030-diagrams/*.json` to Git.
  - Rebuild `diagrams/dist/index.html` when you need it, or ignore the file in Git.
- **Upgrade the viewer later:**
  - Run `npx -y present-my-diagrams@latest build --dir ./diagrams`.
  - Upgrading updates the viewer and CLI without modifying your diagram JSON files.

### Option B: No terminal

Paste this prompt into Claude Code, Codex, or Cursor:

> *"Run `npx -y present-my-diagrams init ./diagrams` and `npx -y present-my-diagrams build --dir ./diagrams`, and tell me when `diagrams/dist/index.html` is ready."*

### Option C: Clone the source repository

Clone this repository when you want to customize viewer components or run the full browser verification suite:

1. Run `git clone https://github.com/kanad13/present-my-diagrams.git && cd present-my-diagrams`.
2. Run `npm install && npm run build`.
3. Double-click `dist/index.html`. It opens offline with zero server or account.

- **Browser checks and PDF setup:**

| Platform | Command |
| :--- | :--- |
| macOS or Windows | `npm run setup:browser` |
| Linux | `npx playwright install --with-deps chromium` |

## 2. Choose Your Outcome

Describe what you want in plain words. Your assistant picks the matching format and confirms the choice in one line before editing.

| You say | Result | Sample to inspect |
| :--- | :--- | :--- |
| *"Draw how our order system fits together."* | Interactive diagram | Multi-AZ High-Availability VPC |
| *"Draw our order system. I also want to present it."* | Diagram plus slides | Multi-AZ High-Availability VPC |
| *"Make slides that walk the team through our plan."* | Deck opening on Slide 1 | Presentation Slide Layouts |
| *"Explain the flow one piece at a time."* | Revealing deck | Presentation Slide Layouts, slide 3 |
| *"Let people click into payments for detail."* | Linked diagrams | Orders Data Model from Start Here |

- **Adjusting the choice:**
  - Combine goals, such as presenting step by step with linked payment details.
  - Reply with a plain correction, such as *"no slides, only the diagram."*
  - Change the default format in [the authoring rules](../030-diagrams/AGENTS.md#choose-the-outcome).

![Start Here as one canvas: the pizza order, the examples, and the two setup steps](010-assets/020-start-here-overview.png)

## 3. Create and Update Diagrams with an AI Agent

Open your workspace folder in Claude Code, Codex, or Cursor and describe your system or edit. Your assistant edits one JSON file in `030-diagrams/`, lays out the cards, checks the file, and builds the page. The assistant marks missing facts as `to confirm`.

<!-- video:ai-update -->

https://github.com/user-attachments/assets/e37c52dc-e2e2-482f-a285-0a65ee8f6c8b

<!-- /video:ai-update -->

- **Example prompts:**
  - Create: *"Draw our checkout process: cart, payment API, orders database, and a planned fraud service."*
  - Update: *"Add a Loyalty Program card connected to API Service."*
  - Slides: *"Let me present Multi-AZ VPC in four slides."*
  - Links: *"Let readers click the database card to open its schema."*
- **Workspace hygiene:**
  - Follow [Starting a Clean User Workspace](../030-diagrams/AGENTS.md#starting-a-clean-user-workspace) when removing bundled samples.
- **Privacy and enterprise hosting:**
  - Diagrams stay as plain-text JSON on your computer or internal server with zero uploads or tracking.
  - Pair with a local or approved AI model to keep every file inside your organization.
  - A cloud AI assistant still sends what it reads to its provider.

## 4. Present Walkthroughs with Slide View

A diagram with slides displays a slide bar at the bottom center. Slide View frames one part of the diagram and fades the rest.

### Step through and jump slides

<!-- video:present-and-reveal -->

https://github.com/user-attachments/assets/b7be24b0-ba5e-4e33-8bbc-3d9177c00b68

<!-- /video:present-and-reveal -->

- **Moving through slides:**
  - Select **Next** or **Prev**, or press `ArrowRight` and `ArrowLeft`.
  - Press `Home` for the first slide and `End` for the last slide.
  - Select the slide counter to jump directly to any slide.
- **Checking the full canvas:**
  - Select **Overview** or press `Escape` to inspect all cards.
  - Select **Present Slides** or press an arrow key to resume on the same step.
- **Progressive reveals:**
  - Each step reveals new cards while keeping the view still.

![Stacked split slide at step 2 of 3, with the delayed receipt line still hidden](010-assets/080-reveal-steps.png)

![Presentation Slide Layouts Slide 3 fully revealed in Slide View](010-assets/050-slide-walkthrough.png)

### Export a PDF

- **Standalone clone:**
  - Run `npm run export:pdf -- <id>`, such as `040-multi-az-vpc`.
  - Find the output file at `exports/<id>.pdf`.
- **Existing repository CLI:**
  - Install Playwright and Chromium once with `npm install -D playwright && npx playwright install chromium`.
  - Run `npx -y present-my-diagrams export-pdf <id> --dir ./diagrams`.
- **PDF contents:**
  - Each slide prints as one landscape page with every reveal step visible.
  - Export each linked diagram separately.

## 5. Explore and Inspect Diagrams

Rest the pointer on any control to read its tooltip and shortcut key.

### Find a card and show the map

<!-- video:find-a-card -->

https://github.com/user-attachments/assets/4b98fb4d-528c-4e3a-898d-3cfc09a43063

<!-- /video:find-a-card -->

- **Searching:**
  - Press `/` or `Cmd/Ctrl+K` and type a title, tag, subtitle, or ID.
  - Press `ArrowDown` and `Enter` to jump to the match.
- **Overview map:**
  - Select **Map** to toggle the small map, and drag inside it to pan.

### Zoom to an area

- **Box zoom:**
  - Hold the right mouse button, drag a box, and release.
  - Press `Escape` to cancel the box.
- **Reset and alternate controls:**
  - Press `0` or select **Fit View** to display the entire diagram.
  - Double right-click empty canvas to reframe the current slide or diagram.
  - Use scroll, pinch, `+`, `-`, or the bottom-left zoom controls without a right button.

![Drawing a box around part of the Multi-AZ High-Availability VPC diagram to zoom into it](010-assets/120-zoom-to-area.png)

### Inspect details and neighbors

<!-- video:line-details -->

https://github.com/user-attachments/assets/f9c8834f-e7dc-4fb9-b431-26e02222fd9f

<!-- /video:line-details -->

- **Detail drawer:**
  - Select any card, line, or port button to open details.
  - Click outside the drawer or press `Escape` to close it.
- **Neighbor focus:**
  - Point at a card in Overview to fade unrelated cards.

![Detail drawer opened from the failover rule button on a line](010-assets/030-interactive-drawer.png)

### Open a deeper diagram

<!-- video:drill-and-zoom -->

https://github.com/user-attachments/assets/ab89b39a-358c-487b-b023-fc546996bdb1

<!-- /video:drill-and-zoom -->

- **Drill down and return:**
  - Select **Open** on a linked card, or **Open diagram** in the detail drawer.
  - Select **Back to** at the top left (or use browser Back) to restore your exact slide and step.
  - Select **All examples** at the top left to return to Start Here.
  - The button reads **Home** when your own diagram comes first.

![The Orders Data Model diagram with the Back to button at the top left](010-assets/090-linked-diagram.png)

### Change theme and motion

<!-- video:dark-theme -->

https://github.com/user-attachments/assets/4ca6e888-1503-4e1e-b1d9-5cba1d88eab6

<!-- /video:dark-theme -->

- **Display settings:**
  - Select **Settings** at the bottom right, then select **Theme** (`System`, `Light`, or `Dark`).
  - Select **Pause Motion** to stop animated dots, pulsing statuses, and zoom animations.
  - Motion starts paused when your system requests reduced motion.

![Dark mode view of the Multi-AZ High-Availability VPC diagram](010-assets/060-dark-mode-vpc.png)

### Shortcuts, video links, and licenses

<!-- video:shortcuts-help -->

https://github.com/user-attachments/assets/2515e3c0-e794-4348-a9b6-5a87b5dcc20c

<!-- /video:shortcuts-help -->

- **Built-in help:**
  - Select **?** for keyboard shortcuts and a link to how-to videos.
  - Select **i** for the website, how-to videos, GitHub repository, creator credit, and **Show licenses**.

| Key | Action |
| :--- | :--- |
| `/` or `Cmd/Ctrl+K` | Search for a card |
| `0` | Show the whole diagram |
| `+` / `-` | Zoom in or out |
| `Right-drag` | Zoom to a box |
| `Double right-click` | Reset the zoom |
| `ArrowRight` / `ArrowLeft` | Next or previous step or slide |
| `Home` / `End` | First or last slide |
| `Enter` | Open the details of the focused card or line |
| `?` | Show the shortcut list |
| `Escape` | Close the top layer, in this order: zoom box, slide list, popup, detail drawer, Edit Layout, Slide View |

## 6. Adjust and Pin Layouts with Edit Layout

Dragging a card in the browser leaves the JSON file unchanged. Copy moved coordinates to your assistant to lock them permanently.

<!-- video:pin-positions -->

https://github.com/user-attachments/assets/5a7cfb1e-986e-47e3-ba08-702ed37f05c4

<!-- /video:pin-positions -->

1. Drag the cards. Hold `Shift` and drag a box to move several together.
2. Open **Settings**, select **Edit Layout**, and select **Copy Positions**.
3. Copy the text from the fallback box if your browser blocks clipboard access.
4. Paste the coordinates to your assistant and ask: *"Apply these positions and verify."*

- **Pinning behavior:**
  - Saved cards stay pinned on future layout runs until you ask your assistant to unpin them.

![Search results and Edit Layout panel with Copy Positions](010-assets/040-edit-layout-and-search.png)

## 7. Visual Building Blocks

Diagrams use text, borders, and six semantic tones. Select Building Block Reference at the bottom of the dropdown to view all elements together.

![One of every card, port, and line kind in the Building Block Reference diagram](010-assets/110-building-blocks.png)

| Element | Role |
| :--- | :--- |
| **Card** | Service, queue, decision, or team step. |
| **Table** | Database table with field-level ports. |
| **Planned item** | Dashed card for future capabilities. |
| **Group** | Dashed frame around related cards (max 2 nested levels). |
| **Text card** | 1–6 short bullets for slides or notes. |
| **Port** | Connection point, plain, labeled, or clickable button. |
| **Line** | Static, animated traffic, policy button, or endpoint-metric handoff. |

## 8. Troubleshooting

- **Diagram missing from the dropdown:**
  - Run `npm run build` (or `npx -y present-my-diagrams build --dir ./diagrams`) and reload.
  - Confirm the file sits directly inside `030-diagrams/` and ends in `.json`.
- **Schema error reported:**
  - Run `npm run check:schema` (or `npx -y present-my-diagrams check --dir ./diagrams`).
  - Read the message for the exact file, ID, and rule.
- **Line crosses a card or label:**
  - Ask your assistant to move the port to `top` or `bottom`.
  - Pin cards farther apart using [section 6](#6-adjust-and-pin-layouts-with-edit-layout).
- **Blank page:**
  - Open the file in Chrome or Safari.
  - Run `npx vite preview` if company policy blocks local scripts.
- **Viewer customization:**
  - Follow [the extension steps](../020-app/README.md#architecture-and-how-to-extend).
