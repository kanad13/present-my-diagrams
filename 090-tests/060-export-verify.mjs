/**
 * Checks the PDF files that `040-scripts/050-export-pdf.mjs` writes.
 *
 * Architectural Purpose:
 *   Proves that a real exported file has the right pages and visible content,
 *   because a successful print call alone says nothing about the result.
 *
 * Approach & Invariants:
 *   Exports every diagram to a temporary folder. Reads cards and lines from the
 *   printed page, and proves that the ink reached the paper by counting the drawing
 *   commands on each page of the PDF. Also proves that a failed export leaves no file.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { launchChromium } from '../040-scripts/030-browser.mjs';
import { exportPdf } from '../040-scripts/050-export-pdf.mjs';
import { DIST_HTML, ROOT, assertFreshBuild, readDiagrams } from '../040-scripts/060-project-files.mjs';

const PARALLEL_EXPORTS = 4;

/**
 * Finds the cards that one slide must print, including cards inside targeted groups.
 *
 * @param {object} doc Parsed diagram JSON.
 * @param {object} slide Slide from the same diagram.
 * @returns {object[]} Targeted nodes.
 */
function listTargets(doc, slide) {
  const parentOf = new Map(doc.nodes.map((node) => [node.id, node.parentId]));
  const isTargeted = (id) => Boolean(id) && (slide.targetIds.includes(id) || isTargeted(parentOf.get(id)));
  return doc.nodes.filter((node) => isTargeted(node.id));
}

/**
 * Counts the drawing commands of each page.
 *
 * @param {Buffer} pdf PDF file.
 * @returns {{ texts: number, hasBackground: boolean }[]} Text commands of each page, and whether it paints the canvas color.
 */
function readPages(pdf) {
  const raw = pdf.toString('latin1');
  const objects = new Map();
  for (const match of raw.matchAll(/(?:^|\n)(\d+) 0 obj\b/g)) objects.set(match[1], match.index);
  const bodyOf = (id) => raw.slice(objects.get(id), raw.indexOf('endobj', objects.get(id)));
  const pages = [...objects.keys()].map(bodyOf).filter((body) => /\/Type\s*\/Page\b/.test(body));
  return pages.map((body) => {
    const id = /\/Contents\s+(\d+) 0 R/.exec(body)[1];
    const start = raw.indexOf('stream', objects.get(id));
    const from = start + (raw[start + 6] === '\r' ? 8 : 7);
    const stream = zlib.inflateSync(pdf.subarray(from, raw.indexOf('endstream', from))).toString('latin1');
    return {
      texts: stream.match(/\bT[jJ]\b/g)?.length ?? 0,
      // The light canvas color, #f8fafc, as PDF color values.
      hasBackground: /\.972\d* \.980\d* \.988\d* rg/.test(stream),
    };
  });
}

