/**
 * Checks every control, shortcut, and address of the built viewer.
 *
 * Architectural Purpose:
 *   Proves the promises in `010-docs/030-user-guide.md` one scenario at a time, and
 *   compares the control names and shortcuts in the guide with the viewer. The look of
 *   each diagram belongs to `030-visual-verify.mjs`.
 *
 * Approach & Invariants:
 *   Runs each scenario on its own page over `file://`, several at a time. On a Mac it
 *   runs all of them twice: in Chromium for Chrome, and in WebKit for Safari. Every
 *   scenario fails on a page error, a console error, or any network request. The
 *   scenarios drive the examples; a scenario whose example was deleted is
 *   skipped, and the last line reports how many.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { MADE_WITH, TOOL_AUTHOR_URL } from '../040-scripts/040-credits.mjs';
import { blockNetwork, launchChromium, launchWebKit } from '../040-scripts/030-browser.mjs';
import { DIST_HTML, ROOT, assertFreshBuild, readDiagrams } from '../040-scripts/060-project-files.mjs';

const VIEWER_URL = pathToFileURL(DIST_HTML).toString();
// Four pages keep the run short without starving camera timing on small CI machines.
const PARALLEL_PAGES = 4;

const DOCS = readDiagrams();
const HUB = '020-start-here-hub';
const ORDERS = '080-orders-data-model';
const VPC = '040-multi-az-vpc';
const MICROSERVICES = '060-microservices-event-driven';
const BLOCKS = '990-building-blocks';
const SLIDES_ID = '110-presentation-slide-layouts';
const SLIDES = `#/${SLIDES_ID}`;
// Slide 3 of Presentation Slide Layouts reveals these nodes and reply line step by step.
const TIMELINE = ['sp-req', 'sp-queue', 'sp-ledger'];
const TIMELINE_EDGES = ['e-sp-2', 'e-sp-reply'];

const button = (page, label) => page.locator(`button[aria-label="${label}"]`);
const toggle = (page) => page.locator('[data-pmd-slide-toggle]');
const counter = (page) => page.locator('[data-pmd-slide-counter]');
const card = (page, id) => page.locator(`.react-flow__node[data-id="${id}"]`);
const back = (page) => page.locator('[data-pmd-back="true"]');
const drawer = (page) => page.locator('[data-pmd-detail-drawer="true"]');
const editLayout = (page) => page.locator('aside[aria-label="Edit Layout panel"]');
const settings = (page) => page.locator('[data-pmd-settings="true"]');
const settingsPanel = (page) => page.locator('[data-pmd-settings-panel="true"]');
const rightBar = (page) => page.locator('[data-pmd-right-bar="true"]');
const search = (page) => page.locator('input[aria-label="Search cards"]');
const results = (page) => page.locator('[data-pmd-search-result]');
const presets = (page) => page.locator('select[aria-label="Zoom preset"]');
const selected = (page) => page.locator('select[aria-label="Select diagram"]').inputValue();
const address = (page) => page.evaluate(() => window.location.hash);
const about = (page) => page.locator('[data-pmd-about="true"]');
const shortcuts = (page) => page.locator('[data-pmd-shortcuts-popover="true"]');
const zoomOf = (page) =>
  page.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector('.react-flow__viewport')).transform).a);
const cameraOf = (page) => page.evaluate(() => document.querySelector('.react-flow__viewport').style.transform);
const focusName = (page) =>
  page.evaluate(() => document.activeElement?.getAttribute('data-id') ?? document.activeElement?.getAttribute('aria-label'));

/**
 * Waits until the camera stops, so slow machines never read a half-finished move.
 *
 * @param {import('playwright').Page} page Page to watch.
 */
const settle = (page) =>
  page.evaluate(async () => {
    const camera = () => document.querySelector('.react-flow__viewport').style.transform;
    // A move can start 120ms after its trigger, so one unchanged sample proves nothing; wait for three.
    let last = '';
    for (let still = 0; still < 3; ) {
      await new Promise((resolve) => setTimeout(resolve, 80));
      // A glide advances only when a frame is drawn, and a busy computer can hold frames back
      // while timers still fire. So each sample also waits for two drawn frames.
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      still = camera() === last ? still + 1 : 0;
      last = camera();
    }
  });
const openSettings = async (page) => {
  if (!(await settingsPanel(page).count())) await settings(page).click();
};
const openEditLayout = async (page) => {
  if (!(await editLayout(page).count())) {
    await openSettings(page);
    await page.locator('[data-pmd-edit-layout]').click();
  }
};
const move = async (page, action) => {
  await action();
  await settle(page);
};
const openDiagram = (page, id) =>
  move(page, () => page.locator('select[aria-label="Select diagram"]').selectOption(id));
const open = async (page, hash) => {
  await page.goto('about:blank');
  await page.goto(`${VIEWER_URL}${hash}`);
  await page.locator('.react-flow__node').first().waitFor({ state: 'attached' });
  await settle(page);
};
const marquee = (page) => page.locator('[data-pmd-marquee]');

/**
 * Presses a mouse button and drags, without releasing it.
 *
 * @param {import('playwright').Page} page Page to drag on.
 * @param {[number, number]} from Start in window pixels.
 * @param {[number, number]} to End in window pixels.
 * @param {'left' | 'right'} mouseButton Button to hold.
 */
const dragTo = async (page, from, to, mouseButton) => {
  await page.mouse.move(...from);
  await page.mouse.down({ button: mouseButton });
  await page.mouse.move(...to, { steps: 5 });
};
const drawBox = (page, from, to, mouseButton = 'right') =>
  move(page, async () => {
    await dragTo(page, from, to, mouseButton);
    await page.mouse.up({ button: mouseButton });
  });
const doubleRightClick = (page, x, y) =>
  move(page, async () => {
    await page.mouse.click(x, y, { button: 'right' });
    await page.mouse.click(x, y, { button: 'right' });
  });

/**
 * Reads the camera as numbers, so a check can allow for rounding.
 *
 * @param {import('playwright').Page} page Page with a canvas.
 * @returns {Promise<{ x: number, y: number, zoom: number, left: number, top: number, width: number, height: number }>}
 *   Camera, and the canvas in window pixels.
 */
const viewOf = (page) =>
  page.evaluate(() => {
    const { a, e, f } = new DOMMatrix(getComputedStyle(document.querySelector('.react-flow__viewport')).transform);
    const { left, top, width, height } = document.querySelector('.react-flow').getBoundingClientRect();
    return { x: e, y: f, zoom: a, left, top, width, height };
  });
const assertSameView = (actual, expected, message) => {
  // React Flow rounds margins to whole pixels, so two equal requests can differ by one.
  const off = ['x', 'y', 'zoom'].filter((key) => Math.abs(actual[key] - expected[key]) > (key === 'zoom' ? 0.001 : 1.5));
  assert.deepEqual(off, [], `${message}: ${JSON.stringify(actual)} instead of ${JSON.stringify(expected)}`);
};
/** Finds a spot of bare canvas, so a check never depends on where an example puts its cards. */
const emptySpot = (page) =>
  page.evaluate(() => {
    const canvas = document.querySelector('.react-flow').getBoundingClientRect();
    for (let y = canvas.top + 60; y < canvas.bottom - 60; y += 15) {
      for (let x = canvas.left + 30; x < canvas.right - 260; x += 15) {
        const isBare = [0, 60].every((step) => document.elementFromPoint(x + step, y)?.classList.contains('react-flow__pane'));
        if (isBare) return [x, y];
      }
    }
    throw new Error('no empty canvas');
  });
const next = (page) => move(page, () => button(page, 'Next step or slide').click());

/**
 * Reads what a viewer can see, reach, and hear at the current deck position.
 *
 * @param {import('playwright').Page} page Page that shows a deck.
 * @returns {Promise<object>} Card visibility, drawn edges, camera, and counters.
 */
const readDeck = (page) =>
  page.evaluate(() => {
    const nodes = [...document.querySelectorAll('.react-flow__node')];
    const state = (el) => {
      const style = getComputedStyle(el);
      if (style.visibility === 'hidden') return 'hidden';
      return Number(style.opacity) > 0.9 ? 'shown' : 'dimmed';
    };
    const text = (selector) => document.querySelector(selector)?.textContent?.trim() ?? '';
    return {
      cards: Object.fromEntries(nodes.map((n) => [n.dataset.id, state(n)])),
      edges: [...document.querySelectorAll('.react-flow__edge')].map((e) => e.dataset.id),
      labels: text('.react-flow__edgelabel-renderer'),
      camera: document.querySelector('.react-flow__viewport').style.transform,
      counter: text('[data-pmd-slide-counter]'),
      step: text('[data-pmd-slide-step="true"]'),
      caption: text('[data-pmd-slide-caption="true"]'),
      announced: text('[data-pmd-live-region="true"]'),
    };
  });

/** Examples that each scenario drives. */
const NEEDS = {
  'reveal steps move forward and back without moving the camera': [SLIDES_ID],
  'a reply line waits for its own step': [SLIDES_ID],
  'upcoming cards and their lines are unreachable': [SLIDES_ID],
  'overview, search, and the slide picker respect reveal steps': [SLIDES_ID],
  'drill-down returns to the same slide and step': [HUB, ORDERS, SLIDES_ID],
  'addresses reopen a position and survive bad input': [HUB, ORDERS, SLIDES_ID],
  'switching diagrams never records a stale position': [HUB, SLIDES_ID],
  'guided tour runs from first slide to linked diagram and back': [HUB, ORDERS],
  'bottom bars never overlap while the detail drawer narrows the canvas': [SLIDES_ID],
  'returning from a linked diagram restores the slide behind Overview': [SLIDES_ID, ORDERS],
  'a linked diagram keeps its Back button after a reload': [HUB, ORDERS],
  'the hub gallery slide lists every other bundled diagram': [HUB],
  'search finds every text of a card and centers the match': [VPC],
  'keyboard shortcuts work, and form fields and the browser keep their own keys': [SLIDES_ID],
  'Escape closes one layer at a time': [SLIDES_ID],
  'cards and lines open with the keyboard and give focus back': [VPC],
  'the drawer shows the details of cards, lines, and ports': [VPC, MICROSERVICES, ORDERS],
  'zoom controls reach every level and Fit View shows the whole diagram': [VPC],
  'the minimap hides, moves the canvas, and stays closed on narrow windows': [VPC],
  'hovering a card keeps only its own lines and neighbors clear': [VPC],
  'pausing motion stops dots, status lights, and camera moves': [MICROSERVICES, ORDERS],
  'the header and the About panel show the logo': [VPC],
  'a Light or Dark choice beats the computer theme on the canvas': [VPC],
  'a clicked line stays at its height': [VPC],
  'a card shows a hand to drag it and a ring for the keyboard': [VPC],
  'screen readers hear what the arrow keys do in each kind of diagram': [VPC, BLOCKS],
  'Edit Layout lists every card and copies only moved ones': [VPC],
  'a right-button box fills the canvas, and a double right-click frames the view again': [VPC],
  'a box on a slide keeps the slide, and the next step frames it again': [SLIDES_ID],
  'a box leaves cards and the drawer alone, and left-drag and the wheel keep working': [VPC],
  'every button, dropdown, and text box explains itself in a tooltip': [HUB, ORDERS, SLIDES_ID, VPC],
  'slips, slow clicks, and canceled boxes move nothing': [VPC],
  'the browser menu opens in text boxes only': [VPC],
  'zooms glide gently instead of jumping': [VPC],
  'plus and minus zoom one step on the center of the canvas': [VPC],
  'Shift selects several cards to move, and a double-click zooms in on its spot': [VPC],
  'the user guide names only controls and shortcuts that exist': [HUB, ORDERS, SLIDES_ID, VPC, MICROSERVICES],
};

