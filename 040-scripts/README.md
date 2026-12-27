# Offline Scripts (`040-scripts/`)

## Purpose

Holds Node.js scripts that run on your machine and never enter `dist/index.html`.

## Start Here

Read [AGENTS.md](AGENTS.md) before you change a script. [Documentation & Contributor Reference](../010-docs/README.md#commands) lists the commands that run them.

## Contents

- [AGENTS.md](AGENTS.md): Scope guard and rules for scripts.
- [010-layout.mjs](010-layout.mjs): Sizes and places the cards of a diagram, and writes the tool credit.
- [020-capture-doc-assets.mjs](020-capture-doc-assets.mjs): Takes the screenshots in `010-docs/010-assets/`, and records the sources that they show.
- [030-browser.mjs](030-browser.mjs): Starts Chromium or WebKit, and blocks the network for every script and check that opens the viewer.
- [040-credits.mjs](040-credits.mjs): Reads and stamps the creator credit from `package.json`.
- [050-export-pdf.mjs](050-export-pdf.mjs): Prints one diagram or deck to `exports/<id>.pdf`.
- [060-project-files.mjs](060-project-files.mjs): Shared paths, diagram list, and the check for an outdated build.
- [090-build-site.mjs](090-build-site.mjs): Builds the static SEO website, `/templates/` directory, per-template pages, and `/demo/` bundle into `dist-site/`.
- [100-capture-site-assets.mjs](100-capture-site-assets.mjs): Captures marketing PNGs, `030-og-image.png`, and 10 template previews from `dist/index.html`.
- [110-cli.mjs](110-cli.mjs): Package CLI (`pmd` / `present-my-diagrams`) for `init`, `layout`, `check`, `build`, and `export-pdf`, with `--dir <path>` workspace targeting.
- [120-demo-video/](120-demo-video/README.md): Records and publishes the demo videos.
- [130-build-video-variant.mjs](130-build-video-variant.mjs): Builds the changed viewer that the AI agent videos show.
- [140-copy-video-posters.mjs](140-copy-video-posters.mjs): Copies a still of each recorded video into the website source.

## Navigation

- Parent: [../README.md](../README.md)
- Diagrams: [../030-diagrams/README.md](../030-diagrams/README.md)
- Decisions: [../010-docs/020-decisions.md](../010-docs/020-decisions.md)
