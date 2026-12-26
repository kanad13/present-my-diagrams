/**
 * Slide title and navigation bar (`SlideControls`) for decks.
 *
 * Keeps the title, whose length varies, at the top and the buttons at the bottom.
 * The buttons therefore never move, and a presenter can click `Next` repeatedly
 * without looking for it.
 */
import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Panel } from '@xyflow/react';
import { movePosition } from '../slideNavigation';
import type { DeckPosition } from '../slideNavigation';
import type { SlideSpec } from '../types';

interface SlideControlsProps {
  slides: SlideSpec[];
  position: DeckPosition;
  viewMode: 'overview' | 'slides';
  hasBackButton: boolean;
  onPrev: () => void;
  onNext: () => void;
  onToggleMode: () => void;
  onFocusActive: () => void;
  onSelectSlide: (index: number) => void;
}

/**
 * Renders the slide title banner and fixed-width navigation controls.
 *
 * Keeps the bottom bar free of variable-length slide titles so repeated `Next`
 * and `Prev` clicks never chase a re-centered target.
 *
 * @param props - Slide deck state and navigation callbacks.
 * @param props.slides - Ordered slide definitions from the active diagram.
 * @param props.position - Zero-based active slide and reveal step.
 * @param props.viewMode - Active canvas mode (`'overview'` or `'slides'`).
 * @param props.hasBackButton - Whether the top-left corner shows a Back button that needs room.
 * @param props.onPrev - Callback invoked to step back one reveal step or slide.
 * @param props.onNext - Callback invoked to step forward one reveal step or slide.
 * @param props.onToggleMode - Callback invoked to toggle Slide View and Overview.
 * @param props.onFocusActive - Callback invoked to refocus the active slide camera.
 * @param props.onSelectSlide - Callback invoked with the target index from the picker.
 * @returns Top-center banner (in Slide View) and bottom-center control panel, or `null`.
 */
