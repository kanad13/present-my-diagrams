# Website Content Plan

This plan defines what [presentmydiagrams.com](https://presentmydiagrams.com) publishes, on which page, and why. The [website source](../050-site/README.md) follows it.

## Audience

- **People explaining systems or processes:**
  - Need clear visual output, zero cost, privacy assurance, and a browser demo with zero setup.
- **Developers using AI coding assistants:**
  - Need standalone clone commands, existing-repository CLI commands, and schema reliability.
- **Tool evaluators:**
  - Need honest comparisons against draw.io, Excalidraw, Mermaid, D2, and tldraw.
- **IT, security, and legal reviewers:**
  - Need verifiable facts on network use, releases, licenses, data handling, and limits.

## Information Architecture

Top navigation displays five links (`Templates`, `How to`, `Features`, `Get started`, `Compare`), plus `GitHub` outside the home page. `/templates/` serves as the single catalog for all templates, previews, and prompts.

| Page | Search Intent Target | Unique Job |
| :--- | :--- | :--- |
| `/` | Offline AI diagram and slide tool | Contrast manual drawing and static AI images against offline interactive diagrams; host tour video, template showcase, and dual-track quickstart. |
| `/demo/` | Interactive diagram live demo | Serve a byte-identical online copy of `dist/index.html` with zero sign-up. |
| `/templates/` | AI diagram and slide templates | Consolidate all 10 reusable templates, preview images, and the building-block reference in one gallery. |
| `/templates/<slug>/` | One query per diagram pattern (C4, VPC, ER, RAG, swimlane, slides) | Provide a preview, copyable AI prompt, layout rules, structure counts, and deep link into `/demo/`. |
| `/how-to/` | PresentMyDiagrams video tutorials | Present the 10-clip video catalog (4 tours and 6 feature clips) mapped to reader tasks. |
| `/features/` | Interactive diagram viewer features | List viewer, authoring, navigation, sharing, and PDF export capabilities in one sheet. |
| `/get-started/` | Install PresentMyDiagrams CLI or clone | Document primary public npm CLI (`present-my-diagrams`, `--dir`, folder layout, upgrades, PDF), zero-terminal AI setup, and source clone. |
| `/compare/` | AI diagram tool comparison | Compare PresentMyDiagrams honestly with Mermaid, D2, draw.io, Excalidraw, and tldraw. |
| `/vs-mermaid/` | Mermaid alternative with slides | Compare inline Markdown charts with clickable diagrams and slides. |
| `/vs-drawio/` | draw.io alternative with AI | Compare manual shape placement and vendor icons with AI-edited JSON and pinned layout. |
| `/diagram-to-slides/` | Diagram presentation slides | Explain camera-framed slides, step-by-step reveals, and live Overview switching. |
| `/ai-agent-diagrams/` | AI-maintained architecture diagrams | Explain the closed contract, offline layout, automated checks, and human fact review. |
| `/offline-html-diagrams/` | Offline HTML architecture diagrams | Explain zero-network viewing, enterprise self-hosting, Git-native JSON, and cloud AI boundaries. |
| `/enterprise/` | Is this diagram tool safe for company use | State network use, shared-file contents, AI data flow, licenses, requirements, hosting, and adoption limits. |
| `/security/` | Is this diagram tool secure and tested | State each protection, the automated attack that proves it, release safeguards, and the limits of the testing. |
| `/diagram-to-pdf/` | Export diagrams to PDF locally | Explain Playwright setup and local PDF export (one landscape page per slide). |
| `/privacy/` | Privacy Notice | Disclose zero cookies/analytics, Cloudflare hosting, local display preferences, and on-play GitHub/AWS video fetches. |
| `/legal/` | Legal Notice | State non-commercial status, warranty disclaimer, MIT license, and GitHub issues contact. |

## Home Page Structure

First-time visitors learn five core facts on `/`. An AI assistant draws diagrams in any language. The same diagram presents as live slides. The tool is free and MIT-licensed. The output is Git-native JSON and one offline HTML file built for privacy and enterprise hosting.

1. **Above-the-fold hero:** Headline (*"Say it. Your AI draws it. You present it."*), multilingual lead, live demo button, GitHub button, prompt-and-slide visual, and three trust points (free MIT, Git-native and enterprise ready, multilingual and offline).
2. **One-minute tour:** Plays the `hero` video from the 10-template hub through AI editing, box zoom, slide reveal, linked drill-down, and info popup.
3. **Why alternatives break down:** Short table contrasting drag-and-drop tools and static AI images against PresentMyDiagrams.
4. **Ask, change, and present:** Three steps using `pick-a-template`, `ai-update`, and `present-and-reveal`.
5. **Explore without clutter:** Showcases `drill-and-zoom`, `line-details`, `find-a-card`, and `pin-positions`.
6. **Pick a template by job:** Close-up previews for VPC, ER data model, and slide deck plus links to all templates.
7. **Built for privacy, enterprise, and Git:** Highlights privacy with no cloud service, internal sharing, Git-native JSON diffs, multilingual output, local PDF export, the company-use page, and the security page.
8. **Start in 60 seconds:** Shows public `npm install -D present-my-diagrams`, zero-terminal AI prompt, and source clone commands.
9. **Scope, tool fit, and guides:** Frames companion tools constructively, answers common questions, and links to remaining guides.

## Demo Video Catalog (10 Clips)

- **Tours (4):**
  - `hero`, `pick-a-template`, `ai-update`, and `present-and-reveal`.
- **Feature clips (6):**
  - `drill-and-zoom`, `line-details`, `find-a-card`, `pin-positions`, `dark-theme`, and `shortcuts-help`.

Videos stay on GitHub as defined in [ADR-120](020-decisions.md#adr-120---demo-videos-as-github-attachments-published-by-hand) and load nothing until a visitor presses play.

## Search Engine and Crawler Standards

| Guidance | Source | Implementation |
| :--- | :--- | :--- |
| One topic per URL with direct answer near the top | [Bing guidelines](https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a) | Every route targets one unique query and answers it in the opening paragraph. |
| Descriptive images, alt text, and sitemap `<lastmod>` | Bing guidelines | Screenshots use descriptive filenames, alt text, and Git commit dates in `sitemap.xml`. |
| IndexNow submission | Bing guidelines | Requires owner approval. |
| Useful static HTML without filler | [Google AI optimization guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) | All pages render static HTML without requiring scripts. |
| Honest structured data | [Google software markup](https://developers.google.com/search/docs/appearance/structured-data/software-app) | `SoftwareApplication` metadata omits invented ratings or reviews. |

Crawler support files: `/robots.txt` (`Allow: /` and `Content-Signal`), `/sitemap.xml`, `/llms.txt`, and `/llms-full.txt`.

## Off-Site Discoverability Actions (Owner Accounts)

- **Search consoles:**
  - Submit `https://presentmydiagrams.com/sitemap.xml` in Google Search Console and Bing Webmaster Tools.
- **GitHub metadata:**
  - Set repository description, homepage URL (`https://presentmydiagrams.com`), and topics (`architecture-diagrams`, `ai-agents`, `react-flow`, `offline-html`, `c4-model`, `slide-deck`, `elkjs`).
- **Package publishing:**
  - Approve new package releases in GitHub Environment `kanad13` when a version bump triggers `publish-package` (direct OIDC `npm publish` with SLSA provenance).
- **External links:**
  - Share launch posts and submit links to curated architecture-diagram and AI-coding lists.
