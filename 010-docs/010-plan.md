# Active Plan

Goal: A reader saves the current slide or diagram as PNG or SVG from **Settings**, and finds the PDF guide there, as [ADR-050](020-decisions.md#adr-050---local-playwright-checks-pdf-export-by-command-and-picture-export-in-the-viewer) describes. The owner reviews the branch `feat/viewer-export` before any release.
Acceptance:

- `npm run verify` exits 0 on a Mac, including the picture export check in Chromium and WebKit.
- The picture export check fails when the export code drops a part of the picture.
- Fresh small-model testers find **Settings**, pick the right item, and can say whether the file holds one slide or the whole diagram.
- The user guide, README, website pages, screenshots, and demo videos describe the export.
- The owner approves the built viewer, the local website, and the videos.

Next action: Release 2.3.0 from `feat/viewer-export`: confirm that the branch workflow passes, merge into `main`, push, approve the release, confirm that the workflows and npm are current, then run `npm run smoke:site` and `npm run smoke:package`.
Blockers: None.
