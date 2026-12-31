/** Draws the background, soft shadow, and border of one page element. */
import type { Box } from './paintContext';
import { fillOf, num, strokeOf, tag, toPaint } from './svgMarkup';

/**
 * Approximates each soft shadow with one flat rectangle, because drawing tools render blur filters
 * unevenly. Rings and inset shadows show selection or focus, so they stay out.
 */
function paintShadow(css: string, { x, y, w, h }: Box, radius: number): string {
  if (!css || css === 'none') return '';
  return css
    .split(/,(?![^(]*\))/)
    .map((part) => {
      const match = part.trim().match(/^(.*?\))\s+(.*)$/);
      if (!match || part.includes('inset')) return '';
      const [dx, dy, blur = 0, spread = 0] = match[2].split(/\s+/).map(parseFloat);
      const paint = toPaint(match[1]);
      if (!paint || (!blur && !dx && !dy)) return '';
      // A third of the blur and half the strength look closest to the browser's gradient.
      const grow = Math.max(0, spread + blur / 3);
      return tag('rect', {
        x: x + dx - grow,
        y: y + dy - grow,
        width: w + 2 * grow,
        height: h + 2 * grow,
        rx: radius + grow,
        ...fillOf({ hex: paint.hex, alpha: paint.alpha * 0.5 }),
      });
    })
    .join('');
}

/**
 * Paints the box of an element.
 *
 * @param style - Computed style of the element.
 * @param box - Position in diagram units.
 * @returns SVG markup, or an empty string for an invisible box.
 */
export function paintBox(style: CSSStyleDeclaration, box: Box): string {
  const { x, y, w, h } = box;
  if (w <= 0 || h <= 0) return '';
  const radius = Math.min(parseFloat(style.borderTopLeftRadius) || 0, w / 2, h / 2);
  const sides = (['Top', 'Right', 'Bottom', 'Left'] as const).map((side) => {
    const width = style[`border${side}Style`] === 'none' ? 0 : parseFloat(style[`border${side}Width`]);
    const paint = width ? toPaint(style[`border${side}Color`]) : null;
    return { width: paint ? width : 0, paint, dashed: style[`border${side}Style`] === 'dashed' };
  });
  const background = toPaint(style.backgroundColor);
  let out = '';

  if (background || sides.some((side) => side.width)) out += paintShadow(style.boxShadow, box, radius);
  if (background) out += tag('rect', { x, y, width: w, height: h, rx: radius || undefined, ...fillOf(background) });

  const [top, right, bottom, left] = sides;
  const isUniform = sides.every(
    (s) => s.width === top.width && s.paint?.hex === top.paint?.hex && s.paint?.alpha === top.paint?.alpha,
  );
  if (isUniform) {
    if (!top.width) return out;
    const inset = top.width / 2;
    return (
      out +
      tag('rect', {
        x: x + inset,
        y: y + inset,
        width: Math.max(0, w - top.width),
        height: Math.max(0, h - top.width),
        rx: radius ? Math.max(0, radius - inset) : undefined,
        fill: 'none',
        ...strokeOf(top.paint, top.width),
        'stroke-dasharray': top.dashed ? `${top.width * 3} ${top.width * 2}` : undefined,
      })
    );
  }
  if (radius >= Math.min(w, h) / 2 && right.width && top.width) {
    // A ring with one differently colored quarter is the spinner of a loading card.
    const r = Math.min(w, h) / 2 - right.width / 2;
    const cx = x + w / 2;
    const cy = y + h / 2;
    const d = r * Math.SQRT1_2;
    return (
      out +
      tag('circle', { cx, cy, r, fill: 'none', ...strokeOf(right.paint, right.width) }) +
      tag('path', {
        d: `M${num(cx - d)} ${num(cy - d)}A${num(r)} ${num(r)} 0 0 1 ${num(cx + d)} ${num(cy - d)}`,
        fill: 'none',
        ...strokeOf(top.paint, top.width),
      })
    );
  }
  const line = (side: (typeof sides)[number], x1: number, y1: number, x2: number, y2: number) =>
    side.width ? tag('line', { x1, y1, x2, y2, ...strokeOf(side.paint, side.width) }) : '';
  return (
    out +
    line(top, x, y + top.width / 2, x + w, y + top.width / 2) +
    line(bottom, x, y + h - bottom.width / 2, x + w, y + h - bottom.width / 2) +
    line(left, x + left.width / 2, y, x + left.width / 2, y + h) +
    line(right, x + w - right.width / 2, y, x + w - right.width / 2, y + h)
  );
}
