---
slug: offline-html-diagrams
order: 5
title: Offline HTML architecture diagrams | PresentMyDiagrams
description: Keep interactive diagrams, slides, search, and detail panels in one HTML file that opens without servers, accounts, or internet.
h1: Diagrams that work offline
lead: Every diagram, slide deck, and license notice ships inside one HTML file (`dist/index.html`) that opens in your browser.
---

## Core architecture strengths

- **Privacy and enterprise hosting:**
  - The viewer runs with zero vendor servers, SaaS accounts, analytics, or tracking cookies.
  - Host `dist/index.html` on internal intranets, file shares, or air-gapped networks.
  - SharePoint and Confluence can download HTML files instead of showing them, so test your platform first.
- **Git-native source files:**
  - Each diagram is structured plain-text JSON.
  - Version diagrams beside code, diff changes in pull requests, and roll back cleanly.
- **Multilingual and self-contained:**
  - Write diagrams in any language with zero external fonts, icon CDNs, or network requests.
  - Send `dist/index.html` by email, chat, or shared drive.
  - Recipients need only Chrome or Safari.
  - The file tells the browser to block background network requests.

## Viewing versus creating

Viewing requires only `dist/index.html` and works offline. Creating requires Node.js 22+ and an AI assistant on your machine. Pair with a local or approved AI model to keep every file inside your organization. A cloud AI assistant still sends what it reads to its provider.

## Sharing sensitivity

Anyone holding `dist/index.html` can read every diagram, detail panel, and slide note inside it. Handle the file like any internal document.
