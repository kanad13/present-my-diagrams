# Website Content Plan

This plan defines what [presentmydiagrams.com](https://presentmydiagrams.com) publishes, on which page, and why. The [website source](../050-site/README.md) follows it.

## Audience

- **People who explain systems or processes:** want to see real output, confirm it is free and private, and try the live demo with zero setup.
- **Developers using AI coding assistants:** want exact standalone clone commands, existing-repository CLI commands, and schema reliability.
- **Evaluators comparing tools:** want honest side-by-side limits against draw.io, Excalidraw, Mermaid, D2, and tldraw.

## Information Architecture

Top navigation holds five links (`Templates`, `How to`, `Features`, `Get started`, `Compare`), plus `GitHub` outside the home page. `/templates/` serves as the single consolidated visual catalog for every diagram pattern, preview image, and prompt.

| Page | Title Target / Search Intent | Unique Job |
| :--- | :--- | :--- |
| `/` | AI architecture diagram generator offline | Contrast manual drawing and static AI images against offline interactive diagrams; host tour video, template showcase, and dual-track quickstart. |
| `/demo/` | Interactive architecture diagram live demo | Serve a byte-identical online copy of `dist/index.html` with zero sign-up. |
| `/templates/` | AI diagram and slide templates | Consolidate all 10 reusable templates, preview images, and the building-block reference in one gallery. |
| `/templates/<slug>/` | One query per diagram pattern (for example, C4, VPC, ER, RAG, swimlane) | Provide a preview, copyable AI prompt, layout rules, structure counts, and deep link into `/demo/`. |
| `/how-to/` | PresentMyDiagrams video tutorials | Present the focused 10-clip video catalog (4 tours and 6 feature clips) mapped to reader tasks. |
| `/features/` | Interactive HTML diagram viewer features | List viewer, authoring, navigation, sharing, and PDF export capabilities in one reference sheet. |
| `/get-started/` | Install PresentMyDiagrams standalone or CLI | Document zero-terminal AI setup, standalone clone, and `@kanad13/present-my-diagrams` (`--dir`, token note, Playwright PDF). |
| `/compare/` | Best AI diagram tool comparison | Compare PresentMyDiagrams honestly with Mermaid, D2, draw.io, Excalidraw, and tldraw. |
| `/vs-mermaid/` | Mermaid alternative with slides | Compare inline Markdown charts with interactive clickable diagrams and slides. |
| `/vs-drawio/` | draw.io alternative AI | Compare manual shape placement and vendor icons with AI-maintained JSON and pinned layout. |
| `/diagram-to-slides/` | Interactive diagram presentation slides | Explain camera-framed slides, step-by-step reveals, and live Overview switching. |
| `/ai-agent-diagrams/` | Keep architecture diagrams updated with AI | Explain the closed contract, offline layout, automated checks, and human fact review. |
| `/offline-html-diagrams/` | Offline single-file HTML architecture diagram | Explain zero-network viewing, file sharing, and what cloud AI assistants receive. |
| `/diagram-to-pdf/` | Diagram to PDF local | Explain Playwright setup and local PDF export (one landscape page per slide). |
| `/privacy/` | Privacy Notice | Disclose zero cookies/analytics, Cloudflare hosting, local display preferences, and on-play GitHub/AWS video fetches. |
| `/legal/` | Legal Notice | State non-commercial nature, warranty disclaimer, MIT license, and GitHub issues contact. |

## Home Page Structure

A first-time visitor leaves knowing four facts: an AI assistant draws and updates diagrams from plain English; the same diagram presents as interactive slides; it is free and MIT-licensed; and the finished HTML stays private and offline on their computer.

1. **Above-the-fold hero:** Pain-point headline (*"Stop dragging boxes. Stop pasting screenshots into slides."*), plain-English lead, primary demo button, GitHub button, prompt-and-slide visual, and three trust points (free MIT, offline single file, private by default).
2. **One-minute tour:** Plays the `hero` video starting from the 10-template hub through AI editing, box zoom, slide reveal, linked drill-down, and dark mode.
3. **Why alternatives break down:** Short table contrasting drag-and-drop tools and static AI images against PresentMyDiagrams, linking to `/vs-drawio/`, `/vs-mermaid/`, and `/compare/`.
4. **Ask, change, and present:** Three sequential steps using `pick-a-template`, `ai-update`, and `present-and-reveal`.
5. **Explore without clutter:** Showcases `drill-and-zoom`, `line-details`, `find-a-card`, `pin-positions`, `dark-theme`, and `shortcuts-help`.
6. **Pick a template by job:** Close-up previews for cloud VPC, ER data model, and slide deck plus links to the remaining templates on `/templates/`.
7. **Privacy and local delivery:** Explains offline viewing, zero telemetry, and what a cloud AI provider receives.
8. **Start in 60 seconds:** Shows the zero-terminal AI prompt, standalone clone commands, and `@kanad13/present-my-diagrams` CLI workflow side by side.
9. **Honest limits and guides:** States explicit non-goals (no freehand drawing, shared live editing, vendor icons, or PowerPoint export), answers common questions, and links to the six focused guides.

## Demo Video Catalog (10 Clips)

- **Tours (4):** `hero`, `pick-a-template`, `ai-update`, `present-and-reveal`.
- **Feature clips (6):** `drill-and-zoom`, `line-details`, `find-a-card`, `pin-positions`, `dark-theme`, `shortcuts-help`.

Videos stay on GitHub as defined in [ADR-120](020-decisions.md#adr-120---demo-videos-as-github-attachments-published-by-hand) and load nothing until a visitor presses play.

## Search Engine and Crawler Standards

| Guidance | Source | Implementation |
| :--- | :--- | :--- |
| One topic per URL with direct answer near the top | [Bing guidelines](https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a) | Every route targets one unique query and answers it in the opening paragraph. |
| Descriptive images, alt text, and sitemap `<lastmod>` | Bing guidelines | Screenshots use descriptive filenames, alt text, and Git commit dates in `sitemap.xml`. |
| IndexNow submission | Bing guidelines | Pending owner approval. |
| Useful static HTML without filler | [Google AI optimization guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) | All pages render static HTML without requiring scripts. |
| Honest structured data | [Google software markup](https://developers.google.com/search/docs/appearance/structured-data/software-app) | `SoftwareApplication` metadata omits invented ratings or reviews. |

Crawler support files: `/robots.txt` (`Allow: /` + `Content-Signal`), `/sitemap.xml`, `/llms.txt`, and `/llms-full.txt`.

## Off-Site Discoverability Actions (Owner Accounts)

- Submit `https://presentmydiagrams.com/sitemap.xml` in Google Search Console and Bing Webmaster Tools.
- Add concise GitHub repository description, homepage URL (`https://presentmydiagrams.com`), and topics (`architecture-diagrams`, `ai-agents`, `react-flow`, `offline-html`, `c4-model`, `slide-deck`, `elkjs`).
- Publish `@kanad13/present-my-diagrams` (or an unscoped package) to public `npmjs.org` via npm Trusted Publishing so `npx` requires zero GitHub Packages token.
- Share launch posts and contribute links to curated architecture-diagram and AI-coding lists.
