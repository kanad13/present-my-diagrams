/**
 * Post-publish smoke check against the live `present-my-diagrams` package on npmjs.org.
 *
 * Architectural Purpose:
 *   Proves that a user with zero `.npmrc` config and zero tokens can run
 *   `present-my-diagrams@latest` from `https://registry.npmjs.org` with nothing
 *   installed first, read the steps, build a diagram, export a PDF, and open the
 *   page offline in Chromium. Also proves that the registry holds a provenance
 *   record for the version.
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

/** The smallest diagram with a line, so the live build also arranges and draws one. */
const SAMPLE = {
  id: '010-checkout',
  title: 'Checkout',
  direction: 'LR',
  initialView: 'overview',
  nodes: ['cart', 'pay'].map((id) => ({
    id,
    kind: 'baseCard',
    title: id,
    handles: [{ id: 'io', type: id === 'cart' ? 'source' : 'target', position: id === 'cart' ? 'right' : 'left', kind: 'base' }],
  })),
  edges: [{ id: 'cart-pay', kind: 'standard', source: 'cart', target: 'pay', sourceHandle: 'io', targetHandle: 'io' }],
};

/**
 * Runs the live published package as a new user does and verifies end-to-end use.
 *
 * @returns {Promise<{ spec: string, sizeBytes: number }>} The version tested and the page size.
 */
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

    // An empty cache and no user config make npx behave as on a computer that never ran the package.
    const env = {
      ...process.env,
      npm_config_cache: path.join(tmpDir, 'npm-cache'),
      npm_config_userconfig: path.join(tmpDir, 'no-npmrc'),
      npm_config_registry: 'https://registry.npmjs.org',
    };
    const project = path.join(tmpDir, 'project');
    fs.mkdirSync(project);
    const run = (...args) =>
      execFileSync('npx', ['-y', `${PKG.name}@latest`, ...args], { cwd: project, env, encoding: 'utf8' });

    assert.equal(run('--version').trim(), PKG.version, '"@latest" does not run the version of this repository.');
    assert.match(run(), /presentmydiagrams\//, 'The command without arguments does not print the steps.');

    const folder = path.join(project, 'presentmydiagrams');
    fs.mkdirSync(folder);
    fs.writeFileSync(path.join(folder, '010-checkout.json'), JSON.stringify(SAMPLE, null, 2));
    run('build');
    run('export-pdf', SAMPLE.id);
    assert.deepEqual(fs.readdirSync(project), ['presentmydiagrams'], 'The package wrote outside its folder.');

    const builtHtml = path.join(folder, 'index.html');
    assert.ok(fs.statSync(builtHtml).size > 100000, 'The live build wrote no complete page.');
    assert.ok(fs.statSync(path.join(folder, `${SAMPLE.id}.pdf`)).size > 1000, 'The live export wrote no PDF.');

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
      // The user's page holds the user's cards only, never an example.
      assert.equal(await page.locator('.react-flow__node').count(), SAMPLE.nodes.length);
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
  console.log(`Live npm smoke passed (${spec} -> presentmydiagrams/index.html ${(sizeBytes / 1024).toFixed(1)} kB).`);
}
