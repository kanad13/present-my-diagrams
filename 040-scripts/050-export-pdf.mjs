/**
 * Exports one diagram or deck from a built page to a PDF file.
 *
 * Architectural Purpose:
 *   Gives readers a printable copy without adding an export button or a PDF
 *   library to the viewer. The browser that already runs the checks prints it.
 *
 * Approach & Invariants:
 *   Copies the rendered canvas of each slide into one printable page, so text
 *   stays selectable and lines stay sharp. A deck gives one page per slide with
 *   every reveal step shown. A diagram without slides gives one page with its
 *   title. Controls and the minimap are left out, and every page uses the light
 *   theme. A failed export writes no file.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { blockNetwork, launchOffline } from './030-browser.mjs';
import {
  DIAGRAMS_DIR,
  DIST_HTML,
  EXPORTS_DIR,
  ROOT,
  RUNNING_COMMAND,
  WORKDIR,
  assertFreshBuildForWorkdir,
  isCommand,
  listDiagramIds,
  readDiagram,
} from './060-project-files.mjs';

const SCREEN = { width: 1440, height: 900 };

/**
 * Builds print styles for pages with the exact size of the viewer's canvas.
 *
 * @param {{ width: number, height: number }} size Canvas size in pixels.
 * @returns {string} CSS for the printable document.
 */
const buildPrintCss = (size) => `
  @page { size: ${size.width}px ${size.height}px; margin: 0; }
  html, body { height: auto !important; overflow: visible !important; }
  .pdf-page { width: ${size.width}px; height: ${size.height}px; position: relative; overflow: hidden; break-after: page; }
  .pdf-page:last-child { break-after: auto; }
  .pdf-title { position: absolute; top: 16px; left: 0; right: 0; z-index: 10; text-align: center; font: 600 16px ui-sans-serif, system-ui, sans-serif; color: #0f172a; }
`;

const escapeHtml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/**
 * Lists the addresses that become PDF pages.
 *
 * @param {object} doc Parsed diagram JSON.
 * @returns {string[]} One address per slide, or the Overview address without slides.
 */
function listPageAddresses(doc) {
  if (!doc.slides?.length) return [`#/${doc.id}/overview`];
  // The last step shows every card of the slide.
  return doc.slides.map((slide, index) => {
    const steps = slide.steps?.length ?? 1;
    return `#/${doc.id}/slide/${index + 1}${steps > 1 ? `/step/${steps}` : ''}`;
  });
}

/**
 * Copies the canvas that the viewer shows, without its controls.
 *
 * @param {import('playwright').Page} viewer Page that shows one slide or Overview.
 * @returns {Promise<{ html: string, css: string, size: { width: number, height: number } }>} Printable canvas.
 */
function copyCanvas(viewer) {
  return viewer.evaluate(() => {
    const live = document.querySelector('.react-flow');
    // Slide View keeps other slides faintly visible. On paper they look like printing errors.
    for (const element of live.querySelectorAll('.react-flow__viewport *')) {
      if (Number(getComputedStyle(element).opacity) <= 0.25) element.dataset.pdfSkip = 'true';
    }
    const canvas = live.cloneNode(true);
    canvas
      .querySelectorAll(
        '.react-flow__panel:not([data-pmd-slide-title-banner]), [data-pmd-slide-step], [data-pmd-diagram-link], [data-pdf-skip]'
      )
      .forEach((element) => element.remove());
    const styles = [...document.querySelectorAll('style')].map((style) => style.textContent);
    return {
      html: canvas.outerHTML,
      css: styles.join('\n'),
      size: { width: live.clientWidth, height: live.clientHeight },
    };
  });
}

/**
 * Writes one diagram to a PDF file.
 *
 * @param {import('playwright').Browser} browser Running browser.
 * @param {string} diagramId Diagram ID, such as `110-presentation-slide-layouts`.
 * @param {string} outFile Path of the PDF to write.
 * @param {string} [htmlFile] Built viewer to print.
 * @returns {Promise<{ text: string, cards: string[], lines: number, controls: number, dark: boolean }[]>} Content of each page.
 * @throws {Error} When the diagram is unknown, the viewer does not contain it, or a page reports an error or requests the network.
 */
