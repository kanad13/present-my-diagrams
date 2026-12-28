/**
 * Path and label position of a line.
 *
 * Architectural Purpose:
 *   Gives lines that share a port one route in every line kind, so a card that
 *   calls several others draws a readable tree instead of labels that cover each other.
 *
 * Approach & Invariants:
 *   A line that shares a port turns close to that port, and carries its label on
 *   the straight part that no other line uses. Lines that run backward or sideways
 *   keep React Flow's midpoint route, because they have no such part.
 */
import { Position, getSmoothStepPath } from '@xyflow/react';
import type { EdgeProps } from '@xyflow/react';
import { BRANCH_STEM_PX } from '../cardMetrics.mjs';

/** The end of a line that other lines share. */
export type Fan = 'out' | 'in';

type Ends = Pick<EdgeProps, 'sourceX' | 'sourceY' | 'sourcePosition' | 'targetX' | 'targetY' | 'targetPosition'>;

/**
 * Routes one line.
 *
 * @param ends - Endpoint geometry from React Flow.
 * @param fan - The end that other lines share, if any.
 * @returns SVG path, then the label's x and y.
 */
export function getEdgeRoute(ends: Ends, fan?: Fan): [string, number, number] {
  const { sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition } = ends;
  const base = { sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition, borderRadius: 10 };
  const room = 2 * BRANCH_STEM_PX;
  const runsRight =
    sourcePosition === Position.Right && targetPosition === Position.Left && targetX - sourceX > room;
  const runsDown =
    sourcePosition === Position.Bottom && targetPosition === Position.Top && targetY - sourceY > room;

  if (fan && runsRight) {
    const centerX = fan === 'out' ? sourceX + BRANCH_STEM_PX : targetX - BRANCH_STEM_PX;
    const [path] = getSmoothStepPath({ ...base, centerX });
    return fan === 'out' ? [path, (centerX + targetX) / 2, targetY] : [path, (sourceX + centerX) / 2, sourceY];
  }
  if (fan && runsDown) {
    const centerY = fan === 'out' ? sourceY + BRANCH_STEM_PX : targetY - BRANCH_STEM_PX;
    const [path] = getSmoothStepPath({ ...base, centerY });
    return fan === 'out' ? [path, targetX, (centerY + targetY) / 2] : [path, sourceX, (sourceY + centerY) / 2];
  }
  const [path, labelX, labelY] = getSmoothStepPath(base);
  return [path, labelX, labelY];
}
