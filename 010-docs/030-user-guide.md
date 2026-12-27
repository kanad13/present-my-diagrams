# PresentMyDiagrams User Guide

PresentMyDiagrams keeps architecture diagrams and walkthrough decks current. You describe what you want to an AI coding agent, such as Claude Code, Codex, or Cursor. The agent edits a diagram file, and the build turns every diagram into one offline HTML file.

- **Find your topic:**
  - [Install and open the viewer](#1-install-and-open-the-viewer)
  - [Choose a diagram, deck, reveal, or linked diagrams](#2-choose-your-outcome)
  - [Create and change diagrams with your agent](#3-create-and-update-diagrams-with-an-ai-agent)
  - [Present slides and export a PDF](#4-present-walkthroughs-with-slide-view)
  - [Zoom, search, share a position, and use shortcuts](#5-explore-and-inspect-diagrams)
  - [Move cards and keep their positions](#6-adjust-and-pin-layouts-with-edit-layout)
  - [See every building block](#7-visual-building-blocks)
  - [Fix a problem](#8-troubleshooting)

## 1. Install and Open the Viewer

- **Build the viewer:**
  - Install [Node.js](https://nodejs.org) 22 or newer. It includes `npm`.
  - Run `npm install`, then `npm run build`.
  - Double-click `dist/index.html`. It needs no server, website, or account, and your diagrams stay on your computer.
- **Prepare the checks and the PDF export:**
  - Run `npm run setup:browser` once. It downloads the browsers that they use.
  - On Linux, run `npx playwright install --with-deps chromium` instead. It also installs system libraries.
- **Switch between diagrams:**
  - Use the **Diagrams** dropdown at the top left.
  - The viewer opens the diagram with the lowest file number first. In a fresh clone, that is **Start Here: Diagram & Slide Hub**.
- **See your changes:**
  - Run `npm run verify` after a diagram changes. It checks everything and rebuilds the file.
  - Reload the page.
  - Or run `npm run dev` to see each edit at once while you work.

![Start Here: Diagram & Slide Hub slide 1 template catalog](010-assets/010-start-here-slide.png)

![Start Here: Diagram & Slide Hub full overview canvas](010-assets/020-start-here-overview.png)

## 2. Choose Your Outcome

Say what you want in your own words. You never need to name a feature or a file format. The agent picks an outcome and states its choice in one line before it builds.

| Outcome | What to say | What you get | How to use it | Sample to try |
| :--- | :--- | :--- | :--- | :--- |
| **Diagram** | *"Draw how our order system fits together."* | One canvas to explore | Pan, zoom, search, and select cards | Multi-AZ High-Availability VPC |
| **Diagram plus deck** | *"Draw our order system. I also want to present it."* | The full canvas, with slides ready | Select **Present Slides** | Any template, after you select **Overview** |
| **Deck** | *"Make slides that walk the team through our plan."* | A presentation that opens on slide 1 | Select **Next** or press `ArrowRight` | Presentation Slide Layouts |
| **Revealing deck** | *"Explain the flow one piece at a time."* | Slides that show cards step by step | Select **Next** to reveal, **Prev** to undo | Presentation Slide Layouts, slide 3 |
| **Linked diagrams** | *"Start simple, and let people click into payments for detail."* | A card that opens a second diagram | Select **Open**, then **Back to** or the **Diagrams** dropdown | Start Here: Diagram & Slide Hub, Orders Data Model |

- **Combine outcomes:**
  - Ask for several at once: *"Present checkout step by step, and let people click into payments."*
- **Correct the choice:**
  - Reply in plain words, such as *"no slides, just the diagram"*.
- **Change the default:**
  - Without a hint, the agent builds a diagram and offers a deck.
  - Edit the **Default** line in [the authoring rules](../030-diagrams/AGENTS.md#choose-the-outcome) to change this.
- **Get a printed copy:**
  - Ask for a PDF of any outcome. See [the PDF steps](#4-present-walkthroughs-with-slide-view).

## 3. Create and Update Diagrams with an AI Agent

- **Prepare a workspace for your project:**
  - Create a Git branch. Your `main` branch then stays ready for updates from the original repository.
  - Ask your agent to delete the samples after you add your first diagram. It follows [the cleanup steps](../030-diagrams/AGENTS.md#starting-a-clean-user-workspace).
- **Ask in plain English:**
  - Create a diagram: *"Draw our incident process: alert, triage, root cause, a table of action items, and a timeline we plan to add later."*
  - Follow a code change: *"Update the C4 Container diagram: add a Cache card connected to API Service."*
  - Add a deck: *"Let me present the Multi-AZ VPC diagram in four slides."*
  - Add a reveal: *"On the AWS slide, show one card at a time."*
  - Delay a reply: *"Show the bank's answer only after the request."*
  - Add a link: *"Let people click the database card to see its replication setup."*
- **What the agent does:**
  - It edits one JSON file in `030-diagrams/`.
  - It runs the layout script, which sizes and places the cards.
  - It runs every check and looks at a picture of each view.
- **Keep facts correct:**
  - The agent marks details that you did not give as "to confirm".
  - PresentMyDiagrams uploads nothing. An AI agent that runs in the cloud still sends its provider what you tell it.
  - Check that provider's terms before you describe a confidential system.

## 4. Present Walkthroughs with Slide View

A diagram with slides shows a bar at the bottom center. Slide View shows one slide at a time. Overview shows the whole canvas.

- **Move through a deck:**
  - Select **Next** and **Prev**, or press `ArrowRight` and `ArrowLeft`.
  - Select the counter, such as `Slide 2 / 4`, to jump to any slide.
  - Press `Home` or `End` for the first or last slide.
  - Select **Overview** or press `Escape` to see the whole canvas. **Present Slides** or an arrow key returns to the same slide.
- **Reveal cards step by step:**
  - Some slides build up in steps. The banner at the top shows **Step 1 of 3**.
  - **Next** reveals the next cards and lines, and **Prev** hides them again.
  - Every step of a slide uses the same camera position, so the cards stay in place.
  - The small map shows every card at all times.
- **Zoom in on a detail:**
  - [Drag a box](#5-explore-and-inspect-diagrams) with the right mouse button. The slide stays open.
  - Double-click the right mouse button to frame the slide again. The next slide, the next step, or a resized window also frames it.

![Stacked split slide at step 2 of 3, with the delayed receipt line still hidden](010-assets/080-reveal-steps.png)

- **What the audience sees:**
  - The camera frames the cards of the slide.
  - All other cards and lines fade and cannot be selected.

![Presentation Slide Layouts Slide 3 fully revealed in Slide View](010-assets/050-slide-walkthrough.png)

- **Export a PDF:**
  - Ask your agent, or run `npm run export:pdf -- 110-presentation-slide-layouts`.
  - Open `exports/110-presentation-slide-layouts.pdf`.
  - Each slide becomes one page with every step revealed and the caption of its last step.
  - A diagram without slides becomes one page.
  - Each linked diagram needs its own export.

## 5. Explore and Inspect Diagrams

- **Learn what a button does:**
  - Rest the pointer on any button, dropdown, or text box. A short tooltip explains it and names its key.
- **Move around the canvas:**
  - Drag the empty canvas to move it.
  - Press `0` or choose **Fit View** to see the whole diagram. Both leave Slide View.
  - Select **Map** at the bottom right to show or hide the small map. It starts hidden by default and opens above the bottom-right dock. Drag inside it to move around.
The **Map** button shows a small map of the whole diagram.

<!-- video:show-map -->

<!-- /video:show-map -->

- **Zoom in and out:**
  - Scroll or pinch to zoom.
  - Press `+` or `-` to zoom on the center of the canvas.
  - Double-click the empty canvas to zoom in on that spot.
  - Hold `Shift` and double-click to zoom out.
  - Use the zoom buttons, the slider, or the percentage list in the bottom-left bar. The buttons and the slider hide when the canvas is narrow.
- **Zoom to an area:**
  - Hold the right mouse button and drag a box. When you release the button, the view zooms in until the box just fits the canvas.
  - Without a right mouse button, use the zoom buttons or the `+` key instead.
  - Press `Escape` to cancel a box.
  - The viewer zooms to 250% at most, so space can remain around a small box. It ignores a box only a few pixels wide or high.
- **Return from a zoom:**
  - Press `0` or choose **Fit View** to see the whole diagram.
  - Double-click the right mouse button on the canvas. In Slide View, the camera frames the slide again. In Overview, it shows the whole diagram.
  - The two clicks can be almost a second apart.
  - One right-click does nothing.
  - The browser's right-click menu opens in text boxes only.

![Drawing a box around part of the Multi-AZ High-Availability VPC diagram to zoom into it](010-assets/120-zoom-to-area.png)

- **Find a card:**
  - Press `/` and type a title, tag, subtitle, or ID.
  - Press `ArrowDown` to choose a match and `Enter` to open it. The camera centers the card.
  - Point at a card in Overview to highlight it and its direct neighbors.
Pointing at a card fades the cards that are not its neighbors.

<!-- video:hover-neighbors -->

<!-- /video:hover-neighbors -->

- **Read the details:**
  - Point at a card to read a short note, if it has one.
  - Select a card or a line to open the detail drawer.
  - Click anywhere outside the drawer or press `Escape` to close it. A click on another card shows that card instead.
  - Select a button on a line, such as `failover rule` in **Multi-AZ High-Availability VPC**, to read the rule behind it.
  - Select a button on a card edge, such as `retry / DLQ` on `Azure Service Bus` in **Event-Driven Microservices**, to read what that port does.

![Detail drawer opened from the failover rule button on a line](010-assets/030-interactive-drawer.png)

A line button opens the details of that line.

<!-- video:line-details -->

<!-- /video:line-details -->

- **Open a linked diagram:**
  - Select **Open** on a card, or **Open diagram** in the detail drawer.
  - Select **Back to** at the top left, use your browser's Back button, or choose a diagram from **Diagrams**. **Back to** and the browser's Back button return you to the same slide and step.
  - Try `Orders Data Model` in **Start Here: Diagram & Slide Hub**.

![Linked diagram with the high-contrast Back to pill](010-assets/090-linked-diagram.png)

- **Share or bookmark a position:**
  - The page address names the diagram, slide, and step. Copy it to reopen the same position.
  - Another person needs their own copy of the file.
- **Change the theme:**
  - Select the gear button (`Toggle viewer settings`) at the bottom right, then select the theme button. It moves through `System`, `Light`, and `Dark`.
  - The viewer follows your system theme by default and remembers your choice if your browser allows storage for local files.

- **Stop the motion:**
  - Moving dots mark live traffic. Status dots pulse on **Active**, **Warning**, and **Error** cards.
  - Open **Settings** at the bottom right and select **Pause Motion** to stop both and to make the camera jump instead of glide.
  - Motion starts paused when your system asks for reduced motion.
- **Use the keyboard:**
  - Press `Tab` to move between cards and lines, and `Enter` to open one.
  - Letter and number keys do nothing special while you type in a text box.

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

The **?** button lists every shortcut.

<!-- video:shortcuts-help -->

<!-- /video:shortcuts-help -->

- **Find the creator, source, and licenses:**
  - Select **i** in the bottom-left bar.
  - Select **Show licenses** to read the license of every package inside the file.

## 6. Adjust and Pin Layouts with Edit Layout

You can drag any card in the browser. The file on disk does not change, so save a new position like this:

1. Drag the cards that you want to move. To move several at once, hold `Shift` and drag a box around them, then drag the box.
2. Select the gear button at the bottom right to open **Settings**, then select **Edit Layout** and **Copy Positions**. It copies only the cards that you moved.
3. If the browser blocks the clipboard, copy the text from the box that appears.
4. Paste the text to your agent and say: *"Apply these positions and verify."*

A card with a saved position is pinned: later layout runs never move it. Unpinned cards make room for it. To move a pinned card automatically again, ask your agent to unpin it.

![Search results and Edit Layout panel with Copy Positions](010-assets/040-edit-layout-and-search.png)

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