export async function exportPdf(browser, diagramId, outFile, htmlFile = DIST_HTML) {
  const available = listDiagramIds();
  if (!available.includes(diagramId)) {
    throw new Error(`No diagram "${diagramId}" in ${path.basename(DIAGRAMS_DIR)}/. Available: ${available.join(', ') || 'none'}`);
  }
  const doc = readDiagram(diagramId);

  // Reduced motion makes camera moves instant and stops the moving dots.
  const context = await browser.newContext({ viewport: SCREEN, colorScheme: 'light', reducedMotion: 'reduce' });
  try {
    const blocked = await blockNetwork(context);
    const viewer = await context.newPage();
    const failures = [];
    viewer.on('pageerror', (err) => failures.push(err.message));
    viewer.on('console', (msg) => msg.type() === 'error' && failures.push(msg.text()));
    const canvases = [];
    for (const address of listPageAddresses(doc)) {
      // A blank page between slides forces a full load, so no slide inherits the last camera.
      await viewer.goto('about:blank');
      await viewer.goto(`${pathToFileURL(htmlFile)}${address}`);
      await viewer.locator('.react-flow__node').first().waitFor({ state: 'attached' });
      // Fitting the page again without the minimap uses the space that it covered.
      const map = viewer.locator('[data-pmd-map]');
      if ((await map.getAttribute('aria-pressed')) === 'true') await map.click();
      if (doc.slides?.length) {
        // Opening the slide list frames the current step again, and Escape closes the list.
        await viewer.locator('[data-pmd-slide-counter]').click();
        await viewer.keyboard.press('Escape');
      } else {
        await viewer.locator('select[aria-label="Zoom preset"]').selectOption('fit');
      }
      // The viewer frames a new diagram a second time after 120 ms, and nothing on the page marks that.
      await viewer.waitForTimeout(500);
      const shown = await viewer.evaluate(() => window.location.hash);
      if (shown !== address) {
        const rebuild = WORKDIR === ROOT ? 'npm run build' : `${RUNNING_COMMAND} build`;
        throw new Error(`The viewer opened "${shown}" instead of "${address}". Run "${rebuild}" again.`);
      }
      canvases.push(await copyCanvas(viewer));
    }

    const { css, size } = canvases[0];
    const title = escapeHtml(doc.title);
    const pageTitle = doc.slides?.length ? '' : `<div class="pdf-title">${title}</div>`;
    const printer = await context.newPage();
    await printer.setContent(
      `<title>${title}</title><style>${css}</style><style>${buildPrintCss(size)}</style>` +
        canvases.map(({ html }) => `<div class="pdf-page">${pageTitle}${html}</div>`).join('')
    );
    await printer.emulateMedia({ media: 'screen' });
    const pages = await printer.locator('.pdf-page').evaluateAll((elements) =>
      elements.map((page) => ({
        text: page.innerText,
        cards: [...page.querySelectorAll('.react-flow__node')].map((card) => card.dataset.id),
        lines: page.querySelectorAll('.react-flow__edge-path').length,
        controls: page.querySelectorAll(
          'select, .react-flow__minimap, .react-flow__panel:not([data-pmd-slide-title-banner])'
        ).length,
        dark: document.documentElement.classList.contains('dark') || Boolean(page.querySelector('.dark')),
      }))
    );
    const pdf = await printer.pdf({ width: `${size.width}px`, height: `${size.height}px`, printBackground: true });
    if (blocked.length > 0) throw new Error(`The viewer requested the network: ${blocked.join(', ')}`);
    if (failures.length > 0) throw new Error(`The viewer reported an error: ${failures.join('; ')}`);
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, pdf);
    return pages;
  } finally {
    await context.close();
  }
}

async function main() {
  const [name, ...extra] = process.argv.slice(2);
  if (!name || extra.length > 0) {
    const command = WORKDIR === ROOT ? 'npm run export:pdf --' : `${RUNNING_COMMAND} export-pdf`;
    throw new Error(`Name exactly one diagram, such as: ${command} ${listDiagramIds()[0] ?? '010-checkout'}`);
  }
  assertFreshBuildForWorkdir(WORKDIR);
  const diagramId = name.replace(/\.json$/, '');
  const outFile = path.join(EXPORTS_DIR, `${diagramId}.pdf`);
  const browser = await launchOffline();
  try {
    const pages = await exportPdf(browser, diagramId, outFile);
    console.log(`Wrote ${WORKDIR === ROOT ? path.relative(ROOT, outFile) : outFile} (${pages.length} page${pages.length === 1 ? '' : 's'}).`);
  } finally {
    await browser.close();
  }
}

if (isCommand(import.meta.url)) {
  main().catch((err) => {
    console.error(`PDF export failed: ${err.message}`);
    process.exit(1);
  });
}
