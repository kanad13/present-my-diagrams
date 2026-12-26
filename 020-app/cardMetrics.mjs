/**
 * Card measurements shared by the viewer and the offline layout script.
 *
 * Architectural Purpose:
 *   The layout script reserves space, and the viewer draws into it. Both read the
 *   numbers here, so a port label never covers text because one side changed.
 *
 * Approach & Invariants:
 *   Plain JavaScript, because Node.js runs the layout script without a build step.
 *   Widths are estimates for the system fonts, rounded up slightly. The visual
 *   check fails when real text does not fit.
 */

const PILL_CHAR_PX = 7.2;
const PILL_FRAME_PX = 30; // Border inset, pill padding, and the gap to the text.
const APPENDIX_CHAR_PX = 6.6;
const APPENDIX_FRAME_PX = 22; // Pill padding and the gap to the card.
const APPENDIX_HEIGHT_PX = 34;

/** How far the link button hangs below the bottom border of its card. */
export const LINK_OVERHANG_PX = 14;

/** Chinese, Japanese, Korean, and emoji characters, which take about two columns. */
const WIDE_CHAR_RE = /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\u{1f300}-\u{1faff}\p{Emoji_Presentation}]/u;

/**
 * Counts the columns that a text takes.
 *
 * @param {string | undefined} text Text to measure.
 * @returns {number} Number of narrow-character columns.
 */
export function countColumns(text) {
  return [...(text ?? '')].reduce((sum, char) => sum + (WIDE_CHAR_RE.test(char) ? 2 : 1), 0);
}

/**
 * Reports the space that port labels need on each side of a card.
 *
 * @param {{ kind?: string, position: string, label?: string }[] | undefined} handles Ports of the card.
 * @returns {{ left: number, right: number, top: number, bottom: number }} Pixels, `0` on a side without labels.
 */
export function getPillPadding(handles) {
  const pad = { left: 0, right: 0, top: 0, bottom: 0 };
  for (const handle of handles ?? []) {
    if (handle.kind !== 'labeled' && handle.kind !== 'button') continue;
    if (handle.position === 'top') pad.top = 14;
    else if (handle.position === 'bottom') pad.bottom = 20;
    else {
      const side = handle.position === 'left' ? 'left' : 'right';
      const width = Math.round(countColumns(handle.label ?? '+') * PILL_CHAR_PX + PILL_FRAME_PX);
      pad[side] = Math.max(pad[side], 56, width);
    }
  }
  return pad;
}

/**
 * Finds the width that keeps labels apart when several share the top or bottom edge.
 *
 * @param {{ kind?: string, position: string, label?: string }[] | undefined} handles Ports of the card.
 * @returns {number} Minimum card width in pixels.
 */
export function getPillRowWidth(handles) {
  return Math.max(
    ...['top', 'bottom'].map((side) => {
      const row = (handles ?? []).filter((handle) => handle.position === side);
      const widest = Math.max(
        0,
        ...row
          .filter((handle) => handle.kind === 'labeled' || handle.kind === 'button')
          .map((handle) => countColumns(handle.label ?? '+') * PILL_CHAR_PX + 18)
      );
      // Ports divide the edge into equal parts, so the widest label sets the size of every part.
      return Math.ceil(widest * (row.length + 1) * (row.length > 1 ? 1 : 0.5));
    })
  );
}

/**
 * Reports the space that an outside note needs around its card.
 *
 * @param {{ appendix?: { position: string, text: string }, opensDiagram?: string }} node Node with an optional note.
 * @param {number} cardWidth Card width in pixels; a longer note also needs room on both sides.
 * @returns {{ left: number, right: number, top: number, bottom: number }} Pixels to keep free.
 */
export function getAppendixSpace(node, cardWidth) {
  const space = { left: 0, right: 0, top: 0, bottom: 0 };
  if (!node.appendix?.text) return space;
  const width = Math.ceil(countColumns(node.appendix.text) * APPENDIX_CHAR_PX + APPENDIX_FRAME_PX);
  const { position } = node.appendix;
  if (position === 'left' || position === 'right') {
    space[position] = width;
  } else {
    const overhang = Math.max(0, Math.ceil((width - cardWidth) / 2));
    space[position === 'top' ? 'top' : 'bottom'] = APPENDIX_HEIGHT_PX;
    // The viewer draws a bottom note below the link button.
    if (position === 'bottom' && node.opensDiagram) space.bottom += LINK_OVERHANG_PX;
    space.left = overhang;
    space.right = overhang;
  }
  return space;
}