async function verifyExport(browser, doc, outDir) {
  const file = path.join(outDir, `${doc.id}.pdf`);
  const pages = await exportPdf(browser, doc.id, file);
  const pdf = fs.readFileSync(file);
  const raw = pdf.toString('latin1');
  const expected = doc.slides?.length
    ? doc.slides.map((slide) => ({ title: slide.title, nodes: listTargets(doc, slide) }))
    : [{ title: doc.title, nodes: doc.nodes }];

  const commands = readPages(pdf);
  assert.equal(commands.length, expected.length, `${doc.id}: wrong page count in the PDF`);
  assert.ok(raw.includes('/ToUnicode'), `${doc.id}: the PDF has no selectable text`);
  const [, width, height] = /\/MediaBox\s*\[\s*0 0 ([\d.]+) ([\d.]+)/.exec(raw).map(Number);
  assert.ok(Math.abs(width - 1080) < 1 && height > 600, `${doc.id}: page is ${width} x ${height} points`);

  expected.forEach(({ title, nodes }, index) => {
    const { text, cards, lines, controls, dark } = pages[index];
    const label = `${doc.id} page ${index + 1}`;
    const ids = nodes.map((node) => node.id);
    assert.deepEqual([...cards].sort(), [...ids].sort(), `${label}: wrong cards`);
    const wantedLines = doc.edges.filter((edge) => ids.includes(edge.source) && ids.includes(edge.target)).length;
    assert.equal(lines, wantedLines, `${label}: wrong number of lines`);
    for (const wanted of [title, ...nodes.map((node) => node.title)]) {
      assert.ok(text.includes(wanted), `${label}: "${wanted}" is missing`);
    }
    // Text that is on the page but outside the paper is not drawn, so it adds no command.
    assert.ok(commands[index].texts > nodes.length, `${label}: the PDF draws only ${commands[index].texts} texts for ${nodes.length} cards`);
    const labels = doc.edges.filter((edge) => ids.includes(edge.source) && ids.includes(edge.target)).map((edge) => edge.buttonLabel ?? edge.label);
    for (const wanted of labels.filter(Boolean)) assert.ok(text.includes(wanted), `${label}: the line label "${wanted}" is missing`);
    assert.ok(commands[index].hasBackground, `${label}: the background colors are missing`);
    assert.equal(controls, 0, `${label}: prints a control`);
    assert.doesNotMatch(text, /Step \d+ of \d+|Open ›/, `${label}: prints a control`);
    assert.equal(dark, false, `${label}: uses the dark theme`);
  });
}

async function verifyFailures(browser, docs, outDir) {
  const file = path.join(outDir, 'rejected.pdf');
  await assert.rejects(exportPdf(browser, '999-missing', file), /No diagram "999-missing"/);
  await assert.rejects(exportPdf(browser, '../package', file), /No diagram/);

  // Each of these files differs from the real viewer in one way, so only that rule can reject it.
  const built = fs.readFileSync(DIST_HTML, 'utf8');
  // The page's security policy would stop these scripts first, so remove it to reach the export's own guards.
  const html = built.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, '');
  assert.notEqual(html, built, 'dist/index.html has no security policy');
  const withScript = (code) => html.replace('</body>', () => `<script>${code}</script></body>`);
  const variants = {
    'a request': [withScript("fetch('https://leak.invalid/x').catch(() => {})"), /requested the network: https:\/\/leak/],
    'a WebSocket': [withScript("new WebSocket('wss://leak.invalid/x')"), /requested the network: wss:\/\/leak/],
    'a page error': [withScript("setTimeout(() => { throw new Error('broken viewer'); })"), /reported an error: .*broken viewer/],
    'another address': [withScript("setTimeout(() => history.replaceState(null, '', '#/other'), 200)"), /npm run build/],
  };
  for (const [name, [content, message]] of Object.entries(variants)) {
    const copy = path.join(outDir, 'variant.html');
    fs.writeFileSync(copy, content);
    await assert.rejects(exportPdf(browser, docs[0].id, file, copy), message, `${name} must stop the export`);
  }
  assert.equal(fs.existsSync(file), false, 'a rejected export left a file behind');

  for (const args of [[], ['a', 'b'], ['999-missing']]) {
    const run = spawnSync(process.execPath, [path.join(ROOT, '040-scripts', '050-export-pdf.mjs'), ...args], { encoding: 'utf8' });
    assert.equal(run.status, 1, `export with arguments [${args}] must fail`);
    assert.match(run.stderr, /PDF export failed/);
  }
}

async function main() {
  assertFreshBuild();
  const docs = readDiagrams();
  assert.ok(docs.length > 0, 'no diagram to export');
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pmd-export-'));
  const browser = await launchChromium();
  try {
    const jobs = [() => verifyFailures(browser, docs, outDir), ...docs.map((doc) => () => verifyExport(browser, doc, outDir))];
    await Promise.all(
      Array.from({ length: PARALLEL_EXPORTS }, async () => {
        while (jobs.length > 0) await jobs.shift()();
      })
    );
    console.log(`Export verification passed (${docs.length} PDF files).`);
  } finally {
    await browser.close();
    fs.rmSync(outDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(`Export verification failed: ${err.message}`);
  process.exit(1);
});
