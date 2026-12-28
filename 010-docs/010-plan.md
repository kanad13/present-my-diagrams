# Active Plan

Goal: Keep the examples, command line, drawing rules, docs, videos, and website consistent around one start sentence, privacy, Git-native versioning, and offline HTML delivery.
Acceptance:

- Every new or changed diagram completes the [authoring workflow](../030-diagrams/AGENTS.md#authoring-workflow-in-this-repository), including its picture review.
- `npm run verify` exits 0 on a Mac, covering Chromium and WebKit.
- A fresh assistant that gets the start sentence builds a page that keeps every fact, as the [manual gate](../090-tests/README.md#manual-verification-gates) describes.
- Demo videos stay approved and uploaded via `node 040-scripts/120-demo-video/publish.mjs --yes` whenever visual behavior changes.

Next action: Ask the owner whether to turn on dependency alerts. On a yes, run `gh api -X PUT repos/kanad13/present-my-diagrams/vulnerability-alerts`.
Blockers: Enabling dependency alerts for the repository needs the owner's approval.
