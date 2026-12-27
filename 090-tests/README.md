# Verification Suite (`090-tests/`)

## Purpose

Holds every automated check, and names the few points that a person or agent must check by eye.

## Start Here

Run the full suite from the repository root:

```bash
npm run verify
```

It needs Node.js 22.12 or newer, `npm install`, and one run of `npm run setup:browser`. On Linux, run `npx playwright install --with-deps chromium` instead. Without the matching browsers, the checks print a warning and use older downloads, or an installed Chrome or Edge in place of Chromium.

The [verify workflow](../.github/workflows/verify.yml) runs the same command on GitHub for every pull request and every push. It also runs `npm audit`, and runs the package check on Windows and on the oldest supported Node.js.

## Workflow Verification Map

| Caller and Start | Action | Expected Result | Evidence and Trigger |
| :--- | :--- | :--- | :--- |
| A new user with an empty project | Install the package, then `pmd init`, `layout`, `check`, `build` | One offline page opens with the templates | `check:package`, each change |
| A user whose project holds other Vite or React versions, or an earlier release | Add or upgrade the package, then `pmd build` | The build succeeds and the project keeps its own versions | `check:package`, each change |
| A reader with a shared file | Open it from a folder, a web server, or an inner frame | The diagram shows and no other server receives a request | `check:security`, each change |
| An author who receives hostile diagram text | Build and open it | The text shows as text and no code runs | `check:security`, each change |
| A presenter | Move through slides, panels, search, and settings | Each control works and the console shows no error | `check:navigation`, each viewer change |
| A maintainer who releases | Push to `main` and approve | Audits, tests, and platform checks pass before publishing | [verify workflow](../.github/workflows/verify.yml), each push |
| A visitor to the website | Open a page | Headers, links, and security contact are correct | `check:site` each change, `smoke:site` after deploying |

## What Each Check Proves

| Command | Run it after | It proves that |
| :--- | :--- | :--- |
| `npm run check:structure` | Moving a file or editing a document | Names and numbers follow the rules, every folder has its two files, each README lists its folder, links and heading links work, and no document has a banner such as `Status: Draft` or `Last updated:`. |
| `npm run check:docs` | Changing the viewer or a sample | The screenshots come from the current viewer and samples, and each one appears in the README or the guide. It warns, without failing, when a demo video is older than what it shows. |
| `npm run check:schema` | Editing a diagram | Every diagram follows the schema, and every reference between nodes, ports, edges, slides, steps, and files is valid. |
| `npm run check:unit` | Changing a script, a rule, or a checker | The layout, deck rules, page addresses, the static checkers give the right result, also for broken input. |
| `npm run build` | Changing the viewer | The viewer code in `020-app/` has no type errors, and the build works. |
| `npm run check:visual` | Changing a diagram or the viewer | In every diagram, slide, and step, everything in the file appears, no text is hidden or cut off, and nothing overlaps. |
| `npm run check:navigation` | Changing the viewer | The controls, `Settings` and `About` popups, bottom-right `Map` dock, elevated minimap, tooltips, mouse gestures, shortcuts, hub completeness, and page addresses work without overlapping bars. The user guide names only controls that exist, and lists every shortcut. On a Mac, it runs in Chromium and WebKit. |
| `npm run check:export` | Changing the viewer or the export | Each diagram prints to a PDF with the right pages, cards, lines, and text. A failed export writes no file. |
| `npm run check:site` | Changing `050-site/`, `090-build-site.mjs`, or `wrangler.jsonc` | The user guide plays every video in `demo-video.config.mjs`. The built `dist-site/` has every required page including `404.html`, valid SEO metadata, JSON-LD, sitemap with `<lastmod>`, `robots.txt`, `llms.txt`, `llms-full.txt`, `_headers`, `security.txt`, valid `wrangler.jsonc`, Cloudflare hosting in the Privacy Notice, valid local links, links that open in a new tab without a referrer, no destination linked twice on a page, enforced HTTP headers and CSP on `/` and `/demo/`, and a byte-identical `/demo/index.html` that opens cleanly over HTTP and `file://`. |
| `npm run check:package` | Changing `package.json`, `110-cli.mjs`, `vite.config.ts`, or build/layout scripts | Packs the real `.tgz` tarball, installs it without install scripts in a temporary consumer folder, runs `pmd init`, `layout`, `check`, and `build`, and opens the output HTML offline in Chromium. The build keeps the user's diagrams and packages, writes no local folder into the page, and also works in a project that holds an older Vite and React. A second `init` changes nothing, and `npm sbom` lists the package. |
| `npm run check:security` | Changing the viewer, `vite.config.ts`, a workflow, or a dependency | The built page shows from a folder, a web server, and inner frames. Attacks reach no other server and run no code, while a copy without the policy lets them through. Markup in diagram text stays text. Workflows, dependencies, licenses, and tracked files follow the rules on the [security page](../050-site/010-guides/120-security.md). |
| `npm run smoke:site` | After deploying `presentmydiagrams.com` | Live Cloudflare edge returns `200` with `_headers` security/CSP rules on `/` and `/demo/`, a `security.txt` that stays valid for 30 days, `ETag` without `immutable` on `/assets/site.css`, `404` on `/nonexistent`, `301` from `www` (HTTP and HTTPS) to apex, and renders `/demo/` in Chromium with zero errors. Excluded from offline `npm run verify`. |
| `npm run smoke:package` | After publishing to `npmjs.org` | Installs live `present-my-diagrams` with zero auth tokens in an isolated temp folder, runs `init`, `layout`, `check`, and `build` with `--dir ./diagrams`, and opens `diagrams/dist/index.html` offline in Chromium. Excluded from offline `npm run verify`. |

