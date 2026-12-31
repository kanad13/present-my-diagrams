# Verification Suite (`090-tests/`)

## Purpose

Holds every automated check, and names the few points that a person or agent must check by eye.

## Start Here

Run the full suite from the repository root:

```bash
npm run verify
```

Install Node.js 22.12 or newer. Run `npm install`, then run `npm run setup:browser` once. On Linux, run `npx playwright install --with-deps chromium` instead. Without the matching browsers, a checkout prints a warning and uses older downloads, or an installed Chrome or Edge in place of Chromium.

The [verify workflow](../.github/workflows/verify.yml) runs the same command on GitHub for every pull request and every push. It also runs `npm audit`. A second job runs the package check on Windows and on the oldest supported Node.js.

## Workflow Verification Map

| Caller and Start | Action | Expected Result | Evidence and Trigger |
| :--- | :--- | :--- | :--- |
| A new user with an empty project | Run the command, read the steps, write a diagram, `build`, `export-pdf` | One offline page opens with the user's cards only, and only `presentmydiagrams/` is new | `check:package` each change, `smoke:package` after publishing |
| An assistant that gets the start sentence | Follow the printed steps in a small real project | A page that states the project's facts, with no fact dropped to pass a check | Manual gate, after a change to the steps or the drawing rules |
| A user who already has a diagram | Ask for another one, or ask for a change | A new file joins the page and replaces none, and a card on the first diagram opens it. A change edits only its own diagram. | `check:package` each change for the command; manual gate for the assistant |
| A user whose project holds other Vite or React versions | Run `build` beside them | The build succeeds and the project keeps its own versions | `check:package`, each change |
| A reader with a shared file | Open it from a folder, a web server, or an inner frame | The diagram shows and no other server receives a request | `check:security`, each change |
| An author who receives hostile diagram text | Build and open it | The text shows as text and no code runs | `check:security`, each change |
| A presenter | Move through slides, panels, search, and settings | Each control works and the console shows no error | `check:navigation`, each viewer change |
| A maintainer who releases | Push to `main` and approve | Audits, tests, and platform checks pass before publishing | [verify workflow](../.github/workflows/verify.yml), each push |
| A reader who needs a picture | Open **Settings** and save a PNG or SVG | A safe file holds exactly the current slide or diagram, and looks like the screen | `check:image-export`, each viewer change |
| A visitor to the website | Open a page | Headers, links, and security contact are correct | `check:site` each change, `smoke:site` after deploying |

## What Each Check Proves

