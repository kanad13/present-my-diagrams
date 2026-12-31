# Active Plan

Goal: Keep the examples, command line, drawing rules, docs, videos, and website consistent around one start sentence, privacy, Git-native versioning, and offline HTML delivery.
Acceptance:

- Every new or changed diagram completes the [authoring workflow](../030-diagrams/AGENTS.md#authoring-workflow-in-this-repository), including its picture review.
- `npm run verify` exits 0 on a Mac, covering Chromium and WebKit.
- A fresh assistant that gets the start sentence builds a page that keeps every fact, as the [manual gate](../090-tests/README.md#manual-verification-gates) describes.
- No published npm version lacks a provenance record.
- Every command that the tool prints for a follow-up names the running version.
- The picture check and PDF export browsers reach no server.
- Demo videos stay approved and uploaded via `node 040-scripts/120-demo-video/publish.mjs --yes` whenever visual behavior changes.

Next action: Run `gh api 'repos/kanad13/present-my-diagrams/code-scanning/alerts?state=open'` and `gh pr list --state open`. Fix or dismiss each alert that the first command lists, as [ADR-160](020-decisions.md#adr-160---security-and-supply-chain-posture) describes, and review each Dependabot pull request. Run `npm run check:codeql` before a push that changes code.
Blockers: None.
