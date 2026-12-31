/**
 * Copies the SVG parts of the page: lines, arrowheads, icons, and line labels.
 *
 * Each shape keeps only its geometry and computed paint. No attribute of the page passes through
 * unread, so links, handlers, and styles stay behind.
 */
import { growBounds, toUnits } from './paintContext';
import type { PaintEnv } from './paintContext';
import { canPinWidth, escapeXml, fontStack, tag, toPaint } from './svgMarkup';
import type { Attributes } from './svgMarkup';

/** Slide View fades other elements to 0.22, so anything below this is not part of the slide. */
export const DIMMED_BELOW = 0.25;

const GEOMETRY: Record<string, string[]> = {
  path: ['d'],
  rect: ['x', 'y', 'width', 'height', 'rx', 'ry'],
  circle: ['cx', 'cy', 'r'],
  ellipse: ['cx', 'cy', 'rx', 'ry'],
  line: ['x1', 'y1', 'x2', 'y2'],
  polyline: ['points'],
  polygon: ['points'],
  text: ['x', 'y', 'dx', 'dy'],
  tspan: ['x', 'y', 'dx', 'dy'],
};

const geometryOf = (element: Element): Attributes =>
  Object.fromEntries(
    (GEOMETRY[element.localName] ?? []).map((name) => [name, element.getAttribute(name) ?? undefined]),
  );

/**
 * Reads the computed paint of a shape.
 *
 * @param keepFillOpacity - False for a shape that the viewer softens on hover.
 */
function paintOf(element: SVGElement, style: CSSStyleDeclaration, keepFillOpacity: boolean): Attributes {
  const fill = toPaint(style.fill);
  const line = toPaint(style.stroke);
  const fillAlpha = (fill?.alpha ?? 1) * (keepFillOpacity ? Number(style.fillOpacity) : 1);
  const strokeAlpha = (line?.alpha ?? 1) * Number(style.strokeOpacity);
  // The viewer draws a selected or focused line thicker. Export the width of the diagram.
  const isMarked = element.closest('.selected, :focus-visible') && element.style.strokeWidth;
  return {
    fill: fill ? fill.hex : 'none',
    'fill-opacity': fill && fillAlpha < 1 ? fillAlpha : undefined,
    stroke: line && strokeAlpha > 0 ? line.hex : undefined,
    'stroke-opacity': line && strokeAlpha < 1 ? strokeAlpha : undefined,
    'stroke-width': line ? parseFloat(isMarked ? element.style.strokeWidth : style.strokeWidth) : undefined,
    'stroke-dasharray': style.strokeDasharray === 'none' ? undefined : style.strokeDasharray.replace(/px/g, ''),
    'stroke-linecap': style.strokeLinecap === 'butt' ? undefined : style.strokeLinecap,
    'stroke-linejoin': style.strokeLinejoin === 'miter' ? undefined : style.strokeLinejoin,
  };
}

/** Copies an arrowhead under a plain id, because the ids on the page hold quotes and spaces. */
function copyMarker(sourceId: string, env: PaintEnv): string | null {
  const known = env.markers.get(sourceId);
  if (known) return known;
  const source = document.getElementById(sourceId);
  if (!source) return null;
  const id = `arrow${env.markers.size}`;
  env.markers.set(sourceId, id);
  const body = [...source.querySelectorAll<SVGElement>('path, polyline, polygon, circle, rect, line')]
    .map((shape) =>
      tag(shape.localName, { ...geometryOf(shape), ...paintOf(shape, getComputedStyle(shape), true) }),
    )
    .join('');
  const copy: Attributes = { id };
  for (const name of ['markerWidth', 'markerHeight', 'viewBox', 'refX', 'refY', 'orient', 'markerUnits']) {
    copy[name] = source.getAttribute(name) ?? undefined;
  }
  env.defs.push(tag('marker', copy, body));
  return id;
}

/**
 * Paints one SVG element and its children into `out`.
 *
 * @param element - Element on the page.
 * @param out - Markup list of the surrounding layer.
 */
export function paintSvg(element: SVGElement, out: string[], env: PaintEnv): void {
  const name = element.localName;
  if (name === 'defs' || name === 'marker' || name === 'title') return;
  // A still picture has no moving dot.
  if (element.querySelector(':scope > animateMotion')) return;
  // The wide invisible path that makes a line easy to click.
  if (element.classList.contains('react-flow__edge-interaction')) return;
  const style = getComputedStyle(element);
  if (style.display === 'none' || style.visibility === 'hidden') return;
  if (env.isSlide && element.classList.contains('react-flow__edge')) {
    const path = element.querySelector('.react-flow__edge-path');
    if (path && Number(getComputedStyle(path).opacity) < DIMMED_BELOW) return;
  }

  if (name === 'g' || name === 'svg' || name === 'a') {
    for (const child of element.children) paintSvg(child as SVGElement, out, env);
    return;
  }
  if (!GEOMETRY[name]) return;

  const shape = element as SVGGraphicsElement;
  const ctm = shape.getScreenCTM();
  if (!ctm) return;
  const matrix = [
    ctm.a / env.scale,
    ctm.b / env.scale,
    ctm.c / env.scale,
    ctm.d / env.scale,
    (ctm.e - env.origin.left) / env.scale,
    (ctm.f - env.origin.top) / env.scale,
  ].map((v) => Math.round(v * 1000) / 1000);
  const transform = matrix.join(' ') === '1 0 0 1 0 0' ? undefined : `matrix(${matrix.join(' ')})`;
  // Overview softens lines on hover with an inline value between 0 and 1. Export them unsoftened.
  const inline = element.style.opacity ? Number(element.style.opacity) : 1;
  const opacity = inline > 0 && inline < 1 ? 1 : Number(style.opacity);
  if (opacity === 0) return;
  const look = paintOf(element, style, !element.style.fillOpacity || env.isSlide);
  const common = { ...geometryOf(element), transform, opacity: opacity < 1 ? opacity : undefined };

  if (name === 'text') {
    const body = [...element.childNodes]
      .map((child) =>
        child.nodeType === Node.TEXT_NODE
          ? escapeXml(child.nodeValue ?? '')
          : tag('tspan', geometryOf(child as Element), escapeXml(child.textContent ?? '')),
      )
      .join('');
    out.push(
      tag(
        'text',
        {
          ...common,
          ...look,
          'font-family': fontStack(style.fontFamily),
          'font-size': parseFloat(style.fontSize),
          'font-weight': style.fontWeight,
          'text-anchor': style.textAnchor === 'start' ? undefined : style.textAnchor,
          ...(canPinWidth(element.textContent ?? '')
            ? { textLength: (element as SVGTextElement).getComputedTextLength(), lengthAdjust: 'spacingAndGlyphs' }
            : {}),
        },
        body,
      ),
    );
  } else {
    const markers: Attributes = {};
    for (const [property, attribute] of [
      ['markerStart', 'marker-start'],
      ['markerEnd', 'marker-end'],
    ] as const) {
      const url = style[property]?.match(/^url\("?(.*?)"?\)$/)?.[1];
      const id = url && copyMarker(decodeURIComponent(url.slice(url.indexOf('#') + 1)), env);
      if (id) markers[attribute] = `url(#${id})`;
    }
    out.push(tag(name, { ...common, ...look, ...markers }));
  }
  const box = toUnits(element.getBoundingClientRect(), env);
  if (box.w || box.h) growBounds(env, box);
}
