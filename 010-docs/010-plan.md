# Active Plan

Goal: Keep diagrams, templates, CLI packaging, docs, videos, and website synchronized around multilingual AI authoring, privacy/enterprise readiness, Git-native versioning, and offline HTML delivery.
Acceptance:

- Every new or changed diagram completes the [authoring workflow](../030-diagrams/AGENTS.md#deterministic-authoring-workflow), including its picture review.
- `npm run verify` exits 0 on a Mac, covering Chromium and WebKit.
- Demo videos stay approved and uploaded via `node 040-scripts/120-demo-video/publish.mjs --yes` whenever visual behavior changes.

Next action: Review the `security-and-enterprise-hardening` branch with `npm run build:site && npm run preview:site`, push it, and confirm that both `package-platforms` jobs pass. Then merge into `main`, approve the `publish-package` job for version 1.1.0 in GitHub Environment `kanad13`, then run `npm run smoke:package` and `npm run smoke:site` and pass the [manual gates](../090-tests/README.md#manual-verification-gates).
Blockers: The repository settings that protect `main`, enable private vulnerability reporting, and enable dependency alerts need the owner's approval. `/.well-known/security.txt` and the security policy link to private reporting. The README on the npm page needs a support request from the owner to npm.
