# Website Source (`050-site/`)

## Purpose

Holds the source content and static assets for [presentmydiagrams.com](https://presentmydiagrams.com). [090-build-site.mjs](../040-scripts/090-build-site.mjs) compiles this directory together with `dist/index.html` into gitignored `dist-site/`.

## Start Here

Run `npm run build:site` from the repository root to build the website and copy the offline viewer into `dist-site/demo/index.html`. Run `npm run check:site` to validate the output.

To review the site before publishing, run `npm run build:site`, then `npm run preview:site`, and open the address that it prints.

To watch new videos on the local site before you upload them, record them, run `node 040-scripts/140-copy-video-posters.mjs`, then run `PMD_LOCAL_VIDEOS=1 npm run build:site`.

## Contents

- [AGENTS.md](AGENTS.md): Scope guard and rules for website content and assets.
- [010-guides/README.md](010-guides/README.md): Static SEO guide pages compiled to `/<slug>/index.html`.
- [020-assets/README.md](020-assets/README.md): Stylesheet, favicons, marketing screenshots, and social preview image.
- [030-example-previews/README.md](030-example-previews/README.md): `1280x720` preview PNGs for `/examples/` and each example page.
- [040-video-posters/README.md](040-video-posters/README.md): Stills shown before a reader plays each demo video.

## Hosting and Deployment

Cloudflare Workers (Static Assets) serves `dist-site/` at [presentmydiagrams.com](https://presentmydiagrams.com) with zero server-side code.

- **Worker configuration (`wrangler.jsonc`):** Declares a static-only Worker (`no main`), `workers_dev: false`, `preview_urls: false`, `assets.directory: "./dist-site"`, `html_handling: "auto-trailing-slash"`, `not_found_handling: "404-page"`, and custom domain `presentmydiagrams.com`. See [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/), [Wrangler Configuration](https://developers.cloudflare.com/workers/wrangler/configuration/), and [HTML Handling](https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/).
- **HTTP headers (`dist-site/_headers`):** [090-build-site.mjs](../040-scripts/090-build-site.mjs) emits `_headers` on every build. Rules run in UTF-8 byte order: `/*` sets `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Cross-Origin-Opener-Policy: same-origin`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, `Link` discovery headers, `Content-Signal`, and `Content-Security-Policy` with `script-src 'self'` and `frame-ancestors 'none'`. `/demo/*` uses `! Content-Security-Policy` (the space after `!` is mandatory) to detach the earlier rule and allow inline scripts for the single-file viewer. Unhashed `/assets/*` files omit `immutable` caching so Cloudflare serves `Cache-Control: public, max-age=0, must-revalidate` with content-hash `ETag`. See [Static Assets Headers](https://developers.cloudflare.com/workers/static-assets/headers/).
- **Security contact:** The build writes `/.well-known/security.txt` ([RFC 9116](https://www.rfc-editor.org/rfc/rfc9116)) with an expiry date one year after the build. The file points to private vulnerability reporting on GitHub.
- **Cloudflare zone posture:** `always_use_https` is `on`, `email_obfuscation` is `off`, and `rocket_loader` is `off` so Cloudflare injects no scripts that violate `script-src 'self'`. `www.presentmydiagrams.com` uses a proxied `AAAA 100::` record and a `301` Redirect Rule (`http.host eq "www.presentmydiagrams.com"`) to the apex. Anti-spoofing `TXT` records (`v=spf1 -all`, `*._domainkey` `v=DKIM1; p=`, `_dmarc` `p=reject`) mark the domain as non-sending. See [Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/).
- **CI/CD gate:** [verify.yml](../.github/workflows/verify.yml) checks out with `fetch-depth: 0` (for accurate `sitemap.xml` `<lastmod>` dates), runs `npm run verify`, uploads `dist-site/` (with `include-hidden-files: true`), and runs `deploy` only on `main`, after `verify` and the platform tests pass, and the package job succeeds or finds nothing to publish. Deployment uses `cloudflare/wrangler-action`, pinned to a commit, with a pinned `wrangler` version and repository secrets `CLOUDFLARE_API_TOKEN` (scoped to `Workers Scripts Write`, `Account Settings Read`, and `Workers Routes Write` on `presentmydiagrams.com`) and `CLOUDFLARE_ACCOUNT_ID`. The token keeps the Cloudflare GitHub App without write access to the repository, and the checks still block a bad deploy. See [Workers Authorization](https://developers.cloudflare.com/workers/authorization/workers/), [GitHub Actions Artifacts](https://docs.github.com/en/actions/how-tos/writing-workflows/choosing-what-your-workflow-does/storing-and-sharing-data-from-a-workflow), and [GitHub Actions Concurrency](https://docs.github.com/en/actions/writing-workflows/choosing-what-your-workflow-does/control-the-concurrency-of-workflows-and-jobs).
- **Checks:** `npm run check:site` verifies `dist-site/`, `_headers` parsing, `wrangler.jsonc`, `404.html`, `<lastmod>`, Privacy Notice wording, `security.txt`, and HTTP `/demo/` CSP execution in Chromium. `npm run smoke:site` checks the live edge after deployment.

## Navigation

- Parent: [../README.md](../README.md)
- Build script: [../040-scripts/090-build-site.mjs](../040-scripts/090-build-site.mjs)
- Site check: [../090-tests/100-site-check.mjs](../090-tests/100-site-check.mjs)
