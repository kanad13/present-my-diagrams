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
 *   with `PMD_WORKDIR` set to the caller's workspace (or `--dir <path>`). `init`
 *   writes a standalone consumer `030-diagrams/AGENTS.md` with zero broken links
 *   to internal repository folders. `build` stages the installed viewer alongside
 *   the caller's `030-diagrams/` in a temporary folder and copies only the finished
 *   `dist/index.html` back out.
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
  '990-building-blocks.json',
  'README.md',
]);

const HELP_TEXT = `PresentMyDiagrams CLI (${PKG.version})

Usage:
  pmd init [dir] [--minimal]             Scaffold a 030-diagrams/ workspace (all templates, or minimal set)
  pmd layout [diagram-id] [--dir <path>] Size and place cards in 030-diagrams/
  pmd check [--dir <path>]               Validate 030-diagrams/ against 010-schema.json
  pmd build [--dir <path>]               Bundle 030-diagrams/ into dist/index.html
  pmd export-pdf <id> [--dir <path>]     Export one diagram or deck to exports/<id>.pdf
  pmd --version                          Print package version
  pmd --help                             Show this help text
`;

/** Builds standalone AI-assistant authoring rules with zero links outside the consumer workspace. */
function buildConsumerAgentsMd(dirFlagHint) {
  const suffix = dirFlagHint ? ` --dir ${dirFlagHint}` : '';
  return `# Diagrams Authoring Rules (\`030-diagrams/\`)

This folder holds every diagram and presentation deck built into \`dist/index.html\`. Read this file and [010-schema.json](010-schema.json) before creating or editing any diagram JSON file.

## Commands

Run from your repository root (or inside the diagrams workspace without \`--dir\`):

\`\`\`bash
npx pmd layout${suffix}
npx pmd check${suffix}
npx pmd build${suffix}
npx pmd export-pdf <diagram-id>${suffix}
\`\`\`

## Authoring Workflow

1. Create or edit \`NNN-<kebab-name>.json\` using multiples of ten (\`020-\`, \`030-\`, \`040-\`). Set \`"id"\` to the filename without \`.json\`.
2. Add or update its one-line entry in [README.md](README.md).
3. Run \`npx pmd layout <diagram-id>${suffix}\`. It computes card sizes, positions, and the tool credit.
4. Run \`npx pmd check${suffix}\` and fix any schema or reference error.
5. Run \`npx pmd build${suffix}\` and open \`dist/index.html\` in your browser.

## Landing Hub and Help Links

- **One diagram:** Open directly on that diagram. The viewer's built-in **\`i\`** button provides the website, how-to videos, GitHub repository, and licenses, and **\`?\`** lists shortcuts.
- **Two or more diagrams:** Keep \`020-start-here-hub.json\` (lowest number opens first) with a welcome \`textCard\` pointing readers to **\`?\`** for shortcuts and **\`i\`** for how-to videos and docs, plus one \`opensDiagram\` card per diagram.

## Building Blocks and Limits

- **Nodes:** \`baseCard\`, \`databaseSchema\`, \`placeholder\`, \`labeledGroup\` (max 2 nested levels; never connect edges directly to a group), and \`textCard\` (1–6 bullets, <= 120 chars each).
- **Handles:** \`base\`, \`labeled\` (required \`label\`), and \`button\` (required \`actionNote\`). Spread branches onto distinct sides so lines never share a path.
- **Edges:** \`standard\`, \`animatedSvg\` (keep 20–45% animated), \`edgeWithButton\` (requires \`details\` + \`buttonLabel\` or \`label\`), and \`edgeWithNodeData\` (requires \`metric\` or non-\`none\` \`status\` on both endpoints).
- **Tones:** \`neutral\`, \`blue\`, \`emerald\`, \`amber\`, \`rose\`, \`violet\`.
- **Slides and reveals:** Add optional \`slides[]\` (\`{ id, title, targetIds, caption?, steps? }\`) and \`"initialView": "slides"\` to open as a presentation. Start \`steps[0].show\` with at least 2 connected nodes and put delayed replies in a final \`showEdges\` step.
- **Links between diagrams:** Add \`"opensDiagram": "<target-id>"\` on any node. The viewer automatically shows a **Back to** button.
- **Pinning:** Leave out \`position\`, \`width\`, and \`height\` on new nodes. Set \`"pinned": true\` with a \`position\` to lock a card where a reader dragged it.

## Layout Guidance

- Keep overview aspect ratios compact (\`1.4:1\` to \`1.9:1\`) and avoid stretching more than 3–4 cards in one row.
- Leave \`status\` off prose, planned, and non-runtime cards.
- Mark missing details that the user did not supply as \`to confirm\` instead of inventing facts.
- **Multilingual output:** Write titles, labels, slides, and details in whichever language the user requests (English, German, French, Spanish, Japanese, Chinese, Korean, and more). Keep machine \`id\`s lowercase ASCII kebab-case.
- Reference [990-building-blocks.json](990-building-blocks.json) for one valid example of every node, port, and edge kind.
`;
}

