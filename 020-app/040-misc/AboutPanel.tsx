/**
 * Info popup (`AboutPanel`) that credits the tool's creator and lists licenses.
 *
 * `dist/index.html` travels without its repository, so this panel carries the
 * creator, source link, and license notices inside the file. Links open only on
 * click; the viewer itself never loads anything from the network.
 */
import { useRef, useState } from 'react';
import { useReturnFocus } from '../useReturnFocus';

const LINK_CLASS =
  'break-all text-blue-700 underline underline-offset-2 hover:text-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-blue-300 dark:hover:text-blue-200';

/**
 * Renders the creator credit, project links, version, and license notices.
 *
 * @param props - Panel callbacks.
 * @param props.onClose - Callback invoked by the close button.
 * @returns Popup dialog anchored above the bottom-left controls.
 */
export function AboutPanel({ onClose }: { onClose: () => void }) {
  const [showLicenses, setShowLicenses] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);
  useReturnFocus(panelRef, 'always');
  const { tool, creator, website, repository, version, license } = __PMD_ABOUT__;
  const notices = document.getElementById('pmd-licenses')?.textContent ?? '';

  return (
    <div
      ref={panelRef}
      tabIndex={-1}
      role="dialog"
      aria-label={`About ${tool}`}
      data-pmd-about="true"
      className="max-h-[65cqh] w-80 max-w-[85cqw] overflow-y-auto rounded-lg border border-slate-200 bg-white/95 p-3 text-xs focus:outline-none text-slate-700 shadow-lg backdrop-blur-xs dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-300"
    >
      <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-1.5 dark:border-slate-800">
        <span className="font-mono text-[10px] font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
          About
        </span>
        <button
          type="button"
          aria-label="Close about panel"
          title="Close (Esc)"
          onClick={onClose}
          className="flex h-6 w-6 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>
      <p className="font-semibold text-slate-900 dark:text-slate-100">
        Made with {tool}, a tool by {creator}
      </p>
      <p className="mt-1 leading-relaxed">
        Interactive diagrams and walkthrough decks that an AI coding agent builds from plain-English requests.
      </p>
      <dl className="mt-2 space-y-1">
        <div>
          <dt className="inline font-medium">Website: </dt>
          <dd className="inline">
            <a className={LINK_CLASS} href={website} target="_blank" rel="noopener noreferrer">
              {website.replace('https://', '')}
            </a>
          </dd>
        </div>
        <div>
          <dt className="inline font-medium">Source: </dt>
          <dd className="inline">
            <a className={LINK_CLASS} href={repository} target="_blank" rel="noopener noreferrer">
              {repository.replace('https://', '')}
            </a>
          </dd>
        </div>
        <div>
          <dt className="inline font-medium">Version: </dt>
          <dd className="inline">
            {version} ({license} license)
          </dd>
        </div>
      </dl>
      <button
        type="button"
        aria-expanded={showLicenses}
        title="License text of every package inside this file"
        onClick={() => setShowLicenses((prev) => !prev)}
        className="mt-2 rounded border border-slate-200 px-2 py-0.5 text-[11px] font-medium hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-600 dark:hover:bg-slate-800"
      >
        {showLicenses ? 'Hide licenses' : 'Show licenses'}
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
