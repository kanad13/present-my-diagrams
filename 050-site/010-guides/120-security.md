---
slug: security
order: 8.5
title: Security and testing | PresentMyDiagrams
description: See the protections in PresentMyDiagrams, the automated attacks that test them, the release safeguards, and the limits of that testing.
h1: Security and testing
lead: Automated tests attack the diagram file and check the release setup on every change. This page lists what the tests prove and what they leave out.
---

## The diagram file

The build writes one HTML file, `presentmydiagrams/index.html`. This page calls it the diagram file. The file carries a Content Security Policy, which is a rule that the reader's browser enforces.

- **Network:**
  - The browser refuses the file's background requests to other servers.
  - The rule still allows pictures from the server that hosts the file.
  - A link opens a web page only when a reader selects it.
  - The browser that checks pictures and exports PDF files reaches no server.
- **Code:**
  - Only code that the build puts into the file can run.
- **Diagram text:**
  - Titles, notes, and labels show as plain text.
  - Web page markup in that text does not run.
- **Saved pictures:**
  - The reader's browser makes each PNG and SVG file. No server takes part.
  - An SVG file holds shapes and text, with no script, link, or embedded page.
  - The file holds the text that the slide or diagram shows. Treat it like a screenshot when you share it.

## The attacks that run on each change

| Attack                                                       | Required result                                |
| :----------------------------------------------------------- | :--------------------------------------------- |
| Send data or load files from another server, in many ways    | The other server receives nothing              |
| Add new code to the open page                                | The code does not run                          |
| Reach a server from the picture check and PDF browser        | The server receives nothing                    |
| Put web page markup into the diagram text                    | The markup shows as text                       |
| Put web page markup into a card, then save an SVG picture    | The file keeps it as text and stays valid      |
| Open the file from a folder, a web server, or an inner frame | The diagram shows                              |
| Build in a project that holds an older Vite and React        | The build succeeds                             |
| Build, then compare the installed packages                   | No package disappears                          |
| Search the built file for the folders of the build computer  | No folder path appears                         |
| Build a second time                                          | No file changes                                |
| Build where another tool already has a page                  | The command stops and keeps that page          |
| Build with a broken diagram file                             | The command stops and keeps the old page       |
| List the project folder after a build                        | Only the diagram folder has new files          |

Each network attack also runs against a copy of the file with no policy. There, at least ten of the attacks must reach the other server. This result shows that the policy causes the silence.

## Releases and dependencies

- **Publishing:**
  - GitHub Actions publishes each version from the public source code with [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/).
  - The release process stores no npm password or token.
  - The website upload uses one stored token for the hosting service, Cloudflare.
  - A maintainer approves each release.
  - For a new version, the website goes live only after the package release.
  - Each version carries a provenance record.
  - That record is a signed statement of the source code and build behind the version.
- **Release pipeline:**
  - Each GitHub Action is pinned to one commit.
  - A high or critical known flaw in a dependency stops the release.
  - The tests install and build the package on Windows before a release.
  - The tests repeat this on Linux with the oldest supported Node.js.
- **Dependencies:**
  - A dependency is a package that this package needs.
  - The package works when installed with `--ignore-scripts`, which skips install scripts.
  - Users receive one dependency with an install script, `fsevents`.
  - `fsevents` is an optional file watcher on macOS.
  - A new dependency with a license outside the allowed list and its named exceptions stops the tests.

To check the signatures of the package, run these commands in an empty folder:

```
npm init -y
npm install present-my-diagrams
npm audit signatures
```

## Check it yourself

1. Open a built diagram file in your browser.
2. Open the developer tools.
3. Watch the network list while you use the diagrams.
4. To run the attacks, get the source code from GitHub.
5. Follow its README file to run `npm run verify`.

## What this testing does not cover

- **No outside review:**
  - The maintainer wrote both the tool and its tests.
  - No independent security audit or certification exists.
- **Browsers:**
  - Release tests run in Chromium, the open-source base of Chrome.
  - The maintainer also tests the Safari engine on a Mac.
  - No release test runs in Firefox or Edge.
- **Package managers:**
  - The tests use npm.
  - The tests do not cover pnpm or Yarn.

## Report a security problem

To report a problem privately, follow the [security policy](https://github.com/kanad13/present-my-diagrams/blob/main/.github/SECURITY.md). Enterprise teams can also read **Using PresentMyDiagrams in an enterprise**, under Guides.
