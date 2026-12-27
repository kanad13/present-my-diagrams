# Active Plan

Goal: Keep diagrams, templates, CLI packaging, docs, videos, and website synchronized around multilingual AI authoring, privacy/enterprise readiness, Git-native versioning, and offline HTML delivery.
Acceptance:

- Every new or changed diagram completes the [authoring workflow](../030-diagrams/AGENTS.md#deterministic-authoring-workflow), including its picture review.
- `npm run verify` exits 0 on a Mac, covering Chromium and WebKit.
- Demo videos stay approved and uploaded via `node 040-scripts/120-demo-video/publish.mjs --yes` whenever visual behavior changes.

Next action: Bump `package.json` when shipping the next release, push `main`, approve the `publish-package` job in GitHub Environment `kanad13`, and run `npm run smoke:package`.
Blockers: None.
