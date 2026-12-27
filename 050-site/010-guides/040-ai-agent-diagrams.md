---
slug: ai-agent-diagrams
order: 4
title: Maintain living diagrams with Claude Code, Codex, and Cursor | PresentMyDiagrams
description: Ask your AI assistant to draw and update diagrams, with fixed rules and a file check before each build.
h1: Let your AI assistant draw it
lead: Describe your system or process to Claude Code, Codex, or Cursor, then ask again whenever the design changes.
---

## How the loop works

1. Open your workspace folder in your AI coding assistant.
2. Describe the system, workflow, or change in plain words.
3. The assistant edits one diagram file, lays out the cards, and checks the file.
4. Reload `dist/index.html` to explore or present the updated result.

![Search results and Edit Layout panel with Copy Positions](../../010-docs/010-assets/040-edit-layout-and-search.png "Drag cards manually and hand their pinned coordinates back to your assistant")

@video(ai-update "A natural-language request adds a Loyalty Program card, updates routing, and opens its detail panel.")

## Why smaller models stay reliable

The repository ships a strict JSON schema, reusable templates, and a building-block reference. Your assistant writes structure and text while the layout engine calculates sizes and positions. The file check catches broken links and wrong structure before you open the page. The source code checkout also checks for cut-off text and overlapping cards in a real browser.

## Verify the facts yourself

Automated checks cannot know whether a diagram accurately describes your production system, so review every box and label before sharing.
