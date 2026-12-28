/**
 * Offline layout for diagram JSON files.
 *
 * Architectural Purpose:
 *   Computes every size and position before the build, so `elkjs` stays out of
 *   `dist/index.html` and a diagram looks the same on every machine.
 *
 * Approach & Invariants:
 *   Sizes cards from their content, lets ELK place them, and then settles groups
 *   from the inside out. All space, including outside notes and group labels, is
 *   reserved before ELK runs. A pinned node never moves. It grows only when its
 *   content or a child does not fit. A second run changes nothing. Each run also
 *   writes the tool credit into `madeWith`.
 */
import fs from 'node:fs';
import path from 'node:path';
import ELK from 'elkjs/lib/elk.bundled.js';
import {
  BRANCH_STEM_PX,
  countColumns,
  findFanEdges,
  getAppendixSpace,
  getPillPadding,
  getPillRowWidth,
} from '../020-app/cardMetrics.mjs';
import { stampCredit } from './040-credits.mjs';
import { DIAGRAMS_DIR, isCommand, listDiagramIds } from './060-project-files.mjs';

const elk = new ELK();

// Diagram IDs cannot contain underscores, so no node can share this name.
const GRAPH_ID = '__root__';

// Fixed spacing constants keep diagrams compact, legible at >= 85% overview zoom, and visually uniform.
const CANVAS_PAD = 36; // Leaves room for an outside note on the first card.
const GROUP_PAD_LABEL = 58; // Clears the inset corner header badge without leaving an empty ceiling.
const GROUP_PAD = 28; // Keeps inner cards clear of the solid group border without inflating boxes.
const NODE_GAP = 48; // Compact vertical rhythm that still clears outside notes between stacked cards.
const LAYER_GAP = 156; // Holds edge pills and buttons cleanly without stretching diagrams into wide ribbons.
const SLIDE_GAP = 120; // Separates deck slides tightly without crowding adjacent frames.
const LABEL_CHAR_PX = 6.6; // Width of one character of the monospace line label.
const LABEL_CLEARANCE_PX = 48; // Label padding, the arrowhead, and air on both sides.

const isPinned = (node) => node.pinned === true;

/** Removes a pin without a position, because it names no place to keep. */
function dropEmptyPin(node) {
  if (node.position || !node.pinned) return node;
  const { pinned, ...rest } = node;
  return rest;
}

/**
 * Estimates the width that a group needs to show its corner label in full.
 *
 * @param {object} node Diagram node spec with `kind === 'labeledGroup'`.
 * @returns {number} Minimum pixel width.
 */
export function estimateGroupLabelMinWidth(node) {
  const tag = node.tag ? countColumns(node.tag) * 7 + 20 : 0;
  const subtitle = node.subtitle ? countColumns(node.subtitle) * 6 + 12 : 0;
  const label = tag + countColumns(node.title) * 8 + subtitle;
  // The viewer lets a label fill at most 90% of its group.
  return Math.round(Math.max(label + 84, (label + 24) / 0.9));
}

/**
 * Counts the lines that a wrapped text fills.
 *
 * @param {string | undefined} text Text to wrap.
 * @param {number} width Available width in pixels.
 * @param {number} charPx Average character width in pixels.
 * @returns {number} Number of lines, or `0` without text.
 */
function countLines(text, width, charPx) {
  return text ? Math.max(1, Math.ceil((countColumns(text) * charPx) / width)) : 0;
}

/**
 * Estimates the pixel size of one node from its content.
 *
 * The numbers repeat the font sizes, line heights, and paddings of the components in
 * `020-app/010-nodes/`, rounded up. The visual check fails when real text does not fit.
 *
 * @param {object} node Diagram node spec.
 * @returns {{ width: number, height: number }} Rounded pixel dimensions.
 */
