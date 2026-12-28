# Active Plan

Goal: Keep the examples, command line, drawing rules, docs, videos, and website consistent around one start sentence, privacy, Git-native versioning, and offline HTML delivery.
Acceptance:

- Every new or changed diagram completes the [authoring workflow](../030-diagrams/AGENTS.md#authoring-workflow-in-this-repository), including its picture review.
- `npm run verify` exits 0 on a Mac, covering Chromium and WebKit.
- A fresh assistant that gets the start sentence builds a page that keeps every fact, as the [manual gate](../090-tests/README.md#manual-verification-gates) describes.
- Demo videos stay approved and uploaded via `node 040-scripts/120-demo-video/publish.mjs --yes` whenever visual behavior changes.

Next action: Run `npm run build`, upload `dist/index.html` to SharePoint and attach it in Confluence, and confirm that the diagram shows in both. Then open the [package page](https://www.npmjs.com/package/present-my-diagrams). If its Readme tab is empty, ask [npm support](https://www.npmjs.com/support) to rebuild it, citing [npm/cli#10570](https://github.com/npm/cli/issues/10570).
Blockers: The repository settings that protect `main`, enable private vulnerability reporting, and enable dependency alerts need the owner's approval. `/.well-known/security.txt` and the security policy link to private reporting. The README gate fails while the package page shows no README.
