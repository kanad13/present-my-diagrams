/**
 * Creator credit read from `package.json` for builds, layout, and tests.
 *
 * Architectural Purpose:
 *   Gives the HTML metadata, the info popup, and the diagram files one source,
 *   so they always show the same credit.
 *
 * Approach & Invariants:
 *   `MADE_WITH` credits the tool, never the author of a diagram. It must equal
 *   the `madeWith` constant in `030-diagrams/010-schema.json`; a unit test
 *   fails when the two differ.
 */
import fs from 'node:fs';

const pkg = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

/** Credit stamped into diagram JSON files. */
export const MADE_WITH = Object.freeze({
  tool: 'PresentMyDiagrams',
  creator: pkg.author.name,
  website: pkg.homepage,
  repository: pkg.repository.url.replace(/^git\+/, '').replace(/\.git$/, ''),
});

/** Tool version, license, and creator website shown beside the credit in the viewer and site. */
export const TOOL_VERSION = pkg.version;
export const TOOL_LICENSE = pkg.license;
export const TOOL_AUTHOR_URL = pkg.author.url;

/**
 * Returns a copy of a diagram with the current tool credit near the top of the file.
 *
 * @param {object} doc Parsed diagram document.
 * @returns {object} Diagram whose `madeWith` field follows `id`.
 */
export function stampCredit(doc) {
  const { id, madeWith: _replaced, ...rest } = doc;
  return { id, madeWith: { ...MADE_WITH }, ...rest };
}