/**
 * Finds one installed dependency the way Node.js does, walking up from this package.
 *
 * One `node_modules` folder is not enough: when the project already has another
 * version of a tool, npm places this package's dependencies in several folders.
 *
 * @param {string} name Package name from `dependencies`.
 * @returns {string} Real folder of the installed package.
 * @throws {Error} When the dependency is not installed.
 */
function findPackageDir(name) {
  let dir = PACKAGE_ROOT;
  while (true) {
    const candidate = path.join(dir, 'node_modules', name);
    if (fs.existsSync(path.join(candidate, 'package.json'))) return fs.realpathSync(candidate);
    const parent = path.dirname(dir);
    if (parent === dir) throw new Error(`Could not find the installed dependency "${name}". Run "npm install" again.`);
    dir = parent;
  }
}

/** Extracts an optional `--dir <path>` or `--dir=<path>` flag from CLI args. */
function parseDirArg(args, defaultCwd) {
  const rest = [];
  let dir = defaultCwd;
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--dir') {
      const value = args[i + 1];
      if (!value || value.startsWith('-')) {
        throw new Error('--dir requires a directory path.');
      }
      dir = path.resolve(defaultCwd, value);
      i += 1;
    } else if (arg.startsWith('--dir=')) {
      const value = arg.slice('--dir='.length);
      if (!value) throw new Error('--dir requires a directory path.');
      dir = path.resolve(defaultCwd, value);
    } else {
      rest.push(arg);
    }
  }
  return { workdir: dir, rest };
}

function runScript(relScript, args, workdir) {
  execFileSync(process.execPath, [path.join(PACKAGE_ROOT, relScript), ...args], {
    cwd: workdir,
    env: { ...process.env, PMD_WORKDIR: workdir },
    stdio: 'inherit',
  });
}

