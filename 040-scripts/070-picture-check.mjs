/**
 * Checks how every diagram, slide, and reveal step looks in a built page.
 *
 * Architectural Purpose:
 *   Catches what the schema cannot see: hidden text, overlapping parts, lines that
 *   merge or pass behind a card, and content that never renders. `build` runs it on a user's diagrams,
 *   and the repository checks run it on the examples. It works for any diagram,
 *   because each expected value comes from the diagram's own JSON.
 *
 * Approach & Invariants:
 *   Opens the page over `file://` and fails on any network request. Counts every
 *   authored element, so a feature that stops rendering cannot pass. Writes one
 *   picture per view for a person or an assistant to look at. Viewer controls
 *   belong to `090-tests/050-navigation-verify.mjs`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { blockNetwork, launchChromium } from './030-browser.mjs';
import { DIST_HTML, LAYOUT_HINT, isCommand, readDiagrams } from './060-project-files.mjs';

// Below this zoom, card text is smaller than about 7 pixels.
const MIN_SLIDE_ZOOM = 0.6;
const PARALLEL_PAGES = 4;

/**
 * Lists the nodes that a slide position must show, and those that wait for a later step.
 *
 * @param {object} doc Parsed diagram.
 * @param {object} slide Slide of that diagram.
 * @param {number} step Zero-based reveal step.
 * @returns {{ shown: string[], upcoming: string[] }} Node IDs.
 */
function listShown(doc, slide, step) {
  const parentOf = new Map(doc.nodes.map((node) => [node.id, node.parentId]));
  const chain = (id) => (id ? [id, ...chain(parentOf.get(id))] : []);
  const stepOf = (id) => {
    const listed = chain(id).find((entry) => slide.steps?.some((s) => s.show?.includes(entry)));
    return listed ? slide.steps.findIndex((s) => s.show?.includes(listed)) : 0;
  };
  const targets = doc.nodes.map((node) => node.id).filter((id) => chain(id).some((entry) => slide.targetIds.includes(entry)));
  return {
    shown: targets.filter((id) => stepOf(id) <= step),
    upcoming: targets.filter((id) => stepOf(id) > step),
  };
}

/**
 * Finds visual defects among the elements that the page shows now.
 *
 * Runs inside the browser, so it cannot use anything outside its own body.
 *
 * @param {{ doc: { nodes: object[] }, layoutHint: string }} input Parsed diagram, and how to recompute positions.
 * @returns {string[]} One message per defect.
 */
