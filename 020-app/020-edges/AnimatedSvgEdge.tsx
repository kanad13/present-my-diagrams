/**
 * Smooth-step edge with an inline SVG `<animateMotion>` flow dot (`animatedSvg`).
 *
 * SVG moves the dot, so the viewer needs no animation library. The dot disappears
 * while motion is paused or a slide fades the line. Hover softening keeps it, because
 * its opacity stays above the `0.25` limit.
 */
import { BaseEdge, EdgeLabelRenderer, getSmoothStepPath } from '@xyflow/react';
import type { EdgeProps } from '@xyflow/react';
import type { AppEdge } from './EdgeWithButton';
import { getToneStyle } from '../tones';
import { useInteraction } from '../interactionContext';

/**
 * Draws one line with a dot that travels toward the target.
 *
 * @param props - Endpoint geometry from React Flow, plus the edge specification in `data`.
 */
export function AnimatedSvgEdge({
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
  const { animationsEnabled } = useInteraction();
  const toneStyle = getToneStyle(data?.tone);
  const opacity = style?.opacity !== undefined ? Number(style.opacity) : 1;
  const slideDimmed = Boolean(data?.slideDimmed) || opacity <= 0.25;

  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 10,
  });

  const dur = `${data?.durationSec ?? 2.4}s`;

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        style={{
          stroke: toneStyle.stroke,
          strokeWidth: 2,
          strokeDasharray: data?.dashed ? '6 4' : undefined,
          opacity,
        }}
      />
      {animationsEnabled && !slideDimmed ? (
        <circle r="4" fill={toneStyle.dot} opacity={opacity} data-pmd-animated-dot={id}>
          <animateMotion dur={dur} repeatCount="indefinite" path={edgePath} />
        </circle>
      ) : null}
      {data?.label ? (
        <EdgeLabelRenderer>
          <div
            data-pmd-edge-label={id}
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: 'none',
              opacity,
            }}
            className="whitespace-nowrap rounded-md border border-slate-300/90 bg-white/95 px-2 py-0.5 font-mono text-[10.5px] font-medium text-slate-700 shadow-xs backdrop-blur-xs dark:border-slate-600 dark:bg-slate-800/95 dark:text-slate-200"
          >
            {data.label}
          </div>
        </EdgeLabelRenderer>
      ) : null}
    </>
  );
}
