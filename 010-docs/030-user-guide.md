# PresentMyDiagrams User Guide

PresentMyDiagrams lets your AI assistant draw diagrams and slides. You describe your subject in one sentence, and you get one file that opens in your browser. This guide pairs short silent videos with steps you can run.

<!-- video:hero -->

https://github.com/user-attachments/assets/8583f626-5da1-4033-8905-db19816f2821

<!-- /video:hero -->

## What do you want to do?

| Goal | Section |
| :--- | :--- |
| Draw your first diagram | [1. Make Your First Diagram](#1-make-your-first-diagram) |
| Pick between diagram, deck, reveal, or linked files | [2. Choose Your Outcome](#2-choose-your-outcome) |
| Create or edit a diagram with an AI assistant | [3. Create and Update Diagrams with an AI Agent](#3-create-and-update-diagrams-with-an-ai-agent) |
| Present slides, save a picture, or export a PDF | [4. Present Walkthroughs with Slide View](#4-present-walkthroughs-with-slide-view) |
| Search, zoom, read details, change theme, or use shortcuts | [5. Explore and Inspect Diagrams](#5-explore-and-inspect-diagrams) |
| Drag cards and lock their positions | [6. Adjust and Pin Layouts with Edit Layout](#6-adjust-and-pin-layouts-with-edit-layout) |
| Learn every card, table, group, port, and line kind | [7. Visual Building Blocks](#7-visual-building-blocks) |
| Solve common problems | [8. Troubleshooting](#8-troubleshooting) |

## 1. Make Your First Diagram

Install [Node.js 22.12 or newer](https://nodejs.org) and open your project in an AI assistant that can run commands, such as Claude, ChatGPT (Codex), Gemini, Copilot, or a local model and harness. Keep folder paths free of `#`.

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

https://github.com/user-attachments/assets/700ac444-9458-4966-88c8-a482bf60539d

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
| `check` | Check the files and the links between diagrams. New cards need `build` or `layout` first. |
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

Open your project in your AI assistant and describe your system or your change. Your assistant writes or edits the diagram files in `presentmydiagrams/` and builds the page. The assistant marks missing facts as `to confirm`.

<!-- video:ai-update -->

https://github.com/user-attachments/assets/df9656e0-7a3c-441d-9c62-5b2bfbd23a9b

<!-- /video:ai-update -->

- **Example requests in the same chat:**
  - Create: *"Draw our checkout process: cart, payment API, orders database, and a planned fraud service."*
  - Update: *"Add a Loyalty Program card connected to API Service."*
  - Slides: *"Let me present Multi-AZ VPC in four slides."*
  - Links: *"Let readers click the database card to open its schema."*
- **Privacy and enterprise hosting:**
  - Diagrams stay as plain-text JSON on your computer or internal server. The tool uploads nothing and tracks nothing.

## 4. Present Walkthroughs with Slide View

A diagram with slides displays a slide bar at the bottom center. Slide View frames one part of the diagram and fades the rest.

### Step through and jump slides

<!-- video:present-and-reveal -->

https://github.com/user-attachments/assets/38338e1d-acca-43b3-a2e8-930cff46cca0

<!-- /video:present-and-reveal -->

- **Moving through slides:**
  - Select **Next** or **Prev**, or press `ArrowRight` and `ArrowLeft`.
  - Press `Home` for the first slide and `End` for the last slide.
  - Select the slide counter to jump directly to any slide.
  - The page address records the slide and step, so a reload or a bookmark opens the same place.
- **Checking the full canvas:**
  - Select **Overview** or press `Escape` to inspect all cards.
  - Select **Present Slides** or press an arrow key to resume on the same step.
- **Progressive reveals:**
  - Each step reveals new cards while keeping the view still.

![Stacked split slide at step 2 of 3, with the delayed receipt line still hidden](010-assets/080-reveal-steps.png)

![Presentation Slide Layouts Slide 3 fully revealed in Slide View](010-assets/050-slide-walkthrough.png)

### Save a picture

Use a picture to put a slide into a presentation, a document, or a chat. You need no command and no internet.

- **Save it:**
  - Select **Settings** at the bottom right.
  - Select **Picture (PNG)** for slides, documents, and chat.
  - Select **Drawing you can edit (SVG)** for a drawing tool, or for a picture that stays sharp at any size.
  - Find the file in your downloads folder. Its name says the diagram, slide, and step.
- **What the file holds:**
  - In Slide View, the file holds the current slide at the current reveal step, with its title and caption.
  - For the whole diagram, select **Overview** first.
  - The file keeps your light or dark theme.
  - Buttons, panels, and hidden cards stay out. So do the detail drawers that open on a click.
- **In other apps:**
  - The file names its fonts and does not contain them, so another computer can draw text slightly differently.
  - Some drawing tools leave emoji blank.

<!-- video:save-picture -->

https://github.com/user-attachments/assets/5a1a7380-2e9d-4a62-b5f9-f7aff99034a9

<!-- /video:save-picture -->

### Export a PDF

A PDF holds one page per slide. In **Settings**, **PDF instructions** opens this topic on the website, which needs the internet.

- **Ask for it:**
  - *"Export our checkout slides as a PDF."*
- **Run it yourself:**
  - Run `npx -y present-my-diagrams@latest build` first.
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

https://github.com/user-attachments/assets/61ce52c8-5b84-4e2b-b4ca-024556c863ac

<!-- /video:find-a-card -->

- **Searching:**
  - Press `/` or `Cmd/Ctrl+K` and type a title, tag, subtitle, or ID.
  - Press `Enter` to open the first match, or pick another with `ArrowDown` first.
  - The viewer moves to the card and opens its details. During slides, it shows the slide that holds the card, or Overview when no slide does.
- **Overview map:**
  - Select **Map** to toggle the small map, and drag inside it to pan.

### Zoom to an area

<!-- video:zoom -->

https://github.com/user-attachments/assets/60a00ad7-4e1d-4637-bba1-234dcc55a5af

<!-- /video:zoom -->

- **Box zoom:**
  - Hold the right mouse button, drag a box, and release.
  - Press `Escape` before you release to cancel the box.
- **Going back:**
  - Double right-click to return to your slide, or to the whole diagram if you are not presenting.
  - Press `0` or select **Fit View** to leave the slide and see the whole diagram. **Present Slides** takes you back.
- **Other zoom controls:**
  - Scroll, press `+` or `-`, or pick a level from the zoom menu at the bottom left.
  - A zoom slider appears beside the menu when there is room for it.

![Drawing a box around part of the Multi-AZ High-Availability VPC diagram to zoom into it](010-assets/120-zoom-to-area.png)

### Inspect details and neighbors

<!-- video:line-details -->

https://github.com/user-attachments/assets/ad6c9ca6-47c5-492b-9a21-010323a6ca5a

<!-- /video:line-details -->

- **Detail drawer:**
  - Select any card, line, or port button to open details.
  - With the keyboard, press `Tab` to reach a card or line, then press `Enter`.
  - Click outside the drawer or press `Escape` to close it.
- **Neighbor focus:**
  - Point at a card in Overview to fade unrelated cards.

![Detail drawer opened from the failover rule button on a line](010-assets/030-interactive-drawer.png)

### Open a deeper diagram

- **Drill down and return:**
  - Select **Open** on a linked card, or **Open diagram** in the detail drawer.
  - Select **Back to** at the top left (or use browser Back) to restore your exact slide and step.
  - Select **All examples** at the top left to return to Start Here.
  - The button reads **Home** when your own diagram comes first.
  - The [examples video](#examples) shows a linked diagram opening and the way back.

![The Orders Data Model diagram with the Back to button at the top left](010-assets/090-linked-diagram.png)

### Change theme and motion

<!-- video:dark-theme -->

https://github.com/user-attachments/assets/2c61312c-4e0b-4348-aee3-aecb37a665f3

<!-- /video:dark-theme -->

- **Display settings:**
  - Select **Settings** at the bottom right, then select **Theme** (`System`, `Light`, or `Dark`).
  - Select **Pause Motion** to stop animated dots, pulsing statuses, and zoom animations.
  - Motion starts paused when your system requests reduced motion.
  - The same popup saves a picture. See [Save a picture](#save-a-picture).

![Dark mode view of the Multi-AZ High-Availability VPC diagram](010-assets/060-dark-mode-vpc.png)

### Shortcuts, video links, and licenses

<!-- video:shortcuts-help -->

https://github.com/user-attachments/assets/f95dd0bb-2cab-45a8-bc20-b4d8d0252f62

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

https://github.com/user-attachments/assets/1ddab0dc-0056-4716-8933-7b24162942c4

<!-- /video:pin-positions -->

1. Drag the cards. Hold `Shift` and drag a box to move several together.
2. Open **Settings**, select **Edit Layout**, and select **Copy Positions**.
3. Copy the text from the fallback box if your browser blocks clipboard access.
4. Paste the coordinates to your assistant and ask: *"Apply these positions and verify."*

- **Pinning behavior:**
  - Saved cards stay pinned on future layout runs until you ask your assistant to unpin them.

![Search results and Edit Layout panel with Copy Positions](010-assets/040-edit-layout-and-search.png)

## 7. Visual Building Blocks

Diagrams use text, borders, and six semantic tones. In the [live demo](https://presentmydiagrams.com/demo/), select Building Block Reference at the bottom of the **Diagrams** list to view all elements together.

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
  - Run `npx -y present-my-diagrams@latest build`.
  - Read each message for the exact file, ID, and rule.
- **Line crosses a card or label:**
  - Ask your assistant to move the port to `top` or `bottom`.
  - Pin cards farther apart using [section 6](#6-adjust-and-pin-layouts-with-edit-layout).
- **Blank page:**
  - Open the file in Chrome or Safari.
  - If enterprise policy blocks scripts in local files, host the file on an intranet web server.
- **Viewer customization:**
  - Follow [the extension steps](../020-app/README.md#architecture-and-how-to-extend).
