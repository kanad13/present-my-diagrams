/**
 * Shared zoom limits, timing, and canvas margins for every camera move.
 *
 * Architectural Purpose:
 *   Gives the slider, the presets, the zoom box, the slides, and Overview one set of limits, so
 *   no control clamps a zoom level that another control can reach.
 *
 * Approach & Invariants:
 *   Margins are pixels, because the bars, the slide title, and the minimap keep
 *   their size at every zoom level.
 */
export const MIN_ZOOM = 0.05;
export const MAX_ZOOM = 2.5;
/** Equal visible change per press at every zoom level. */
export const ZOOM_STEP = 1.2;
/**
 * Time for every move except a zoom step. Such a move can change the zoom several times
 * over, and a shorter one makes the picture jump between two frames.
 */
export const CAMERA_MOVE_MS = 800;
/** A step changes the zoom little, so it can finish sooner. */
export const ZOOM_STEP_MS = 400;
/** Speeds up and slows down gently. React Flow's own curve is twice as fast in the middle. */
export const easeCamera = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;
/** Starts at full speed, so repeated presses do not pause between steps. */
export const easeStep = (t: number) => Math.sin((Math.PI * t) / 2);
/** Keeps a slide with one small card from filling the canvas. */
export const SLIDE_MAX_ZOOM = 1.75;
/**
 * Below this canvas width the two bottom bars stack instead of sitting side by side.
 * `SlideControls.tsx` repeats the number in a CSS class, which cannot read a constant.
 */
export const NARROW_CANVAS_PX = 800;

const MINIMAP_CLEARANCE = { right: 232, bottom: 240 };

interface Size {
  width: number;
  height: number;
}

type Pixels = `${number}px`;

export interface CanvasPadding {
  top: Pixels;
  right: Pixels;
  bottom: Pixels;
  left: Pixels;
}

/**
 * Chooses margins that keep cards clear of the overlays on the canvas.
 *
 * The minimap covers only one corner, so clearing it on one axis is enough. The
 * axis that leaves the larger zoom wins.
 *
 * @param view - `slide` reserves room for the title banner.
 * @param content - Size of the cards to frame, in canvas units.
 * @param canvas - Visible canvas size in pixels.
 * @param hasMiniMap - Whether the minimap is open.
 * @returns Padding for React Flow's `fitView`.
 */
export function getFitPadding(
  view: 'overview' | 'slide',
  content: Size,
  canvas: Size,
  hasMiniMap: boolean
): CanvasPadding {
  const isNarrow = canvas.width < NARROW_CANVAS_PX;
  const side = Math.max(16, Math.round(canvas.width * 0.06));
  const base = {
    top: view === 'slide' ? 128 : 56,
    right: side,
    bottom: isNarrow ? 124 : 72,
    left: side,
  };
  const options = hasMiniMap
    ? [
        { ...base, right: Math.max(base.right, MINIMAP_CLEARANCE.right) },
        { ...base, bottom: Math.max(base.bottom, MINIMAP_CLEARANCE.bottom) },
      ]
    : [base];
  const zoomFor = (pad: typeof base) =>
    Math.min(
      (canvas.width - pad.left - pad.right) / Math.max(1, content.width),
      (canvas.height - pad.top - pad.bottom) / Math.max(1, content.height)
    );
  const best = options.reduce((a, b) => (zoomFor(b) > zoomFor(a) ? b : a));
  return {
    top: `${best.top}px`,
    right: `${best.right}px`,
    bottom: `${best.bottom}px`,
    left: `${best.left}px`,
  };
}
