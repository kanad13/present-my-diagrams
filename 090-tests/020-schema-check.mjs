/**
 * Validates every diagram against the schema and the rules a schema cannot express.
 *
 * Architectural Purpose:
 *   Gives an author one clear message per mistake before layout, build, or browser
 *   checks run.
 *
 * Approach & Invariants:
 *   Applies `030-diagrams/010-schema.json` itself, so a limit lives in one place.
 *   The small evaluator below supports only the keywords that the schema uses and
 *   stops on any other, so a new keyword can never pass unchecked. Rules that
 *   compare two parts of a file, such as an edge and its nodes, follow as code.
 */
import fs from 'node:fs';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { DIAGRAMS_DIR, ROOT, SCHEMA_FILE, isCommand, listDiagramIds } from '../040-scripts/060-project-files.mjs';

const localSchema = path.join(DIAGRAMS_DIR, SCHEMA_FILE);
const schemaPath = fs.existsSync(localSchema) ? localSchema : path.join(ROOT, '030-diagrams', SCHEMA_FILE);
const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));

const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const TYPE_TESTS = {
  object: isObject,
  array: Array.isArray,
  string: (value) => typeof value === 'string',
  number: Number.isFinite,
  boolean: (value) => typeof value === 'boolean',
};
const ANNOTATIONS = new Set(['$schema', '$id', '$comment', '$defs', 'title', 'description']);

// Characters, not UTF-16 units, so an emoji counts once as the JSON Schema standard requires.
const countChars = (text) => [...text].length;

/** One test per schema keyword. Each returns a message, or nothing when the value passes. */
const KEYWORDS = {
  type: (value, type) => !TYPE_TESTS[type](value) && `must be ${type === 'object' || type === 'array' ? 'an' : 'a'} ${type}`,
  const: (value, wanted) => !isDeepStrictEqual(value, wanted) && `must equal ${JSON.stringify(wanted)}`,
  enum: (value, allowed) => !allowed.includes(value) && `must be one of ${allowed.join(', ')}; got ${JSON.stringify(value)}`,
  pattern: (value, pattern) =>
    typeof value === 'string' &&
    !new RegExp(pattern, 'u').test(value) &&
    (pattern === '\\S' ? 'must not be blank' : `must match ${pattern}; got "${value}"`),
  minLength: (value, min) => typeof value === 'string' && countChars(value) < min && `must have at least ${min} characters`,
  maxLength: (value, max) =>
    typeof value === 'string' && countChars(value) > max && `must have at most ${max} characters; got ${countChars(value)}`,
  minimum: (value, min) => typeof value === 'number' && value < min && `must be at least ${min}`,
  maximum: (value, max) => typeof value === 'number' && value > max && `must be at most ${max}`,
  minItems: (value, min) => Array.isArray(value) && value.length < min && `must have at least ${min} entries`,
  maxItems: (value, max) => Array.isArray(value) && value.length > max && `must have at most ${max} entries`,
  uniqueItems: (value, on) =>
    on && Array.isArray(value) && new Set(value.map((v) => JSON.stringify(v))).size < value.length && 'must not repeat an entry',
};

/**
 * Applies one schema to one value.
 *
 * @param {object | boolean} rule Schema, or `false` for a property that this kind ignores.
 * @param {unknown} value Value to test.
 * @param {(string | number)[]} at Path from the document root.
 * @returns {{ at: (string | number)[], message: string, structural?: boolean }[]} One entry per problem.
 * @throws {Error} When the schema uses a keyword that this evaluator does not support.
 */
