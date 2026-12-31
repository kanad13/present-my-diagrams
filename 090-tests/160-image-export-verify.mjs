/**
 * Checks the PNG and SVG files that the Settings popup saves.
 *
 * Architectural Purpose:
 *   The viewer draws these pictures with its own code, so a new card style could save wrongly
 *   while the screen looks right. A download alone says nothing about its content.
 *
 * Approach & Invariants:
 *   Clicks the real buttons in Chromium and, on a Mac, in WebKit, over `file://` with the network
 *   blocked. Takes the expected cards, titles, and line labels from the diagram JSON, and counts
 *   card borders and arrowheads, and keeps card text inside its card. Averaged pixels hide thin parts, so those counts guard them. In
 *   Overview, a tile by tile comparison with the screen also catches moved or missing areas.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { blockNetwork, launchChromium, launchWebKit } from '../040-scripts/030-browser.mjs';
import { DIST_HTML, assertFreshBuild, readDiagrams } from '../040-scripts/060-project-files.mjs';

// The largest average color difference, from 0 to 255, that one 40 pixel tile may show.
// Text and soft shadows render a little differently. A missing card, line, or label scores higher.
const MAX_TILE_DIFFERENCE = 34;
const ALLOWED_ELEMENTS = new Set(
  'svg title defs pattern circle rect clipPath marker path polyline polygon g line text tspan ellipse'.split(' '),
);
const HOSTILE = `</text><script>alert(1)</script><a href="https://leak.invalid">"'&\u0001 end`;
// Hides everything that is screen interface and not part of a picture.
const SCREEN_ONLY = `header, .react-flow__panel, [data-pmd-diagram-link], circle:has(> animateMotion),
  aside { visibility: hidden !important; }`;

const address = (hash) => `${pathToFileURL(DIST_HTML).href}${hash}`;

async function openPage(browser, hash, { width = 1400, height = 900, colorScheme = 'light' } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, colorScheme, reducedMotion: 'reduce', acceptDownloads: true });
  const blocked = await blockNetwork(context);
  const page = await context.newPage();
  const errors = [];
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(address(hash));
  await page.waitForSelector('.react-flow__node');
  // The first fit runs after the cards are measured.
  await page.waitForTimeout(500);
  const close = async (label) => {
    assert.deepEqual(errors, [], `${label}: the page reported errors`);
    assert.deepEqual(blocked, [], `${label}: the page requested the network`);
    await context.close();
  };
  return { page, close };
}

async function openSettings(page) {
  if (!(await page.locator('[data-pmd-settings-panel]').count())) await page.click('[data-pmd-settings="true"]');
}

/** Clicks a save button and returns the downloaded file. */
async function save(page, kind) {
  await openSettings(page);
  const [download] = await Promise.all([page.waitForEvent('download'), page.click(`[data-pmd-export="${kind}"]`)]);
  const content = fs.readFileSync(await download.path());
  return { name: download.suggestedFilename(), content };
}

/** Reads the structure of an SVG file with the browser's XML parser. */
const inspect = (page, svg) =>
  page.evaluate((text) => {
    const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
    const all = [...doc.querySelectorAll('*')];
    const root = doc.documentElement;
    // Lay the picture out in the page, to measure where each text lands.
    const mounted = document.body.appendChild(document.importNode(root, true));
    mounted.style.visibility = 'hidden';
    const spilled = [...mounted.querySelectorAll('[data-card]')]
      .filter((card) => {
        const frame = card.querySelector('[stroke]')?.getBBox();
        return frame && [...card.querySelectorAll('text')].some((t) => {
          const box = t.getBBox();
          return box.x < frame.x - 6 || box.x + box.width > frame.x + frame.width + 6;
        });
      })
      .map((card) => card.getAttribute('data-card'));
    mounted.remove();
    return {
      spilled,
      isBroken: doc.querySelector('parsererror') !== null,
      elements: [...new Set(all.map((e) => e.localName))],
      attributes: [...new Set(all.flatMap((e) => [...e.attributes].map((a) => a.name)))],
      cards: [...doc.querySelectorAll('[data-card]')].map((e) => e.getAttribute('data-card')),
      // Lines wrap, so compare text without spaces and without case.
      text: [...doc.querySelectorAll('text')].map((e) => e.textContent).join('').replace(/\s/g, '').toLowerCase(),
      width: Number(root.getAttribute('width')),
      height: Number(root.getAttribute('height')),
      canvas: doc.querySelector('svg > rect')?.getAttribute('fill'),
      unframed: [...doc.querySelectorAll('[data-card]')].filter((e) => !e.querySelector('[stroke]')).map((e) => e.getAttribute('data-card')),
      arrowheads: all.flatMap((e) => ['marker-start', 'marker-end'].filter((a) => e.hasAttribute(a))).length,
    };
  }, svg);

