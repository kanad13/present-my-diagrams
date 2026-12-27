---
slug: ai-agent-diagrams
order: 4
title: Maintain living diagrams with Claude Code, Codex, and Cursor | PresentMyDiagrams
description: Maintain diagrams in any language with natural-language prompts, closed JSON rules, and automated overlap checks.
h1: Let your AI assistant draw it
lead: Describe your system or process to Claude Code, Codex, or Cursor, then ask again whenever the design changes.
---

## How the loop works

1. Open your workspace folder in your AI coding assistant.
2. Describe the system, workflow, translation, or change in any language (English, German, French, Spanish, Japanese, and more).
3. The assistant edits one diagram JSON file, runs offline layout, and checks for overlaps and cut-off text.
4. Reload `dist/index.html` to explore or present the updated result.

![Search results and Edit Layout panel with Copy Positions](../../010-docs/010-assets/040-edit-layout-and-search.png "Drag cards manually and hand their pinned coordinates back to your assistant")

@video(ai-update "A natural-language request adds a Loyalty Program card, updates routing, and opens its detail panel.")

## Why smaller models stay reliable

The repository ships a strict JSON schema, reusable templates, and a building-block reference. Your assistant writes structure and text while the layout engine calculates sizes and positions. Automated checks catch missing links, clipped text, and overlapping cards before you open the file.

## Verify the facts yourself

Automated checks verify geometry, links, and schema compliance. They cannot know whether a diagram accurately describes your production system, so review every box and label before sharing.
