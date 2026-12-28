/**
 * Conversion from diagram JSON to React Flow nodes and edges.
 *
 * Kept apart from `App.tsx` because these functions depend only on the document,
 * never on the camera, the slides, or the open panels.
 */
import { MarkerType } from '@xyflow/react';
import { findFanEdges } from './cardMetrics.mjs';
import type { AppNode } from './010-nodes/BaseCardNode';
import type { AppEdge } from './020-edges/EdgeWithButton';
import { KIND_LABELS, describeEdgeRoute } from './interactionContext';
import { getToneStyle } from './tones';
import type { DiagramDocument } from './types';

/**
 * Computes the 1-hop neighborhood of a hovered node for Overview highlighting.
 *
 * Includes ancestor `labeledGroup` containers so highlighted leaf cards keep
 * legible boundary context while unrelated nodes dim.
 *
 * @param hoveredId - ID of the currently hovered non-group node.
 * @param doc - Active diagram document containing nodes and edges.
 * @returns Sets of active node IDs and active incident edge IDs.
 */
export function computeHoverActiveIds(
  hoveredId: string,
  doc: DiagramDocument
): { nodes: Set<string>; edges: Set<string> } {
  const byId = new Map(doc.nodes.map((n) => [n.id, n]));
  const activeNodes = new Set<string>([hoveredId]);
  const activeEdges = new Set<string>();

  for (const edge of doc.edges) {
    if (edge.source === hoveredId || edge.target === hoveredId) {
      activeEdges.add(edge.id);
      activeNodes.add(edge.source);
      activeNodes.add(edge.target);
    }
  }

  // Keep ancestor labeledGroup frames readable around highlighted leaf cards.
  const queue = [...activeNodes];
  while (queue.length > 0) {
    const cur = queue.pop()!;
    const parentId = byId.get(cur)?.parentId;
    if (parentId && byId.has(parentId) && !activeNodes.has(parentId)) {
      activeNodes.add(parentId);
      queue.push(parentId);
    }
  }

  return { nodes: activeNodes, edges: activeEdges };
}

/**
 * Converts a schema-validated diagram document into React Flow nodes and edges.
 *
 * Sorts nodes by `parentId` depth (with groups before siblings) because React
 * Flow requires every parent node to precede its descendants.
 *
 * @param doc - Active diagram document from the build-time registry.
 * @returns Ordered `nodes` and styled `edges` ready for `<ReactFlow>`.
 */
export function buildFlowGraph(doc: DiagramDocument): { nodes: AppNode[]; edges: AppEdge[] } {
  const byId = new Map(doc.nodes.map((n) => [n.id, n]));
  const depthCache = new Map<string, number>();
  const getDepth = (id: string, visiting = new Set<string>()): number => {
    if (depthCache.has(id)) return depthCache.get(id)!;
    if (visiting.has(id)) return 0;
    visiting.add(id);
    const parentId = byId.get(id)?.parentId;
    const depth = parentId && byId.has(parentId) ? getDepth(parentId, visiting) + 1 : 0;
    depthCache.set(id, depth);
    return depth;
  };
  const orderedSpecs = [...doc.nodes].sort((a, b) => {
    const dDiff = getDepth(a.id) - getDepth(b.id);
    if (dDiff !== 0) return dDiff;
    const aGroup = a.kind === 'labeledGroup' ? 0 : 1;
    const bGroup = b.kind === 'labeledGroup' ? 0 : 1;
    return aGroup - bGroup;
  });

  const edgesByNode = new Map<string, number>();
  for (const edge of doc.edges) {
    edgesByNode.set(edge.source, (edgesByNode.get(edge.source) ?? 0) + 1);
    edgesByNode.set(edge.target, (edgesByNode.get(edge.target) ?? 0) + 1);
  }

  const nodes: AppNode[] = orderedSpecs.map((spec) => {
    const isGroup = spec.kind === 'labeledGroup';
    const depth = getDepth(spec.id);
    return {
      id: spec.id,
      type: spec.kind,
      position: spec.position ?? { x: 0, y: 0 },
      parentId: spec.parentId,
      extent: spec.parentId ? 'parent' : undefined,
      zIndex: isGroup ? depth : depth + 2,
      style: {
        width: spec.width ?? (isGroup ? 360 : 230),
        height: spec.height ?? (isGroup ? 200 : 96),
      },
      ariaLabel: `${KIND_LABELS[spec.kind]}: ${spec.title}`,
      data: {
        ...spec,
        diagramDirection: doc.direction,
        hasEdges: (edgesByNode.get(spec.id) ?? 0) > 0,
      },
    };
  });

  const fans = findFanEdges(doc.edges);

  const edges: AppEdge[] = doc.edges.map((spec) => {
    const toneStyle = getToneStyle(spec.tone);
    const kind = spec.kind ?? 'standard';
    const isStandard = kind === 'standard';
    const fan = fans.get(spec.id);
    return {
      id: spec.id,
      source: spec.source,
      target: spec.target,
      sourceHandle: spec.sourceHandle,
      targetHandle: spec.targetHandle,
      type: isStandard ? (fan ? 'branch' : 'smoothstep') : kind,
      ariaLabel: [spec.label, describeEdgeRoute(spec, doc.nodes)].filter(Boolean).join(': '),
      label: isStandard ? spec.label : undefined,
      labelStyle: isStandard
        ? { fontSize: 11, fontWeight: 500, fontFamily: 'ui-monospace, monospace', fill: 'var(--pmd-edge-label-text)' }
        : undefined,
      labelBgStyle: isStandard
        ? { fill: 'var(--pmd-edge-label-bg)', fillOpacity: 0.96, stroke: toneStyle.stroke, strokeWidth: 0.75, strokeOpacity: 0.45 }
        : undefined,
      labelBgPadding: isStandard ? [6, 3] : undefined,
      labelBgBorderRadius: isStandard ? 6 : undefined,
      style: isStandard
        ? {
            stroke: toneStyle.stroke,
            strokeWidth: 1.75,
            strokeDasharray: spec.dashed ? '6 4' : undefined,
          }
        : undefined,
      markerEnd: {
        type: MarkerType.ArrowClosed,
        width: 14,
        height: 14,
        color: toneStyle.stroke,
      },
      data: { ...spec, fan },
    };
  });

  return { nodes, edges };
}
