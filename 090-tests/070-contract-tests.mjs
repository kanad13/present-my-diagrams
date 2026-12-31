/**
 * Unit tests for the static checkers: diagram contract, repository structure, screenshots, and security.
 *
 * Architectural Purpose:
 *   Proves that every rule rejects a bad file. The bundled files are all valid, so
 *   they cannot show that a rule still works.
 *
 * Approach & Invariants:
 *   Each row changes one thing in a valid example and names the expected message.
 *   Limits are written here as numbers on purpose, so a changed limit in the schema
 *   fails until someone confirms it.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { SHOTS, SOURCES_FILE, fingerprintSources } from '../040-scripts/020-capture-doc-assets.mjs';
import { MADE_WITH } from '../040-scripts/040-credits.mjs';
import { ROOT, listDiagramIds } from '../040-scripts/060-project-files.mjs';
import { listAnchors, listLinks, runStructureCheck } from './010-structure-check.mjs';
import { applySchema, listPorts, validateDiagramLinks, validateDiagramObject } from './020-schema-check.mjs';
import { runDocsCheck } from './080-docs-check.mjs';
import {
  findEmbeddedLicenseProblems,
  findLockfileProblems,
  findPackageProblems,
  findPolicyProblems,
  findSecrets,
  findUnsafeSinks,
  findWorkflowProblems,
  poison,
} from './140-security-check.mjs';
import { listFindings } from './150-codeql-check.mjs';

const FILE = '099-sample.json';
const place = (x, y, width = 240, height = 100) => ({ position: { x, y }, width, height });

/** A valid diagram that uses every kind of node, port, and line. */
const makeDoc = () => ({
  id: '099-sample',
  title: 'Sample',
  direction: 'LR',
  initialView: 'overview',
  nodes: [
    { id: 'zone', kind: 'labeledGroup', title: 'Zone', labelPosition: 'top-left', ...place(40, 40, 700, 400) },
    { id: 'tier', kind: 'labeledGroup', title: 'Tier', parentId: 'zone', ...place(40, 64, 400, 260) },
    {
      id: 'api',
      kind: 'baseCard',
      title: 'API',
      parentId: 'tier',
      metric: '5ms',
      appendix: { position: 'top', text: 'Note' },
      handles: [
        { id: 'go', type: 'source', position: 'right', kind: 'labeled', label: 'go' },
        { id: 'ask', type: 'source', position: 'bottom', kind: 'button', label: 'ask', actionNote: 'Why.' },
        { id: 'in', type: 'target', position: 'left' },
      ],
      ...place(40, 96),
    },
    {
      id: 'store',
      kind: 'databaseSchema',
      title: 'orders',
      status: 'success',
      fields: [
        { name: 'id', type: 'uuid', handle: 'both' },
        { name: 'state', type: 'text' },
      ],
      ...place(900, 40),
    },
    { id: 'later', kind: 'placeholder', title: 'Later', ...place(1300, 40) },
    { id: 'notes', kind: 'textCard', title: 'Notes', items: ['One point.'], ...place(900, 400) },
  ],
  edges: [
    { id: 'write', source: 'api', sourceHandle: 'go', target: 'store', targetHandle: 'id-in', kind: 'animatedSvg', durationSec: 2 },
    { id: 'policy', source: 'api', sourceHandle: 'ask', target: 'later', kind: 'edgeWithButton', buttonLabel: 'Rule', details: 'Why.' },
    { id: 'live', source: 'store', target: 'api', kind: 'edgeWithNodeData', label: 'live' },
    { id: 'plain', source: 'store', target: 'later' },
  ],
  slides: [
    {
      id: 'one',
      title: 'One',
      targetIds: ['zone', 'store'],
      caption: 'Start.',
      steps: [{ show: ['zone'] }, { show: ['store'], caption: 'Then.' }, { showEdges: ['live'] }],
    },
  ],
});

const node = (doc, id) => doc.nodes.find((entry) => entry.id === id);
const edge = (doc, id) => doc.edges.find((entry) => entry.id === id);

function check(mutate) {
  const doc = makeDoc();
  return validateDiagramObject(mutate(doc) ?? doc, FILE);
}

function runRows(rows) {
  for (const [name, mutate, message] of rows) {
    it(message ? `rejects ${name}` : `accepts ${name}`, () => {
      const errors = check(mutate);
      if (!message) assert.deepEqual(errors, []);
      else assert.ok(errors.some((error) => error.includes(message)), `expected "${message}", got: ${errors.join(' | ') || 'nothing'}`);
    });
  }
}

describe('diagram contract: shape', () => {
  runRows([
    ['the full example', () => {}, null],
    ['a list as the document', () => [], 'must be an object'],
    ['a missing title', (d) => { delete d.title; }, 'needs "title"'],
    ['a missing direction', (d) => { delete d.direction; }, 'needs "direction"'],
    ['an unknown document property', (d) => { d.extra = 1; }, 'unexpected property "extra"'],
    ['a document ID without a number', (d) => { d.id = 'sample'; }, 'id: must match'],
    ['a document ID with a suffix', (d) => { d.id = '099-sample!'; }, 'id: must match'],
    ['a document ID with a prefix', (d) => { d.id = 'x099-sample'; }, 'id: must match'],
    ['an ID that differs from the file name', (d) => { d.id = '098-other'; }, 'must match the file name'],
    ['an unknown direction', (d) => { d.direction = 'RL'; }, 'must be one of LR, TB'],
    ['an unknown first view', (d) => { d.initialView = 'grid'; }, 'must be one of overview, slides'],
    ['a slide view without slides', (d) => { d.initialView = 'slides'; delete d.slides; }, 'needs "slides"'],
    ['no nodes', (d) => { d.nodes = []; }, 'nodes: must have at least 1 entries'],
    ['edges that are not a list', (d) => { d.edges = {}; }, 'edges: must be an array'],
    ['an empty slide list', (d) => { d.slides = []; }, 'slides: must have at least 1 entries'],
    ['a null node', (d) => { d.nodes.push(null); }, 'node "#7": must be an object'],
    ['a null edge', (d) => { d.edges.push(null); }, 'edge "#5": must be an object'],
    ['a null slide', (d) => { d.slides.push(null); }, 'slide "#2": must be an object'],
    ['a null field', (d) => { node(d, 'store').fields.push(null); }, '.fields[3]: must be an object'],
    ['a null port', (d) => { node(d, 'api').handles.push(null); }, '.handles[4]: must be an object'],
    ['a credit that someone edited', (d) => { d.madeWith = { ...MADE_WITH, creator: 'Someone' }; }, 'madeWith must match'],
    ['the current credit', (d) => { d.madeWith = { ...MADE_WITH }; }, null],
  ]);
});

