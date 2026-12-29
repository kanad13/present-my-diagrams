/**
 * Unit tests for the offline layout, the deck rules, page addresses, and shared helpers.
 *
 * Architectural Purpose:
 *   Covers results that the browser checks cannot pin down, such as exact sizes,
 *   pinned cards, and broken input. The checkers have their own tests in
 *   `070-contract-tests.mjs`.
 *
 * Approach & Invariants:
 *   Uses small diagrams that the tests build themselves. One test reads the bundled
 *   files, to prove that someone ran the layout after the last edit. Viewer modules are
 *   TypeScript, so `esbuild` compiles them in memory first. Layout tests check
 *   relations, such as "no overlap", because the exact coordinates belong to ELK.
 */
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { build } from 'esbuild';
import { runnerImport } from 'vite';
import {
  computeDiagramLayout,
  estimateGroupLabelMinWidth,
  estimateNodeSize,
  findLoopEdges,
  getLayerGap,
} from '../040-scripts/010-layout.mjs';
import { blockNetwork, launchChromium, listCachedChromium } from '../040-scripts/030-browser.mjs';
import { MADE_WITH, stampCredit } from '../040-scripts/040-credits.mjs';
import { ROOT, SCHEMA_FILE, assertFreshBuild, assertFreshBuildForWorkdir, listDiagramIds, readDiagrams } from '../040-scripts/060-project-files.mjs';
import { countColumns, findFanEdges, getAppendixSpace, getPillPadding, getPillRowWidth } from '../020-app/cardMetrics.mjs';
import { startStaticServer } from './100-site-check.mjs';

const card = (id, extra = {}) => ({ id, kind: 'baseCard', title: id, ...extra });
const group = (id, extra = {}) => ({ id, kind: 'labeledGroup', title: id, ...extra });
const line = (source, target) => ({ id: `${source}-${target}`, source, target });
const makeDoc = (nodes, edges = [], extra = {}) => ({ id: '099-x', title: 'X', direction: 'LR', nodes, edges, ...extra });

const layout = async (...args) => {
  const doc = await computeDiagramLayout(makeDoc(...args));
  return Object.fromEntries(doc.nodes.map((node) => [node.id, node]));
};
const right = (node) => node.position.x + node.width;
const bottom = (node) => node.position.y + node.height;
const overlap = (a, b) => a.position.x < right(b) && right(a) > b.position.x && a.position.y < bottom(b) && bottom(a) > b.position.y;

function assertInside(child, parent) {
  assert.ok(child.position.x >= 28 && child.position.y >= 28, `${child.id} touches the border of ${parent.id}`);
  assert.ok(right(child) <= parent.width - 28 && bottom(child) <= parent.height - 28, `${child.id} leaves ${parent.id}`);
}

