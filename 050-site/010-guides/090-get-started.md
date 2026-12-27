---
slug: get-started
order: 9
nav: Get started
title: Get started: make your first AI-drawn diagram | PresentMyDiagrams
description: Requirements, install commands, and example requests for making your first diagram with Claude Code, Codex, or Cursor.
h1: Make your first diagram
lead: You need a computer, Node.js 22 or newer, and an AI coding assistant such as Claude Code, Codex, or Cursor.
---

## 1. Get the project

Install [Node.js](https://nodejs.org), then run these commands in a terminal. The folder path must not contain a `#` character.

```
git clone https://github.com/kanad13/present-my-diagrams.git
cd present-my-diagrams
npm install
npm run build
```

Open `dist/index.html` in your browser to see the sample diagrams.

@video(pick-a-template "The first page links to every sample.")

## 2. Ask your assistant

Open the project folder in your AI coding assistant and describe what you want.

| You say | You get |
| :--- | :--- |
| *"Draw how our checkout works."* | A diagram to explore |
| *"Make slides to walk new staff through it."* | A presentation |
| *"Explain it one piece at a time."* | Slides that build up step by step |
| *"Let people click into payments for detail."* | A second diagram linked to the first |

Name the parts you know. The assistant marks missing details as "to confirm".

@video(ai-update "A request in plain words adds a loyalty program card. The assistant rebuilds and checks the diagram.")

## 3. Check it and share it

Reload the page and read the diagram. Then send `dist/index.html` to your audience, or ask for a PDF.

## Before you describe a private system

The project uploads nothing. A cloud AI assistant does send what you tell it to its provider, so check that provider's terms.
