/**
 * State that the painters share while they walk the page, and the paint order of CSS.
 *
 * Coordinates: painters convert screen pixels to the units of the diagram, so the zoom level and
 * the position of the view never change an exported file.
 */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PaintEnv {
  /** Screen pixels per unit. */
  scale: number;
  /** Screen rectangle of the point (0, 0). */
  origin: { left: number; top: number };
  /** Slide View drops faded elements. */
  isSlide: boolean;
  defs: string[];
  /** Arrowheads already copied, by the id on the page. */
  markers: Map<string, string>;
  /** Clip frames already written, by id. */
  frames: Map<string, number[]>;
  /** Smallest rectangle that holds everything painted: left, top, right, bottom. */
  bounds: [number, number, number, number];
  nextId: number;
}

/** Positioned children of one CSS stacking context, painted below or above its own content. */
export interface Layer {
  z: number;
  /** Content of a finished stacking context. */
  text: string;
  /** Content of a positioned element that does not start a context of its own. */
  flow?: string[];
}

export interface StackingContext {
  flow: string[];
  layers: Layer[];
}

export const createEnv = (scale: number, origin: PaintEnv['origin'], isSlide: boolean): PaintEnv => ({
  scale,
  origin,
  isSlide,
  defs: [],
  markers: new Map(),
  frames: new Map(),
  bounds: [Infinity, Infinity, -Infinity, -Infinity],
  nextId: 0,
});

/** Orders one stacking context the way CSS paints it. Equal levels keep the order of the page. */
export function compose(context: StackingContext): string {
  const textOf = (layer: Layer) => (layer.flow ? layer.flow.join('') : layer.text);
  const layers = [...context.layers].sort((a, b) => a.z - b.z);
  const below = layers.filter((layer) => layer.z < 0).map(textOf);
  const above = layers.filter((layer) => layer.z >= 0).map(textOf);
  return [...below, ...context.flow, ...above].join('');
}

export function growBounds(env: PaintEnv, box: Box) {
  const b = env.bounds;
  b[0] = Math.min(b[0], box.x);
  b[1] = Math.min(b[1], box.y);
  b[2] = Math.max(b[2], box.x + box.w);
  b[3] = Math.max(b[3], box.y + box.h);
}

export const toUnits = (
  rect: { left: number; top: number; width: number; height: number },
  env: PaintEnv,
): Box => ({
  x: (rect.left - env.origin.left) / env.scale,
  y: (rect.top - env.origin.top) / env.scale,
  w: rect.width / env.scale,
  h: rect.height / env.scale,
});