export function estimateNodeSize(node) {
  if (node.kind === 'labeledGroup') {
    return {
      width: Math.max(node.width ?? 420, estimateGroupLabelMinWidth(node)),
      height: node.height ?? 240,
    };
  }

  const handles = node.handles ?? [];
  const pad = getPillPadding(handles);
  const countSide = (side) => handles.filter((h) => h.position === side).length;
  const portHeight = 40 + Math.max(countSide('left'), countSide('right'), 1) * 30;
  const finish = (textWidth, height) => ({
    width: Math.round(Math.max(textWidth + pad.left + pad.right, getPillRowWidth(handles))),
    height: Math.round(Math.max(height + pad.top + pad.bottom, handles.length > 0 ? portHeight : 0)),
  });
  const hasStatus = Boolean(node.status && node.status !== 'none');

  if (node.kind === 'databaseSchema') {
    const fields = node.fields ?? [];
    const headerColumns =
      countColumns(node.title) + (node.tag ? countColumns(node.tag) + 3 : 0) + (hasStatus ? 12 : 0);
    const columns = Math.max(
      headerColumns,
      countColumns(node.subtitle) * 0.72,
      ...fields.map((f) => countColumns(f.name) + countColumns(f.type))
    );
    return finish(Math.max(288, 120 + columns * 8.1), (node.subtitle ? 64 : 46) + fields.length * 30 + 8);
  }

  if (node.kind === 'placeholder') {
    const lines = countLines(node.title, 208, 7.6);
    const subtitleLines = countLines(node.subtitle, 208, 6.2);
    return finish(236, Math.max(node.subtitle ? 98 : 82, 48 + lines * 19 + subtitleLines * 15.5 + 6));
  }

  if (node.kind === 'textCard') {
    const items = node.items ?? [];
    const isLong = items.some((item) => countColumns(item) > 70);
    const width = isLong ? 436 : 396;
    const itemHeight = items.reduce((sum, item) => sum + countLines(item, width - 48, 7.2) * 19 + 6, 0);
    const headerHeight =
      (node.tag || hasStatus ? 20 : 0) +
      countLines(node.title, width - 32, 8.6) * 19 +
      countLines(node.subtitle, width - 32, 6.4) * 16.5 +
      (node.subtitle ? 5 : 0);
    return finish(width, 64 + headerHeight + itemHeight);
  }

  const width = Math.max(256, Math.min(368, 156 + countColumns(node.title) * 5.0));
  const titleLines = countLines(node.title, width - 32, 7.8);
  const subtitleLines = countLines(node.subtitle, width - 32, 6.4);
  const height =
    74 +
    (titleLines - 1) * 18.5 +
    (subtitleLines > 0 ? Math.max(28, 5 + subtitleLines * 16.5) : 0) +
    (node.metric ? 24 : 0);
  const size = finish(width, height);
  return { ...size, height: Math.max(size.height, portHeight) };
}

/**
 * Reports the empty border inside a group.
 *
 * @param {object} group Group node.
 * @returns {{ top: number, right: number, bottom: number, left: number }} Pixels on each side.
 */
function getGroupPadding(group) {
  const labelAtBottom = group.labelPosition?.startsWith('bottom') ?? false;
  return {
    top: labelAtBottom ? GROUP_PAD : GROUP_PAD_LABEL,
    right: GROUP_PAD,
    bottom: labelAtBottom ? GROUP_PAD_LABEL : GROUP_PAD,
    left: GROUP_PAD,
  };
}

const toElkPadding = (pad) =>
  `[top=${pad.top},left=${pad.left},bottom=${pad.bottom},right=${pad.right}]`;

/**
 * Reports the box of a node together with its outside note.
 *
 * @param {object} node Node with a position and a size.
 * @returns {{ left: number, right: number, top: number, bottom: number }} Edges in parent coordinates.
 */
function getOuterBox(node) {
  const space = getOuterSpace(node, node.width);
  return {
    left: node.position.x - space.left,
    right: node.position.x + node.width + space.right,
    top: node.position.y - space.top,
    bottom: node.position.y + node.height + space.bottom,
  };
}

// Groups do not draw outside notes.
const getOuterSpace = (node, width) =>
  getAppendixSpace(node.kind === 'labeledGroup' ? {} : node, width);

/**
 * Finds edges that close a loop, such as a reply to an earlier card.
 *
 * Left alone, `elkjs` may break the loop at any edge and place the last card
 * first. Walking from the first node in file order keeps the authored order.
 *
 * @param {object} doc Parsed PresentMyDiagrams document.
 * @returns {Set<string>} IDs of edges that point back to a card on the current path.
 */