describe('diagram contract: nodes', () => {
  runRows([
    ['an ID with capitals', (d) => { node(d, 'notes').id = 'Notes'; }, 'must match'],
    ['an ID that is an object', (d) => { node(d, 'notes').id = { toString: 1 }; }, 'must be'],
    ['a repeated ID', (d) => { node(d, 'notes').id = 'later'; }, 'duplicate node id'],
    ['an unknown kind', (d) => { node(d, 'notes').kind = 'icon'; }, 'must be one of baseCard'],
    ['a blank title', (d) => { node(d, 'notes').title = '  '; }, 'must not be blank'],
    ...['subtitle', 'tag', 'tooltip', 'metric'].map((key) => [`a blank ${key}`, (d) => { node(d, 'api')[key] = ' '; }, 'must not be blank']),
    ['a blank document subtitle', (d) => { d.subtitle = ' '; }, 'must not be blank'],
    ['nine words', (d) => { node(d, 'later').title = 'a b c d e f g h i'; }, 'title exceeds 8 words'],
    ['eight words', (d) => { node(d, 'later').title = 'a b c d e f g h'; }, null],
    ['nine words on a group', (d) => { node(d, 'zone').title = 'a b c d e f g h i'; }, null],
    ['an unknown tone', (d) => { node(d, 'api').tone = 'neon'; }, 'must be one of neutral'],
    ['an unknown status', (d) => { node(d, 'api').status = 'ok'; }, 'must be one of none'],
    ['an unknown label corner', (d) => { node(d, 'zone').labelPosition = 'center'; }, 'must be one of top-left'],
    ['a note without a side', (d) => { node(d, 'api').appendix = { text: 'x' }; }, 'needs "position"'],
    ['a note that is text', (d) => { node(d, 'api').appendix = 'x'; }, 'must be an object'],
    ['details as a list', (d) => { node(d, 'api').details = ['a', 'b']; }, null],
    ['an empty details list', (d) => { node(d, 'api').details = []; }, 'a non-empty string or a non-empty array'],
    ['blank details', (d) => { node(d, 'api').details = ' '; }, 'a non-empty string or a non-empty array'],
    ['details with a number', (d) => { node(d, 'api').details = [1]; }, 'a non-empty string or a non-empty array'],
    ['a text card without items', (d) => { delete node(d, 'notes').items; }, 'needs "items"'],
    ['a text card with no entries', (d) => { node(d, 'notes').items = []; }, 'at least 1 entries'],
    ['a table with no rows', (d) => { node(d, 'store').fields = []; }, 'at least 1 entries'],
    ['a table without fields', (d) => { delete node(d, 'store').fields; }, 'needs "fields"'],
    ['two fields with one name', (d) => { node(d, 'store').fields[1].name = 'id'; }, 'two fields named "id"'],
    ['an unknown field port', (d) => { node(d, 'store').fields[1].handle = 'left'; }, 'must be one of source, target, both'],
    ['fields on a card', (d) => { node(d, 'api').fields = [{ name: 'a', type: 'b' }]; }, 'has no effect'],
    ['items on a card', (d) => { node(d, 'api').items = ['a']; }, 'has no effect'],
    ['ports on a group', (d) => { node(d, 'zone').handles = []; }, 'has no effect'],
    ['a label corner on a card', (d) => { node(d, 'api').labelPosition = 'top-left'; }, 'has no effect'],
    ['a text as pinned', (d) => { node(d, 'api').pinned = 'yes'; }, 'must be a boolean'],
    ['no position', (d) => { delete node(d, 'api').position; }, 'has no position; run npm run layout'],
    ['no width', (d) => { delete node(d, 'api').width; }, 'has no width; run npm run layout'],
    ['no height', (d) => { delete node(d, 'api').height; }, 'has no height; run npm run layout'],
    ['an extra position key', (d) => { node(d, 'api').position.z = 1; }, 'unexpected property "z"'],
    ['a link to itself', (d) => { node(d, 'api').opensDiagram = '099-sample'; }, 'not its own'],
    ['a link by title', (d) => { node(d, 'api').opensDiagram = 'Tickets'; }, 'opensDiagram: must match'],
  ]);
});

describe('diagram contract: ports', () => {
  const port = (d) => node(d, 'api').handles;
  runRows([
    ['an unknown direction', (d) => { port(d)[0].type = 'both'; }, 'must be one of source, target'],
    ['an unknown side', (d) => { port(d)[0].position = 'center'; }, 'must be one of left'],
    ['an unknown port kind', (d) => { port(d)[0].kind = 'round'; }, 'must be one of base'],
    ['a repeated port', (d) => { port(d)[1].id = 'go'; }, 'two ports with the id "go"'],
    ['a port that repeats a field port', (d) => { node(d, 'store').handles = [{ id: 'id-out', type: 'source', position: 'top' }]; }, 'two ports with the id "id-out"'],
    ['a labeled port without a label', (d) => { delete port(d)[0].label; }, 'needs "label"'],
    ['a button port without a note', (d) => { delete port(d)[1].actionNote; }, 'needs "actionNote"'],
    ['a label that never shows', (d) => { port(d)[2].label = 'x'; }, 'has no effect'],
    ['a note that never shows', (d) => { port(d)[0].actionNote = 'x'; }, 'has no effect'],
  ]);

  it('lists ports in the order that the viewer draws them', () => {
    const handles = ['bottom', 'top', 'right', 'left'].map((side) => ({ id: side, type: 'source', position: side }));
    assert.deepEqual(listPorts({ kind: 'baseCard', handles }), { source: ['left', 'right', 'top', 'bottom'], target: [] });
    assert.deepEqual(listPorts({ kind: 'textCard' }), { source: ['out'], target: ['in'] });
    assert.deepEqual(listPorts({ kind: 'databaseSchema', fields: [{ name: 'a', handle: 'source' }, { name: 'b', handle: 'target' }] }), {
      source: ['a-out'],
      target: ['b-in'],
    });
    assert.deepEqual(listPorts({ kind: 'databaseSchema', fields: [{ name: 'a' }] }), { source: [], target: [] });
  });
});

describe('diagram contract: groups', () => {
  runRows([
    ['its own parent', (d) => { node(d, 'zone').parentId = 'zone'; }, 'cannot be its own parent'],
    ['an unknown parent', (d) => { node(d, 'later').parentId = 'ghost'; }, 'parentId "ghost" does not exist'],
    ['an empty parent', (d) => { node(d, 'later').parentId = ''; }, 'parentId: must match'],
    ['a card as parent', (d) => { node(d, 'later').parentId = 'notes'; }, 'must name a labeledGroup'],
    ['a loop of groups', (d) => { node(d, 'zone').parentId = 'tier'; }, 'forms a cycle'],
    ['three levels of groups', (d) => { d.nodes.push({ id: 'deep', kind: 'labeledGroup', title: 'Deep', parentId: 'tier', ...place(10, 10, 80, 48) }); }, 'the maximum is 2'],
    ['a child past the right edge', (d) => { node(d, 'api').position.x = 162; }, 'leaves its group'],
    ['a child past the bottom edge', (d) => { node(d, 'api').position.y = 162; }, 'leaves its group'],
    ['a child one pixel out, which is rounding', (d) => { node(d, 'api').position.x = 161; }, null],
  ]);
});

