---
slug: enterprise
order: 8
title: Enterprise security and adoption | PresentMyDiagrams
description: What IT and security teams check before adopting PresentMyDiagrams, including network use, releases, licenses, data handling, and limits.
h1: Using PresentMyDiagrams at work
lead: The tool is free, runs on your own computers, and needs no account or vendor server. This page lists what to check before your organization adopts it.
---

## What runs where

| Step                      | Where it runs        | What it connects to                             |
| :------------------------ | :------------------- | :---------------------------------------------- |
| Install                   | Your computer        | The npm package registry or your company mirror |
| Edit with an AI assistant | Your AI assistant    | Whatever your AI provider uses                  |
| Arrange, check, and build | Your computer        | Nothing                                         |
| Export a PDF              | Your computer        | Nothing                                         |
| Read a diagram            | The reader's browser | Nothing, unless the reader selects a link       |

PresentMyDiagrams collects no usage data.

## The offline file blocks network requests

Each built `dist/index.html` carries a Content Security Policy. This is a rule that the reader's browser enforces:

- The page cannot fetch, load, or send data in the background.
- Only the code that the build put into the file can run.

Links in the **i** and **?** panels open a web page only when a reader selects them. To check this yourself, open the file, open your browser's developer tools, and watch the network list.

## What a shared file contains

- **Every diagram in the folder:**
  - Anyone with the file can read all boxes, detail panels, and slide notes.
  - Keep a separate folder for each audience.
- **Details about the tool:**
  - Its name, version, creator, and license texts.
  - The build adds no user name, computer name, or folder path.

## AI assistants and your data

You choose the AI assistant. It is not part of the package. A cloud assistant sends the code and text that it reads to its provider, so use one that your organization approves. You can also edit the diagram files by hand.

## How releases are made

- **Source:**
  - GitHub Actions publishes each version from the public source code, using [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/).
  - The release process stores no publishing password or token.
  - A maintainer approves each release.
  - Each version carries a provenance record that links it to the exact source code.
- **Checks before a release:**
  - Automated tests run on Linux, and an install test runs on Windows.
  - A known serious vulnerability in a dependency stops the release.
- **Install scripts:**
  - The package installs with `--ignore-scripts`.
  - The only dependency with an install script is `fsevents`, an optional file watcher on macOS.

Check the signatures of your installed copy:

```
npm audit signatures
```

## Licenses and parts list

PresentMyDiagrams uses the [MIT license](https://github.com/kanad13/present-my-diagrams/blob/main/LICENSE).

| Part                                 | What it holds                                             | Licenses                                                                |
| :----------------------------------- | :-------------------------------------------------------- | :---------------------------------------------------------------------- |
| The HTML file that readers open      | React, React Flow, parts of D3, Zustand, and Tailwind CSS | MIT, ISC, BSD-3-Clause                                                  |
| Build tools on the author's computer | Vite and related tools                                    | Mostly MIT, also ISC, BSD-3-Clause, Apache-2.0, BlueOak-1.0.0, and 0BSD |
| Build tool to check with legal       | `elkjs`, which arranges the boxes                         | EPL-2.0                                                                 |
| Build tool to check with legal       | `lightningcss`, which processes styles                    | MPL-2.0                                                                 |

The **i** panel shows every license text inside the file. List the parts of your installed copy in the CycloneDX format:

```
npm sbom --sbom-format cyclonedx
```

## What your computers need

- **To create diagrams:**
  - Node.js 22.12 or newer.
- **To read diagrams:**
  - A current browser. Automated tests cover the engines of Chrome and Safari.
  - Edge shares the Chrome engine but has no separate test. Firefox is not tested.
- **To export a PDF:**
  - The `playwright` package. It can use an installed Chrome or Edge when your network blocks its own browser download.

## Behind a firewall

- Point npm at your company mirror.
- Without a mirror, copy the installed `node_modules` folder from a connected computer with the same operating system and processor.
- Building and reading need no internet connection.

## Hosting and sharing

Send the file by email or chat, put it on a file share, or serve it from an intranet web server. SharePoint, Confluence, and some mail filters can download or block HTML files instead of showing them. Test your platform first.

## Limits to know before you adopt

- One person maintains the project. It has no support contract and no guaranteed response time.
- It has no security certification, independent security audit, or formal accessibility report.
- The viewer has no user accounts, access control, or activity log. Use the permissions of your file share and your Git history.
- The MIT license gives no warranty. You can stay on one version or maintain your own copy of the code.

## Report a security problem

Follow the [security policy](https://github.com/kanad13/present-my-diagrams/blob/main/.github/SECURITY.md), which explains how to report a problem privately.
