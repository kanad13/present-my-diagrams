/**
 * The save controls inside the Settings popup: PNG, SVG, and the link to the PDF guide.
 *
 * Invariants: the heading always says whether the file holds one slide or the whole diagram, and
 * the website link opens only on click, so the page calls no server by itself.
 */
import { useState } from 'react';
import { exportImage } from '../060-export/exportImage';
import type { ExportRequest, ImageKind } from '../060-export/exportImage';

/** What the reader is looking at. */
export type ExportTarget = Omit<ExportRequest, 'kind'>;

const PDF_GUIDE_URL = 'https://presentmydiagrams.com/diagram-to-pdf/';

const KINDS: { kind: ImageKind; label: string; title: string }[] = [
  { kind: 'png', label: 'Picture (PNG)', title: 'For slides, documents, and chat' },
  { kind: 'svg', label: 'Drawing you can edit (SVG)', title: 'For drawing tools; stays sharp at any size' },
];

/**
 * @param props - The current diagram and slide, and the row style of the popup.
 * @returns The heading, the two save buttons, the PDF link, and the result of the last save.
 */
export function ExportSection({ target, rowClassName }: { target: ExportTarget; rowClassName: string }) {
  // A result belongs to the view that it was saved from, so another slide or view hides it.
  const view = `${target.diagramId} ${target.isSlide} ${target.slide} ${target.step}`;
  const [result, setResult] = useState({ view: '', text: '' });
  const status = result.view === view ? result.text : '';
  const setStatus = (text: string) => setResult({ view, text });
  const [isBusy, setBusy] = useState(false);

  const save = async (kind: ImageKind) => {
    setBusy(true);
    setStatus('');
    try {
      const name = await exportImage({ ...target, kind });
      setStatus(`Downloading ${name}`);
    } catch (error) {
      console.warn(error);
      setStatus('The file could not be made. Try the other format, or use your browser’s screenshot.');
    }
    setBusy(false);
  };

  return (
    <div role="group" aria-labelledby="pmd-export-heading" className="mt-2 space-y-1.5 border-t border-slate-100 pt-2 dark:border-slate-800">
      <p id="pmd-export-heading" data-pmd-export-heading="true" className="font-mono text-[10px] font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
        {target.isSlide ? 'Save this slide' : 'Save the whole diagram'}
      </p>
      {KINDS.map(({ kind, label, title }) => (
        <button
          key={kind}
          type="button"
          data-pmd-export={kind}
          title={title}
          // `aria-disabled` keeps keyboard focus, which `disabled` would drop.
          aria-disabled={isBusy}
          onClick={() => {
            if (!isBusy) void save(kind);
          }}
          className={rowClassName}
        >
          <span>{label}</span>
        </button>
      ))}
      <a
        data-pmd-export="pdf"
        href={PDF_GUIDE_URL}
        target="_blank"
        rel="noreferrer"
        title="Opens the PDF guide on presentmydiagrams.com. Needs the internet."
        className={rowClassName}
      >
        <span>PDF instructions ↗</span>
      </a>
      {target.isSlide ? (
        <p data-pmd-export-hint="true" className="text-[11px] text-slate-600 dark:text-slate-400">
          For the whole diagram, choose <strong>Overview</strong> first.
        </p>
      ) : null}
      <p role="status" data-pmd-export-status="true" className="break-all text-[11px] text-slate-600 empty:hidden dark:text-slate-400">
        {status}
      </p>
    </div>
  );
}
