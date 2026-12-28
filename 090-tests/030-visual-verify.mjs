/**
 * Runs the picture check on the example diagrams in `dist/index.html`.
 *
 * Architectural Purpose:
 *   Keeps the repository's own page to the standard that `build` holds a user's
 *   page to. The checks themselves live in `040-scripts/070-picture-check.mjs`.
 *
 * Approach & Invariants:
 *   Also proves that the build stayed one file that loads nothing else. Writes one
 *   picture per view to `.verify-artifacts/`.
 *
 * Usage: npm run check:visual
 */
import fs from 'node:fs';
import path from 'node:path';
import { DIST_HTML, ROOT, assertFreshBuild, readDiagrams } from '../040-scripts/060-project-files.mjs';
import { checkPictures } from '../040-scripts/070-picture-check.mjs';

function assertSingleFileBundle() {
  const entries = fs.readdirSync(path.dirname(DIST_HTML));
  if (entries.length !== 1) throw new Error(`Expected only index.html in dist/, found: ${entries.join(', ')}`);
  if (/<(script|link|img|iframe)\b[^>]*\b(src|href)=["'](?!data:|#)/i.test(fs.readFileSync(DIST_HTML, 'utf8'))) {
    throw new Error('dist/index.html loads a separate file.');
  }
}

/**
 * Proves that Tailwind's reset loses to React Flow's styles, and that utility classes beat them.
 * No view shows a wrong order today, so only the order itself can be checked.
 */
function assertStyleOrder() {
  const names = [...fs.readFileSync(DIST_HTML, 'utf8').matchAll(/@layer (theme|base|xyflow|components|utilities)\b/g)];
  const order = [...new Set(names.map((match) => match[1]))].join(', ');
  if (order !== 'theme, base, xyflow, components, utilities') {
    throw new Error(`dist/index.html orders its CSS layers as "${order}". Restore the @layer line in 020-app/styles.css.`);
  }
}

async function main() {
  assertFreshBuild();
  assertSingleFileBundle();
  assertStyleOrder();
  const docs = readDiagrams();
  const problems = await checkPictures({ html: DIST_HTML, docs, artifactsDir: path.join(ROOT, '.verify-artifacts') });
  if (problems.length > 0) {
    throw new Error(`\n${problems.map((problem) => `  - ${problem}`).join('\n')}\n  Pictures: .verify-artifacts/`);
  }
  console.log(`Visual verification passed (${docs.length} diagrams, pictures in .verify-artifacts/).`);
}

main().catch((err) => {
  console.error(`Visual verification failed: ${err.message}`);
  process.exit(1);
});