function findDefects({ doc, layoutHint }) {
  const found = [];
  const box = (element) => element.getBoundingClientRect();
  const overlap = (a, b, slack = 1) =>
    Math.min(a.right, b.right) - Math.max(a.left, b.left) > slack && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > slack;
  const zoom = new DOMMatrix(getComputedStyle(document.querySelector('.react-flow__viewport')).transform).a;
  const isShown = (element) => {
    const style = getComputedStyle(element);
    return style.visibility !== 'hidden' && Number(style.opacity) > 0.9;
  };
  const wrappers = [...document.querySelectorAll('.react-flow__node')].filter(isShown);
  const cardOf = new Map(wrappers.map((element) => [element.dataset.id, element]));
  const specOf = new Map(doc.nodes.map((node) => [node.id, node]));
  const isInside = (id, groupId) => {
    for (let parent = specOf.get(id).parentId; parent; parent = specOf.get(parent).parentId) if (parent === groupId) return true;
    return false;
  };
  const textBoxes = (element) => {
    const boxes = [];
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      if (!walker.currentNode.textContent.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(walker.currentNode);
      for (const rect of range.getClientRects()) boxes.push({ rect, text: walker.currentNode.textContent.trim() });
    }
    return boxes;
  };

  for (const [id, card] of cardOf) {
    for (const text of card.querySelectorAll('[data-pmd-no-truncate]')) {
      if (text.scrollWidth > text.clientWidth + 1) found.push(`${text.dataset.pmdNoTruncate} is cut off on "${id}": "${text.textContent}"`);
    }
    for (const body of card.querySelectorAll('[data-pmd-card-body]')) {
      for (const text of body.querySelectorAll('*')) {
        const clips = getComputedStyle(text).overflow !== 'visible' && !text.querySelector('.react-flow__handle');
        if (clips && (text.scrollWidth > text.clientWidth + 1 || text.scrollHeight > text.clientHeight + 1)) {
          found.push(`text is cut off on "${id}": "${text.textContent}"`);
        }
      }
      if (body.scrollHeight > body.clientHeight + 1) found.push(`text does not fit in "${id}" (${body.scrollHeight}px in ${body.clientHeight}px)`);
      const wide = textBoxes(body).find((word) => word.rect.right > box(body).right + 1);
      if (wide) found.push(`"${wide.text}" runs past the right edge of "${id}"`);
    }
    const words = [...card.querySelectorAll('[data-pmd-card-body]')].flatMap(textBoxes);
    const pills = [...card.querySelectorAll('[data-pmd-port-label]')];
    pills.forEach((pill, index) => {
      const hidden = words.find((word) => overlap(box(pill), word.rect, 2 * zoom));
      if (hidden) found.push(`port label "${pill.textContent}" covers "${hidden.text}" on "${id}"`);
      const other = pills.slice(index + 1).find((next) => overlap(box(pill), box(next)));
      if (other) found.push(`port labels "${pill.textContent}" and "${other.textContent}" overlap on "${id}"`);
    });
    const parent = cardOf.get(specOf.get(id).parentId);
    if (parent) {
      const [a, b] = [box(card), box(parent)];
      if (a.left < b.left - 2 || a.right > b.right + 2 || a.top < b.top - 2 || a.bottom > b.bottom + 2) {
        found.push(`"${id}" leaves its group "${specOf.get(id).parentId}"`);
      }
    }
  }

  const ids = [...cardOf.keys()];
  for (const [index, id] of ids.entries()) {
    const note = cardOf.get(id).querySelector('[data-pmd-appendix]');
    const label = cardOf.get(id).querySelector('[data-pmd-group-label]');
    const link = cardOf.get(id).querySelector('[data-pmd-diagram-link]');
    if (note && link && overlap(box(note), box(link))) found.push(`the note on "${id}" and its Open button overlap`);
    for (const [otherIndex, other] of ids.entries()) {
      if (other === id) continue;
      const nested = isInside(id, other) || isInside(other, id);
      if (otherIndex > index && !nested && overlap(box(cardOf.get(id)), box(cardOf.get(other)))) {
        found.push(`"${id}" overlaps "${other}"; move one farther away if it is pinned, then ${layoutHint}`);
      }
      if (note && !isInside(id, other) && overlap(box(note), box(cardOf.get(other)))) found.push(`the note on "${id}" covers "${other}"`);
      const otherLabel = cardOf.get(other).querySelector('[data-pmd-group-label]');
      if (note && otherLabel && overlap(box(note), box(otherLabel))) found.push(`the note on "${id}" covers the label of "${other}"`);
      if (label && isInside(other, id) && overlap(box(label), box(cardOf.get(other)))) found.push(`"${other}" covers the label of its group "${id}"`);
    }
  }

  // Lines from or to the same port may share a path, because readers see where they split.
  const lines = [...document.querySelectorAll('.react-flow__edge')]
    .map((edge) => ({ spec: doc.edges.find((e) => e.id === edge.dataset.id), path: edge.querySelector('.react-flow__edge-path') }))
    .filter(({ path }) => path && Number(getComputedStyle(path).opacity) > 0.9)
    .map(({ spec, path }) => {
      const points = [];
      for (let at = 0; at <= path.getTotalLength(); at += 6) points.push(path.getPointAtLength(at));
      const matrix = path.getScreenCTM();
      return { spec, points, path: points.map((p) => p.matrixTransform(matrix)) };
    });
  const port = (edge, end) => `${edge[end]} ${edge[`${end}Handle`] ?? ''}`;
  lines.forEach((a, index) => {
    for (const b of lines.slice(index + 1)) {
      if (port(a.spec, 'source') === port(b.spec, 'source') || port(a.spec, 'target') === port(b.spec, 'target')) continue;
      const shared = a.points.filter((p) => b.points.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < 4)).length * 6;
      if (shared > 40) found.push(`lines "${a.spec.id}" and "${b.spec.id}" run on top of each other for ${shared}px`);
    }
  });

  const labels = [
    ...document.querySelectorAll('.react-flow__edge-textwrapper, [data-pmd-edge-label], [data-pmd-edge-button], [data-pmd-edge-data]'),
  ].filter((label) => Number(getComputedStyle(label.closest('[style*="opacity"]') ?? label).opacity) > 0.9);
  for (const [id, card] of cardOf) {
    const note = card.querySelector('[data-pmd-appendix]');
    const area = note && box(note);
    const hit = area && lines.find(({ path }) => path.some((p) => p.x > area.left && p.x < area.right && p.y > area.top && p.y < area.bottom));
    if (hit) found.push(`line "${hit.spec.id}" runs behind the note on "${id}"; move the note or the port to another side`);
  }
  // Cards sit above lines, so a card hides whatever passes under it. Groups are see-through.
  const groups = new Set(doc.nodes.filter((node) => node.kind === 'labeledGroup').map((node) => node.id));
  for (const [id, card] of cardOf) {
    if (groups.has(id)) continue;
    const area = box(card);
    const inset = 4 * zoom;
    const under = lines.find(({ spec, path }) =>
      spec.source !== id && spec.target !== id &&
      path.some((p) => p.x > area.left + inset && p.x < area.right - inset && p.y > area.top + inset && p.y < area.bottom - inset));
    if (under) found.push(`line "${under.spec.id}" runs behind the card "${id}"; give it a port on another side or move the card`);
  }
  labels.forEach((label, index) => {
    const twin = labels.slice(index + 1).find((next) => overlap(box(label), box(next), 2 * zoom));
    if (twin) found.push(`line labels "${label.textContent}" and "${twin.textContent}" overlap`);
    const own = label.closest('.react-flow__edge')?.dataset.id
      ?? label.dataset.pmdEdgeLabel ?? label.dataset.pmdEdgeButton ?? label.dataset.pmdEdgeData;
    // A line that touches the border of a label looks as if it owns the label.
    const area = box(label);
    const near = 3 * zoom;
    for (const { spec, path } of lines) {
      const crosses = spec.id !== own && path.some((p) => p.x > area.left - near && p.x < area.right + near && p.y > area.top - near && p.y < area.bottom + near);
      if (crosses) found.push(`line "${spec.id}" runs through the label "${label.textContent}" of "${own}"; give one of them its own port`);
    }
    for (const [id, card] of cardOf) {
      const body = card.querySelector('[data-pmd-card-body]');
      const hidden = body && textBoxes(body).find((word) => overlap(box(label), word.rect, 2 * zoom));
      if (hidden) found.push(`line label "${label.textContent}" covers "${hidden.text}" on "${id}"`);
    }
  });
  return found;
}

