/**
 * Installs the CodeQL release that GitHub's code scanning runs, for `npm run check:codeql`.
 *
 * Architectural Purpose:
 *   A developer sees the same findings before a push as GitHub reports after it.
 *
 * Approach & Invariants:
 *   Pins the version and the SHA-256 of each archive, and unpacks nothing that differs.
 *   Installs into a cache in the home folder, so every checkout shares one copy. The
 *   package ships neither this script nor the check, so no user of the tool gets CodeQL.
 *   The CodeQL CLI is not open source. GitHub's terms allow it on an open-source codebase:
 *   https://github.com/github/codeql-cli-binaries/blob/main/LICENSE.md
 *
 * Usage: npm run setup:codeql
 */
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import zlib from 'node:zlib';
import { isCommand } from './060-project-files.mjs';

// The version that the code scanning analyses on GitHub name. Move it, and the digests, with theirs.
export const CODEQL_VERSION = '2.27.7';
// Each archive of the release, by platform, with the digest that GitHub publishes for it.
const ARCHIVES = {
  'darwin-arm64': ['osx64', '677e4202b73c68033e41a082757ece04de17be016910847b2e36a34725ab53b8'],
  'darwin-x64': ['osx64', '677e4202b73c68033e41a082757ece04de17be016910847b2e36a34725ab53b8'],
  'linux-x64': ['linux64', '929faa2683c903257ba137f4433611ba7780993fa323286173211949cf6cf29e'],
  'linux-arm64': ['linux-arm64', 'ddcd762cd3ca62255e8ebfe5e24e085e002c390642ea435df9e8d0bc9734e037'],
};
const HOME = path.join(os.homedir(), ".cache", "present-my-diagrams", `codeql-${CODEQL_VERSION}`);
export const CODEQL_BIN = path.join(HOME, 'codeql', 'codeql');

/** Downloads, verifies, and unpacks the CodeQL bundle, unless it is already there. */
async function setup() {
  if (fs.existsSync(CODEQL_BIN)) {
    console.log(`CodeQL ${CODEQL_VERSION} is already in ${HOME}.`);
    return;
  }
  const platform = `${process.platform}-${process.arch}`;
  if (!ARCHIVES[platform]) throw new Error(`No CodeQL bundle is pinned for ${platform}. Use macOS or Linux.`);
  if (!zlib.createZstdDecompress) throw new Error('Unpacking CodeQL needs Node.js 22.15 or newer.');
  const [name, digest] = ARCHIVES[platform];
  const url = `https://github.com/github/codeql-action/releases/download/codeql-bundle-v${CODEQL_VERSION}/codeql-bundle-${name}.tar.zst`;

  // Work beside the target and rename at the end, so a broken run never looks installed.
  const partial = `${HOME}.partial`;
  const archive = path.join(partial, 'bundle.tar.zst');
  fs.rmSync(partial, { recursive: true, force: true });
  fs.mkdirSync(partial, { recursive: true });
  try {
    console.log(`Downloading ${url}. It is about 900 MB.`);
    const response = await fetch(url);
    if (!response.ok) throw new Error(`The download failed with status ${response.status}.`);
    const hash = createHash('sha256');
    const hashed = new Transform({
      transform(chunk, encoding, done) {
        hash.update(chunk);
        done(null, chunk);
      },
    });
    await pipeline(Readable.fromWeb(response.body), hashed, fs.createWriteStream(archive));
    const actual = hash.digest('hex');
    if (actual !== digest) throw new Error(`The download has SHA-256 ${actual}, not the pinned ${digest}.`);

    console.log('The checksum matches. Unpacking.');
    const tar = spawn('tar', ['-xf', '-', '-C', partial], { stdio: ['pipe', 'inherit', 'inherit'] });
    const exit = new Promise((resolve, reject) => tar.on('error', reject).on('close', resolve));
    // The archive uses a longer window than the decompressor accepts by default.
    const unzstd = zlib.createZstdDecompress({ params: { [zlib.constants.ZSTD_d_windowLogMax]: 31 } });
    await pipeline(fs.createReadStream(archive), unzstd, tar.stdin);
    const code = await exit;
    if (code !== 0) throw new Error(`tar stopped with code ${code}.`);
    fs.rmSync(archive);
    fs.renameSync(partial, HOME);
  } finally {
    fs.rmSync(partial, { recursive: true, force: true });
  }
  console.log(`CodeQL ${CODEQL_VERSION} is ready in ${HOME}. Run: npm run check:codeql`);
}

if (isCommand(import.meta.url)) {
  setup().catch((err) => {
    console.error(`CodeQL setup failed: ${err.message}`);
    process.exit(1);
  });
}