describe('card sizes', () => {
  const size = (node) => estimateNodeSize(card('a', node));

  it('gives every kind its base size', () => {
    assert.deepEqual(size({ title: 'API' }), { width: 256, height: 74 });
    assert.deepEqual(size({ kind: 'placeholder' }), { width: 236, height: 82 });
    assert.deepEqual(size({ kind: 'databaseSchema', fields: [{ name: 'id', type: 'uuid' }] }), { width: 288, height: 84 });
    assert.deepEqual(size({ kind: 'labeledGroup' }), { width: 420, height: 240 });
    assert.equal(size({ kind: 'textCard', items: ['x'] }).width, 396);
    assert.equal(size({ kind: 'textCard', items: ['x'.repeat(71)] }).width, 436);
  });

  it('grows with each part of the content', () => {
    const base = size({ title: 'API' });
    assert.equal(size({ title: 'API', metric: '5ms' }).height, base.height + 24);
    assert.ok(size({ title: 'API', subtitle: 'x' }).height > base.height);
    assert.ok(size({ title: 'API', subtitle: 'x'.repeat(80) }).height > size({ title: 'API', subtitle: 'x' }).height);
    assert.ok(size({ title: 'x'.repeat(40) }).width > base.width);
    assert.equal(size({ title: 'x'.repeat(64) }).width, 368, 'a card stops growing sideways');
    const table = (fields, extra) => size({ kind: 'databaseSchema', fields, ...extra });
    const field = { name: 'id', type: 'uuid' };
    assert.equal(table([field, field]).height - table([field]).height, 30);
    assert.equal(table([field], { subtitle: 'x' }).height - table([field]).height, 18);
    assert.ok(table([{ name: 'n'.repeat(32), type: 't'.repeat(24) }]).width > 500);
    const list = (count) => size({ kind: 'textCard', items: Array(count).fill('One point.') }).height;
    assert.ok(list(6) > list(5));
  });

  it('counts wide characters and emoji as two columns', () => {
    assert.deepEqual(['abc', '注文', '🚀', undefined].map(countColumns), [3, 4, 2, 0]);
  });

  it('keeps space for port labels on each side', () => {
    const port = (position, label = 'write order') => ({ id: 'p', type: 'source', position, kind: 'labeled', label });
    assert.deepEqual(getPillPadding([port('left')]), { left: 109, right: 0, top: 0, bottom: 0 });
    assert.deepEqual(getPillPadding([port('right', 'a')]), { left: 0, right: 56, top: 0, bottom: 0 });
    assert.deepEqual(getPillPadding([port('top'), port('bottom')]), { left: 0, right: 0, top: 14, bottom: 20 });
    assert.deepEqual(getPillPadding([{ position: 'left' }, { position: 'top', kind: 'base' }]), { left: 0, right: 0, top: 0, bottom: 0 });
    assert.ok(getPillRowWidth([port('top'), port('top')]) > 2 * getPillRowWidth([port('top')]));
    assert.equal(size({ title: 'API', handles: [port('left')] }).width, 365);
    const four = Array.from({ length: 4 }, (_, i) => ({ id: `p${i}`, type: 'source', position: 'left' }));
    assert.equal(size({ title: 'API', handles: four }).height, 160);
  });

  it('keeps space for an outside note on each side', () => {
    const space = (position, text = 'note', width = 240) => getAppendixSpace({ appendix: { position, text } }, width);
    assert.deepEqual(space('left'), { left: 49, right: 0, top: 0, bottom: 0 });
    assert.deepEqual(space('right'), { left: 0, right: 49, top: 0, bottom: 0 });
    assert.deepEqual(space('top'), { left: 0, right: 0, top: 34, bottom: 0 });
    assert.deepEqual(space('bottom', 'x'.repeat(40), 100), { left: 93, right: 93, top: 0, bottom: 34 });
    const linked = getAppendixSpace({ appendix: { position: 'bottom', text: 'note' }, opensDiagram: '010-x' }, 240);
    assert.ok(linked.bottom > space('bottom').bottom, 'the note needs room below the link button');
    assert.deepEqual(getAppendixSpace({}, 240), { left: 0, right: 0, top: 0, bottom: 0 });
  });
});

