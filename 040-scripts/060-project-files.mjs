/**
 * Shared paths, diagram list, and build check for every script and test.
 *
 * Architectural Purpose:
 *   Keeps one definition of "which files are diagrams" and "is the build current",
 *   so the layout, the exporter, and the checks never disagree.
 *
 * Approach & Invariants:
 *   A repository checkout keeps diagrams in `030-diagrams/` and builds into
 *   `dist/`. The command line sets `PMD_WORKDIR` to a user's
 *   `presentmydiagrams/` folder, which holds diagrams, page, and PDF files together.
 *   Compares file times, because reading them is instant and needs no manifest. A
 *   copied or checked-out build can look stale; a new build always clears that.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TOOL_VERSION } from './040-credits.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const USER_DIR = process.env.PMD_WORKDIR ? path.resolve(process.env.PMD_WORKDIR) : undefined;
export const WORKDIR = USER_DIR ?? ROOT;
export const DIAGRAMS_DIR = USER_DIR ?? path.join(ROOT, '030-diagrams');
/** The logo. The viewer, the website, and the marketing pictures all draw this one file. */
export const BRAND_ICON = path.join(ROOT, '020-app', '050-brand-icon.svg');

export const DIST_HTML = USER_DIR ? path.join(USER_DIR, 'index.html') : path.join(ROOT, 'dist', 'index.html');
export const EXPORTS_DIR = USER_DIR ?? path.join(ROOT, 'exports');
// The command that starts new work. `@latest` keeps `npx` off an older installed copy.
export const USER_COMMAND = 'npx -y present-my-diagrams@latest';
/** The command for every follow-up. It names the running version, so a person who pinned one stays on it. */
export const RUNNING_COMMAND = `npx -y present-my-diagrams@${TOOL_VERSION}`;
/** The one sentence that starts every new user. The command line, the website, and the README share it. */
export const START_SENTENCE = `Run ${USER_COMMAND} and follow its instructions to draw how our checkout works.`;
/** How a reader of an error message recomputes positions. */
export const LAYOUT_HINT = USER_DIR ? 'run the build command again' : 'run npm run layout';
export const SCHEMA_FILE = '010-schema.json';

const BUILD_INPUTS = [
  '020-app',
  '030-diagrams',
  '040-scripts/040-credits.mjs',
  'index.html',
  'LICENSE',
  'package.json',
  'tsconfig.json',
  'vite.config.ts',
];

/**
 * Lists the diagrams in file order, which is also the order in the viewer.
 *
 * @param {string} [dir] Folder that holds the diagram JSON files.
 * @returns {string[]} Diagram IDs, such as `110-presentation-slide-layouts`.
 */
export function listDiagramIds(dir = DIAGRAMS_DIR) {
  return fs
    .readdirSync(dir)
    .filter((file) => file.endsWith('.json') && file !== SCHEMA_FILE)
    .map((file) => path.basename(file, '.json'))
    .sort();
}

/**
 * Reads one diagram.
 *
 * @param {string} id Diagram ID, such as `110-presentation-slide-layouts`.
 * @param {string} [dir] Folder that holds the diagram JSON files.
 * @returns {object} Parsed diagram.
 * @throws {Error} When the file is not valid JSON; the message names the file.
 */
export function readDiagram(id, dir = DIAGRAMS_DIR) {
  try {
    return JSON.parse(fs.readFileSync(path.join(dir, `${id}.json`), 'utf8'));
  } catch (err) {
    throw new Error(`${path.basename(dir)}/${id}.json: ${err.message}`);
  }
}

/**
 * Reads every diagram.
 *
 * @param {string} [dir] Folder that holds the diagram JSON files.
 * @returns {object[]} Parsed diagrams in file order.
 */
export function readDiagrams(dir = DIAGRAMS_DIR) {
  return listDiagramIds(dir).map((id) => readDiagram(id, dir));
}

/** Includes the time of each folder, which changes when a file is added or deleted. */
function newestTime(target) {
  const stat = fs.statSync(target);
  if (!stat.isDirectory()) return stat.mtimeMs;
  return Math.max(stat.mtimeMs, ...fs.readdirSync(target).map((name) => newestTime(path.join(target, name))));
}

/**
 * Stops a script that would read a missing or outdated viewer in a repository checkout.
 *
 * @param {string} [root] Repository root.
 * @throws {Error} When `dist/index.html` is missing or older than a file it is built from.
 */
export function assertFreshBuild(root = ROOT) {
  const html = path.join(root, 'dist', 'index.html');
  if (!fs.existsSync(html)) throw new Error('No dist/index.html. Run "npm run build" first.');
  const built = fs.statSync(html).mtimeMs;
  const newer = BUILD_INPUTS.filter((name) => newestTime(path.join(root, name)) > built);
  if (newer.length > 0) {
    throw new Error(`dist/index.html is older than ${newer.join(', ')}. Run "npm run build" first.`);
  }
}

/**
 * Checks freshness for this repository or for a user's diagram folder.
 *
 * A user's folder holds no viewer source, so only the diagram files count. The page
 * and the PDF files sit in the same folder and must not count as changes.
 *
 * @param {string} [workdir] Repository root, or a user's diagram folder.
 * @param {string} [packageRoot] Installed package or repository root.
 * @throws {Error} When the page is missing or older than its inputs.
 */
export function assertFreshBuildForWorkdir(workdir = WORKDIR, packageRoot = ROOT) {
  if (path.resolve(workdir) === path.resolve(packageRoot)) {
    assertFreshBuild(packageRoot);
    return;
  }
  const html = path.join(workdir, 'index.html');
  const rebuild = `Run "${RUNNING_COMMAND} build" first.`;
  if (!fs.existsSync(html)) throw new Error(`No ${html}. ${rebuild}`);
  const built = fs.statSync(html).mtimeMs;
  const changed = listDiagramIds(workdir).filter((id) => fs.statSync(path.join(workdir, `${id}.json`)).mtimeMs > built);
  if (changed.length > 0) throw new Error(`The page is older than ${changed.join(', ')}. ${rebuild}`);
}

/**
 * Tells whether Node.js started this module as a command.
 *
 * Resolves symbolic links, because `import.meta.url` always names the real file.
 *
 * @param {string} moduleUrl Value of `import.meta.url` in the calling module.
 * @returns {boolean} `false` when another module imported it.
 */
export function isCommand(moduleUrl) {
  return Boolean(process.argv[1]) && fs.realpathSync(process.argv[1]) === fileURLToPath(moduleUrl);
}