| Command | Run it after | It proves that |
| :--- | :--- | :--- |
| `npm run check:structure` | Moving a file or editing a document | Names and numbers follow the rules, every folder has its two files, each README lists its folder, links and heading links work, and no document has a banner such as `Status: Draft` or `Last updated:`. |
| `npm run check:docs` | Changing the viewer or an example | The screenshots come from the current viewer and examples, and each one appears in the README or the guide. It warns, without failing, when a demo video is older than what it shows. |
| `npm run check:schema` | Editing a diagram | Every diagram follows the schema, and every reference between nodes, ports, edges, slides, steps, and files is valid. |
| `npm run check:unit` | Changing a script, a rule, a checker, or `vite.config.ts` | The layout, deck rules, page addresses, the static checkers give the right result, also for broken input. The policy hashes each script up to the closing tag that a browser finds. The web server of the site check serves no file outside its folder. Public pages and examples carry no list of limits. |
| `npm run build` | Changing the viewer | The viewer code in `020-app/` has no type errors, and the build works. |
| `npm run check:visual` | Changing a diagram or the viewer | In every diagram, slide, and step, everything in the file appears, no text is hidden or cut off, and nothing overlaps. The built page orders its CSS layers so utility classes beat React Flow. |
| `npm run check:navigation` | Changing the viewer | The controls, `Settings` and `About` popups, bottom-right `Map` dock, elevated minimap, tooltips, mouse gestures, shortcuts, hub completeness, and page addresses work without overlapping bars. The user guide names only controls that exist, and lists every shortcut. On a Mac, it runs in Chromium and WebKit. A theme choice beats the computer on the canvas, a clicked line stays in place, cards show the drag hand and a keyboard ring, and screen readers hear the right arrow keys. The logo loads in the header and the About panel. |
| `npm run check:export` | Changing the viewer or the export | Each diagram prints to a PDF with the right pages, cards, lines, and text. A failed export writes no file. |
| `npm run check:image-export` | Changing the viewer, a card style, or the export | The **Settings** buttons save a PNG and an SVG of every slide and diagram, with the right cards, titles, line labels, borders, and arrowheads, and no hidden card. The SVG holds no script or link, also for hostile text, and in Overview looks like the screen. On a Mac, it runs in Chromium and WebKit. |
| `npm run check:site` | Changing `050-site/`, `090-build-site.mjs`, or `wrangler.jsonc` | The user guide plays every video in `demo-video.config.mjs`. `dist-site/` has every required page, including `404.html`. It shows the start sentence and redirects `/templates/` to `/examples/`. It has valid SEO metadata, JSON-LD, and a sitemap with `<lastmod>`. It has `robots.txt`, `llms.txt`, `llms-full.txt`, `_headers`, `security.txt`, and a valid `wrangler.jsonc`. The Privacy Notice names Cloudflare hosting. Local links work, open in a new tab without a referrer, and appear once per page. `/` and `/demo/` carry their headers and policy. `/demo/index.html` matches the offline file and opens over HTTP and `file://`. |
| `npm run check:package` | Changing `package.json`, `110-cli.mjs`, `vite.config.ts`, the drawing rules, or a build, layout, or picture script | The packed `.tgz` installs without install scripts. The command prints its steps, rules, and examples. `build` writes only `presentmydiagrams/`, changes nothing on a second run, and writes no local folder into the page. A new diagram file joins the page, `build` names each one, and the other files stay byte for byte. It reports a broken file, two lines on one path, and a line behind a card, keeps a page that another tool built, and rejects unknown arguments. `export-pdf` writes the file. It also works beside an older Vite and React. Users receive no install script except `fsevents`. `npm sbom` lists the package. |
| `npm run check:security` | Changing the viewer, `vite.config.ts`, a workflow, or a dependency | The built page shows from a folder, a web server, and inner frames. Attacks reach no other server and run no code. The browser of the picture check and PDF export reaches no server. A copy without the policy lets them through. Markup in diagram text stays text. Workflows, dependencies, licenses, and tracked files follow the rules on the [security page](../050-site/010-guides/120-security.md). |
| `npm run check:codeql` | Changing code that a CodeQL finding names, or before a push of new code | CodeQL finds nothing that the owner has not dismissed, with the version and queries of the code scanning on GitHub. It needs `npm run setup:codeql` once, which needs Node.js 22.15 or newer, downloads about 900 MB, and unpacks 3 GB. `npm run verify` skips this check. |
| `npm run smoke:site` | After deploying `presentmydiagrams.com` | The live site returns `200` with its security headers on `/` and `/demo/`. Its `security.txt` stays valid for 30 days. `/assets/site.css` has an `ETag` and no `immutable`. `/nonexistent` returns `404`. `www` redirects to the apex with `301`. `/demo/` renders in Chromium with zero errors. `npm run verify` skips this check. |
| `npm run smoke:package` | After publishing to `npmjs.org` | Runs `present-my-diagrams@latest` with an empty cache and no auth tokens: it prints the steps, builds a diagram, and exports a PDF with nothing installed first. It requires a provenance record for the version, and opens the page offline in Chromium. Excluded from offline `npm run verify`. |

- `check:visual`, `check:navigation`, `check:export`, `check:image-export`, and `check:security` need a current build.
- These checks stop when the build is older than its sources.
- They open the built file over `file://` and fail on any network request.
- `npm run verify` runs all checks except `check:codeql` and the two smoke checks.

## When to Run

- **While you work:** Run the checks that the table names for your change.
- **Before you complete any change:** Run `npm run verify`, also for a change to documents only.
- **After the viewer or an example changes:** Refresh the screenshots as [../010-docs/010-assets/README.md](../010-docs/010-assets/README.md) describes. `npm run check:docs` fails until you do.

## Manual Verification Gates

