/**
 * Writes `exports/video-after.html`, the viewer after one requested change.
 *
 * Purpose: the videos about asking an AI agent show a real layout and build of the
 * changed diagram. The change happens in a temporary copy, so `030-diagrams/` stays
 * untouched.
 *
 * Usage: node 040-scripts/130-build-video-variant.mjs, after `npm run build`.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT } from './060-project-files.mjs';

const DIAGRAM = '030-c4-container';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pmd-after-'));
try {
  for (const name of ['020-app', '030-diagrams', '040-scripts', 'index.html', 'LICENSE', 'package.json', 'tsconfig.json', 'vite.config.ts']) {
    fs.cpSync(path.join(ROOT, name), path.join(tmp, name), { recursive: true });
  }
  fs.symlinkSync(fs.realpathSync(path.join(ROOT, 'node_modules')), path.join(tmp, 'node_modules'));

  const file = path.join(tmp, '030-diagrams', `${DIAGRAM}.json`);
  const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
  doc.nodes.find((node) => node.id === 'api-service').handles.push({ id: 'loyalty-out', type: 'source', position: 'top' });
  doc.nodes.push({
    id: 'loyalty-program',
    kind: 'baseCard',
    parentId: 'dashboard-boundary',
    title: 'Loyalty Program',
    subtitle: 'Points and member tiers',
    tag: 'CONTAINER',
    tone: 'emerald',
    details: 'Added by an AI assistant from a single natural-language request.',
    handles: [{ id: 'in', type: 'target', position: 'bottom' }],
  });
  doc.edges.push({
    id: 'e-api-loyalty',
    source: 'api-service',
    target: 'loyalty-program',
    sourceHandle: 'loyalty-out',
    targetHandle: 'in',
    kind: 'animatedSvg',
    label: 'points [JSON]',
    tone: 'emerald',
    durationSec: 1.8,
  });
  fs.writeFileSync(file, `${JSON.stringify(doc, null, 2)}\n`);

  execFileSync(process.execPath, [path.join(tmp, '040-scripts', '010-layout.mjs'), DIAGRAM], { cwd: tmp, stdio: 'pipe' });
  execFileSync(path.join(ROOT, 'node_modules', '.bin', 'vite'), ['build'], { cwd: tmp, stdio: 'pipe' });
  fs.mkdirSync(path.join(ROOT, 'exports'), { recursive: true });
  fs.copyFileSync(path.join(tmp, 'dist', 'index.html'), path.join(ROOT, 'exports', 'video-after.html'));
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
