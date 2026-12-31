/**
 * Writes SVG markup for the picture export.
 *
 * Invariant: every attribute value and every piece of diagram text passes through `escapeXml`, so
 * text from a diagram file can never become an element, an attribute, or a script.
 */

/** Rounds to 0.01 of a unit, which no screen shows and which keeps files small. */
export const num = (value: number) => Math.round(value * 100) / 100;

// XML 1.0 forbids control characters and lone surrogates, even when escaped.
// eslint-disable-next-line no-control-regex
const FORBIDDEN_IN_XML = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]|\p{Surrogate}/gu;

/**
 * Makes a string safe as XML text or as an attribute value.
 *
 * @param text - Any string, including hostile diagram text.
 * @returns The string with markup characters as numeric entities and forbidden characters replaced.
 */
export const escapeXml = (text: string) =>
  text.replace(FORBIDDEN_IN_XML, '\uFFFD').replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

export type Attributes = Record<string, string | number | null | undefined>;

/**
 * Builds one element. Empty attributes are left out.
 *
 * @param name - Element name, always a constant of the export code.
 * @param attributes - Values to escape.
 * @param body - Markup that is already safe. Without it, the element closes itself.
 * @returns The element as a string.
 */
export function tag(name: string, attributes: Attributes, body?: string): string {
  const list = Object.entries(attributes)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => ` ${key}="${typeof value === 'number' ? num(value) : escapeXml(value as string)}"`)
    .join('');
  return body === undefined ? `<${name}${list}/>` : `<${name}${list}>${body}</${name}>`;
}

export interface Paint {
  hex: string;
  alpha: number;
}

const canvas = document.createElement('canvas');
canvas.width = canvas.height = 1;
/** A 1 by 1 canvas that resolves colors and measures text. */
export const pen = canvas.getContext('2d', { willReadFrequently: true })!;
const paintCache = new Map<string, Paint | null>();

/**
 * Turns any CSS color, such as `oklch()`, into hex plus opacity, which drawing tools read.
 *
 * @param css - Computed color value.
 * @returns The paint, or `null` when nothing would show.
 */
export function toPaint(css: string): Paint | null {
  if (!css || css === 'none' || css === 'transparent') return null;
  const cached = paintCache.get(css);
  if (cached !== undefined) return cached;
  let alpha = 1;
  let opaque = css;
  const slash = css.match(/\/\s*([\d.]+)(%?)\s*\)$/);
  const legacy = css.match(/^rgba\(([^,]+,[^,]+,[^,]+),\s*([\d.]+)\)$/);
  if (slash) {
    alpha = Number(slash[1]) / (slash[2] ? 100 : 1);
    opaque = `${css.slice(0, slash.index)})`;
  } else if (legacy) {
    alpha = Number(legacy[2]);
    opaque = `rgb(${legacy[1]})`;
  }
  // The canvas keeps the previous color when it cannot read one, so start from black.
  pen.clearRect(0, 0, 1, 1);
  pen.fillStyle = '#000';
  pen.fillStyle = opaque;
  pen.fillRect(0, 0, 1, 1);
  const [r, g, b] = pen.getImageData(0, 0, 1, 1).data;
  const hex = `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  const paint = alpha > 0 ? { hex, alpha } : null;
  paintCache.set(css, paint);
  return paint;
}

export const fillOf = (paint: Paint | null): Attributes =>
  paint ? { fill: paint.hex, 'fill-opacity': paint.alpha < 1 ? paint.alpha : undefined } : { fill: 'none' };

export const strokeOf = (paint: Paint | null, width: number): Attributes =>
  paint
    ? { stroke: paint.hex, 'stroke-opacity': paint.alpha < 1 ? paint.alpha : undefined, 'stroke-width': width }
    : {};

/** Font list that ends with real fonts, because drawing tools do not know CSS system keywords. */
export const fontStack = (family: string) =>
  /mono/i.test(family)
    ? `${family}, Menlo, Consolas, Helvetica, monospace`
    : `${family}, Helvetica, Arial, sans-serif`;

/**
 * Tells whether to pin the width of a text. Pinning keeps lines inside cards when another computer
 * has other fonts, but drawing tools break Arabic, Asian scripts, and emoji with a pinned width.
 */
export const canPinWidth = (text: string) => /^[\x20-\x7E\u00A0-\u024F\u0370-\u052F\u2010-\u2027]*$/.test(text);