const SCENARIOS = {
  'reveal steps move forward and back without moving the camera': async (page) => {
    await openDiagram(page, SLIDES_ID);
    await next(page);
    await next(page);
    const first = await readDeck(page);
    assert.equal(first.counter, 'Slide 3 / 6');
    assert.equal(first.step, 'Step 1 of 3');
    assert.equal(first.cards['split-notes'], 'shown', 'an unlisted target must show from the start');
    assert.deepEqual(TIMELINE.map((id) => first.cards[id]), ['shown', 'shown', 'hidden']);
    assert.equal(first.cards['exec-summary'], 'dimmed', 'cards of other slides keep the dimmed look');

    const cut = await page.evaluate((ids) => {
      const canvas = document.querySelector('.react-flow').getBoundingClientRect();
      return ids.filter((id) => {
        const box = document.querySelector(`.react-flow__node[data-id="${id}"]`).getBoundingClientRect();
        return box.left < canvas.left || box.right > canvas.right || box.top < canvas.top || box.bottom > canvas.bottom;
      });
    }, TIMELINE);
    assert.deepEqual(cut, [], 'the first step must already frame every later card');

    await next(page);
    const second = await readDeck(page);
    assert.deepEqual(TIMELINE.map((id) => second.cards[id]), ['shown', 'shown', 'shown']);
    assert.notEqual(second.caption, first.caption, 'step caption did not replace the slide caption');
    assert.ok(second.announced.includes('Step 2 of 3') && second.announced.includes(second.caption));

    await next(page);
    const third = await readDeck(page);
    assert.deepEqual(TIMELINE.map((id) => third.cards[id]), ['shown', 'shown', 'shown']);
    assert.ok(third.edges.includes('e-sp-reply'), 'step 3 must reveal the delayed reply');
    assert.deepEqual([second.camera, third.camera], [first.camera, first.camera], 'camera moved between steps');

    await next(page);
    assert.equal((await readDeck(page)).counter, 'Slide 4 / 6');
    const isFramed = (id) =>
      card(page, id).evaluate((element) => {
        const [box, canvas] = [element, document.querySelector('.react-flow')].map((part) => part.getBoundingClientRect());
        return box.left >= canvas.left && box.right <= canvas.right && box.top >= canvas.top && box.bottom <= canvas.bottom;
      });
    assert.ok(await isFramed('rv-bank'), 'Next must move the camera to the next slide');
    await page.setViewportSize({ width: 900, height: 700 });
    await settle(page);
    assert.ok(await isFramed('rv-bank'), 'a smaller window must frame the slide again');
    await page.setViewportSize({ width: 1440, height: 900 });
    await settle(page);
    await move(page, () => page.keyboard.press('ArrowLeft'));
    const back = await readDeck(page);
    assert.deepEqual([back.counter, back.step], ['Slide 3 / 6', 'Step 3 of 3'], 'Prev must undo Next');
    await move(page, () => page.keyboard.press('ArrowLeft'));
    assert.deepEqual((await readDeck(page)).cards, second.cards);
  },

  'a reply line waits for its own step': async (page) => {
    const readStep = async (step) => {
      await page.goto(`${VIEWER_URL}${SLIDES}/slide/4/step/${step}`);
      await settle(page);
      return readDeck(page);
    };
    const before = await readStep(2);
    assert.equal(before.cards['rv-bank'], 'shown');
    assert.ok(before.edges.includes('e-rv-2') && !before.edges.includes('e-rv-reply'));
    await next(page);
    const after = await readDeck(page);
    assert.equal(after.step, 'Step 3 of 3');
    assert.ok(after.edges.includes('e-rv-reply'), 'the reply line never appeared');
    assert.deepEqual([after.cards, after.camera], [before.cards, before.camera], 'a line-only step changed the cards');
    await move(page, () => toggle(page).click());
    assert.ok((await readDeck(page)).edges.includes('e-rv-reply'), 'Overview must show every line');
  },

  'upcoming cards and their lines are unreachable': async (page) => {
    await openDiagram(page, SLIDES_ID);
    await next(page);
    await next(page);
    const state = await readDeck(page);
    for (const id of TIMELINE_EDGES) assert.ok(!state.edges.includes(id), `line ${id} is still drawn`);
    assert.ok(!/receipt/.test(state.labels), 'a hidden line left its label behind');
    const reachable = await page.evaluate((ids) => {
      const found = [];
      for (const id of ids) {
        const node = document.querySelector(`.react-flow__node[data-id="${id}"]`);
        node.focus();
        if (document.activeElement === node) found.push(`${id} takes focus`);
        const box = node.getBoundingClientRect();
        const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
        if (node.contains(hit)) found.push(`${id} takes clicks`);
      }
      return found;
    }, TIMELINE.slice(2));
    assert.deepEqual(reachable, []);
  },

  'overview, search, and the slide picker respect reveal steps': async (page) => {
    await openDiagram(page, SLIDES_ID);
    await next(page);
    await next(page);
    await next(page);
    await move(page, () => toggle(page).click());
    const overview = await readDeck(page);
    assert.ok(Object.values(overview.cards).every((s) => s === 'shown'), 'Overview must show every card');
    for (const id of TIMELINE_EDGES) assert.ok(overview.edges.includes(id), `Overview lost line ${id}`);
    const first = page.locator('.react-flow__node:not(.react-flow__node-labeledGroup)').first();
    const place = () => first.evaluate((card) => card.style.transform);
    const before = await place();
    await first.click();
    await move(page, () => page.keyboard.press('ArrowRight'));
    assert.equal(await place(), before, 'an arrow key moved the selected card');
    assert.equal((await readDeck(page)).step, 'Step 2 of 3', 'presenting again must resume the same step');
    // The button takes another path than the arrow keys, so it needs its own check.
    await move(page, () => toggle(page).click());
    await move(page, () => toggle(page).click());
    assert.equal((await readDeck(page)).step, 'Step 2 of 3', 'Present Slides must resume the same step');

    await page.keyboard.press('Home');
    await page.locator('input[aria-label="Search cards"]').fill('rv-bank');
    await move(page, () => results(page).first().click());
    const found = await readDeck(page);
    assert.deepEqual([found.step, found.cards['rv-bank']], ['Step 2 of 3', 'shown'], 'search must reveal its match');

    await counter(page).click();
    await move(page, () => page.locator('[data-pmd-slide-picker="true"] button').nth(2).click());
    assert.equal((await readDeck(page)).step, 'Step 1 of 3', 'the picker must open a slide on its first step');
    assert.match(await focusName(page), /choose a slide/, 'choosing a slide must give focus back to the counter');
    await move(page, () => page.keyboard.press('Home'));
    assert.equal(await button(page, 'Previous step or slide').getAttribute('aria-disabled'), 'true');
    await move(page, () => page.keyboard.press('End'));
    assert.equal(await button(page, 'Next step or slide').getAttribute('aria-disabled'), 'true');
  },

  'built HTML carries the credit and license notices': async () => {
    const html = fs.readFileSync(DIST_HTML, 'utf8');
    const banner = html.slice(0, html.indexOf('<html'));
    for (const value of [MADE_WITH.creator, MADE_WITH.website, MADE_WITH.repository]) {
      assert.ok(banner.includes(value), `HTML banner misses ${value}`);
      assert.ok(html.includes(`content="${value}"`), `HTML metadata misses ${value}`);
    }
    const start = html.indexOf('id="pmd-licenses"');
    const notices = html.slice(start, html.indexOf('</script>', start));
    for (const pkg of ['react', 'react-dom', 'scheduler', '@xyflow/react', '@xyflow/system', 'zustand', 'd3-ease', 'tailwindcss']) {
      assert.match(notices, new RegExp(`(^|\\n|>)${pkg} \\d+\\.\\d+`), `license notices miss ${pkg}`);
    }
    // Every notice must carry the text of a license, because a name alone does not meet its terms.
    for (const notice of notices.slice(notices.indexOf('>') + 1).split(`\n\n${'-'.repeat(40)}\n\n`)) {
      assert.match(notice, /permission notice|Permission to use|Redistribution and use/i, `no license text in: ${notice.slice(0, 60)}`);
    }
  },

  'drill-down returns to the same slide and step': async (page) => {
    await open(page, `#/${HUB}/slide/2`);
    assert.equal(await back(page).count(), 0);
    await move(page, () => page.locator(`[data-pmd-diagram-link="${ORDERS}"]`).click());
    assert.equal(await selected(page), ORDERS);
    assert.match(await back(page).innerText(), /Back to Start Here: Examples/);
    assert.equal(await page.locator('[data-pmd-detail-drawer="true"]').count(), 0);
    await move(page, () => back(page).click());
    assert.equal(await selected(page), HUB);
    assert.equal(await back(page).count(), 0);
    assert.equal((await readDeck(page)).counter, 'Slide 2 / 3');

    // Enter through the drawer, from a deck position, and return with the browser's Back button.
    await page.goto(`${VIEWER_URL}${SLIDES}/slide/3/step/3`);
    await settle(page);
    const before = await readDeck(page);
    await openDiagram(page, HUB);
    await move(page, () => page.keyboard.press('0'));
    await page.locator('[data-pmd-node="hub-er"]').click({ position: { x: 60, y: 40 } });
    await move(page, () => drawer(page).getByRole('button', { name: 'Open diagram: Orders Data Model' }).click());
    assert.equal(await back(page).count(), 1);
    await move(page, () => page.goBack());
    await move(page, () => page.goBack());
    assert.deepEqual(await readDeck(page), before);
  },

  'addresses reopen a position and survive bad input': async (page) => {
    const first = DOCS[0];
    const homeAddr = first.initialView === 'slides' && first.slides?.length ? `#/${first.id}/slide/1` : `#/${first.id}/overview`;
    const firstStep = homeAddr.endsWith('/slide/1') && first.slides[0].steps ? `Step 1 of ${first.slides[0].steps.length}` : '';
    const cases = {
      [`${SLIDES}/slide/3/step/3`]: [`${SLIDES}/slide/3/step/3`, 'Step 3 of 3'],
      [`${SLIDES}/slide/99/step/99`]: [`${SLIDES}/slide/6`, ''],
      [`${SLIDES}/slide/0`]: [`${SLIDES}/slide/1`, ''],
      [`${SLIDES}/overview`]: [`${SLIDES}/overview`, ''],
      [SLIDES]: [`${SLIDES}/slide/1`, ''],
      [`${SLIDES}/slide/3`]: [`${SLIDES}/slide/3`, 'Step 1 of 3'],
      [`${SLIDES}/zzz`]: [`${SLIDES}/slide/1`, ''],
      [`#/${ORDERS}/slide/2`]: [`#/${ORDERS}/slide/2`, ''],
      '#/999-missing/slide/2': [homeAddr, firstStep],
      '#nonsense': [homeAddr, firstStep],
      '': [homeAddr, firstStep],
    };
    for (const [input, [expected, step]] of Object.entries(cases)) {
      await page.goto('about:blank');
      await page.goto(`${VIEWER_URL}${input}`);
      await page.locator('.react-flow__node').first().waitFor();
      await settle(page);
      assert.deepEqual([await address(page), (await readDeck(page)).step], [expected, step], `opened ${input}`);
    }
    await page.goto(`${VIEWER_URL}${SLIDES}/slide/5`);
    await move(page, () => page.reload());
    assert.equal((await readDeck(page)).counter, 'Slide 5 / 6', 'reload lost the slide');
    await move(page, () => page.evaluate((hash) => { window.location.hash = hash; }, `${SLIDES}/slide/3/step/2`));
    assert.equal((await readDeck(page)).step, 'Step 2 of 3', 'a hand-edited address was ignored');
  },

  'switching diagrams never records a stale position': async (page) => {
    await page.goto(`${VIEWER_URL}${SLIDES}/slide/5`);
    await settle(page);
    await page.evaluate(() => {
      const original = window.history.replaceState;
      window.recorded = [];
      window.history.replaceState = function record(state, title, url) {
        window.recorded.push(url);
        return original.call(this, state, title, url);
      };
    });
    await openDiagram(page, HUB);
    await move(page, () => page.goBack());
    const recorded = await page.evaluate(() => window.recorded);
    assert.deepEqual([...new Set(recorded)], [`#/${HUB}/slide/1`, `${SLIDES}/slide/5`]);
  },

  'guided tour runs from first slide to linked diagram and back': async (page) => {
    await open(page, `#/${HUB}/slide/1`);
    const seen = new Set();
    for (let press = 0; press < 20 && (await button(page, 'Next step or slide').getAttribute('aria-disabled')) !== 'true'; press += 1) {
      const { counter: place } = await readDeck(page);
      if (place === 'Slide 2 / 3' && !seen.has(place)) {
        await move(page, () => page.locator(`[data-pmd-diagram-link="${ORDERS}"]`).click());
        assert.equal(await selected(page), ORDERS);
        await move(page, () => back(page).click());
        assert.equal((await readDeck(page)).counter, 'Slide 2 / 3', 'the tour lost its place');
      }
      seen.add(place);
      await next(page);
    }
    assert.deepEqual([...seen, (await readDeck(page)).counter], ['Slide 1 / 3', 'Slide 2 / 3', 'Slide 3 / 3']);
  },

  'info popup shows safe links and licenses, and closes by layer': async (page) => {
    // Overview leaves empty canvas to click, with no slide title in the way.
    await open(page, `#/${DOCS[0].id}/overview`);
    await button(page, 'Toggle about panel').click();
    const text = await about(page).innerText();
    assert.ok(text.includes(MADE_WITH.creator) && text.includes('MIT license'));
    const links = await about(page).locator('a').evaluateAll((els) =>
      els.map((a) => ({ href: a.getAttribute('href'), target: a.target, rel: a.rel }))
    );
    assert.deepEqual(links.map((l) => l.href), [MADE_WITH.website, `${MADE_WITH.website}/how-to/`, MADE_WITH.repository, TOOL_AUTHOR_URL]);
    assert.ok(links.every((l) => l.target === '_blank' && l.rel.includes('noopener') && l.rel.includes('noreferrer')));
    await about(page).getByRole('button', { name: 'Show licenses' }).click();
    assert.match(await about(page).locator('[data-pmd-licenses="true"]').innerText(), /Permission is hereby granted/);

    await page.locator('.react-flow__pane').click({ position: { x: 700, y: 20 } });
    assert.equal(await about(page).count(), 0, 'canvas click left the popup open');
    await button(page, 'Toggle about panel').click();
    await page.keyboard.press('?');
    assert.equal(await about(page).count(), 0, 'shortcuts popup opened over the info popup');
    assert.equal(await shortcuts(page).count(), 1);
    await settings(page).click();
    assert.equal(await shortcuts(page).count(), 0, 'settings popup left shortcuts open');
    assert.equal(await settingsPanel(page).count(), 1);
    await button(page, 'Toggle about panel').click();
    assert.equal(await settingsPanel(page).count(), 0, 'about popup left settings open');
    await page.keyboard.press('Escape');
    assert.equal(await about(page).count(), 0, 'Escape left the info popup open');
    await settings(page).click();
    await page.keyboard.press('Escape');
    assert.equal(await settingsPanel(page).count(), 0, 'Escape left the settings popup open');
    await settings(page).click();
    await page.locator('.react-flow__pane').click({ position: { x: 700, y: 20 } });
    assert.equal(await settingsPanel(page).count(), 0, 'canvas click left the settings popup open');
  },

  'bottom bars never overlap while the detail drawer narrows the canvas': async (page) => {
    await page.locator('select[aria-label="Select diagram"]').selectOption(SLIDES_ID);
    const readLayout = () =>
      page.evaluate(() => {
        const rect = (sel) => document.querySelector(sel)?.getBoundingClientRect() ?? null;
        const left = rect('.react-flow__panel.bottom.left');
        const center = rect('[data-pmd-slide-controls="true"]');
        const right = rect('[data-pmd-right-bar="true"]');
        const attrib = rect('.react-flow__attribution');
        const overlaps = (a, b) =>
          a && b && a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5;
        return {
          leftCenter: Math.max(center.left - left.right, left.top - center.bottom),
          rightCenter: Math.max(right.left - center.right, right.top - center.bottom),
          rightAttrib: overlaps(right, attrib),
          leftRight: overlaps(left, right),
        };
      });
    // Includes the widths just above and below each point where the bars change their layout.
    for (const width of [1440, 1280, 1180, 1179, 1024, 801, 799, 600, 390]) {
      await move(page, () => page.setViewportSize({ width, height: 900 }));
      const plain = await readLayout();
      assert.ok(plain.leftCenter >= 0, `bottom-left and center overlap by ${-plain.leftCenter}px at ${width}px`);
      assert.ok(plain.rightCenter >= 0, `bottom-right and center overlap by ${-plain.rightCenter}px at ${width}px`);
      assert.equal(plain.rightAttrib, false, `bottom-right dock overlaps React Flow attribution at ${width}px`);
      assert.equal(plain.leftRight, false, `bottom-left and bottom-right bars overlap at ${width}px`);
      await page.locator('[data-pmd-node="exec-summary"]').click({ position: { x: 40, y: 30 } });
      await page.locator('[data-pmd-detail-drawer="true"]').waitFor();
      const beside = await readLayout();
      assert.ok(beside.leftCenter >= 0, `bottom-left and center overlap by ${-beside.leftCenter}px at ${width}px beside the drawer`);
      assert.ok(beside.rightCenter >= 0, `bottom-right and center overlap by ${-beside.rightCenter}px at ${width}px beside the drawer`);
      assert.equal(beside.rightAttrib, false, `bottom-right dock overlaps attribution at ${width}px beside the drawer`);
      assert.equal(beside.leftRight, false, `bottom-left and bottom-right bars overlap at ${width}px beside the drawer`);
      const sideways = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      assert.ok(sideways <= 0, `the page scrolls sideways at ${width}px`);
      await page.keyboard.press('Escape');
    }
  },

  'returning from a linked diagram restores the slide behind Overview': async (page) => {
    await open(page, `${SLIDES}/slide/3/step/3`);
    await move(page, () => toggle(page).click());
    await openDiagram(page, ORDERS);
    await move(page, () => page.goBack());
    assert.equal(await address(page), `${SLIDES}/overview`);
    await move(page, () => page.keyboard.press('ArrowRight'));
    assert.deepEqual([(await readDeck(page)).counter, (await readDeck(page)).step], ['Slide 3 / 6', 'Step 3 of 3']);
  },

  'a linked diagram keeps its Back button after a reload': async (page) => {
    await open(page, `#/${HUB}/slide/2`);
    await move(page, () => page.locator(`[data-pmd-diagram-link="${ORDERS}"]`).click());
    await move(page, () => page.reload());
    assert.match(await back(page).innerText(), /Back to Start Here: Examples/);
  },

  'the hub gallery slide lists every other bundled diagram': async (page) => {
    await open(page, `#/${HUB}/slide/2`);
    const hub = DOCS.find((doc) => doc.id === HUB);
    const slide1Targets = new Set(hub.slides[1].targetIds);
    const linked = new Set(
      hub.nodes.filter((node) => slide1Targets.has(node.id) && node.opensDiagram).map((node) => node.opensDiagram)
    );
    const expected = DOCS.filter((doc) => doc.id !== HUB).map((doc) => doc.id).sort();
    assert.deepEqual([...linked].sort(), expected, 'Hub Slide 2 must link to every other bundled diagram');
    for (const id of expected) {
      assert.equal(await page.locator(`[data-pmd-diagram-link="${id}"]`).count(), 1, `missing Open button for ${id}`);
    }
  },

  'search finds every text of a card and centers the match': async (page) => {
    await open(page, `#/${VPC}/overview`);
    const target = DOCS.find((doc) => doc.id === VPC).nodes.find((node) => node.id === 'db-standby');
    for (const query of [target.title, target.subtitle, target.id]) {
      await search(page).fill(query);
      assert.equal(await results(page).count(), 1, `"${query}" must find one card`);
    }
    await search(page).fill(target.tag);
    assert.ok((await results(page).allInnerTexts()).some((text) => text.includes(target.title)), 'the tag finds nothing');
    await search(page).fill('zzz');
    assert.equal(await results(page).count(), 0);
    await search(page).fill(target.title);
    await page.keyboard.press('ArrowDown');
    await move(page, () => page.keyboard.press('Enter'));
    assert.ok((await drawer(page).innerText()).includes(target.title));
    const offset = await page.evaluate((id) => {
      const canvas = document.querySelector('.react-flow').getBoundingClientRect();
      const box = document.querySelector(`.react-flow__node[data-id="${id}"]`).getBoundingClientRect();
      return Math.abs(canvas.left + canvas.width / 2 - (box.left + box.width / 2));
    }, target.id);
    assert.ok(offset < 130, `the match sits ${Math.round(offset)}px away from the center`);

    // Enter alone takes the first match, as the user guide says.
    await search(page).fill('database');
    const first = (await results(page).first().locator('span').first().innerText()).trim();
    assert.ok((await results(page).count()) > 1, 'the query must match several cards');
    await move(page, () => page.keyboard.press('Enter'));
    assert.equal(await drawer(page).locator('h2').innerText(), first, 'Enter did not open the first match');
  },

  'keyboard shortcuts work, and form fields and the browser keep their own keys': async (page) => {
    await open(page, `${SLIDES}/slide/3/step/1`);
    for (const keys of ['/', 'ControlOrMeta+k']) {
      await page.keyboard.press(keys);
      assert.equal(await focusName(page), 'Search cards', `${keys} must focus the search box`);
      await page.keyboard.press('ArrowRight');
      assert.equal((await readDeck(page)).counter, 'Slide 3 / 6', 'typing in the search box moved the deck');
      await page.keyboard.press('Escape');
      assert.notEqual(await focusName(page), 'Search cards');
      assert.equal((await readDeck(page)).counter, 'Slide 3 / 6');
      assert.ok(await page.locator('[data-pmd-slide-title-banner]').count(), 'Escape in the search box left the slides');
    }
    await presets(page).focus();
    await page.keyboard.press('Home');
    await page.locator('select[aria-label="Select diagram"]').focus();
    assert.equal((await readDeck(page)).counter, 'Slide 3 / 6', 'a menu lost its Home key');
    await page.evaluate(() => document.activeElement.blur());
    const taken = await page.evaluate(() =>
      [
        { altKey: true, key: 'ArrowLeft' },
        { metaKey: true, key: 'ArrowLeft' },
        ...['0', '+', '=', '-'].flatMap((key) => [{ ctrlKey: true, key }, { metaKey: true, key }]),
      ]
        .map((init) => new KeyboardEvent('keydown', { ...init, bubbles: true, cancelable: true }))
        .filter((event) => !window.dispatchEvent(event)).length
    );
    assert.equal(taken, 0, 'the viewer blocked a browser shortcut');
    await move(page, () => page.keyboard.press('End'));
    assert.equal((await readDeck(page)).counter, 'Slide 6 / 6');
    await move(page, () => page.keyboard.press('Home'));
    assert.equal((await readDeck(page)).counter, 'Slide 1 / 6');
    await move(page, () => page.keyboard.press('0'));
    assert.equal(await address(page), `${SLIDES}/overview`);
    await page.keyboard.press('?');
    assert.equal(await shortcuts(page).count(), 1, '? must open the shortcut list');
  },

  'Escape closes one layer at a time': async (page) => {
    await open(page, `${SLIDES}/slide/6`);
    await openEditLayout(page);
    await card(page, 'example-guide').click({ position: { x: 60, y: 60 } });
    await page.keyboard.press('?');
    const listOpen = async () => [
      await shortcuts(page).count(),
      await drawer(page).count(),
      await editLayout(page).count(),
      await page.locator('[data-pmd-slide-title-banner]').count(),
    ];
    assert.deepEqual(await listOpen(), [1, 1, 1, 1]);
    for (const expected of [[0, 1, 1, 1], [0, 0, 1, 1], [0, 0, 0, 1], [0, 0, 0, 0]]) {
      await page.keyboard.press('Escape');
      assert.deepEqual(await listOpen(), expected);
    }
    await move(page, () => toggle(page).click());
    await counter(page).click();
    await page.mouse.click(300, 300, { button: 'right' });
    assert.equal(await page.locator('[data-pmd-slide-picker]').count(), 0, 'a right-click on the canvas must close the slide list');
    await counter(page).click();
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('[data-pmd-slide-picker]').count(), 0);
    assert.equal((await readDeck(page)).counter, 'Slide 6 / 6');
    assert.equal(await page.locator('[data-pmd-slide-title-banner]').count(), 1, 'closing the picker left the slides');
    await page.keyboard.press('?');
    await dragTo(page, [300, 300], [600, 500], 'right');
    assert.equal(await marquee(page).count(), 1);
    await page.keyboard.press('Escape');
    assert.deepEqual([await marquee(page).count(), await shortcuts(page).count()], [0, 1], 'the zoom box must close first and alone');
    await page.mouse.up({ button: 'right' });
  },

  'cards and lines open with the keyboard and give focus back': async (page) => {
    await open(page, `#/${VPC}/overview`);
    await card(page, 'db-standby').focus();
    await page.keyboard.press('Enter');
    assert.equal(await focusName(page), 'Close detail drawer');
    await page.keyboard.press('Escape');
    assert.equal(await focusName(page), 'db-standby');
    // Opening a second card must return focus to that card, not to the first one.
    await page.keyboard.press('Enter');
    await card(page, 'alb').focus();
    await page.keyboard.press('Enter');
    assert.equal(await focusName(page), 'Close detail drawer');
    await page.keyboard.press('Enter');
    assert.equal(await focusName(page), 'alb');
    await settings(page).focus();
    await page.keyboard.press('Enter');
    await page.locator('[data-pmd-edit-layout]').focus();
    await page.keyboard.press('Enter');
    assert.equal(await focusName(page), 'Close Edit Layout');
    await page.keyboard.press('Enter');
    assert.ok(await page.locator('[data-pmd-settings]:focus').count(), 'closing Edit Layout must give focus back to the Settings button');
    await page.locator('.react-flow__edge[data-id="e-alb-az2"]').focus();
    await page.keyboard.press('Enter');
    assert.match(await drawer(page).innerText(), /3 consecutive failed health checks/);
    await page.keyboard.press('Escape');
    // React Flow deletes only a selected card, so select it with a click first.
    await card(page, 'db-standby').click({ position: { x: 60, y: 40 } });
    // The test build of WebKit answers a real Backspace by leaving the page, so send only the event.
    await page.evaluate(() => {
      for (const type of ['keydown', 'keyup']) {
        document.activeElement.dispatchEvent(new KeyboardEvent(type, { key: 'Backspace', code: 'Backspace', bubbles: true, cancelable: true }));
      }
    });
    await settle(page);
    assert.equal(await card(page, 'db-standby').count(), 1, 'Backspace deleted a card');
  },

  'the drawer shows the details of cards, lines, and ports': async (page) => {
    await open(page, `#/${VPC}/overview`);
    const doc = DOCS.find((entry) => entry.id === VPC);
    const node = doc.nodes.find((entry) => entry.id === 'alb');
    const expectText = async (texts) => {
      const shown = await drawer(page).innerText();
      for (const text of texts) assert.ok(shown.includes(text), `the drawer misses "${text}"`);
    };
    await card(page, node.id).click({ position: { x: 60, y: 40 } });
    await expectText([node.title, node.subtitle, ...node.details]);
    await page.locator('.react-flow__pane').click({ position: { x: 30, y: 200 } });
    assert.equal(await drawer(page).count(), 0, 'a click on the canvas left the drawer open');
    const outside = { 'top bar': 'header', 'view bar': '[data-pmd-map]', minimap: '.react-flow__minimap' };
    for (const [name, selector] of Object.entries(outside)) {
      await page.keyboard.press('0');
      await settle(page);
      if (name === 'minimap' && !(await page.locator(selector).count())) await page.locator('[data-pmd-map]').click();
      await card(page, node.id).click({ position: { x: 60, y: 40 } });
      await drawer(page).locator('h2').click();
      assert.equal(await drawer(page).count(), 1, 'a click inside the drawer closed it');
      await page.locator(selector).click({ position: { x: 8, y: 8 } });
      assert.equal(await drawer(page).count(), 0, `a click on the ${name} left the drawer open`);
    }
    await card(page, node.id).click({ position: { x: 60, y: 40 } });
    await card(page, 'users').click({ position: { x: 60, y: 40 } });
    await expectText([doc.nodes.find((entry) => entry.id === 'users').title]);
    await page.mouse.move(30, 300);
    await page.mouse.down();
    await page.mouse.move(60, 330, { steps: 5 });
    await page.mouse.up();
    assert.equal(await drawer(page).count(), 1, 'moving the canvas closed the drawer');
    await page.locator('.react-flow__pane').click({ position: { x: 30, y: 200 } });
    const edge = doc.edges.find((entry) => entry.id === 'e-alb-az2');
    await page.locator('[data-pmd-edge-button="e-alb-az2"]').click();
    await expectText([edge.label, ...[edge.details].flat()]);
    await open(page, `#/${MICROSERVICES}/overview`);
    const microDoc = DOCS.find((entry) => entry.id === MICROSERVICES);
    const bus = microDoc.nodes.find((entry) => entry.id === 'service-bus');
    const port = bus.handles.find((handle) => handle.id === 'dlq');
    await page.locator('[data-pmd-button-handle="dlq"]').click();
    await expectText([port.label, port.actionNote]);
    await open(page, `#/${ORDERS}/overview`);
    const erDoc = DOCS.find((entry) => entry.id === ORDERS);
    const cust = erDoc.nodes.find((entry) => entry.id === 'customers');
    await card(page, cust.id).hover({ position: { x: 60, y: 40 } });
    await page.locator('.react-flow__node-toolbar').waitFor();
    assert.equal((await page.locator('.react-flow__node-toolbar').innerText()).trim(), cust.tooltip);
    await card(page, cust.id).click({ position: { x: 60, y: 40 } });
    assert.equal(await page.locator('.react-flow__node-toolbar').count(), 0, 'the hover note stayed over the open card');
    await page.locator('.react-flow__pane').click({ position: { x: 30, y: 200 } });
    const plain = erDoc.edges.find((entry) => (entry.kind ?? 'standard') === 'standard' && entry.details);
    const onLine = await page.evaluate((id) => {
      const path = document.querySelector(`.react-flow__edge[data-id="${id}"] .react-flow__edge-path`);
      const matrix = path.getScreenCTM();
      for (let part = 0.1; part < 1; part += 0.05) {
        const point = path.getPointAtLength(path.getTotalLength() * part).matrixTransform(matrix);
        if (document.elementFromPoint(point.x, point.y)?.closest(`.react-flow__edge[data-id="${id}"]`)) return { x: point.x, y: point.y };
      }
      return null;
    }, plain.id);
    assert.ok(onLine, `the line "${plain.id}" cannot be clicked`);
    await page.mouse.click(onLine.x, onLine.y);
    await expectText([plain.details].flat());
  },

  'zoom controls reach every level and Fit View shows the whole diagram': async (page) => {
    await open(page, `#/${VPC}/overview`);
    const fitted = await cameraOf(page);
    for (const level of [0.5, 0.75, 1, 1.25, 1.5, 2]) {
      await move(page, () => presets(page).selectOption(String(level)));
      assert.ok(Math.abs((await zoomOf(page)) - level) < 0.01, `the ${level * 100}% preset`);
    }
    const high = await zoomOf(page);
    await move(page, () => button(page, 'Zoom in').click());
    assert.ok((await zoomOf(page)) > high);
    await move(page, () => button(page, 'Zoom out').click());
    assert.ok((await zoomOf(page)) < high + 0.01);
    await page.locator('input[aria-label="Zoom slider"]').focus();
    await move(page, () => page.keyboard.press('Home'));
    assert.ok((await zoomOf(page)) < 0.1, 'the slider must reach the lowest zoom');
    await move(page, () => button(page, 'Zoom in').click());
    assert.ok((await zoomOf(page)) > 0.05, 'zooming in from the lowest level zoomed out');
    await move(page, () => presets(page).selectOption('fit'));
    assert.equal(await cameraOf(page), fitted, 'Fit View and the opening view differ');
  },

  'the minimap hides, moves the canvas, and stays closed on narrow windows': async (page) => {
    await open(page, `#/${VPC}/overview`);
    const map = page.locator('.react-flow__minimap');
    assert.equal(await map.count(), 0, 'the minimap must start hidden by default');
    await page.locator('[data-pmd-map]').click();
    assert.equal(await map.count(), 1);
    const [mapBox, dockBox] = await Promise.all([map.boundingBox(), rightBar(page).boundingBox()]);
    assert.ok(mapBox.y + mapBox.height <= dockBox.y + 1, 'the minimap must sit above the bottom-right dock');
    const before = await cameraOf(page);
    const box = await map.boundingBox();
    await page.mouse.move(box.x + 100, box.y + 70);
    await page.mouse.down();
    await page.mouse.move(box.x + 60, box.y + 60, { steps: 5 });
    await page.mouse.up();
    assert.notEqual(await cameraOf(page), before, 'dragging the minimap moved nothing');
    await page.locator('[data-pmd-map]').click();
    assert.equal(await map.count(), 0);
    await page.setViewportSize({ width: 600, height: 900 });
    await page.reload();
    assert.equal(await map.count(), 0, 'the minimap covers a narrow window');
    await page.locator('[data-pmd-map]').click();
    assert.equal(await map.count(), 1);
  },

  'hovering a card keeps only its own lines and neighbors clear': async (page) => {
    await open(page, `#/${VPC}/overview`);
    await card(page, 'app-az1').hover({ position: { x: 60, y: 40 } });
    await page.waitForTimeout(300);
    const clear = await page.evaluate(() => ({
      cards: [...document.querySelectorAll('.react-flow__node')].filter((n) => getComputedStyle(n).opacity === '1').map((n) => n.dataset.id),
      lines: [...document.querySelectorAll('.react-flow__edge')]
        .filter((e) => getComputedStyle(e.querySelector('.react-flow__edge-path')).opacity === '1')
        .map((e) => e.dataset.id),
    }));
    assert.deepEqual(clear.cards.sort(), ['app-az1', 'az1', 'db-primary', 'proxy-az1', 'vpc']);
    assert.deepEqual(clear.lines.sort(), ['e-app-db-1', 'e-proxy-app-1']);
    await page.mouse.move(2, 2);
    await page.waitForTimeout(300);
    assert.ok(Object.values((await readDeck(page)).cards).every((state) => state === 'shown'));
  },

  'the theme follows the system, cycles, and survives a reload': async (page) => {
    const isDark = () => page.evaluate(() => document.documentElement.classList.contains('dark'));
    await openSettings(page);
    const theme = page.locator('[data-pmd-theme]');
    const surface = (selector) => page.evaluate((s) => getComputedStyle(document.querySelector(s)).backgroundColor, selector);
    assert.match(await theme.innerText(), /System/);
    assert.equal(await isDark(), false);
    const light = [await surface('header'), await surface('.react-flow')];
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.waitForTimeout(200);
    assert.equal(await isDark(), true, 'the viewer ignored a system theme change');
    await page.emulateMedia({ colorScheme: 'light' });
    await page.waitForTimeout(200);
    await theme.click();
    assert.deepEqual([/Light/.test(await theme.innerText()), await isDark()], [true, false]);
    await theme.click();
    assert.deepEqual([/Dark/.test(await theme.innerText()), await isDark()], [true, true]);
    const dark = [await surface('header'), await surface('.react-flow')];
    assert.ok(dark.every((color, index) => color !== light[index]), 'dark mode left a surface light');
    await page.reload();
    await settle(page);
    await openSettings(page);
    assert.deepEqual([/Dark/.test(await theme.innerText()), await isDark()], [true, true], 'a reload lost the theme');
    await theme.click();
    assert.match(await theme.innerText(), /System/);
  },

  'a Light or Dark choice beats the computer theme on the canvas': async (page) => {
    // React Flow colors its own parts from a class on the canvas, apart from the class on the page.
    const canvasTheme = () =>
      page.evaluate(() => ['light', 'dark'].filter((name) => document.querySelector('.react-flow').classList.contains(name)));
    await openSettings(page);
    const theme = page.locator('[data-pmd-theme]');
    for (const [computer, clicks, choice] of [['dark', 1, 'light'], ['light', 1, 'dark']]) {
      await page.emulateMedia({ colorScheme: computer });
      for (let i = 0; i < clicks; i += 1) await theme.click();
      await page.waitForTimeout(200);
      assert.deepEqual(await canvasTheme(), [choice], `the canvas ignored the ${choice} choice on a ${computer} computer`);
    }
  },

  'a clicked line stays at its height': async (page) => {
    await open(page, `#/${VPC}/overview`);
    const heights = () =>
      page.evaluate(() =>
        Object.fromEntries(
          [...document.querySelectorAll('.react-flow__edge')].map((edge) => [edge.dataset.id, getComputedStyle(edge.closest('svg')).zIndex])
        )
      );
    const before = await heights();
    // Cards and group boxes cover parts of some lines, so click a spot where a line is on top.
    const spot = await page.evaluate(() => {
      for (const edge of document.querySelectorAll('.react-flow__edge')) {
        const path = edge.querySelector('path');
        for (let part = 0.05; part < 1; part += 0.02) {
          const at = path.getPointAtLength(path.getTotalLength() * part).matrixTransform(path.getScreenCTM());
          if (document.elementFromPoint(at.x, at.y)?.closest('.react-flow__edge') === edge) return { x: at.x, y: at.y };
        }
      }
      return null;
    });
    assert.ok(spot, 'no line is clickable');
    await page.mouse.click(spot.x, spot.y);
    await page.waitForTimeout(300);
    assert.equal(await page.locator('.react-flow__edge.selected').count(), 1, 'the click did not select a line');
    assert.deepEqual(await heights(), before, 'a clicked line rose above the others');
  },

  'the header and the About panel show the logo': async (page) => {
    // The logo is a picture inside the page, so the page's security policy can block it without any other sign.
    const loaded = (scope) => scope.locator('img').first().evaluate((img) => img.decode().then(() => img.naturalWidth > 0, () => false));
    await open(page, `#/${VPC}/overview`);
    assert.ok(await loaded(page.locator('header')), 'the header logo did not load');
    await page.locator('button[aria-label="Toggle about panel"]').click();
    await about(page).waitFor();
    assert.ok(await loaded(about(page)), 'the About panel logo did not load');
  },

  'a card shows a hand to drag it and a ring for the keyboard': async (page) => {
    // A rule of the viewer now beats React Flow's own style, so a small edit can change either one.
    await open(page, `#/${VPC}/overview`);
    const style = (property) => card(page, 'app-az1').evaluate((element, name) => getComputedStyle(element)[name], property);
    assert.equal(await style('cursor'), 'grab', 'a card must show the hand that says it can move');
    await card(page, 'app-az1').focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    assert.equal(await focusName(page), 'app-az1', 'Tab did not return to the card');
    assert.equal(await style('outlineStyle'), 'solid', 'a card focused from the keyboard shows no ring');
  },

  'screen readers hear what the arrow keys do in each kind of diagram': async (page) => {
    // On a diagram with slides, cards point to no description, so read React Flow's own text element.
    const description = () => page.locator('[id^="react-flow__node-desc"]').textContent();
    await open(page, `#/${VPC}/overview`);
    assert.match(await description(), /Arrow keys move through the slides/, 'a diagram with slides describes the wrong arrow keys');
    await open(page, `#/${BLOCKS}`);
    const heard = await page.evaluate(() => {
      const node = document.querySelector('.react-flow__node[aria-describedby]');
      return node && document.getElementById(node.getAttribute('aria-describedby'))?.textContent;
    });
    assert.match(heard ?? '', /Arrow keys then move the card/, 'a card on a diagram without slides describes the wrong arrow keys');
  },

  'pausing motion stops dots, status lights, and camera moves': async (page) => {
    await open(page, `#/${MICROSERVICES}/overview`);
    const dots = page.locator('[data-pmd-animated-dot]');
    const pulse = () =>
      page.evaluate(() => {
        const element = document.querySelector('.pmd-status-pulse');
        return ['', '::before', '::after']
          .map((part) => getComputedStyle(element, part))
          .some((style) => style.animationName !== 'none' && style.animationPlayState === 'running');
      });
    assert.ok((await dots.count()) > 0);
    assert.equal(await pulse(), true, 'status lights never pulse');
    await openSettings(page);
    const motion = page.locator('[data-pmd-motion]');
    await motion.click();
    assert.deepEqual([await dots.count(), await pulse(), await motion.innerText()], [0, false, 'Resume Motion']);
    await page.keyboard.press('Escape');
    await presets(page).selectOption('2');
    await page.waitForTimeout(40);
    assert.ok(Math.abs((await zoomOf(page)) - 2) < 0.01, 'the camera still glides');
    await openSettings(page);
    await motion.click();
    assert.ok((await dots.count()) > 0);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, `#/${ORDERS}/overview`);
    assert.deepEqual([await dots.count(), await pulse()], [0, false], 'the reduced-motion setting was ignored');
    await openSettings(page);
    await motion.click();
    assert.deepEqual([(await dots.count()) > 0, await pulse()], [true, true], 'Resume Motion did nothing');
  },

  'Edit Layout lists every card and copies only moved ones': async (page) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async (text) => (window.refuse ? Promise.reject(new Error('blocked')) : void (window.copied = text)) },
      });
    });
    await open(page, `#/${VPC}/overview`);
    const doc = DOCS.find((entry) => entry.id === VPC);
    await openEditLayout(page);
    assert.equal(await editLayout(page).locator('tbody tr').count(), doc.nodes.length);
    const copy = editLayout(page).getByRole('button', { name: 'Copy Positions' });
    await copy.click();
    assert.match(await editLayout(page).innerText(), /Drag a card first/);
    const box = await card(page, 'alb').boundingBox();
    const zoom = await zoomOf(page);
    await page.mouse.move(box.x + 40, box.y + 25);
    await page.mouse.down();
    await page.mouse.move(box.x + 40, box.y + 85, { steps: 8 });
    await page.mouse.up();
    // A drag starts after a few pixels, so compare with the distance that the card really moved.
    const moved = ((await card(page, 'alb').boundingBox()).y - box.y) / zoom;
    assert.ok(moved > 40, 'the card did not follow the pointer');
    await copy.click();
    const [entry, ...others] = JSON.parse(await page.evaluate(() => window.copied));
    const start = doc.nodes.find((node) => node.id === 'alb').position;
    assert.deepEqual([entry.id, entry.pinned, others.length], ['alb', true, 0]);
    assert.ok(Math.abs(entry.position.x - start.x) <= 1 && Math.abs(entry.position.y - start.y - moved) <= 1, JSON.stringify(entry));
    await page.evaluate(() => { window.refuse = true; });
    await copy.click();
    assert.deepEqual(JSON.parse(await editLayout(page).locator('textarea').inputValue()), [entry], 'no fallback without a clipboard');
  },

  'a right-button box fills the canvas, and a double right-click frames the view again': async (page) => {
    await open(page, `#/${VPC}/overview`);
    const place = () => card(page, 'alb').evaluate((element) => element.style.transform);
    const before = await viewOf(page);
    const placed = await place();
    // Start on a card, because a box must never drag the card below it.
    const box = await card(page, 'alb').boundingBox();
    const from = [Math.round(box.x + 20), Math.round(box.y + 20)];
    const to = [from[0] + 400, from[1] + 300];
    await dragTo(page, from, to, 'right');
    const drawn = await marquee(page).boundingBox();
    for (const [side, value] of Object.entries({ x: from[0], y: from[1], width: 400, height: 300 })) {
      assert.ok(Math.abs(drawn[side] - value) <= 1.5, `the box is drawn with ${side} ${drawn[side]} instead of ${value}`);
    }
    await move(page, () => page.mouse.up({ button: 'right' }));
    assert.equal(await marquee(page).count(), 0, 'the box stayed on the canvas');

    // Work out where React Flow should put the box: centered, as large as fits.
    const zoom = Math.min(2.5, before.zoom * Math.min(before.width / 400, before.height / 300));
    const centerOf = (start, end, edge, shift) => ((start + end) / 2 - edge - shift) / before.zoom;
    const expected = {
      x: before.width / 2 - centerOf(from[0], to[0], before.left, before.x) * zoom,
      y: before.height / 2 - centerOf(from[1], to[1], before.top, before.y) * zoom,
      zoom,
    };
    const zoomed = await viewOf(page);
    assertSameView(zoomed, expected, 'the box does not fill the canvas');
    assert.deepEqual([await place(), await drawer(page).count()], [placed, 0], 'the box moved or opened a card');

    await doubleRightClick(page, 600, 400);
    assertSameView(await viewOf(page), before, 'a double right-click did not show the whole diagram');
    await drawBox(page, to, from);
    assertSameView(await viewOf(page), zoomed, 'a box drawn backward gives another view');

    await page.waitForTimeout(1000);
    await move(page, async () => {
      await page.mouse.click(600, 400, { button: 'right' });
      await page.waitForTimeout(650);
      await dragTo(page, [607, 405], [616, 409], 'right');
      await page.mouse.up({ button: 'right' });
    });
    assertSameView(await viewOf(page), before, 'a slow, shaky double right-click must still reset');
    await drawBox(page, from, to);

    await page.setViewportSize({ width: 1000, height: 700 });
    await settle(page);
    await doubleRightClick(page, 400, 350);
    const reset = await viewOf(page);
    await move(page, () => page.keyboard.press('0'));
    assertSameView(reset, await viewOf(page), 'a double right-click ignored the new window size');

    await openSettings(page);
    await page.locator('[data-pmd-motion]').click();
    await page.keyboard.press('Escape');
    await dragTo(page, [300, 200], [600, 420], 'right');
    await page.mouse.up({ button: 'right' });
    await page.waitForTimeout(60);
    const jumped = await cameraOf(page);
    await settle(page);
    assert.equal(await cameraOf(page), jumped, 'the camera still glides while motion is paused');
  },

  'a box on a slide keeps the slide, and the next step frames it again': async (page) => {
    await open(page, `${SLIDES}/slide/3/step/1`);
    const before = await viewOf(page);
    await drawBox(page, [400, 300], [760, 520]);
    assert.ok((await viewOf(page)).zoom > before.zoom, 'the box did not zoom');
    assert.equal(await address(page), `${SLIDES}/slide/3`);
    await doubleRightClick(page, 600, 400);
    assertSameView(await viewOf(page), before, 'a double right-click did not frame the slide');
    assert.equal(await address(page), `${SLIDES}/slide/3`, 'a double right-click left the slide');
    await drawBox(page, [400, 300], [760, 520]);
    await move(page, () => page.keyboard.press('ArrowRight'));
    assertSameView(await viewOf(page), before, 'the next step did not frame the slide');
  },

  'a box leaves cards and the drawer alone, and left-drag and the wheel keep working': async (page) => {
    await open(page, `#/${VPC}/overview`);
    const place = () => card(page, 'alb').evaluate((element) => element.style.transform);
    const placed = await place();
    await card(page, 'db-standby').click();
    const shown = await drawer(page).innerText();
    const box = await card(page, 'alb').boundingBox();
    const start = [box.x + 20, box.y + 20];
    await drawBox(page, start, [start[0] + 240, start[1] + 160]);
    assert.equal(await place(), placed, 'the box dragged the card below it');
    assert.equal(await drawer(page).innerText(), shown, 'the box changed the open drawer');
    await page.keyboard.press('Escape');
    await move(page, () => page.keyboard.press('0'));

    const spot = await emptySpot(page);
    const still = await viewOf(page);
    await drawBox(page, spot, [spot[0] + 90, spot[1] + 50], 'left');
    const panned = await viewOf(page);
    assert.ok(Math.abs(panned.x - still.x - 90) < 3 && panned.zoom === still.zoom, 'left-drag no longer moves the canvas');
    await move(page, () => page.mouse.wheel(0, -300));
    assert.ok((await viewOf(page)).zoom > still.zoom, 'the wheel no longer zooms');
    await page.keyboard.press('/');
    await page.keyboard.type('+-');
    assert.equal(await search(page).inputValue(), '+-', 'the search box lost a key');
  },

  'every button, dropdown, and text box explains itself in a tooltip': async (page) => {
    const readControls = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('button, select, input')]
          .filter((element) => element.checkVisibility())
          .map((element) => ({ name: element.getAttribute('aria-label') ?? element.innerText.trim(), tip: element.title.trim(), text: element.innerText.trim() }))
      );
    const seen = new Map();
    const look = async () => {
      for (const control of await readControls()) seen.set(control.name, control);
    };
    await open(page, `#/${HUB}/overview`);
    await look();
    await page.locator('[data-pmd-node="hub-er"]').click({ position: { x: 60, y: 40 } });
    await look();
    await openSettings(page);
    await look();
    await page.locator('[data-pmd-edit-layout]').click();
    await button(page, 'Toggle about panel').click();
    await look();
    await button(page, 'Toggle keyboard shortcuts').click();
    await look();
    await open(page, `#/${SLIDES_ID}/slide/1`);
    await counter(page).click();
    await look();
    await open(page, `#/${VPC}/overview`);
    await look();
    const controls = [...seen.values()];
    for (const name of ['Map', 'Zoom in', 'Search cards', 'Close detail drawer', 'Copy Positions', 'Show licenses', 'Next step or slide']) {
      assert.ok(seen.has(name), `the scenario never saw ${name}`);
    }
    assert.deepEqual(controls.filter(({ tip }) => !tip).map(({ name }) => name), [], 'these controls have no tooltip');
    assert.deepEqual(controls.filter(({ tip, text }) => tip === text).map(({ name }) => name), [], 'these tooltips only repeat the label');

    const map = page.locator('[data-pmd-map]');
    const before = await map.getAttribute('title');
    await map.click();
    assert.notEqual(await map.getAttribute('title'), before, 'the tooltip of a switch must follow its state');
  },

  'slips, slow clicks, and canceled boxes move nothing': async (page) => {
    await open(page, `#/${VPC}/overview`);
    await drawBox(page, [300, 200], [700, 500]);
    const before = await viewOf(page);
    const rightClick = (x, y) => page.mouse.click(x, y, { button: 'right' });
    const attempts = {
      'a box of a few pixels': () => drawBox(page, [600, 300], [609, 304]),
      'one right-click': () => rightClick(600, 400),
      // Waiting past the limit also separates this pair from the click before it.
      'two slow right-clicks': async () => {
        await page.waitForTimeout(1000);
        await rightClick(600, 400);
        await page.waitForTimeout(1000);
        await rightClick(600, 400);
      },
      'two right-clicks in different places': async () => {
        await page.waitForTimeout(1000);
        await rightClick(600, 400);
        await rightClick(700, 450);
      },
      Escape: async () => {
        await dragTo(page, [400, 300], [800, 600], 'right');
        await page.keyboard.press('Escape');
        assert.equal(await marquee(page).count(), 0, 'Escape left the box on the canvas');
        await page.mouse.up({ button: 'right' });
      },
      'a switch to another window': async () => {
        await dragTo(page, [400, 300], [800, 600], 'right');
        await page.evaluate(() => window.dispatchEvent(new Event('blur')));
        await page.mouse.up({ button: 'right' });
      },
      'the left button during a right-button box': async () => {
        const spot = await emptySpot(page);
        await dragTo(page, [spot[0] - 20, spot[1] - 20], spot, 'right');
        await page.mouse.down();
        await page.mouse.move(spot[0] + 60, spot[1] + 40, { steps: 4 });
        await page.mouse.up();
        assertSameView(await viewOf(page), before, 'the left button moved the canvas behind the box');
        await page.keyboard.press('Escape');
        await page.mouse.up({ button: 'right' });
      },
    };
    for (const [name, attempt] of Object.entries(attempts)) {
      await move(page, attempt);
      assertSameView(await viewOf(page), before, `${name} moved the canvas`);
      assert.equal(await marquee(page).count(), 0, `${name} left a box`);
    }
    await drawBox(page, [600, 300], [630, 320]);
    assert.ok((await viewOf(page)).zoom > before.zoom, 'a short drag drew no box');
    await move(page, () => page.keyboard.press('0'));
    const whole = await viewOf(page);
    await dragTo(page, [800, 300], [1700, 1200], 'right');
    const [box, canvas] = [await marquee(page).boundingBox(), await page.locator('.react-flow').boundingBox()];
    for (const [edge, size] of [['x', 'width'], ['y', 'height']]) {
      const overshoot = box[edge] + box[size] - canvas[edge] - canvas[size];
      assert.ok(Math.abs(overshoot) < 1.5, `the box ends ${overshoot}px past the canvas`);
    }
    await move(page, () => page.mouse.up({ button: 'right' }));
    assert.ok((await viewOf(page)).zoom > whole.zoom, 'a box released outside the window was lost');
  },

  'the browser menu opens in text boxes only': async (page) => {
    await open(page, `#/${VPC}/overview`);
    await openEditLayout(page);
    await button(page, 'Toggle about panel').click();
    const spot = await emptySpot(page);
    await page.evaluate(() => {
      window.menus = [];
      window.addEventListener('contextmenu', (event) => window.menus.push(event.defaultPrevented));
    });
    const places = {
      canvas: () => page.mouse.click(...spot, { button: 'right' }),
      card: () => card(page, 'alb').click({ button: 'right', position: { x: 60, y: 40 } }),
      'top bar': () => page.locator('header').click({ button: 'right', position: { x: 5, y: 5 } }),
      'bottom bar': () => button(page, 'Toggle about panel').click({ button: 'right' }),
      popup: () => about(page).click({ button: 'right', position: { x: 10, y: 10 } }),
      'Edit Layout': () => editLayout(page).click({ button: 'right', position: { x: 10, y: 60 } }),
      'Ctrl on canvas': async () => {
        await page.keyboard.down('Control');
        await page.mouse.click(...spot, { button: 'right' });
        await page.keyboard.up('Control');
      },
      'search box': () => search(page).click({ button: 'right' }),
    };
    for (const act of Object.values(places)) await act();
    const closed = await page.evaluate(() => window.menus);
    assert.deepEqual(
      Object.fromEntries(Object.keys(places).map((name, index) => [name, closed[index]])),
      Object.fromEntries(Object.keys(places).map((name) => [name, name !== 'search box']))
    );
  },

  'zooms glide gently instead of jumping': async (page) => {
    // The test moves the page's clock itself, so a busy machine cannot change the result.
    await page.clock.install();
    await open(page, `#/${VPC}/overview`);
    // Zoom as a logarithm, and the diagram point at the middle of the canvas.
    const readCamera = () =>
      page.evaluate(() => {
        const { a, e, f } = new DOMMatrix(document.querySelector('.react-flow__viewport').style.transform);
        const { clientWidth, clientHeight } = document.querySelector('.react-flow');
        return { zoom: Math.log(a), x: (clientWidth / 2 - e) / a, y: (clientHeight / 2 - f) / a };
      });
    // The page's clock draws a frame each 16ms. Three frames a sample give every step the same count.
    const SAMPLE_MS = 48;
    const watch = async (trigger, expected) => {
      // The clock only moves forward, so stop it a moment from now.
      await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
      // The first sample comes before the trigger, so a move that happens at once still counts.
      const track = [await readCamera()];
      await trigger();
      for (let elapsed = 0; elapsed < expected * 2; elapsed += SAMPLE_MS) {
        await page.clock.runFor(SAMPLE_MS);
        track.push(await readCamera());
      }
      await page.clock.resume();
      await settle(page);
      const [first, last] = [track[0], track.at(-1)];
      const still = (a, b) => Math.abs(a.zoom - b.zoom) < 0.001 && Math.hypot(a.x - b.x, a.y - b.y) < 1;
      const starts = track.findLastIndex((camera) => still(camera, first));
      const ends = track.findIndex((camera) => still(camera, last));
      const steps = track.slice(1).map((camera, index) => ({
        zoom: Math.abs(camera.zoom - track[index].zoom),
        pan: Math.hypot(camera.x - track[index].x, camera.y - track[index].y),
      }));
      const travel = steps.reduce((sum, step) => sum + step.pan, 0);
      // A move between two slides zooms out and back in, so count the whole way.
      const total = steps.reduce((sum, step) => sum + step.zoom, 0);
      return {
        total,
        travel,
        wait: starts * SAMPLE_MS,
        ms: (ends - starts) * SAMPLE_MS,
        // 1 means constant speed. React Flow's own curve reaches 3.
        peak: (Math.max(...steps.map((step) => step.zoom)) * (ends - starts)) / total,
        // The largest part of the whole pan that one sample covers.
        leap: Math.max(...steps.map((step) => step.pan)) / travel,
      };
    };
    const openSlides = () => move(page, () => page.evaluate((hash) => (window.location.hash = hash), `#/${VPC}/slide/1`));
    const zooms = {
      box: [
        async () => {
          await dragTo(page, [300, 200], [620, 420], 'right');
          await page.mouse.up({ button: 'right' });
        },
        800,
      ],
      'double right-click': [
        async () => {
          await page.mouse.click(600, 400, { button: 'right' });
          await page.mouse.click(600, 400, { button: 'right' });
        },
        800,
      ],
      'percentage list': [() => presets(page).selectOption('2'), 800],
      'Fit View': [() => page.evaluate(() => document.activeElement.blur()).then(() => page.keyboard.press('0')), 800],
      'double-click': [async () => page.mouse.dblclick(...(await emptySpot(page))), 800],
      'minus key': [() => page.keyboard.press('-'), 400],
      'plus key': [() => page.keyboard.press('+'), 400],
      'Zoom out button': [() => button(page, 'Zoom out').click(), 400],
      'Zoom in button': [() => button(page, 'Zoom in').click(), 400],
      'lower percentage': [() => presets(page).selectOption('0.5'), 800],
      'next slide': [() => page.keyboard.press('ArrowRight'), 800, openSlides],
      'previous slide': [() => page.keyboard.press('ArrowLeft'), 800],
      'back to the whole diagram': [() => page.evaluate(() => document.activeElement.blur()).then(() => page.keyboard.press('0')), 800],
    };
    for (const [name, [trigger, expected, prepare]] of Object.entries(zooms)) {
      if (prepare) await prepare();
      const { total, travel, wait, ms, peak, leap } = await watch(trigger, expected);
      assert.ok(total > 0.1 || travel > 100, `${name} did not move the view`);
      // A move may start a moment late, because the app batches view changes.
      assert.ok(wait <= 200, `${name} waits ${wait}ms before it starts`);
      assert.ok(ms > expected * 0.75 && ms < expected * 1.5, `${name} takes ${Math.round(ms)}ms instead of about ${expected}ms`);
      // Between two places, React Flow bends the zoom along its path, so the peak is higher.
      const limit = name.endsWith('slide') ? 2.5 : 2.1;
      if (total > 0.1) assert.ok(peak < limit, `${name} zooms ${peak.toFixed(1)} times as fast as its average`);
      if (travel > 100) assert.ok(leap < 0.35, `${name} pans ${Math.round(leap * 100)}% of the way in one step`);
    }
  },

  'plus and minus zoom one step on the center of the canvas': async (page) => {
    await open(page, `#/${VPC}/overview`);
    const centerOf = ({ x, y, zoom, width, height }) => [(width / 2 - x) / zoom, (height / 2 - y) / zoom];
    for (const [key, factor] of [['+', 1.2], ['=', 1.2], ['-', 1 / 1.2]]) {
      const before = await viewOf(page);
      await move(page, () => page.keyboard.press(key));
      const after = await viewOf(page);
      assert.ok(Math.abs(after.zoom / before.zoom - factor) < 0.005, `${key} zooms by ${after.zoom / before.zoom}`);
      const [from, to] = [centerOf(before), centerOf(after)];
      assert.ok(Math.hypot(from[0] - to[0], from[1] - to[1]) < 1, `${key} moved the center of the canvas`);
    }
    const start = await viewOf(page);
    await move(page, () => button(page, 'Zoom in').click());
    const clicked = await viewOf(page);
    await move(page, () => page.keyboard.press('-'));
    await move(page, () => page.keyboard.press('+'));
    assertSameView(await viewOf(page), clicked, 'the key and the button zoom differently');
    assert.ok(clicked.zoom > start.zoom);
    await move(page, () => page.keyboard.press('0'));
    const whole = await zoomOf(page);
    await move(page, async () => {
      for (let press = 0; press < 4; press += 1) await page.keyboard.press('+');
      await page.keyboard.press('-');
    });
    assert.ok(Math.abs((await zoomOf(page)) / whole - 1.2 ** 3) < 0.01, `five quick presses zoom by ${(await zoomOf(page)) / whole}`);
    await move(page, () => presets(page).selectOption('2'));
    await page.evaluate(() => document.activeElement.blur());
    await move(page, async () => {
      for (let press = 0; press < 5; press += 1) await page.keyboard.press('+');
      await page.keyboard.press('-');
    });
    assert.ok(Math.abs((await zoomOf(page)) - 2.5 / 1.2) < 0.005, 'presses past the limit must not delay the way back');
    await move(page, () => presets(page).selectOption('1'));
    await page.evaluate(() => document.activeElement.blur());
    // A second `down` without an `up` is how Playwright sends the repeat of a held key.
    await move(page, async () => {
      for (let press = 0; press < 4; press += 1) await page.keyboard.down('-');
      await page.keyboard.up('-');
    });
    assert.ok(Math.abs((await zoomOf(page)) - 1 / 1.2) < 0.005, 'a held key must zoom one step only');
    const still = await viewOf(page);
    await presets(page).focus();
    await move(page, () => page.keyboard.press('-'));
    assertSameView(await viewOf(page), still, 'a dropdown lost its key');
    await page.evaluate(() => document.activeElement.blur());
    for (const [level, key] of [['2', '+'], ['0.5', '-']]) {
      await move(page, () => presets(page).selectOption(level));
      await page.evaluate(() => document.activeElement.blur());
      for (let press = 0; press < 14; press += 1) {
        await page.keyboard.press(key);
        await page.waitForTimeout(170);
      }
      await settle(page);
      const limit = key === '+' ? 2.5 : 0.05;
      assert.ok(Math.abs((await zoomOf(page)) - limit) < 0.001, `${key} stops at ${await zoomOf(page)} instead of ${limit}`);
    }
  },

  'Shift selects several cards to move, and a double-click zooms in on its spot': async (page) => {
    await open(page, `#/${VPC}/overview`);
    const places = () =>
      page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.react-flow__node')].map((n) => [n.dataset.id, n.style.transform])));
    const spot = await emptySpot(page);
    const start = await viewOf(page);
    const below = ({ x, y, zoom, left, top }) => [(spot[0] - left - x) / zoom, (spot[1] - top - y) / zoom];
    const isInPlace = (view) => Math.hypot(...below(view).map((value, axis) => value - below(start)[axis])) < 2;
    await move(page, () => page.mouse.dblclick(...spot));
    const closer = await viewOf(page);
    assert.ok(Math.abs(closer.zoom / start.zoom - 2) < 0.01, 'a double-click did not zoom in');
    assert.ok(isInPlace(closer), 'a double-click moved its spot away');
    await page.keyboard.down('Shift');
    await move(page, () => page.mouse.dblclick(...spot));
    await page.keyboard.up('Shift');
    assertSameView(await viewOf(page), start, 'Shift and a double-click must zoom back out');
    await move(page, () => card(page, 'alb').dblclick({ position: { x: 60, y: 40 } }));
    assert.equal((await viewOf(page)).zoom, start.zoom, 'a double-click on a card must not zoom');
    await page.keyboard.press('Escape');
    await move(page, () => page.keyboard.press('0'));

    const ids = ['alb', 'users'];
    const boxes = await Promise.all(ids.map((id) => card(page, id).boundingBox()));
    await page.keyboard.down('Shift');
    await drawBox(
      page,
      [Math.min(...boxes.map((b) => b.x)) - 8, Math.min(...boxes.map((b) => b.y)) - 8],
      [Math.max(...boxes.map((b) => b.x + b.width)) + 8, Math.max(...boxes.map((b) => b.y + b.height)) + 8],
      'left'
    );
    await page.keyboard.up('Shift');
    const before = await places();
    const group = await page.locator('.react-flow__nodesselection-rect').boundingBox();
    const middle = [group.x + group.width / 2, group.y + group.height / 2];
    await drawBox(page, middle, [middle[0] + 60, middle[1] + 40], 'left');
    const after = await places();
    const moved = Object.keys(before).filter((id) => before[id] !== after[id]);
    assert.ok(ids.every((id) => moved.includes(id)), `only ${moved.join(', ') || 'nothing'} moved`);
  },

  'the user guide names only controls and shortcuts that exist': async (page) => {
    const guide = fs.readFileSync(path.join(ROOT, '010-docs', '030-user-guide.md'), 'utf8');
    const sections = guide.split(/^## /m).filter((section) => /^[456]\. /.test(section));
    assert.equal(sections.length, 3, 'sections 4 to 6 of the user guide describe the viewer');
    // A bold name at the start of a top-level bullet or table row is a topic, not a control.
    const lines = sections.join('\n').split('\n').filter((line) => !/^(- \*\*|\|)/.test(line));
    const named = [...new Set(lines.flatMap((line) => [...line.matchAll(/\*\*(.+?)\*\*/g)].map((match) => match[1])))];
    assert.ok(named.length > 10, `the guide names only ${named.length} controls`);

    const seen = new Set();
    const look = async () => {
      const texts = await page.evaluate(() =>
        [...document.querySelectorAll('body *')]
          .filter((element) => element.matches('option') || element.checkVisibility())
          .flatMap((element) => [element.textContent, element.innerText, element.getAttribute('aria-label')])
      );
      for (const text of texts) if (text) seen.add(text.trim());
    };
    await open(page, `#/${HUB}/overview`);
    await look();
    await page.locator('[data-pmd-node="hub-er"]').click({ position: { x: 60, y: 40 } });
    await look();
    await openSettings(page);
    await look();
    await page.locator('[data-pmd-edit-layout]').click();
    await button(page, 'Toggle about panel').click();
    await look();
    await move(page, () => page.locator(`[data-pmd-diagram-link="${ORDERS}"]`).first().click());
    await look();
    await open(page, `#/${SLIDES_ID}/slide/2`);
    await next(page);
    await look();
    await move(page, () => toggle(page).click());
    await look();
    await open(page, `#/${MICROSERVICES}/overview`);
    await look();
    // No example shows every status, so take their words from the source.
    const statuses = fs.readFileSync(path.join(ROOT, '020-app', 'interactionContext.tsx'), 'utf8').split('STATUS_LABELS')[1].split('};')[0];
    for (const [, word] of statuses.matchAll(/: '(.+?)'/g)) seen.add(word);
    // Home replaces All examples only when a user's own diagram comes first, so no example shows it.
    assert.ok(fs.readFileSync(path.join(ROOT, '020-app', 'App.tsx'), 'utf8').includes(": 'Home'}"), 'the viewer has no Home button');
    seen.add('Home');
    // A control may add a name, as in `Back to Start Here: Diagram & Slide Hub` or `Open diagram: Orders Data Model`.
    const plain = (text) => text.replace(/^[‹\s]+/, '').toLowerCase();
    const isReal = (name) => [...seen].some((text) => plain(text) === name.toLowerCase() || (text.length < 80 && plain(text).startsWith(`${name.toLowerCase()} `)) || plain(text).startsWith(`${name.toLowerCase()}:`));
    assert.deepEqual(named.filter((name) => !isReal(name)), [], 'the guide names controls that the viewer does not show');

    await page.keyboard.press('?');
    const words = { '→': 'ArrowRight', '←': 'ArrowLeft', Esc: 'Escape' };
    const inPopup = (await shortcuts(page).locator('dd').allInnerTexts()).map((keys) =>
      Object.entries(words).reduce((text, [short, long]) => text.replace(short, long), keys)
    );
    const inGuide = [...sections.join('\n').matchAll(/^\| (`.+?`) \| /gm)].map((match) => match[1].replaceAll('`', ''));
    assert.deepEqual(inGuide.sort(), inPopup.sort(), 'the shortcut table in the guide and the shortcut popup differ');

    // Press every key, so that a new shortcut cannot stay out of the guide.
    await openDiagram(page, SLIDES_ID);
    const answered = await page.evaluate(() => {
      const printable = Array.from({ length: 94 }, (_, index) => String.fromCharCode(33 + index));
      const named = ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown', 'Tab', ' ', 'Backspace', 'Delete'];
      return [...printable, ...named].filter((key) => {
        document.activeElement.blur();
        return !document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      });
    });
    const documented = [...sections.join('\n').matchAll(/^\| (`.+?`) \| /gm)]
      .flatMap((match) => [...match[1].matchAll(/`(.+?)`/g)].map((key) => key[1]))
      // These need the mouse, a modifier, a focused card, or an open layer. Other scenarios use them.
      .filter((key) => !['Right-drag', 'Double right-click', 'Cmd/Ctrl+K', 'Enter', 'Escape'].includes(key));
    // `=` is `+` without Shift, and a letter works in both cases.
    const base = (key) => (key === '=' ? '+' : key.length === 1 ? key.toUpperCase() : key);
    assert.deepEqual([...new Set(answered.map(base))].sort(), documented.sort(), 'the keys of the viewer and the shortcut table in the guide differ');
  },
};

