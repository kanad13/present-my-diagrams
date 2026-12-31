# Picture Export (`020-app/060-export/`)

## Purpose

Saves the current slide or diagram as a PNG or SVG file, inside the browser.

## Start Here

Read [AGENTS.md](AGENTS.md), then [exportImage.ts](exportImage.ts).

## How It Works

1. [buildSvg.ts](buildSvg.ts) finds the diagram on the screen.
2. [paintElement.ts](paintElement.ts) walks its elements in the order that the browser paints them.
3. [paintBox.ts](paintBox.ts), [paintText.ts](paintText.ts), and [paintSvg.ts](paintSvg.ts) write one SVG shape or text for each part.
4. [exportImage.ts](exportImage.ts) downloads the SVG, or draws it on a canvas for a PNG.

## Contents

- [AGENTS.md](AGENTS.md): Scope guard and rules for the export.
- [exportImage.ts](exportImage.ts): File name, PNG drawing, and download.
- [buildSvg.ts](buildSvg.ts): Canvas, dot grid, slide title, and picture size.
- [paintElement.ts](paintElement.ts): Walk, paint order, clipping, and card groups.
- [paintContext.ts](paintContext.ts): Shared state, units, and layer order.
- [paintBox.ts](paintBox.ts): Backgrounds, shadows, and borders.
- [paintText.ts](paintText.ts): Page text, line by line.
- [paintSvg.ts](paintSvg.ts): Lines, arrowheads, icons, and line labels.
- [svgMarkup.ts](svgMarkup.ts): Escaping, colors, and fonts.

## Navigation

- Parent: [../README.md](../README.md)
- Decision: [ADR-050](../../010-docs/020-decisions.md#adr-050---local-playwright-checks-pdf-export-by-command-and-picture-export-in-the-viewer)
- Test: [../../090-tests/160-image-export-verify.mjs](../../090-tests/160-image-export-verify.mjs)
