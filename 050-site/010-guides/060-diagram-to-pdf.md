---
slug: diagram-to-pdf
order: 6
title: Export diagrams to PDF locally | PresentMyDiagrams
description: Turn interactive diagrams and slide decks into landscape PDF files on your own computer.
h1: Save a diagram as PDF
lead: Make printable PDF handouts on your own computer. No diagram goes to a converter service.
---

## Only need a picture?

Open `presentmydiagrams/index.html` and select **Settings** at the bottom right. Then select **Picture (PNG)** or **Drawing you can edit (SVG)**. The file saves the current slide, or the whole diagram in Overview. You need no command and no internet.

## Ask for it

```
Run npx -y present-my-diagrams@latest and follow its instructions to export our checkout slides as a PDF.
```

## Or run it yourself

Build first, then name the diagram file without `.json`:

```bash
npx -y present-my-diagrams@latest build
```

```bash
npx -y present-my-diagrams@latest export-pdf 010-checkout
```

The PDF is at `presentmydiagrams/010-checkout.pdf`. Your installed Chrome, Edge, or Chromium prints it.

## What each PDF contains

- **Decks with slides:**
  - One landscape page per slide, with every reveal step visible.
- **Diagrams without slides:**
  - One landscape page.
- **Linked diagrams:**
  - Export each linked diagram on its own.

## From a source clone

```bash
npm run setup:browser
```

```bash
npm run export:pdf -- 020-start-here-hub
```

The PDF is at `exports/020-start-here-hub.pdf`. On Linux, run `npx playwright install --with-deps chromium` in place of the first command.
