# Offline Scripts Instructions (`040-scripts/`)

Extends [../AGENTS.md](../AGENTS.md) for files inside `040-scripts/`.

## Scope Guard

- Keep only Node.js scripts for development here, and license copies that [vite.config.ts](../vite.config.ts) reads. The viewer never imports them. Tests belong in [../090-tests/README.md](../090-tests/README.md).

## Local Rules

- **Shared helpers:** Take paths, the diagram list, and the build check from [060-project-files.mjs](060-project-files.mjs). Open a browser only through [030-browser.mjs](030-browser.mjs).
- **Pinned nodes:** Follow [ADR-020](../010-docs/020-decisions.md#adr-020---offline-elkjs-layout-that-never-moves-a-pinned-card). Never change the position of a pinned node.
- **After a size change:** Run `npm run layout` and commit the changed diagrams. A unit test fails when a bundled diagram differs from a fresh layout.
- **All or nothing:** Write a file only after the whole result is ready, and exit with an error when anything fails.
- **No network:** Scripts read and write local files only. The exceptions are `npm run setup:browser`, which downloads Chromium and WebKit, `npm run setup:codeql`, which downloads CodeQL, and [publish.mjs](120-demo-video/publish.mjs), which uploads with the GitHub CLI.
- **Public actions:** Never upload from a test or from CI. Run the publisher with `--check` only.
- **Generated files:** Write files for users to `exports/`, which Git ignores.
- **Articulation:** Write error messages for a user who does not know the script. Name the file and the next step.
