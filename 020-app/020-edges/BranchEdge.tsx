/**
 * Standard line that shares a port with another line (`branch`).
 *
 * React Flow's own smooth-step edge puts its label at the midpoint, where shared
 * lines meet. This one looks the same and takes its route from `edgeRoute.ts`.
 */
import { BaseEdge } from '@xyflow/react';
import type { EdgeProps } from '@xyflow/react';
import type { AppEdge } from './EdgeWithButton';
import { getEdgeRoute } from './edgeRoute';

/**
 * Draws one branch of a shared line.
 *
 * @param props - Endpoint geometry and label styling from React Flow, plus `data.fan`.
 */
export function BranchEdge(props: EdgeProps<AppEdge>) {
  const [path, labelX, labelY] = getEdgeRoute(props, props.data?.fan);
  return (
    <BaseEdge
      id={props.id}
      path={path}
      labelX={labelX}
      labelY={labelY}
      label={props.label}
      labelStyle={props.labelStyle}
      labelShowBg={props.labelShowBg}
      labelBgStyle={props.labelBgStyle}
      labelBgPadding={props.labelBgPadding}
      labelBgBorderRadius={props.labelBgBorderRadius}
      markerEnd={props.markerEnd}
      style={props.style}
      interactionWidth={props.interactionWidth}
    />
  );
}
