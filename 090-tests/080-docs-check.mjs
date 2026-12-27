/**
 * Checks that the screenshots in the docs come from the current viewer.
 *
 * Architectural Purpose:
 *   A picture can go out of date while every link still works, so the structure check
 *   cannot find it. `050-navigation-verify.mjs` compares the words of the user guide
 *   with the running viewer.
 *
 * Approach & Invariants:
 *   Compares fingerprints of the sources with those that the capture script wrote. It
 *   compares no pixels, because fonts differ between systems. Every picture must come
 *   from the capture script, exist, and appear in a document that readers open.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { SHOTS, SOURCES_FILE, fingerprintSources, listSampleIds } from '../040-scripts/020-capture-doc-assets.mjs';
import { ROOT, isCommand } from '../040-scripts/060-project-files.mjs';
import { listLinks } from './010-structure-check.mjs';

const ASSETS = '010-docs/010-assets';
const READER_DOCS = ['README.md', '010-docs/030-user-guide.md'];
const FIX = 'Run "npm run build && npm run capture:docs", then look at each changed picture.';

/**
 * Checks the pictures of one repository tree.
 *
 * @param {string} [root] Repository root.
 * @returns {{ errors: string[], skipped: string | null }} Problems, and the reason when nothing was checked.
 */
export function runDocsCheck(root = ROOT) {
  const gone = listSampleIds().filter((id) => !fs.existsSync(path.join(root, '030-diagrams', `${id}.json`)));
  // Users may delete the samples, and the pictures cannot be taken again without them.
  if (gone.length > 0) return { errors: [], skipped: `bundled sample ${gone.join(', ')} is not here` };

  const errors = [];
  const present = fs.readdirSync(path.join(root, ASSETS));
  const wanted = SHOTS.map((shot) => shot.file);
  const shown = new Set(
    READER_DOCS.flatMap((doc) => listLinks(fs.readFileSync(path.join(root, doc), 'utf8')).map((link) => path.posix.basename(link)))
  );
  for (const file of wanted) {
    if (!present.includes(file)) errors.push(`${ASSETS}/${file} is missing. ${FIX}`);
    if (!shown.has(file)) errors.push(`${ASSETS}/${file} appears in neither ${READER_DOCS.join(' nor ')}. Show it, or remove it from SHOTS.`);
  }
  for (const file of present) {
    if (file.endsWith('.png') && !wanted.includes(file)) errors.push(`${ASSETS}/${file} has no entry in SHOTS of 040-scripts/020-capture-doc-assets.mjs. Add one, or delete the picture.`);
  }

  if (!present.includes(SOURCES_FILE)) return { errors: [...errors, `${ASSETS}/${SOURCES_FILE} is missing. ${FIX}`], skipped: null };
  const recorded = JSON.parse(fs.readFileSync(path.join(root, ASSETS, SOURCES_FILE), 'utf8'));
  const current = fingerprintSources(root);
  const changed = [...new Set([...Object.keys(recorded), ...Object.keys(current)])].filter((file) => recorded[file] !== current[file]);
  if (changed.length > 0) errors.push(`The screenshots are older than ${changed.sort().join(', ')}. ${FIX}`);
  return { errors, skipped: null };
}

if (isCommand(import.meta.url)) {
  const { errors, skipped } = runDocsCheck();
  if (errors.length > 0) {
    console.error('Docs check failed:');
    for (const err of errors) console.error(`  - ${err}`);
    process.exit(1);
  }
  console.log(skipped ? `Docs check skipped: ${skipped}.` : `Docs check passed (${SHOTS.length} screenshots match the viewer).`);
  if (skipped) process.exit(0);
  // A broken video block fails. An old video only warns, because only a signed-in maintainer can upload.
  const videos = spawnSync(process.execPath, ['040-scripts/120-demo-video/publish.mjs', '--check'], { cwd: ROOT, encoding: 'utf8' });
  if (videos.stdout.startsWith('Out of date')) console.warn(`Warning: ${videos.stdout.trim()} See "Demo videos" in AGENTS.md.`);
  else if (videos.status !== 0) {
    console.error(videos.stderr.trim());
    process.exit(1);
  }
}
