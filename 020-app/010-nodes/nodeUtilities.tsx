/**
 * Parts that every card shares: frame, status dot, outside note, link button, and hover note.
 *
 * Each card composes these parts, so one change here reaches every node kind. They use
 * CSS and text only, because the viewer ships no icon pack.
 */
import type { ReactNode } from 'react';
import { NodeToolbar, Position } from '@xyflow/react';
import type { AppendixSpec, HandleSide, StatusKind, Tone } from '../types';
import { LINK_OVERHANG_PX } from '../cardMetrics.mjs';
import { getDiagramTitle } from '../diagramRegistry';
import { STATUS_LABELS, useInteraction } from '../interactionContext';
import { getToneStyle } from '../tones';

interface BaseNodeFrameProps {
  tone?: Tone;
  selected?: boolean;
  dashed?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * Provides the standard rounded card frame with light/dark surface and selection ring.
 *
 * @param props - Tone, selection state, dashed placeholder flag, extra classes, and children.
 * @returns Styled card wrapper element.
 */
export function BaseNodeFrame({
  tone = 'neutral',
  selected = false,
  dashed = false,
  className = '',
  children,
}: BaseNodeFrameProps) {
  const toneStyle = getToneStyle(tone);
  return (
    <div
      className={[
        'relative h-full w-full rounded-xl border shadow-sm transition-shadow',
        dashed ? 'border-dashed bg-slate-50/90 dark:bg-slate-900/90' : toneStyle.bg,
        toneStyle.border,
        selected
          ? 'ring-2 ring-slate-900/75 ring-offset-2 shadow-md dark:ring-slate-100/80 dark:ring-offset-slate-950'
          : 'hover:shadow-md',
        className,
      ].join(' ')}
    >
      {children}
    </div>
  );
}

const STATUS_META: Record<
  Exclude<StatusKind, 'none'>,
  { colorClass: string; textClass: string; pulse?: boolean; spin?: boolean }
> = {
  idle: { colorClass: 'bg-slate-400', textClass: 'text-slate-400' },
  active: {
    colorClass: 'bg-blue-500',
    textClass: 'text-blue-500',
    pulse: true,
  },
  loading: {
    colorClass: 'border-2 border-slate-300 border-t-blue-600 bg-transparent',
    textClass: 'text-blue-600',
    spin: true,
  },
  success: { colorClass: 'bg-emerald-500', textClass: 'text-emerald-500' },
  warning: {
    colorClass: 'bg-amber-500',
    textClass: 'text-amber-500',
    pulse: true,
  },
  error: {
    colorClass: 'bg-rose-600',
    textClass: 'text-rose-600',
    pulse: true,
  },
};

/**
 * Renders a color-coded status dot and uppercase label; hides when `'none'` or unset.
 *
 * @param props - Optional closed-enum `StatusKind` value.
 * @returns Status indicator badge or `null`.
 */
export function StatusIndicator({ status }: { status?: StatusKind }) {
  if (!status || status === 'none') return null;
  const meta = STATUS_META[status];
  return (
    <span
      className="inline-flex items-center gap-1.5"
      title={`Status: ${STATUS_LABELS[status]}`}
      role="img"
      aria-label={`Status: ${STATUS_LABELS[status]}`}
    >
      <span
        className={[
          'relative inline-block h-2.5 w-2.5 shrink-0 rounded-full',
          meta.colorClass,
          meta.textClass,
          meta.pulse ? 'pmd-status-pulse' : '',
          meta.spin ? 'pmd-status-spin' : '',
        ].join(' ')}
      />
      <span className="text-[10.5px] font-medium uppercase tracking-wide text-slate-600 dark:text-slate-400">
        {STATUS_LABELS[status]}
      </span>
    </span>
  );
}

const APPENDIX_POSITION_CLASS: Record<HandleSide, string> = {
  top: 'bottom-full left-1/2 mb-1.5 -translate-x-1/2',
  bottom: 'top-full left-1/2 mt-1.5 -translate-x-1/2',
  left: 'right-full top-1/2 mr-1.5 -translate-y-1/2',
  right: 'left-full top-1/2 ml-1.5 -translate-y-1/2',
};

/**
 * Renders an external pill anchored outside a card edge with `data-pmd-appendix`.
 *
 * @param props - Optional appendix side/text spec, semantic tone, and whether a link button
 *   sits on the bottom border. A bottom note then moves below that button.
 * @returns Positioned appendix pill or `null`.
 */
export function NodeAppendix({
  appendix,
  tone = 'neutral',
  belowLink = false,
}: {
  appendix?: AppendixSpec;
  tone?: Tone;
  belowLink?: boolean;
}) {
  if (!appendix?.text) return null;
  const toneStyle = getToneStyle(tone);
  return (
    <div
      data-pmd-appendix="true"
      style={belowLink && appendix.position === 'bottom' ? { marginTop: 6 + LINK_OVERHANG_PX } : undefined}
      className={[
        'pointer-events-none absolute z-10 whitespace-nowrap rounded-md border px-2 py-0.5 text-[10.5px] font-medium shadow-xs',
        toneStyle.border,
        toneStyle.badgeBg,
        toneStyle.badgeText,
        APPENDIX_POSITION_CLASS[appendix.position],
      ].join(' ')}
    >
      {appendix.text}
    </div>
  );
}

/**
 * Renders the button that opens a node's linked diagram.
 *
 * Sits mostly below the bottom-right border, clear of the subtitle and port labels.
 * A bottom note moves below it, and the layout script reserves that space.
 *
 * @param props - Optional linked diagram ID and semantic tone.
 * @returns Link button, or `null` when the node has no bundled target.
 */
export function NodeDiagramLink({ diagramId, tone = 'neutral' }: { diagramId?: string; tone?: Tone }) {
  const { onOpenDiagram } = useInteraction();
  const title = diagramId ? getDiagramTitle(diagramId) : null;
  if (!diagramId || !title) return null;
  const toneStyle = getToneStyle(tone);
  return (
    <button
      type="button"
      aria-label={`Open diagram: ${title}`}
      title={`Open diagram: ${title}`}
      data-pmd-diagram-link={diagramId}
      style={{ bottom: -LINK_OVERHANG_PX }}
      onClick={(event) => {
        event.stopPropagation();
        onOpenDiagram?.(diagramId);
      }}
      className={[
        'nodrag nopan absolute right-3 z-10 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-semibold shadow-sm transition-colors',
        'hover:bg-slate-900 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:hover:bg-slate-100 dark:hover:text-slate-900',
        toneStyle.border,
        toneStyle.badgeBg,
        toneStyle.badgeText,
      ].join(' ')}
    >
      <span>Open</span>
      <svg className="h-3 w-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m9 18 6-6-6-6" />
      </svg>
    </button>
  );
}

/**
 * Displays a concise hover note above a node using React Flow's `<NodeToolbar>`.
 *
 * @param props - Optional tooltip text and hover visibility flag.
 * @returns `<NodeToolbar>` tooltip or `null`.
 */
export function NodeTooltip({
  text,
  visible,
}: {
  text?: string;
  visible: boolean;
}) {
  if (!text) return null;
  return (
    <NodeToolbar isVisible={visible} position={Position.Top} offset={8}>
      <div className="max-w-[240px] rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[11px] leading-snug text-slate-50 shadow-md dark:border-slate-500 dark:bg-slate-950">
        {text}
      </div>
    </NodeToolbar>
  );
}