- `check:visual`, `check:navigation`, `check:export`, and `check:security` need a current build, and stop when the build is older than its sources.
- They open the built file over `file://` and fail on any network request.
- `npm run verify` runs all checks, including `build:site` and `check:site`.

## When to Run

- **While you work:** Run the checks that the table names for your change.
- **Before you complete any change:** Run `npm run verify`, also for a change to documents only.
- **After the viewer or a sample changes:** Refresh the screenshots as [../010-docs/010-assets/README.md](../010-docs/010-assets/README.md) describes. `npm run check:docs` fails until you do.

## Manual Verification Gates

- **Cold start:** Start at the [root README](../README.md). Reach the decisions, the main content, and this file in at most two clicks each.
- **After a release:** Open the [npm page](https://www.npmjs.com/package/present-my-diagrams) and confirm that the Readme tab shows the README.
- **After a change to the security policy or the build:** Upload `dist/index.html` to SharePoint and attach it in Confluence, and confirm that the diagram shows.

## What the Checks Cannot See

- **Label and line:** A label can sit closer to another line than to its own. Look at the pictures in `.verify-artifacts/` after every diagram change.
- **Sentences in the guide:** The navigation check compares names and keys, not what a sentence says about them. Read the affected section when a control changes its behavior.
- **Pictures:** The docs check proves that a picture is current, not that it looks right. Open each changed picture.
- **Safari itself:** The navigation check uses WebKit, the engine inside Safari, with simulated input. On Linux, it runs in Chromium only.
- **Videos:** No check watches a video. Open each contact sheet in `exports/videos/` before you publish.
- **Glide speed:** The scenario `zooms glide gently instead of jumping` fails on some runs, mostly in WebKit, because it times real frames. Run `npm run check:navigation` again, and never loosen its limit to get a pass.
- **Deleted samples:** `check:navigation` uses the bundled samples. It skips a scenario whose sample is missing, and prints how many it skipped. `check:docs` skips the screenshots when any of their samples is missing.
- **Live edge routing:** `npm run verify` runs offline and does not check Cloudflare DNS, TLS, `www` redirects, or edge `_headers` execution. Run `npm run smoke:site` after deploying to `presentmydiagrams.com`.
- **Company platforms:** The security check imitates the inner frames that document libraries use. It does not run SharePoint or Confluence.
- **Other package managers:** The package check uses npm only.
- **Scripts and tests:** TypeScript checks only `020-app/`.

## Contents

- [AGENTS.md](AGENTS.md): Scope guard and rules for checks.
- [010-structure-check.mjs](010-structure-check.mjs): Names, required files, indexes, links, and banners.
- [020-schema-check.mjs](020-schema-check.mjs): Schema evaluation and references inside and between diagrams.
- [030-visual-verify.mjs](030-visual-verify.mjs): Rendered result of every diagram, slide, and step.
- [040-unit-tests.mjs](040-unit-tests.mjs): Layout, deck rules, page addresses, and shared helpers.
- [050-navigation-verify.mjs](050-navigation-verify.mjs): Controls, shortcuts, addresses, and licenses.
- [060-export-verify.mjs](060-export-verify.mjs): PDF export and its failure cases.
- [070-contract-tests.mjs](070-contract-tests.mjs): Accepted and rejected input for the static checkers.
- [080-docs-check.mjs](080-docs-check.mjs): Screenshots against the viewer sources that they show.
- [100-site-check.mjs](100-site-check.mjs): Static SEO site, metadata, structured data, `_headers`, `wrangler.jsonc`, links, and HTTP/offline `/demo/` viewer check.
- [110-site-smoke.mjs](110-site-smoke.mjs): Post-deploy live smoke check for `https://presentmydiagrams.com`.
- [120-package-check.mjs](120-package-check.mjs): End-to-end tarball pack, isolated install, CLI workflow, and offline Chromium smoke check.
- [130-package-smoke.mjs](130-package-smoke.mjs): Post-publish live smoke check installing `present-my-diagrams` directly from `npmjs.org`.
- [140-security-check.mjs](140-security-check.mjs): Attacks on the built page, and rules for workflows, dependencies, and secrets.

## Navigation

- Parent: [../README.md](../README.md)
- Governance plan: [../010-docs/010-plan.md](../010-docs/010-plan.md)
- Diagrams: [../030-diagrams/README.md](../030-diagrams/README.md)
