/**
 * Packs `present-my-diagrams` into a real `.tgz`, installs it in an isolated
 * temporary folder, executes the full CLI workflow (including `--dir` from the repo
 * root, standalone consumer `AGENTS.md` integrity, and Playwright-missing `export-pdf`),
 * and opens the built HTML offline.
 *
 * Architectural Purpose:
 *   Catches missing `files` whitelist entries, broken `bin` wiring, hoisted `node_modules`
 *   bugs, leaked repo-internal links/commands in consumer templates, and unbundled runtime
 *   dependencies before publishing to npmjs.org.
 *
 * Approach & Invariants:
 *   Installs with `--ignore-scripts`, because company setups often forbid install
 *   scripts. Runs on Windows too, where `npm` and `pmd` are batch files that Node.js
 *   cannot start directly. `PMD_CHECK_ROOT` moves the consumer folder to another
 *   drive. Also proves that the built page's security policy stops requests.
 *
 * Usage: npm run check:package
 */
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { blockNetwork, launchChromium } from '../040-scripts/030-browser.mjs';
import { ROOT, isCommand } from '../040-scripts/060-project-files.mjs';

const PKG = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

/** Verifies every relative Markdown link inside a consumer AGENTS.md resolves inside its workspace. */
function assertLocalMarkdownLinks(filePath) {
  const dir = path.dirname(filePath);
  const content = fs.readFileSync(filePath, 'utf8');
  for (const match of content.matchAll(/\[[^\]]+\]\(([^)#]+)(?:#[^)]*)?\)/g)) {
    const target = match[1];
    if (/^[a-z][a-z0-9+.-]*:/i.test(target)) continue;
    assert.ok(fs.existsSync(path.resolve(dir, target)), `${filePath}: broken consumer link ${target}`);
  }
}

/** Runs npm through its JavaScript entry point, which works on every system. */
function runNpm(args, options) {
  const cli = process.env.npm_execpath;
  return cli ? execFileSync(process.execPath, [cli, ...args], options) : execFileSync('npm', args, options);
}

/**
 * Asks a loaded page to break its own security policy.
 *
 * @param {import('playwright').Page} page Built viewer.
 * @returns {Promise<{ fetched: boolean, injected: boolean, violations: string[] }>} What got through.
 */
function probeSecurityPolicy(page) {
  return page.evaluate(async () => {
    const violations = [];
    document.addEventListener('securitypolicyviolation', (event) => violations.push(event.effectiveDirective));
    const fetched = await fetch('https://example.com/probe').then(() => true, () => false);
    const script = document.createElement('script');
    script.textContent = 'window.__pmdInjected = true';
    document.body.append(script);
    // Violation events arrive after the current task.
    await new Promise((resolve) => setTimeout(resolve, 100));
    script.remove();
    return { fetched, injected: Boolean(window.__pmdInjected), violations: violations.sort() };
  });
}

/** Runs the end-to-end tarball packaging, install, CLI, and browser smoke check. */
export async function runPackageCheck() {
  const tmpDir = fs.mkdtempSync(path.join(process.env.PMD_CHECK_ROOT || os.tmpdir(), 'pmd-pkg-check-'));
  try {
    const packed = runNpm(['pack', '--pack-destination', tmpDir, '--json'], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    const [{ filename }] = JSON.parse(packed);
    const tarball = path.join(tmpDir, filename);
    assert.ok(fs.existsSync(tarball), `Missing packed tarball: ${tarball}`);

    const consumerDir = path.join(tmpDir, 'consumer');
    fs.mkdirSync(consumerDir);
    fs.writeFileSync(path.join(consumerDir, 'package.json'), JSON.stringify({ name: 'pmd-smoke-consumer', private: true }));

    runNpm(['install', '--prefer-offline', '--ignore-scripts', '--no-audit', '--no-fund', tarball], {
      cwd: consumerDir,
      stdio: 'pipe',
    });

    const pmdBin = path.join(consumerDir, 'node_modules', '.bin', 'pmd');
    assert.ok(fs.existsSync(pmdBin), 'Installed package is missing the pmd binary.');

    // Windows needs the batch shim to exist, but runs the script behind it here.
    const isWindows = process.platform === 'win32';
    if (isWindows) assert.ok(fs.existsSync(`${pmdBin}.cmd`), 'Installed package is missing pmd.cmd.');
    const cli = path.join(consumerDir, 'node_modules', PKG.name, '040-scripts', '110-cli.mjs');
    const [command, prefix] = isWindows ? [process.execPath, [cli]] : [pmdBin, []];
    const pmd = (args, options) => execFileSync(command, [...prefix, ...args], { cwd: consumerDir, ...options });

    const version = pmd(['--version'], { encoding: 'utf8' }).trim();
    assert.equal(version, PKG.version, `pmd --version returned ${version}, expected ${PKG.version}`);

    const help = pmd(['--help'], { encoding: 'utf8' });
    for (const cmd of ['init', 'layout', 'check', 'build', 'export-pdf', '--dir']) {
      assert.ok(help.includes(cmd), `pmd --help missing "${cmd}"`);
    }

    // Exercise `--dir` directly from the consumer repo root without changing directories.
    const workspaceDir = path.join(consumerDir, 'my-diagrams');
    pmd(['init', './my-diagrams'], { stdio: 'pipe' });
    assert.ok(fs.existsSync(path.join(workspaceDir, '030-diagrams', '020-start-here-hub.json')));

    const consumerAgentsPath = path.join(workspaceDir, '030-diagrams', 'AGENTS.md');
    const consumerAgents = fs.readFileSync(consumerAgentsPath, 'utf8');
    assertLocalMarkdownLinks(consumerAgentsPath);
    for (const forbidden of ['npm run layout', 'npm run verify', 'npm run export:pdf', '../010-docs', '../020-app']) {
      assert.ok(!consumerAgents.includes(forbidden), `Consumer AGENTS.md leaked repo-internal reference "${forbidden}"`);
    }

    pmd(['layout', '--dir', './my-diagrams'], { stdio: 'pipe' });
    pmd(['check', '--dir', './my-diagrams'], { stdio: 'pipe' });
    pmd(['build', '--dir', './my-diagrams'], { stdio: 'pipe' });

    const builtHtml = path.join(workspaceDir, 'dist', 'index.html');
    assert.ok(fs.existsSync(builtHtml) && fs.statSync(builtHtml).size > 100000, 'pmd build did not produce dist/index.html');

    // Without Playwright installed in the consumer repo, export-pdf must fail cleanly with install guidance
    // rather than checking node_modules for dist/index.html or crashing with ERR_MODULE_NOT_FOUND.
    const pdfAttempt = spawnSync(command, [...prefix, 'export-pdf', '020-start-here-hub', '--dir', './my-diagrams'], {
      cwd: consumerDir,
      encoding: 'utf8',
    });
    assert.notEqual(pdfAttempt.status, 0, 'export-pdf should fail cleanly when Playwright is missing');
    const pdfOutput = `${pdfAttempt.stdout}\n${pdfAttempt.stderr}`;
    assert.ok(
      pdfOutput.includes('npm install -D playwright'),
      `export-pdf did not print Playwright install guidance:\n${pdfOutput}`
    );
    assert.ok(
      !pdfOutput.includes('ERR_MODULE_NOT_FOUND'),
      `export-pdf leaked raw ERR_MODULE_NOT_FOUND stack trace:\n${pdfOutput}`
    );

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
      assert.deepEqual(errors, [], errors.join('\n'));
      // The probe runs last, because each blocked attempt writes a console error.
      const probe = await probeSecurityPolicy(page);
      assert.deepEqual(
        probe,
        { fetched: false, injected: false, violations: ['connect-src', 'script-src-elem'] },
        'The security policy in dist/index.html let a request or an injected script through.'
      );
      errors.length = 0;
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
