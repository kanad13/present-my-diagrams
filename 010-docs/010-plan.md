# Active Plan

Goal: Keep diagrams, templates, CLI packaging, docs, videos, and website synchronized around multilingual AI authoring, privacy/enterprise readiness, Git-native versioning, and offline HTML delivery.
Acceptance:

- Every new or changed diagram completes the [authoring workflow](../030-diagrams/AGENTS.md#deterministic-authoring-workflow), including its picture review.
- `npm run verify` exits 0 on a Mac, covering Chromium and WebKit.
- Demo videos stay approved and uploaded via `node 040-scripts/120-demo-video/publish.mjs --yes` whenever visual behavior changes.

Next action: Check https://www.npmjs.com/package/present-my-diagrams to confirm whether 1.0.1 displays the README, switch npmjs Publishing access to disallow bypass-2FA tokens, and decide whether to keep stage-only OIDC or switch Trusted Publishing to direct npm publish with a GitHub Environment kanad13 reviewer.
Blockers: None.