export function applySchema(rule, value, at = []) {
  if (rule === false) return [{ at, message: 'has no effect on this kind; remove it' }];
  const problems = [];
  const passes = (sub) => applySchema(sub, value, at).length === 0;
  for (const [keyword, arg] of Object.entries(rule)) {
    if (ANNOTATIONS.has(keyword)) continue;
    if (KEYWORDS[keyword]) {
      const message = KEYWORDS[keyword](value, arg);
      if (message) problems.push({ at, message, structural: keyword === 'type' });
      if (message && keyword === 'type') return problems;
    } else if (keyword === '$ref') {
      problems.push(...applySchema(schema.$defs[arg.replace('#/$defs/', '')], value, at));
    } else if (keyword === 'required') {
      for (const key of arg) {
        if (isObject(value) && !(key in value)) problems.push({ at, message: `needs "${key}"`, structural: true });
      }
    } else if (keyword === 'properties') {
      for (const [key, sub] of Object.entries(arg)) {
        if (isObject(value) && key in value) problems.push(...applySchema(sub, value[key], [...at, key]));
      }
    } else if (keyword === 'additionalProperties' && arg === false) {
      for (const key of isObject(value) ? Object.keys(value) : []) {
        if (!(key in rule.properties)) problems.push({ at, message: `unexpected property "${key}"` });
      }
    } else if (keyword === 'items') {
      if (Array.isArray(value)) value.forEach((entry, i) => problems.push(...applySchema(arg, entry, [...at, i])));
    } else if (keyword === 'allOf') {
      for (const sub of arg) problems.push(...applySchema(sub, value, at));
    } else if (keyword === 'anyOf' || keyword === 'oneOf') {
      const matches = arg.filter(passes).length;
      if (keyword === 'anyOf' ? matches === 0 : matches !== 1) {
        const names = arg.map((sub) => (sub.required ? `"${sub.required.join('" and "')}"` : `a non-empty ${sub.type}`));
        problems.push({ at, message: `needs ${names.join(' or ')}` });
      }
    } else if (keyword === 'not') {
      if (passes(arg)) problems.push({ at, message: 'has a combination that is not allowed' });
    } else if (keyword === 'if') {
      const branch = passes(arg) ? rule.then : rule.else;
      if (branch) problems.push(...applySchema(branch, value, at));
    } else if (keyword !== 'then' && keyword !== 'else') {
      throw new Error(`010-schema.json uses "${keyword}", which 090-tests/020-schema-check.mjs does not support yet`);
    }
  }
  return problems;
}

const LIST_NAMES = { nodes: 'node', edges: 'edge', slides: 'slide' };

/** Names the broken part by ID, because authors search a file by ID and not by index. */
function describePath(doc, [list, index, ...rest]) {
  const entry = LIST_NAMES[list] && index !== undefined ? doc[list][index] : undefined;
  const parts = LIST_NAMES[list] && index !== undefined ? rest : [list, index, ...rest].filter((part) => part !== undefined);
  const name = LIST_NAMES[list] && index !== undefined ? ` ${LIST_NAMES[list]} "${typeof entry?.id === 'string' ? entry.id : `#${index + 1}`}"` : '';
  const tail = parts.map((part) => (typeof part === 'number' ? `[${part + 1}]` : `.${part}`)).join('');
  return `${name}${name ? tail : tail.replace(/^\./, ' ')}`;
}

/**
 * Lists the ports of a node in the order that the viewer draws them.
 *
 * React Flow connects an edge without a named port to the first one drawn.
 *
 * @param {object} node Valid node.
 * @returns {{ source: string[], target: string[] }} Port IDs by direction.
 */
export function listPorts(node) {
  const ports = { source: [], target: [] };
  for (const field of node.fields ?? []) {
    if (field.handle === 'target' || field.handle === 'both') ports.target.push(`${field.name}-in`);
    if (field.handle === 'source' || field.handle === 'both') ports.source.push(`${field.name}-out`);
  }
  if (node.handles?.length) {
    for (const side of ['left', 'right', 'top', 'bottom']) {
      for (const handle of node.handles) if (handle.position === side) ports[handle.type]?.push(handle.id);
    }
  } else if (node.kind !== 'databaseSchema' && node.kind !== 'labeledGroup') {
    ports.source.push('out');
    ports.target.push('in');
  }
  return ports;
}

/** Lists a node and its groups from the inside out, and stops when groups form a loop. */
function listAncestry(id, nodeMap) {
  const chain = [];
  for (let current = id; current !== undefined && !chain.includes(current); current = nodeMap.get(current)?.parentId) {
    chain.push(current);
  }
  return chain;
}

function checkIds(list, report, noun) {
  const seen = new Set();
  for (const entry of list) {
    if (seen.has(entry.id)) report(`${noun} "${entry.id}"`, `duplicate ${noun} id`);
    seen.add(entry.id);
  }
}

