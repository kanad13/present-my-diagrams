/**
 * Toggleable viewport and node-geometry inspector (`EditLayoutPanel`).
 *
 * Displays live viewport coordinates, a table of node bounds and parents, and
 * a `Copy Positions` action. The copied JSON holds only the cards that the reader
 * moved, because pinning every card would switch the layout script off. A
 * selectable `<textarea>` replaces the clipboard when `file://` blocks it.
 */
import { useRef, useState } from 'react';
import { useNodes, useViewport } from '@xyflow/react';
import type { AppNode } from '../010-nodes/BaseCardNode';
import { useReturnFocus } from '../useReturnFocus';

/**
 * Renders the inspector panel. Must sit inside a React Flow provider.
 *
 * @param props - Component props.
 * @param props.onClose - Hides the panel.
 */
export function EditLayoutPanel({ onClose }: { onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useReturnFocus(closeRef, 'keyboard');
  const viewport = useViewport();
  const nodes = useNodes<AppNode>();
  const moved = nodes.filter(
    (n) => n.position.x !== (n.data.position?.x ?? 0) || n.position.y !== (n.data.position?.y ?? 0)
  );
  const [lastCopy, setLastCopy] = useState<{ json: string; status: string; isBlocked: boolean } | null>(null);

  const json = JSON.stringify(
    moved.map((n) => ({
      id: n.id,
      position: { x: Math.round(n.position.x), y: Math.round(n.position.y) },
      pinned: true,
    })),
    null,
    2
  );
  // A card that moves after the copy makes the message and the text outdated.
  const shownCopy = lastCopy?.json === json ? lastCopy : null;

  const handleCopy = async () => {
    if (moved.length === 0) {
      setLastCopy({ json, status: 'Drag a card first. Only moved cards are copied.', isBlocked: false });
      return;
    }
    try {
      await navigator.clipboard.writeText(json);
      const status = `Copied ${moved.length} moved card(s). Paste the text to your AI agent to save the new positions.`;
      setLastCopy({ json, status, isBlocked: false });
    } catch {
      // Clipboard API can fail on file:// origins; expose selectable text instead.
      const status = 'Copy the text below, and paste it to your AI agent to save the new positions.';
      setLastCopy({ json, status, isBlocked: true });
    }
  };

  return (
    <aside
      aria-label="Edit Layout panel"
      className="absolute bottom-16 right-3 z-30 @max-[800px]:bottom-32 flex max-h-[60vh] w-[420px] max-w-[calc(100%-1.5rem)] flex-col overflow-hidden rounded-lg border border-slate-300 bg-white/95 shadow-lg backdrop-blur-xs dark:border-slate-700 dark:bg-slate-900/95"
    >
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-100 px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] font-bold text-slate-800 dark:text-slate-100">Edit Layout</span>
          <span className="font-mono text-[10px] text-slate-600 dark:text-slate-400">
            x:{Math.round(viewport.x)} y:{Math.round(viewport.y)} z:{viewport.zoom.toFixed(2)}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            title="Copy the positions of the cards that you moved"
            onClick={handleCopy}
            className="rounded border border-slate-300 bg-white px-2 py-0.5 font-mono text-[10px] font-medium text-slate-700 hover:bg-slate-900 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100 dark:hover:bg-slate-100 dark:hover:text-slate-900"
          >
            Copy Positions
          </button>
          <button
            type="button"
            ref={closeRef}
            onClick={onClose}
            aria-label="Close Edit Layout"
            title="Close (Esc)"
            className="flex h-6 w-6 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100"
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {shownCopy ? (
        <div role="status" className="border-b border-slate-200 bg-slate-50 px-3 py-1 font-mono text-[10px] text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
          {shownCopy.status}
        </div>
      ) : null}

      {shownCopy?.isBlocked ? (
        <textarea
          readOnly
          aria-label="Moved card positions"
          value={shownCopy.json}
          className="h-28 w-full border-b border-slate-200 bg-slate-50 p-2 font-mono text-[10px] text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
        />
      ) : null}

      <div className="overflow-auto">
        <table className="w-full border-collapse text-left font-mono text-[10px]">
          <thead className="sticky top-0 bg-slate-50 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
            <tr>
              <th className="border-b border-slate-200 px-2.5 py-1 dark:border-slate-700">id</th>
              <th className="border-b border-slate-200 px-2 py-1 dark:border-slate-700">group</th>
              <th className="border-b border-slate-200 px-2 py-1 dark:border-slate-700">x,y</th>
              <th className="border-b border-slate-200 px-2 py-1 dark:border-slate-700">w×h</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700 dark:divide-slate-800 dark:text-slate-200">
            {nodes.map((n) => (
              <tr key={n.id} className={n.selected ? 'bg-blue-50/70 dark:bg-blue-500/15' : ''}>
                <td className="truncate px-2.5 py-1 font-semibold">{n.id}</td>
                <td className="truncate px-2 py-1 text-slate-600 dark:text-slate-400">{n.parentId ?? '-'}</td>
                <td className="px-2 py-1">
                  {Math.round(n.position.x)},{Math.round(n.position.y)}
                </td>
                <td className="px-2 py-1">
                  {Math.round(Number(n.style?.width ?? n.measured?.width ?? 0))}×
                  {Math.round(Number(n.style?.height ?? n.measured?.height ?? 0))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </aside>
  );
}
