/**
 * Popup (`ShortcutsPanel`) that lists the keyboard shortcuts and the zoom gestures.
 *
 * No button shows that the right mouse button zooms, so the list names it. `App.tsx`
 * handles the keys, and `MarqueeZoom.tsx` handles the gestures; change them together.
 */
import { useRef } from 'react';
import { useReturnFocus } from '../useReturnFocus';

const SHORTCUTS = [
  ['Search cards', '/ or Cmd/Ctrl+K'],
  ['Show the whole diagram', '0'],
  ['Zoom in / out', '+ / -'],
  ['Zoom to a box', 'Right-drag'],
  ['Reset the zoom', 'Double right-click'],
  ['Next / previous step', '→ / ←'],
  ['First / last slide', 'Home / End'],
  ['Open card or line details', 'Enter'],
  ['Show shortcuts', '?'],
  ['Close panel or leave slides', 'Esc'],
];

/**
 * Renders the shortcut list.
 *
 * @param props - Panel callbacks.
 * @param props.onClose - Callback invoked by the close button.
 */
export function ShortcutsPanel({ onClose }: { onClose: () => void }) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  useReturnFocus(panelRef, 'always');
  return (
    <div
      ref={panelRef}
      tabIndex={-1}
      role="dialog"
      aria-label="Keyboard shortcuts"
      data-pmd-shortcuts-popover="true"
      className="w-72 max-w-[85cqw] rounded-lg border border-slate-200 bg-white/95 p-3 text-xs shadow-lg backdrop-blur-xs focus:outline-none dark:border-slate-700 dark:bg-slate-900/95"
    >
      <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-1.5 dark:border-slate-800">
        <span className="font-mono text-[10px] font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
          Shortcuts
        </span>
        <button
          type="button"
          aria-label="Close keyboard shortcuts"
          title="Close (Esc)"
          onClick={onClose}
          className="flex h-6 w-6 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>
      <dl className="space-y-1.5 text-[11px] text-slate-700 dark:text-slate-300">
        {SHORTCUTS.map(([action, keys]) => (
          <div key={action} className="flex items-center justify-between gap-2">
            <dt>{action}</dt>
            <dd>
              <kbd className="whitespace-nowrap rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-700 shadow-2xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                {keys}
              </kbd>
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-2.5 border-t border-slate-100 pt-2 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <a
          href={`${__PMD_ABOUT__.website}/how-to/`}
          target="_blank"
          rel="noopener noreferrer"
          title="Watch short silent videos for every feature"
          className="font-medium text-blue-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-blue-400"
        >
          Watch how-to videos
        </a>
      </p>
    </div>
  );
}
