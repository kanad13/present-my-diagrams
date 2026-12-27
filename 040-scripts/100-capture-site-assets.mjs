/**
 * Captures website marketing PNGs, social preview (`030-og-image.png`), and per-template previews.
 *
 * Architectural Purpose:
 *   Keeps `050-site/020-assets/` and `050-site/030-template-previews/` synchronized with
 *   `dist/index.html` without hand-cropped screenshots.
 *
 * Approach & Invariants:
 *   Runs offline Playwright Chromium via `030-browser.mjs` with network blocking and
 *   frozen CSS animations for deterministic PNG output. Renders `030-og-image.png` from a
 *   self-contained HTML page embedding `050-hero-light.png` as a data URI. Leaves video
 *   poster JPGs (`120-video-*.jpg`) untouched.
 *
 * Usage: npm run capture:site
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { blockNetwork, launchChromium } from './030-browser.mjs';
import { DIST_HTML, ROOT, assertFreshBuild, isCommand } from './060-project-files.mjs';

const SITE_ASSETS_DIR = path.join(ROOT, '050-site', '020-assets');
const PREVIEWS_DIR = path.join(ROOT, '050-site', '030-template-previews');

const FREEZE_CSS = '*, *::before, *::after { animation-play-state: paused !important; transition: none !important; }';

const ACCOUNT_TREE_PATH =
  'M604-180v-65h-94q-24.75 0-42.37-17.63Q450-280.25 450-305v-350h-93v70q0 24.75-17.62 42.37Q321.75-525 297-525H140q-24.75 0-42.37-17.63Q80-560.25 80-585v-195q0-24.75 17.63-42.38Q115.25-840 140-840h157q24.75 0 42.38 17.62Q357-804.75 357-780v65h247v-65q0-24.75 17.63-42.38Q639.25-840 664-840h156q24.75 0 42.38 17.62Q880-804.75 880-780v195q0 24.75-17.62 42.37Q844.75-525 820-525H664q-24.75 0-42.37-17.63Q604-560.25 604-585v-70h-94v350h94v-70q0-24.75 17.63-42.38Q639.25-435 664-435h156q24.75 0 42.38 17.62Q880-399.75 880-375v195q0 24.75-17.62 42.37Q844.75-120 820-120H664q-24.75 0-42.37-17.63Q604-155.25 604-180Z';

const MARKETING_SHOTS = [
  { file: '050-hero-light.png', address: '020-start-here-hub/slide/1', width: 1530, height: 870, colorScheme: 'light' },
  { file: '060-hero-dark.png', address: '020-start-here-hub/slide/1', width: 1530, height: 870, colorScheme: 'dark' },
  { file: '080-flowchart.png', address: '090-cross-functional-swimlane/slide/1', width: 1080, height: 720, colorScheme: 'light', slideCrop: true },
  { file: '090-cloud-architecture.png', address: '040-multi-az-vpc/slide/1', width: 1080, height: 720, colorScheme: 'light', slideCrop: true },
  { file: '100-data-model.png', address: '080-orders-data-model/slide/1', width: 1080, height: 720, colorScheme: 'light', slideCrop: true },
  { file: '110-slide-deck.png', address: '110-presentation-slide-layouts/slide/3/step/3', width: 1080, height: 720, colorScheme: 'light', slideCrop: true },
];

export const TEMPLATE_PREVIEWS = [
  { id: '030-c4-container', address: '030-c4-container/slide/1' },
  { id: '040-multi-az-vpc', address: '040-multi-az-vpc/slide/1' },
  { id: '050-multi-plane-cloud-app', address: '050-multi-plane-cloud-app/slide/1' },
  { id: '060-microservices-event-driven', address: '060-microservices-event-driven/slide/1' },
  { id: '070-dual-path-rag-pipeline', address: '070-dual-path-rag-pipeline/slide/1' },
  { id: '080-orders-data-model', address: '080-orders-data-model/slide/1' },
  { id: '090-cross-functional-swimlane', address: '090-cross-functional-swimlane/slide/1' },
  { id: '100-release-promotion-policy', address: '100-release-promotion-policy/slide/1' },
  { id: '110-presentation-slide-layouts', address: '110-presentation-slide-layouts/slide/3/step/3' },
  { id: '990-smoke-fixture', address: '990-smoke-fixture/overview' },
];

async function captureShot(browser, { address, width, height, colorScheme = 'light', slideCrop = false }, outPath) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
    colorScheme,
    reducedMotion: 'no-preference',
  });
  const problems = await blockNetwork(context);
  const page = await context.newPage();
  page.on('pageerror', (err) => problems.push(err.message));
  try {
    await page.goto(`${pathToFileURL(DIST_HTML)}#/${address}`);
    await page.locator('.react-flow__node').first().waitFor();
    await page.addStyleTag({ content: FREEZE_CSS });
    await page.waitForTimeout(900);
    if (slideCrop) {
      // Hide viewer chrome without pressing '0', keeping the camera tightly framed on the active slide.
      await page.addStyleTag({
        content: 'header, .react-flow__panel, .react-flow__attribution { display: none !important; }',
      });
      await page.waitForTimeout(150);
    }
    await page.mouse.move(2, 2);
    await page.waitForTimeout(200);
    await page.screenshot({ path: outPath });
    if (problems.length > 0) throw new Error(`${path.basename(outPath)}: ${problems.join(', ')}`);
  } finally {
    await context.close();
  }
}

async function renderOgImage(browser, heroPath, outPath) {
  const heroDataUri = `data:image/png;base64,${fs.readFileSync(heroPath).toString('base64')}`;
  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body {
        width: 1200px;
        height: 630px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        padding: 48px 56px 0;
        background: linear-gradient(135deg, #f8fafc 0%, #eff6ff 55%, #eef2ff 100%);
        font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
        color: #0f172a;
        overflow: hidden;
      }
      .top {
        display: flex;
        align-items: center;
        gap: 14px;
      }
      .badge {
        width: 44px;
        height: 44px;
        border-radius: 12px;
        background: linear-gradient(135deg, #2563eb 0%, #4f46e5 100%);
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 8px 20px rgba(37, 99, 235, 0.25);
      }
      .badge svg { width: 26px; height: 26px; fill: #ffffff; }
      .brand { font-size: 30px; font-weight: 800; letter-spacing: -0.02em; }
      .brand span { color: #2563eb; }
      h1 {
        margin-top: 22px;
        font-size: 46px;
        line-height: 1.08;
        font-weight: 800;
        letter-spacing: -0.03em;
        max-width: 980px;
      }
      .sub {
        margin-top: 12px;
        font-size: 21px;
        color: #475569;
      }
      .frame {
        margin-top: 28px;
        border-top-left-radius: 16px;
        border-top-right-radius: 16px;
        border: 1px solid #cbd5e1;
        border-bottom: none;
        overflow: hidden;
        box-shadow: 0 -10px 40px rgba(15, 23, 42, 0.12);
        height: 318px;
      }
      .frame img {
        width: 100%;
        height: auto;
        display: block;
      }
    </style>
  </head>
  <body>
    <div>
      <div class="top">
        <div class="badge"><svg viewBox="0 -960 960 960"><path d="${ACCOUNT_TREE_PATH}"/></svg></div>
        <div class="brand">Present<span>My</span>Diagrams</div>
      </div>
      <h1>Interactive diagrams and slide decks, drawn by your AI agent</h1>
      <div class="sub">10 ready-to-adapt templates. One offline HTML file. Free and MIT-licensed.</div>
    </div>
    <div class="frame">
      <img src="${heroDataUri}" alt="" />
    </div>
  </body>
</html>`;

  const context = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  const problems = await blockNetwork(context);
  const page = await context.newPage();
  page.on('pageerror', (err) => problems.push(err.message));
  try {
    await page.setContent(html, { waitUntil: 'load' });
    await page.screenshot({ path: outPath });
    if (problems.length > 0) throw new Error(`030-og-image.png: ${problems.join(', ')}`);
  } finally {
    await context.close();
  }
}

async function main() {
  assertFreshBuild();
  const draftDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pmd-site-shots-'));
  const browser = await launchChromium();
  try {
    for (const shot of MARKETING_SHOTS) {
      await captureShot(browser, shot, path.join(draftDir, shot.file));
    }
    await renderOgImage(browser, path.join(draftDir, '050-hero-light.png'), path.join(draftDir, '030-og-image.png'));

    const previewDraft = path.join(draftDir, 'previews');
    fs.mkdirSync(previewDraft, { recursive: true });
    for (const preview of TEMPLATE_PREVIEWS) {
      await captureShot(
        browser,
        { address: preview.address, width: 1280, height: 720, colorScheme: 'light' },
        path.join(previewDraft, `${preview.id}.png`)
      );
    }

    fs.mkdirSync(SITE_ASSETS_DIR, { recursive: true });
    for (const file of [...MARKETING_SHOTS.map((s) => s.file), '030-og-image.png']) {
      fs.copyFileSync(path.join(draftDir, file), path.join(SITE_ASSETS_DIR, file));
    }
    fs.mkdirSync(PREVIEWS_DIR, { recursive: true });
    for (const preview of TEMPLATE_PREVIEWS) {
      fs.copyFileSync(path.join(previewDraft, `${preview.id}.png`), path.join(PREVIEWS_DIR, `${preview.id}.png`));
    }
    console.log(
      `Captured ${MARKETING_SHOTS.length + 1} marketing assets and ${TEMPLATE_PREVIEWS.length} template previews.`
    );
  } finally {
    await browser.close();
    fs.rmSync(draftDir, { recursive: true, force: true });
  }
}

if (isCommand(import.meta.url)) {
  main().catch((err) => {
    console.error(`Site asset capture failed: ${err.message}`);
    process.exit(1);
  });
}