describe('diagram contract: edges', () => {
  runRows([
    ['a repeated ID', (d) => { edge(d, 'plain').id = 'live'; }, 'duplicate edge id'],
    ...['source', 'target', 'sourceHandle', 'targetHandle'].map((key) => [`an empty ${key}`, (d) => { edge(d, 'plain')[key] = ''; }, `${key}: must`]),
    ['an unknown source', (d) => { edge(d, 'plain').source = 'ghost'; }, 'source "ghost" does not exist'],
    ['an unknown target', (d) => { edge(d, 'plain').target = 'ghost'; }, 'target "ghost" does not exist'],
    ['a group as source', (d) => { edge(d, 'plain').source = 'zone'; }, 'source "zone" cannot be a labeledGroup'],
    ['a group as target', (d) => { edge(d, 'plain').target = 'zone'; }, 'target "zone" cannot be a labeledGroup'],
    ['a line from a node to itself', (d) => { edge(d, 'plain').target = 'store'; }, 'two different nodes'],
    ['an unknown source port', (d) => { edge(d, 'write').sourceHandle = 'out'; }, 'sourceHandle "out" is not a port of "api"'],
    ['an unknown target port', (d) => { edge(d, 'write').targetHandle = 'state-in'; }, 'targetHandle "state-in" is not a port of "store"'],
    ['a node without a matching port', (d) => { delete node(d, 'store').fields[0].handle; }, 'has no source port'],
    ['a hidden line', (d) => { d.edges.push({ id: 'twin', source: 'store', sourceHandle: 'id-out', target: 'later', targetHandle: 'in' }); }, 'hides edge "plain"'],
    ['a reply', (d) => { d.edges.push({ id: 'reply', source: 'later', target: 'store' }); }, null],
    ['an unknown kind', (d) => { edge(d, 'plain').kind = 'wavy'; }, 'must be one of standard'],
    ['a button without a label', (d) => { delete edge(d, 'policy').buttonLabel; }, 'needs "buttonLabel" or "label"'],
    ['a button without details', (d) => { delete edge(d, 'policy').details; }, 'needs "details"'],
    ['a button label on a plain line', (d) => { edge(d, 'plain').buttonLabel = 'x'; }, 'has no effect'],
    ['a speed on a plain line', (d) => { edge(d, 'plain').durationSec = 2; }, 'has no effect'],
    ['live data without a source value', (d) => { node(d, 'store').status = 'none'; }, 'needs a metric or status on source "store"'],
    ['live data without a target value', (d) => { delete node(d, 'api').metric; }, 'needs a metric or status on target "api"'],
    ['a text as dashed', (d) => { edge(d, 'plain').dashed = 'yes'; }, 'must be a boolean'],
  ]);
});

describe('diagram contract: slides and steps', () => {
  const steps = (...list) => (d) => { d.slides[0].steps = list; };
  runRows([
    ['a repeated slide ID', (d) => { d.slides.push({ ...d.slides[0] }); }, 'duplicate slide id'],
    ['no targets', (d) => { d.slides[0].targetIds = []; }, 'targetIds: must have at least 1'],
    ['a repeated target', (d) => { d.slides[0].targetIds.push('zone'); }, 'must not repeat'],
    ['an unknown target', (d) => { d.slides[0].targetIds.push('ghost'); }, 'targetId "ghost" does not exist'],
    ['a blank caption', (d) => { d.slides[0].caption = ' '; }, 'must not be blank'],
    ['one step', steps({ show: ['zone'] }), 'at least 2 entries'],
    ['a step that is a list', steps(['zone'], ['store']), 'must be an object'],
    ['a step that adds nothing', steps({ show: ['zone'] }, { caption: 'x' }), 'needs "show" or "showEdges"'],
    ['an empty step', steps({ show: ['zone'] }, { show: [] }), 'at least 1 entries'],
    ['a step with an empty line list', steps({ show: ['zone'] }, { showEdges: [] }), 'at least 1 entries'],
    ['an unknown step property', steps({ show: ['zone'] }, { show: ['store'], hide: [] }), 'unexpected property "hide"'],
    ['an unknown card', steps({ show: ['zone'] }, { show: ['ghost'] }), '"ghost" does not exist in nodes'],
    ['a card of another slide', steps({ show: ['zone'] }, { show: ['notes'] }), "not in this slide's targetIds"],
    ['a card twice', steps({ show: ['zone'] }, { show: ['zone'] }), 'already appears in step 1'],
    ['a card two levels below its target', steps({ show: ['zone'] }, { show: ['api'] }), null],
    ['a card before its outer group', steps({ show: ['api'] }, { show: ['zone'] }), 'before its group "zone" in step 2'],
    ['a card with its group', steps({ show: ['zone', 'api'] }, { show: ['store'] }), null],
    ['an unknown line', steps({ show: ['zone'] }, { showEdges: ['ghost'] }), 'edge "ghost" does not exist'],
    ['a line twice', steps({ showEdges: ['live'] }, { showEdges: ['live'] }), 'already appears in step 1'],
    ['a line whose target is elsewhere', steps({ show: ['zone'] }, { showEdges: ['plain'] }), 'needs both of its nodes'],
    ['a line before its card', steps({ show: ['zone'], showEdges: ['live'] }, { show: ['store'] }), 'before its node "store" in step 2'],
    ['a line before the group of its card', steps({ show: ['store'], showEdges: ['live'] }, { show: ['zone'] }), 'before its node "api" in step 2'],
    ['a line with its card', steps({ show: ['zone'] }, { show: ['store'], showEdges: ['live'] }), null],
    ['steps inside a loop of groups', (d) => { node(d, 'zone').parentId = 'tier'; }, 'forms a cycle'],
  ]);
});