export function findLoopEdges(doc) {
  const outgoing = new Map(doc.nodes.map((node) => [node.id, []]));
  for (const edge of doc.edges) outgoing.get(edge.source)?.push(edge);
  const loopEdges = new Set();
  const state = new Map();
  const visit = (id) => {
    state.set(id, 'open');
    for (const edge of outgoing.get(id) ?? []) {
      if (state.get(edge.target) === 'open') loopEdges.add(edge.id);
      else if (!state.has(edge.target)) visit(edge.target);
    }
    state.set(id, 'done');
  };
  for (const node of doc.nodes) if (!state.has(node.id)) visit(node.id);
  return loopEdges;
}

/**
 * Widens the gap between columns until a branched line can show its whole label.
 *
 * @param {object[]} edges Lines of a left-to-right diagram.
 * @returns {number} Gap in pixels.
 */
export function getLayerGap(edges) {
  const fans = findFanEdges(edges);
  const widths = edges
    .filter((edge) => fans.has(edge.id))
    .map((edge) => countColumns(edge.buttonLabel ?? edge.label) * LABEL_CHAR_PX + BRANCH_STEM_PX + LABEL_CLEARANCE_PX);
  return Math.max(LAYER_GAP, ...widths.map(Math.round));
}

/**
 * Builds the ELK graph for a document.
 *
 * @param {object} doc Parsed PresentMyDiagrams document.
 * @param {Map<string, object[]>} nodesByParent Nodes by parent ID; `null` holds the top level.
 * @param {Map<string, { width: number, height: number }>} sizes Card sizes by node ID.
 * @returns {object} Graph for `elk.layout`.
 */
function buildElkGraph(doc, nodesByParent, sizes) {
  const isDown = doc.direction === 'TB';
  const layerGap = isDown ? LAYER_GAP : getLayerGap(doc.edges);
  // ELK reads spacing options per container, so nested groups repeat them.
  // The two edge gaps are half and a quarter of the card gaps, so a line never hugs a card.
  const spacing = {
    'elk.algorithm': 'layered',
    'elk.direction': isDown ? 'DOWN' : 'RIGHT',
    'elk.spacing.nodeNode': String(NODE_GAP),
    'elk.layered.spacing.nodeNodeBetweenLayers': String(layerGap),
    'elk.spacing.edgeNode': '36',
    'elk.layered.spacing.edgeNodeBetweenLayers': '56',
  };
  const withPorts = new Set();

  const toElkNode = (node) => {
    const size = sizes.get(node.id);
    const children = nodesByParent.get(node.id) ?? [];
    if (node.kind === 'labeledGroup' && children.length > 0) {
      return {
        id: node.id,
        children: children.map(toElkNode),
        layoutOptions: {
          ...spacing,
          'elk.padding': toElkPadding(getGroupPadding(node)),
          'elk.nodeSize.constraints': '[MINIMUM_SIZE]',
          'elk.nodeSize.minimum': `(${estimateGroupLabelMinWidth(node)}, 0)`,
        },
      };
    }
    const space = getOuterSpace(node, size.width);
    const box = {
      id: node.id,
      width: size.width + space.left + space.right,
      height: size.height + space.top + space.bottom,
    };
    if (space.left + space.right + space.top + space.bottom === 0) return box;
    // The box includes the note, so ports keep lines straight at the middle of the card itself.
    withPorts.add(node.id);
    const middleX = space.left + size.width / 2;
    const middleY = space.top + size.height / 2;
    return {
      ...box,
      layoutOptions: { 'elk.portConstraints': 'FIXED_POS' },
      ports: isDown
        ? [
            { id: `${node.id}__in`, x: middleX, y: 0, layoutOptions: { 'elk.port.side': 'NORTH' } },
            { id: `${node.id}__out`, x: middleX, y: box.height, layoutOptions: { 'elk.port.side': 'SOUTH' } },
          ]
        : [
            { id: `${node.id}__in`, x: 0, y: middleY, layoutOptions: { 'elk.port.side': 'WEST' } },
            { id: `${node.id}__out`, x: box.width, y: middleY, layoutOptions: { 'elk.port.side': 'EAST' } },
          ],
    };
  };

  const children = (nodesByParent.get(null) ?? []).map(toElkNode);
  const loopEdges = findLoopEdges(doc);
  return {
    id: GRAPH_ID,
    layoutOptions: {
      ...spacing,
      'elk.aspectRatio': '1.6',
      'elk.hierarchyHandling': 'INCLUDE_CHILDREN',
      'elk.spacing.edgeNode': '32',
      'elk.layered.spacing.edgeNodeBetweenLayers': '44',
      'elk.layered.nodePlacement.strategy': 'BRANDES_KOEPF',
      'elk.layered.crossingMinimization.strategy': 'LAYER_SWEEP',
      'elk.padding': toElkPadding({ top: CANVAS_PAD, right: CANVAS_PAD, bottom: CANVAS_PAD, left: CANVAS_PAD }),
    },
    children,
    edges: doc.edges.map((edge) => {
      // Placement only: a reversed reply keeps both cards in order, and the viewer still draws it backward.
      const [from, to] = loopEdges.has(edge.id) ? [edge.target, edge.source] : [edge.source, edge.target];
      return {
        id: `edge__${edge.id}`,
        sources: [withPorts.has(from) ? `${from}__out` : from],
        targets: [withPorts.has(to) ? `${to}__in` : to],
      };
    }),
  };
}

