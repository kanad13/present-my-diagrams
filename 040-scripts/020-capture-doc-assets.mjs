/**
 * Captures the screenshots in `010-docs/010-assets/` from `dist/index.html`.
 *
 * Architectural Purpose:
 *   Keeps every picture in the docs equal to the delivered file, because the
 *   pictures come from that file and not from a development server.
 *
 * Approach & Invariants:
 *   Captures with `reducedMotion: 'no-preference'` and freezes CSS animations via
 *   an injected style tag, so screenshots stay deterministic without turning the
 *   motion button in Settings into an amber `Resume Motion` alert. Each picture starts
 *   from a fresh page, so no picture depends on the one before. Files are replaced
 *   together after every capture succeeds. A list of source fingerprints goes beside
 *   the pictures, so `080-docs-check.mjs` can tell when the viewer changed after
 *   the last capture.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { blockNetwork, launchChromium } from './030-browser.mjs';
import { MADE_WITH, TOOL_VERSION } from './040-credits.mjs';
import { DIST_HTML, ROOT, assertFreshBuild, isCommand, listDiagramIds } from './060-project-files.mjs';

const ASSETS_DIR = path.join(ROOT, '010-docs', '010-assets');
/** Names every source of the pictures and its fingerprint at the last capture. */
export const SOURCES_FILE = '130-captured-from.json';

const fit = (page) => page.locator('select[aria-label="Zoom preset"]').selectOption('fit');

/** One entry per picture: file name, start address, optional colorScheme, and preparation steps. */
export const SHOTS = [
  { file: '010-start-here-slide.png', address: '020-start-here-hub/slide/1' },
  { file: '020-start-here-overview.png', address: '020-start-here-hub/overview' },
  {
    file: '030-interactive-drawer.png',
    address: '040-multi-az-vpc/overview',
    prepare: async (page) => {
      await page.locator('[data-pmd-edge-button="e-alb-az2"]').click();
      await page.locator('[data-pmd-detail-drawer="true"]').waitFor();
      await page.waitForTimeout(300);
      await fit(page);
    },
  },
  {
    file: '040-edit-layout-and-search.png',
    address: '040-multi-az-vpc/overview',
    prepare: async (page) => {
      await page.locator('[data-pmd-settings="true"]').click();
      await page.locator('[data-pmd-edit-layout]').click();
      await page.locator('aside[aria-label="Edit Layout panel"]').waitFor();
      await page.waitForTimeout(300);
      await fit(page);
      await page.locator('input[aria-label="Search cards"]').fill('Database');
      await page.locator('[data-pmd-search-result]').first().waitFor();
    },
  },
  { file: '050-slide-walkthrough.png', address: '110-presentation-slide-layouts/slide/3/step/3' },
  {
    file: '060-dark-mode-vpc.png',
    address: '040-multi-az-vpc/overview',
    colorScheme: 'dark',
  },
  { file: '080-reveal-steps.png', address: '110-presentation-slide-layouts/slide/3/step/2' },
  {
    file: '090-linked-diagram.png',
    address: '020-start-here-hub/slide/2',
    prepare: async (page) => {
      await page.locator('[data-pmd-node="hub-er"] [data-pmd-diagram-link]').click();
      await page.locator('[data-pmd-back="true"]').waitFor();
    },
  },
  { file: '110-building-blocks.png', address: '990-building-blocks/overview' },
  {
    file: '120-zoom-to-area.png',
    address: '040-multi-az-vpc/overview',
    prepare: async (page) => {
      const boxes = await Promise.all(
        ['proxy-az1', 'db-primary'].map((id) => page.locator(`.react-flow__node[data-id="${id}"]`).boundingBox())
      );
      const margin = 14;
      await page.mouse.move(Math.min(...boxes.map((b) => b.x)) - margin, Math.min(...boxes.map((b) => b.y)) - margin);
      await page.mouse.down({ button: 'right' });
      await page.mouse.move(
        Math.max(...boxes.map((b) => b.x + b.width)) + margin,
        Math.max(...boxes.map((b) => b.y + b.height)) + margin,
        { steps: 5 }
      );
      await page.locator('[data-pmd-marquee]').waitFor();
    },
    // Moving the pointer away would stretch the box.
    keepPointer: true,
  },
];

