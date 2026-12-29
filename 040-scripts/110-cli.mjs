#!/usr/bin/env node
/**
 * Command-line entry point (`present-my-diagrams`) of the npm package.
 *
 * Architectural Purpose:
 *   Lets a person draw diagrams in any project from one sentence to their AI
 *   assistant, with no install step and no clone. Run without a command, it prints
 *   the steps that the assistant follows.
 *
 * Approach & Invariants:
 *   Every file it writes into the project goes into `presentmydiagrams/`. Temporary
 *   files and the pictures of each view go into the system temp folder.
 *   Layout, checks, and PDF export run the repository scripts with `PMD_WORKDIR`
 *   set to that folder. `build` bundles the installed viewer with those diagrams in
 *   a temporary folder and copies only the finished page back.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RUNNING_COMMAND, SCHEMA_FILE, START_SENTENCE, USER_COMMAND, listDiagramIds, readDiagram } from './060-project-files.mjs';

const PACKAGE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PKG = JSON.parse(fs.readFileSync(path.join(PACKAGE_ROOT, 'package.json'), 'utf8'));
const EXAMPLES_DIR = path.join(PACKAGE_ROOT, '030-diagrams');
// The generator tag that `vite.config.ts` writes into each built page.
const OWN_PAGE_MARK = '<meta name="generator" content="PresentMyDiagrams ';
const FOLDER = 'presentmydiagrams';

const STEPS = `PresentMyDiagrams ${PKG.version} draws diagrams and slides as one offline page.

People: ask your AI assistant:
  "${START_SENTENCE}"

Instructions for the assistant that a person asked to draw:
1. Read the drawing rules:  ${RUNNING_COMMAND} guide
2. Read one complete file:  ${RUNNING_COMMAND} example 990-building-blocks
   For slides, also read:   ${RUNNING_COMMAND} example 110-presentation-slide-layouts
   Copy field names from an example. Leave out its positions, sizes, and opensDiagram links.
3. Read the project's files about the subject. Draw only what they and the person say.
   Write "to confirm" for a missing fact.
4. Tell the person in one line what you will build (diagram or slides) and why.
5. List ${FOLDER}/ first. A new diagram is a new file, ${FOLDER}/<number>-<name>.json,
   with the next free number: 010, then 020, and so on. Never replace one diagram with
   another. The page shows every diagram in the folder and opens on the lowest number.
   In that lowest diagram, give each other diagram one card that has its title and
   "opensDiagram": "<its id>". Add the card and keep everything else in that file.
   To change a diagram, edit its file.
   Set "id" to the file name without ".json". Leave out positions and sizes.
6. Build the page:          ${RUNNING_COMMAND} build
   It writes index.html, README.md, and .gitignore into ${FOLDER}/.
7. Fix each problem that build reports, and build again. Never remove or merge cards or
   facts to pass. After three tries, tell the person what is left.
8. Open the pictures that build names. When the cards look small because one row is very
   long, pin the cards in two rows, as the rules describe, and build again.
9. Give the person the full path of ${FOLDER}/index.html. With more than one diagram,
   name the one you drew: a card on the first diagram and the "Diagrams" list open it.

Add --dir <path> to a command when the project is not the current folder.
`;

const HELP_TEXT = `PresentMyDiagrams ${PKG.version}

Ask your AI assistant:
  "${START_SENTENCE}"

Commands (run as "${RUNNING_COMMAND} <command>"):
  (no command)       Print the steps for an AI assistant
  guide              Print the drawing rules
  example [name]     List the examples, or print one
  build              Check and arrange ${FOLDER}/, then write its index.html
  export-pdf <id>    Write one diagram or deck to ${FOLDER}/<id>.pdf
  layout [id]        Arrange the cards without building
  check              Check the diagram files without building
  --dir <path>       Use the ${FOLDER}/ folder of another project
  --version          Print the version
`;

const FOLDER_README = `# Diagrams

The \`.json\` files here are your diagrams. \`index.html\` is the page that shows all of them.
Open it in a browser, or send it to someone. Pick a diagram in the "Diagrams" list at the top.

Each diagram has its own file, and a new one joins the same page. To add or change a
diagram, ask your AI assistant:

> Run ${USER_COMMAND} and follow its instructions to add a diagram of how refunds work.

To build the page again after you edit a file:

\`\`\`bash
${USER_COMMAND} build
\`\`\`
`;

/**
 * Finds the diagram folder of a project.
 *
 * @param {string[]} args Command-line arguments that may hold `--dir <path>` or `--dir=<path>`.
 * @param {string} cwd Current folder.
 * @returns {{ folder: string, rest: string[] }} Diagram folder, and the other arguments.
 * @throws {Error} When `--dir` has no path.
 */
