# PresentMyDiagrams

**Type one sentence. Present the picture.**

**Free. Open source (MIT). Never calls home.**

Your AI assistant draws the diagram. You get one file that opens in your browser, where you click through the diagram and present it. Works with Claude, ChatGPT, Gemini, Copilot, and local models and harnesses.

![A pizza order drawn as six step cards, beside a card that says what the tool is](010-docs/010-assets/010-start-here-slide.png)

**[Try the live demo](https://presentmydiagrams.com/demo/)** · **[Browse the examples](https://presentmydiagrams.com/examples/)** · **[User guide and videos](010-docs/030-user-guide.md)** · **[Website](https://presentmydiagrams.com)** · **[npm package](https://www.npmjs.com/package/present-my-diagrams)**

## Draw your own diagram in one sentence

You need [Node.js 22.12 or newer](https://nodejs.org) and an AI assistant that can run commands in your project. Open your project in your assistant and say:

```text
Run npx -y present-my-diagrams@latest and follow its instructions to draw how our checkout works.
```

Change the last words to what you want drawn. The tool itself needs no install step.

- **What you get:**
  - Your assistant reads your project and writes the diagram into `presentmydiagrams/`.
  - It builds `presentmydiagrams/index.html`, which holds your diagrams only.
  - Open that file to click through, present, or send it to someone.
  - Each new diagram gets its own file and joins the same page. The assistant adds a card on the first diagram that opens it.
  - Commit the `.json` files to Git to keep diagram versions beside your work.
- **If something goes wrong:**
  - Keep the whole sentence. The command in it gives your assistant the steps and the drawing rules.
  - Keep folder paths free of `#`.

## Click through a finished diagram

Open a detail, reveal steps, and open an example.

<!-- video:hero -->

https://github.com/user-attachments/assets/8583f626-5da1-4033-8905-db19816f2821

<!-- /video:hero -->

## Change a diagram by asking

Ask for a change in one sentence. Your assistant edits the diagram file and builds the page again.

<!-- video:ai-update -->

https://github.com/user-attachments/assets/df9656e0-7a3c-441d-9c62-5b2bfbd23a9b

<!-- /video:ai-update -->

## Present a diagram as slides

Reveal one step at a time, jump to any slide, and see all slides at once.

<!-- video:present-and-reveal -->

https://github.com/user-attachments/assets/38338e1d-acca-43b3-a2e8-930cff46cca0

<!-- /video:present-and-reveal -->

## What you can ask for

In a new chat, start each request with `Run npx -y present-my-diagrams@latest and follow its instructions to`, then your goal. In the same chat, plain words are enough.

| You want to | Say or do this | Guide |
| :--- | :--- | :--- |
| Draw part of your code | *"Map src/checkout/ as slides."* | [Create with your assistant](010-docs/030-user-guide.md#3-create-and-update-diagrams-with-an-ai-agent) |
| Explain something to new people | *"Make slides that show new hires how checkout works."* | [Present](010-docs/030-user-guide.md#4-present-walkthroughs-with-slide-view) |
| Search, zoom, and read details | Press `/`, right-drag, or click | [Explore](010-docs/030-user-guide.md#5-explore-and-inspect-diagrams) |
| Lock where a card sits | Drag the card and copy the positions | [Arrange cards](010-docs/030-user-guide.md#6-adjust-and-pin-layouts-with-edit-layout) |
| Put a slide in a document or chat | **Settings**, then **Picture (PNG)** or **Drawing you can edit (SVG)** | [Save a picture](010-docs/030-user-guide.md#save-a-picture) |
| Share or print | Send `presentmydiagrams/index.html`, or export a PDF | [Export a PDF](010-docs/030-user-guide.md#export-a-pdf) |

## Use it in an enterprise

The tool runs on your own computer.

- **Your data:**
  - The tool sends nothing out. It has no vendor server, account, usage tracking, or cookie.
  - A Content Security Policy inside the built page makes the browser block background network requests.
- **Sharing inside your enterprise:**
  - Host the built `index.html` on an intranet, SharePoint, a Confluence attachment, or an air-gapped network.
  - The page is one file that opens in Chrome or Safari without plugins.
- **Version control:**
  - Every diagram is a plain-text JSON file beside your source code.
  - You can compare changes in pull requests, branch with your features, and roll back.
- **Before your enterprise adopts the tool:**
  - [Using PresentMyDiagrams in an enterprise](https://presentmydiagrams.com/enterprise/) lists network use, releases, licenses, EU notes, and limits.
  - [Protections and their tests](https://presentmydiagrams.com/security/) shows what the checks prove.
  - [Security policy](.github/SECURITY.md) explains how to report a vulnerability.

## Is PresentMyDiagrams the right tool?

The [tool comparison](010-docs/040-tool-comparison.md) covers draw.io, Excalidraw, Mermaid, D2, and tldraw.

- **Choose PresentMyDiagrams when:**
  - Your systems change often, and you do not want to drag boxes or fix arrows.
  - Readers need to click, search, open linked diagrams, or step through slides.
- **Choose another tool when:**
  - Use Excalidraw for freehand sketches and sticky notes.
  - Use draw.io for icon packs from cloud vendors.
  - Use Mermaid for charts that show inside a GitHub README.

## Change the viewer

Clone this repository when you want to change how diagrams look or work. The build writes the examples to `dist/index.html`.

```bash
git clone https://github.com/kanad13/present-my-diagrams.git
cd present-my-diagrams
npm install
npm run build
```

## Find your way around

- [User guide](010-docs/030-user-guide.md), with 10 short videos
- [Active plan](010-docs/010-plan.md) and [architectural decisions](010-docs/020-decisions.md)
- [Rules for writing diagram files](030-diagrams/120-authoring-rules.md)
- [Checks that `npm run verify` runs](090-tests/README.md)
- [Repository rules](AGENTS.md)

| Folder | Role |
| :--- | :--- |
| [010-docs/](010-docs/README.md) | User guide, tool comparison, screenshots, plan, decisions, and website plan |
| [020-app/](020-app/README.md) | Single-file React Flow viewer |
| [030-diagrams/](030-diagrams/README.md) | Example diagrams, building-block reference, schema, and authoring rules |
| [040-scripts/](040-scripts/README.md) | Command line, layout, picture check, PDF export, capture, video, and site build scripts |
| [050-site/](050-site/README.md) | Static website source for `presentmydiagrams.com` |
| [090-tests/](090-tests/README.md) | Automated checks run by `npm run verify` |

## Creator and license

- **Creator:**
  - [Kunal Pathak](https://www.kunal-pathak.com) created PresentMyDiagrams.
  - The website is [presentmydiagrams.com](https://presentmydiagrams.com).
  - The source is at [github.com/kanad13/present-my-diagrams](https://github.com/kanad13/present-my-diagrams).
- **License:**
  - The code uses the [MIT license](LICENSE).
  - Every package bundled inside the built page uses MIT, ISC, or BSD-3-Clause.
  - The viewer shows each license text under **`i`**.