export function SlideControls({
  slides,
  position,
  viewMode,
  hasBackButton,
  onPrev,
  onNext,
  onToggleMode,
  onFocusActive,
  onSelectSlide,
}: SlideControlsProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const counterRef = useRef<HTMLButtonElement | null>(null);
  const activeIndex = position.slide;
  const activeSlide = slides[activeIndex];

  useEffect(() => {
    if (!pickerOpen) return;
    menuRef.current?.querySelector<HTMLElement>('[aria-current="true"]')?.focus();
    const onPointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setPickerOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setPickerOpen(false);
        counterRef.current?.focus();
      }
    };
    // The canvas stops mouse events, so listen before they reach it.
    window.addEventListener('pointerdown', onPointerDown, true);
    // Capture phase closes the picker before App.tsx's global Escape stack exits Slide View.
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [pickerOpen]);

  const onMenuKeyDown = (event: ReactKeyboardEvent) => {
    const items = [...(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    const index = items.indexOf(document.activeElement as HTMLElement);
    const next = {
      ArrowDown: (index + 1) % items.length,
      ArrowUp: (index - 1 + items.length) % items.length,
      Home: 0,
      End: items.length - 1,
    }[event.key];
    if (event.key === 'Tab') setPickerOpen(false);
    if (next === undefined) return;
    event.preventDefault();
    items[next]?.focus();
  };

  if (!activeSlide) return null;

  const isSlides = viewMode === 'slides';
  const atFirst = movePosition(slides, position, -1) === null;
  const atLast = movePosition(slides, position, 1) === null;
  const caption = activeSlide.steps?.[position.step]?.caption ?? activeSlide.caption;

  return (
    <>
      {isSlides ? (
        <Panel
          position="top-center"
          data-pmd-slide-title-banner="true"
          className={[
            'w-max',
            hasBackButton
              ? 'max-w-[calc(100cqw-36rem)] @max-[1000px]:!mt-14 @max-[1000px]:max-w-[90cqw]'
              : 'max-w-[90cqw]',
          ].join(' ')}
        >
          <div className="rounded-lg border border-slate-200/90 bg-white/95 break-words px-5 py-2 text-center shadow-sm backdrop-blur-xs dark:border-slate-700 dark:bg-slate-800/95">
            <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              {activeSlide.title}
            </h2>
            {caption ? (
              <p
                data-pmd-slide-caption="true"
                className="mt-0.5 text-xs text-slate-600 dark:text-slate-300"
              >
                {caption}
              </p>
            ) : null}
            {activeSlide.steps ? (
              <p
                data-pmd-slide-step="true"
                className="mt-1 font-mono text-[10px] tabular-nums text-slate-600 dark:text-slate-400"
              >
                Step {position.step + 1} of {activeSlide.steps.length}
              </p>
            ) : null}
          </div>
        </Panel>
      ) : null}

      <Panel
        position="bottom-center"
        data-pmd-slide-controls="true"
        className="flex max-w-[95cqw] flex-col items-center gap-1.5 @max-[880px]:!mb-16"
      >
        <div ref={containerRef} className="relative flex flex-col items-center gap-1.5">
          {pickerOpen ? (
            <div
              ref={menuRef}
              onKeyDown={onMenuKeyDown}
              role="menu"
              aria-label="Jump to slide"
              data-pmd-slide-picker="true"
              className="mb-1 max-h-64 w-72 max-w-[90cqw] overflow-y-auto rounded-lg border border-slate-200 bg-white/95 py-1 shadow-lg backdrop-blur-xs dark:border-slate-700 dark:bg-slate-800/95"
            >
              {slides.map((slide, idx) => {
                const isCurrent = idx === activeIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="menuitem"
                    title={`Go to slide ${idx + 1}`}
                    aria-current={isCurrent}
                    onClick={() => {
                      onSelectSlide(idx);
                      setPickerOpen(false);
                      counterRef.current?.focus();
                    }}
                    className={[
                      'flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500',
                      isCurrent
                        ? 'bg-blue-50 font-semibold text-blue-800 dark:bg-blue-500/20 dark:text-blue-200'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700',
                    ].join(' ')}
                  >
                    <span className="w-5 shrink-0 font-mono text-[10px] text-slate-600 dark:text-slate-300">
                      {idx + 1}.
                    </span>
                    <span className="truncate">{slide.title}</span>
                  </button>
                );
              })}
            </div>
          ) : null}

          {/* Minimum widths on the counter and toggle keep Prev/Next stationary across slides and mode switches. */}
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white/95 px-2.5 py-1.5 shadow-sm backdrop-blur-xs dark:border-slate-700 dark:bg-slate-800/95">
            <button
              type="button"
              aria-label="Previous step or slide"
              title="Previous step or slide (←)"
              aria-disabled={isSlides && atFirst}
              onClick={onPrev}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Prev
            </button>

            <button
              ref={counterRef}
              type="button"
              data-pmd-slide-counter="true"
              aria-label={`Slide ${activeIndex + 1} / ${slides.length}: choose a slide`}
              title="Choose a slide"
              aria-haspopup="menu"
              aria-expanded={pickerOpen}
              onClick={() => {
                onFocusActive();
                setPickerOpen((prev) => !prev);
              }}
              className="flex min-w-[96px] items-center justify-center rounded-md px-2.5 py-1.5 font-mono text-[11px] font-semibold tabular-nums text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Slide {activeIndex + 1} / {slides.length}
            </button>

            <button
              type="button"
              aria-label="Next step or slide"
              title="Next step or slide (→)"
              aria-disabled={isSlides && atLast}
              onClick={onNext}
              className={[
                'rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 aria-disabled:cursor-not-allowed aria-disabled:opacity-50',
                isSlides && !atLast
                  ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800 dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700',
              ].join(' ')}
            >
              Next
            </button>

            <span className="mx-0.5 h-4 w-px bg-slate-200 dark:bg-slate-700" aria-hidden="true" />

            <button
              type="button"
              data-pmd-slide-toggle="true"
              title={isSlides ? 'Leave the slides and see the whole diagram (0)' : 'Show the diagram one slide at a time (→)'}
              onClick={() => {
                setPickerOpen(false);
                onToggleMode();
              }}
              className={[
                'min-w-[116px] shrink-0 whitespace-nowrap rounded-md border px-3 py-1.5 text-center text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500',
                !isSlides
                  ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800 dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700',
              ].join(' ')}
            >
              {isSlides ? 'Overview' : 'Present Slides'}
            </button>
          </div>
        </div>
      </Panel>
    </>
  );
}