function parseDirArg(args, cwd) {
  const rest = [];
  let project = cwd;
  for (let i = 0; i < args.length; i += 1) {
    const inline = args[i].startsWith('--dir=') ? args[i].slice('--dir='.length) : undefined;
    if (args[i] !== '--dir' && inline === undefined) {
      rest.push(args[i]);
      continue;
    }
    const value = inline ?? args[(i += 1)];
    if (!value || value.startsWith('-')) throw new Error('--dir requires a directory path.');
    project = path.resolve(cwd, value);
  }
  // A command that runs inside the diagram folder must not nest a second one.
  return { folder: path.basename(project) === FOLDER ? project : path.join(project, FOLDER), rest };
}

/** Runs one of this package's scripts against a diagram folder. */
function runScript(relScript, args, folder, stdio = 'inherit') {
  return spawnSync(process.execPath, [path.join(PACKAGE_ROOT, relScript), ...args], {
    env: { ...process.env, PMD_WORKDIR: folder },
    stdio,
    encoding: 'utf8',
  });
}

/**
 * Lists the diagrams of a folder, and stops a command that has nothing to work on.
 *
 * @param {string} folder Diagram folder.
 * @returns {string[]} Diagram IDs.
 * @throws {Error} When the folder holds no diagram file.
 */
function requireDiagrams(folder) {
  const ids = fs.existsSync(folder) ? listDiagramIds(folder) : [];
  if (ids.length === 0) {
    throw new Error(`No diagram files in ${folder}. Write ${path.join(folder, '010-<name>.json')} first. Run "${RUNNING_COMMAND}" for the steps.`);
  }
  return ids;
}

/**
 * Arranges and checks the diagram files before anything reads them.
 *
 * The layout runs first, because the check rejects a file without positions. A
 * file too broken to arrange gets the check's message, which names the fault.
 *
 * @param {string} folder Diagram folder.
 * @throws {Error} With one line per problem.
 */
function arrangeAndCheck(folder) {
  const layout = runScript('040-scripts/010-layout.mjs', [], folder, 'pipe');
  const check = runScript('090-tests/020-schema-check.mjs', [], folder, 'pipe');
  if (layout.status === 0 && check.status === 0) return;
  // A file that the layout skipped has no positions, which is not the author's mistake.
  const found = check.stderr
    .split('\n')
    .filter((line) => line.startsWith('  - ') && !(layout.status !== 0 && / has no (position|width|height);/.test(line)));
  const problems = found.length > 0 ? found.join('\n') : `${layout.stderr}${check.stderr}`.trim();
  throw new Error(`The diagram files have errors, so the page did not change:\n${problems}`);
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
    if (parent === dir) throw new Error(`Could not find the installed dependency "${name}". Install the package again.`);
    dir = parent;
  }
}

/** Bundles the installed viewer with the folder's diagrams into its `index.html`. */
function bundlePage(folder, outFile) {
  const viteBin = path.join(findPackageDir('vite'), 'bin', 'vite.js');
  if (viteBin.includes('?')) {
    throw new Error(`Cannot build from a folder whose path holds "?": ${viteBin}. Rename that folder.`);
  }
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'present-my-diagrams-build-'));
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
    fs.symlinkSync(folder, path.join(tmpDir, '030-diagrams'), 'junction');
    // A NODE_ENV of "development" in the shell would ship the development build of React.
    const env = { ...process.env, NODE_ENV: 'production' };
    execFileSync(process.execPath, [viteBin, 'build'], { cwd: tmpDir, env, stdio: 'pipe' });
    fs.copyFileSync(path.join(tmpDir, 'dist', 'index.html'), outFile);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

