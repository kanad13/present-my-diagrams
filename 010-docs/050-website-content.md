# Website Content Plan

This plan decides what [presentmydiagrams.com](https://presentmydiagrams.com) says, on which page, and why. The [website source](../050-site/README.md) follows it.

## Who Reads the Site

- **A person who has to explain a system or process:** wants to see the result and know what it costs.
- **A developer who uses an AI coding assistant:** wants the source code, the requirements, and the first command.
- **A person comparing diagram tools:** wants an honest table and the limits.

## What Search Engines Ask For

| Guidance                                                                   | Source                                                                                                       | What the site does                                           |
| :------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------- |
| Give each URL one topic and put the key information near the top.          | [Bing guidelines](https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a)                        | One page per question. The first paragraph answers it.       |
| Thin and duplicate pages lose visibility.                                  | Bing guidelines                                                                                              | Pages answer their question fully. Detail lives on one page. |
| Images support the text and carry alt text and descriptive file names.     | Bing guidelines                                                                                              | Screenshots have alt text, captions, and descriptive names.  |
| Sitemaps carry accurate `lastmod` dates.                                   | Bing guidelines                                                                                              | The build takes each date from Git.                          |
| Submit changed URLs with IndexNow.                                         | Bing guidelines                                                                                              | Not set up. It needs the owner's approval.                   |
| There is no ideal page length. Unique, useful content with images matters. | [Google AI optimization guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) | No filler. Real screenshots of the tool.                     |
| Google Search ignores `llms.txt` and needs no special AI markup.           | Google AI optimization guide                                                                                 | `llms.txt` stays as a plain index. No effort goes into it.   |
| A software rich result needs a rating or review.                           | [Google software markup](https://developers.google.com/search/docs/appearance/structured-data/software-app)  | The markup describes the tool. No invented rating.           |

The site has no keyword volume data. Page topics come from the questions above, and Search Console data can change them.

## Access for Crawlers and AI Agents

| File | Purpose |
| :--- | :--- |
| `/robots.txt` | Allows every crawler and names the sitemap. A list of bot names adds nothing to `Allow: /`. |
| `/sitemap.xml` | Lists every page with its last change. |
| `/llms.txt` | Indexes the pages and the source documents for agents that look for it. |
| `/llms-full.txt` | Holds the text of every page in one file. |

Pages are static HTML without scripts, so any crawler reads them. The `/demo/` viewer needs JavaScript, so its content is not visible to a crawler that runs none.

## Inventory and Rank

Rank 1 decides whether a visitor stays. Rank 2 decides whether they try the tool. Rank 3 helps a person who already uses it.

| Rank | Offering                                                                          | Where it appears             |
| :--- | :-------------------------------------------------------------------------------- | :--------------------------- |
| 1    | An AI assistant draws and updates the diagram                                     | Home headline, Get started   |
| 1    | The same diagram is a presentation                                                | Home headline, Features      |
| 1    | Free and open source (MIT), code on GitHub                                        | Home button and section      |
| 1    | One file that opens offline, with no account                                      | Home, offline guide          |
| 1    | A live demo                                                                       | Home button                  |
| 2    | Kinds of diagram: C4 container, cloud VPC, microservices, AI/RAG, data models, workflows, slide decks | Home, Examples               |
| 2    | Step-by-step reveal                                                               | Home, Features, slides guide |
| 2    | Click a box, line, or port for details                                            | Home, Features               |
| 2    | Linked diagrams with a way back                                                   | Home, Features               |
| 2    | Automatic layout, with boxes you can pin                                          | Home, Features               |
| 2    | Comparison with Mermaid, draw.io, Excalidraw, D2, tldraw                          | Compare, two guides          |
| 2    | Limits: no freehand drawing, shared editing, vendor icons, or PowerPoint export   | Home questions, Compare      |
| 2    | Requirements and first commands                                                   | Get started                  |
| 3    | PDF export                                                                        | Features, PDF guide          |
| 3    | Search, zoom to an area, small map                                                | Features                     |
| 3    | Dark mode, moving lines, pause motion, keyboard use                               | Features                     |
| 3    | Shareable position in the page address                                            | Features                     |
| 3    | Checks for overlapping boxes and cut-off text                                     | AI assistant guide           |
| 3    | Building blocks: cards, tables, planned items, groups, text cards                 | Examples                     |

## How the Pages Are Organized

| Page            | Question it answers                                     |
| :-------------- | :------------------------------------------------------ |
| `/`             | What is this, what does it cost, and where do I try it? |
| `/templates/`   | Which reusable diagram and slide templates are ready?   |
| `/templates/<slug>/` | Preview, AI prompt, and design rules for one template |
| `/features/`    | What can it do?                                         |
| `/examples/`    | What kinds of diagram can I make?                       |
| `/get-started/` | How do I make my first one?                             |
| `/compare/`     | How does it differ from the tool I use?                 |
| Six guides      | One narrower question each                              |

- The header links the four main pages.
- A page links to each destination once.
- The home page shows two buttons: the demo and the GitHub repository.
- Videos stay on GitHub, where [ADR-120](020-decisions.md#adr-120---demo-videos-as-github-attachments-published-by-hand) keeps them. The site links to the walkthrough.

## Off the Website

Pages alone do not earn visibility for a new domain. These steps need the owner's accounts:

- Add the site to Google Search Console and Bing Webmaster Tools, and submit the sitemap.
- Earn links from relevant places, such as a launch post, a community forum, or a curated list.
