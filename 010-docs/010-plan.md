# Active Plan

Goal: Keep diagrams, templates, CLI packaging, docs, videos, and website synchronized around one-sentence AI authoring, privacy/enterprise readiness, Git-native versioning, and offline HTML delivery.
Acceptance:

- Every new or changed diagram completes the [authoring workflow](../030-diagrams/AGENTS.md#deterministic-authoring-workflow), including its picture review.
- `npm run verify` exits 0 on a Mac, covering Chromium and WebKit.
- Demo videos stay approved and uploaded via `node 040-scripts/120-demo-video/publish.mjs --yes` whenever visual behavior changes.

Next action: Run `npm run build`, upload `dist/index.html` to SharePoint and attach it in Confluence, and confirm that the diagram shows in both. Then open the [package page](https://www.npmjs.com/package/present-my-diagrams). If its Readme tab is empty, ask [npm support](https://www.npmjs.com/support) to rebuild it, citing [npm/cli#10570](https://github.com/npm/cli/issues/10570).
Blockers: The repository settings that protect `main`, enable private vulnerability reporting, and enable dependency alerts need the owner's approval. `/.well-known/security.txt` and the security policy link to private reporting. The README gate fails while the package page shows no README.