/** Compares the elements on the page with the elements in the JSON. */
async function findMissing(page, doc) {
  const handles = doc.nodes.flatMap((node) => node.handles ?? []);
  const edgesOf = (kind) => doc.edges.filter((edge) => edge.kind === kind);
  const has = (key) => doc.nodes.filter((node) => node[key] && node[key] !== 'none');
  const expected = {
    '.react-flow__node': doc.nodes.length,
    '.react-flow__edge': doc.edges.length,
    '.react-flow__edge-path[marker-end]': doc.edges.length,
    '[data-pmd-animated-dot]': edgesOf('animatedSvg').length,
    '[data-pmd-edge-button]': edgesOf('edgeWithButton').length,
    '[data-pmd-edge-data]': edgesOf('edgeWithNodeData').length,
    '[data-pmd-button-handle]': handles.filter((handle) => handle.kind === 'button').length,
    '[data-pmd-port-label]': handles.filter((handle) => handle.kind === 'labeled' || handle.kind === 'button').length,
    '[data-pmd-appendix]': has('appendix').length,
    '[data-pmd-group-label]': doc.nodes.filter((node) => node.kind === 'labeledGroup').length,
    // A planned item has no running state, so only its drawer shows a status.
    '.react-flow__node [role="img"][aria-label^="Status:"]': has('status').filter((node) => node.kind !== 'placeholder').length,
    '.react-flow__node [data-pmd-diagram-link]': has('opensDiagram').length,
  };
  const problems = [];
  for (const [selector, count] of Object.entries(expected)) {
    const actual = await page.locator(selector).count();
    if (actual !== count) problems.push(`shows ${actual} of ${count} elements that match ${selector}`);
  }
  const texts = await page.evaluate(() => ({
    nodes: Object.fromEntries([...document.querySelectorAll('.react-flow__node')].map((n) => [n.dataset.id, n.textContent])),
    lines: document.querySelector('.react-flow__viewport').textContent,
  }));
  for (const node of doc.nodes) {
    const copy = [
      node.title,
      node.subtitle,
      node.tag,
      node.kind === 'baseCard' ? node.metric : undefined,
      node.appendix?.text,
      ...(node.items ?? []),
      ...(node.fields ?? []).flatMap((field) => [field.name, field.type]),
      ...(node.handles ?? []).map((handle) => handle.label),
    ];
    for (const text of copy.filter(Boolean)) {
      if (!texts.nodes[node.id]?.includes(text)) problems.push(`"${node.id}" does not show "${text}"`);
    }
  }
  for (const edge of doc.edges) {
    const label = edge.kind === 'edgeWithButton' ? edge.buttonLabel ?? edge.label : edge.label;
    if (label && !texts.lines.includes(label)) problems.push(`line "${edge.id}" does not show "${label}"`);
  }
  return problems;
}

