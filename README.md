# PresentMyDiagrams

**Type one sentence. Present the picture.**

PresentMyDiagrams is a free add-on for Claude Code, Codex, and Cursor. Your AI assistant draws the diagram. You get one file that opens in your browser, where you click through the diagram and present it.

![A pizza order drawn as six step cards, beside a card that says what the tool is](010-docs/010-assets/010-start-here-slide.png)

**[Try the live demo](https://presentmydiagrams.com/demo/)** · **[Browse the templates](https://presentmydiagrams.com/templates/)** · **[User guide and videos](010-docs/030-user-guide.md)** · **[Website](https://presentmydiagrams.com)**

## Draw your own diagram in two steps

You need [Node.js 22.12 or newer](https://nodejs.org) and Claude Code, Codex, or Cursor.

1. Install the package:

```bash
npm install -g present-my-diagrams
```

2. Ask your AI assistant, in the folder you want to draw about:

```text
Use PresentMyDiagrams to draw how a pizza order gets to my door, as slides. Then open it.
```

- **What you get:**
  - Your assistant creates a diagrams folder and draws the diagram in it.
  - The assistant builds one page, `dist/index.html`, inside that folder.
  - Double-click `dist/index.html` if the page does not open by itself.
  - Commit the `030-diagrams/*.json` files to Git to keep diagram versions beside your work.
- **If something goes wrong:**
  - Keep the name PresentMyDiagrams in your sentence.
  - Without the name, the assistant draws something else.
  - Keep folder paths free of `#`.
  - If `npm install -g` reports `EACCES`, follow [npm's guide to permission errors](https://docs.npmjs.com/resolving-eacces-permissions-errors-when-installing-packages-globally).

## Click through a finished diagram

Open a detail, reveal steps, and open an example.

<!-- video:hero -->

https://github.com/user-attachments/assets/612ab764-dd81-45da-b534-0efbfbfd4a75

<!-- /video:hero -->

## Change a diagram by asking

Ask for a change in one sentence. Your assistant edits the diagram file, lays out the cards, checks the file, and builds the page again.

<!-- video:ai-update -->

https://github.com/user-attachments/assets/4f500f40-d07b-413e-85e2-502905e1cbcd

<!-- /video:ai-update -->

## Present a diagram as slides

Reveal one step at a time, jump to any slide, and see all slides at once.

<!-- video:present-and-reveal -->

https://github.com/user-attachments/assets/e90e3491-563b-4927-97fb-f043f6c20f23

<!-- /video:present-and-reveal -->

## What you can ask for

| You want to | Say or do this | Guide |
| :--- | :--- | :--- |
| Draw part of your code | *"Use PresentMyDiagrams to map src/checkout/ as slides."* | [Create with your assistant](010-docs/030-user-guide.md#3-create-and-update-diagrams-with-an-ai-agent) |
| Explain something to new people | *"Use PresentMyDiagrams to make slides that show new hires how checkout works."* | [Present](010-docs/030-user-guide.md#4-present-walkthroughs-with-slide-view) |
| Search, zoom, and read details | Press `/`, right-drag, or click | [Explore](010-docs/030-user-guide.md#5-explore-and-inspect-diagrams) |
| Lock where a card sits | Drag the card and copy the positions | [Arrange cards](010-docs/030-user-guide.md#6-adjust-and-pin-layouts-with-edit-layout) |
| Share or print | Send `dist/index.html`, or export a PDF | [Export a PDF](010-docs/030-user-guide.md#export-a-pdf) |

## Use it at work

The tool runs on your own computer.

- **Your data:**
  - The tool has no vendor server, account, cloud upload, or tracking cookie.
  - A Content Security Policy inside `dist/index.html` makes the browser block background network requests.
  - A cloud AI assistant still sends what it reads to its provider.
  - A local or approved AI model keeps every diagram inside your organization.
- **Sharing inside your organization:**
  - Host `dist/index.html` on an intranet, SharePoint, a Confluence attachment, or an air-gapped network.
  - The page is one file that opens in Chrome or Safari without plugins.
- **Version control:**
  - Every diagram is a plain-text JSON file beside your source code.
  - You can compare changes in pull requests, branch with your features, and roll back.
- **Before your organization adopts the tool:**
  - [Using PresentMyDiagrams at work](https://presentmydiagrams.com/enterprise/) lists network use, releases, licenses, and limits.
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

## Other ways to set up

- **Manual folder setup, without a global install:**
  - Run both commands.
  - The commands add only a `diagrams/` folder.

```bash
npx -y present-my-diagrams init ./diagrams
npx -y present-my-diagrams build --dir ./diagrams
```

- **Look at the samples:**
  - Open `diagrams/dist/index.html` to browse nine templates and a building-block reference.
  - The [user guide](010-docs/030-user-guide.md#1-install-and-open-the-viewer) lists every command, the `package.json` shortcut, PDF export, and upgrades.
- **Changes to the viewer code:**
  - Clone this repository and build it.

```bash
git clone https://github.com/kanad13/present-my-diagrams.git
cd present-my-diagrams
npm install
npm run build
```

## Find your way around

- [User guide](010-docs/030-user-guide.md), with 10 short videos
- [Active plan](010-docs/010-plan.md) and [architectural decisions](010-docs/020-decisions.md)
- [Rules for writing diagram files](030-diagrams/AGENTS.md)
- [Checks that `npm run verify` runs](090-tests/README.md)
- [Repository rules](AGENTS.md)

| Folder | Role |
| :--- | :--- |
| [010-docs/](010-docs/README.md) | User guide, tool comparison, screenshots, plan, decisions, and website plan |
| [020-app/](020-app/README.md) | Single-file React Flow viewer |
| [030-diagrams/](030-diagrams/README.md) | Bundled templates, building-block reference, schema, and authoring rules |
| [040-scripts/](040-scripts/README.md) | Offline layout, CLI (`pmd`), PDF export, capture, video, and site build scripts |
| [050-site/](050-site/README.md) | Static website source for `presentmydiagrams.com` |
| [090-tests/](090-tests/README.md) | Automated checks run by `npm run verify` |

## Creator and license

- **Creator:**
  - [Kunal Pathak](https://www.kunal-pathak.com) created PresentMyDiagrams.
  - The website is [presentmydiagrams.com](https://presentmydiagrams.com).
  - The source is at [github.com/kanad13/present-my-diagrams](https://github.com/kanad13/present-my-diagrams).
- **License:**
  - The code uses the [MIT license](LICENSE).
  - Every package bundled inside `dist/index.html` uses MIT, ISC, or BSD-3-Clause.
  - The viewer shows each license text under **`i`**.