describe('offline layout', () => {
  it('places cards in line order, across or down', async () => {
    const parts = [[card('a'), card('b')], [line('a', 'b')]];
    const across = await layout(...parts);
    assert.ok(across.b.position.x >= right(across.a) + 140, 'a line needs room for its badge');
    const down = await layout(...parts, { direction: 'TB' });
    assert.ok(down.b.position.y >= bottom(down.a) + 140);
  });

  it('keeps the authored order when a reply closes a loop', async () => {
    const edges = [line('a', 'b'), line('b', 'c'), line('c', 'a')];
    const nodes = await layout([card('a'), card('b'), card('c')], edges);
    assert.ok(nodes.a.position.x < nodes.b.position.x && nodes.b.position.x < nodes.c.position.x);
    assert.deepEqual([...findLoopEdges({ nodes: [card('a'), card('b'), card('c')], edges })], ['c-a']);
    // Without the rule, ELK breaks these two loops elsewhere and puts a later card first.
    const reply = await layout([card('shop'), card('bank')], [line('shop', 'bank'), line('bank', 'shop')]);
    assert.ok(reply.shop.position.x < reply.bank.position.x, 'the asking card stays first');
    const long = await layout(
      [card('a'), card('b'), card('c'), card('d')],
      [line('a', 'b'), line('b', 'c'), line('c', 'd'), line('d', 'a'), line('c', 'a')],
    );
    assert.ok(long.a.position.x < long.b.position.x && long.b.position.x < long.c.position.x && long.c.position.x < long.d.position.x);
    const diamond = { nodes: ['a', 'b', 'c', 'd'].map((id) => card(id)), edges: [line('a', 'b'), line('a', 'c'), line('b', 'd'), line('c', 'd')] };
    assert.equal(findLoopEdges(diamond).size, 0, 'two paths to one card are not a loop');
  });

  it('fits nested groups around their children, below or above the label', async () => {
    for (const labelPosition of ['top-left', 'bottom-right']) {
      const nodes = await layout([
        group('outer', { labelPosition }),
        group('inner', { parentId: 'outer', labelPosition }),
        card('a', { parentId: 'inner' }),
        card('b', { parentId: 'inner' }),
      ], [line('a', 'b')]);
      assertInside(nodes.inner, nodes.outer);
      for (const id of ['a', 'b']) assertInside(nodes[id], nodes.inner);
      const free = labelPosition === 'top-left' ? nodes.a.position.y : nodes.inner.height - bottom(nodes.a);
      assert.ok(free >= 58, `the label has only ${free}px`);
    }
  });

  it('makes a group wide enough for its label', async () => {
    const long = group('zone', { title: 'A very long name for one small group', tag: 'PRIMARY', subtitle: 'eu-central-1' });
    const nodes = await layout([long, card('a', { parentId: 'zone' })]);
    assert.ok(nodes.zone.width >= estimateGroupLabelMinWidth(long));
    assert.ok(estimateGroupLabelMinWidth(long) > 480);
  });

  it('keeps outside notes clear of neighbors and group borders', async () => {
    for (const position of ['left', 'right', 'top', 'bottom']) {
      const appendix = { position, text: 'A note of thirty characters...' };
      const nodes = await layout([group('zone'), card('a', { parentId: 'zone', appendix }), card('b', { parentId: 'zone' })], []);
      const space = getAppendixSpace(nodes.a, nodes.a.width);
      const outer = {
        position: { x: nodes.a.position.x - space.left, y: nodes.a.position.y - space.top },
        width: nodes.a.width + space.left + space.right,
        height: nodes.a.height + space.top + space.bottom,
      };
      assert.ok(!overlap(outer, nodes.b), `the ${position} note covers the next card`);
      assertInside({ id: `the ${position} note`, ...outer }, nodes.zone);
    }
  });

  it('never moves a pinned card, and moves others out of its way', async () => {
    const pinned = card('a', { pinned: true, position: { x: 40, y: 40 }, width: 300, height: 200 });
    const nodes = await layout([pinned, card('b'), card('c')]);
    assert.deepEqual([nodes.a.position, nodes.a.width, nodes.a.height], [{ x: 40, y: 40 }, 300, 200]);
    for (const [one, two] of [['a', 'b'], ['a', 'c'], ['b', 'c']]) assert.ok(!overlap(nodes[one], nodes[two]), `${one} and ${two} overlap`);
  });

  it('grows a pinned card only when its content does not fit', async () => {
    const pinned = card('a', { pinned: true, position: { x: 90, y: 90 }, width: 80, height: 48, metric: '5ms' });
    const { a } = await layout([pinned]);
    assert.deepEqual(a.position, { x: 90, y: 90 });
    assert.deepEqual({ width: a.width, height: a.height }, estimateNodeSize(pinned));
  });

  it('grows a group around a pinned child, and a pinned group around a free one', async () => {
    const far = card('a', { parentId: 'zone', pinned: true, position: { x: 900, y: 500 } });
    const free = await layout([group('zone'), far]);
    assertInside(free.a, free.zone);
    const small = group('zone', { pinned: true, position: { x: 7, y: 9 }, width: 100, height: 60 });
    const fixed = await layout([small, card('a', { parentId: 'zone' })]);
    assert.deepEqual(fixed.zone.position, { x: 7, y: 9 });
    assertInside(fixed.a, fixed.zone);
  });

  it('keeps a pinned child near the border of its group, and a pinned card between slides', async () => {
    const near = card('a', { parentId: 'zone', pinned: true, position: { x: 10, y: 70 } });
    const inGroup = await layout([group('zone'), near, card('b', { parentId: 'zone' })]);
    assert.deepEqual(inGroup.a.position, { x: 10, y: 70 });
    assert.ok(!overlap(inGroup.a, inGroup.b));
    const deck = await computeDiagramLayout(
      makeDoc([card('a'), card('b', { pinned: true, position: { x: 500, y: 40 } }), card('c')], [], {
        slides: ['a', 'b', 'c'].map((id) => ({ id: `s-${id}`, title: id, targetIds: [id] })),
      })
    );
    const [a, b, c] = deck.nodes;
    assert.deepEqual(b.position, { x: 500, y: 40 });
    assert.ok(!overlap(a, b) && !overlap(b, c) && !overlap(a, c), 'slides overlap');
  });

  it('writes the new layout to the named file only', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pmd-layout-'));
    try {
      for (const name of ['040-scripts', 'package.json', '020-app/cardMetrics.mjs']) fs.cpSync(path.join(ROOT, name), path.join(root, name), { recursive: true });
      fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(root, 'node_modules'), 'junction');
      fs.mkdirSync(path.join(root, '030-diagrams'));
      const read = (id) => JSON.parse(fs.readFileSync(path.join(root, '030-diagrams', `${id}.json`), 'utf8'));
      for (const id of ['010-a', '020-b']) fs.writeFileSync(path.join(root, '030-diagrams', `${id}.json`), JSON.stringify({ ...makeDoc([card('a')]), id }));
      const run = spawnSync(process.execPath, [path.join(root, '040-scripts', '010-layout.mjs'), '020-b'], { encoding: 'utf8' });
      assert.equal(run.status, 0, run.stderr);
      assert.equal(read('010-a').nodes[0].position, undefined, 'the layout changed another file');
      assert.ok(read('020-b').nodes[0].position && read('020-b').madeWith);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it('grows a pinned group only when a pinned child leaves it', async () => {
    const zone = group('zone', { pinned: true, position: { x: 0, y: 0 }, width: 340, height: 220 });
    const at = (x, y) => card('a', { parentId: 'zone', pinned: true, position: { x, y }, width: 256, height: 74 });
    const inside = await layout([zone, at(50, 100)]);
    assert.deepEqual([inside.zone.width, inside.zone.height], [340, 220]);
    const outside = await layout([zone, at(200, 150)]);
    assertInside(outside.a, outside.zone);
  });

  it('ignores a pin without a position', async () => {
    const { a } = await layout([card('a', { pinned: true })]);
    assert.ok(a.position.x >= 36 && a.width === 256);
    const deck = makeDoc([card('a'), card('b'), card('c', { pinned: true }), card('d')], [line('a', 'b'), line('c', 'd')], {
      slides: [{ id: 's1', title: 'S1', targetIds: ['a', 'b'] }, { id: 's2', title: 'S2', targetIds: ['c', 'd'] }],
    });
    const first = await computeDiagramLayout(deck);
    assert.ok(!overlap(first.nodes[0], first.nodes[2]), 'two slides sit on top of each other');
    assert.deepEqual(await computeDiagramLayout(first), first, 'a second run must change nothing');
  });

  it('places separate slides in one row, in slide order', async () => {
    const slides = [{ id: 's1', title: 'S1', targetIds: ['b'] }, { id: 's2', title: 'S2', targetIds: ['a', 'c'] }];
    const cards = [card('a'), card('b'), card('c')];
    const row = await layout(cards, [line('a', 'c')], { slides });
    assert.ok(right(row.b) + 120 <= row.a.position.x && row.a.position.x < row.c.position.x);
    const joined = await layout(cards, [line('a', 'c'), line('c', 'b')], { slides });
    assert.ok(joined.a.position.x < joined.b.position.x, 'lines between slides need one shared layout');
  });

  it('changes nothing on a second run', async () => {
    const first = await computeDiagramLayout(makeDoc(
      [group('zone'), card('a', { parentId: 'zone' }), card('b', { pinned: true, position: { x: 60, y: 60 } }), card('c')],
      [line('a', 'c')]
    ));
    assert.deepEqual(await computeDiagramLayout(first), first);
  });

  it('changes no bundled diagram, so every file is already laid out', async () => {
    for (const doc of readDiagrams()) {
      assert.deepEqual(await computeDiagramLayout(doc), doc, `${doc.id}: run npm run layout`);
    }
  });

  it('finds the credit in every bundled diagram', () => {
    for (const doc of readDiagrams()) assert.deepEqual(doc.madeWith, MADE_WITH, `${doc.id}: run npm run layout`);
  });

  it('names the broken reference instead of dropping a card', async () => {
    const cases = [
      [[card('a'), card('a')], [], /node "a" appears twice/],
      [[card('a', { parentId: 'ghost' })], [], /parentId "ghost" does not exist/],
      [[card('a'), card('b', { parentId: 'a' })], [], /"a" is not a labeledGroup/],
      [[group('a', { parentId: 'b' }), group('b', { parentId: 'a' })], [], /forms a loop/],
      [[card('a')], [line('a', 'ghost')], /target "ghost" does not exist/],
      [[card('a')], [line('ghost', 'a')], /source "ghost" does not exist/],
    ];
    for (const [nodes, edges, message] of cases) await assert.rejects(layout(nodes, edges), message);
  });

  it('fails as a command when a diagram does not exist', () => {
    const run = spawnSync(process.execPath, [path.join(ROOT, '040-scripts', '010-layout.mjs'), '999-missing'], { encoding: 'utf8' });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /No diagram "999-missing"/);
  });
});

