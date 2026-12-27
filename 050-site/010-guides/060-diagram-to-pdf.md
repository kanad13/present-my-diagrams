---
slug: diagram-to-pdf
order: 6
title: Export diagrams to PDF locally | PresentMyDiagrams
description: Turn interactive diagrams and slide decks into landscape PDF files on your own computer.
h1: Save a diagram as PDF
lead: Generate printable PDF handouts on your computer without uploading diagrams to any converter service.
---

## What each PDF contains

- **Decks with slides:**
  - Prints one landscape page per slide with every reveal step visible.
- **Diagrams without slides:**
  - Prints one landscape page.
- **Linked diagrams:**
  - Export each linked diagram separately by its file name without `.json`.

## From an existing repository (recommended)

Playwright stays optional so routine CLI installs stay fast. Install Playwright and Chromium once, then run `pmd export-pdf`:

```bash
npm install -D playwright
npx playwright install chromium
npx -y present-my-diagrams export-pdf 020-start-here-hub --dir ./diagrams
```

Find the output at `diagrams/exports/020-start-here-hub.pdf`.

## From a source clone

Install Playwright Chromium once for your platform:

| Platform | Command |
| :--- | :--- |
| macOS or Windows | `npm run setup:browser` |
| Linux | `npx playwright install --with-deps chromium` |

Export any diagram by ID:

```bash
npm run export:pdf -- 020-start-here-hub
```

Find the output at `exports/020-start-here-hub.pdf`.