function checkNode(node, doc, nodeMap, report) {
  const ctx = `node "${node.id}"`;
  if (node.kind !== 'labeledGroup' && node.title.trim().split(/\s+/).length > 8) report(ctx, 'title exceeds 8 words');
  for (const key of ['position', 'width', 'height']) {
    if (node[key] === undefined) report(ctx, `has no ${key}; run npm run layout`);
  }
  if (node.opensDiagram === doc.id) report(ctx, 'opensDiagram must name another diagram, not its own');

  const ports = listPorts(node);
  const portIds = [...ports.source, ...ports.target];
  for (const id of new Set(portIds.filter((id, i) => portIds.indexOf(id) !== i))) {
    report(ctx, `has two ports with the id "${id}"`);
  }
  const fieldNames = (node.fields ?? []).map((field) => field.name);
  for (const name of new Set(fieldNames.filter((name, i) => fieldNames.indexOf(name) !== i))) {
    report(ctx, `has two fields named "${name}"`);
  }

  if (node.parentId === undefined) return;
  if (node.parentId === node.id) return report(ctx, 'cannot be its own parent');
  const parent = nodeMap.get(node.parentId);
  if (!parent) return report(ctx, `parentId "${node.parentId}" does not exist`);
  if (parent.kind !== 'labeledGroup') return report(ctx, `parentId "${node.parentId}" must name a labeledGroup`);
  const chain = listAncestry(node.id, nodeMap);
  if (nodeMap.get(chain.at(-1))?.parentId !== undefined && nodeMap.has(nodeMap.get(chain.at(-1)).parentId)) {
    return report(ctx, 'parentId forms a cycle');
  }
  const depth = chain.filter((id) => nodeMap.get(id)?.kind === 'labeledGroup').length;
  if (depth > 2) report(ctx, `sits in ${depth} levels of groups; the maximum is 2`);

  // The viewer silently moves a child that leaves its group, so the file must be right.
  const isPlaced = [node, parent].every((n) => n.position && n.width !== undefined && n.height !== undefined);
  if (isPlaced && (node.position.x + node.width > parent.width + 1 || node.position.y + node.height > parent.height + 1)) {
    report(ctx, `leaves its group "${parent.id}"; run npm run layout, or remove "pinned" if that does not help`);
  }
}

const hasLiveData = (node) => Boolean(node.metric || (node.status && node.status !== 'none'));

function checkEdges(doc, nodeMap, report) {
  const edgeByRoute = new Map();
  for (const edge of doc.edges) {
    const ctx = `edge "${edge.id}"`;
    if (edge.source === edge.target) report(ctx, 'must join two different nodes');
    const route = ['source', 'target'].map((end) => {
      const node = nodeMap.get(edge[end]);
      if (!node) return report(ctx, `${end} "${edge[end]}" does not exist`);
      if (node.kind === 'labeledGroup') return report(ctx, `${end} "${node.id}" cannot be a labeledGroup`);
      const ports = listPorts(node)[end];
      const wanted = edge[`${end}Handle`];
      if (ports.length === 0) return report(ctx, `${end} "${node.id}" has no ${end} port`);
      if (wanted !== undefined && !ports.includes(wanted)) {
        return report(ctx, `${end}Handle "${wanted}" is not a port of "${node.id}" (valid: ${ports.join(', ')})`);
      }
      if (edge.kind === 'edgeWithNodeData' && !hasLiveData(node)) {
        report(ctx, `edgeWithNodeData needs a metric or status on ${end} "${node.id}"`);
      }
      return `${node.id} ${wanted ?? ports[0]}`;
    });
    if (route.includes(undefined)) continue;
    // Two edges between the same ports draw on top of each other, so readers see only one.
    const key = route.join(' -> ');
    if (edgeByRoute.has(key)) {
      report(ctx, `hides edge "${edgeByRoute.get(key)}", which joins the same ports; merge them or give one its own handles`);
    } else {
      edgeByRoute.set(key, edge.id);
    }
  }
}

function checkSteps(slide, doc, nodeMap, report) {
  const isTargeted = (id) => listAncestry(id, nodeMap).some((ancestor) => slide.targetIds.includes(ancestor));
  const nodeStep = new Map();
  const edgeStep = new Map();
  slide.steps.forEach((step, index) => {
    const ctx = `slide "${slide.id}" step ${index + 1}`;
    const place = (map, id) => {
      if (map.has(id)) report(ctx, `"${id}" already appears in step ${map.get(id) + 1}; list it once, because it stays visible`);
      else map.set(id, index);
    };
    for (const id of step.show ?? []) {
      if (!nodeMap.has(id)) report(ctx, `"${id}" does not exist in nodes`);
      else if (!isTargeted(id)) report(ctx, `"${id}" is not in this slide's targetIds; add it there too`);
      else place(nodeStep, id);
    }
    for (const id of step.showEdges ?? []) {
      const edge = doc.edges.find((e) => e.id === id);
      if (!edge) report(ctx, `edge "${id}" does not exist in edges`);
      else if (!isTargeted(edge.source) || !isTargeted(edge.target)) {
        report(ctx, `edge "${id}" needs both of its nodes in this slide's targetIds`);
      } else place(edgeStep, id);
    }
  });
  // Same rule as findRevealStep in 020-app/slideNavigation.ts: a card without its own step follows its group.
  const findStep = (id) => nodeStep.get(listAncestry(id, nodeMap).find((ancestor) => nodeStep.has(ancestor))) ?? 0;
  for (const [id, step] of edgeStep) {
    const edge = doc.edges.find((e) => e.id === id);
    for (const nodeId of [edge.source, edge.target]) {
      if (findStep(nodeId) > step) {
        report(`slide "${slide.id}" step ${step + 1}`, `shows edge "${id}" before its node "${nodeId}" in step ${findStep(nodeId) + 1}`);
      }
    }
  }
  for (const [id, step] of nodeStep) {
    for (const group of listAncestry(id, nodeMap).slice(1)) {
      if (nodeStep.get(group) > step) {
        report(`slide "${slide.id}" step ${step + 1}`, `shows "${id}" before its group "${group}" in step ${nodeStep.get(group) + 1}`);
      }
    }
  }
}

