# Documentation Assets (`010-docs/010-assets/`)

## Purpose

Stores the PNG screenshots in the root README and the user guide, a record of the sources that they show, and a record of the published videos. The videos themselves are GitHub attachments, not files here.

## Start Here

Run `npm run build && npm run capture:docs` after the viewer or a bundled sample changes. The script needs every bundled sample, so skip it after you delete one. `npm run check:docs` fails while the pictures are older than the viewer.

## Contents

- [AGENTS.md](AGENTS.md): Scope guard and rules for documentation images.
- [010-start-here-slide.png](010-start-here-slide.png): Slide 1 of Start Here: AtlasPay Checkout showing the fully revealed checkout path and delayed receipt reply line.
- [020-start-here-overview.png](020-start-here-overview.png): Light-mode overview of Start Here: AtlasPay Checkout showing the 2×3 hub connecting cloud, data, ML, and slide-deck diagrams.
- [030-interactive-drawer.png](030-interactive-drawer.png): Start Here: AtlasPay Checkout with the detail drawer opened from the `idempotency rule` edge button.
- [040-edit-layout-and-search.png](040-edit-layout-and-search.png): Multi-Cloud view with `NodeSearch` results and the `Edit Layout` panel open.
- [050-slide-walkthrough.png](050-slide-walkthrough.png): Slide View on Slide 2 of the Incident Walkthrough Deck showing a `textCard` beside the fully revealed timeline.
- [060-dark-mode-multi-cloud.png](060-dark-mode-multi-cloud.png): Dark-mode overview of the Multi-Cloud Active-Passive Deployment diagram.
- [080-reveal-steps.png](080-reveal-steps.png): Slide 2 of the Incident Walkthrough Deck at step 2 of 3, with the third card still hidden.
- [090-linked-diagram.png](090-linked-diagram.png): Orders Data Model entity-relationship schema opened from Start Here: AtlasPay Checkout, showing the `Back to` button.
- [110-building-blocks.png](110-building-blocks.png): Overview of the Building Block Reference diagram.
- [120-zoom-to-area.png](120-zoom-to-area.png): Multi-Cloud overview while a reader draws a zoom box around the AWS cards.
- [130-captured-from.json](130-captured-from.json): Fingerprint of each viewer source and sample at the last capture. The capture script writes it.
- [140-videos.json](140-videos.json): The storage issue, and the address and source fingerprint of each demo video. The publish script writes it.

## Navigation

- Parent: [../README.md](../README.md)
- User guide: [../030-user-guide.md](../030-user-guide.md)
- Capture script: [../../040-scripts/020-capture-doc-assets.mjs](../../040-scripts/020-capture-doc-assets.mjs)
