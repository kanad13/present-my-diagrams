# Security Policy

## Report a Vulnerability

Use [private vulnerability reporting](https://github.com/kanad13/present-my-diagrams/security/advisories/new). Do not open a public issue for a security problem.

Include the version (`npx pmd --version`), the steps that show the problem, and the effect.

One person maintains this project in their spare time. Reports get a best-effort response, with no guaranteed response time.

## Supported Versions

Only the latest version of [`present-my-diagrams` on npm](https://www.npmjs.com/package/present-my-diagrams) receives security fixes. The website always runs the latest commit on `main`.

## Scope

In scope:

- The `pmd` command-line tool and the files in the npm package.
- The viewer inside `dist/index.html`, including its Content Security Policy.
- The website `presentmydiagrams.com`.
- The release and deployment workflow in this repository.

Out of scope:

- The AI assistant that you use to edit diagrams. Report its problems to its provider.
- Anything that needs prior write access to the computer or repository that runs the build.

## Verify a Release

GitHub Actions publishes each version through [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/), with a provenance attestation that names the source commit. A maintainer approves each release.

Check the signatures and attestations of your installed packages:

```bash
npm audit signatures
```