/**
 * Lists the examples that the pictures show.
 *
 * @returns {string[]} Diagram IDs.
 */
export function listSampleIds() {
  return [...new Set(SHOTS.map((shot) => shot.address.split('/')[0]))];
}

/**
 * Fingerprints everything that can change a picture.
 *
 * @param {string} [root] Repository root.
 * @returns {Record<string, string>} Short hash per source file, and one for the credit that the info popup shows.
 */
export function fingerprintSources(root = ROOT) {
  const hash = (text) => createHash('sha256').update(text).digest('hex').slice(0, 16);
  const app = fs
    .readdirSync(path.join(root, '020-app'), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.') && !entry.name.endsWith('.md'))
    .map((entry) => path.relative(root, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'));
  const files = [...app, ...listSampleIds().map((id) => `030-diagrams/${id}.json`), '040-scripts/020-capture-doc-assets.mjs', 'index.html'];
  return {
    // Git may check a file out with Windows line endings, which change no picture.
    ...Object.fromEntries(files.sort().map((file) => [file, hash(fs.readFileSync(path.join(root, file), 'utf8').replaceAll('\r\n', '\n'))])),
    'package.json (credit and version)': hash(JSON.stringify([MADE_WITH, TOOL_VERSION])),
  };
}

async function main() {
  assertFreshBuild();
  const available = listDiagramIds();
  const missing = listSampleIds().filter((id) => !available.includes(id));
  if (missing.length > 0) throw new Error(`The screenshots need the example diagrams ${missing.join(', ')}.`);

  const draftDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pmd-assets-'));
  const browser = await launchChromium();
  try {
    for (const { file, address, colorScheme = 'light', prepare, keepPointer = false } of SHOTS) {
      const context = await browser.newContext({
        viewport: { width: 1280, height: 760 },
        deviceScaleFactor: 2,
        colorScheme,
        reducedMotion: 'no-preference',
      });
      const problems = await blockNetwork(context);
      const page = await context.newPage();
      page.on('pageerror', (err) => problems.push(err.message));
      await page.goto(`${pathToFileURL(DIST_HTML)}#/${address}`);
      await page.locator('.react-flow__node').first().waitFor();
      // Freeze CSS motion and transitions for deterministic captures without flipping the motion button to amber.
      await page.addStyleTag({
        content: '*, *::before, *::after { animation-play-state: paused !important; transition: none !important; }',
      });
      // The viewer frames a new diagram a second time after 120 ms, and nothing on the page marks that.
      await page.waitForTimeout(500);
      await prepare?.(page);
      // A pointer left on a card would fade the rest of the diagram and show a note.
      if (!keepPointer) await page.mouse.move(2, 2);
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(draftDir, file) });
      if (problems.length > 0) throw new Error(`${file}: ${problems.join(', ')}`);
      await context.close();
    }
    fs.mkdirSync(ASSETS_DIR, { recursive: true });
    for (const { file } of SHOTS) fs.copyFileSync(path.join(draftDir, file), path.join(ASSETS_DIR, file));
    fs.writeFileSync(path.join(ASSETS_DIR, SOURCES_FILE), `${JSON.stringify(fingerprintSources(), null, 2)}\n`);
    console.log(`Captured ${SHOTS.length} screenshots in 010-docs/010-assets/.`);
  } finally {
    await browser.close();
    fs.rmSync(draftDir, { recursive: true, force: true });
  }
}

if (isCommand(import.meta.url)) {
  main().catch((err) => {
    console.error(`Capture failed: ${err.message}`);
    process.exit(1);
  });
}
