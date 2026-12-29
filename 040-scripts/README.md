# Offline Scripts (`040-scripts/`)

## Purpose

Holds Node.js scripts that run on your machine and never enter `dist/index.html`. Also holds a license text that the build copies into the page.

## Start Here

Read [AGENTS.md](AGENTS.md) before you change a script. [Documentation & Contributor Reference](../010-docs/README.md#commands) lists the commands that run them.

## Contents

- [AGENTS.md](AGENTS.md): Scope guard and rules for scripts.
- [010-layout.mjs](010-layout.mjs): Sizes and places the cards of a diagram, and writes the tool credit.
- [020-capture-doc-assets.mjs](020-capture-doc-assets.mjs): Takes the screenshots in `010-docs/010-assets/`, and records the sources that they show.
- [030-browser.mjs](030-browser.mjs): Starts Chromium or WebKit, and blocks the network for every script and check that opens the viewer.
- [040-credits.mjs](040-credits.mjs): Reads and stamps the creator credit from `package.json`.
- [050-export-pdf.mjs](050-export-pdf.mjs): Prints one diagram or deck to a PDF file.
- [060-project-files.mjs](060-project-files.mjs): Shared paths, diagram list, and the check for an outdated build.
- [070-picture-check.mjs](070-picture-check.mjs): Checks how every diagram, slide, and reveal step looks in a built page.
- [090-build-site.mjs](090-build-site.mjs): Builds the static SEO website, `/examples/` gallery, one page per example, and `/demo/` bundle into `dist-site/`.
- [100-capture-site-assets.mjs](100-capture-site-assets.mjs): Captures marketing PNGs, `030-og-image.png`, and 10 example previews from `dist/index.html`.
- [110-cli.mjs](110-cli.mjs): The `present-my-diagrams` command: the steps for an assistant, `guide`, `example`, `build`, and `export-pdf`.
- [120-demo-video/](120-demo-video/README.md): Records and publishes the demo videos.
- [130-build-video-variant.mjs](130-build-video-variant.mjs): Builds the changed viewer that the AI agent videos show.
- [140-copy-video-posters.mjs](140-copy-video-posters.mjs): Copies a still of each recorded video into the website source.
- [150-record-home-clips.mjs](150-record-home-clips.mjs): Records the intro loop and copies the tour video that the website home page serves.
- [160-react-compiler-runtime-license.txt](160-react-compiler-runtime-license.txt): License of `react-compiler-runtime`, which publishes none. The build copies it into the page.
- [170-setup-codeql.mjs](170-setup-codeql.mjs): Installs the pinned CodeQL release for `npm run check:codeql`.

## Navigation

- Parent: [../README.md](../README.md)
- Diagrams: [../030-diagrams/README.md](../030-diagrams/README.md)
- Decisions: [../010-docs/020-decisions.md](../010-docs/020-decisions.md)