/**
 * Rejects references that would crash ELK or drop nodes without a message.
 *
 * @param {object} doc Parsed PresentMyDiagrams document.
 * @param {Map<string, object>} byId Nodes by ID.
 * @throws {Error} When an ID repeats, or a parent or a line end is missing or forms a loop.
 */
function assertReferences(doc, byId) {
  if (byId.size !== doc.nodes.length) {
    const repeated = doc.nodes.find((node, index) => doc.nodes.findIndex((n) => n.id === node.id) !== index);
    throw new Error(`node "${repeated.id}" appears twice; give each node its own id`);
  }
  for (const node of doc.nodes) {
    const seen = new Set([node.id]);
    for (let id = node.parentId; id; id = byId.get(id).parentId) {
      if (!byId.has(id)) throw new Error(`node "${node.id}": parentId "${id}" does not exist`);
      if (byId.get(id).kind !== 'labeledGroup') {
        throw new Error(`node "${node.id}": parentId "${id}" is not a labeledGroup`);
      }
      if (seen.has(id)) throw new Error(`node "${node.id}": its parentId chain forms a loop`);
      seen.add(id);
    }
  }
  for (const edge of doc.edges) {
    for (const end of ['source', 'target']) {
      if (!byId.has(edge[end])) throw new Error(`edge "${edge.id}": ${end} "${edge[end]}" does not exist`);
    }
  }
}

/**
 * Moves unpinned nodes apart when they overlap in the same group.
 *
 * ELK does not know about pins. It can place a card where a pinned one sits, or
 * beside a group that then grows around a pinned child.
 *
 * @param {object[]} siblings Nodes that share a parent.
 * @param {boolean} isDown Whether the diagram runs from top to bottom.
 */
function clearOverlaps(siblings, isDown) {
  const [start, end, axis] = isDown ? ['top', 'bottom', 'y'] : ['left', 'right', 'x'];
  const placed = siblings.filter(isPinned).map(getOuterBox);
  const movable = siblings
    .filter((node) => !isPinned(node))
    .sort((a, b) => a.position[axis] - b.position[axis]);
  for (const node of movable) {
    const hits = () => {
      const box = getOuterBox(node);
      return placed.find(
        (other) =>
          box.left < other.right && box.right > other.left && box.top < other.bottom && box.bottom > other.top
      );
    };
    for (let other = hits(); other; other = hits()) {
      node.position[axis] += Math.ceil(other[end] - getOuterBox(node)[start] + NODE_GAP);
    }
    placed.push(getOuterBox(node));
  }
}

/**
 * Fits a group around its children.
 *
 * @param {object} group Group to resize; a pinned group only grows.
 * @param {object[]} children Direct children with final sizes.
 */
