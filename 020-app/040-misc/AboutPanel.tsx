/**
 * Info popup (`AboutPanel`) that introduces PresentMyDiagrams, links resources, and lists licenses.
 *
 * Architectural Purpose:
 *   `dist/index.html` travels without its repository, so this panel carries the
 *   project summary, website, source repository, creator link, and license texts
 *   inside the offline file.
 *
 * Approach & Invariants:
 *   Links open only on click in a new tab with `noopener noreferrer`; the viewer
 *   never loads external assets or sends network requests.
 */
import { useRef, useState } from 'react';
import { useReturnFocus } from '../useReturnFocus';

const ROW_CLASS =
  'flex items-center gap-2.5 rounded-md border border-slate-200 bg-slate-50/70 px-2.5 py-2 transition-colors hover:border-blue-300 hover:bg-blue-50/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-blue-500/60 dark:hover:bg-blue-500/10';

const ICON_WRAP =
  'flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white text-slate-600 shadow-2xs ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700';

const ICON_SVG = 'h-3.5 w-3.5';

function displayHost(url: string): string {
  return url.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '');
}

/**
 * Renders the branded tool overview, project/creator links, shortcut hint, and license notices.
 *
 * @param props - Panel callbacks.
 * @param props.onClose - Callback invoked by the close button.
 * @returns Popup dialog anchored above the bottom-left controls.
 */
export function AboutPanel({ onClose }: { onClose: () => void }) {
  const [showLicenses, setShowLicenses] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);
  useReturnFocus(panelRef, 'always');
  const { tool, creator, website, repository, authorUrl, version, license } = __PMD_ABOUT__;
  const notices = document.getElementById('pmd-licenses')?.textContent ?? '';

  return (
    <div
      ref={panelRef}
      tabIndex={-1}
      role="dialog"
      aria-label={`About ${tool}`}
      data-pmd-about="true"
      className="max-h-[70cqh] w-96 max-w-[90cqw] overflow-y-auto rounded-lg border border-slate-200 bg-white/95 p-3.5 text-xs text-slate-700 shadow-lg backdrop-blur-xs focus:outline-none dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-300"
    >
      <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-2xs"
            aria-hidden="true"
          >
            <svg className="h-3.5 w-3.5" viewBox="0 -960 960 960" fill="currentColor">
              <path d="M604-180v-65h-94q-24.75 0-42.37-17.63Q450-280.25 450-305v-350h-93v70q0 24.75-17.62 42.37Q321.75-525 297-525H140q-24.75 0-42.37-17.63Q80-560.25 80-585v-195q0-24.75 17.63-42.38Q115.25-840 140-840h157q24.75 0 42.38 17.62Q357-804.75 357-780v65h247v-65q0-24.75 17.63-42.38Q639.25-840 664-840h156q24.75 0 42.38 17.62Q880-804.75 880-780v195q0 24.75-17.62 42.37Q844.75-525 820-525H664q-24.75 0-42.37-17.63Q604-560.25 604-585v-70h-94v350h94v-70q0-24.75 17.63-42.38Q639.25-435 664-435h156q24.75 0 42.38 17.62Q880-399.75 880-375v195q0 24.75-17.62 42.37Q844.75-120 820-120H664q-24.75 0-42.37-17.63Q604-155.25 604-180Z" />
            </svg>
          </span>
          <span className="truncate text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {tool}
          </span>
          <span className="shrink-0 rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            v{version} · {license} license
          </span>
        </div>
        <button
          type="button"
          aria-label="Close about panel"
          title="Close (Esc)"
          onClick={onClose}
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      <p className="leading-relaxed text-slate-600 dark:text-slate-300">
        Let AI draw your diagrams and presentations. You just prompt. Free, open source, and runs offline.
      </p>

      <div className="mt-3 space-y-1.5">
        <a className={ROW_CLASS} href={website} target="_blank" rel="noopener noreferrer">
          <span className={ICON_WRAP} aria-hidden="true">
            <svg className={ICON_SVG} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-slate-900 dark:text-slate-100">Website &amp; Docs</span>
            <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">
              {displayHost(website)} · Live demo and guides
            </span>
          </span>
        </a>

        <a className={ROW_CLASS} href={`${website}/how-to/`} target="_blank" rel="noopener noreferrer" title="Watch short silent videos for every feature">
          <span className={ICON_WRAP} aria-hidden="true">
            <svg className={ICON_SVG} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-slate-900 dark:text-slate-100">How-to Videos</span>
            <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">
              {displayHost(website)}/how-to · Short silent tutorials
            </span>
          </span>
        </a>

        <a className={ROW_CLASS} href={repository} target="_blank" rel="noopener noreferrer">
          <span className={ICON_WRAP} aria-hidden="true">
            <svg className={ICON_SVG} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="16 18 22 12 16 6" />
              <polyline points="8 6 2 12 8 18" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-slate-900 dark:text-slate-100">GitHub Repository</span>
            <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">
              {displayHost(repository)} · Source code and issues
            </span>
          </span>
        </a>

        <a className={ROW_CLASS} href={authorUrl} target="_blank" rel="noopener noreferrer">
          <span className={ICON_WRAP} aria-hidden="true">
            <svg className={ICON_SVG} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 20a8 8 0 0 1 16 0" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-slate-900 dark:text-slate-100">Created by {creator}</span>
            <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">
              {displayHost(authorUrl)} · Creator&apos;s website
            </span>
          </span>
        </a>
      </div>

      <p className="mt-2.5 text-[11px] text-slate-500 dark:text-slate-400">
        Press <kbd className="rounded border border-slate-200 bg-slate-100 px-1 py-0.5 font-mono text-[10px] text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">?</kbd> for keyboard and mouse shortcuts.
      </p>

      <button
        type="button"
        aria-expanded={showLicenses}
        title="License text of every package inside this file"
        onClick={() => setShowLicenses((prev) => !prev)}
        className="mt-2.5 flex w-full items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
      >
        <span>{showLicenses ? 'Hide licenses' : 'Show licenses'}</span>
        <svg
          className={`h-3.5 w-3.5 text-slate-500 transition-transform ${showLicenses ? 'rotate-180' : ''}`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {showLicenses ? (
        <pre
          tabIndex={0}
          aria-label="License notices"
          data-pmd-licenses="true"
          className="nowheel mt-2 max-h-48 overflow-auto whitespace-pre-wrap rounded border border-slate-200 bg-slate-50 p-2 font-mono text-[9px] leading-snug dark:border-slate-700 dark:bg-slate-950"
        >
          {notices}
        </pre>
      ) : null}
    </div>
  );
}