/**
 * Runs one scenario on a fresh page and returns its failure message, if any.
 *
 * @param {import('playwright').Browser} browser Running browser.
 * @param {string} name Scenario name for the report.
 * @returns {Promise<string | null>} Failure message, or `null` on success.
 */
async function runScenario(browser, name) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const problems = [];
  try {
    const blocked = await blockNetwork(context);
    const page = await context.newPage();
    page.on('pageerror', (err) => problems.push(`page error: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') problems.push(`console error: ${msg.text()}`);
    });
    await page.goto(VIEWER_URL);
    await page.locator('.react-flow__node').first().waitFor();
    await SCENARIOS[name](page);
    if (blocked.length > 0) problems.push(`network requests: ${blocked.join(', ')}`);
  } catch (err) {
    problems.push(err.message);
  } finally {
    await context.close();
  }
  return problems.length > 0 ? `${name}: ${problems.join('; ')}` : null;
}

async function main() {
  assertFreshBuild();
  const orphans = Object.keys(NEEDS).filter((name) => !SCENARIOS[name]);
  assert.deepEqual(orphans, [], 'NEEDS lists a scenario that does not exist');
  // A checkout may delete examples, so a scenario runs only when its examples exist.
  const bundled = new Set(DOCS.map((doc) => doc.id));
  const names = Object.keys(SCENARIOS).filter((name) => {
    const missing = (NEEDS[name] ?? []).filter((id) => !bundled.has(id));
    if (missing.length > 0) console.log(`Skipped "${name}": example ${missing.join(', ')} is not here.`);
    return missing.length === 0;
  });
  // Safari exists only on a Mac, and WebKit on other systems draws and handles input differently.
  const engines = { Chromium: launchChromium, ...(process.platform === 'darwin' ? { WebKit: launchWebKit } : {}) };
  const failures = [];
  const runEngine = async ([engine, launch]) => {
    const queue = [...names];
    const browser = await launch();
    try {
      await Promise.all(
        Array.from({ length: PARALLEL_PAGES }, async () => {
          while (queue.length > 0) {
            const failure = await runScenario(browser, queue.shift());
            if (failure) failures.push(`${engine}: ${failure}`);
          }
        })
      );
    } finally {
      await browser.close();
    }
  };
  await Promise.all(Object.entries(engines).map(runEngine));
  if (failures.length > 0) {
    console.error('Navigation verification failed:');
    for (const failure of failures) console.error(`  - ${failure}`);
    process.exit(1);
  }
  const skipped = Object.keys(SCENARIOS).length - names.length;
  console.log(`Navigation verification passed (${names.length} scenarios in ${Object.keys(engines).join(' and ')}${skipped ? `, ${skipped} skipped because examples are missing` : ''}).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