function fitGroup(group, children) {
  const pad = getGroupPadding(group);
  const free = children.filter((child) => !isPinned(child));
  const boxes = free.map(getOuterBox);
  const shiftX = Math.max(0, pad.left - Math.min(Infinity, ...boxes.map((box) => box.left)));
  const shiftY = Math.max(0, pad.top - Math.min(Infinity, ...boxes.map((box) => box.top)));
  for (const child of free) {
    child.position.x += shiftX;
    child.position.y += shiftY;
  }
  for (const child of children) {
    const box = getOuterBox(child);
    // Someone placed a pinned child in a pinned group by hand, so only a child that leaves needs room.
    const byHand = isPinned(group) && isPinned(child);
    if (byHand && box.right <= group.width && box.bottom <= group.height) continue;
    group.width = Math.max(group.width, Math.round(box.right + pad.right));
    group.height = Math.max(group.height, Math.round(box.bottom + pad.bottom));
  }
}

/**
 * Splits a deck into one block of nodes per slide.
 *
 * @param {object} doc Parsed PresentMyDiagrams document.
 * @param {Map<string, object>} byId Nodes by ID.
 * @returns {Set<string>[] | null} Top-level node IDs of each slide, or `null` when lines join
 *   slides or a top-level node belongs to none, because one shared layout then reads better.
 */
function getSlideBlocks(doc, byId) {
  const rootOf = (id) => {
    let node = byId.get(id);
    while (node?.parentId) node = byId.get(node.parentId);
    return node?.id;
  };
  const blockOf = new Map();
  const blocks = [];
  for (const slide of doc.slides ?? []) {
    const roots = slide.targetIds.map(rootOf).filter((id) => id && !blockOf.has(id));
    if (roots.length === 0) continue;
    const block = new Set(roots);
    blocks.push(block);
    for (const id of block) blockOf.set(id, block);
  }
  const joined = doc.edges.some((edge) => blockOf.get(rootOf(edge.source)) !== blockOf.get(rootOf(edge.target)));
  const coversAll = doc.nodes.every((node) => blockOf.has(rootOf(node.id)));
  if (blocks.length < 2 || joined || !coversAll) return null;
  return blocks.map((block) => new Set(doc.nodes.filter((n) => block.has(rootOf(n.id))).map((n) => n.id)));
}

/**
 * Places each slide of a deck beside the previous one.
 *
 * @param {object} doc Parsed PresentMyDiagrams document.
 * @param {Set<string>[]} blocks Node IDs of each slide.
 * @returns {Promise<object[]>} Nodes in file order with new geometry.
 */
async function layoutSlideRow(doc, blocks) {
  const pinned = doc.nodes.filter((node) => isPinned(node) && !node.parentId);
  const placed = new Map();
  let cursor = CANVAS_PAD;
  for (const ids of blocks) {
    const part = await computeDiagramLayout({
      ...doc,
      slides: undefined,
      nodes: doc.nodes.filter((node) => ids.has(node.id)),
      edges: doc.edges.filter((edge) => ids.has(edge.source)),
    });
    const roots = part.nodes.filter((node) => !node.parentId);
    const free = roots.filter((node) => !isPinned(node));
    if (free.length > 0) {
      const boxes = free.map(getOuterBox);
      const left = Math.min(...boxes.map((box) => box.left));
      const width = Math.max(...boxes.map((box) => box.right)) - left;
      const height = Math.max(...boxes.map((box) => box.bottom));
      const others = pinned.map((node) => getOuterBox({ ...node, ...growToFit(node) }));
      const hits = () =>
        others.find((box) => cursor < box.right + NODE_GAP && cursor + width > box.left - NODE_GAP && box.top < height + NODE_GAP);
      for (let other = hits(); other; other = hits()) cursor = Math.round(other.right + SLIDE_GAP);
      for (const node of free) node.position.x += Math.round(cursor - left);
    }
    cursor = Math.max(cursor, ...roots.map((node) => getOuterBox(node).right)) + SLIDE_GAP;
    for (const node of part.nodes) placed.set(node.id, node);
  }
  return doc.nodes.map((node) => placed.get(node.id));
}

/**
 * Sizes a pinned node so its content still fits after an edit.
 *
 * @param {object} node Pinned node.
 * @returns {{ width: number, height: number }} Hand-made size, or the needed size when that is larger.
 */