/** Compiles one viewer module in memory and imports it. */
async function importViewerModule(name) {
  const result = await build({ entryPoints: [path.join(ROOT, '020-app', name)], bundle: true, format: 'esm', write: false });
  return import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].contents).toString('base64')}`);
}

describe('lines that share a port', () => {
  it('marks a fan-out, a join, and nothing else', () => {
    const fans = findFanEdges([line('a', 'b'), line('a', 'c'), line('d', 'e'), line('f', 'e'), line('g', 'h')]);
    assert.deepEqual(Object.fromEntries(fans), { 'a-b': 'out', 'a-c': 'out', 'd-e': 'in', 'f-e': 'in' });
  });

  it('keeps lines on their own ports apart', () => {
    const edges = [{ ...line('a', 'b'), sourceHandle: 'top' }, { ...line('a', 'c'), sourceHandle: 'bottom' }];
    assert.equal(findFanEdges(edges).size, 0);
  });

  it('widens the column gap only for a long label on a shared line', () => {
    const long = 'x'.repeat(28);
    const fan = [{ ...line('a', 'b'), label: long }, { ...line('a', 'c'), label: 'ok' }];
    assert.ok(getLayerGap(fan) > getLayerGap([{ ...line('a', 'b'), label: long }]));
    assert.equal(getLayerGap(fan.map((edge) => ({ ...edge, label: 'ok' }))), getLayerGap([]));
  });
});

describe('deck rules', () => {
  let deck;
  before(async () => { deck = await importViewerModule('slideNavigation.ts'); });

  const nodes = [group('zone'), card('a', { parentId: 'zone' }), card('b', { parentId: 'zone' }), card('c'), card('d')];
  const edges = [line('a', 'b'), line('a', 'c')];
  const slides = [
    { id: 's1', title: 'S1', targetIds: ['zone', 'c'], steps: [{ show: ['zone'] }, { show: ['b'] }, { show: ['c'] }, { showEdges: ['a-b'] }] },
    { id: 's2', title: 'S2', targetIds: ['a'] },
  ];
  const at = (slide, step) => ({ slide, step });

  it('shows cards and lines step by step', () => {
    const read = (step) => {
      const { shown, upcoming, upcomingEdges } = deck.splitByReveal(slides[0], step, nodes, edges);
      return [[...shown].sort().join(), [...upcoming].sort().join(), [...upcomingEdges].sort().join()];
    };
    assert.deepEqual(read(0), ['a,zone', 'b,c', 'a-b,a-c']);
    assert.deepEqual(read(1), ['a,b,zone', 'c', 'a-b,a-c']);
    assert.deepEqual(read(2), ['a,b,c,zone', '', 'a-b']);
    assert.deepEqual(read(3), ['a,b,c,zone', '', '']);
  });

  it('hides a card with its group, and a line that starts at a hidden card', () => {
    const slide = { id: 's3', title: 'S3', targetIds: ['zone', 'c'], steps: [{ show: ['c'] }, { show: ['zone'] }] };
    const { shown, upcoming, upcomingEdges } = deck.splitByReveal(slide, 0, nodes, edges);
    assert.deepEqual([[...shown], [...upcoming].sort(), [...upcomingEdges].sort()], [['c'], ['a', 'b', 'zone'], ['a-b', 'a-c']]);
  });

  it('moves forward and back through every step and stops at both ends', () => {
    const route = [at(0, 0), at(0, 1), at(0, 2), at(0, 3), at(1, 0)];
    route.forEach((position, index) => {
      assert.deepEqual(deck.movePosition(slides, position, 1), route[index + 1] ?? null);
      assert.deepEqual(deck.movePosition(slides, position, -1), route[index - 1] ?? null);
    });
  });

  it('moves a wrong position to the nearest real one', () => {
    assert.deepEqual(deck.clampPosition(slides, at(9, 9)), at(1, 0));
    assert.deepEqual(deck.clampPosition(slides, at(-1, -1)), at(0, 0));
    assert.deepEqual(deck.clampPosition(slides, at(0, 9)), at(0, 3));
  });

  it('finds the position that shows a card', () => {
    const find = (id, from) => deck.findNodePosition(id, slides, from, nodes);
    assert.deepEqual(find('c', at(0, 0)), at(0, 2));
    assert.deepEqual(find('zone', at(0, 3)), at(0, 3), 'search must not hide what is already shown');
    assert.deepEqual(find('a', at(1, 0)), at(1, 0), 'the current slide wins');
    assert.deepEqual(find('b', at(1, 0)), at(0, 1));
    assert.equal(find('d', at(0, 0)), null);
  });
});

describe('page addresses', () => {
  let location;
  const docs = [
    { id: '010-deck', initialView: 'slides', slides: [{ targetIds: ['a'] }, { targetIds: ['a'], steps: [{}, {}, {}] }] },
    { id: '020-plain' },
  ];
  const place = (diagramId, viewMode, slide = 0, step = 0) => ({ diagramId, viewMode, position: { slide, step } });
  before(async () => { location = await importViewerModule('viewerLocation.ts'); });
  after(() => { delete globalThis.window; });

  it('reads an address, and repairs a damaged one', () => {
    const cases = {
      '#/010-deck': place('010-deck', 'slides'),
      '#/010-deck/overview': place('010-deck', 'overview'),
      '#/010-deck/slide/2/step/3': place('010-deck', 'slides', 1, 2),
      '#/010-deck/slide/2/': place('010-deck', 'slides', 1),
      '#/010-deck/slide/99/step/99': place('010-deck', 'slides', 1, 2),
      '#/010-deck/slide/0': place('010-deck', 'slides'),
      '#/010-deck/slide/x': place('010-deck', 'slides'),
      '#/020-plain/slide/2': place('020-plain', 'overview'),
      '#/999-missing/overview': null,
      '#nonsense': null,
      '': null,
    };
    for (const [hash, expected] of Object.entries(cases)) assert.deepEqual(location.parseLocation(hash, docs), expected, hash);
  });

  it('writes addresses that it can read back', () => {
    for (const hash of ['#/010-deck/slide/1', '#/010-deck/slide/2/step/3', '#/020-plain/overview']) {
      assert.equal(location.formatLocation(location.parseLocation(hash, docs)), hash);
    }
  });

  it('keeps the slide behind Overview and the diagram to return to', () => {
    const history = { state: null, calls: [] };
    const write = (name) => (state, _title, hash) => {
      history.calls.push(`${name} ${hash}`);
      history.state = state;
      window.location.hash = hash;
    };
    globalThis.window = { location: { hash: '' }, history: Object.assign(history, { pushState: write('push'), replaceState: write('replace') }) };
    location.writeLocation('push', place('010-deck', 'overview', 1, 2), '020-plain');
    assert.deepEqual(location.readLocation(docs), place('010-deck', 'overview', 1, 2));
    assert.equal(location.readReturnTo(), '020-plain');
    location.writeLocation('replace', place('010-deck', 'slides', 0, 0));
    assert.equal(location.readReturnTo(), '020-plain', 'a move inside the diagram lost the way back');
    assert.deepEqual(history.calls, ['push #/010-deck/overview', 'replace #/010-deck/slide/1']);
    history.replaceState = () => { throw new Error('refused'); };
    assert.doesNotThrow(() => location.writeLocation('replace', place('010-deck', 'overview')));
  });
});

describe('shared helpers', () => {
  let dir;
  before(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pmd-unit-')); });
  after(() => fs.rmSync(dir, { recursive: true, force: true }));

  it('lists downloaded browsers from newest to oldest and skips other files', () => {
    for (const file of ['chromium-900/mac/chrome', 'chromium-1200/linux/chrome', 'chromium-1200/linux/notes.txt', 'firefox-1500/firefox/chrome', 'chromium_headless_shell-1100/x/chrome-headless-shell']) {
      fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
      fs.writeFileSync(path.join(dir, file), '');
    }
    const found = listCachedChromium(dir).map((file) => path.relative(dir, file).split(path.sep)[0]);
    assert.deepEqual(found, ['chromium-1200', 'chromium_headless_shell-1100', 'chromium-900']);
    assert.deepEqual(listCachedChromium(path.join(dir, 'missing')), []);
  });

  it('blocks requests, sockets, and pop-up windows', async () => {
    const browser = await launchChromium();
    try {
      const context = await browser.newContext();
      const blocked = await blockNetwork(context);
      const page = await context.newPage();
      await page.goto('data:text/html,<p>local</p>');
      assert.deepEqual(blocked, [], 'a local page was blocked');
      await page.evaluate(async () => {
        await fetch('https://one.invalid/').catch(() => {});
        new WebSocket('wss://two.invalid/');
        window.open('https://three.invalid/');
      });
      for (let i = 0; i < 50 && blocked.length < 3; i += 1) await page.waitForTimeout(50);
      assert.deepEqual(blocked.map((url) => new URL(url).hostname).sort(), ['one.invalid', 'three.invalid', 'two.invalid']);
    } finally {
      await browser.close();
    }
  });

  it('stamps the tool credit after the ID and replaces an old one', () => {
    const stamped = stampCredit({ title: 'X', madeWith: { tool: 'Old' }, id: '099-x' });
    assert.deepEqual(Object.keys(stamped), ['id', 'madeWith', 'title']);
    assert.deepEqual(stamped.madeWith, MADE_WITH);
  });

  it('has the same credit in package.json, the schema, and LICENSE', () => {
    const schema = JSON.parse(fs.readFileSync(path.join(ROOT, '030-diagrams', SCHEMA_FILE), 'utf8'));
    assert.deepEqual(schema.properties.madeWith.const, MADE_WITH);
    const license = fs.readFileSync(path.join(ROOT, 'LICENSE'), 'utf8');
    assert.match(license, /^MIT License/);
    assert.ok(license.includes(MADE_WITH.creator));
  });

  it('has the same fields in the viewer types and the schema', () => {
    const schema = JSON.parse(fs.readFileSync(path.join(ROOT, '030-diagrams', SCHEMA_FILE), 'utf8'));
    const types = fs.readFileSync(path.join(ROOT, '020-app', 'types.ts'), 'utf8');
    const pairs = {
      DiagramDocument: schema, DiagramNodeSpec: schema.$defs.node, DiagramEdgeSpec: schema.$defs.edge, HandleSpec: schema.$defs.handle,
      AppendixSpec: schema.$defs.appendix, SchemaField: schema.$defs.schemaField, SlideSpec: schema.$defs.slide, SlideStepSpec: schema.$defs.slideStep,
    };
    for (const [name, rule] of Object.entries(pairs)) {
      const body = types.split(`export interface ${name} {`)[1].split('\n}')[0];
      const fields = [...body.matchAll(/^ {2}(\w+)\??:/gm)].map((match) => match[1]);
      assert.deepEqual(fields.sort(), Object.keys(rule.properties).sort(), name);
    }
  });

  it('refuses a build that is missing or older than its sources', () => {
    const root = path.join(dir, 'repo');
    const files = ['020-app/a.ts', '030-diagrams/010-a.json', '040-scripts/040-credits.mjs', 'index.html', 'LICENSE', 'package.json', 'tsconfig.json', 'vite.config.ts'];
    const html = path.join(root, 'dist', 'index.html');
    const setTime = (file, seconds) => fs.utimesSync(file, seconds, seconds);
    for (const file of files) {
      fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
      fs.writeFileSync(path.join(root, file), '');
      setTime(path.join(root, file), 1000);
    }
    for (const folder of ['020-app', '030-diagrams']) setTime(path.join(root, folder), 1000);
    assert.throws(() => assertFreshBuild(root), /No dist\/index\.html/);
    fs.mkdirSync(path.dirname(html));
    fs.writeFileSync(html, '');
    setTime(html, 2000);
    assert.doesNotThrow(() => assertFreshBuild(root));
    for (const file of [...files, '030-diagrams']) {
      setTime(path.join(root, file), 3000);
      assert.throws(() => assertFreshBuild(root), /is older than/, `${file} is newer than the build`);
      setTime(path.join(root, file), 1000);
    }
  });

  it('compares only the diagram files with the page of a user folder', () => {
    const folder = path.join(dir, 'user');
    fs.mkdirSync(folder);
    const at = (name, seconds) => {
      fs.writeFileSync(path.join(folder, name), '');
      fs.utimesSync(path.join(folder, name), seconds, seconds);
    };
    at('010-a.json', 1000);
    assert.throws(() => assertFreshBuildForWorkdir(folder), /present-my-diagrams@\d+\.\d+\.\d+ build/);
    at('index.html', 2000);
    at('010-a.pdf', 3000);
    assert.doesNotThrow(() => assertFreshBuildForWorkdir(folder));
    at('010-a.json', 3000);
    assert.throws(() => assertFreshBuildForWorkdir(folder), /older than 010-a/);
  });

  it('does not list the schema as a diagram', () => {
    for (const file of ['020-b.json', '010-a.json', SCHEMA_FILE, 'README.md']) fs.writeFileSync(path.join(dir, file), '');
    assert.deepEqual(listDiagramIds(dir), ['010-a', '020-b']);
  });
});

describe('script hashes of the security policy', () => {
  const hashOf = (code) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`;
  let buildPolicy;
  before(async () => {
    ({ buildPolicy } = (await runnerImport(path.join(ROOT, 'vite.config.ts'))).module);
  });

  // The HTML parser ends a script at each of these, so a hash must stop there too.
  for (const end of ['</script>', '</SCRIPT>', '</script >', '</script\t\n data-x>', '</script/>']) {
    it(`hashes a script that ends with ${JSON.stringify(end)}`, () => {
      const policy = buildPolicy(`<script>a()${end}<p></p><script type="module">b()</script>`);
      assert.ok(policy.includes(`script-src ${hashOf('a()')} ${hashOf('b()')};`), policy);
    });
  }

  it('leaves out a data block, and only a data block', () => {
    const policy = buildPolicy('<script type="text/plain" id="x">notes</script><script data-type="text/plain">b()</script>');
    assert.ok(policy.includes(`script-src ${hashOf('b()')};`), policy);
  });

  it('reads past a tag name that only starts like the closing tag', () => {
    const code = 'a("</scripts></script-x>")';
    assert.ok(buildPolicy(`<script>${code}</script>`).includes(`script-src ${hashOf(code)};`));
  });
});

