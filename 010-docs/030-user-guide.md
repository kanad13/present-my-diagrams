# PresentMyDiagrams User Guide

You tell an AI coding assistant what to draw. The assistant edits a diagram file, and one command turns every diagram into a single HTML file that opens offline. Most tasks below have a short silent video and a few steps.

Start with the one-minute tour, or jump to your task.

<!-- video:hero -->

https://github.com/user-attachments/assets/0a58ab41-73ab-4841-b3ad-8deb7578d163

<!-- /video:hero -->

## What do you want to do?

| I want to | Go to |
| :--- | :--- |
| Open the viewer for the first time | [Install and open](#1-install-and-open-the-viewer) |
| Decide what to ask for | [Choose your outcome](#2-choose-your-outcome) |
| Have the assistant draw or change a diagram | [Create with your AI assistant](#3-create-and-update-diagrams-with-an-ai-agent) |
| Show a diagram to an audience, or make a PDF | [Present](#4-present-walkthroughs-with-slide-view) |
| Find, zoom, read details, or change the theme | [Explore](#5-explore-and-inspect-diagrams) |
| Move cards and keep them there | [Arrange cards](#6-adjust-and-pin-layouts-with-edit-layout) |
| Know what the boxes and lines mean | [Building blocks](#7-visual-building-blocks) |
| Fix a problem | [Troubleshooting](#8-troubleshooting) |

## 1. Install and Open the Viewer

You need [Node.js](https://nodejs.org) 22 or newer. It includes `npm`. Clone into a folder whose path has no `#` character.

1. Run `npm install`.
2. Run `npm run build`.
3. Double-click `dist/index.html`. It needs no server or account, and your diagrams stay on your computer.

The viewer opens on **Start Here**, a page that links to every sample. Use the **Diagrams** dropdown at the top left to switch at any time.

Open a sample from the first page, then return with **Back to**.

<!-- video:pick-a-template -->

https://github.com/user-attachments/assets/2bbdb900-42f3-4463-94b1-3c32464d628f

<!-- /video:pick-a-template -->

![Start Here: Diagram & Slide Hub slide 1 template catalog](010-assets/010-start-here-slide.png)

To see your own changes, run `npm run verify` and reload the page. Or run `npm run dev` to see each edit at once.

Run `npm run setup:browser` once before you use the checks or the PDF export. On Linux, run `npx playwright install --with-deps chromium` instead.

## 2. Choose Your Outcome

Say what you want in your own words. The assistant picks an outcome and states its choice in one line before it builds.

| What to say | What you get | Sample to try |
| :--- | :--- | :--- |
| *"Draw how our order system fits together."* | A **diagram** to pan, zoom, and search | Multi-AZ High-Availability VPC |
| *"Draw our order system. I also want to present it."* | A diagram **plus slides** | Any template, after you select **Overview** |
| *"Make slides that walk the team through our plan."* | A **deck** that opens on slide 1 | Presentation Slide Layouts |
| *"Explain the flow one piece at a time."* | A **revealing deck** | Presentation Slide Layouts, slide 3 |
| *"Let people click into payments for detail."* | **Linked diagrams** | Orders Data Model, from Start Here |

- **Combine them:** *"Present checkout step by step, and let people click into payments."*
- **Correct the choice:** reply in plain words, such as *"no slides, just the diagram"*.
- **Change the default:** without a hint, the assistant builds a diagram and offers a deck. Edit the **Default** line in [the authoring rules](../030-diagrams/AGENTS.md#choose-the-outcome).

![Start Here: Diagram & Slide Hub full overview canvas](010-assets/020-start-here-overview.png)

## 3. Create and Update Diagrams with an AI Agent

Open this folder in Claude Code, Codex, Cursor, or a similar assistant, and describe your system.

Ask for a change in one sentence. The assistant edits the diagram, arranges it, and checks it.

<!-- video:ai-update -->

https://github.com/user-attachments/assets/58129894-293b-45e3-b4f3-1d0d59e1f6b9

<!-- /video:ai-update -->

- **Create:** *"Draw our incident process: alert, triage, root cause, a table of action items, and a timeline we plan to add later."*
- **Change:** *"Add a Cache card connected to API Service."*
- **Add slides:** *"Let me present the Multi-AZ VPC diagram in four slides."*
- **Add a reveal:** *"On the AWS slide, show one card at a time."*
- **Add a link:** *"Let people click the database card to see its replication setup."*

The assistant edits one JSON file in `030-diagrams/`, runs the layout script, and runs every check. It marks details that you did not give as "to confirm".

- **Before your first diagram:** create a Git branch, so `main` stays ready for updates.
- **After your first diagram:** ask the assistant to delete the samples. It follows [the cleanup steps](../030-diagrams/AGENTS.md#starting-a-clean-user-workspace).
- **Private systems:** PresentMyDiagrams uploads nothing. A cloud AI assistant still sends its provider what you tell it, so check that provider's terms first.

## 4. Present Walkthroughs with Slide View

A diagram with slides shows a bar at the bottom center. Slide View frames one part of the diagram and fades the rest.

### Move through a deck

Reveal a slide step by step, look around, and return to the same step.

<!-- video:present-and-reveal -->

https://github.com/user-attachments/assets/df0dd738-d3dc-4c97-bbfd-c78dd03fdace

<!-- /video:present-and-reveal -->

- Select **Next** and **Prev**, or press `ArrowRight` and `ArrowLeft`. `Home` and `End` go to the first and last slide.
- Select **Overview** or press `Escape` to see the whole canvas. **Present Slides** or an arrow key returns to the same slide.
- Some slides build up in steps. The banner shows **Step 1 of 3**, and the camera stays still between steps.

![Stacked split slide at step 2 of 3, with the delayed receipt line still hidden](010-assets/080-reveal-steps.png)

![Presentation Slide Layouts Slide 3 fully revealed in Slide View](010-assets/050-slide-walkthrough.png)

### Jump to any slide

Select the slide counter, then choose a slide.

<!-- video:jump-to-slide -->

https://github.com/user-attachments/assets/b89534ab-9266-479b-9315-5652f291466f

<!-- /video:jump-to-slide -->

### Export a PDF

Ask your assistant for a PDF, or run `npm run export:pdf -- <id>`. The ID is the diagram file name without `.json`, such as `040-multi-az-vpc`. The PDF appears in the `exports/` folder of the project. The export needs `npm run setup:browser` once.

- Each slide becomes one page with every step revealed.
- A diagram without slides becomes one page.
- Export each linked diagram on its own.

## 5. Explore and Inspect Diagrams

Rest the pointer on any button to read what it does and its key.

### Find a card

Search by name, then jump to the card.

<!-- video:find-a-card -->

https://github.com/user-attachments/assets/e57b5472-93d9-4d61-9793-fec6fe86214d

<!-- /video:find-a-card -->

- Press `/` and type a title, tag, subtitle, or ID.
- Press `ArrowDown` to choose a match and `Enter` to open it.

### Zoom to an area

Draw a box around the part that you want to read.

<!-- video:zoom-to-area -->

https://github.com/user-attachments/assets/0591dc2f-a564-4d16-9aae-4c7cfec1d883

<!-- /video:zoom-to-area -->

- Hold the right mouse button, drag a box, and release. `Escape` cancels a box.
- Press `0` or choose **Fit View** to see the whole diagram. Both leave Slide View.
- Double-click the right mouse button on the canvas to frame the current slide or diagram again. The two clicks can be almost a second apart.
- Without a right mouse button, scroll, pinch, press `+` or `-`, or use the zoom controls at the bottom left. The buttons and the slider hide on a narrow canvas.
- Double-click the empty canvas to zoom in on that spot. Hold `Shift` as well to zoom out.

![Drawing a box around part of the Multi-AZ High-Availability VPC diagram to zoom into it](010-assets/120-zoom-to-area.png)

### See what connects to what

Point at a card in Overview. Cards that are not its neighbors fade.

<!-- video:hover-neighbors -->

https://github.com/user-attachments/assets/84253626-8f39-4ded-a484-3a7cf3c56307

<!-- /video:hover-neighbors -->

Select **Map** to show a small map of the whole diagram. Drag inside it to move around.

<!-- video:show-map -->

https://github.com/user-attachments/assets/06f2c44d-41f3-42e2-9eac-fc5cad32536a

<!-- /video:show-map -->

### Read the details

Select a button on a line to read the rule behind it.

<!-- video:line-details -->

https://github.com/user-attachments/assets/9e93b530-8532-4f42-b087-7d0baca145ff

<!-- /video:line-details -->

- Select a card, a line, or a button on a card edge to open the detail drawer. Try `retry / DLQ` in **Event-Driven Microservices**.
- Point at a card to read a short note, if it has one.
- Click outside the drawer or press `Escape` to close it.

![Detail drawer opened from the failover rule button on a line](010-assets/030-interactive-drawer.png)

### Open a deeper diagram

Open a linked diagram, zoom in, and return to your slide.

<!-- video:drill-and-zoom -->

https://github.com/user-attachments/assets/29a2c1af-794f-4988-aafe-50b97a95de5a

<!-- /video:drill-and-zoom -->

- Select **Open** on a card, or **Open diagram** in the detail drawer.
- Select **Back to** at the top left, or use your browser's Back button. Both return you to the same slide and step.

![Linked diagram with the high-contrast Back to pill](010-assets/090-linked-diagram.png)

One tour of the above: switch diagrams, read a line, and search.

<!-- video:switch-and-explore -->

https://github.com/user-attachments/assets/7c8ada76-5f73-468c-a30c-726c318af973

<!-- /video:switch-and-explore -->

### Share your place

The page address names the diagram, slide, and step. Another person needs their own copy of the file.

### Change the theme and the motion

Open **Settings** and select **Theme** to choose `System`, `Light`, or `Dark`.

<!-- video:dark-theme -->

https://github.com/user-attachments/assets/9af14546-5e27-47df-950f-7ab4cf7d40b5

<!-- /video:dark-theme -->

- The gear button (`Toggle viewer settings`) at the bottom right opens **Settings**.
- Select **Pause Motion** to stop the moving dots and pulsing status dots, and to make the camera jump instead of glide. Motion starts paused when your system asks for reduced motion.
- The viewer remembers your theme if your browser allows storage for local files.

![Dark mode view of the Multi-AZ High-Availability VPC diagram](010-assets/060-dark-mode-vpc.png)

### Use the keyboard

The **?** button lists every shortcut.

<!-- video:shortcuts-help -->

https://github.com/user-attachments/assets/01c870c3-bb5a-4410-9f13-f31cf1703238

<!-- /video:shortcuts-help -->

Press `Tab` to move between cards and lines, and `Enter` to open one. Letter and number keys do nothing special while you type in a text box.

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

To see the creator and licenses, select **i** at the bottom left, then **Show licenses**.

## 6. Adjust and Pin Layouts with Edit Layout

Dragging a card in the browser does not change the file. Copy the new positions to your assistant to keep them.

Watch a card move, and its position go to the assistant.

<!-- video:pin-positions -->

https://github.com/user-attachments/assets/36e68749-259d-44b6-9f25-76d93fb7c2b8

<!-- /video:pin-positions -->

1. Drag the cards, with or without the Edit Layout panel open. To move several at once, hold `Shift`, drag a box around them, then drag the box.
2. Open **Settings**, select **Edit Layout**, then **Copy Positions**. It copies only the cards that you moved.
3. If the browser blocks the clipboard, copy the text from the box that appears.
4. Paste it to your assistant and say *"Apply these positions and verify."*

A card with a saved position is pinned: later layout runs never move it. Ask your assistant to unpin it.

![Search results and Edit Layout panel with Copy Positions](010-assets/040-edit-layout-and-search.png)

One tour of both: switch to dark mode, then pin a layout.

<!-- video:theme-and-pin -->

https://github.com/user-attachments/assets/f2d7991a-4f16-4f5c-a527-9081a507780a

<!-- /video:theme-and-pin -->

## 7. Visual Building Blocks

Diagrams use text, borders, and six colors with fixed meanings. The **Building Block Reference** diagram, last in the dropdown, shows one of every kind.

![One of every card, port, and line kind in the Building Block Reference diagram](010-assets/110-building-blocks.png)

| Building block | Role in a diagram |
| :--- | :--- |
| **Card** | A service, queue, decision, or team step. It can show a tag, a status, one value, and a small label outside its edge. |
| **Table** | A database table or record with one row per field. Lines can attach to a single field. |
| **Planned item** | A dashed card for something that does not exist yet. |
| **Group** | A dashed frame around related cards, such as a cloud region. A group can hold one more level of groups. |
| **Text card** | One to six short bullet points, for slides and notes. |
| **Port** | The point where a line meets a card. A port can show a name, such as `resolved`, or a button that opens a note. |
| **Line** | A connection. It can be plain, show moving dots for live traffic, carry a button with a rule, or show a value from each of its two cards. |

## 8. Troubleshooting

- **A diagram is missing from the dropdown:**
  - Run `npm run build` and reload the page.
  - Confirm that the file sits directly in `030-diagrams/` and ends in `.json`.
- **A check reports a diagram error:**
  - Run `npm run check:schema`. Each message names the file, the card or line, and the problem.
- **A line runs through a card or a label:**
  - Ask your agent to route the line from the top or bottom of the card.
  - Or move the cards apart as [section 6](#6-adjust-and-pin-layouts-with-edit-layout) describes.
- **The page stays blank:**
  - Open the file in a current version of Chrome or Safari. The checks cover Chrome and Safari on a Mac.
  - If a company policy blocks scripts in local files, run `npx vite preview` and open the address that it prints.
- **You want to change the viewer itself:**
  - Follow [the extension steps](../020-app/README.md#architecture-and-how-to-extend).
