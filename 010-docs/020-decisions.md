# Context and Architectural Decisions

This file holds the fixed project context and the active architectural decision records (ADRs).

## Project Context

- **Locality:** Diagrams stay on the user's computer. The scripts and the built HTML send no data anywhere and need no website.
- **Licensing:** PresentMyDiagrams uses the [MIT license](../LICENSE). Every package inside `dist/index.html` uses MIT, ISC, or BSD-3-Clause. Build and test tools also use free licenses, such as Apache-2.0, EPL-2.0, and MPL-2.0. The one exception is the optional CodeQL CLI, which [GitHub's terms](https://github.com/github/codeql-cli-binaries/blob/main/LICENSE.md) offer free of charge for open-source code. Tools that need a paid license stay excluded.
- **Delivery:** One offline file holds every diagram behind a dropdown and opens over `file://` without a web server. A user gets `presentmydiagrams/index.html`, and this repository builds `dist/index.html`.
- **Authoring:** AI agents, including smaller models, write diagram JSON from prompts in any language. Machine IDs stay ASCII kebab-case; display text accepts full UTF-8. The closed contract and the automated checks keep their results valid.

**Revisit context when:** Diagrams need multi-user hosting over HTTP, or policy approves external assets or paid tools.

---

## ADR-010 - Single-file React Flow viewer on Vite

### Selected approach

- Build the viewer with React, `@xyflow/react`, Tailwind CSS, Vite, and `vite-plugin-singlefile`. All five use the MIT license.
- Bundle every diagram in `030-diagrams/` at build time with `import.meta.glob`, so the page never calls `fetch()`.
- Set `base: './'` and `cssCodeSplit: false`, so `dist/index.html` opens over `file://`.
- Show the React Flow attribution link. Its authors ask that only paying subscribers hide it.
- Branch lines that share a port close to that port, and put each label on the part of its line that no other line uses. A card that calls several others then stays readable without hand placement.
- Put a Content Security Policy in the built page, as [ADR-160](#adr-160---security-and-supply-chain-posture) describes.

### Rejected approaches

- `tldraw`: Production use needs a license key.
- `Excalidraw`: Its canvas cannot hold interactive React cards, detail drawers, or moving lines.
- `Next.js` or several output files: Needs a server, or splits code into files that a double-clicked page cannot load.
- `One HTML file per diagram`: Repeats the viewer and prevents switching between related diagrams.

### Revisit when

- `dist/index.html` exceeds 5 MB and opens slowly, or a target browser blocks inline module scripts over `file://`.

---

## ADR-020 - Offline `elkjs` layout that never moves a pinned card

### Selected approach

- Use `elkjs` under EPL-2.0, its alternative to GPL-3.0-or-later. Run this JavaScript build of the Eclipse Layout Kernel, only inside [010-layout.mjs](../040-scripts/010-layout.mjs).
- Size every card from its content before the layout starts. Include port labels, outside notes, and group labels.
- Share those measurements between the layout script and the viewer through [cardMetrics.mjs](../020-app/cardMetrics.mjs), so reserved space and drawn space stay equal.
- Write `position`, `width`, and `height` back to the diagram file.
- Never move a node with `"pinned": true`. Let it grow when its content no longer fits.
- Move unpinned nodes out of the way of pinned ones.
- When a reply forms a loop, keep the order of nodes in the file.
- Place the slides of a deck in one row when every top-level node belongs to a slide and no line joins two slides.

### Rejected approaches

- `elkjs in the browser`: Adds more than 1 MB to `dist/index.html` and can freeze the page during layout.
- `Dagre`: Handles nested groups poorly, so cards overlap.
- `Coordinates written by the agent`: Fails on dense diagrams with groups and several ports on one side.
- `Pinned cards with a fixed size`: Cuts off text after an edit.

### Revisit when

- Readers need automatic layout inside `dist/index.html`, or ELK produces overlaps that sizes and spacing cannot fix.

---

## ADR-030 - Closed JSON contract and text-first local components

### Selected approach

- Check every diagram against [010-schema.json](../030-diagrams/010-schema.json) itself. [020-schema-check.mjs](../090-tests/020-schema-check.mjs) evaluates the schema and adds only the rules that a schema cannot express, such as references between nodes.
- Reject a field that has no effect on its node, port, or line kind.
- Build every component in [020-app/](../020-app/README.md) with Tailwind CSS and inline SVG paths. Add no icon packs, external fonts, or components for one diagram. The logo is the one picture file, [050-brand-icon.svg](../020-app/050-brand-icon.svg), supplied by the owner.
- Keep field limits and selection guidance in [030-diagrams/120-authoring-rules.md](../030-diagrams/120-authoring-rules.md).

### Rejected approaches

- `Authoring rules in prose only`: Lets models invent colors, spacing, and field names.
- `Limits repeated in the checker`: Drift from the schema without a failing check.
- `One TSX file per diagram`: Bypasses the schema and adds build risk.
- `Icon libraries` (`lucide-react`, cloud SVG packs): Add weight and move attention from the text.
- `React Flow Pro templates`: Need a paid subscription.

### Revisit when

- Authoring repeatedly needs a visual that no node, port, or line kind can express.
- A user requests domain icons for one diagram family.

---

## ADR-040 - Presentations as a camera over the same diagram

### Selected approach

- Store slides in the diagram file: optional `slides[]`, and optional `initialView` to open on slide 1. Derive the mode from these fields, and add no mode field.
- Provide the plain-text `textCard` node for bullet points.
- Frame the slide's targets, including every card inside a targeted group. Keep them clear of the title banner, the bottom bars, and the MiniMap.
- Dim all other cards and lines to `opacity: 0.22`, hide their moving dots, and make them unreachable by mouse and keyboard.
- Let optional `steps[]` reveal targets. A line shows with its cards unless a later step lists it in `showEdges`, so a reply can follow its request.
- Frame the whole slide from its first step, and hide upcoming cards completely.
- Move by step first, then by slide. Keep the buttons at fixed positions, so the next click lands on the same spot.
- Remember the slide and step while the reader is in Overview.
- Hide the MiniMap by default so the canvas stays uncluttered. Readers can toggle it anytime via **Map**, and when visible it shows every card so a presenter sees what comes next.

### Rejected approaches

- `Separate Git branch for slides`: Splits fixes across branches and breaks single-file delivery.
- `Markdown slides`: Need a Markdown parser and cannot reveal parts of a live diagram.
- `A second React Flow canvas inside a slide`: Competes for wheel, zoom, and pointer events.
- `One slide per reveal state`: Repeats the target list, moves the camera at each reveal, and still shows upcoming cards faintly.

### Revisit when

- Authors need tables, code blocks, or headings that `textCard` bullets cannot express.

---

## ADR-050 - Local Playwright checks, PDF export by command, and picture export in the viewer

### Selected approach

- Use local Playwright (Apache-2.0) for every browser check. It never enters a built page.
- Ship `playwright-core` with the npm package, so a user gets the picture check and PDF export with an installed Chrome, Edge, or Chromium and no browser download. This repository uses `playwright`, which adds the test browsers.
- Keep one picture check in [070-picture-check.mjs](../040-scripts/070-picture-check.mjs), which both `build` and the repository checks use.
- Test the built file over `file://`, never a development server. Fail on any network request or console error.
- Refuse a build that is older than its source files.
- Derive the expected result of each visual check from the diagram JSON, so the check also covers diagrams that users add.
- Export PDF files with `npm run export:pdf -- <id>`, which prints the viewer's own canvas.
- Let a reader save the current slide or diagram as PNG or SVG from **Settings**, so sharing a picture needs no command line.
- Draw the picture with the viewer's own code in [020-app/060-export](../020-app/060-export/README.md). It reads the elements on the screen and writes plain SVG shapes and text. PNG is that SVG drawn on a canvas.
- Keep the exported SVG free of scripts, `foreignObject`, embedded pages, images, and links, and escape all diagram text.
- Save only what the slide shows: no faded or hidden cards, no panels, and no buttons.
- Link from **Settings** to the PDF guide on the website. The link opens only on click, so the file still calls no server by itself.
- Support Chrome and Safari on a Mac. Run the navigation, security, and picture export checks in Chromium and, on a Mac, in WebKit, the engine of Safari. Every other script uses Chromium.
- Launch browsers only through [030-browser.mjs](../040-scripts/030-browser.mjs), so every script picks them by the same rules. The copied demo video scripts in ADR-120 are the exception.
- See [090-tests/README.md](../090-tests/README.md) for the list of checks and the CI (continuous integration) triggers.

### Rejected approaches

- `html-to-image`: Wraps page markup inside SVG, which drawing tools outside the browser show as blank, and adds a dependency.
- `dom-to-svg`: Has no release since 2022 and needs patches to draw these cards.
- `PDF button in the viewer`: A browser cannot make the one-page-per-slide file without a print dialog for every slide.
- `A PDF library such as pdf-lib`: Merges pages that one print call already produces.
- `PowerPoint export`: Turns live cards and lines into shapes that nobody can edit sensibly.
- `Browser files in the repository`: Add more than 100 MB that every Playwright update replaces.
- `Checks against the development server`: Miss problems that appear only over `file://`.

### Revisit when

- A card or line style cannot be drawn by the export code without large new work.
- Readers need embedded fonts, one file for a whole deck, or a PDF without a command.

---

## ADR-060 - Two themes and an accessible canvas

### Selected approach

- Drive both themes from one `.dark` class on `<html>`, React Flow's `forceColorMode`, and the `--pmd-*` CSS properties in [styles.css](../020-app/styles.css).
- Follow the system theme by default. Group **Theme**, **Pause Motion**, and **Edit Layout** inside the bottom-right **Settings** popover so the top bar holds only brand, diagram selector, subtitle, and search. Save a reader's theme choice in `localStorage`, and ignore the error when `file://` blocks storage.
- Allow only the six named tones in diagram JSON.
- In dark mode, use opaque cards on a darker canvas, so grid dots and group fills never show through text.
- Follow the system's reduced-motion setting until the reader chooses. Paused motion also makes camera moves instant.
- Open the details of a focused card or line with `Enter`. A panel opened from the keyboard takes focus and gives it back when it closes.
- Leave browser shortcuts and form fields their own keys.
- Close the detail drawer on a click anywhere outside it. Moving the canvas keeps it open.
- Close one layer per `Escape`: zoom box, slide list, popup, detail drawer, Edit Layout panel, then Slide View.
- Soften cards without a direct line to the hovered card to `0.35`, in Overview only.
- Keep every control usable in narrow windows.

### Rejected approaches

- `Off switch for single-key shortcuts`: Adds a setting that `file://` cannot always remember. The keys stay quiet in text boxes, and `?` lists them.
- `Hover note on keyboard focus`: Repeats the text that `Enter` opens in the detail drawer.
- `Translucent card bodies`: Let the grid and group fills show behind text.
- `Pure black canvas`: Hides shadows and makes bright lines tiring to look at.
- `Color fields in diagram JSON`: Break the uniform look across authoring sessions.
- `Hover dimming in Slide View`: Conflicts with the slide's own dimming.

### Revisit when

- CSS properties stop working inside SVG markers in a target browser, or users request more palettes.

---

## ADR-070 - Creator credit and license notices inside every output

### Selected approach

- Store the creator, personal website (`author.url`), project website, repository, version, and license in [package.json](../package.json). Read them through [040-credits.mjs](../040-scripts/040-credits.mjs), exposing `TOOL_AUTHOR_URL` separately so `MADE_WITH` stays compact in diagram JSON files.
- Write the credit into the built HTML and the info popup (`AboutPanel`), with clickable links to the website, how-to videos (`/how-to/`), GitHub repository, and creator website.
- Also link `/how-to/` from `ShortcutsPanel`, so readers pressing `?` reach the video tutorials in one click.
- Embed the license text of every bundled package. Fail the build when a package has none.
- When a package publishes no license file, keep a copy of its upstream text in `040-scripts/`, and name it in [vite.config.ts](../vite.config.ts).
- Let `npm run layout` write the credit into the `madeWith` field of each diagram. The field names the tool's creator, never the author of a diagram.
- Open links in the info and shortcuts popups only on click.

### Rejected approaches

- `Credit typed by agents`: Varies between sessions and can name the wrong author.
- `Required madeWith field`: Breaks older files, and the MIT license does not require a credit in data files.
- `License comments kept by the minifier`: Keep short headers and drop the full license texts.

### Revisit when

- The creator, repository address, or license changes, or a bundled package uses a license outside MIT, ISC, and BSD-3-Clause.

---

## ADR-080 - Linked diagrams with page addresses

### Selected approach

- Let any node open another diagram through the optional `opensDiagram` field. The schema check rejects a link to a missing file.
- Record the diagram, view, slide, and step in the `#` part of the page address, such as `#/110-presentation-slide-layouts/slide/3/step/2`.
- Add a browser history entry when a diagram opens, and replace the entry for moves inside a diagram. The browser's Back button then returns to the exact slide and step.
- Store the slide position in the history entry too, because an Overview address does not contain it.
- Show a `Back to` button after a reader follows a link.
- Open the first diagram for an unknown address, and use the nearest valid slide and step for numbers out of range.

### Rejected approaches

- `Popup with the linked diagram`: Needs a second canvas, a second set of controls, and its own keyboard rules.
- `Magnified card in place`: Has no room for the new cards and lines, which are the reason to look closer.
- `History list inside the viewer`: Breaks the browser's Back button and loses the position on reload.
- `Links to a slide of another diagram`: Tie one file to the slide order of another.

### Revisit when

- Readers need to compare the parent and the linked diagram side by side.

---

## ADR-090 - No code formatter

### Selected approach

- Format code and Markdown by following the surrounding file. Install no formatter.

### Rejected approaches

- `Prettier`: Rewrites most files in one unreviewable change, and adds a dependency whose output nobody here has asked for.

### Revisit when

- Reviews spend time on formatting, or several people edit the same files regularly.

---

## ADR-100 - Zoom to a drawn box

### Selected approach

- Zoom to a box that the reader draws with the right mouse button. Left-drag keeps moving the canvas and the cards.
- Use the right mouse button only. Readers without one zoom with the zoom buttons, the slider, the `+` and `-` keys, or a pinch.
- Name both mouse gestures in the shortcut popup, because no button shows them.
- Fill the canvas with the box, without margins for the bars or the minimap. Margins make a large box zoom out instead of in.
- Frame the current view again on a double right-click: the active slide in Slide View, or the whole diagram in Overview. Store no earlier camera position, because a resized window makes it wrong.
- Zoom one step on the center of the canvas with `+` and `-`. These keys and card search give keyboard users the same reach as the box.
- Handle the gesture in [MarqueeZoom.tsx](../020-app/030-controls/MarqueeZoom.tsx), before React Flow sees the events. React Flow offers a selection box, but no zoom box.
- Hide the browser's right-click menu everywhere except in text boxes, where readers paste. Accept two right-clicks up to 900 ms apart, because one right-click does nothing.
- Glide for 800 ms on every camera move, and for 400 ms per zoom step. Use a sine curve. In a box zoom, it keeps the growth between two frames near 5%. React Flow's own curve reaches 35% in 250 ms.
- Zoom to twice the size on a double-click, and to half with `Shift`, as React Flow does. The viewer handles this itself, because React Flow fixes the speed at 250 ms. Keep React Flow's `Shift`+drag selection. The selection moves several cards at once before **Copy Positions**.

### Rejected approaches

- `Left-drag on the empty canvas`: Takes the gesture that moves the canvas.
- `React Flow's selection box as the zoom box`: Selects cards while it draws, and accepts only the left button.
- `Button or key that lets the left button draw one box`: Zooms in without a matching way out, and repeats what the zoom buttons do.
- `Glides of 500 ms or less`: Feel abrupt when a small box fills the canvas.
- `Key that returns to the previous view`: Repeats what the double right-click and `0` already do well enough.
- `Removing the minimap`: Loses navigation at high zoom when a reader wants it. Instead, hide it by default and let **Map** in the bottom-right dock open it above the dock.

### Revisit when

- React Flow adds a zoom box of its own, or readers need the browser's right-click menu outside text boxes.

---

## ADR-110 - Documents checked against the viewer

### Selected approach

- Compare the guide with the running viewer: every control that it names, every row of its shortcut table, and every key that the viewer answers.
- Record a fingerprint of the viewer sources and examples when `npm run capture:docs` takes the screenshots. Fail [080-docs-check.mjs](../090-tests/080-docs-check.mjs) when the sources no longer match it.
- Skip the fingerprint in a checkout whose examples were deleted, and print that it was skipped.

### Rejected approaches

- `Pixel comparison with fresh screenshots`: Fonts differ between macOS and Linux, so the check fails without a real change.
- `File dates`: Git does not keep them, so every clone looks outdated.
- `A reminder in the instructions only`: Depends on each session remembering it.

### Revisit when

- Small source edits cause frequent captures that change no picture.

---

## ADR-120 - Demo videos as GitHub attachments, published by hand

### Selected approach

- Record and publish with the scripts of the `demo-video` skill, copied unchanged into [040-scripts/120-demo-video/](../040-scripts/120-demo-video/README.md). The skill owns every rule about how a video looks, moves, and is encoded.
- Maintain a focused 11-clip catalog (4 end-to-end tours and 7 single-feature clips) covering every major workflow and control. A tour may repeat a step that a feature clip shows. Embed matching clips in the README, user guide, and website.
- Give zoom its own clip. A clip that mixes zoom with another feature does not teach that `0` leaves the slide.
- Keep only repository facts in [demo-video.config.mjs](../demo-video.config.mjs): what each video shows, its sources, and where addresses go.
- Record from `dist/index.html`. Show a requested change with a second build from [130-build-video-variant.mjs](../040-scripts/130-build-video-variant.mjs), which never edits `030-diagrams/`.
- Upload to issue 4, which stays closed and locked. Keep the addresses in [140-videos.json](010-assets/140-videos.json).
- Publish from a signed-in machine, after the owner approves the upload.
- `check:docs` warns about an old video and never fails.

### Rejected approaches

- `A recorder of our own`: Duplicates the skill, and its video rules drift from it.
- `Task video files in Git`: GitHub shows a broken image instead of a player, and every new recording grows the history. The two home page clips stay in Git, because the website serves them.
- `Publishing from GitHub Actions`: GitHub refuses the built-in token.
- `A personal access token as a CI secret`: Gives a workflow in a public repository the right to write as its owner.
- `A failing check for old videos`: Blocks a contributor who cannot upload.

### Revisit when

- The skill cannot record a behavior that the videos must show.
- The GitHub Actions token can upload, `gh` can delete attachments, or GitHub stops showing a player for attachment addresses.

---

## ADR-130 - Static SEO website and read-only demo on Cloudflare Workers

### Selected approach

- Keep `npm run build` producing the offline, zero-network single-file `dist/index.html` that opens over `file://` and carries no website assets.
- Build the hosted website (`https://presentmydiagrams.com/`) from [050-site/](../050-site/README.md) with [090-build-site.mjs](../040-scripts/090-build-site.mjs) (`npm run build:site`) into gitignored `dist-site/`.
- Copy `dist/index.html` unchanged into `dist-site/demo/index.html`, so the live interactive demo at `https://presentmydiagrams.com/demo/` matches the offline file byte for byte.
- Decide page topics and feature ranks in the [website content plan](050-website-content.md).
- Write the website for readers who are not programmers. Keep implementation detail in the repository documents.
- Open every link in a new tab without a referrer, and link to each destination once per page.
- Serve pages with a strict Content Security Policy (`script-src 'self'`, `frame-ancestors 'none'`) and a minimal self-hosted progressive-enhancement script (`assets/site.js`) for theme toggling and code-block copy buttons.
- Organize the site around pain-point contrast, search-intent titles, one `/examples/` gallery, and one way to start: a sentence that the reader gives to their AI assistant. Redirect the `/templates/` addresses to it.
- Serve two short silent clips on the home page from the site itself: the intro loop, which starts on its own, and the tour below it. A first-time visitor sees what the tool does without pressing play, and no third party learns of the visit. The intro loop is an animation, and the page says so.
- Play each task video from its GitHub attachment address and load nothing until a reader plays it. Take each video label from [demo-video.config.mjs](../demo-video.config.mjs) and each still from [050-site/040-video-posters/](../050-site/040-video-posters/README.md).
- Write short legal notices about the website that name no person and give GitHub issues as the only contact. The owner accepts that they leave out items that EU and German law list.
- Deploy `dist-site/` through `.github/workflows/verify.yml` (the `deploy` job waits for every test job, and for the package release when a new version exists) using `cloudflare/wrangler-action` on push to `main` and manual `workflow_dispatch`, authenticating with a scoped Account API token instead of the Cloudflare GitHub App so tests stay blocking and GitHub permissions stay minimal.
- Omit `immutable` caching on unhashed `/assets/*` files so Cloudflare's default `must-revalidate` + `ETag` keeps edits fresh, and detach `Content-Security-Policy` on `/demo/*` with `! Content-Security-Policy` so the single-file viewer runs while marketing pages keep `script-src 'self'`. See [050-site/README.md](../050-site/README.md#hosting-and-deployment) for configuration and primary Cloudflare and GitHub citations.
- Keep user authoring, layout, verification, PDF export, and personal diagrams 100% local and offline.

### Rejected approaches

- `Serving raw dist/index.html at the domain root`: Gives search engines and visitors no landing page, no guide content, and no structured metadata.
- `Mixing marketing pages into dist/index.html`: Bloats the single-file offline bundle and couples local diagrams to website copy.
- `Separate repository for the marketing site`: Duplicates screenshots, viewer credits, and deployment steps across two repositories.
- `FAQ structured data`: Google Search shows no FAQ rich results.
- `Client-side SPA framework for marketing pages`: Adds JavaScript weight and slows indexing where static HTML suffices.

### Revisit when

- Public hosting needs server-side features, accounts, or private diagram storage.

---

## ADR-140 - Example catalog and Hub navigation

### Selected approach

- Ship the examples in [030-diagrams/](../030-diagrams/README.md) (`020`–`110`), with [990-building-blocks.json](../030-diagrams/990-building-blocks.json) last as the reference for every card and line kind.
- Call them "examples" wherever a person reads, and call a person's own files "your diagrams". A user's page holds only their diagrams.
- Open `dist/index.html` (and the public `/demo/`) on [020-start-here-hub.json](../030-diagrams/020-start-here-hub.json), whose Slide 1 draws an everyday pizza order. Slide 2 links the 10 examples (`030`–`990`) through `opensDiagram` cards, and Slide 3 shows how to draw your own.
- Give each pattern example (`030`–`110`) a dedicated `About this example` slide (`textCard` plus `details`), excluded from Slide 1 so diagrams stay self-contained at a glance without side-panel text.
- Require a landing hub only when a folder holds two or more diagrams. Single-diagram workspaces open directly on that diagram and rely on the viewer's built-in `i` and `?` popups for how-to videos, docs, GitHub, and shortcuts.
- Keep schema limits, port rules, and the choice between diagram, deck, and reveal in [030-diagrams/120-authoring-rules.md](../030-diagrams/120-authoring-rules.md). Contributors read that file, and `present-my-diagrams guide` prints it to a user's assistant.
- When no link led to the open diagram and it is not the first one, show a button at the top left that opens the first one. It reads `All examples` in the examples and `Home` elsewhere.
- Show a high-contrast `Back to` pill (`window.history.back()`) after following any diagram link; keep the top bar free of a separate `Home` button because the `Diagrams` selector already jumps to any file.

### Rejected approaches

- `Separate examples folder and second HTML bundle`: Duplicates build scripts, checks, and HTML outputs while splitting the interactive gallery from the main viewer.
- `Custom metadata keys in 010-schema.json`: Adds viewer and schema churn when `textCard` and `details` already carry structured guidance.
- `Persistent Home button in the top bar`: Crowds the diagram selector and subtitle while duplicating the `Diagrams` dropdown and `Back to` pill.

### Revisit when

- `dist/index.html` approaches 5 MB or example authoring needs metadata fields that `textCard` and `details` cannot express.

---

## ADR-150 - Public Node CLI package published to npmjs.org

### Selected approach

- Publish unscoped `present-my-diagrams` to `https://registry.npmjs.org` with public access, with one command name and the command line in [040-scripts/110-cli.mjs](../040-scripts/110-cli.mjs). Consumers need no token and no install step.
- Start every user from one sentence: `Run npx -y present-my-diagrams@latest and follow its instructions to draw how our checkout works.` Without `@latest`, `npx` runs an older global or project copy.
- Print the steps for the assistant when the command has no arguments, and print the drawing rules with `guide`. The rules then always match the running version.
- Name the running version in every command that the tool prints for a follow-up. A person who writes a version number in the start sentence then stays on that version. The start sentence and the folder's `README.md` keep `@latest`, because both start new work.
- Create `presentmydiagrams/` in the project on the first `build`. It holds the user's diagrams, the page, a short `README.md`, and a `.gitignore` for the page. Write nothing outside it.
- Give each new diagram its own numbered file in that folder, so one request never replaces the diagram of another. The page shows every file, and `build` names each one.
- Link each later diagram from a card on the lowest-numbered one, which opens first. The **Diagrams** list at the top also shows them all.
- Make `build` check the files, lay them out, write the page, and check the picture in one run. A file error keeps the old page.
- Run every command against the current directory or `--dir <path>`, through `PMD_WORKDIR`, which names that folder, in [040-scripts/060-project-files.mjs](../040-scripts/060-project-files.mjs).
- Load the browser library in [040-scripts/030-browser.mjs](../040-scripts/030-browser.mjs). When no Chrome, Edge, or Chromium exists, `build` still writes the page and says that the picture is unchecked.
- Verify the packed `.tgz` in a temporary consumer folder on every run with [090-tests/120-package-check.mjs](../090-tests/120-package-check.mjs) (`npm run check:package`). [090-tests/README.md](../090-tests/README.md) lists what it proves.
- Gate package releases in [verify.yml](../.github/workflows/verify.yml) with `check-publish` (skips already-published versions so routine pushes to `main` create zero approval prompts) followed by `publish-package` targeting GitHub Environment `kanad13` with [required reviewers](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments) (`prevent_self_review: false` for solo-maintainer approval).
- Publish new versions to `npmjs.org` with `npm publish --access public` on Node 24.
- Authenticate with `id-token: write` through [npm Trusted Publishing (OIDC)](https://docs.npmjs.com/trusted-publishers/). The publish stores no npm token and adds SLSA provenance.
- Verify live registry installs after publishing via [130-package-smoke.mjs](../090-tests/130-package-smoke.mjs) (`npm run smoke:package`).
- Look at the Readme tab of the [npm page](https://www.npmjs.com/package/present-my-diagrams) after publishing. The registry holds the README.
- The website can omit the README of a package first published through staged publishing ([npm/cli#10570](https://github.com/npm/cli/issues/10570)). Only npm support can rebuild that page.
- Link each runtime dependency on its own into the build folder, because npm places them in several folders when a project holds other versions.
- Keep the packages that `build` needs in `dependencies`.
- Load `@vitejs/plugin-react` only in the development server. Under `legacy-peer-deps`, its import of Vite reaches an older Vite in the user's project.
- Replace `presentmydiagrams/index.html` only when its generator tag names PresentMyDiagrams, because a user can keep their own page there.
- Reject unknown arguments before writing any file.

### Rejected approaches

- `Staged publishing (npm stage publish) in CI`: Triggers an npm registry frontend defect ([npm/cli#9405](https://github.com/npm/cli/issues/9405)) that hides the package README on `npmjs.com` even when `package/README.md` and `registry.npmjs.org/<pkg>.readme` are populated.
- `Direct OIDC publishing without an environment reviewer gate`: Lets any version bump merged to `main` publish to `npmjs.org` without explicit maintainer approval.
- `Static NPM_TOKEN secret in GitHub Actions`: Fails with `EOTP` under 2FA enforcement and creates a long-lived credential risk.
- `Scoped GitHub Packages release`: Forces every consumer to configure `~/.npmrc` and a GitHub Personal Access Token (`read:packages`) even for public installs.
- `Python package on PyPI`: Doubles dependency and support surface while still requiring Node.js to run the viewer, layout engine, and bundler.
- `A global install and an init command`: Add two steps before the first diagram, and copy the examples into the user's page.
- `A second short command name`: The name `pmd` belongs to another package on npm.
- `Container image as primary delivery`: Adds Docker overhead for local desktop users who already run Node.js and want to open the page locally.
- `Testing source files instead of a packed tarball`: Misses broken `files` allowlist entries, missing runtime dependencies, and `bin` path errors.

### Revisit when

- Users need a container image that exports PDFs on headless Linux in CI.
- npm shows the README of a package first published through staged publishing ([npm/cli#10570](https://github.com/npm/cli/issues/10570)), so the manual check has no purpose.

---

## ADR-160 - Security and supply-chain posture

### Selected approach

- Write a Content Security Policy into `dist/index.html` at build time.
- Start the policy from `default-src 'none'`, and name each inline script by its SHA-256 hash. The browser then blocks injected scripts and requests to other servers.
- Allow inline styles, because React Flow positions cards with style attributes. Allow pictures from the hosting server and from `data:` addresses.
- Block every host name in the browser that checks pictures and exports PDF files. It opens only local files, and an installed Chrome otherwise calls a Google server.
- Back each public security claim with a check. [140-security-check.mjs](../090-tests/140-security-check.mjs) attacks the built page and audits the repository. [120-package-check.mjs](../090-tests/120-package-check.mjs) checks what a user installs.
- Require Node.js 22.12 or newer, the oldest 22 release that Vite 8 supports.
- Stay on a Vite release that receives [regular patches](https://vite.dev/releases).
- Keep the npm package installable with `--ignore-scripts`.
- Deploy the website only after the package job succeeds or finds nothing to publish, so the site never shows a command that npm cannot run yet.
- Pin every GitHub action to a commit, and pin the `wrangler` version.
- Let [Dependabot](../.github/dependabot.yml) propose updates after seven days.
- Stop a deployment or release when `npm audit` reports a high or critical finding, or a registry signature fails.
- Pack, install, and build on Windows and on the oldest supported Node.js before a release.
- Accept vulnerability reports through [private reporting](../.github/SECURITY.md), and name that address in `/.well-known/security.txt`.
- Protect `main` on GitHub against force pushes and deletion, for administrators too. Require no pull request and no passing check before a push, so the maintainer pushes directly.
- State protections and their tests on the [security page](../050-site/010-guides/120-security.md).
- State adoption facts for enterprises on the [enterprise page](../050-site/010-guides/080-enterprise.md).
- Scan the code with CodeQL through the default setup on GitHub. A developer can run the same analysis with [150-codeql-check.mjs](../090-tests/150-codeql-check.mjs) before a push.

### Rejected approaches

- `'unsafe-inline' for scripts in the built page`: Lets markup that reaches the page run code.
- `Policy only in website headers`: Does not travel with a file that someone emails or copies.
- `Exact dependency versions in package.json`: Pins only direct packages and keeps consumers from taking fixes, while their lockfiles already pin the whole tree.
- `npm-shrinkwrap.json in the package`: Blocks consumers from patching a flaw without a new release here.
- `CodeQL inside npm run verify`: Makes every contributor and CI job download 900 MB, while GitHub already scans each push to `main`.

### Revisit when

- The viewer needs a network request, an external asset, `eval`, or a web worker.
- An enterprise requires a certification, a formal accessibility report, or a support agreement.
- A second maintainer joins, so releases can require a reviewer other than the author.
- Code scanning on GitHub names another CodeQL version, or this repository stops being open source.

---

## ADR-170 - Public claims cover the tool only

### Selected approach

- Lead with three facts: free, open source under the MIT license, and it never calls home.
- State what the tool does: it sends nothing out. Back each claim with a check.
- Add no notes about software that the reader chooses, such as an AI assistant, a sync client, or a Git remote. Readers know that each handles data its own way.
- Say that the tool works with Claude, ChatGPT, Gemini, Copilot, and local models and harnesses.
- Call the adopting organization an enterprise.
- State facts for EU reviews on the enterprise page, and never a compliance grade.
- Show what the tool does. Publish no list of limits, missing features, untested setups, or advice to use another tool. In comparisons, keep only rows where the tool has the feature, and keep every cell true.
- Keep facts that protect a reader or the owner: who can read a shared file, the requirements, and the legal page.

### Rejected approaches

- `Lists of limits, "No" rows, and "choose another tool" advice`: Undermine the tool that the page presents.
- `Notes about AI providers`: Invite the same note for every sync client and remote.
- `Claims about the whole setup, such as "nothing leaves your enterprise"`: Depend on software that the tool does not control.
- `Cursor in the list of assistants`: The owner leaves it out.
- `"EU-grade compliance"`: No such grade exists, and the project holds no certification.

### Revisit when

- The tool gains a feature that sends data, or the project starts to earn money, which changes its position under the Cyber Resilience Act.
