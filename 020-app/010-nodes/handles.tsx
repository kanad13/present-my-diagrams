/**
 * Custom React Flow handle primitives (`BaseHandle`, `LabeledHandle`, `ButtonHandle`).
 *
 * Positions multiple handles evenly along each card side and anchors labeled
 * and interactive button pills inside the card border so adjacent inter-node
 * gaps never clip handle text.
 */
import { Handle, Position } from '@xyflow/react';
import type { CSSProperties } from 'react';
import type { HandleSide, HandleSpec, Tone } from '../types';
import { getToneStyle } from '../tones';
import { useInteraction } from '../interactionContext';

const SIDE_TO_POSITION: Record<HandleSide, Position> = {
  left: Position.Left,
  right: Position.Right,
  top: Position.Top,
  bottom: Position.Bottom,
};

/** Places a port label inside the card, so the gap between cards never clips it. */
const PILL_CLASS: Record<HandleSide, string> = {
  left: 'left-2.5 top-1/2 -translate-y-1/2',
  right: 'right-2.5 top-1/2 -translate-y-1/2',
  top: 'top-2.5 left-1/2 -translate-x-1/2',
  bottom: 'bottom-2.5 left-1/2 -translate-x-1/2',
};

/** Spreads the ports of one side evenly, so two ports never share a spot. */
function getOffsetStyle(side: HandleSide, index: number, total: number): CSSProperties {
  const pct = total <= 1 ? 50 : ((index + 1) / (total + 1)) * 100;
  if (side === 'left' || side === 'right') {
    return { top: `${pct}%` };
  }
  return { left: `${pct}%` };
}

/**
 * Renders a minimal unlabeled connection port tinted by the node's semantic tone.
 *
 * @param props - Handle identifier, port direction, side, tone, and offset style.
 * @returns React Flow `<Handle>` element.
 */
function BaseHandle({
  id,
  type,
  position,
  tone = 'neutral',
  style,
}: {
  id: string;
  type: 'source' | 'target';
  position: HandleSide;
  tone?: Tone;
  style?: CSSProperties;
}) {
  const toneStyle = getToneStyle(tone);
  return (
    <Handle
      id={id}
      type={type}
      position={SIDE_TO_POSITION[position]}
      style={{
        backgroundColor: 'var(--pmd-handle-bg)',
        border: `2px solid ${toneStyle.stroke}`,
        ...style,
      }}
    />
  );
}

/**
 * Renders a connection handle paired with an inward-anchored monospace label pill.
 *
 * @param props - Handle spec, semantic tone, and side-percentage offset style.
 * @returns Positioned handle and pill wrapper.
 */
function LabeledHandle({
  spec,
  tone = 'neutral',
  offsetStyle,
}: {
  spec: HandleSpec;
  tone?: Tone;
  offsetStyle: CSSProperties;
}) {
  const toneStyle = getToneStyle(tone);
  return (
    <div style={{ position: 'absolute', [spec.position]: 0, ...offsetStyle }} className="pointer-events-none">
      <Handle
        id={spec.id}
        type={spec.type}
        position={SIDE_TO_POSITION[spec.position]}
        style={{
          backgroundColor: toneStyle.dot,
          border: '2px solid var(--pmd-handle-bg)',
        }}
      />
      {spec.label ? (
        <span
          data-pmd-port-label={spec.id}
          className={[
            'absolute whitespace-nowrap rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium leading-none',
            toneStyle.border,
            toneStyle.bg,
            'text-slate-700 dark:text-slate-200',
            PILL_CLASS[spec.position],
          ].join(' ')}
        >
          {spec.label}
        </span>
      ) : null}
    </div>
  );
}

/**
 * Renders a clickable connection port that opens `DetailDrawer` with `actionNote`.
 *
 * @param props - Handle spec, parent node title, semantic tone, and offset style.
 * @returns Positioned handle and interactive pill button.
 */
