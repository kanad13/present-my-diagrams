# Diagrams Instructions (`030-diagrams/`)

Extends [../AGENTS.md](../AGENTS.md) for files inside `030-diagrams/`.

## Scope Guard

- Keep only the examples (`NNN-<kebab-name>.json`), [010-schema.json](010-schema.json), [120-authoring-rules.md](120-authoring-rules.md), and this folder's `README.md` and `AGENTS.md` here. Components belong in [../020-app/README.md](../020-app/README.md). Never add code, icons, or styles for one diagram.

## Drawing Rules

Read [120-authoring-rules.md](120-authoring-rules.md) before you write or edit diagram JSON. The package prints that file to a user's assistant, so keep it free of repository commands and links.

## Example Conventions

- **Hub:** [020-start-here-hub.json](020-start-here-hub.json) opens first. Slide 1 shows a short process that a reader outside software understands, such as a pizza order. Slide 2 is the gallery, with one `opensDiagram` card for each example and reference (`030`–`990`) in a 3-column grid, at least 75% zoom beside a short welcome `textCard`.
- **About this example slide:** Keep Slide 1 of each pattern example (`030`–`110`) free of authoring notes. Put drivers, constraints, color and layout reasons, and adaptation instructions on a final `About this example` slide. Its `textCard` has `id: "example-guide"`, `tag: "NEXT STEP"`, and a title that names the diagram type, such as `Draw your own cloud diagram`.
- **Reference:** [990-building-blocks.json](990-building-blocks.json) shows every node, port, and edge kind in one small file.

## Authoring Workflow in This Repository

1. Create or edit `<NNN>-<kebab-name>.json` in this folder. Give a new file the next free multiple of ten.
2. Add or update its one-line entry in [README.md](README.md).
3. Run `npm run layout -- <diagram-id>`, for example `npm run layout -- 020-start-here-hub`. It sizes and places every card in that file.
4. Run `npm run verify`. Fix each reported problem in the JSON, then repeat step 3.
5. Open every picture of the diagram in `.verify-artifacts/`: `<diagram-id>-overview.png`, and `<diagram-id>-slide-<n>.png` for each slide. A slide picture shows the last reveal step.
6. In each picture, confirm that every label clearly belongs to one line. Confirm that no line runs behind an unrelated card, and that the text is large enough to read. The checks cannot judge these points.

For a PDF, run `npm run export:pdf -- <diagram-id>`. It writes `exports/<diagram-id>.pdf`.
