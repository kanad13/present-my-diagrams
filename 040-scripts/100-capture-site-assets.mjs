/**
 * Captures website marketing PNGs, social preview (`030-og-image.png`), touch and `.ico` icons, and per-example previews.
 *
 * Architectural Purpose:
 *   Keeps `050-site/020-assets/` and `050-site/030-example-previews/` synchronized with
 *   `dist/index.html` without hand-cropped screenshots.
 *
 * Approach & Invariants:
 *   Runs offline Playwright Chromium via `030-browser.mjs` with network blocking and
 *   frozen CSS animations for deterministic PNG output. Draws both icons from the viewer's logo, and renders `030-og-image.png` from a
 *   self-contained HTML page embedding `050-hero-light.png` as a data URI. Leaves the home
 *   page videos, which `150-record-home-clips.mjs` writes, untouched.
 *
 * Usage: npm run capture:site
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { blockNetwork, launchChromium } from './030-browser.mjs';
import { BRAND_ICON, DIST_HTML, ROOT, assertFreshBuild, isCommand } from './060-project-files.mjs';

const SITE_ASSETS_DIR = path.join(ROOT, '050-site', '020-assets');
const PREVIEWS_DIR = path.join(ROOT, '050-site', '030-example-previews');

const FREEZE_CSS = '*, *::before, *::after { animation-play-state: paused !important; transition: none !important; }';

const BRAND_ICON_URI = () => `data:image/svg+xml;base64,${fs.readFileSync(BRAND_ICON).toString('base64')}`;
// Apple rounds the corners of a home screen icon. This white margin keeps the logo's border inside that curve.
const APPLE_ICON = { size: 180, margin: 10 };
const ICO_SIZES = [16, 32, 48];

const MARKETING_SHOTS = [
  { file: '050-hero-light.png', address: '020-start-here-hub/slide/1', width: 1530, height: 870, colorScheme: 'light' },
  { file: '060-hero-dark.png', address: '020-start-here-hub/slide/1', width: 1530, height: 870, colorScheme: 'dark' },
];

export const EXAMPLE_PREVIEWS = [
  { id: '030-c4-container', address: '030-c4-container/slide/1' },
  { id: '040-multi-az-vpc', address: '040-multi-az-vpc/slide/1' },
  { id: '050-multi-plane-cloud-app', address: '050-multi-plane-cloud-app/slide/1' },
  { id: '060-microservices-event-driven', address: '060-microservices-event-driven/slide/1' },
  { id: '070-dual-path-rag-pipeline', address: '070-dual-path-rag-pipeline/slide/1' },
  { id: '080-orders-data-model', address: '080-orders-data-model/slide/1' },
  { id: '090-cross-functional-swimlane', address: '090-cross-functional-swimlane/slide/1' },
  { id: '100-release-promotion-policy', address: '100-release-promotion-policy/slide/1' },
  { id: '110-presentation-slide-layouts', address: '110-presentation-slide-layouts/slide/3/step/3' },
  { id: '990-building-blocks', address: '990-building-blocks/overview' },
];

async function captureShot(browser, { address, width, height, colorScheme = 'light', bare = false }, outPath) {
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
    if (bare) {
      // A preview shows the diagram alone, so a small card spends no space on toolbars.
      await page.addStyleTag({ content: 'header, .react-flow__panel, .react-flow__attribution { display: none !important; }' });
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
      .badge { width: 44px; height: 44px; }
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
        <img class="badge" src="${BRAND_ICON_URI()}" alt="" />
        <div class="brand">Present<span>My</span>Diagrams</div>
      </div>
      <h1>Type one sentence. Present the picture.</h1>
      <div class="sub">Your AI assistant draws the diagram and slides. One offline HTML file. Free.</div>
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

/** Draws the logo as a PNG of `size` pixels, on white when `margin` is set and on nothing otherwise. */
async function drawIcon(browser, size, margin = 0) {
  const context = await browser.newContext({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  try {
    const page = await context.newPage();
    const inner = size - 2 * margin;
    await page.setContent(
      `<body style="margin:0;padding:${margin}px;background:${margin ? '#ffffff' : 'transparent'}">` +
        `<img style="display:block" width="${inner}" height="${inner}" src="${BRAND_ICON_URI()}" alt="" /></body>`,
      { waitUntil: 'load' }
    );
    return await page.screenshot({ omitBackground: margin === 0 });
  } finally {
    await context.close();
  }
}

/** Packs PNG pictures into one `.ico` file: a 6-byte header, one 16-byte entry per picture, then the pictures. */
function packIco(pictures) {
  const header = Buffer.alloc(6 + 16 * pictures.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pictures.length, 4);
  let offset = header.length;
  pictures.forEach(({ size, png }, index) => {
    const entry = 6 + 16 * index;
    header.writeUInt8(size, entry);
    header.writeUInt8(size, entry + 1);
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(png.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  });
  return Buffer.concat([header, ...pictures.map((picture) => picture.png)]);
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
    fs.writeFileSync(path.join(draftDir, '040-apple-touch-icon.png'), await drawIcon(browser, APPLE_ICON.size, APPLE_ICON.margin));
    const pictures = [];
    for (const size of ICO_SIZES) pictures.push({ size, png: await drawIcon(browser, size) });
    fs.writeFileSync(path.join(draftDir, '070-favicon.ico'), packIco(pictures));

    const previewDraft = path.join(draftDir, 'previews');
    fs.mkdirSync(previewDraft, { recursive: true });
    for (const preview of EXAMPLE_PREVIEWS) {
      await captureShot(
        browser,
        { address: preview.address, width: 1280, height: 720, colorScheme: 'light', bare: true },
        path.join(previewDraft, `${preview.id}.png`)
      );
    }

    fs.mkdirSync(SITE_ASSETS_DIR, { recursive: true });
    for (const file of [...MARKETING_SHOTS.map((s) => s.file), '030-og-image.png', '040-apple-touch-icon.png', '070-favicon.ico']) {
      fs.copyFileSync(path.join(draftDir, file), path.join(SITE_ASSETS_DIR, file));
    }
    fs.mkdirSync(PREVIEWS_DIR, { recursive: true });
    for (const preview of EXAMPLE_PREVIEWS) {
      fs.copyFileSync(path.join(previewDraft, `${preview.id}.png`), path.join(PREVIEWS_DIR, `${preview.id}.png`));
    }
    console.log(
      `Captured ${MARKETING_SHOTS.length + 3} marketing assets and ${EXAMPLE_PREVIEWS.length} example previews.`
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
