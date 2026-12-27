# Documentation Assets Instructions (`010-docs/010-assets/`)

Extends [../AGENTS.md](../AGENTS.md) for files inside `010-docs/010-assets/`.

## Scope Guard

- Keep only the video record [140-videos.json](140-videos.json), and the screenshots and the record that [020-capture-doc-assets.mjs](../../040-scripts/020-capture-doc-assets.mjs) writes here, beside this file and the index. Check pictures stay in `.verify-artifacts/`.

## Local Rules

- **Generated only:** Never edit or add a picture by hand. Add an entry to `SHOTS` in the capture script instead. Never edit [130-captured-from.json](130-captured-from.json) to silence a check.
- **Video record:** [publish.mjs](../../040-scripts/120-demo-video/publish.mjs) writes [140-videos.json](140-videos.json). Never edit it by hand.
- **Look at every change:** Open each new picture before you commit it.
- **Articulation:** Write one factual line per picture in [README.md](README.md) for readers who cannot see it.
