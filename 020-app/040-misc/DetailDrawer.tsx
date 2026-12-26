/**
 * Right-side drawer with the details of a clicked card, port, or line.
 *
 * Keeps card faces uncluttered by moving runbooks, SLAs, owners, and policy
 * notes into this on-demand inspection pane. Offers the linked diagram when the
 * selected node names one.
 */
import { useRef } from 'react';
import type { DetailPayload } from '../types';
import { getDiagramTitle } from '../diagramRegistry';
import { useInteraction } from '../interactionContext';
import { getToneStyle } from '../tones';
import { useReturnFocus } from '../useReturnFocus';
import { StatusIndicator } from '../010-nodes/nodeUtilities';

/**
 * Renders the drawer, or nothing while no item is selected.
 *
 * @param props - Component props.
 * @param props.payload - Item to describe, or `null` to hide the drawer.
 * @param props.onClose - Clears the selection.
 */
export function DetailDrawer({
  payload,
  onClose,
}: {
  payload: DetailPayload | null;
  onClose: () => void;
}) {
  if (!payload) return null;
  // A new key per item runs the focus rule again, so closing returns to the item opened last.
  const key = [payload.category, payload.title, payload.subtitle].join('|');
  return <DrawerPanel key={key} payload={payload} onClose={onClose} />;
}

function DrawerPanel({ payload, onClose }: { payload: DetailPayload; onClose: () => void }) {
  const { onOpenDiagram } = useInteraction();
  const closeRef = useRef<HTMLButtonElement | null>(null);
  useReturnFocus(closeRef, 'keyboard');
  const linkedId = payload.opensDiagram;
  const linkedTitle = linkedId ? getDiagramTitle(linkedId) : null;
  const toneStyle = getToneStyle(payload.tone);

  return (
    <aside
      aria-label="Detail drawer"
      data-pmd-detail-drawer="true"
      className="absolute inset-y-0 right-0 z-20 flex h-full w-80 max-w-full shrink-0 flex-col break-words border-l border-slate-200 bg-white shadow-xl lg:static dark:border-slate-700 dark:bg-slate-900"
    >
      <div className={['border-b px-4 py-3', toneStyle.border, toneStyle.headerBg].join(' ')}>
        <div className="flex items-start justify-between gap-2">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
            {payload.category}
          </span>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close detail drawer"
            title="Close (Esc)"
            className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-200/80 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        <h2 className={['mt-1 text-base font-bold leading-snug', toneStyle.headerText].join(' ')}>
          {payload.title}
        </h2>
        {payload.subtitle ? (
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{payload.subtitle}</p>
        ) : null}
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-3 text-[13px] text-slate-700 dark:text-slate-200">
        {(payload.tag || payload.metric || (payload.status && payload.status !== 'none')) && (
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            {payload.tag ? (
              <span
                className={[
                  'rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase',
                  toneStyle.badgeBg,
                  toneStyle.badgeText,
                ].join(' ')}
              >
                {payload.tag}
              </span>
            ) : null}
            <StatusIndicator status={payload.status} />
            {payload.metric ? (
              <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                {payload.metric}
              </span>
            ) : null}
          </div>
        )}

        {linkedId && linkedTitle ? (
          <button
            type="button"
            title={`Leave this diagram and open ${linkedTitle}`}
            onClick={() => onOpenDiagram?.(linkedId)}
            className="w-full rounded-md border border-slate-900 bg-slate-900 px-3 py-1.5 text-left text-xs font-medium text-white hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-300"
          >
            Open diagram: {linkedTitle}
          </button>
        ) : null}

        {payload.tooltip ? <p className="leading-relaxed">{payload.tooltip}</p> : null}

        <div>
          <h3 className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
            Details
          </h3>
          {Array.isArray(payload.details) ? (
            <ul className="list-disc space-y-1.5 pl-4 leading-relaxed">
              {payload.details.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          ) : payload.details ? (
            <p className="leading-relaxed">{payload.details}</p>
          ) : (
            <p className="italic text-slate-600 dark:text-slate-400">No extra details.</p>
          )}
        </div>
      </div>
    </aside>
  );
}