describe('diagram contract: limits', () => {
  const text = (length) => 'x'.repeat(length);
  const textLimits = [
    ['document title', 64, (d, v) => { d.title = v; }],
    ['document subtitle', 120, (d, v) => { d.subtitle = v; }],
    ['node title', 64, (d, v) => { node(d, 'later').title = v; }],
    ['node subtitle', 80, (d, v) => { node(d, 'later').subtitle = v; }],
    ['tag', 16, (d, v) => { node(d, 'later').tag = v; }],
    ['tooltip', 160, (d, v) => { node(d, 'later').tooltip = v; }],
    ['metric', 24, (d, v) => { node(d, 'api').metric = v; }],
    ['note', 40, (d, v) => { node(d, 'api').appendix.text = v; }],
    ['item', 120, (d, v) => { node(d, 'notes').items = [v]; }],
    ['field name', 32, (d, v) => { node(d, 'store').fields[1].name = v; }],
    ['field type', 24, (d, v) => { node(d, 'store').fields[1].type = v; }],
    ['port ID', 40, (d, v) => { node(d, 'api').handles[2].id = v; }],
    ['port label', 18, (d, v) => { node(d, 'api').handles[0].label = v; }],
    ['port note', 400, (d, v) => { node(d, 'api').handles[1].actionNote = v; }],
    ['line label', 28, (d, v) => { edge(d, 'live').label = v; }],
    ['line button', 24, (d, v) => { edge(d, 'policy').buttonLabel = v; }],
    ['slide title', 64, (d, v) => { d.slides[0].title = v; }],
    ['slide caption', 180, (d, v) => { d.slides[0].caption = v; }],
    ['step caption', 180, (d, v) => { d.slides[0].steps[1].caption = v; }],
  ];
  for (const [name, limit, set] of textLimits) {
    it(`holds a ${name} to ${limit} characters`, () => {
      assert.deepEqual(check((d) => set(d, text(limit))), []);
      assert.ok(check((d) => set(d, text(limit + 1))).some((e) => e.includes(`at most ${limit} characters; got ${limit + 1}`)));
    });
  }
  it('counts an emoji as one character', () => {
    assert.deepEqual(check((d) => { node(d, 'later').tag = '🚀'.repeat(16); }), []);
  });
  const numbers = [
    ['title length', (d, v) => { d.title = text(v); }, 2, 1],
    ['item count', (d, v) => { node(d, 'notes').items = Array(v).fill('x'); }, 6, 7],
    ['width', (d, v) => { node(d, 'api').width = v; }, 80, 79],
    ['height', (d, v) => { node(d, 'api').height = v; }, 48, 47],
    ['left position', (d, v) => { node(d, 'api').position.x = v; }, 0, -1],
    ['top position', (d, v) => { node(d, 'api').position.y = v; }, 0, -1],
    ['shortest dot trip', (d, v) => { edge(d, 'write').durationSec = v; }, 0.6, 0.5],
    ['longest dot trip', (d, v) => { edge(d, 'write').durationSec = v; }, 10, 10.1],
  ];
  for (const [name, set, good, bad] of numbers) {
    it(`accepts a ${name} of ${good} and rejects ${bad}`, () => {
      assert.deepEqual(check((d) => set(d, good)), []);
      assert.ok(check((d) => set(d, bad)).some((e) => /must (be|have) at (least|most)/.test(e)));
    });
  }
  it('stops on a schema keyword that it does not know', () => {
    assert.throws(() => applySchema({ multipleOf: 2 }, 3), /does not support yet/);
  });
});

