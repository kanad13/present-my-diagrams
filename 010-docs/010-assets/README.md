# Documentation Assets (`010-docs/010-assets/`)

## Purpose

Stores the PNG screenshots in the root README and the user guide, a record of the sources that they show, and a record of the published videos. The videos themselves are GitHub attachments, not files here.

## Start Here

Run `npm run build && npm run capture:docs` after the viewer or a bundled sample changes. The script needs every bundled sample, so skip it after you delete one. `npm run check:docs` fails while the pictures are older than the viewer.

## Contents

- [AGENTS.md](AGENTS.md): Scope guard and rules for documentation images.
- [010-start-here-slide.png](010-start-here-slide.png): Slide 1 of Start Here: Diagram & Slide Hub showing the architecture and cloud template cards.
- [020-start-here-overview.png](020-start-here-overview.png): Light-mode overview of Start Here: Diagram & Slide Hub showing all template cards and handbook slides.
- [030-interactive-drawer.png](030-interactive-drawer.png): Multi-AZ High-Availability VPC with the detail drawer opened from the `failover rule` edge button.
- [040-edit-layout-and-search.png](040-edit-layout-and-search.png): Multi-AZ High-Availability VPC with `NodeSearch` results and the `Edit Layout` panel open.
- [050-slide-walkthrough.png](050-slide-walkthrough.png): Slide View on Slide 3 of Presentation Slide Layouts showing the stacked diagram and summary bullets fully revealed.
- [060-dark-mode-multi-cloud.png](060-dark-mode-multi-cloud.png): Dark-mode overview of the Multi-AZ High-Availability VPC diagram.
- [080-reveal-steps.png](080-reveal-steps.png): Slide 3 of Presentation Slide Layouts at step 2 of 3, before the delayed receipt reply appears.
- [090-linked-diagram.png](090-linked-diagram.png): Orders Data Model entity-relationship schema opened from Start Here: Diagram & Slide Hub, showing the high-contrast `Back to` pill and `Home` button.
- [110-building-blocks.png](110-building-blocks.png): Overview of the Building Block Reference diagram (`990-smoke-fixture.json`).
- [120-zoom-to-area.png](120-zoom-to-area.png): Multi-AZ High-Availability VPC overview while a reader draws a zoom box around AZ 1.
- [130-captured-from.json](130-captured-from.json): Fingerprint of each viewer source and sample at the last capture. The capture script writes it.
- [140-videos.json](140-videos.json): The storage issue, and the address and source fingerprint of each demo video. The publish script writes it.

## Navigation

- Parent: [../README.md](../README.md)
- User guide: [../030-user-guide.md](../030-user-guide.md)
- Capture script: [../../040-scripts/020-capture-doc-assets.mjs](../../040-scripts/020-capture-doc-assets.mjs)
