---
slug: security
order: 8.5
title: Security and testing | PresentMyDiagrams
description: How PresentMyDiagrams is secured and tested, including network attacks on the offline file, release safeguards, and the limits of that testing.
h1: How PresentMyDiagrams is secured and tested
lead: Automated tests attack the built diagram file and check the release setup on every change. This page says what they prove, and what they do not.
---

## The diagram file

Every built `dist/index.html` carries a Content Security Policy. This is a rule that the reader's browser enforces.

- **Network:**
  - The browser refuses the page's requests to other servers.
  - Pictures from the server that hosts the file are the one exception.
  - A link opens a web page only when a reader selects it.
- **Code:**
  - Only the code that the build put into the file can run.
- **Diagram text:**
  - Titles, notes, and labels show as plain text, also when they contain web page markup.

## The attacks that run on each change

| Attack                                                        | Required result                          |
| :------------------------------------------------------------ | :--------------------------------------- |
| Send data or load files from another server, in many ways     | The other server receives nothing        |
| Add new code to the open page                                 | The code does not run                    |
| Put markup into diagram titles, notes, and labels             | It shows as text                         |
| Open the file from a folder, a web server, or an inner frame  | The diagram shows                        |
| Build in a project that already uses other tool versions      | The build succeeds                       |
| Build, then compare the diagram folder and installed packages | No diagram file or package disappears    |
| Search the built file for the folders of the build computer   | No folder path appears                   |
| Run `pmd init` again on a folder with diagrams                | The command stops and changes no diagram |

The network attacks also run on a copy of the file without its policy. That copy must reach the other server. This proves that the attacks work when nothing blocks them.

## Releases and dependencies

- **Publishing:**
  - GitHub Actions publishes each version from the public source code with [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/).
  - The release process stores no publishing password or token.
  - A maintainer approves each release.
  - Each version carries a provenance record that links it to the exact source code.
- **Release pipeline:**
  - Each outside build step is fixed to one exact version of its code.
  - A known serious vulnerability in a dependency stops the release.
  - An install and build test runs on Windows and on the oldest supported Node.js.
- **Dependencies:**
  - The package installs with `--ignore-scripts`.
  - The only dependency with an install script is `fsevents`, an optional file watcher on macOS.
  - A new dependency with an unlisted license stops the tests.

Check the signatures of your installed copy:

```
npm audit signatures
```

## Check it yourself

1. Open a built `dist/index.html` in your browser.
2. Open the developer tools, and watch the network list while you use the diagrams.
3. To run the attacks, clone the [source code](https://github.com/kanad13/present-my-diagrams) and follow its README to run `npm run verify`.

## What this testing does not cover

- **No outside review:**
  - The maintainer wrote both the tool and its tests.
  - No independent security audit or certification exists.
- **Browsers:**
  - The release pipeline tests the engine of Chrome.
  - The maintainer also tests the engine of Safari on a Mac.
  - Firefox and Edge have no tests.
- **Package managers:**
  - Tests use npm. pnpm and Yarn are not tested.
- **Your AI assistant:**
  - It is not part of the package, and no test covers what it sends to its provider.

## Report a security problem

Follow the [security policy](https://github.com/kanad13/present-my-diagrams/blob/main/.github/SECURITY.md), which explains how to report a problem privately. Company teams can also read [Using PresentMyDiagrams at work](https://presentmydiagrams.com/enterprise/).