function ButtonHandle({
  spec,
  nodeTitle,
  tone = 'neutral',
  offsetStyle,
}: {
  spec: HandleSpec;
  nodeTitle: string;
  tone?: Tone;
  offsetStyle: CSSProperties;
}) {
  const toneStyle = getToneStyle(tone);
  const { onSelectDetail } = useInteraction();

  return (
    <div style={{ position: 'absolute', [spec.position]: 0, ...offsetStyle }} className="z-10">
      <Handle
        id={spec.id}
        type={spec.type}
        position={SIDE_TO_POSITION[spec.position]}
        style={{
          backgroundColor: toneStyle.stroke,
          border: '2px solid var(--pmd-handle-bg)',
        }}
      />
      <button
        type="button"
        data-pmd-button-handle={spec.id}
        data-pmd-port-label={spec.id}
        aria-label={`${nodeTitle}: ${spec.label || spec.id}`}
        title="Show the details of this connection point"
        onClick={(e) => {
          e.stopPropagation();
          onSelectDetail({
            title: `${nodeTitle}: ${spec.label || spec.id}`,
            category: 'Connection point',
            tone,
            details: spec.actionNote,
          });
        }}
        className={[
          'nodrag nopan absolute whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-semibold leading-none shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500',
          toneStyle.border,
          toneStyle.bg,
          toneStyle.badgeText,
          'hover:bg-slate-900 hover:text-white dark:hover:bg-slate-100 dark:hover:text-slate-900',
          PILL_CLASS[spec.position],
        ].join(' ')}
      >
        {spec.label || '+'}
      </button>
    </div>
  );
}

/**
 * Distributes all handles evenly per card side, falling back to `in`/`out` defaults.
 *
 * @param handles - Optional authored handle definitions from diagram JSON.
 * @param nodeTitle - Title used in `ButtonHandle` drawer headings.
 * @param tone - Optional semantic tone for port styling.
 * @param defaultDirection - Diagram direction (`'LR'`, the default, or `'TB'`) for ports without a specification.
 * @returns Rendered handle elements grouped across all four sides.
 */
export function renderNodeHandles(
  handles: HandleSpec[] | undefined,
  nodeTitle: string,
  tone: Tone | undefined,
  defaultDirection: 'LR' | 'TB' = 'LR',
  hasEdges = true
) {
  if ((!handles || handles.length === 0) && !hasEdges) return null;
  const effective: HandleSpec[] =
    handles && handles.length > 0
      ? handles
      : defaultDirection === 'TB'
        ? [
            { id: 'in', type: 'target', position: 'top', kind: 'base' },
            { id: 'out', type: 'source', position: 'bottom', kind: 'base' },
          ]
        : [
            { id: 'in', type: 'target', position: 'left', kind: 'base' },
            { id: 'out', type: 'source', position: 'right', kind: 'base' },
          ];

  const bySide: Record<HandleSide, HandleSpec[]> = {
    left: [],
    right: [],
    top: [],
    bottom: [],
  };
  for (const h of effective) {
    bySide[h.position].push(h);
  }

  return (['left', 'right', 'top', 'bottom'] as HandleSide[]).flatMap((side) => {
    const group = bySide[side];
    return group.map((spec, idx) => {
      const offsetStyle = getOffsetStyle(side, idx, group.length);
      if (spec.kind === 'labeled') {
        return <LabeledHandle key={spec.id} spec={spec} tone={tone} offsetStyle={offsetStyle} />;
      }
      if (spec.kind === 'button') {
        return (
          <ButtonHandle
            key={spec.id}
            spec={spec}
            nodeTitle={nodeTitle}
            tone={tone}
            offsetStyle={offsetStyle}
          />
        );
      }
      return (
        <BaseHandle
          key={spec.id}
          id={spec.id}
          type={spec.type}
          position={spec.position}
          tone={tone}
          style={offsetStyle}
        />
      );
    });
  });
}
