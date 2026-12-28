# Example Previews Scope Guard (`050-site/030-example-previews/`)

Extends [../AGENTS.md](../AGENTS.md) for preview PNGs inside `050-site/030-example-previews/`.

## Local Rules

- Generate every PNG with `npm run capture:site` ([100-capture-site-assets.mjs](../../040-scripts/100-capture-site-assets.mjs)); never hand-edit or crop screenshots.
- Match each file name to its source diagram ID in `030-diagrams/`.
- **Articulation:** Keep [README.md](README.md) concise per root [AGENTS.md](../../AGENTS.md).
