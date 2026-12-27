#!/usr/bin/env node
/**
 * Command-line entry point (`present-my-diagrams` / `pmd`) for the npm package.
 *
 * Architectural Purpose:
 *   Lets users scaffold, lay out, validate, build, and export PresentMyDiagrams
 *   workspaces from any repository without cloning this repository.
 *
 * Approach & Invariants:
 *   Delegates layout, schema validation, and PDF export to the repository scripts
 *   with `PMD_WORKDIR` set to the caller's working directory. `build` stages the
 *   installed viewer alongside the caller's `030-diagrams/` in a temporary folder
 *   and copies only the finished `dist/index.html` back out.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PACKAGE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PKG = JSON.parse(fs.readFileSync(path.join(PACKAGE_ROOT, 'package.json'), 'utf8'));
const MINIMAL_FILES = new Set([
  '010-schema.json',
  '020-start-here-hub.json',
  '990-smoke-fixture.json',
  'AGENTS.md',
  'README.md',
]);

const HELP_TEXT = `PresentMyDiagrams CLI (${PKG.version})

Usage:
  pmd init [dir] [--minimal]   Scaffold a 030-diagrams/ workspace (all templates, or minimal set)
  pmd layout [diagram-id]      Size and place cards in 030-diagrams/
  pmd check                    Validate 030-diagrams/ against 010-schema.json
  pmd build                    Bundle 030-diagrams/ into dist/index.html
  pmd export-pdf <diagram-id>  Export one diagram or deck to exports/<diagram-id>.pdf
  pmd --version                Print package version
  pmd --help                   Show this help text
`;

/** Finds the nearest `node_modules` folder containing Vite (supports hoisted or nested installs). */
function findNodeModules() {
  let dir = PACKAGE_ROOT;
  while (true) {
    const candidate = path.join(dir, 'node_modules');
    if (fs.existsSync(path.join(candidate, 'vite', 'package.json'))) return candidate;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  throw new Error('Could not locate installed node_modules containing vite.');
}

function runScript(relScript, args, cwd) {
  execFileSync(process.execPath, [path.join(PACKAGE_ROOT, relScript), ...args], {
    cwd,
    env: { ...process.env, PMD_WORKDIR: cwd },
    stdio: 'inherit',
  });
}

function initWorkspace(args) {
  const minimal = args.includes('--minimal');
  const positional = args.filter((a) => !a.startsWith('-'));
  const targetDir = path.resolve(positional[0] ?? '.');
  const targetDiagrams = path.join(targetDir, '030-diagrams');

  if (fs.existsSync(targetDiagrams) && fs.readdirSync(targetDiagrams).length > 0) {
    throw new Error(`${targetDiagrams} already exists and is not empty.`);
  }

  fs.mkdirSync(targetDiagrams, { recursive: true });
  const sourceDiagrams = path.join(PACKAGE_ROOT, '030-diagrams');
  for (const entry of fs.readdirSync(sourceDiagrams)) {
    if (minimal && !MINIMAL_FILES.has(entry)) continue;
    fs.copyFileSync(path.join(sourceDiagrams, entry), path.join(targetDiagrams, entry));
  }

  const readmePath = path.join(targetDir, 'README.md');
  if (!fs.existsSync(readmePath)) {
    fs.writeFileSync(
      readmePath,
      `# Diagrams Workspace\n\nEdit or add diagram JSON files in \`030-diagrams/\`, then run:\n\n\`\`\`bash\nnpx pmd layout\nnpx pmd check\nnpx pmd build\n\`\`\`\n\nOpen \`dist/index.html\` in your browser.\n`
    );
  }
  const agentsPath = path.join(targetDir, 'AGENTS.md');
  if (!fs.existsSync(agentsPath)) {
    fs.writeFileSync(
      agentsPath,
      `# Workspace Instructions\n\nRead [030-diagrams/AGENTS.md](030-diagrams/AGENTS.md) before creating or editing any diagram JSON.\n\nRun \`npx pmd layout && npx pmd check && npx pmd build\` after every diagram change.\n`
    );
  }

  console.log(`Initialized PresentMyDiagrams workspace in ${targetDir} (${minimal ? 'minimal' : 'all templates'}).`);
}

function buildWorkspace(cwd) {
  const callerDiagrams = path.join(cwd, '030-diagrams');
  if (!fs.existsSync(callerDiagrams)) {
    throw new Error(`No 030-diagrams/ directory in ${cwd}. Run "pmd init" first.`);
  }
  const hostNodeModules = findNodeModules();
  const viteBin = path.join(hostNodeModules, 'vite', 'bin', 'vite.js');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pmd-cli-build-'));
  try {
    fs.symlinkSync(hostNodeModules, path.join(tmpDir, 'node_modules'));
    for (const name of ['020-app', '040-scripts']) {
      fs.cpSync(path.join(PACKAGE_ROOT, name), path.join(tmpDir, name), { recursive: true });
    }
    for (const name of ['index.html', 'LICENSE', 'package.json', 'tsconfig.json', 'vite.config.ts']) {
      fs.copyFileSync(path.join(PACKAGE_ROOT, name), path.join(tmpDir, name));
    }
    fs.symlinkSync(callerDiagrams, path.join(tmpDir, '030-diagrams'));
    execFileSync(process.execPath, [viteBin, 'build'], { cwd: tmpDir, stdio: 'inherit' });
    const outDir = path.join(cwd, 'dist');
    fs.mkdirSync(outDir, { recursive: true });
    fs.copyFileSync(path.join(tmpDir, 'dist', 'index.html'), path.join(outDir, 'index.html'));
    console.log(`Built ${path.join(outDir, 'index.html')}.`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function main(argv) {
  const [command, ...rest] = argv;
  const cwd = process.cwd();

  if (!command || command === '--help' || command === '-h') {
    process.stdout.write(HELP_TEXT);
    return;
  }
  if (command === '--version' || command === '-v') {
    console.log(PKG.version);
    return;
  }
  if (command === 'init') {
    initWorkspace(rest);
    return;
  }
  if (command === 'layout') {
    runScript('040-scripts/010-layout.mjs', rest, cwd);
    return;
  }
  if (command === 'check') {
    runScript('090-tests/020-schema-check.mjs', rest, cwd);
    return;
  }
  if (command === 'build') {
    buildWorkspace(cwd);
    return;
  }
  if (command === 'export-pdf') {
    try {
      runScript('040-scripts/050-export-pdf.mjs', rest, cwd);
    } catch (err) {
      if (String(err.message).includes('playwright')) {
        console.error('PDF export requires Playwright. Install it with: npm install -D playwright && npx playwright install chromium');
      }
      throw err;
    }
    return;
  }
  throw new Error(`Unknown command "${command}". Run "pmd --help" for usage.`);
}

try {
  main(process.argv.slice(2));
} catch (err) {
  console.error(`pmd failed: ${err.message}`);
  process.exit(1);
}
