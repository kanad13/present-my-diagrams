/** Writes page text as SVG text, one element for each line that the browser shows. */
import { growBounds, toUnits } from './paintContext';
import type { PaintEnv } from './paintContext';
import { canPinWidth, escapeXml, fillOf, fontStack, pen, tag, toPaint } from './svgMarkup';

const segmenter = new Intl.Segmenter();

interface Piece {
  segment: string;
  rect: DOMRect;
}

/** Splits a text node into characters and groups them into the lines that the browser wrapped. */
function readLines(node: Node, value: string, lineHeight: number) {
  const range = document.createRange();
  const lines: { middle: number; pieces: Piece[] }[] = [];
  for (const { segment, index } of segmenter.segment(value)) {
    range.setStart(node, index);
    range.setEnd(node, index + segment.length);
    const rect = [...range.getClientRects()].find((r) => r.width > 0);
    if (!rect) continue;
    const middle = rect.top + rect.height / 2;
    const last = lines[lines.length - 1];
    if (last && Math.abs(middle - last.middle) < lineHeight) last.pieces.push({ segment, rect });
    else lines.push({ middle, pieces: [{ segment, rect }] });
  }
  return lines;
}

/**
 * Paints one text node at the position and width that the browser chose.
 *
 * @param node - Text node.
 * @param parent - Element that holds it, for clipping and the ellipsis.
 * @param style - Computed style of the parent.
 * @returns SVG `<text>` elements.
 */
export function paintText(node: Node, parent: Element, style: CSSStyleDeclaration, env: PaintEnv): string {
  const value = node.nodeValue ?? '';
  const paint = toPaint(style.color);
  if (!value.trim() || !paint) return '';
  const size = parseFloat(style.fontSize);
  const lines = readLines(node, value, (size * env.scale) / 2);

  const isCut = style.textOverflow === 'ellipsis' && parent.scrollWidth > parent.clientWidth;
  pen.font = `${style.fontStyle} ${style.fontWeight} ${size}px ${style.fontFamily}`;
  const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } = pen.measureText('Hg');

  return lines
    .map((line) => {
      let kept = line.pieces;
      const suffix = isCut ? '…' : '';
      const suffixWidth = isCut ? pen.measureText(suffix).width * env.scale : 0;
      if (isCut) {
        const limit = parent.getBoundingClientRect().right - parseFloat(style.paddingRight) * env.scale;
        kept = kept.filter((piece) => piece.rect.right <= limit - suffixWidth);
      }
      let text = kept
        .map((piece) => piece.segment)
        .join('')
        .replace(/\s+/g, ' ')
        .trim();
      const inked = kept.filter((piece) => piece.segment.trim());
      if (!inked.length) return '';
      if (style.textTransform === 'uppercase') text = text.toUpperCase();
      text += suffix;
      const left = Math.min(...inked.map((piece) => piece.rect.left));
      const right = Math.max(...inked.map((piece) => piece.rect.right)) + suffixWidth;
      const box = toUnits({ left, top: line.middle, width: right - left, height: 0 }, env);
      growBounds(env, { x: box.x, y: box.y - size / 2, w: box.w, h: size });
      return tag(
        'text',
        {
          x: box.x,
          y: box.y + (ascent - descent) / 2,
          'font-family': fontStack(style.fontFamily),
          'font-size': size,
          'font-weight': style.fontWeight,
          'font-style': style.fontStyle === 'normal' ? undefined : style.fontStyle,
          'letter-spacing': style.letterSpacing === 'normal' ? undefined : parseFloat(style.letterSpacing),
          ...(canPinWidth(text) ? { textLength: box.w, lengthAdjust: 'spacingAndGlyphs' } : {}),
          ...fillOf(paint),
        },
        escapeXml(text),
      );
    })
    .join('');
}
