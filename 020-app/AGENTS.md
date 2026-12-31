# Viewer Application Instructions (`020-app/`)

Extends [../AGENTS.md](../AGENTS.md) for files inside `020-app/`.

## Scope Guard

- Keep only code that runs in the browser here. Diagram files belong in [../030-diagrams/README.md](../030-diagrams/README.md), Node.js scripts in [../040-scripts/README.md](../040-scripts/README.md), and tests in [../090-tests/README.md](../090-tests/README.md).
- [cardMetrics.mjs](cardMetrics.mjs) is the one file that both the viewer and the layout script import. Keep it plain JavaScript without browser or Node.js calls.

## Local Rules

- **No network and no added libraries:** Follow [ADR-010](../010-docs/020-decisions.md#adr-010---single-file-react-flow-viewer-on-vite) to [ADR-050](../010-docs/020-decisions.md#adr-050---local-playwright-checks-pdf-export-by-command-and-picture-export-in-the-viewer): no web fonts, remote images, icon packs, layout engine, or export library.
- **One owner per rule:**
  - Slide moves and reveals: [slideNavigation.ts](slideNavigation.ts)
  - Page addresses and history: [viewerLocation.ts](viewerLocation.ts)
  - Zoom limits, zoom step, camera timing, and canvas margins: [viewport.ts](viewport.ts)
  - Space for port labels and outside notes: [cardMetrics.mjs](cardMetrics.mjs)
- **Same contract:** Change [types.ts](types.ts) and [../030-diagrams/010-schema.json](../030-diagrams/010-schema.json) together.
- **Credit:** Read the credit from `__PMD_ABOUT__`, which [../vite.config.ts](../vite.config.ts) fills. Never type it into a component.
- **Keyboard:** Every action needs a keyboard path and a visible focus ring. Give focus back when a panel closes ([useReturnFocus.ts](useReturnFocus.ts)).
- **Tooltips:** Give every button, dropdown, and text box a `title` that says what it does, and its key in parentheses. When a button switches something, change the `title` with its state.
- **Test hooks:** Mark an element that a check needs with a `data-pmd-*` attribute. When you rename one, update every file in [../090-tests/README.md](../090-tests/README.md) and [../040-scripts/README.md](../040-scripts/README.md) that uses it.
- **Articulation:** Write comments for frontend maintainers who have not seen the repository.
