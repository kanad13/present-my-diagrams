/**
 * Page addresses that name a diagram, view, slide, and reveal step.
 *
 * Architectural Purpose:
 *   Lets the browser's own history power drill-down: opening a linked diagram
 *   adds a history entry, and Back returns to the exact slide and step. The same
 *   address reopens a position after a reload or when someone shares it.
 *
 * Approach & Invariants:
 *   Uses only the `#` part of the address, because `file://` pages cannot change
 *   the path. Addresses use one-based numbers, such as
 *   `#/110-presentation-slide-layouts/slide/3/step/2`. An unknown diagram returns
 *   `null`. An unreadable ending opens the named diagram, and out-of-range numbers
 *   clamp, so an old link still opens something. The history entry also stores the
 *   deck position, because an Overview address does not contain it.
 */
import type { DiagramDocument } from './types';
import { clampPosition } from './slideNavigation';
import type { DeckPosition } from './slideNavigation';

export type ViewMode = 'overview' | 'slides';

export interface ViewerLocation {
  diagramId: string;
  viewMode: ViewMode;
  position: DeckPosition;
}

interface HistoryEntry {
  returnTo?: string | null;
  position?: DeckPosition;
}

const DIAGRAM_RE = /^#\/([^/]+)(\/.*)?$/;
const VIEW_RE = /^\/(?:(overview)|slide\/(\d+)(?:\/step\/(\d+))?)\/?$/;

const readEntry = () => window.history.state as HistoryEntry | null;

/**
 * Builds the location where a diagram opens by default.
 *
 * @param doc - Diagram to open.
 * @returns First slide for a deck that starts in Slide View, otherwise Overview.
 */
export function getDefaultLocation(doc: DiagramDocument): ViewerLocation {
  return {
    diagramId: doc.id,
    viewMode: doc.initialView === 'slides' && doc.slides?.length ? 'slides' : 'overview',
    position: { slide: 0, step: 0 },
  };
}

/**
 * Reads a location from the `#` part of an address.
 *
 * @param hash - Value of `window.location.hash`.
 * @param docs - Bundled diagrams.
 * @returns Valid location, or `null` when the address names no bundled diagram.
 */
export function parseLocation(hash: string, docs: DiagramDocument[]): ViewerLocation | null {
  const [, diagramId, rest] = DIAGRAM_RE.exec(hash) ?? [];
  const doc = docs.find((d) => d.id === diagramId);
  if (!doc) return null;
  const fallback = getDefaultLocation(doc);
  const [, overview, slide, step] = VIEW_RE.exec(rest ?? '') ?? [];
  if (overview) return { ...fallback, viewMode: 'overview' };
  if (!slide || !doc.slides?.length) return fallback;
  return {
    diagramId: doc.id,
    viewMode: 'slides',
    position: clampPosition(doc.slides, { slide: Number(slide) - 1, step: Number(step ?? 1) - 1 }),
  };
}

/**
 * Formats a location as the `#` part of an address.
 *
 * @param location - Diagram, view, and deck position.
 * @returns Address that {@link parseLocation} reads back. An Overview address omits the deck position.
 */
export function formatLocation({ diagramId, viewMode, position }: ViewerLocation): string {
  if (viewMode === 'overview') return `#/${diagramId}/overview`;
  const step = position.step > 0 ? `/step/${position.step + 1}` : '';
  return `#/${diagramId}/slide/${position.slide + 1}${step}`;
}

/**
 * Writes an address to the browser history.
 *
 * Browsers can refuse history writes, for example after many writes in a short
 * time. Navigation inside the viewer must keep working then, so errors are ignored.
 *
 * @param mode - `push` for a new diagram or `replace` for a move inside one.
 * @param location - Location to record.
 * @param returnTo - Diagram to offer in the Back button; `undefined` keeps the current one.
 */
export function writeLocation(
  mode: 'push' | 'replace',
  location: ViewerLocation,
  returnTo?: string | null
): void {
  const state: HistoryEntry = {
    returnTo: returnTo === undefined ? readReturnTo() : returnTo,
    position: location.position,
  };
  try {
    window.history[mode === 'push' ? 'pushState' : 'replaceState'](state, '', formatLocation(location));
  } catch {
    // The address stays stale, but the viewer already shows the right position.
  }
}

/**
 * Reads which diagram opened the current one through a link.
 *
 * @returns Diagram ID, or `null` when the viewer did not follow a link.
 */
export function readReturnTo(): string | null {
  return readEntry()?.returnTo ?? null;
}

/**
 * Reads the location that the browser currently shows.
 *
 * @param docs - Bundled diagrams.
 * @returns Requested location, or `null` when the address names no bundled diagram.
 */
export function readLocation(docs: DiagramDocument[]): ViewerLocation | null {
  const location = parseLocation(window.location.hash, docs);
  const slides = docs.find((doc) => doc.id === location?.diagramId)?.slides;
  const stored = readEntry()?.position;
  if (location?.viewMode !== 'overview' || !slides?.length || !stored) return location;
  return { ...location, position: clampPosition(slides, stored) };
}
