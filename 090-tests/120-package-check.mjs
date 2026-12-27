/**
 * Packs `@kanad13/present-my-diagrams` into a real `.tgz`, installs it in an isolated
 * temporary folder, executes the full CLI workflow, and opens the built HTML offline.
 *
 * Architectural Purpose:
 *   Catches missing `files` whitelist entries, broken `bin` wiring, hoisted `node_modules`
 *   bugs, and unbundled runtime dependencies before publishing to GitHub Packages.
 *
 * Usage: npm run check:package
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

/** Runs the end-to-end tarball packaging, install, CLI, and browser smoke check. */
export async function runPackageCheck() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pmd-pkg-check-'));
  try {
    const packed = execFileSync('npm', ['pack', '--pack-destination', tmpDir, '--json'], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    const [{ filename }] = JSON.parse(packed);
    const tarball = path.join(tmpDir, filename);
    assert.ok(fs.existsSync(tarball), `Missing packed tarball: ${tarball}`);

    const consumerDir = path.join(tmpDir, 'consumer');
    fs.mkdirSync(consumerDir);
    fs.writeFileSync(path.join(consumerDir, 'package.json'), JSON.stringify({ name: 'pmd-smoke-consumer', private: true }));

    execFileSync('npm', ['install', '--prefer-offline', '--no-audit', '--no-fund', tarball], {
      cwd: consumerDir,
      stdio: 'pipe',
    });

    const pmdBin = path.join(consumerDir, 'node_modules', '.bin', 'pmd');
    assert.ok(fs.existsSync(pmdBin), 'Installed package is missing the pmd binary.');

    const version = execFileSync(pmdBin, ['--version'], { cwd: consumerDir, encoding: 'utf8' }).trim();
    assert.equal(version, PKG.version, `pmd --version returned ${version}, expected ${PKG.version}`);

    const help = execFileSync(pmdBin, ['--help'], { cwd: consumerDir, encoding: 'utf8' });
    for (const cmd of ['init', 'layout', 'check', 'build', 'export-pdf']) {
      assert.ok(help.includes(cmd), `pmd --help missing command "${cmd}"`);
    }

    const workspaceDir = path.join(consumerDir, 'my-diagrams');
    execFileSync(pmdBin, ['init', workspaceDir], { cwd: consumerDir, stdio: 'pipe' });
    assert.ok(fs.existsSync(path.join(workspaceDir, '030-diagrams', '020-start-here-hub.json')));

    execFileSync(pmdBin, ['layout'], { cwd: workspaceDir, stdio: 'pipe' });
    execFileSync(pmdBin, ['check'], { cwd: workspaceDir, stdio: 'pipe' });
    execFileSync(pmdBin, ['build'], { cwd: workspaceDir, stdio: 'pipe' });

    const builtHtml = path.join(workspaceDir, 'dist', 'index.html');
    assert.ok(fs.existsSync(builtHtml) && fs.statSync(builtHtml).size > 100000, 'pmd build did not produce dist/index.html');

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
    return { filename, sizeBytes: fs.statSync(builtHtml).size };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

if (isCommand(import.meta.url)) {
  const { filename, sizeBytes } = await runPackageCheck();
  console.log(`Package check passed (${filename} -> dist/index.html ${(sizeBytes / 1024).toFixed(1)} kB).`);
}