/** Checks one slide position: what it shows, what it hides, and whether everything is in view. */
async function findSlideProblems(page, doc, slideIndex, step) {
  const slide = doc.slides[slideIndex];
  const { shown, upcoming } = listShown(doc, slide, step);
  const waits = new Set((slide.steps ?? []).slice(step + 1).flatMap((later) => later.showEdges ?? []));
  const dots = doc.edges.filter(
    (edge) => edge.kind === 'animatedSvg' && shown.includes(edge.source) && shown.includes(edge.target) && !waits.has(edge.id)
  ).length;
  return page.evaluate(
    ({ shown, upcoming, dots, title, caption, minZoom, coversAll }) => {
      const problems = [];
      const moving = document.querySelectorAll('[data-pmd-animated-dot]').length;
      if (moving !== dots) problems.push(`draws ${moving} moving dots instead of ${dots}`);
      const banner = document.querySelector('[data-pmd-slide-title-banner]');
      if (!banner?.textContent.includes(title)) problems.push('does not show its title');
      if (caption && !banner?.textContent.includes(caption)) problems.push(`does not show the caption "${caption}"`);
      const canvas = document.querySelector('.react-flow').getBoundingClientRect();
      const covers = [
        ['title', banner],
        ['slide bar', document.querySelector('[data-pmd-slide-controls]')],
        ['view bar', document.querySelector('.react-flow__panel.bottom.left')],
        ['minimap', document.querySelector('.react-flow__minimap')],
      ].filter(([, element]) => element);
      const parts = [];
      for (const card of document.querySelectorAll('.react-flow__node')) {
        const { id } = card.dataset;
        const style = getComputedStyle(card);
        if (shown.includes(id)) {
          if (style.visibility !== 'visible' || Number(style.opacity) !== 1 || card.inert) problems.push(`does not show "${id}" clearly`);
          parts.push(card, ...card.querySelectorAll('[data-pmd-appendix]'));
        } else {
          const wanted = upcoming.includes(id) ? '0' : '0.22';
          if (style.opacity !== wanted) problems.push(`draws "${id}" with opacity ${style.opacity} instead of ${wanted}`);
          if (style.pointerEvents !== 'none' || !card.inert) problems.push(`lets a reader use the hidden card "${id}"`);
        }
      }
      for (const part of parts) {
        const a = part.getBoundingClientRect();
        const id = part.closest('.react-flow__node').dataset.id;
        if (a.left < canvas.left - 1 || a.right > canvas.right + 1 || a.top < canvas.top - 1 || a.bottom > canvas.bottom + 1) {
          problems.push(`cuts off "${id}"`);
        }
        for (const [name, element] of covers) {
          const b = element.getBoundingClientRect();
          if (a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1) {
            problems.push(`puts the ${name} over "${id}"`);
          }
        }
      }
      for (const control of document.querySelectorAll('[data-pmd-edge-button]')) {
        if (Number(getComputedStyle(control.parentElement).opacity) < 0.9 && control.tabIndex !== -1) {
          problems.push(`lets the hidden button "${control.textContent}" take focus`);
        }
      }
      const zoom = new DOMMatrix(getComputedStyle(document.querySelector('.react-flow__viewport')).transform).a;
      // A slide that shows every card cannot be larger than Overview.
      if (!coversAll && zoom < minZoom) {
        problems.push(`draws text too small (zoom ${Math.round(zoom * 100)}%); target fewer cards or pin them closer`);
      }
      return problems;
    },
    {
      shown,
      upcoming,
      dots,
      title: slide.title,
      caption: slide.steps?.[step]?.caption ?? slide.caption,
      minZoom: MIN_SLIDE_ZOOM,
      coversAll: shown.length + upcoming.length === doc.nodes.length,
    }
  );
}

