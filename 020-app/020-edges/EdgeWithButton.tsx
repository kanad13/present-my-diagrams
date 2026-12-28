/**
 * Smooth-step edge with an interactive midpoint button (`edgeWithButton`).
 *
 * The button names a rule and opens its details. A line that a slide fades cannot be
 * clicked or focused. Hover softening keeps the button live, because its opacity
 * stays above the `0.25` limit.
 */
import { BaseEdge, EdgeLabelRenderer } from '@xyflow/react';
import type { Edge, EdgeProps } from '@xyflow/react';
import type { DiagramEdgeSpec } from '../types';
import { getEdgeRoute, type Fan } from './edgeRoute';
import { getToneStyle } from '../tones';
import { useInteraction } from '../interactionContext';

export type FlowEdgeData = DiagramEdgeSpec & {
  /** The end of the line that other lines share, if any. */
  fan?: Fan;
  [key: string]: unknown;
};

export type AppEdge = Edge<FlowEdgeData>;

/**
 * Draws one line whose midpoint button opens the edge details.
 *
 * @param props - Endpoint geometry from React Flow, plus the edge specification in `data`.
 */
export function EdgeWithButton({
  id,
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
  const { onSelectEdge } = useInteraction();
  const toneStyle = getToneStyle(data?.tone);
  const opacity = style?.opacity !== undefined ? Number(style.opacity) : 1;
  const slideDimmed = Boolean(data?.slideDimmed) || opacity <= 0.25;

  const [edgePath, labelX, labelY] = getEdgeRoute(
    { sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition },
    data?.fan
  );

  const btnText = data?.buttonLabel || data?.label || 'Details';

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
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            pointerEvents: slideDimmed ? 'none' : 'all',
            opacity,
          }}
          className="nodrag nopan z-10"
        >
          <button
            type="button"
            data-pmd-edge-button={id}
            title="Show the details of this line"
            tabIndex={slideDimmed ? -1 : 0}
            onClick={(e) => {
              e.stopPropagation();
              onSelectEdge?.(id);
            }}
            className={[
              'whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-semibold shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500',
              toneStyle.border,
              toneStyle.bg,
              toneStyle.badgeText,
              'hover:bg-slate-900 hover:text-white dark:hover:bg-slate-100 dark:hover:text-slate-900',
            ].join(' ')}
          >
            {btnText}
          </button>
        </div>
      </EdgeLabelRenderer>
    </>
  );
}
