# Active Plan

Goal: Keep diagrams, templates, CLI packaging, docs, videos, and website synchronized around multilingual AI authoring, privacy/enterprise readiness, Git-native versioning, and offline HTML delivery.
Acceptance:

- Every new or changed diagram completes the [authoring workflow](../030-diagrams/AGENTS.md#deterministic-authoring-workflow), including its picture review.
- `npm run verify` exits 0 on a Mac, covering Chromium and WebKit.
- Demo videos stay approved and uploaded via `node 040-scripts/120-demo-video/publish.mjs --yes` whenever visual behavior changes.

Next action: Approve the staged `present-my-diagrams@1.0.1` release on `npmjs.com` (Staged Packages) with 2FA, revoke the temporary npm token and remove local `.env`, and switch Publishing access on `npmjs.com` to disallow bypass-2FA tokens.
Blockers: None.
