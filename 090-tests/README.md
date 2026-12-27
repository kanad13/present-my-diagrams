# Verification Suite (`090-tests/`)

## Purpose

Holds every automated check, and names the few points that a person or agent must check by eye.

## Start Here

Run the full suite from the repository root:

```bash
npm run verify
```

It needs Node.js 22.12 or newer, `npm install`, and one run of `npm run setup:browser`. On Linux, run `npx playwright install --with-deps chromium` instead. Without the matching browsers, the checks print a warning and use older downloads, or an installed Chrome or Edge in place of Chromium.

The [verify workflow](../.github/workflows/verify.yml) runs the same command on GitHub for every pull request and every push. It also runs `npm audit`, and runs the package check on Windows.

## What Each Check Proves

| Command | Run it after | It proves that |
| :--- | :--- | :--- |
| `npm run check:structure` | Moving a file or editing a document | Names and numbers follow the rules, every folder has its two files, each README lists its folder, links and heading links work, and no document has a banner such as `Status: Draft` or `Last updated:`. |
| `npm run check:docs` | Changing the viewer or a sample | The screenshots come from the current viewer and samples, and each one appears in the README or the guide. It warns, without failing, when a demo video is older than what it shows. |
| `npm run check:schema` | Editing a diagram | Every diagram follows the schema, and every reference between nodes, ports, edges, slides, steps, and files is valid. |
| `npm run check:unit` | Changing a script, a rule, or a checker | The layout, deck rules, page addresses, all three static checkers give the right result, also for broken input. |
| `npm run build` | Changing the viewer | The viewer code in `020-app/` has no type errors, and the build works. |
| `npm run check:visual` | Changing a diagram or the viewer | In every diagram, slide, and step, everything in the file appears, no text is hidden or cut off, and nothing overlaps. |
| `npm run check:navigation` | Changing the viewer | The controls, `Settings` and `About` popups, bottom-right `Map` dock, elevated minimap, tooltips, mouse gestures, shortcuts, hub completeness, and page addresses work without overlapping bars. The user guide names only controls that exist, and lists every shortcut. On a Mac, it runs in Chromium and WebKit. |
| `npm run check:export` | Changing the viewer or the export | Each diagram prints to a PDF with the right pages, cards, lines, and text. A failed export writes no file. |
| `npm run check:site` | Changing `050-site/`, `090-build-site.mjs`, or `wrangler.jsonc` | The user guide plays every video in `demo-video.config.mjs`. The built `dist-site/` has every required page including `404.html`, valid SEO metadata, JSON-LD, sitemap with `<lastmod>`, `robots.txt`, `llms.txt`, `llms-full.txt`, `_headers`, `security.txt`, valid `wrangler.jsonc`, Cloudflare hosting in the Privacy Notice, valid local links, links that open in a new tab without a referrer, no destination linked twice on a page, enforced HTTP headers and CSP on `/` and `/demo/`, and a byte-identical `/demo/index.html` that opens cleanly over HTTP and `file://`. |
| `npm run check:package` | Changing `package.json`, `110-cli.mjs`, `vite.config.ts`, or build/layout scripts | Packs the real `.tgz` tarball, installs it without install scripts in a temporary consumer folder, runs `pmd init`, `layout`, `check`, and `build`, and opens the output HTML offline in Chromium. The page's security policy blocks a test request and an injected script. |
| `npm run smoke:site` | After deploying `presentmydiagrams.com` | Live Cloudflare edge returns `200` with `_headers` security/CSP rules on `/` and `/demo/`, `ETag` without `immutable` on `/assets/site.css`, `404` on `/nonexistent`, `301` from `www` (HTTP and HTTPS) to apex, and renders `/demo/` in Chromium with zero errors. Excluded from offline `npm run verify`. |
| `npm run smoke:package` | After publishing to `npmjs.org` | Installs live `present-my-diagrams` with zero auth tokens in an isolated temp folder, runs `init`, `layout`, `check`, and `build` with `--dir ./diagrams`, and opens `diagrams/dist/index.html` offline in Chromium. Excluded from offline `npm run verify`. |

- The last three commands need a current build, and stop when the build is older than its sources.
- They open the built file over `file://` and fail on any network request.
- `npm run verify` runs all checks, including `build:site` and `check:site`.

## When to Run

- **While you work:** Run the checks that the table names for your change.
- **Before you complete any change:** Run `npm run verify`, also for a change to documents only.
- **After the viewer or a sample changes:** Refresh the screenshots as [../010-docs/010-assets/README.md](../010-docs/010-assets/README.md) describes. `npm run check:docs` fails until you do.

## What the Checks Cannot See

- **Label and line:** A label can sit closer to another line than to its own. Look at the pictures in `.verify-artifacts/` after every diagram change.
- **Sentences in the guide:** The navigation check compares names and keys, not what a sentence says about them. Read the affected section when a control changes its behavior.
- **Pictures:** The docs check proves that a picture is current, not that it looks right. Open each changed picture.
- **Safari itself:** The navigation check uses WebKit, the engine inside Safari, with simulated input. On Linux, it runs in Chromium only.
- **Videos:** No check watches a video. Open each contact sheet in `exports/videos/` before you publish.
- **Glide speed:** The scenario `zooms glide gently instead of jumping` fails on some runs, mostly in WebKit, because it times real frames. Run `npm run check:navigation` again, and never loosen its limit to get a pass.
- **Deleted samples:** `check:navigation` uses the bundled samples. It skips a scenario whose sample is missing, and prints how many it skipped. `check:docs` skips the screenshots when any of their samples is missing.
- **Live edge routing:** `npm run verify` runs offline and does not check Cloudflare DNS, TLS, `www` redirects, or edge `_headers` execution. Run `npm run smoke:site` after deploying to `presentmydiagrams.com`.
- **Scripts and tests:** TypeScript checks only `020-app/`.

## Contents

- [AGENTS.md](AGENTS.md): Scope guard and rules for checks.
- [010-structure-check.mjs](010-structure-check.mjs): Names, required files, indexes, links, and banners.
- [020-schema-check.mjs](020-schema-check.mjs): Schema evaluation and references inside and between diagrams.
- [030-visual-verify.mjs](030-visual-verify.mjs): Rendered result of every diagram, slide, and step.
- [040-unit-tests.mjs](040-unit-tests.mjs): Layout, deck rules, page addresses, and shared helpers.
- [050-navigation-verify.mjs](050-navigation-verify.mjs): Controls, shortcuts, addresses, and licenses.
- [060-export-verify.mjs](060-export-verify.mjs): PDF export and its failure cases.
- [070-contract-tests.mjs](070-contract-tests.mjs): Accepted and rejected input for the three static checkers.
- [080-docs-check.mjs](080-docs-check.mjs): Screenshots against the viewer sources that they show.
- [100-site-check.mjs](100-site-check.mjs): Static SEO site, metadata, structured data, `_headers`, `wrangler.jsonc`, links, and HTTP/offline `/demo/` viewer check.
- [110-site-smoke.mjs](110-site-smoke.mjs): Post-deploy live smoke check for `https://presentmydiagrams.com`.
- [120-package-check.mjs](120-package-check.mjs): End-to-end tarball pack, isolated install, CLI workflow, and offline Chromium smoke check.
- [130-package-smoke.mjs](130-package-smoke.mjs): Post-publish live smoke check installing `present-my-diagrams` directly from `npmjs.org`.

## Navigation

- Parent: [../README.md](../README.md)
- Governance plan: [../010-docs/010-plan.md](../010-docs/010-plan.md)
- Diagrams: [../030-diagrams/README.md](../030-diagrams/README.md)
