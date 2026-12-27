# Tool Comparison: PresentMyDiagrams and Alternatives

PresentMyDiagrams draws structured diagrams and slides that an AI assistant keeps up to date. Other tools give you more drawing freedom or vendor icons. The matrix compares them by need.

## Side-by-Side Matrix

| Need | PresentMyDiagrams | draw.io | Excalidraw | Mermaid / D2 | tldraw |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Free for work** | Yes (MIT) | Yes (Apache-2.0 code; icon sets have limits) | Yes (MIT) | Yes (MIT / MPL-2.0) | Production use needs a license key |
| **An AI agent maintains it** | Main workflow, with automated checks | Possible through XML | Possible through JSON | Yes, through short text | Yes, through its developer toolkit |
| **Works offline as one file** | Interactive HTML | SVG or PNG; HTML export needs the internet | SVG or PNG | SVG | Needs your own app |
| **Slides** | Built in | Several pages | Frames | Step animations (D2) | Custom code |
| **Step-by-step reveal, linked diagrams** | Built in | Layers and page links | Links between elements | Links; steps (D2) | Custom code |
| **Search** | Built in | Built in | Built in | Browser text search | Custom code |
| **Details on click** | Side drawer | Links and tooltips | Links | Links and tooltips | Custom code |
| **Moving lines** | Built in | Built in | No | Built in | Custom code |
| **Light and dark theme** | Follows the system | Follows the system | Follows the system | Set in the diagram; D2 can follow the system | Built in |
| **Drag and drop by hand** | Drag, copy the positions, and rebuild | Built in | Built in | No | Built in |
| **Shows inside GitHub Markdown** | No (link to the file) | As an image | As an image | Mermaid yes; D2 as an image | No |
| **Cloud vendor icons** | No | Built-in library | Community libraries | Icon links (D2) | Custom code |

## Each Tool

- **PresentMyDiagrams:**
  - Best for structured diagrams and decks maintained by AI agents.
  - Readers get search, a detail drawer, slides, and linked diagrams in one offline HTML file.
  - Plain-text JSON lives in Git for pull-request diffs and enterprise or air-gapped hosting.
  - Requires Node.js 22.12 or newer and a local rebuild after each edit.
  - Does not do freehand sketching, sticky notes, vendor icons, or live editing by several people. Use Excalidraw or draw.io for those.
- **draw.io (`diagrams.net`):**
  - Best for manual placement and built-in cloud vendor icons.
  - Offers a large shape library, pages, layers, and full manual control.
  - Uses Apache-2.0 for code; icon sets exclude Atlassian products.
  - Manual layouts take extra time to adjust when systems change.
- **Excalidraw:**
  - Best for live sketching and brainstorming in meetings.
  - Provides an MIT-licensed whiteboard with JSON files, search, and links.
  - Lacks moving lines, a detail drawer, and field-level table ports.
- **Mermaid and D2:**
  - Best for small text diagrams embedded near code.
  - GitHub renders Mermaid directly in Markdown; D2 exports as an image.
  - Confluence needs a plugin or an exported image for both.
  - Automatic layout limits placement; D2 can pin positions with TALA.
- **tldraw:**
  - Best for building custom whiteboard products.
  - Provides React shapes and starter kits for AI agents.
  - Source is visible; production use needs a trial, commercial license, or granted hobby license.

## Which One to Pick

- **AI-maintained, Git-versioned diagrams for exploration and slides:**
  - PresentMyDiagrams
- **Vendor icons and manual placement:**
  - draw.io
- **Live team sketching:**
  - Excalidraw
- **Small diagram inside GitHub Markdown:**
  - Mermaid
- **Custom whiteboard application:**
  - tldraw
