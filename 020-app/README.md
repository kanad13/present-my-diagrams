# Viewer Application (`020-app/`)

## Purpose

Holds the React Flow viewer that the build bundles into `dist/index.html`.

## Start Here

Read [AGENTS.md](AGENTS.md) and [types.ts](types.ts) before you change a component.

## Contents

- [AGENTS.md](AGENTS.md): Scope guard and rules for viewer code.
- [010-nodes/README.md](010-nodes/README.md): Cards, groups, ports, and their shared parts.
- [020-edges/README.md](020-edges/README.md): Lines with moving dots, buttons, or values from both cards.
- [030-controls/README.md](030-controls/README.md): Search, zoom, and slide controls.
- [040-misc/README.md](040-misc/README.md): Detail drawer, Edit Layout panel, and popups (`AboutPanel`, `ShortcutsPanel`, `SettingsPanel`).
- [060-export/README.md](060-export/README.md): Saves the current slide or diagram as a PNG or SVG file.
- [App.tsx](App.tsx): The page: header, canvas, view movement, keyboard shortcuts, and panels.
- [main.tsx](main.tsx): Entry point.
- [types.ts](types.ts): TypeScript types that match the diagram schema.
- [diagramRegistry.ts](diagramRegistry.ts): Loads every diagram file at build time.
- [flowGraph.ts](flowGraph.ts): Turns a diagram into React Flow nodes and edges.
- [slideNavigation.ts](slideNavigation.ts): Rules for slides and reveal steps.
- [viewerLocation.ts](viewerLocation.ts): Page addresses and browser history.
- [viewport.ts](viewport.ts): Zoom limits, zoom step, view timing, and margins that keep cards clear of the bars.
- [cardMetrics.mjs](cardMetrics.mjs): Card measurements shared with the layout script.
- [interactionContext.tsx](interactionContext.tsx): Shared actions, and the text of the detail drawer.
- [tones.ts](tones.ts): Light and dark colors of the six tones.
- [theme.ts](theme.ts): Theme choice and system theme.
- [useMediaQuery.ts](useMediaQuery.ts): Follows a system or window setting.
- [useReturnFocus.ts](useReturnFocus.ts): Moves keyboard focus into a panel and back.
- [styles.css](styles.css): Tailwind CSS, theme colors, and animations.
- [050-brand-icon.svg](050-brand-icon.svg): The logo. The header, the About panel, and the website tab icon all draw this file.
- [vite-env.d.ts](vite-env.d.ts): Types for values that the build injects.

## Architecture and How to Extend

A diagram file passes through four stages:

1. [diagramRegistry.ts](diagramRegistry.ts) loads the JSON at build time.
2. [flowGraph.ts](flowGraph.ts) turns it into React Flow nodes and edges, with groups before their cards.
3. [App.tsx](App.tsx) adds the state of the page: slide, hover, theme, and motion.
4. React Flow draws the result with the components in `010-nodes/` and `020-edges/`.

`App` holds the requested address, and `DiagramWorkspace` shows it. A move inside a diagram replaces the address. Opening a diagram or going back creates a new request.

### Add a Node Kind

1. Add the kind and its fields to [types.ts](types.ts) and [../030-diagrams/010-schema.json](../030-diagrams/010-schema.json).
2. Write the component in [`010-nodes/`](010-nodes/README.md) and register it in [010-nodes/index.ts](010-nodes/index.ts). Add its reader-facing name to `KIND_LABELS` in [interactionContext.tsx](interactionContext.tsx).
3. Add its size to `estimateNodeSize` in [../040-scripts/010-layout.mjs](../040-scripts/010-layout.mjs), with a test in [../090-tests/040-unit-tests.mjs](../090-tests/040-unit-tests.mjs).
4. Add accepted and rejected examples to [../090-tests/070-contract-tests.mjs](../090-tests/070-contract-tests.mjs).
5. Add one example to [../030-diagrams/990-building-blocks.json](../030-diagrams/990-building-blocks.json) and guidance to [../030-diagrams/AGENTS.md](../030-diagrams/AGENTS.md).

### Add an Edge Kind

1. Add the kind to [types.ts](types.ts) and [../030-diagrams/010-schema.json](../030-diagrams/010-schema.json).
2. Write the component in [`020-edges/`](020-edges/README.md) and register it in [020-edges/index.ts](020-edges/index.ts).
3. Count it in `findMissing` in [../090-tests/030-visual-verify.mjs](../090-tests/030-visual-verify.mjs), so the check fails when it does not render.
4. Follow steps 4 and 5 above.

### Add a Control, Panel, or Shortcut

1. Write a component in [`030-controls/`](030-controls/README.md) or [`040-misc/`](040-misc/README.md), and place it in [App.tsx](App.tsx). Handle a key in `onKeyDown` of [App.tsx](App.tsx).
2. Add a scenario to [../090-tests/050-navigation-verify.mjs](../090-tests/050-navigation-verify.mjs).
3. Describe it in [../010-docs/030-user-guide.md](../010-docs/030-user-guide.md). Add a new key to its shortcut table and to [ShortcutsPanel.tsx](040-misc/ShortcutsPanel.tsx). The check fails when one of them is missing.
4. Run `npm run build && npm run capture:docs`, and look at each changed picture.

## Navigation

- Parent: [../README.md](../README.md)
- Decisions: [../010-docs/020-decisions.md](../010-docs/020-decisions.md)
- Diagrams & schema: [../030-diagrams/README.md](../030-diagrams/README.md)
