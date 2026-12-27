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
| Export a PDF              | Your computer        | Nothing, after a one-time browser download      |
| Read a diagram            | The reader's browser | Nothing, unless the reader selects a link       |

PresentMyDiagrams collects no usage data.

## The diagram file blocks outside requests

The build writes one HTML file, `dist/index.html`. This page calls it the diagram file. The file carries a rule that the reader's browser enforces.

- **What the rule stops:**
  - The file cannot contact other servers in the background.
  - Only the file's own code can run.

The guide **Security and testing**, under More guides, lists the tests and their limits.

## What a shared file contains

- **Every diagram in the folder:**
  - Anyone with the file can read all boxes, detail panels, and slide notes.
  - Keep a separate folder for each audience.
- **Details about the tool:**
  - The file names the tool, its version, and its creator.
  - The file holds the license texts.
- **Nothing about your computer:**
  - The build adds no user name, computer name, or folder path of yours.

## AI assistants and your data

You choose the AI assistant, and it is not part of the package. A cloud assistant sends the text that it reads to its provider. Use an assistant that your organization approves. You can also edit the diagram files by hand.

## How releases work

A maintainer approves each release. GitHub Actions publishes it with a provenance record. That record is a signed statement of the source code and build behind the package. The release process stores no npm password or token.

To check the signatures of your installed copy, run this command:

```
npm audit signatures
```

## Licenses and parts list

PresentMyDiagrams uses the [MIT license](https://github.com/kanad13/present-my-diagrams/blob/main/LICENSE).

| Part                                     | What it holds                                             | Licenses                                                                |
| :--------------------------------------- | :-------------------------------------------------------- | :---------------------------------------------------------------------- |
| The diagram file                         | React, React Flow, parts of D3, Zustand, and Tailwind CSS | MIT, ISC, BSD-3-Clause                                                  |
| Build tools on the computer that builds  | Vite and related tools                                    | Mostly MIT, also ISC, BSD-3-Clause, Apache-2.0, BlueOak-1.0.0, and 0BSD |
| Build tool to check with your legal team | `elkjs`, which arranges the boxes                         | EPL-2.0                                                                 |
| Build tool to check with your legal team | `lightningcss`, which processes styles                    | MPL-2.0                                                                 |

The **i** panel in the diagram file shows every license text.

To list the parts of your installed copy, run this command. It writes a software parts list in the CycloneDX format. Your `package.json` file needs a `version` field first.

```
npm sbom --sbom-format cyclonedx
```

## What your computers need

- **To create diagrams:**
  - Install Node.js 22.12 or newer.
  - Install the package with npm.
  - The project does not test the pnpm or Yarn installers.
- **To read diagrams:**
  - Use a current browser.
  - Release tests run in Chromium, the open-source base of Chrome.
  - The maintainer also tests the Safari engine on a Mac.
  - No release test runs in Firefox or Edge.
- **To export a PDF:**
  - Add the `playwright` package.
  - Playwright downloads a browser from its own server.
  - Playwright can use an installed Chrome or Edge when your network blocks that download.

## Behind a firewall

- **Installing:**
  - Point npm at your company mirror.
  - Without a mirror, copy the installed `node_modules` folder from a connected computer.
  - That computer needs the same operating system and processor.
- **Working offline:**
  - Building and reading need no internet connection.

## Hosting and sharing

Send the file by email or chat, or put it on a file share. You can also upload it to SharePoint, attach it in Confluence, or serve it from an intranet web server. Some mail filters block HTML attachments, so share a link there instead.

## Limits to know before you adopt

- **Support:**
  - One person maintains the project.
  - It has no support contract.
  - It has no guaranteed response time.
- **Assurance:**
  - It has no security certification, independent security audit, or formal accessibility report.
  - The MIT license gives no warranty.
- **Access control:**
  - The viewer has no user accounts, access control, or activity log.
  - Use the permissions of your file share and your Git history.
- **Continuity:**
  - You can stay on one version.
  - You can maintain your own copy of the code.

## Report a security problem

To report a problem privately, follow the [security policy](https://github.com/kanad13/present-my-diagrams/blob/main/.github/SECURITY.md).