/** Writes files to a temporary folder, runs a function on it, and removes it. */
function withTree(files, run) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pmd-tree-'));
  try {
    for (const [name, content] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
      fs.writeFileSync(path.join(dir, name), content);
    }
    return run(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const runScript = (script, ...args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });

describe('diagram checker as a command', () => {
  const script = path.join(ROOT, '090-tests', '020-schema-check.mjs');
  const valid = JSON.stringify(makeDoc());
  const linked = makeDoc();
  node(linked, 'api').opensDiagram = '098-gone';
  const cases = [
    ['a valid folder', { [FILE]: valid }, 0, /passed \(1 diagram/],
    ['an empty folder', { 'README.md': '' }, 1, /No diagram JSON files/],
    ['broken JSON', { [FILE]: '{' }, 1, /099-sample\.json: invalid JSON/],
    ['an invalid diagram', { [FILE]: '{}' }, 1, /needs "id"/],
    ['a link without a file', { [FILE]: JSON.stringify(linked) }, 1, /opensDiagram "098-gone" has no file/],
  ];
  for (const [name, files, status, message] of cases) {
    it(`reports ${name}`, () =>
      withTree(files, (dir) => {
        const run = runScript(script, dir);
        assert.equal(run.status, status, run.stderr);
        assert.match(run.stdout + run.stderr, message);
      }));
  }
  it('accepts links between two diagrams in both directions', () => {
    const docs = [{ id: 'a', nodes: [{ opensDiagram: 'b' }] }, { id: 'b', nodes: [{ opensDiagram: 'a' }] }];
    assert.deepEqual(validateDiagramLinks(docs), []);
  });
  it('still checks when a symbolic link leads to the repository', () =>
    withTree({ 'x.md': '' }, (dir) => {
      fs.symlinkSync(ROOT, path.join(dir, 'link'));
      const run = runScript(path.join(dir, 'link', '090-tests', '020-schema-check.mjs'));
      assert.match(run.stdout, /passed/, run.stderr);
    }));
  it('finds the bundled diagrams', () => assert.ok(listDiagramIds().length > 0));
});

describe('structure checker', () => {
  const tree = {
    'README.md': '# Root\n\nSee [docs](010-docs/README.md) and [rules](AGENTS.md).\n',
    'AGENTS.md': '# Rules\n\nNever write `Last verified: today`.\n\nLast verified: this rule file may quote it.\n',
    'LICENSE': 'MIT',
    '010-docs/README.md': '# Docs\n\n## A & B\n\n- [rules](AGENTS.md)\n- [guide](010-guide.md)\n',
    '010-docs/AGENTS.md': '# Rules\n',
    '010-docs/010-guide.md': '# Guide\n\n[up](README.md#a--b)\n',
  };
  const guide = '010-docs/010-guide.md';
  const rows = [
    ['a valid tree', {}, null],
    ['a missing README', { '010-docs/README.md': null }, '010-docs: README.md is missing'],
    ['missing rules', { '010-docs/AGENTS.md': null }, '010-docs: AGENTS.md is missing'],
    ['an unnumbered folder', { 'docs/README.md': '', 'docs/AGENTS.md': '' }, 'docs: name must look like'],
    ['a folder number between tens', { '015-x/README.md': '', '015-x/AGENTS.md': '' }, '015-x: number must be a multiple of 10'],
    ['the folder number zero', { '000-x/README.md': '', '000-x/AGENTS.md': '' }, '000-x: number must be a multiple of 10'],
    ['a stray root file', { 'notes.txt': '' }, 'notes.txt: unexpected file at the root'],
    ['ignored folders and files in a download without Git', { '.gitignore': 'node_modules/\n.DS_Store\n', 'node_modules/x/README.md': '[x](nope.md)', '.DS_Store': '' }, null],
    ['wrangler.jsonc at the root', { 'wrangler.jsonc': '{}' }, null],
    ['an ignored .wrangler folder', { '.gitignore': '.wrangler/\n', '.wrangler/state/x': '' }, null],
    ['a stray root folder', { '.cache/x': '' }, '.cache: unexpected folder at the root'],
    ['GitHub workflows', { '.github/workflows/verify.yml': '' }, null],
    ['unnumbered Markdown', { '010-docs/notes.md': '' }, '010-docs/notes.md: name must look like'],
    ['an unnumbered script', { '010-docs/helper.mjs': '' }, '010-docs/helper.mjs: name must look like'],
    ['Markdown with capitals in its ending', { '010-docs/notes.MD': '' }, '010-docs/notes.MD: name must look like'],
    ['a file number between tens', { '010-docs/015-x.json': '' }, '010-docs/015-x.json: number must be a multiple of 10'],
    ['a file that no README lists', { '010-docs/020-new.md': '' }, '010-docs/README.md: does not list 010-docs/020-new.md'],
    ['a broken link', { [guide]: '[x](nope.md)' }, 'broken link nope.md'],
    ['a link with the wrong capitals', { [guide]: '[x](readme.md)' }, 'broken link readme.md'],
    ['a link outside the repository', { [guide]: '[x](/etc/hosts)' }, 'broken link /etc/hosts'],
    ['a broken heading link', { [guide]: '[x](README.md#a-b)' }, 'broken heading link README.md#a-b'],
    ['a broken heading link in the same file', { [guide]: '# G\n[x](#nope)' }, 'broken heading link #nope'],
    ['web and mail links', { [guide]: '[x](https://a.b/c) [y](mailto:a@b.c)' }, null],
    ['links in code samples', { [guide]: '```md\n[x](nope.md)\n```\n`[y](nope.md)`' }, null],
    ['a date banner', { [guide]: 'Last verified: today' }, 'remove the status'],
    ['a bold date banner', { [guide]: '- **Last verified:** today' }, 'remove the status'],
    ['a status banner', { [guide]: '**Status:** Accepted' }, 'remove the status'],
    ['a draft banner', { [guide]: '**Status:** Draft' }, 'remove the status'],
    ['an update date', { [guide]: 'Last updated: today' }, 'remove the status'],
    ['a broken heading link to a folder', { [guide]: '[x](../010-docs#nope)' }, 'broken heading link ../010-docs#nope'],
  ];
  for (const [name, changes, message] of rows) {
    it(message ? `rejects ${name}` : `accepts ${name}`, () => {
      const files = Object.fromEntries(Object.entries({ ...tree, ...changes }).filter(([, content]) => content !== null));
      const errors = withTree(files, (dir) => runStructureCheck(dir));
      if (!message) assert.deepEqual(errors, []);
      else assert.ok(errors.some((error) => error.includes(message)), `expected "${message}", got: ${errors.join(' | ') || 'nothing'}`);
    });
  }

  it('reads every way to write a link', () => {
    const markdown = [
      '[a](one.md "Title") [![i](two.png)](three.md) [b](<four five.md>)',
      '[c [d] e](six.md) <a href="seven.md">x</a> <img alt="" src="eight.png">',
      '[r]: nine.md',
      '~~~',
      '[no](nope.md)',
      '~~~',
      '````md',
      '```',
      '[no](nope.md)',
      '````',
    ].join('\n');
    assert.deepEqual(listLinks(markdown).sort(), ['eight.png', 'four five.md', 'nine.md', 'one.md', 'seven.md', 'six.md', 'three.md', 'two.png']);
  });

  it('names headings as GitHub does', () => {
    const markdown = '# A & B\n## `snake_case` Name\n## Über uns\n## Same\n## Same\n## [Linked](x.md) text\n```\n# no\n```';
    assert.deepEqual([...listAnchors(markdown)], ['a--b', 'snake_case-name', 'über-uns', 'same', 'same-1', 'linked-text']);
  });

  it('finds underlined headings and HTML anchors', () => {
    assert.deepEqual([...listAnchors('Big One\n===\n\nSmall One\n---\n\n<a id="spot"></a>\n\n- item\n---\n')], ['spot', 'big-one', 'small-one']);
  });

  it('exits with an error for a bad tree', () =>
    withTree({ 'notes.txt': '' }, (dir) => {
      const run = runScript(path.join(ROOT, '090-tests', '010-structure-check.mjs'), dir);
      assert.equal(run.status, 1);
      assert.match(run.stderr, /README\.md is missing/);
    }));

  it('ignores local .wrangler state in the repository', () => {
    const gitignore = fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8');
    assert.match(gitignore, /^\.wrangler\/$/m);
  });
});

describe('screenshot checker', () => {
  const ASSETS = '010-docs/010-assets';
  const samples = [...new Set(SHOTS.map((shot) => shot.address.split('/')[0]))];

  /** Runs the checker on a small repository after one change; `seal` records the sources first. */
  const checkTree = (change = () => {}, seal = true) =>
    withTree(
      {
        'README.md': SHOTS.map(({ file }) => `![x](${ASSETS}/${file})`).join('\n'),
        '010-docs/030-user-guide.md': '# Guide',
        'index.html': '<html>',
        '020-app/App.tsx': 'one\ntwo\n',
        '020-app/README.md': '# App',
        '040-scripts/020-capture-doc-assets.mjs': 'x',
        ...Object.fromEntries(samples.map((id) => [`030-diagrams/${id}.json`, '{}'])),
        ...Object.fromEntries(SHOTS.map(({ file }) => [`${ASSETS}/${file}`, 'png'])),
      },
      (dir) => {
        const at = (file) => path.join(dir, file);
        if (seal) fs.writeFileSync(at(`${ASSETS}/${SOURCES_FILE}`), JSON.stringify(fingerprintSources(dir)));
        change(at);
        return runDocsCheck(dir);
      }
    );
  const write = (file, text) => (at) => fs.writeFileSync(at(file), text);

  for (const [name, change, message] of [
    ['an unchanged repository', () => {}, null],
    ['a changed component', write('020-app/App.tsx', 'three'), 'older than 020-app/App.tsx'],
    ['a new component', write('020-app/New.tsx', 'x'), 'older than 020-app/New.tsx'],
    ['a deleted component', (at) => fs.rmSync(at('020-app/App.tsx')), 'older than 020-app/App.tsx'],
    ['a changed example', write(`030-diagrams/${samples[0]}.json`, '{"a":1}'), `older than 030-diagrams/${samples[0]}.json`],
    ['a new diagram of the user', write('030-diagrams/060-mine.json', '{}'), null],
    ['a changed index file', write('020-app/README.md', '# New'), null],
    ['Windows line endings', write('020-app/App.tsx', 'one\r\ntwo\r\n'), null],
    ['a missing picture', (at) => fs.rmSync(at(`${ASSETS}/${SHOTS[0].file}`)), `${SHOTS[0].file} is missing`],
    ['a picture made by hand', write(`${ASSETS}/990-mine.png`, 'png'), '990-mine.png has no entry in SHOTS'],
    ['a picture that no document shows', write('README.md', '# Empty'), 'appears in neither'],
    ['a missing record', (at) => fs.rmSync(at(`${ASSETS}/${SOURCES_FILE}`)), `${SOURCES_FILE} is missing`],
  ]) {
    it(message ? `rejects ${name}` : `accepts ${name}`, () => {
      const { errors, skipped } = checkTree(change);
      assert.equal(skipped, null);
      if (message) assert.ok(errors.some((error) => error.includes(message)), errors.join('\n') || 'no error');
      else assert.deepEqual(errors, []);
    });
  }

  it('skips a checkout without the examples, and says so', () => {
    const { errors, skipped } = checkTree((at) => fs.rmSync(at(`030-diagrams/${samples[0]}.json`)), false);
    assert.deepEqual(errors, []);
    assert.match(skipped, new RegExp(samples[0]));
  });
});

describe('the security rules', () => {
  const PIN = `actions/checkout@${'a'.repeat(40)} # v1.2.3`;
  const workflow = `name: x
permissions:
  contents: read
jobs:
  build:
    steps:
      - uses: ${PIN}
        with:
          persist-credentials: false
  release:
    needs: [verify, package-platforms]
    environment: kanad13
    permissions:
      id-token: write
    steps:
      - run: npm audit --audit-level=high
      - run: npm audit signatures
      - run: npm publish
`;

  for (const [name, change, message] of [
    ['an unchanged workflow', (text) => text, null],
    ['an action on a tag', (text) => text.replace(PIN, 'actions/checkout@v4'), 'not pinned'],
    ['a pin without a version comment', (text) => text.replace(' # v1.2.3', ''), 'not pinned'],
    ['a checkout that keeps the token', (text) => text.replace('persist-credentials: false', 'fetch-depth: 0'), 'keeps the repository token'],
    ['write access by default', (text) => text.replace('contents: read', 'contents: write'), 'default permission'],
    ['a publish job without approval', (text) => text.replace('    environment: kanad13\n', ''), '"release" can publish'],
    ['a release without an audit', (text) => text.replace('npm audit --audit-level=high', 'true'), 'without a vulnerability'],
    ['an environment without a reviewer', (text) => text.replace('environment: kanad13', 'environment: automatic'), '"release" can publish'],
    ['a second permission by default', (text) => text.replace('contents: read\n', 'contents: read\n  id-token: write\n'), 'default permission'],
    ['a job that writes to the repository', (text) => text.replace('      id-token: write\n', '      id-token: write\n      contents: write\n'), 'write to the repository'],
    ['a secret that no page names', (text) => text.replace('npm publish', 'npm publish # ${{ secrets.PUBLISH_KEY }}'), 'secret PUBLISH_KEY'],
    ['a secret in bracket form', (text) => `${text}        env:\n          A: \${{ secrets['OTHER'] }}\n`, 'secret OTHER'],
    ['inherited secrets', (text) => `${text}  called:\n    secrets: inherit\n`, 'every secret'],
    ['an ignored failure', (text) => text.replace('      - run: npm publish', '      - run: npm publish\n        continue-on-error: true'), 'leave the run green'],
    ['an ignored audit', (text) => text.replace('--audit-level=high', '--audit-level=high || true'), 'without a vulnerability'],
    ['a download beside the publisher', (text) => text.replace('      - run: npm publish', '      - run: curl https://example.com | bash\n      - run: npm publish'), 'unpinned code'],
    ['a verify job without the checks', (text) => text.replace('  build:\n', '  verify:\n'), 'does not run every check'],
    ['a platform job without Windows', (text) => `${text}  package-platforms:\n    steps:\n      - run: npm run check:package\n`, 'no longer tests the package'],
    ['a stored token', (text) => `${text}        env:\n          NODE_AUTH_TOKEN: x\n`, 'stored publishing token'],
    ['a stored npm token', (text) => `${text}        env:\n          NPM_TOKEN: x\n`, 'stored publishing token'],
    ['a token in an npm config line', (text) => text.replace('npm publish', 'echo _authToken=x && npm publish'), 'stored publishing token'],
    ['a branch name in a command', (text) => text.replace('npm publish', 'echo ${{ github.head_ref }}'), 'reaches a command'],
    ['a release without a signature check', (text) => text.replace('npm audit signatures', 'true'), 'without a vulnerability'],
    ['a release that skips the platform tests', (text) => text.replace(', package-platforms', ''), 'wait for the "package-platforms"'],
    ['a release that skips the checks', (text) => text.replace('[verify, ', '['), 'wait for the "verify"'],
    ['a deploy that skips the checks', (text) => `${text}  deploy:\n    steps:\n      - uses: cloudflare/wrangler-action@${'b'.repeat(40)} # v4.0.0\n        with:\n          wranglerVersion: '4.0.0'\n`, '"deploy" does not wait'],
    ['a deploy that skips the release', (text) => `${text}  deploy:\n    needs: verify\n    steps:\n      - uses: cloudflare/wrangler-action@${'b'.repeat(40)} # v4.0.0\n        with:\n          wranglerVersion: '4.0.0'\n`, 'wait for the "release"'],
    ['a deploy that ignores a failed release', (text) => `${text}  deploy:\n    needs: [verify, release]\n    if: \${'{'}{ !cancelled() }}\n    steps:\n      - uses: cloudflare/wrangler-action@${'b'.repeat(40)} # v4.0.0\n        with:\n          wranglerVersion: '4.0.0'\n`, 'after a failed release'],
    ['a release that only a comment waits for', (text) => `${text}  deploy:\n    needs: [verify, package-platforms] # not release\n    steps:\n      - uses: cloudflare/wrangler-action@${'b'.repeat(40)} # v4.0.0\n        with:\n          wranglerVersion: '4.0.0'\n`, 'wait for the "release"'],
    ['a deploy that admits a failed release', (text) => `${text}  deploy:\n    needs: [verify, package-platforms, release]\n    if: needs.release.result == 'success' || needs.release.result == 'failure'\n    steps:\n      - uses: cloudflare/wrangler-action@${'b'.repeat(40)} # v4.0.0\n        with:\n          wranglerVersion: '4.0.0'\n`, 'after a failed release'],
    ['a risky trigger', (text) => text.replace('jobs:', 'on: pull_request_target\njobs:'), 'pull_request_target'],
    ['event text in a command', (text) => text.replace('npm publish', 'echo ${{ github.event.head_commit.message }}'), 'reaches a command'],
    ['an unpinned wrangler', (text) => text.replace('npm publish', `x\n      - uses: cloudflare/wrangler-action@${'b'.repeat(40)} # v4.0.0`), 'wrangler version'],
  ]) {
    it(message ? `rejects ${name}` : `accepts ${name}`, () => {
      const problems = findWorkflowProblems(change(workflow));
      if (message) assert.ok(problems.some((problem) => problem.includes(message)), problems.join('\n') || 'no problem');
      else assert.deepEqual(problems, []);
    });
  }

  for (const [name, change] of [
    ['a release that names its jobs as a block list', (text) => text.replace('[verify, package-platforms]', '\n      - verify\n      - package-platforms')],
    ['a deploy with a pinned wrangler', (text) => `${text}  deploy:\n    needs: [verify, package-platforms, release]\n    steps:\n      - uses: cloudflare/wrangler-action@${'b'.repeat(40)} # v4.0.0\n        with:\n          wranglerVersion: '4.0.0'\n`],
    ['an audit that stops at moderate', (text) => text.replace('=high', '=moderate')],
    ['an audit that stops at low', (text) => text.replace('=high', '=low')],
    ['a comment that names a risky trigger', (text) => `# never pull_request_target\n${text}`],
  ]) {
    it(`accepts ${name}`, () => assert.deepEqual(findWorkflowProblems(change(workflow)), []));
  }

  const good = { license: 'MIT', resolved: 'https://registry.npmjs.org/a/-/a-1.0.0.tgz', integrity: 'sha512-x' };
  for (const [name, location, entry, message] of [
    ['a permissive package', 'node_modules/a', good, null],
    ...['ISC', 'BSD-2-Clause', 'BSD-3-Clause', 'Apache-2.0', '0BSD', 'BlueOak-1.0.0'].map((license) => [
      `a package under ${license}`, 'node_modules/a', { ...good, license }, null,
    ]),
    ['the file watcher that has an install script', 'node_modules/fsevents', { ...good, hasInstallScript: true }, null],
    ['the style processor under its license', 'node_modules/lightningcss-linux-x64-gnu', { ...good, license: 'MPL-2.0' }, null],
    ['an excepted package under another license', 'node_modules/elkjs', { ...good, license: 'GPL-3.0' }, 'license GPL-3.0'],
    ['a development or optional tool', 'node_modules/a', { ...good, devOptional: true, hasInstallScript: true }, null],
    ['a package inside another tarball', 'node_modules/a', { license: 'MIT', inBundle: true }, null],
    ['a copyleft package inside another tarball', 'node_modules/a', { license: 'GPL-3.0', inBundle: true }, 'license GPL-3.0'],
    ['a development tool with an install script', 'node_modules/a', { ...good, dev: true, hasInstallScript: true }, null],
    ['a named license exception', 'node_modules/elkjs', { ...good, license: 'EPL-2.0 OR GPL-3.0-or-later' }, null],
    ['an install script', 'node_modules/a', { ...good, hasInstallScript: true }, 'a runs an install script'],
    ['a new copyleft package', 'node_modules/a', { ...good, license: 'GPL-3.0' }, 'license GPL-3.0'],
    ['a named license on another package', 'node_modules/a', { ...good, license: 'EPL-2.0' }, 'license EPL-2.0'],
    ['a package from another server', 'node_modules/a', { ...good, resolved: 'https://example.com/a.tgz' }, 'npm registry'],
    ['a nested package without a checksum', 'node_modules/b/node_modules/a', { ...good, integrity: undefined }, 'a does not come'],
  ]) {
    it(message ? `rejects ${name}` : `accepts ${name}`, () => {
      const problems = findLockfileProblems({ packages: { '': {}, [location]: entry } });
      if (message) assert.ok(problems.some((problem) => problem.includes(message)), problems.join('\n') || 'no problem');
      else assert.deepEqual(problems, []);
    });
  }

  const notice = (license) => `react 19.0.0 (${license})\n\ntext`;
  const builtPage = (...notices) =>
    `<script type="text/plain" id="pmd-licenses">${['Tool 1.0.0\n\nMIT', ...notices].join(`\n\n${'-'.repeat(40)}\n\n`)}</script>`;
  for (const [name, html, message] of [
    ['notices under the named licenses', builtPage(notice('MIT'), notice('ISC'), notice('BSD-3-Clause')), null],
    ['a notice under another license', builtPage(notice('GPL-3.0')), 'react has the license GPL-3.0'],
    ['a notice without a heading', builtPage('text only'), 'no heading'],
    ['a list without a package', builtPage(), 'names no package'],
    ['a page without a license list', '<html></html>', 'no license list'],
  ]) {
    it(message ? `rejects ${name}` : `accepts ${name}`, () => {
      const problems = findEmbeddedLicenseProblems(html);
      if (message) assert.ok(problems.some((problem) => problem.includes(message)), problems.join('\n') || 'no problem');
      else assert.deepEqual(problems, []);
    });
  }

  for (const source of [
    '<div dangerouslySetInnerHTML={x} />',
    'el.innerHTML = x',
    'el.outerHTML = x',
    "el.insertAdjacentHTML('beforeend', x)",
    'range.createContextualFragment(x)',
    'el.setHTMLUnsafe(x)',
    'frame.srcdoc = x',
    'document.write(x)',
    "el.setAttribute('onclick', x)",
    'eval(x)',
    'new Function(x)',
    'Function(x)()',
    'setTimeout("run()", 10)',
    "setInterval('run()', 10)",
    'import(url)',
    'fetch("/a")',
    'new XMLHttpRequest()',
    'new WebSocket(url)',
    'navigator.sendBeacon(url)',
    'new EventSource(url)',
    'new Worker(url)',
    'new SharedWorker(url)',
    'window.open(url)',
    'location.assign(url)',
    'location.replace(url)',
    'window.location = url',
    'location.href = url',
    "el['innerHTML'] = x",
    "document.createElement('script')",
    'new RTCPeerConnection()',
    // A "//" or "/*" inside a string must not hide what follows it.
    "const slashes = '//'; el.innerHTML = x",
    'const open = "/*"; eval(x); /* done */',
  ]) {
    it(`finds the sink in ${source}`, () => assert.equal(findUnsafeSinks(source).length, 1, source));
  }

  it('leaves comments and harmless look-alikes alone', () => {
    const source = [
      '// no runtime fetch() calls',
      '/* eval(x) */',
      'const url = "https://a.example"; // then eval(x)',
      'const location = parseViewerHash(hash); if (location.href === url) setTimeout(run, 10);',
      'refetch(); isFunction(x);',
    ].join('\n');
    assert.deepEqual(findUnsafeSinks(source), []);
  });

  it('accepts a package that runs nothing during installation', () => {
    assert.deepEqual(findPackageProblems({ scripts: { prepack: 'x', test: 'y' } }), []);
  });
  for (const hook of ['preinstall', 'install', 'postinstall', 'prepare']) {
    it(`rejects a "${hook}" script`, () => assert.equal(findPackageProblems({ scripts: { [hook]: 'node x.js' } }).length, 1));
  }

  const policy =
    "default-src 'none'; script-src 'sha256-ab+/=' 'sha256-cd'; style-src 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; form-action 'none'";
  const securedPage = (content, before = '') =>
    `<!doctype html>\n<!-- note -->\n<html lang="en">\n<head>\n<meta charset="UTF-8" />\n${before}<meta http-equiv="Content-Security-Policy" content="${content}" />\n</head>`;
  it('accepts the expected policy', () => assert.deepEqual(findPolicyProblems(securedPage(policy)), []));
  it('accepts comments before the policy', () =>
    assert.deepEqual(findPolicyProblems(securedPage(policy, '<!----><!--><!-- a -> b -->\n')), []));
  for (const [name, html, message] of [
    ['a page without a policy', '<!doctype html>', 'no security policy'],
    ['a resource before the policy', securedPage(policy, '<link rel="stylesheet" href="https://a.example/x.css">'), 'comes before'],
    // A browser ends a comment at "<!-->", "<!--->", and "--!>", so what follows is live.
    // "<htmlx>" is another element, which a browser creates in front of the policy.
    ['an element whose name only starts with "html"', securedPage(policy).replace('<html lang="en">', '<htmlx>'), 'comes before'],
    ['a resource after an empty comment', securedPage(policy, '<!--><link href="x.css">-->'), 'comes before'],
    ['a resource after a one-dash comment', securedPage(policy, '<!---><link href="x.css">-->'), 'comes before'],
    ['a resource after a "--!>" comment', securedPage(policy, '<!-- a --!><link href="x.css">-->'), 'comes before'],
    ['a resource between two comments', securedPage(policy, '<!-- a --><link href="x.css"><!-- b -->'), 'comes before'],
    ['pictures from any host', securedPage(policy.replace('data:', 'data: https:')), 'img-src'],
    ['one outside host', securedPage(`${policy}; connect-src https://a.example`), 'extra directive, connect-src'],
    ['open defaults', securedPage(policy.replace("default-src 'none'", 'default-src https:')), 'default-src'],
    ['eval', securedPage(policy.replace("script-src ", "script-src 'unsafe-eval' ")), 'script-src'],
    ['scripts from the host', securedPage(policy.replace("script-src ", "script-src 'self' ")), 'script-src'],
    ['outside styles', securedPage(policy.replace("'unsafe-inline'", "'unsafe-inline' https:")), 'style-src'],
    ['a missing base rule', securedPage(policy.replace("base-uri 'none'; ", '')), 'base-uri'],
    ['a missing form rule', securedPage(policy.replace("; form-action 'none'", '')), 'form-action'],
    ['a repeated directive', securedPage(`default-src https:; ${policy}`), 'repeats'],
  ]) {
    it(`rejects ${name}`, () => {
      const problems = findPolicyProblems(html);
      assert.ok(problems.some((problem) => problem.includes(message)), problems.join('\n') || 'no problem');
    });
  }

  // Joined at run time, so this file holds no text that looks like a secret.
  const fake = (prefix, length, filler = 'A1') => prefix + filler.repeat(length).slice(0, length);
  for (const [kind, secret] of [
    ['npm token', fake(['npm', ''].join('_'), 36)],
    ['GitHub token', fake(['ghp', ''].join('_'), 36)],
    ['GitHub token', fake(['github', 'pat', ''].join('_'), 60)],
    ['AWS access key', fake(['AK', 'IA'].join(''), 16)],
    ['AWS access key', fake(['AS', 'IA'].join(''), 16)],
    ['npm registry token', `//registry.npmjs.org/:${['_auth', 'Token'].join('')}=${fake('', 36, 'ab12-')}`],
    ['Cloudflare token', `${['CLOUDFLARE', 'API', 'TOKEN'].join('_')}="${fake('', 40)}"`],
    ['private key', ['-----BEGIN RSA', 'PRIVATE KEY-----'].join(' ')],
    ['private key', ['-----BEGIN', 'PRIVATE KEY-----'].join(' ')],
    ['API secret key', fake(['sk', 'ant', ''].join('-'), 40)],
    ['API secret key', fake(['sk', 'proj', ''].join('-'), 40)],
    ['Slack token', fake(['xo', 'xb-'].join(''), 20)],
  ]) {
    it(`names a ${kind} without repeating it`, () => assert.deepEqual(findSecrets(`value = ${secret}`), [kind]));
  }

  it('leaves names that only start like a secret alone', () => {
    assert.deepEqual(findSecrets('npm_execpath, ghp_ and sk-short alone'), []);
  });

  it('puts markup into every free text of a diagram, and into no ID', () => {
    const doc = {
      id: 'x',
      title: 'T',
      nodes: [{ id: 'n', tag: 'Z', tooltip: 'tip', appendix: { position: 'top', text: 'a' }, fields: [{ name: 'key', type: 'uuid', handle: 'target' }, { name: 'owner', type: 'text' }] }],
    };
    const [node] = poison(doc).nodes;
    assert.equal(node.id, 'n');
    assert.equal(node.appendix.position, 'top');
    assert.equal(node.fields[0].name, 'key');
    for (const text of [poison(doc).title, node.tag, node.tooltip, node.appendix.text, node.fields[0].type, node.fields[1].name, node.fields[1].type]) {
      assert.match(text, /<img src=x>/);
    }
  });
});

describe('the CodeQL report reader', () => {
  const result = (ruleId, uri, hash = 'aa:1') => ({
    ruleId,
    partialFingerprints: { primaryLocationLineHash: hash },
    message: { text: 'Bad\ninput.' },
    locations: [{ physicalLocation: { artifactLocation: { uri }, region: { startLine: 7 } } }],
  });
  const sarif = { runs: [{ results: [result('js/a', 'x.mjs'), result('js/b', 'x.mjs'), result('js/a', 'y.mjs')] }] };

  it('lists each finding with its place and rule', () =>
    assert.deepEqual(listFindings(sarif, [])[0], 'x.mjs:7 js/a: Bad input.'));
  it('leaves out only the dismissed rule in the dismissed file', () =>
    assert.deepEqual(listFindings(sarif, [{ rule: 'js/a', file: 'x.mjs', hash: 'aa:1' }]), [
      'x.mjs:7 js/b: Bad input.',
      'y.mjs:7 js/a: Bad input.',
    ]));
  it('reports a second flaw of a dismissed rule in the same file', () => {
    const two = { runs: [{ results: [result('js/a', 'x.mjs'), result('js/a', 'x.mjs', 'bb:1')] }] };
    assert.equal(listFindings(two, [{ rule: 'js/a', file: 'x.mjs', hash: 'aa:1' }]).length, 1);
  });
});

// ADR-170: public text shows what the tool does, and lists nothing it lacks.
describe('public wording', () => {
  const guides = fs.readdirSync(path.join(ROOT, '050-site/010-guides')).filter((file) => /^\d.*\.md$/.test(file));
  const pages = [
    'README.md',
    '010-docs/030-user-guide.md',
    '010-docs/040-tool-comparison.md',
    '040-scripts/090-build-site.mjs',
    ...guides.map((file) => `050-site/010-guides/${file}`),
  ];
  const banned = {
    'a heading about limits': /^#+ .*\b(limits?|does not cover|not supported)\b/im,
    'a table row where the first tool column says No': /^\|[^|\n]+\| No(?=\s*[|,(])/m,
    'a note about missing support or tests': /\b(no support contract|not certified|does not test|no release test|does not do|one person maintains)\b/i,
    'advice to use another tool': /\b(choose another tool|pick (draw\.io|excalidraw|mermaid|tldraw)|use mermaid gitgraph instead)\b/i,
  };

  it('keeps lists of limits out of public pages and examples', () => {
    const examples = fs.readdirSync(path.join(ROOT, '030-diagrams')).filter((file) => /^\d.*\.json$/.test(file));
    for (const file of [...pages, ...examples.map((name) => `030-diagrams/${name}`)]) {
      const text = fs.readFileSync(path.join(ROOT, file), 'utf8');
      for (const [what, pattern] of Object.entries(banned)) assert.doesNotMatch(text, pattern, `${file} has ${what}`);
    }
  });
});