function initWorkspace(args, cwd) {
  const minimal = args.includes('--minimal');
  const positional = args.filter((a) => !a.startsWith('-'));
  const rawTarget = positional[0] ?? '.';
  const targetDir = path.resolve(cwd, rawTarget);
  const relHint = path.resolve(targetDir) === path.resolve(cwd) ? '' : rawTarget;
  const targetDiagrams = path.join(targetDir, '030-diagrams');

  if (fs.existsSync(targetDiagrams) && fs.readdirSync(targetDiagrams).length > 0) {
    throw new Error(`${targetDiagrams} already exists and is not empty.`);
  }

  fs.mkdirSync(targetDiagrams, { recursive: true });
  const sourceDiagrams = path.join(PACKAGE_ROOT, '030-diagrams');
  for (const entry of fs.readdirSync(sourceDiagrams)) {
    if (entry === 'AGENTS.md') continue;
    if (minimal && !MINIMAL_FILES.has(entry)) continue;
    fs.copyFileSync(path.join(sourceDiagrams, entry), path.join(targetDiagrams, entry));
  }
  // Write standalone consumer rules instead of copying repo-internal links and npm scripts.
  fs.writeFileSync(path.join(targetDiagrams, 'AGENTS.md'), buildConsumerAgentsMd(relHint));

  const readmePath = path.join(targetDir, 'README.md');
  if (!fs.existsSync(readmePath)) {
    const flag = relHint ? ` --dir ${relHint}` : '';
    fs.writeFileSync(
      readmePath,
      `# Diagrams Workspace\n\nEdit or add diagram JSON files in \`030-diagrams/\`, then run:\n\n\`\`\`bash\nnpx pmd layout${flag}\nnpx pmd check${flag}\nnpx pmd build${flag}\n\`\`\`\n\nOpen \`dist/index.html\` in your browser. To export a PDF (requires Playwright):\n\n\`\`\`bash\nnpx pmd export-pdf <diagram-id>${flag}\n\`\`\`\n`
    );
  }
  const agentsPath = path.join(targetDir, 'AGENTS.md');
  if (!fs.existsSync(agentsPath)) {
    const flag = relHint ? ` --dir ${relHint}` : '';
    fs.writeFileSync(
      agentsPath,
      `# Workspace Instructions\n\nRead [030-diagrams/AGENTS.md](030-diagrams/AGENTS.md) before creating or editing any diagram JSON.\n\nRun \`npx pmd layout${flag} && npx pmd check${flag} && npx pmd build${flag}\` after every diagram change.\n`
    );
  }

  console.log(`Initialized PresentMyDiagrams workspace in ${targetDir} (${minimal ? 'minimal' : 'all templates'}).`);
}

function buildWorkspace(workdir) {
  const callerDiagrams = path.join(workdir, '030-diagrams');
  if (!fs.existsSync(callerDiagrams)) {
    throw new Error(`No 030-diagrams/ directory in ${workdir}. Run "pmd init" or pass "--dir <path>".`);
  }
  const viteBin = path.join(findPackageDir('vite'), 'bin', 'vite.js');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pmd-cli-build-'));
  try {
    // A junction needs no administrator rights on Windows; other systems ignore the type.
    for (const name of Object.keys(PKG.dependencies)) {
      const link = path.join(tmpDir, 'node_modules', name);
      fs.mkdirSync(path.dirname(link), { recursive: true });
      fs.symlinkSync(findPackageDir(name), link, 'junction');
    }
    for (const name of ['020-app', '040-scripts']) {
      fs.cpSync(path.join(PACKAGE_ROOT, name), path.join(tmpDir, name), { recursive: true });
    }
    for (const name of ['index.html', 'LICENSE', 'package.json', 'tsconfig.json', 'vite.config.ts']) {
      fs.copyFileSync(path.join(PACKAGE_ROOT, name), path.join(tmpDir, name));
    }
    fs.symlinkSync(callerDiagrams, path.join(tmpDir, '030-diagrams'), 'junction');
    execFileSync(process.execPath, [viteBin, 'build'], { cwd: tmpDir, stdio: 'inherit' });
    const outDir = path.join(workdir, 'dist');
    fs.mkdirSync(outDir, { recursive: true });
    fs.copyFileSync(path.join(tmpDir, 'dist', 'index.html'), path.join(outDir, 'index.html'));
    console.log(`Built ${path.join(outDir, 'index.html')}.`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function main(argv) {
  const [command, ...args] = argv;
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
    initWorkspace(args, cwd);
    return;
  }

  const { workdir, rest } = parseDirArg(args, cwd);
  if (command === 'layout') {
    runScript('040-scripts/010-layout.mjs', rest, workdir);
    return;
  }
  if (command === 'check') {
    runScript('090-tests/020-schema-check.mjs', rest, workdir);
    return;
  }
  if (command === 'build') {
    buildWorkspace(workdir);
    return;
  }
  if (command === 'export-pdf') {
    runScript('040-scripts/050-export-pdf.mjs', rest, workdir);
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