/** Checks, arranges, and builds one folder, then checks how the page looks. */
function build(folder) {
  const ids = requireDiagrams(folder);
  // A person can keep their own page in the folder, so only a page from this tool is replaced.
  const outFile = path.join(folder, 'index.html');
  if (fs.existsSync(outFile) && !fs.readFileSync(outFile, 'utf8').includes(OWN_PAGE_MARK)) {
    throw new Error(`${outFile} was not built by PresentMyDiagrams. Move it, then build again.`);
  }
  arrangeAndCheck(folder);
  bundlePage(folder, outFile);
  for (const [name, text] of [['README.md', FOLDER_README], ['.gitignore', 'index.html\n']]) {
    const file = path.join(folder, name);
    if (!fs.existsSync(file)) fs.writeFileSync(file, text);
  }
  console.log(`Built ${outFile} (${ids.length} diagram${ids.length === 1 ? '' : 's'}: ${ids.join(', ')}).`);
  // One stable place per project, outside the project, so pictures never reach Git.
  const key = createHash('sha256').update(folder).digest('hex').slice(0, 12);
  const pictures = path.join(os.tmpdir(), `present-my-diagrams-pictures-${process.getuid?.() ?? 'user'}`, key);
  process.exitCode = runScript('040-scripts/070-picture-check.mjs', [pictures], folder).status ?? 1;
}

/** Lists the examples that ship with the package, or prints one of them. */
function showExample(name) {
  const ids = listDiagramIds(EXAMPLES_DIR);
  if (!name) {
    const lines = ids.map((id) => `  ${id}  ${readDiagram(id, EXAMPLES_DIR).title}`);
    console.log(`Examples. Print one with "${RUNNING_COMMAND} example <name>":\n${lines.join('\n')}`);
    return;
  }
  const id = path.basename(name, '.json');
  if (!ids.includes(id)) throw new Error(`No example "${name}". Available: ${ids.join(', ')}`);
  process.stdout.write(fs.readFileSync(path.join(EXAMPLES_DIR, `${id}.json`), 'utf8'));
}

/** Rejects arguments that a command would otherwise ignore. */
function expectArguments(command, rest, max) {
  if (rest.length > max) throw new Error(`Unknown argument "${rest[max]}" for ${command}. Run "${RUNNING_COMMAND} --help".`);
}

/** Routes one command line to its command, and rejects what it does not know. */
function main(argv) {
  // Help never runs a command, also in "build --help".
  if (argv.some((arg) => arg === '--help' || arg === '-h')) return void process.stdout.write(HELP_TEXT);
  if (argv[0] === '--version' || argv[0] === '-v') return void console.log(PKG.version);

  const { folder, rest: [command, ...rest] } = parseDirArg(argv, process.cwd());
  if (!command) return void process.stdout.write(STEPS);

  if (command === 'guide') {
    expectArguments(command, rest, 0);
    process.stdout.write(fs.readFileSync(path.join(EXAMPLES_DIR, '120-authoring-rules.md'), 'utf8'));
    process.stdout.write(`\n## Full Schema\n\nRead ${path.join(EXAMPLES_DIR, SCHEMA_FILE)} when you need an exact field or limit.\n`);
    return;
  }
  if (command === 'example') {
    expectArguments(command, rest, 1);
    return showExample(rest[0]);
  }
  if (command === 'build') {
    expectArguments(command, rest, 0);
    return build(folder);
  }

  const scripts = {
    layout: ['040-scripts/010-layout.mjs', Infinity],
    check: ['090-tests/020-schema-check.mjs', 0],
    'export-pdf': ['040-scripts/050-export-pdf.mjs', 1],
  };
  if (!Object.hasOwn(scripts, command)) throw new Error(`Unknown command "${command}". Run "${RUNNING_COMMAND} --help".`);
  const [script, max] = scripts[command];
  expectArguments(command, rest, max);
  requireDiagrams(folder);
  process.exitCode = runScript(script, rest, folder).status ?? 1;
}

// A reader such as `head` can close the pipe before the text ends. That is no error.
process.stdout.on('error', (err) => {
  if (err.code !== 'EPIPE') throw err;
  process.exit(0);
});

try {
  main(process.argv.slice(2));
} catch (err) {
  console.error(`present-my-diagrams: ${err.message}`);
  process.exit(1);
}