/**
 * Validates one parsed diagram.
 *
 * @param {object} doc Parsed diagram JSON.
 * @param {string} fileName File name, such as `990-building-blocks.json`.
 * @returns {string[]} One message per problem; empty when the diagram is valid.
 */
export function validateDiagramObject(doc, fileName) {
  const problems = applySchema(schema, doc);
  const stem = path.basename(fileName, '.json');
  const errors = problems.map(({ at, message }) =>
    at[0] === 'madeWith'
      ? `${fileName}: madeWith must match the tool credit in ${SCHEMA_FILE}; run "npm run layout -- ${stem}" to rewrite it`
      : `${fileName}${describePath(doc, at)}: ${message}`
  );
  // The rules below read nested values, so they wait until every value has the right type.
  if (problems.some((problem) => problem.structural)) return errors;

  const report = (ctx, message) => {
    errors.push(`${fileName} ${ctx}: ${message}`);
  };
  if (doc.id !== stem) errors.push(`${fileName}: id "${doc.id}" must match the file name "${stem}"`);
  checkIds(doc.nodes, report, 'node');
  checkIds(doc.edges, report, 'edge');
  checkIds(doc.slides ?? [], report, 'slide');
  const nodeMap = new Map(doc.nodes.map((node) => [node.id, node]));
  for (const node of doc.nodes) checkNode(node, doc, nodeMap, report);
  checkEdges(doc, nodeMap, report);
  for (const slide of doc.slides ?? []) {
    for (const id of slide.targetIds) {
      if (!nodeMap.has(id)) report(`slide "${slide.id}"`, `targetId "${id}" does not exist in nodes`);
    }
    if (slide.steps) checkSteps(slide, doc, nodeMap, report);
  }
  return errors;
}

/**
 * Checks that every node link names a diagram that ships in the same viewer.
 *
 * @param {object[]} docs All parsed diagrams.
 * @param {string} [folderLabel] Folder name used in error messages.
 * @returns {string[]} One message per broken link.
 */
export function validateDiagramLinks(docs, folderLabel = '030-diagrams') {
  const ids = new Set(docs.map((doc) => doc?.id));
  return docs.flatMap((doc) =>
    (Array.isArray(doc?.nodes) ? doc.nodes : [])
      .filter((node) => node?.opensDiagram !== undefined && !ids.has(node.opensDiagram))
      .map(
        (node) =>
          `${doc.id}.json node "${node.id}": opensDiagram "${node.opensDiagram}" has no file in ${folderLabel}/; create it or remove the link`
      )
  );
}

/**
 * Validates every diagram in one folder.
 *
 * @param {string} dir Folder that holds the diagram JSON files.
 * @returns {{ count: number, errors: string[] }} Number of files and one message per problem.
 */
export function checkDiagramFolder(dir) {
  const ids = listDiagramIds(dir);
  const errors = ids.length === 0 ? ['No diagram JSON files found.'] : [];
  const docs = [];
  for (const id of ids) {
    try {
      docs.push(JSON.parse(fs.readFileSync(path.join(dir, `${id}.json`), 'utf8')));
      errors.push(...validateDiagramObject(docs.at(-1), `${id}.json`));
    } catch (err) {
      if (!(err instanceof SyntaxError)) throw err;
      errors.push(`${id}.json: invalid JSON (${err.message})`);
    }
  }
  return { count: ids.length, errors: [...errors, ...validateDiagramLinks(docs, path.basename(dir))] };
}

if (isCommand(import.meta.url)) {
  const { count, errors } = checkDiagramFolder(process.argv[2] ?? DIAGRAMS_DIR);
  if (errors.length > 0) {
    console.error('Schema check failed:');
    for (const err of errors) console.error(`  - ${err}`);
    process.exit(1);
  }
  console.log(`Schema check passed (${count} diagram(s)).`);
}
