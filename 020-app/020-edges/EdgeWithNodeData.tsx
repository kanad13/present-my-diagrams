/**
 * Line whose badge repeats a value from each connected card.
 *
 * `useNodesData` reads the cards, so the badge always matches them. Each card gives
 * its metric, else its status, else its tag. The optional line label comes first.
 * React Flow draws the badge outside the path, so both get the same opacity.
 */
import { BaseEdge, EdgeLabelRenderer, getSmoothStepPath, useNodesData } from '@xyflow/react';
import type { EdgeProps } from '@xyflow/react';
import type { AppEdge } from './EdgeWithButton';
import type { AppNode } from '../010-nodes/BaseCardNode';
import { STATUS_LABELS } from '../interactionContext';
import { getToneStyle } from '../tones';

/**
 * Draws one line whose badge repeats the metrics of both cards.
 *
 * @param props - Endpoint geometry from React Flow, plus the edge specification in `data`.
 */
export function EdgeWithNodeData({
  id,
  source,
  target,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  data,
  style,
}: EdgeProps<AppEdge>) {
  const toneStyle = getToneStyle(data?.tone);
  const opacity = style?.opacity !== undefined ? Number(style.opacity) : 1;
  const nodesData = useNodesData<AppNode>([source, target]);
  const sourceNode = nodesData.find((n) => n.id === source)?.data;
  const targetNode = nodesData.find((n) => n.id === target)?.data;

  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 10,
  });

  const describe = (node: AppNode['data'] | undefined) =>
    node?.metric ||
    (node?.status && node.status !== 'none' ? STATUS_LABELS[node.status] : node?.tag);
  const summary = [describe(sourceNode), describe(targetNode)].filter(Boolean).join(' → ');

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        style={{
          stroke: toneStyle.stroke,
          strokeWidth: 1.75,
          strokeDasharray: data?.dashed ? '6 4' : undefined,
          opacity,
        }}
      />
      <EdgeLabelRenderer>
        <div
          data-pmd-edge-data={id}
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            pointerEvents: 'none',
            opacity,
          }}
          className={[
            'z-10 whitespace-nowrap rounded-md border px-2 py-0.5 font-mono text-[10.5px] font-medium shadow-xs',
            toneStyle.border,
            toneStyle.badgeBg,
            toneStyle.badgeText,
          ].join(' ')}
        >
          {data?.label ? <span className="mr-1 font-semibold">{data.label}{summary ? ':' : ''}</span> : null}
          <span>{summary}</span>
        </div>
      </EdgeLabelRenderer>
    </>
  );
}