/**
 * Checks every view of one diagram.
 *
 * @param {import('playwright').Browser} browser Running browser.
 * @param {object} doc Parsed diagram.
 * @param {string} viewerUrl `file://` address of the page.
 * @param {string} artifactsDir Folder for the pictures.
 * @returns {Promise<string[]>} One message per problem.
 */
async function verifyDiagram(browser, doc, viewerUrl, artifactsDir) {
  const problems = [];
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const blocked = await blockNetwork(context);
  try {
    const page = await context.newPage();
    page.on('pageerror', (err) => problems.push(`page error: ${err.message}`));
    page.on('console', (msg) => msg.type() === 'error' && problems.push(`console error: ${msg.text()}`));
    const open = async (view) => {
      await page.goto('about:blank');
      await page.goto(`${viewerUrl}#/${doc.id}/${view}`);
      await page.locator('.react-flow__node').first().waitFor({ state: 'attached' });
      await page.waitForTimeout(400);
    };
    const capture = (name) => page.screenshot({ path: path.join(artifactsDir, `${doc.id}-${name}.png`) });

    await open('overview');
    problems.push(...(await findMissing(page, doc)), ...(await page.evaluate(findDefects, { doc, layoutHint: LAYOUT_HINT })));
    await capture('overview');

    for (const [slideIndex, slide] of (doc.slides ?? []).entries()) {
      const steps = slide.steps?.length ?? 1;
      for (let step = 0; step < steps; step += 1) {
        await open(`slide/${slideIndex + 1}/step/${step + 1}`);
        const place = `slide ${slideIndex + 1}${steps > 1 ? ` step ${step + 1}` : ''}`;
        const found = await findSlideProblems(page, doc, slideIndex, step);
        problems.push(...found.map((problem) => `${place} ${problem}`));
      }
      await capture(`slide-${slideIndex + 1}`);
    }
  } catch (err) {
    problems.push(err.message);
  } finally {
    await context.close();
  }
  if (blocked.length > 0) problems.push(`requested the network: ${blocked.join(', ')}`);
  return [...new Set(problems)].map((problem) => `${doc.id}: ${problem}`);
}

/**
 * Checks every view of several diagrams that one built page holds.
 *
 * @param {object} options What to check.
 * @param {string} options.html Built page.
 * @param {object[]} options.docs Parsed diagrams of that page.
 * @param {string} options.artifactsDir Folder for the pictures. Its old content is deleted.
 * @returns {Promise<string[]>} One message per problem; empty when every view reads well.
 * @throws {Error} When no Chromium, Chrome, or Edge starts.
 */
export async function checkPictures({ html, docs, artifactsDir }) {
  const browser = await launchChromium();
  // Old pictures of deleted diagrams would mislead a reviewer.
  fs.rmSync(artifactsDir, { recursive: true, force: true });
  // The pictures show a user's diagrams, so other accounts on a shared computer must not read them.
  fs.mkdirSync(artifactsDir, { recursive: true, mode: 0o700 });
  const viewerUrl = pathToFileURL(html).toString();
  const queue = [...docs];
  const problems = [];
  try {
    await Promise.all(
      Array.from({ length: PARALLEL_PAGES }, async () => {
        while (queue.length > 0) problems.push(...(await verifyDiagram(browser, queue.shift(), viewerUrl, artifactsDir)));
      })
    );
  } finally {
    await browser.close();
  }
  return problems;
}

/** Checks the folder that `PMD_WORKDIR` names, and writes the pictures to the folder given as the argument. */
async function main() {
  const artifactsDir = process.argv[2];
  // Without a browser the page still works, so the build reports the gap instead of failing.
  try {
    await (await launchChromium()).close();
  } catch (err) {
    console.log(`Picture not checked: ${err.message}`);
    return;
  }
  const problems = await checkPictures({ html: DIST_HTML, docs: readDiagrams(), artifactsDir });
  if (problems.length === 0) {
    console.log(`Picture check passed. Pictures of each view: ${artifactsDir}`);
    return;
  }
  console.error(
    [
      'The page is written, but parts of it are hard to read:',
      ...problems.map((problem) => `  - ${problem}`),
      `Pictures of each view: ${artifactsDir}`,
      'Fix each problem in the diagram files and build again. Never remove or merge cards or facts to pass.',
      'After three tries, tell the person what is left.',
    ].join('\n')
  );
  process.exit(1);
}

if (isCommand(import.meta.url)) {
  main().catch((err) => {
    console.error(`Picture check failed: ${err.message}`);
    process.exit(1);
  });
}
