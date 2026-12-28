# Security Policy

## Report a Vulnerability

Use [private vulnerability reporting](https://github.com/kanad13/present-my-diagrams/security/advisories/new). Do not open a public issue for a security problem.

Include the version that the page shows under its **i** button, the steps that show the problem, and the effect.

One person maintains this project in their spare time. The maintainer answers reports when possible and promises no response time.

## Supported Versions

Only the latest version of [`present-my-diagrams` on npm](https://www.npmjs.com/package/present-my-diagrams) receives security fixes. The website runs the latest commit on `main` that passes every test job. A commit with a new version waits for the package release.

## Scope

- **In scope:**
  - The `present-my-diagrams` command and the files in the npm package.
  - The viewer inside the built page, including its Content Security Policy.
  - The website `presentmydiagrams.com`.
  - The workflow in this repository that releases and deploys.
- **Out of scope:**
  - The AI assistant that you use to edit diagrams.
  - Anything that needs prior write access to the computer or repository that runs the build.

Report problems with an AI assistant to its provider.

## Security Posture

Each protection has an automated check. The check fails when the protection breaks.

| Protection                                                       | Check                                                         |
| :--------------------------------------------------------------- | :------------------------------------------------------------ |
| The built page refuses background requests to other servers.     | [140-security-check.mjs](../090-tests/140-security-check.mjs) |
| Code added to the open page does not run.                        | [140-security-check.mjs](../090-tests/140-security-check.mjs) |
| Markup in a diagram shows as text.                               | [140-security-check.mjs](../090-tests/140-security-check.mjs) |
| Viewer source holds no call that turns text into code or markup. | [140-security-check.mjs](../090-tests/140-security-check.mjs) |
| Viewer source holds no common call that sends data.              | [140-security-check.mjs](../090-tests/140-security-check.mjs) |
| Tracked files hold no token or private key of a known format.    | [140-security-check.mjs](../090-tests/140-security-check.mjs) |
| Workflows pin each action to a commit and store no npm token.    | [140-security-check.mjs](../090-tests/140-security-check.mjs) |
| A release waits for the audit and for every platform test.       | [140-security-check.mjs](../090-tests/140-security-check.mjs) |
| Each dependency license is allowed or a named exception.         | [140-security-check.mjs](../090-tests/140-security-check.mjs) |
| Users receive no install script except `fsevents`.               | [120-package-check.mjs](../090-tests/120-package-check.mjs)   |
| The package itself runs no script during installation.           | [140-security-check.mjs](../090-tests/140-security-check.mjs) |
| `build` keeps the user's diagrams and packages.                  | [120-package-check.mjs](../090-tests/120-package-check.mjs)   |
| `build` writes no local folder into the page.                    | [120-package-check.mjs](../090-tests/120-package-check.mjs)   |
| `build` replaces only a page that it built.                      | [120-package-check.mjs](../090-tests/120-package-check.mjs)   |
| In your project, `build` writes only in `presentmydiagrams/`.    | [120-package-check.mjs](../090-tests/120-package-check.mjs)   |

`build` also writes temporary files and pictures of each view in your computer's temp folder.

The [verify workflow](workflows/verify.yml) runs these checks on each push and pull request. [Security and testing](https://presentmydiagrams.com/security/) explains the checks in plain words, with their limits.

## Verify a Release

GitHub Actions publishes each version through [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/). Each version carries a provenance attestation that names the source commit. A maintainer approves each release.

To check the signatures and attestations of your installed packages, run this command:

```bash
npm audit signatures
```
