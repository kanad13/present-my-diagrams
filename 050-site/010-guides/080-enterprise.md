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
| Get the package (`npx`)   | Your computer        | The npm package registry or your company mirror |
| Edit with an AI assistant | Your AI assistant    | Whatever your AI provider uses                  |
| Arrange, check, and build | Your computer        | Nothing                                         |
| Export a PDF              | Your computer        | Nothing                                         |
| Read a diagram            | The reader's browser | Nothing, unless the reader selects a link       |

PresentMyDiagrams collects no usage data.

## The diagram file blocks outside requests

The build writes one HTML file, `presentmydiagrams/index.html`. This page calls it the diagram file. The file carries a Content Security Policy, a rule that the reader's browser enforces.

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

To check the signatures of the package, run these commands in an empty folder:

```
npm init -y
npm install present-my-diagrams
npm audit signatures
```

## Licenses and parts list

PresentMyDiagrams uses the [MIT license](https://github.com/kanad13/present-my-diagrams/blob/main/LICENSE).

| Part                                     | What it holds                                             | Licenses                                                                |
| :--------------------------------------- | :-------------------------------------------------------- | :---------------------------------------------------------------------- |
| The diagram file                         | React and its compiler runtime, React Flow, parts of D3, Zustand, Tailwind | MIT, ISC, BSD-3-Clause                                                  |
| Build tools on the computer that builds  | Vite, `playwright-core`, and related tools                | Mostly MIT, also ISC, BSD-3-Clause, Apache-2.0, BlueOak-1.0.0, and 0BSD |
| Build tool to check with your legal team | `elkjs`, which arranges the boxes                         | EPL-2.0 or GPL-3.0-or-later, at your choice. This project uses EPL-2.0. |
| Build tool to check with your legal team | `lightningcss`, which processes styles                    | MPL-2.0                                                                 |

The **i** panel in the diagram file shows the license text of each part inside the file.

To list all parts, run this command in the same folder. It writes a software parts list in the CycloneDX format.

```
npm sbom --sbom-format cyclonedx
```

## What your computers need

- **To create diagrams:**
  - Install Node.js 22.12 or newer.
  - Allow `npx` to get the package from npm or your mirror.
  - Allow the build to load native Node.js modules and to start a browser without a window.
  - The build uses your temp folder, and keeps pictures of each view there for its check.
  - The project does not test the pnpm or Yarn installers.
- **To read diagrams:**
  - Use a current browser.
  - Release tests run in Chromium, the open-source base of Chrome.
  - The maintainer also tests the Safari engine on a Mac.
  - No release test runs in Firefox or Edge.
- **For PDF files and the picture check:**
  - Both use a Chrome, Edge, or Chromium that is already on the computer.
  - They download no browser.

## Behind a firewall

- **Installing:**
  - Point npm at your company mirror.
  - Without a mirror, run `npm install present-my-diagrams` in a folder on a connected computer. Copy that folder.
  - That computer needs the same operating system and processor.
- **Working offline:**
  - In the copied folder, run `npx present-my-diagrams`, without `@latest`. Tell your assistant to do the same.
  - Reading a built page needs no internet connection.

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
  - To stay on one version, write its number in place of `latest`.
  - You can maintain your own copy of the code.

## Report a security problem

To report a problem privately, follow the [security policy](https://github.com/kanad13/present-my-diagrams/blob/main/.github/SECURITY.md).