function growToFit(node) {
  const needed = estimateNodeSize(node);
  if (node.kind === 'labeledGroup') {
    return { width: node.width ?? needed.width, height: node.height ?? needed.height };
  }
  return {
    width: Math.max(node.width ?? 0, needed.width),
    height: Math.max(node.height ?? 0, needed.height),
  };
}

/**
 * Computes coordinates and sizes for a diagram document in memory.
 *
 * @param {object} input Parsed PresentMyDiagrams document.
 * @returns {Promise<object>} New document with updated node geometry.
 * @throws {Error} When a parent or a line end does not exist.
 */
export async function computeDiagramLayout(input) {
  const doc = { ...input, nodes: input.nodes.map(dropEmptyPin) };
  const source = new Map(doc.nodes.map((node) => [node.id, node]));
  assertReferences(doc, source);
  const blocks = getSlideBlocks(doc, source);
  if (blocks) return { ...doc, nodes: await layoutSlideRow(doc, blocks) };

  const sizes = new Map(
    doc.nodes.map((node) => [node.id, isPinned(node) ? growToFit(node) : estimateNodeSize(node)])
  );
  const nodesByParent = new Map();
  for (const node of doc.nodes) {
    const key = node.parentId ?? null;
    nodesByParent.set(key, [...(nodesByParent.get(key) ?? []), node]);
  }

  const elkBoxes = new Map();
  const collect = (elkNode) => {
    elkBoxes.set(elkNode.id, elkNode);
    elkNode.children?.forEach(collect);
  };
  collect(await elk.layout(buildElkGraph(doc, nodesByParent, sizes)));

  const nodes = doc.nodes.map((node) => {
    const size = sizes.get(node.id);
    if (isPinned(node)) return { ...node, position: { ...node.position }, ...size };
    const box = elkBoxes.get(node.id);
    const space = getOuterSpace(node, size.width);
    const isFilledGroup = node.kind === 'labeledGroup' && nodesByParent.has(node.id);
    return {
      ...node,
      position: { x: Math.round(box.x + space.left), y: Math.round(box.y + space.top) },
      width: isFilledGroup ? Math.max(Math.round(box.width), estimateGroupLabelMinWidth(node)) : size.width,
      height: isFilledGroup ? Math.round(box.height) : size.height,
    };
  });

  // Inner groups settle first, so an outer group sees their final size.
  const settle = (parent) => {
    const children = nodes.filter((node) => node.parentId === parent?.id);
    for (const child of children) if (child.kind === 'labeledGroup') settle(child);
    clearOverlaps(children, doc.direction === 'TB');
    if (parent && children.length > 0) fitGroup(parent, children);
  };
  settle(undefined);
  return { ...doc, nodes };
}

/**
 * Lays out one file and replaces it only after the new content is complete.
 *
 * @param {string} filePath Diagram file.
 */
async function layoutDiagramFile(filePath) {
  const name = path.basename(filePath);
  try {
    const doc = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const nextDoc = stampCredit(await computeDiagramLayout(doc));
    // Writing beside the file and renaming keeps the original when the run stops halfway.
    const draft = `${filePath}.tmp`;
    fs.writeFileSync(draft, `${JSON.stringify(nextDoc, null, 2)}\n`, 'utf8');
    fs.renameSync(draft, filePath);
    console.log(`laid out ${name} (${nextDoc.nodes.length} nodes)`);
  } catch (err) {
    throw new Error(`${name}: ${err.message}`);
  }
}

async function main() {
  const wanted = process.argv.slice(2).map((arg) => path.basename(arg, '.json'));
  const available = listDiagramIds();
  const unknown = wanted.filter((id) => !available.includes(id));
  if (unknown.length > 0 || available.length === 0) {
    throw new Error(`No diagram "${unknown.join('", "')}" in ${path.basename(DIAGRAMS_DIR)}/. Available: ${available.join(', ') || 'none'}`);
  }
  for (const id of wanted.length > 0 ? wanted : available) {
    await layoutDiagramFile(path.join(DIAGRAMS_DIR, `${id}.json`));
  }
}

// Unit tests import the functions above without running the command.
if (isCommand(import.meta.url)) {
  main().catch((err) => {
    console.error(`Layout failed: ${err.message}`);
    process.exit(1);
  });
}