- **Cold start:** Start at the [root README](../README.md). Reach the decisions, the main content, and this file in at most two clicks each.
- **After a change to the printed steps or the drawing rules:**
  - Start a clean Linux container with Node.js and Chromium, so no local setting helps the assistant.
  - Serve the packed `.tgz` from a local registry, so the start sentence works unchanged. Add a few project files that describe two processes.
  - Give a fresh assistant on a small model the start sentence for one process.
  - Give other fresh assistants, in turn, the second process, a change to the first, and a plain request such as "add a diagram of refunds to our diagrams".
  - Confirm from the files, not from the reports, that each run builds a page and keeps every fact.
  - Confirm that a new diagram adds a file and a card, and that a change edits only its own diagram.
  - Confirm that each report gives the page path and how to open the new diagram.
- **After a release:**
  - Open the [npm page](https://www.npmjs.com/package/present-my-diagrams).
  - Confirm that the Readme tab shows the README.

## What the Checks Cannot See

- **Touch devices:** No check or manual gate uses one, by the owner's choice.
- **Label and line:** A label can sit closer to another line than to its own. Look at the pictures in `.verify-artifacts/` after every diagram change.
- **Sentences in the guide:** The navigation check compares names and keys, not what a sentence says about them. Read the affected section when a control changes its behavior.
- **Pictures:** The docs check proves that a picture is current, not that it looks right. Open each changed picture.
- **Safari itself:** The navigation check uses WebKit, the engine inside Safari, with simulated input. On Linux, it runs in Chromium only.
- **Other apps:** No check opens a saved picture in PowerPoint, Word, Figma, or a drawing tool. Firefox is not tested.
- **Videos:** No check watches a video. Open each contact sheet in `exports/videos/` before you publish.
- **Deleted examples:** `check:navigation` uses the bundled examples. It skips a scenario whose example is missing, and prints how many it skipped. `check:docs` skips the screenshots when any of their examples is missing.
- **Live edge routing:** `npm run verify` runs offline and does not check Cloudflare DNS, TLS, `www` redirects, or edge `_headers` execution. Run `npm run smoke:site` after deploying to `presentmydiagrams.com`.
- **Company platforms:** The security check imitates the inner frames of document libraries, without running SharePoint or Confluence.
- **Other package managers:** The package check uses npm only.
- **Scripts and tests:** TypeScript checks only `020-app/`.

## Contents

- [AGENTS.md](AGENTS.md): Scope guard and rules for checks.
- [010-structure-check.mjs](010-structure-check.mjs): Names, required files, indexes, links, and banners.
- [020-schema-check.mjs](020-schema-check.mjs): Schema evaluation and references inside and between diagrams.
- [030-visual-verify.mjs](030-visual-verify.mjs): Rendered result of every diagram, slide, and step.
- [040-unit-tests.mjs](040-unit-tests.mjs): Layout, deck rules, page addresses, shared helpers, policy script hashes, and the web server of the site check.
- [050-navigation-verify.mjs](050-navigation-verify.mjs): Controls, shortcuts, addresses, and licenses. It steps the page's clock to check that each view change glides.
- [060-export-verify.mjs](060-export-verify.mjs): PDF export and its failure cases.
- [070-contract-tests.mjs](070-contract-tests.mjs): Accepted and rejected input for the static checkers.
- [080-docs-check.mjs](080-docs-check.mjs): Screenshots against the viewer sources that they show.
- [100-site-check.mjs](100-site-check.mjs): Static SEO site, metadata, structured data, `_headers`, `wrangler.jsonc`, links, and HTTP/offline `/demo/` viewer check.
- [110-site-smoke.mjs](110-site-smoke.mjs): Post-deploy live smoke check for `https://presentmydiagrams.com`.
- [120-package-check.mjs](120-package-check.mjs): End-to-end tarball pack, isolated install, CLI workflow, and offline Chromium smoke check.
- [130-package-smoke.mjs](130-package-smoke.mjs): Post-publish live smoke check installing `present-my-diagrams` directly from `npmjs.org`.
- [140-security-check.mjs](140-security-check.mjs): Attacks on the built page, and rules for workflows, dependencies, licenses, and secrets.
- [150-codeql-check.mjs](150-codeql-check.mjs): The CodeQL analysis that code scanning runs on GitHub.
- [160-image-export-verify.mjs](160-image-export-verify.mjs): PNG and SVG files that **Settings** saves.

## Navigation

- Parent: [../README.md](../README.md)
- Governance plan: [../010-docs/010-plan.md](../010-docs/010-plan.md)
- Diagrams: [../030-diagrams/README.md](../030-diagrams/README.md)
