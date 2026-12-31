/**
 * Popup (`SettingsPanel`) holding infrequent viewer controls: Theme, Motion, Edit Layout, and saving.
 *
 * Architectural Purpose:
 *   Keeps the top bar focused on diagram switching and search by grouping display
 *   preferences and layout pinning inside the bottom-right dock.
 *
 * Approach & Invariants:
 *   Opening Edit Layout closes this popup so the Edit Layout drawer appears unobstructed.
 *   Every button keeps a distinct `title` tooltip explaining its behavior.
 */
import { useRef } from 'react';
import type { ThemePreference } from '../theme';
import { useReturnFocus } from '../useReturnFocus';
import { ExportSection } from './ExportSection';
import type { ExportTarget } from './ExportSection';

const ICON_SVG = 'h-3.5 w-3.5 shrink-0';
const FOCUS_RING = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500';
const ROW_BASE = `inline-flex h-8 w-full items-center justify-between gap-2 rounded-md border px-2.5 text-xs font-medium transition-colors ${FOCUS_RING}`;
const QUIET_ROW =
  'border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-700';
const PRESSED_ROW =
  'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900';

const THEME_LABELS: Record<ThemePreference, string> = {
  system: 'Theme: System',
  light: 'Theme: Light',
  dark: 'Theme: Dark',
};

const ThemeIcon = (
  <svg className={ICON_SVG} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l1.41 1.41" />
  </svg>
);

const PauseIcon = (
  <svg className={ICON_SVG} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="6" y="4" width="4" height="16" rx="1" />
    <rect x="14" y="4" width="4" height="16" rx="1" />
  </svg>
);

const PlayIcon = (
  <svg className={ICON_SVG} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polygon points="6 4 20 12 6 20 6 4" />
  </svg>
);

const LayoutIcon = (
  <svg className={ICON_SVG} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="14" width="7" height="7" rx="1" />
    <rect x="3" y="14" width="7" height="7" rx="1" />
  </svg>
);

interface SettingsPanelProps {
  preference: ThemePreference;
  isMotionOn: boolean;
  showEditLayout: boolean;
  onCycleTheme: () => void;
  onToggleMotion: () => void;
  onToggleEditLayout: () => void;
  onClose: () => void;
  exportTarget: ExportTarget;
}

/**
 * Renders Theme, Motion, Edit Layout, and save controls above the bottom-right dock.
 *
 * @param props - Viewer setting states and callbacks.
 * @returns Popup dialog anchored above the bottom-right dock.
 */
export function SettingsPanel({
  preference,
  isMotionOn,
  showEditLayout,
  onCycleTheme,
  onToggleMotion,
  onToggleEditLayout,
  onClose,
  exportTarget,
}: SettingsPanelProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  useReturnFocus(panelRef, 'always');

  return (
    <div
      ref={panelRef}
      tabIndex={-1}
      role="dialog"
      aria-label="Viewer settings"
      data-pmd-settings-panel="true"
      className="max-h-[calc(100dvh-9rem)] w-72 max-w-[85cqw] overflow-y-auto rounded-lg border border-slate-200 bg-white/95 p-3 text-xs shadow-lg backdrop-blur-xs focus:outline-none dark:border-slate-700 dark:bg-slate-900/95"
    >
      <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-1.5 dark:border-slate-800">
        <span className="font-mono text-[10px] font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
          Settings
        </span>
        <button
          type="button"
          aria-label="Close viewer settings"
          title="Close (Esc)"
          onClick={onClose}
          className={`flex h-6 w-6 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 ${FOCUS_RING}`}
        >
          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="space-y-1.5">
        <button
          type="button"
          data-pmd-theme="true"
          title="Change the theme: system, light, or dark"
          onClick={onCycleTheme}
          className={`${ROW_BASE} ${QUIET_ROW}`}
        >
          <span className="flex items-center gap-2">
            {ThemeIcon}
            <span>{THEME_LABELS[preference]}</span>
          </span>
        </button>

        <button
          type="button"
          data-pmd-motion="true"
          title={isMotionOn ? 'Stop moving dots and zoom animations' : 'Start moving dots and zoom animations'}
          onClick={onToggleMotion}
          className={`${ROW_BASE} ${
            isMotionOn
              ? QUIET_ROW
              : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-400/60 dark:bg-amber-500/20 dark:text-amber-200 dark:hover:bg-amber-500/30'
          }`}
        >
          <span className="flex items-center gap-2">
            {isMotionOn ? PauseIcon : PlayIcon}
            <span>{isMotionOn ? 'Pause Motion' : 'Resume Motion'}</span>
          </span>
        </button>

        <button
          type="button"
          data-pmd-edit-layout="true"
          title="Drag cards, then copy their pinned positions for your AI agent"
          aria-pressed={showEditLayout}
          onClick={() => {
            onToggleEditLayout();
            onClose();
          }}
          className={`${ROW_BASE} font-mono ${showEditLayout ? PRESSED_ROW : QUIET_ROW}`}
        >
          <span className="flex items-center gap-2">
            {LayoutIcon}
            <span>Edit Layout</span>
          </span>
        </button>
      </div>

      <ExportSection target={exportTarget} rowClassName={`${ROW_BASE} ${QUIET_ROW} aria-disabled:opacity-50`} />
    </div>
  );
}
