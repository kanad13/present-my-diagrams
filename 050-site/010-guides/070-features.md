---
slug: features
order: 7
nav: Features
title: Features of the interactive diagram viewer | PresentMyDiagrams
description: AI authoring, live slides, step reveals, detail drawers, linked diagrams, search, box zoom, dark mode, PNG and SVG pictures, and PDF export.
h1: Interactive diagram features
lead: Your AI assistant draws and maintains each diagram. You explore it, present it, and share one offline file.
---

## Create and update with AI

- **Natural-language edits:**
  - Ask your assistant to draw or revise diagrams without dragging shapes.
- **Automatic offline layout:**
  - The layout engine sizes cards from text and prevents overlapping boxes.
- **Manual pinning:**
  - Drag cards in **Edit Layout**, copy coordinates, and ask your assistant to lock them.
- **Local checks:**
  - Automated validation catches schema errors and broken links.
  - The build also opens the page in your browser and reports cut-off text, crossed lines, and overlapping cards.

## Present live slides

- **One canvas, two views:**
  - Switch between Overview and Slide View without exporting screenshots.
- **Step-by-step reveal:**
  - Build complex flows gradually and hold reply lines back until the request appears.
- **Slide navigation:**
  - Jump to any slide from the counter, check Overview during Q&A, and return to the same step.

![Stacked split slide at step 2 of 3 with the delayed receipt line still hidden](../../010-docs/010-assets/080-reveal-steps.png "Step 2 of 3: the final line waits for the next key press")

@video(present-and-reveal "Reveal a slide step by step, jump slides, check Overview, and resume.")

## Explain without clutter

- **Detail drawer:**
  - Keep card labels short and place rules, SLAs, and runbooks behind clicks.
- **Linked diagrams:**
  - Open deeper architectures or schemas with one click and return via **Back to**.

@video(pick-an-example "Open a linked diagram from the hub and return with Back to.")

![Multi-AZ VPC diagram with the detail drawer explaining the failover rule](../../010-docs/010-assets/030-interactive-drawer.png "Policy details open beside the diagram without crowding the canvas")

## Navigate large diagrams

- **Card search (`/` or `Cmd/Ctrl+K`):**
  - Jump directly to any box by title, tag, subtitle, or ID.
- **Zoom in on any part:**
  - Hold the right mouse button and drag a box around the part.
  - Double right-click to return to your slide, or to the whole diagram if you are not presenting.
  - Press `0` or choose **Fit View** to leave the slide and see the whole diagram. **Present Slides** takes you back.
- **Neighbor focus:**
  - Point at a card in Overview to fade unrelated boxes.
- **Overview map (`Map`):**
  - Toggle a small interactive map on dense topologies.
- **Theme and motion:**
  - Select System, Light, or Dark theme and pause animations inside **Settings**.
- **Built-in help (`?` and `i`):**
  - Reach shortcuts, how-to videos, website links, and bundled license texts offline.

![Right-dragging a box around part of a cloud diagram to zoom into it](../../010-docs/010-assets/120-zoom-to-area.png "Right-drag a box to zoom smoothly into any region")

@video(find-a-card "Search by name, jump to the card, and toggle the small map.")

## Share and keep

- **One offline HTML file:**
  - Email or host the built `index.html` with zero accounts, tracking, or servers.
- **Enterprise and air-gapped hosting:**
  - Save files on internal servers, intranets, SharePoint, or air-gapped networks.
- **Git-native history:**
  - Diff structured JSON in pull requests and roll back changes alongside source code.
- **PNG and SVG pictures:**
  - Save the current slide, or the whole diagram, from **Settings**.
  - Your browser makes the file, with no upload.
- **Local PDF export:**
  - Print one landscape page per slide directly on your machine.
- **Shareable URL hash:**
  - The page address records the active diagram, slide, and step.