describe('local web server of the site check', () => {
  let dir;
  let server;
  // `fetch` removes `..` from an address before it sends it, so this asks with `node:http`.
  const get = (route) =>
    new Promise((resolve, reject) => {
      http
        .get({ host: '127.0.0.1', port: server.address().port, path: route }, (response) => {
          let body = '';
          response.on('data', (chunk) => (body += chunk));
          response.on('end', () => resolve({ status: response.statusCode, body }));
        })
        .on('error', reject);
    });
  before(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pmd-server-'));
    for (const folder of ['site', 'site-private']) fs.mkdirSync(path.join(dir, folder));
    fs.writeFileSync(path.join(dir, 'site', 'index.html'), 'home');
    fs.writeFileSync(path.join(dir, 'secret.txt'), 'secret');
    fs.writeFileSync(path.join(dir, 'site-private', 'secret.txt'), 'secret');
    server = await startStaticServer([], path.join(dir, 'site'));
  });
  after(() => {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('serves a file of its folder', async () => {
    assert.deepEqual(await get('/'), { status: 200, body: 'home' });
  });

  for (const route of ['/../secret.txt', '/../site-private/secret.txt', '/..']) {
    it(`serves nothing outside its folder for ${route}`, async () => {
      const response = await get(route);
      assert.equal(response.status, 404);
      assert.ok(!response.body.includes('secret'), response.body);
    });
  }
});

describe('command line output into a closed pipe', () => {
  // An assistant can read only the first lines, as with `guide | head -1`.
  for (const args of [[], ['--help'], ['guide'], ['example'], ['example', '990-building-blocks']]) {
    it(`ends quietly for "${args.join(' ') || '(no command)'}"`, async () => {
      const child = spawn(process.execPath, [path.join(ROOT, '040-scripts', '110-cli.mjs'), ...args]);
      // Closes the reading end before the command writes.
      child.stdout.destroy();
      let errors = '';
      child.stderr.on('data', (chunk) => (errors += chunk));
      const code = await new Promise((resolve) => child.on('close', resolve));
      assert.deepEqual({ code, errors }, { code: 0, errors: '' });
    });
  }
});
