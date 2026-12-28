# PresentMyDiagrams User Guide

PresentMyDiagrams lets your AI assistant draw diagrams and slides. You describe your subject in one sentence, and you get one file that opens in your browser. This guide pairs short silent videos with steps you can run.

<!-- video:hero -->

https://github.com/user-attachments/assets/9ae08c5b-a658-4a11-b77a-ac02c2246370

<!-- /video:hero -->

## What do you want to do?

| Goal | Section |
| :--- | :--- |
| Draw your first diagram | [1. Make Your First Diagram](#1-make-your-first-diagram) |
| Pick between diagram, deck, reveal, or linked files | [2. Choose Your Outcome](#2-choose-your-outcome) |
| Create or edit a diagram with an AI assistant | [3. Create and Update Diagrams with an AI Agent](#3-create-and-update-diagrams-with-an-ai-agent) |
| Present slides or export a PDF | [4. Present Walkthroughs with Slide View](#4-present-walkthroughs-with-slide-view) |
| Search, zoom, read details, change theme, or use shortcuts | [5. Explore and Inspect Diagrams](#5-explore-and-inspect-diagrams) |
| Drag cards and lock their positions | [6. Adjust and Pin Layouts with Edit Layout](#6-adjust-and-pin-layouts-with-edit-layout) |
| Learn every card, table, group, port, and line kind | [7. Visual Building Blocks](#7-visual-building-blocks) |
| Solve common problems | [8. Troubleshooting](#8-troubleshooting) |

## 1. Make Your First Diagram

Install [Node.js 22.12 or newer](https://nodejs.org) and open your project in an AI coding assistant such as Claude Code, Codex, or Cursor. Keep folder paths free of `#`.

Give your assistant this sentence, and change the last words to what you want drawn:

```text
Run npx -y present-my-diagrams@latest and follow its instructions to draw how our checkout works.
```

The tool itself needs no install step. The command prints the steps and the drawing rules for your assistant. The assistant reads your project, writes the diagram, builds the page, and tells you where it is.

### What you get

The work goes into one folder of your project:

```text
your-project/
└── presentmydiagrams/
    ├── 010-checkout.json   your first diagram
    ├── 020-refunds.json    the next one
    ├── index.html          the page that you open and present
    ├── README.md           how to change these diagrams
    └── .gitignore          keeps index.html out of Git
```

- **One folder, one page:**
  - Each new diagram gets its own file. No diagram replaces another.
  - The page opens on the first diagram.
  - The assistant adds a card to the first diagram that opens each later one.
  - The **Diagrams** list at the top also switches between them.
  - A change request edits the file of that diagram.
- **Your content only:**
  - The page holds your diagrams. It holds no example.
- **Version control:**
  - Commit the `.json` files to Git, so changes show in pull requests.
  - Build again on another computer to get the page back.

### Examples

The examples are finished diagrams that ship with the tool. Browse them in the [live demo](https://presentmydiagrams.com/demo/). The demo opens on **Start Here**. Press **Next** for links to the other examples and the building-block reference. Use the **Diagrams** list at the top to switch.

<!-- video:pick-an-example -->

https://github.com/user-attachments/assets/36740f41-1e57-40b3-9cb7-44e4028a18a9

<!-- /video:pick-an-example -->

![Start Here slide 1: a pizza order drawn as step cards](010-assets/010-start-here-slide.png)

To get one like an example, name it: *"Run npx -y present-my-diagrams@latest and follow its instructions to draw our cloud setup, like its 040-multi-az-vpc example."*

### Commands

Your assistant runs these, and you can too. Each one starts with `npx -y present-my-diagrams@latest`.

| Command | Purpose |
| :--- | :--- |
| (nothing) | Print the steps for an assistant. |
| `guide` | Print the drawing rules. |
| `example [name]` | List the examples, or print one. |
| `build` | Check and arrange your diagrams, write `presentmydiagrams/index.html`, and check how it looks. |
| `export-pdf <id>` | Write one diagram or deck to `presentmydiagrams/<id>.pdf`. |
| `layout [id]` | Size cards from their text and place unpinned cards. Pinned cards stay. |
| `check` | Check the files and the links between diagrams. |
| `--dir <path>` | Use the diagrams of another project folder. |
| `--version` / `--help` | Print the version or the command usage. |

The picture check and the PDF export use a Chrome, Edge, or Chromium that is already on your computer.

### Change the viewer

Clone this repository when you want to change how diagrams look or work:

1. Run `git clone https://github.com/kanad13/present-my-diagrams.git && cd present-my-diagrams`.
2. Run `npm install && npm run build`.
3. Double-click `dist/index.html`. It shows the examples and opens offline.

| Platform | Browser setup for the checks |
| :--- | :--- |
| macOS or Windows | `npm run setup:browser` |
| Linux | `npx playwright install --with-deps chromium` |

## 2. Choose Your Outcome

Describe what you want in plain words. Your assistant picks the matching format and confirms the choice in one line before editing.

In a new chat, start each request with `Run npx -y present-my-diagrams@latest and follow its instructions to`, then your goal. In the same chat, plain words are enough.

| Your goal, in your words | Result | Example to look at |
| :--- | :--- | :--- |
| *"Draw how our order system fits together."* | Interactive diagram | Multi-AZ High-Availability VPC |
| *"Draw our order system. I also want to present it."* | Diagram plus slides | Multi-AZ High-Availability VPC |
| *"Make slides that walk the team through our plan."* | Deck opening on Slide 1 | Presentation Slide Layouts |
| *"Explain the flow one piece at a time."* | Revealing deck | Presentation Slide Layouts, slide 3 |
| *"Let people click into payments for detail."* | Linked diagrams | Orders Data Model from Start Here |

- **Adjusting the choice:**
  - Combine goals, such as presenting step by step with linked payment details.
  - Reply with a plain correction, such as *"no slides, only the diagram."*
  - [The authoring rules](../030-diagrams/120-authoring-rules.md#choose-the-outcome) list how the assistant picks a format.

![Start Here as one canvas: the pizza order, the examples, and the two setup steps](010-assets/020-start-here-overview.png)

## 3. Create and Update Diagrams with an AI Agent

Open your project in Claude Code, Codex, or Cursor and describe your system or your change. Your assistant writes or edits the diagram files in `presentmydiagrams/` and builds the page. The assistant marks missing facts as `to confirm`.

<!-- video:ai-update -->

https://github.com/user-attachments/assets/350afa1b-b57e-4b60-8656-1c2f6358e1dd

<!-- /video:ai-update -->

- **Example requests in the same chat:**
  - Create: *"Draw our checkout process: cart, payment API, orders database, and a planned fraud service."*
  - Update: *"Add a Loyalty Program card connected to API Service."*
  - Slides: *"Let me present Multi-AZ VPC in four slides."*
  - Links: *"Let readers click the database card to open its schema."*
- **Privacy and enterprise hosting:**
  - Diagrams stay as plain-text JSON on your computer or internal server. The tool uploads nothing and tracks nothing.
  - A cloud AI assistant sends what it reads to its provider, so use one that your organization approves.
  - A cloud AI assistant still sends what it reads to its provider.

## 4. Present Walkthroughs with Slide View

A diagram with slides displays a slide bar at the bottom center. Slide View frames one part of the diagram and fades the rest.

### Step through and jump slides

<!-- video:present-and-reveal -->

https://github.com/user-attachments/assets/4f4e8eb4-179d-4915-ae75-2e07ba8179ae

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

- **Ask for it:**
  - *"Export our checkout slides as a PDF."*
- **Run it yourself:**
  - Run `npx -y present-my-diagrams@latest export-pdf <id>`, where `<id>` is the diagram file name without `.json`.
  - Find the output file at `presentmydiagrams/<id>.pdf`.
  - In a source clone, run `npm run export:pdf -- <id>` and find the file at `exports/<id>.pdf`.
- **PDF contents:**
  - Each slide prints as one landscape page with every reveal step visible.
  - Export each linked diagram separately.

## 5. Explore and Inspect Diagrams

Rest the pointer on any control to read its tooltip and shortcut key.

### Find a card and show the map

<!-- video:find-a-card -->

https://github.com/user-attachments/assets/59b2e90e-a2c3-40fc-a28a-0f838fd8dfd5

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

https://github.com/user-attachments/assets/2b253601-d804-409b-9e37-613f321114e0

<!-- /video:line-details -->

- **Detail drawer:**
  - Select any card, line, or port button to open details.
  - Click outside the drawer or press `Escape` to close it.
- **Neighbor focus:**
  - Point at a card in Overview to fade unrelated cards.

![Detail drawer opened from the failover rule button on a line](010-assets/030-interactive-drawer.png)

### Open a deeper diagram

<!-- video:drill-and-zoom -->

https://github.com/user-attachments/assets/e83dd88b-9cbb-46c4-a6b9-64fd8765cdf8

<!-- /video:drill-and-zoom -->

- **Drill down and return:**
  - Select **Open** on a linked card, or **Open diagram** in the detail drawer.
  - Select **Back to** at the top left (or use browser Back) to restore your exact slide and step.
  - Select **All examples** at the top left to return to Start Here.
  - The button reads **Home** when your own diagram comes first.

![The Orders Data Model diagram with the Back to button at the top left](010-assets/090-linked-diagram.png)

### Change theme and motion

<!-- video:dark-theme -->

https://github.com/user-attachments/assets/48000787-1c4c-4d5e-8c44-7242e52feaea

<!-- /video:dark-theme -->

- **Display settings:**
  - Select **Settings** at the bottom right, then select **Theme** (`System`, `Light`, or `Dark`).
  - Select **Pause Motion** to stop animated dots, pulsing statuses, and zoom animations.
  - Motion starts paused when your system requests reduced motion.

![Dark mode view of the Multi-AZ High-Availability VPC diagram](010-assets/060-dark-mode-vpc.png)

### Shortcuts, video links, and licenses

<!-- video:shortcuts-help -->

https://github.com/user-attachments/assets/5dfa557d-bee3-4fee-8323-c3117a64bff5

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

https://github.com/user-attachments/assets/b3c1925a-2284-407c-8bb9-a8ac046ca31f

<!-- /video:pin-positions -->

1. Drag the cards. Hold `Shift` and drag a box to move several together.
2. Open **Settings**, select **Edit Layout**, and select **Copy Positions**.
3. Copy the text from the fallback box if your browser blocks clipboard access.
4. Paste the coordinates to your assistant and ask: *"Apply these positions and verify."*

- **Pinning behavior:**
  - Saved cards stay pinned on future layout runs until you ask your assistant to unpin them.

![Search results and Edit Layout panel with Copy Positions](010-assets/040-edit-layout-and-search.png)

## 7. Visual Building Blocks

Diagrams use text, borders, and six semantic tones. Select Building Block Reference at the bottom of the **Diagrams** list to view all elements together.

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

- **Diagram missing from the list:**
  - Run `npx -y present-my-diagrams@latest build` and reload the page.
  - Confirm the file sits directly inside `presentmydiagrams/` and ends in `.json`.
- **Schema error reported:**
  - Run `npx -y present-my-diagrams@latest check`.
  - Read the message for the exact file, ID, and rule.
- **Line crosses a card or label:**
  - Ask your assistant to move the port to `top` or `bottom`.
  - Pin cards farther apart using [section 6](#6-adjust-and-pin-layouts-with-edit-layout).
- **Blank page:**
  - Open the file in Chrome or Safari.
  - If company policy blocks scripts in local files, host the file on an intranet web server.
- **Viewer customization:**
  - Follow [the extension steps](../020-app/README.md#architecture-and-how-to-extend).