const squash = (text) => text.replace(/\s/g, '').toLowerCase();

function assertSafe(picture, label) {
  assert.equal(picture.isBroken, false, `${label}: the SVG is not valid XML`);
  const strange = picture.elements.filter((name) => !ALLOWED_ELEMENTS.has(name));
  assert.deepEqual(strange, [], `${label}: the SVG holds elements that the export never writes`);
  const active = picture.attributes.filter((name) => /^on|href|^style$/i.test(name));
  assert.deepEqual(active, [], `${label}: the SVG holds links, styles, or handlers`);
}

/**
 * Renders the SVG over the same area as the screen and returns the worst tile difference.
 * Also returns both pictures side by side, to look at after a failure.
 */
async function compareWithScreen(page, svg) {
  await page.click('[data-pmd-settings="true"]');
  const style = await page.addStyleTag({ content: SCREEN_ONLY });
  await page.mouse.move(0, 0);
  const shot = await page.locator('.react-flow').screenshot({ scale: 'css' });
  await style.evaluate((element) => element.remove());
  return page.evaluate(
    async ({ text, screen }) => {
      const load = async (url) => {
        const image = new Image();
        image.src = url;
        await image.decode();
        return image;
      };
      const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
      const [vx, vy, vw, vh] = doc.documentElement.getAttribute('viewBox').split(' ').map(Number);
      const flow = document.querySelector('.react-flow').getBoundingClientRect();
      const view = new DOMMatrix(getComputedStyle(document.querySelector('.react-flow__viewport')).transform);
      const picture = await load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`);
      const real = await load(screen);
      const draw = (paint) => {
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(flow.width);
        canvas.height = Math.round(flow.height);
        const pen = canvas.getContext('2d', { willReadFrequently: true });
        paint(pen, canvas);
        return { canvas, data: pen.getImageData(0, 0, canvas.width, canvas.height).data };
      };
      const a = draw((pen, c) => pen.drawImage(real, 0, 0, c.width, c.height));
      const b = draw((pen, c) => {
        pen.fillStyle = doc.querySelector('svg > rect').getAttribute('fill');
        pen.fillRect(0, 0, c.width, c.height);
        pen.drawImage(picture, view.e + vx * view.a, view.f + vy * view.a, vw * view.a, vh * view.a);
      });
      const TILE = 40;
      let worst = 0;
      const { width, height } = a.canvas;
      for (let top = 0; top + TILE <= height; top += TILE) {
        for (let left = 0; left + TILE <= width; left += TILE) {
          let sum = 0;
          for (let y = top; y < top + TILE; y += 1) {
            for (let x = left; x < left + TILE; x += 1) {
              const i = (y * width + x) * 4;
              sum += Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]);
            }
          }
          worst = Math.max(worst, sum / (TILE * TILE * 3));
        }
      }
      const both = document.createElement('canvas');
      both.width = width * 2;
      both.height = height;
      both.getContext('2d').drawImage(a.canvas, 0, 0);
      both.getContext('2d').drawImage(b.canvas, width, 0);
      return { worst, both: both.toDataURL('image/png') };
    },
    { text: svg, screen: `data:image/png;base64,${shot.toString('base64')}` },
  );
}

/** Lists the cards and groups that a slide targets, directly or through a group. */
function listTargets(doc, slide) {
  const parentOf = new Map(doc.nodes.map((node) => [node.id, node.parentId]));
  const isTargeted = (id) => Boolean(id) && (slide.targetIds.includes(id) || isTargeted(parentOf.get(id)));
  return doc.nodes.filter((node) => isTargeted(node.id));
}

async function verifyView(browser, doc, view, engine, scores) {
  const { slide, index } = view;
  const steps = slide?.steps?.length ?? 0;
  const hash = slide ? `#/${doc.id}/slide/${index + 1}${steps ? `/step/${steps}` : ''}` : `#/${doc.id}/overview`;
  const label = `${engine} ${hash}`;
  const { page, close } = await openPage(browser, hash);
  await openSettings(page);
  assert.equal(
    await page.textContent('[data-pmd-export-heading]'),
    slide ? 'Save this slide' : 'Save the whole diagram',
    `${label}: the popup names the wrong content`,
  );
  const before = await page.locator('.react-flow__viewport').getAttribute('style');

  const svg = await save(page, 'svg');
  const text = svg.content.toString('utf8');
  const picture = await inspect(page, text);
  assertSafe(picture, label);
  const png = await save(page, 'png');
  const stem = `${doc.id.replace(/^\d+-/, '')}${slide ? `-slide-${index + 1}${steps ? `-step-${steps}` : ''}` : ''}`;
  assert.equal(svg.name, `${stem}.svg`, `${label}: wrong SVG file name`);
  assert.equal(png.name, `${stem}.png`, `${label}: wrong PNG file name`);
  assert.equal(await page.locator('.react-flow__viewport').getAttribute('style'), before, `${label}: saving moved the view`);

  const nodes = slide ? listTargets(doc, slide) : doc.nodes;
  assert.deepEqual([...picture.cards].sort(), nodes.map((n) => n.id).sort(), `${label}: the SVG holds the wrong cards`);
  for (const wanted of nodes.map((n) => n.title).concat(slide ? [slide.title] : []).filter(Boolean)) {
    assert.ok(picture.text.includes(squash(wanted)), `${label}: "${wanted}" is missing from the SVG`);
  }
  assert.ok(!picture.text.includes('open›'), `${label}: the SVG shows an Open button`);
  const ids = new Set(nodes.map((n) => n.id));
  const labels = doc.edges.filter((e) => ids.has(e.source) && ids.has(e.target)).map((e) => e.buttonLabel ?? e.label);
  for (const wanted of labels.filter(Boolean)) {
    assert.ok(picture.text.includes(squash(wanted)), `${label}: the line label "${wanted}" is missing from the SVG`);
  }
  assert.deepEqual(picture.unframed, [], `${label}: these cards have no border in the SVG`);
  assert.deepEqual(picture.spilled, [], `${label}: text of these cards leaves the card in the SVG`);
  // Counts the arrowheads of the lines that the page shows at full strength.
  const arrowheads = await page.$$eval('.react-flow__edge-path', (paths) =>
    paths
      .filter((path) => Number(getComputedStyle(path).opacity) >= 0.25)
      .flatMap((path) => ['marker-start', 'marker-end'].filter((name) => path.getAttribute(name))).length,
  );
  assert.equal(picture.arrowheads, arrowheads, `${label}: wrong number of arrowheads in the SVG`);

  assert.equal(png.content.subarray(1, 4).toString(), 'PNG', `${label}: the PNG file is not a PNG`);
  const [width, height] = [png.content.readUInt32BE(16), png.content.readUInt32BE(20)];
  assert.ok(Math.abs(width - picture.width * 2) <= 1 && Math.abs(height - picture.height * 2) <= 1, `${label}: the PNG is ${width} x ${height}, not twice the SVG`);

  if (!slide) {
    const { worst, both } = await compareWithScreen(page, text);
    scores.push({ label, worst });
    if (worst > MAX_TILE_DIFFERENCE) {
      fs.mkdirSync('.verify-artifacts', { recursive: true });
      const file = `.verify-artifacts/${engine}-${doc.id}-export.png`;
      fs.writeFileSync(file, Buffer.from(both.split(',')[1], 'base64'));
      assert.fail(`${label}: the SVG differs from the screen (${worst.toFixed(1)} > ${MAX_TILE_DIFFERENCE}). Compare both in ${file}.`);
    }
  }
  await close(label);
}

/** Hidden reveal steps, dark theme, hostile text, small windows, keyboard, and failure. */
async function verifyBehavior(browser, docs, engine) {
  const doc = docs.find((d) => d.slides?.some((s) => s.steps));
  assert.ok(doc, 'no example reveals in steps, so hidden steps stay unchecked');
  const index = doc.slides.findIndex((s) => s.steps);
  {
    const { page, close } = await openPage(browser, `#/${doc.id}/slide/${index + 1}/step/1`);
    const hidden = await page.$$eval('.react-flow__node', (all) =>
      all.filter((n) => n.inert || Number(n.style.opacity || 1) < 0.25).map((n) => n.dataset.id),
    );
    assert.ok(hidden.length > 0, `${engine} ${doc.id}: nothing is hidden at step 1`);
    const picture = await inspect(page, (await save(page, 'svg')).content.toString('utf8'));
    assert.deepEqual(picture.cards.filter((id) => hidden.includes(id)), [], `${engine} ${doc.id}: the SVG shows hidden cards`);

    await openSettings(page);
    const link = page.locator('[data-pmd-export="pdf"]');
    assert.equal(await link.getAttribute('href'), 'https://presentmydiagrams.com/diagram-to-pdf/', 'wrong PDF guide address');
    assert.equal(await link.getAttribute('rel'), 'noreferrer', 'the PDF link sends a referrer');

    await page.focus('[data-pmd-export="svg"]');
    await Promise.all([page.waitForEvent('download'), page.keyboard.press('Enter')]);
    assert.equal(await page.evaluate(() => document.activeElement?.dataset.pmdExport), 'svg', 'saving from the keyboard loses focus');
    await page.waitForFunction(() => document.querySelector('[data-pmd-export-status]').textContent.startsWith('Downloading '));
    await close(`${engine} hidden steps`);
  }
  {
    const { page, close } = await openPage(browser, `#/${docs[0].id}/overview`, { colorScheme: 'dark' });
    await page.evaluate((text) => {
      document.querySelector('.react-flow__node [data-pmd-node] *:not(:has(*))').textContent = text;
    }, HOSTILE);
    const picture = await inspect(page, (await save(page, 'svg')).content.toString('utf8'));
    assertSafe(picture, `${engine} hostile text`);
    assert.ok(picture.text.includes('<script>'), `${engine}: hostile text is not kept as text`);
    assert.notEqual(picture.canvas, '#f8fafc', `${engine}: the dark theme saves a light canvas`);
    await close(`${engine} hostile text`);
  }
  {
    // The pointer can rest on a card while the keyboard saves, and the file must not change.
    const { page, close } = await openPage(browser, `#/${doc.id}/slide/1`);
    const saveByKey = async () => {
      await page.focus('[data-pmd-export="svg"]');
      const [download] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Enter')]);
      return fs.readFileSync(await download.path(), 'utf8');
    };
    await openSettings(page);
    await page.mouse.move(0, 0);
    const resting = await saveByKey();
    const frame = page
      .locator(listTargets(doc, doc.slides[0]).map((n) => `.react-flow__node[data-id="${n.id}"] .shadow-sm`).join())
      .first();
    const shadow = () => frame.evaluate((element) => getComputedStyle(element).boxShadow);
    const flat = await shadow();
    await frame.hover();
    await page.waitForTimeout(300); // The hover shadow fades in.
    assert.notEqual(await shadow(), flat, `${engine}: the pointer changes no shadow, so this check proves nothing`);
    assert.equal(await saveByKey(), resting, `${engine}: a card under the pointer saves differently`);
    await close(`${engine} hovered card`);
  }
  // A phone-sized and a short window, then the Edit Layout panel, which sits in the same corner.
  for (const [width, height, layout] of [[390, 640, false], [900, 480, false], [1400, 900, true]]) {
    const { page, close } = await openPage(browser, `#/${doc.id}/slide/1`, { width, height });
    if (layout) {
      await openSettings(page);
      await page.click('[data-pmd-edit-layout="true"]');
    }
    await openSettings(page);
    for (const kind of ['png', 'svg', 'pdf']) {
      // A trial click fails when another element covers the button.
      await page.click(`[data-pmd-export="${kind}"]`, { trial: true, timeout: 3000 });
    }
    await close(`${engine} ${width} x ${height}${layout ? ' with Edit Layout' : ''}`);
  }
  {
    const { page, close } = await openPage(browser, `#/${docs[0].id}/overview`);
    await page.evaluate(() => (HTMLCanvasElement.prototype.toBlob = (done) => done(null)));
    await openSettings(page);
    await page.click('[data-pmd-export="png"]');
    await page.waitForFunction(() => document.querySelector('[data-pmd-export-status]').textContent.includes('could not be made'));
    await close(`${engine} failed PNG`);
  }
}

async function main() {
  assertFreshBuild();
  const docs = readDiagrams();
  assert.ok(docs.length > 0, 'no diagram to save');
  const engines = { Chromium: launchChromium, ...(process.platform === 'darwin' ? { WebKit: launchWebKit } : {}) };
  const views = docs.flatMap((doc) => [
    { doc },
    ...(doc.slides ?? []).map((slide, index) => ({ doc, slide, index })),
  ]);
  const scores = [];
  for (const [engine, launch] of Object.entries(engines)) {
    const browser = await launch();
    try {
      for (const view of views) await verifyView(browser, view.doc, view, engine, scores);
      await verifyBehavior(browser, docs, engine);
    } finally {
      await browser.close();
    }
  }
  const worst = scores.reduce((a, b) => (b.worst > a.worst ? b : a));
  console.log(`Picture export verification passed (${views.length} views in ${Object.keys(engines).join(' and ')}).`);
  console.log(`Largest tile difference from the screen: ${worst.worst.toFixed(1)} of ${MAX_TILE_DIFFERENCE} allowed (${worst.label}).`);
}

main().catch((err) => {
  console.error(`Picture export verification failed: ${err.message}`);
  process.exit(1);
});
