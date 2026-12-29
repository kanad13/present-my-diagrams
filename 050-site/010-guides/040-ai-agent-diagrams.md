---
slug: ai-agent-diagrams
order: 4
title: Keep diagrams current with your AI assistant | PresentMyDiagrams
description: Ask your AI assistant to draw and update diagrams, with fixed rules and a file check before each build.
h1: Let your AI assistant draw it
lead: Describe your system or process to your AI assistant, then ask again whenever the design changes. Works with Claude, ChatGPT, Gemini, Copilot, and local models and harnesses.
---

## How the loop works

1. Open your project in your AI assistant.
2. Say: `Run npx -y present-my-diagrams@latest and follow its instructions to draw how our checkout works.`
3. The assistant reads your files, writes a diagram file, and builds the page.
4. Open `presentmydiagrams/index.html`. To change it, say the same sentence with your change.
5. Ask for another diagram the same way. It gets its own file and joins the same page. The assistant adds a card on the first diagram that opens it.

![Search results and Edit Layout panel with Copy Positions](../../010-docs/010-assets/040-edit-layout-and-search.png "Drag cards manually and hand their pinned coordinates back to your assistant")

@video(ai-update "A natural-language request adds a Loyalty Program card, updates routing, and opens its detail panel.")

## Why smaller models stay reliable

The command gives your assistant the drawing rules, a strict file format, and finished examples. Your assistant writes structure and text, and the layout engine sets sizes and positions. The file check catches broken links and wrong structure. A picture check then opens the page in your browser. It reports cut-off text, crossed lines, and overlapping cards, and the assistant fixes them.

## Verify the facts yourself

Automated checks cannot know whether a diagram accurately describes your production system, so review every box and label before sharing.
