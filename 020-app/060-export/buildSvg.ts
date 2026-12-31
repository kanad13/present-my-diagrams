/** Assembles one SVG document from the diagram on the screen. */
import { compose, createEnv } from './paintContext';
import type { StackingContext } from './paintContext';
import { paintElement } from './paintElement';
import { escapeXml, fillOf, tag, toPaint } from './svgMarkup';

const PADDING = 24; // Margin around the outermost element, which also holds its shadow.
const TITLE_GAP = 20; // Space between the slide title and the diagram.
const DOT_GAP = 18; // Matches `<Background gap>` in the viewer.

export interface SvgPicture {
  text: string;
  width: number;
  height: number;
}

/** Paints the slide title and caption, centered above the diagram. */
function paintSlideTitle(centerX: number, top: number, defs: string[]) {
  const card = document.querySelector<HTMLElement>('[data-pmd-slide-title-banner] > div');
  if (!card) return null;
  const rect = card.getBoundingClientRect();
  // The panel is screen interface, so one screen pixel is one unit at every zoom level.
  const env = createEnv(1, { left: rect.left, top: rect.top }, false);
  // Keeps ids apart from the ids of the diagram.
  env.nextId = 100000;
  const root: StackingContext = { flow: [], layers: [] };
  paintElement(card, root, env, null);
  defs.push(...env.defs);
  const x = centerX - rect.width / 2;
  const y = top - TITLE_GAP - rect.height;
  return {
    markup: tag('g', { 'data-title': 'true', transform: `translate(${Math.round(x)} ${Math.round(y)})` }, compose(root)),
    box: [x, y, x + rect.width, y + rect.height] as const,
  };
}

/**
 * Draws the current slide, or the whole diagram in Overview.
 *
 * @param isSlide - True in Slide View.
 * @param title - Name of the diagram, stored as the SVG title.
 * @throws When the page shows no diagram.
 */
export function buildSvg(isSlide: boolean, title: string): SvgPicture {
  const viewport = document.querySelector<HTMLElement>('.react-flow__viewport');
  const flow = document.querySelector<HTMLElement>('.react-flow');
  if (!viewport || !flow) throw new Error('No diagram on this page');
  // Puts every style at rest for the duration of this synchronous read. See `styles.css`.
  flow.setAttribute('data-pmd-exporting', '');
  try {
    return drawFlow(flow, viewport, isSlide, title);
  } finally {
    flow.removeAttribute('data-pmd-exporting');
  }
}

/** Draws the cards, lines, slide title, and background of one flow. */
function drawFlow(flow: HTMLElement, viewport: HTMLElement, isSlide: boolean, title: string): SvgPicture {
  const scale = new DOMMatrix(getComputedStyle(viewport).transform).a || 1;
  const env = createEnv(scale, viewport.getBoundingClientRect(), isSlide);
  const root: StackingContext = { flow: [], layers: [] };
  for (const child of viewport.children) paintElement(child, root, env, null);
  let body = compose(root);

  let [left, top, right, bottom] = env.bounds;
  if (!Number.isFinite(left)) [left, top, right, bottom] = [0, 0, 1, 1];
  const heading = isSlide ? paintSlideTitle((left + right) / 2, top, env.defs) : null;
  if (heading) {
    body += heading.markup;
    left = Math.min(left, heading.box[0]);
    top = heading.box[1];
    right = Math.max(right, heading.box[2]);
  }
  const x = Math.floor(left - PADDING);
  const y = Math.floor(top - PADDING);
  const width = Math.ceil(right + PADDING) - x;
  const height = Math.ceil(bottom + PADDING) - y;

  const canvasPaint = toPaint(getComputedStyle(flow).backgroundColor) ?? { hex: '#ffffff', alpha: 1 };
  const dotPaint = toPaint(getComputedStyle(flow).getPropertyValue('--pmd-grid-dot').trim());
  if (dotPaint) {
    env.defs.push(
      tag(
        'pattern',
        { id: 'grid', width: DOT_GAP, height: DOT_GAP, patternUnits: 'userSpaceOnUse' },
        tag('circle', { cx: 1, cy: 1, r: 0.6, ...fillOf(dotPaint) }),
      ),
    );
  }
  const area = { x, y, width, height };
  const text =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${x} ${y} ${width} ${height}">` +
    tag('title', {}, escapeXml(title)) +
    tag('defs', {}, env.defs.join('')) +
    tag('rect', { ...area, ...fillOf(canvasPaint) }) +
    (dotPaint ? tag('rect', { ...area, fill: 'url(#grid)' }) : '') +
    body +
    '</svg>';
  return { text, width, height };
}
