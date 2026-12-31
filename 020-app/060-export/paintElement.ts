/**
 * Walks the HTML elements of the diagram and paints them in the order that CSS uses.
 *
 * Invariant: the walk only reads the page. It never changes an element, a class, or the view.
 */
import { paintBox } from './paintBox';
import { compose, growBounds, toUnits } from './paintContext';
import type { Box, Layer, PaintEnv, StackingContext } from './paintContext';
import { DIMMED_BELOW, paintSvg } from './paintSvg';
import { paintText } from './paintText';
import { tag } from './svgMarkup';

/** React Flow raises a selected card by this many levels. The export keeps the drawn order. */
const SELECTION_LIFT = 1000;

const clipped = (markup: string, clip: string | null) => (clip ? `<g clip-path="url(#${clip})">${markup}</g>` : markup);

/** Position of an element. A spinning element keeps its size before rotation. */
function elementBox(element: HTMLElement, style: CSSStyleDeclaration, env: PaintEnv): Box {
  const box = toUnits(element.getBoundingClientRect(), env);
  if (style.animationName === 'none' || !element.offsetWidth) return box;
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  return { x: cx - element.offsetWidth / 2, y: cy - element.offsetHeight / 2, w: element.offsetWidth, h: element.offsetHeight };
}

/**
 * Adds a clip for a rounded or overflowing frame.
 *
 * @returns The id to clip the children with.
 */
function addClip(element: HTMLElement, style: CSSStyleDeclaration, outer: string | null, env: PaintEnv): string {
  const box = elementBox(element, style, env);
  const left = parseFloat(style.borderLeftWidth);
  const top = parseFloat(style.borderTopWidth);
  const frame = [
    box.x + left,
    box.y + top,
    box.w - left - parseFloat(style.borderRightWidth),
    box.h - top - parseFloat(style.borderBottomWidth),
  ];
  // Inkscape ignores a clip nested inside a clip, so an equal inner frame reuses the outer one.
  if (outer && env.frames.get(outer)?.every((v, i) => Math.abs(v - frame[i]) < 2)) return outer;
  const id = `clip${env.nextId++}`;
  env.frames.set(id, frame);
  env.defs.push(
    tag(
      'clipPath',
      { id, 'clip-path': outer ? `url(#${outer})` : undefined },
      tag('rect', {
        x: frame[0],
        y: frame[1],
        width: Math.max(0, frame[2]),
        height: Math.max(0, frame[3]),
        rx: Math.max(0, Math.min(parseFloat(style.borderTopLeftRadius), box.h / 2) - left),
      }),
    ),
  );
  return id;
}

/**
 * Paints an element and everything inside it.
 *
 * @param element - Element of the diagram or of the slide title.
 * @param context - Stacking context that receives the markup.
 * @param clip - Id of the surrounding clip, or `null`.
 */
export function paintElement(element: Element, context: StackingContext, env: PaintEnv, clip: string | null): void {
  const style = getComputedStyle(element);
  if (style.display === 'none') return;
  // Buttons that open another diagram do nothing in a picture.
  if (element.hasAttribute('data-pmd-diagram-link')) return;

  // The viewer dims with inline opacity. A slide drops faded elements; Overview undoes hover.
  const declared = (element as HTMLElement).style?.opacity;
  const inline = declared ? Number(declared) : 1;
  if (env.isSlide && (element.hasAttribute('inert') || (inline > 0 && inline < DIMMED_BELOW))) return;
  if (inline === 0) return;
  const opacity = inline < 1 ? 1 : Number(style.opacity);
  if (opacity === 0) return;

  if (element instanceof SVGSVGElement) {
    const out: string[] = [];
    for (const child of element.children) paintSvg(child as SVGElement, out, env);
    const z = style.zIndex === 'auto' ? 0 : Number(style.zIndex);
    if (out.length) context.layers.push({ z, text: clipped(out.join(''), clip) });
    return;
  }
  const html = element as HTMLElement;
  // Text for screen readers only is squeezed into a box of 1 pixel.
  if (html.offsetWidth <= 1 && html.offsetHeight <= 1 && style.overflow === 'hidden') return;

  const isPositioned = style.position !== 'static';
  const hasLevel = style.zIndex !== 'auto';
  const startsContext = (isPositioned && hasLevel) || opacity < 1 || style.transform !== 'none';
  let target = context;
  let layer: Layer | null = null;
  if (startsContext) {
    target = { flow: [], layers: [] };
    const lift = html.matches('.react-flow__node.selected') ? SELECTION_LIFT : 0;
    layer = { z: hasLevel ? Number(style.zIndex) - lift : 0, text: '' };
    context.layers.push(layer);
  } else if (isPositioned) {
    const flow: string[] = [];
    context.layers.push({ z: 0, text: '', flow });
    target = { flow, layers: context.layers };
  }

  const isVisible = style.visibility !== 'hidden';
  if (isVisible) {
    const box = elementBox(html, style, env);
    const markup = paintBox(style, box);
    if (markup) {
      target.flow.push(clipped(markup, clip));
      growBounds(env, box);
    }
  }
  // Clip only where it changes the picture: rounded frames and real overflow.
  const needsClip =
    style.overflow !== 'visible' &&
    (parseFloat(style.borderTopLeftRadius) > 0 ||
      html.scrollWidth > html.clientWidth ||
      html.scrollHeight > html.clientHeight);
  const childClip = needsClip ? addClip(html, style, clip, env) : clip;

  for (const node of element.childNodes) {
    if (node.nodeType === Node.ELEMENT_NODE) paintElement(node as Element, target, env, childClip);
    else if (node.nodeType === Node.TEXT_NODE && isVisible) {
      const markup = paintText(node, element, style, env);
      if (markup) target.flow.push(clipped(markup, childClip));
    }
  }

  if (layer) {
    let inner = compose(target);
    if (opacity < 1 && inner) inner = tag('g', { opacity }, inner);
    // One group per card or group box, so a drawing tool moves it as a whole.
    const cardId = html.classList.contains('react-flow__node') ? html.dataset.id : undefined;
    layer.text = cardId && inner ? tag('g', { 'data-card': cardId }, inner) : inner;
  }
}
