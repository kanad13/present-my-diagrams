/**
 * Post-publish smoke check against the live `present-my-diagrams` package on npmjs.org.
 *
 * Architectural Purpose:
 *   Proves that a real user with zero `.npmrc` config and zero tokens can install
 *   `present-my-diagrams` from `https://registry.npmjs.org`, scaffold a workspace,
 *   lay out, validate, build, and open `dist/index.html` offline in Chromium.
 *   Also proves that the registry holds a provenance record for the version.
 *
 * Approach & Invariants:
 *   Excluded from offline `npm run verify`. Uses a temporary directory and passes
 *   `--registry=https://registry.npmjs.org` explicitly so local `.npmrc` overrides
 *   never mask missing public access.
 *
 * Usage: npm run smoke:package
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { blockNetwork, launchChromium } from '../040-scripts/030-browser.mjs';
import { ROOT, isCommand } from '../040-scripts/060-project-files.mjs';

const PKG = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const SPEC = `${PKG.name}@${PKG.version}`;

/** Installs the live published package into an isolated temp folder and verifies end-to-end use. */
export async function runPackageSmoke() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pmd-live-npm-'));
  try {
    // The security page promises this record for every version.
    const predicate = execFileSync(
      'npm',
      ['view', SPEC, 'dist.attestations.provenance.predicateType', '--registry=https://registry.npmjs.org'],
      { encoding: 'utf8' }
    ).trim();
    assert.match(predicate, /^https:\/\/slsa\.dev\/provenance\//, `${SPEC} has no provenance record on the registry.`);

    fs.writeFileSync(path.join(tmpDir, 'package.json'), JSON.stringify({ name: 'pmd-live-smoke', private: true }));
    execFileSync(
      'npm',
      ['install', '-D', '--no-audit', '--no-fund', '--registry=https://registry.npmjs.org', SPEC],
      { cwd: tmpDir, stdio: 'inherit' }
    );

    const pmdBin = path.join(tmpDir, 'node_modules', '.bin', 'pmd');
    assert.ok(fs.existsSync(pmdBin), 'Live npm package is missing the pmd binary.');

    const installedVersion = execFileSync(pmdBin, ['--version'], { cwd: tmpDir, encoding: 'utf8' }).trim();
    assert.equal(installedVersion, PKG.version, `pmd --version returned ${installedVersion}, expected ${PKG.version}`);

    execFileSync(pmdBin, ['init', './diagrams'], { cwd: tmpDir, stdio: 'pipe' });
    execFileSync(pmdBin, ['layout', '--dir', './diagrams'], { cwd: tmpDir, stdio: 'pipe' });
    execFileSync(pmdBin, ['check', '--dir', './diagrams'], { cwd: tmpDir, stdio: 'pipe' });
    execFileSync(pmdBin, ['build', '--dir', './diagrams'], { cwd: tmpDir, stdio: 'pipe' });

    const builtHtml = path.join(tmpDir, 'diagrams', 'dist', 'index.html');
    assert.ok(fs.existsSync(builtHtml) && fs.statSync(builtHtml).size > 100000, 'Live pmd build did not produce dist/index.html');

    const browser = await launchChromium();
    const errors = [];
    try {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
      await blockNetwork(ctx);
      const page = await ctx.newPage();
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(`console error: ${msg.text()}`);
      });
      page.on('pageerror', (err) => errors.push(`page error: ${err.message}`));
      await page.goto(pathToFileURL(builtHtml).toString(), { waitUntil: 'load' });
      await page.locator('.react-flow__node').first().waitFor({ timeout: 10000 });
      assert.equal(await page.title(), 'PresentMyDiagrams');
      assert.ok((await page.locator('.react-flow__node').count()) >= 10, 'Hub Slide 1 rendered fewer than 10 cards');
      await ctx.close();
    } finally {
      await browser.close();
    }
    assert.deepEqual(errors, [], errors.join('\n'));
    return { spec: SPEC, sizeBytes: fs.statSync(builtHtml).size };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

if (isCommand(import.meta.url)) {
  const { spec, sizeBytes } = await runPackageSmoke();
  console.log(`Live npm smoke passed (${spec} -> diagrams/dist/index.html ${(sizeBytes / 1024).toFixed(1)} kB).`);
}
