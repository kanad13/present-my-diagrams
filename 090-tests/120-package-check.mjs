/**
 * Packs `present-my-diagrams` into a real `.tgz`, installs it in an isolated
 * temporary folder, and uses it the way an AI assistant does: read the steps and
 * the rules, write diagram files, build, export, and open the page offline.
 *
 * Architectural Purpose:
 *   Catches missing `files` entries, broken `bin` wiring, hoisted `node_modules`
 *   bugs, unbundled runtime dependencies, and writes outside the user's diagram
 *   folder before publishing to npmjs.org.
 *
 * Approach & Invariants:
 *   Installs with `--ignore-scripts`, because company setups often forbid install
 *   scripts. Runs on Windows too, where `npm` and the command are batch files that
 *   Node.js cannot start directly. `PMD_CHECK_ROOT` moves the consumer folder to
 *   another drive. The fixture holds the shapes that draw worst, such as one card
 *   that calls five others, so the build's own picture check covers line routing.
 *
 * Usage: npm run check:package
 */
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { blockNetwork, launchChromium } from '../040-scripts/030-browser.mjs';
import { ROOT, RUNNING_COMMAND, START_SENTENCE, isCommand, listDiagramIds, readDiagram } from '../040-scripts/060-project-files.mjs';

const PKG = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const FOLDER = 'presentmydiagrams';

/** Writes one diagram whose cards are named by their IDs. */
function writeDiagram(folder, id, direction, lines, extra = {}) {
  const names = [...new Set(lines.flatMap(([source, target]) => [source, target]))];
  const doc = {
    id,
    title: id.slice(4).replaceAll('-', ' '),
    direction,
    nodes: names.map((name) => ({ id: name, kind: 'baseCard', title: name.replaceAll('-', ' ') })),
    edges: lines.map(([source, target, label]) => ({ id: `${source}-to-${target}`, source, target, label })),
    ...extra,
  };
  fs.writeFileSync(path.join(folder, `${id}.json`), JSON.stringify(doc));
}

/** Writes a user's diagrams: a fan-out, the same downward, and a join. */
function writeFixture(folder) {
  fs.mkdirSync(folder, { recursive: true });
  const fan = [
    ['web-shop', 'checkout-api', 'send cart'],
    ['checkout-api', 'inventory', 'reserve stock for the cart'],
    ['checkout-api', 'payment-provider', 'charge card'],
    ['checkout-api', 'orders-database', 'save order'],
    ['checkout-api', 'email-service', 'send receipt'],
  ];
  writeDiagram(folder, '010-checkout', 'LR', fan);
  writeDiagram(folder, '020-checkout-downward', 'TB', fan);
  const writers = [
    ['web-shop', 'ledger', 'write order'],
    ['payments', 'ledger', 'write payment'],
    ['warehouse', 'ledger', 'write stock'],
  ];
  writeDiagram(folder, '030-writers', 'LR', writers);
  writeDiagram(folder, '040-writers-downward', 'TB', writers);
}

/** Lists every file below a folder, relative to it. */
const listFiles = (dir) =>
  fs
    .readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(dir, path.join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
    .sort();

/** Reads the content of every file in a folder, to prove that a command left it alone. */
const snapshot = (dir) => Object.fromEntries(listFiles(dir).map((name) => [name, fs.readFileSync(path.join(dir, name), 'base64')]));

/** Reads every file and folder of a project, apart from the diagram folder. */
const outside = (project) => ({
  entries: fs.readdirSync(project, { recursive: true }).filter((name) => !name.startsWith(FOLDER)).sort(),
  files: Object.entries(snapshot(project)).filter(([name]) => !name.startsWith(`${FOLDER}/`)),
});

/**
 * Runs npm through its JavaScript entry point, which works on every system.
 *
 * @returns {string | Buffer} Standard output of npm.
 */
function runNpm(args, options) {
  const cli = process.env.npm_execpath;
  return cli ? execFileSync(process.execPath, [cli, ...args], options) : execFileSync('npm', args, options);
}

/**
 * Asks a loaded page to break its own security policy.
 *
 * @param {import('playwright-core').Page} page Built viewer.
 * @returns {Promise<{ fetched: boolean, injected: boolean, violations: string[] }>} What got through.
 */
function probeSecurityPolicy(page) {
  return page.evaluate(async () => {
    const violations = [];
    document.addEventListener('securitypolicyviolation', (event) => violations.push(event.effectiveDirective));
    const fetched = await fetch('https://example.com/probe').then(() => true, () => false);
    const script = document.createElement('script');
    script.textContent = 'window.__pmdInjected = true';
    document.body.append(script);
    // Violation events arrive after the current task.
    await new Promise((resolve) => setTimeout(resolve, 100));
    script.remove();
    return { fetched, injected: Boolean(window.__pmdInjected), violations: violations.sort() };
  });
}

/**
 * Opens a built page offline, and proves that it holds exactly the user's diagrams
 * and keeps its security policy.
 *
 * @param {string} builtHtml Page to open.
 * @param {string} folder Diagram folder that the page was built from.
 */
async function assertViewerOpens(builtHtml, folder) {
  const titles = listDiagramIds(folder).map((id) => readDiagram(id, folder).title);
  const browser = await launchChromium();
  const errors = [];
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    await blockNetwork(ctx);
    const page = await ctx.newPage();
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console error: ${msg.text()}`);
    });
    page.on('pageerror', (err) => errors.push(`page error: ${err.message}`));
    await page.goto(pathToFileURL(builtHtml).toString(), { waitUntil: 'load' });
    await page.locator('.react-flow__node').first().waitFor({ timeout: 10000 });
    assert.equal(await page.title(), 'PresentMyDiagrams');
    const listed = await page.locator('select[aria-label="Select diagram"] option').allTextContents();
    assert.deepEqual(listed, titles, 'The page must list the user\'s diagrams and no example.');
    assert.deepEqual(errors, [], errors.join('\n'));
    // The probe runs last, because each blocked attempt writes a console error.
    assert.deepEqual(
      await probeSecurityPolicy(page),
      { fetched: false, injected: false, violations: ['connect-src', 'script-src-elem'] },
      'The security policy in the built page let a request or an injected script through.'
    );
  } finally {
    await browser.close();
  }
}

/** Proves that what an assistant reads names only commands that work in a user's project. */
function assertInstructions(pmd) {
  const steps = pmd(['--dir', '.']);
  const help = pmd(['--help']);
  const rules = pmd(['guide']);
  for (const [name, text] of [['the steps', steps], ['--help', help], ['the guide', rules]]) {
    // Only the start sentence asks for the newest version. A follow-up keeps the version that printed it.
    const followUps = text.replaceAll(START_SENTENCE, '');
    const commands = followUps.match(/npx -y present-my-diagrams(@[\w.-]+)?/g) ?? [];
    assert.deepEqual(commands.filter((command) => command !== RUNNING_COMMAND), [], `${name} names another version.`);
  }
  for (const part of ['guide', 'example 990-building-blocks', 'build']) {
    assert.ok(steps.includes(`${RUNNING_COMMAND} ${part}`), `The steps do not name "${part}".`);
  }
  for (const [name, text] of [['the steps', steps], ['--help', help]]) {
    assert.ok(text.includes(START_SENTENCE), `${name} does not repeat the sentence that the website gives.`);
  }
  assert.ok(steps.includes('Never replace one diagram with'), 'The steps let a new diagram overwrite another.');
  assert.ok(steps.includes('"opensDiagram"'), 'The steps leave a new diagram without a card that opens it.');
  assert.ok(rules.includes('## Choose the Outcome') && rules.includes('Never drop a fact'), 'The guide lost a rule.');
  assert.ok(!rules.includes('npm run'), 'The guide names a repository command.');
  // A user has none of the repository files that a relative link could reach.
  assert.deepEqual([...rules.matchAll(/\]\((?!#|https?:)([^)]*)\)/g)].map((match) => match[1]), []);
  const schema = /Read (.+010-schema\.json) when/.exec(rules)?.[1];
  assert.ok(schema && fs.existsSync(schema), 'The guide names no schema file that exists.');

  const list = pmd(['example']);
  for (const id of listDiagramIds(path.join(ROOT, '030-diagrams'))) assert.ok(list.includes(id), `"example" does not list ${id}.`);
  assert.equal(JSON.parse(pmd(['example', '990-building-blocks'])).id, '990-building-blocks');
}

/**
 * Proves that a build writes only into the diagram folder, and that a second build changes nothing.
 *
 * @param {(args: string[], options?: object) => import('node:child_process').SpawnSyncReturns<string>} run Runs the command.
 * @param {string} project Project folder of the user.
 * @returns {string} Path of the built page.
 */
function assertBuild(run, project) {
  const folder = path.join(project, FOLDER);
  writeFixture(folder);
  fs.writeFileSync(path.join(project, 'notes.md'), 'My project.\n');
  const before = outside(project);
  const first = run([ 'build' ], { cwd: project });
  assert.equal(first.status, 0, `build failed:\n${first.stdout}${first.stderr}`);
  assert.ok(first.stdout.includes('Picture check passed'), `build did not check the picture:\n${first.stdout}`);
  assert.deepEqual(
    listFiles(project),
    ['notes.md', ...['.gitignore', '010-checkout.json', '020-checkout-downward.json', '030-writers.json', '040-writers-downward.json', 'README.md', 'index.html'].map((name) => `${FOLDER}/${name}`)].sort(),
    'build wrote something unexpected.'
  );
  const built = snapshot(project);
  // No command may touch the rest of the project, whether it reads, prints, or writes.
  for (const args of [[], ['--help'], ['guide'], ['example'], ['layout'], ['check'], ['export-pdf', '030-writers']]) {
    run(args, { cwd: project });
  }
  fs.rmSync(path.join(folder, '030-writers.pdf'), { force: true });
  assert.deepEqual(outside(project), before, 'A command changed the project outside the diagram folder.');
  assert.equal(run(['build'], { cwd: project }).status, 0);
  assert.deepEqual(snapshot(project), built, 'A second build changed a file.');
  // From inside the folder and from above the project, the same folder is used.
  assert.equal(run(['check'], { cwd: folder }).status, 0, 'The command failed inside the diagram folder.');
  assert.equal(run(['build', '--dir', project], { cwd: os.tmpdir() }).status, 0, 'build --dir failed.');
  assert.deepEqual(snapshot(project), built, 'build from another folder changed a file.');
  assert.ok(!fs.existsSync(path.join(folder, FOLDER)), 'The command nested a second diagram folder.');
  // A later request adds a file. Earlier files stay as they are, and one page holds every diagram.
  writeDiagram(folder, '050-refunds', 'LR', [['support-agent', 'refund-desk', 'ask for a refund']]);
  const later = run(['build'], { cwd: project });
  assert.equal(later.status, 0, `build failed after a new diagram:\n${later.stdout}${later.stderr}`);
  assert.ok(later.stdout.includes(`(5 diagrams: ${listDiagramIds(folder).join(', ')})`), `build did not name each diagram:\n${later.stdout}`);
  const grown = snapshot(project);
  for (const [name, content] of Object.entries(built)) {
    if (name.endsWith('.json')) assert.deepEqual(grown[name], content, `Adding a diagram changed ${name}.`);
  }
  const ids = listDiagramIds(folder);
  assert.equal(ids.length, 5);
  const page = fs.readFileSync(path.join(folder, 'index.html'), 'utf8');
  for (const id of ids) assert.ok(page.includes(id), `The page lost the diagram ${id}.`);
  return path.join(folder, 'index.html');
}

/** Proves that broken files, unreadable pictures, and wrong arguments say what to fix. */
function assertCautious(run, project) {
  const folder = path.join(project, FOLDER);
  const page = path.join(folder, 'index.html');
  const file = path.join(folder, '030-writers.json');
  const good = fs.readFileSync(file, 'utf8');
  const before = fs.readFileSync(page, 'utf8');
  const doc = JSON.parse(good);
  const broken = [
    ['{', /invalid JSON/],
    [JSON.stringify({ ...doc, nodes: undefined }), /needs "nodes"/],
    [JSON.stringify({ ...doc, edges: [{ ...doc.edges[0], target: 'nowhere' }] }), /nowhere/],
    [JSON.stringify({ ...doc, title: undefined }), /needs "title"/],
  ];
  for (const [content, message] of broken) {
    fs.writeFileSync(file, content);
    const result = run(['build'], { cwd: project });
    assert.notEqual(result.status, 0, `build accepted a broken file: ${content.slice(0, 60)}`);
    assert.match(result.stderr, message);
    assert.ok(!result.stderr.includes('has no position'), 'The message blames the author for missing positions.');
    assert.equal(fs.readFileSync(page, 'utf8'), before, 'A file error changed the page.');
  }

  const stacked = { ...doc, nodes: doc.nodes.map((node) => ({ ...node, position: { x: 0, y: 0 }, pinned: true })) };
  fs.writeFileSync(file, JSON.stringify(stacked));
  const unreadable = run(['build'], { cwd: project });
  assert.equal(unreadable.status, 1, 'build passed cards that cover each other.');
  assert.match(unreadable.stderr, /hard to read[\s\S]*overlaps[\s\S]*Never remove or merge/);
  fs.writeFileSync(file, good);

  // Two lines that cross between two columns share their upright stretch. That is the only fault here.
  const corners = [
    ['first', 0, 0],
    ['second', 0, 600],
    ['third', 840, 0],
    ['fourth', 840, 600],
  ].map(([id, x, y]) => ({ id, kind: 'baseCard', title: id, position: { x, y }, pinned: true }));
  const crossing = [
    { id: 'first-to-fourth', source: 'first', target: 'fourth' },
    { id: 'second-to-third', source: 'second', target: 'third' },
  ];
  fs.writeFileSync(file, JSON.stringify({ ...doc, nodes: corners, edges: crossing }));
  const shared = run(['build'], { cwd: project });
  assert.equal(shared.status, 1, 'build passed two lines that run on top of each other.');
  assert.match(shared.stderr, /run on top of each other/);
  assert.equal(shared.stderr.split('\n').filter((line) => line.startsWith('  - ')).length, 1, shared.stderr);
  // A card hides whatever passes under it, so a line from the first card to the third must not cross the second.
  const row = ['first', 'second', 'third'].map((id, index) => ({ id, kind: 'baseCard', title: id, position: { x: index * 420, y: 0 }, pinned: true }));
  fs.writeFileSync(file, JSON.stringify({ ...doc, nodes: row, edges: [{ id: 'past-second', source: 'first', target: 'third' }] }));
  const under = run(['build'], { cwd: project });
  assert.equal(under.status, 1, 'build passed a line that runs behind a card.');
  assert.match(under.stderr, /runs behind the card "second"/);
  assert.equal(under.stderr.split('\n').filter((line) => line.startsWith('  - ')).length, 1, under.stderr);
  fs.writeFileSync(file, good);

  fs.writeFileSync(page, '<!doctype html><title>My own page</title>');
  assert.notEqual(run(['build'], { cwd: project }).status, 0, 'build replaced a page that it did not build.');
  assert.equal(fs.readFileSync(page, 'utf8'), '<!doctype html><title>My own page</title>');
  fs.rmSync(page);

  for (const args of [['build', '--outDir', 'x'], ['init'], ['export-pdf', '010-checkout']]) {
    assert.notEqual(run(args, { cwd: project }).status, 0, `"${args.join(' ')}" should fail.`);
  }
  assert.equal(run(['build', '--help'], { cwd: project }).status, 0, 'build --help failed.');
  assert.ok(!fs.existsSync(page), 'A rejected command or a help request still built a page.');

  const empty = path.join(project, 'empty');
  fs.mkdirSync(empty);
  const nothing = run(['build'], { cwd: empty });
  assert.match(nothing.stderr, /No diagram files in .*presentmydiagrams/);
  assert.deepEqual(listFiles(empty), [], 'A build without diagrams wrote files.');
  fs.rmdirSync(empty);
}

/** Proves that a PDF lands beside the page, and that a stale page is not exported. */
function assertPdfExport(run, project) {
  const folder = path.join(project, FOLDER);
  assert.equal(run(['build'], { cwd: project }).status, 0);
  const exported = run(['export-pdf', '010-checkout'], { cwd: project });
  assert.equal(exported.status, 0, `export-pdf failed:\n${exported.stderr}`);
  assert.ok(fs.readFileSync(path.join(folder, '010-checkout.pdf')).subarray(0, 4).equals(Buffer.from('%PDF')));
  const later = new Date(Date.now() + 5000);
  fs.utimesSync(path.join(folder, '010-checkout.json'), later, later);
  const stale = run(['export-pdf', '010-checkout'], { cwd: project });
  assert.match(stale.stderr, /older than 010-checkout.*build/s);
}

/**
 * Adds the package to a project that already uses an older Vite and React, as most
 * web projects do. npm then places this package's own copies below those, in
 * several folders. An upgrade from an earlier version leaves the same layout.
 *
 * @param {string} tmpDir Folder for the project.
 * @param {string} tarball Packed package.
 * @param {string} vite Version range of the project's own Vite.
 * @param {string[]} flags Extra npm install flags.
 * @returns {string} Path of the page that `build` wrote.
 */
function buildInExistingApp(tmpDir, tarball, vite, flags = []) {
  const appDir = path.join(tmpDir, `existing-app-${vite.replace(/\D/g, '')}`);
  fs.mkdirSync(appDir);
  const devDependencies = { react: '^18.0.0', 'react-dom': '^18.0.0', vite };
  fs.writeFileSync(path.join(appDir, 'package.json'), JSON.stringify({ name: 'pmd-existing-app', version: '1.0.0', private: true, devDependencies }));
  const install = (...args) => runNpm(['install', '--prefer-offline', '--ignore-scripts', '--no-audit', '--no-fund', ...flags, ...args], { cwd: appDir, stdio: 'pipe' });
  install();
  install(tarball);
  const cli = path.join(appDir, 'node_modules', PKG.name, '040-scripts', '110-cli.mjs');
  writeFixture(path.join(appDir, FOLDER));
  // A shell that sets NODE_ENV for development must not change the shared page.
  const env = { ...process.env, NODE_ENV: 'development' };
  execFileSync(process.execPath, [cli, 'build'], { cwd: appDir, env, stdio: 'pipe' });
  const version = JSON.parse(fs.readFileSync(path.join(appDir, 'node_modules', 'vite', 'package.json'), 'utf8')).version;
  assert.ok(`^${version}`.startsWith(vite.slice(0, 2)), `The project's own Vite changed to ${version}, so this check no longer covers a conflict.`);
  const built = path.join(appDir, FOLDER, 'index.html');
  // React prints this warning only in its development build.
  assert.ok(!fs.readFileSync(built, 'utf8').includes('Each child in a list should have'), 'build shipped the development build of React.');
  return built;
}

/**
 * Runs the end-to-end tarball packaging, install, command, and browser check.
 *
 * @returns {Promise<{ filename: string, sizeBytes: number }>} Package name and page size.
 */
export async function runPackageCheck() {
  const tmpDir = fs.mkdtempSync(path.join(process.env.PMD_CHECK_ROOT || os.tmpdir(), 'pmd-pkg-check-'));
  try {
    const packed = runNpm(['pack', '--pack-destination', tmpDir, '--json'], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    const [{ filename }] = JSON.parse(packed);
    const tarball = path.join(tmpDir, filename);
    assert.ok(fs.existsSync(tarball), `Missing packed tarball: ${tarball}`);

    const consumerDir = path.join(tmpDir, 'consumer');
    fs.mkdirSync(consumerDir);
    fs.writeFileSync(path.join(consumerDir, 'package.json'), JSON.stringify({ name: 'pmd-smoke-consumer', version: '1.0.0', private: true }));

    runNpm(['install', '--prefer-offline', '--ignore-scripts', '--no-audit', '--no-fund', tarball], {
      cwd: consumerDir,
      stdio: 'pipe',
    });

    const bins = fs.readdirSync(path.join(consumerDir, 'node_modules', '.bin'));
    assert.ok(bins.includes(PKG.name), `Installed package is missing the ${PKG.name} command.`);
    assert.ok(!bins.includes('pmd'), 'The package claims the command name of another package.');

    // Windows needs the batch shim to exist, but runs the script behind it here.
    const shim = path.join(consumerDir, 'node_modules', '.bin', PKG.name);
    const isWindows = process.platform === 'win32';
    if (isWindows) assert.ok(fs.existsSync(`${shim}.cmd`), `Installed package is missing ${PKG.name}.cmd.`);
    const cli = path.join(consumerDir, 'node_modules', PKG.name, '040-scripts', '110-cli.mjs');
    const [command, prefix] = isWindows ? [process.execPath, [cli]] : [shim, []];
    const run = (args, options = {}) => spawnSync(command, [...prefix, ...args], { cwd: consumerDir, encoding: 'utf8', ...options });
    const pmd = (args) => execFileSync(command, [...prefix, ...args], { cwd: consumerDir, encoding: 'utf8' });

    assert.equal(pmd(['--version']).trim(), PKG.version);
    assertInstructions(pmd);

    // A space and a non-English letter are common in company folder names.
    const project = path.join(consumerDir, 'my project ü');
    fs.mkdirSync(project);
    const builtHtml = assertBuild(run, project);
    for (const name of Object.keys(PKG.dependencies)) {
      // The build links these folders into a temporary folder. Removing it must not follow the links.
      assert.ok(fs.existsSync(path.join(consumerDir, 'node_modules', name, 'package.json')), `build deleted the installed ${name}.`);
    }

    // A shared file must not name the computer that built it. Skip short generic hostnames
    // such as "Mac" that appear inside normal JS/browser strings (for example, MacIntel).
    const hostname = os.hostname();
    const localStrings = [
      tmpDir,
      fs.realpathSync(tmpDir),
      path.basename(tmpDir),
      os.homedir(),
      ...(hostname.length > 4 ? [hostname] : []),
      'present-my-diagrams-build-',
    ];
    const html = fs.readFileSync(builtHtml, 'utf8');
    for (const local of localStrings) {
      for (const form of [local, local.replaceAll('\\', '/'), local.replaceAll('\\', '\\\\')]) {
        assert.ok(!html.includes(form), `The built page names a local folder: ${form}`);
      }
    }
    const sizeBytes = fs.statSync(builtHtml).size;
    await assertViewerOpens(builtHtml, path.dirname(builtHtml));
    assertPdfExport(run, project);
    assertCautious(run, project);

    // The security page names the one install script that users receive.
    const installed = JSON.parse(fs.readFileSync(path.join(consumerDir, 'package-lock.json'), 'utf8')).packages;
    const scripted = Object.keys(installed)
      .filter((location) => installed[location].hasInstallScript)
      .map((location) => location.split('node_modules/').pop())
      .filter((name) => name !== 'fsevents');
    assert.deepEqual(scripted, [], `Users receive install scripts from: ${scripted.join(', ')}`);

    // The enterprise page promises a parts list from npm itself.
    const sbom = JSON.parse(runNpm(['sbom', '--sbom-format', 'cyclonedx'], { cwd: consumerDir, encoding: 'utf8', stdio: 'pipe' }));
    assert.ok(sbom.components.some((part) => part.name === PKG.name), 'npm sbom does not list the package.');

    for (const [vite, flags] of [['^6.0.0', []], ['^5.0.0', ['--legacy-peer-deps']]]) {
      // The second npm setting installs no peer packages, so a plugin can pick up the project's older Vite.
      const page = buildInExistingApp(tmpDir, tarball, vite, flags);
      await assertViewerOpens(page, path.dirname(page));
    }
    return { filename, sizeBytes };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

if (isCommand(import.meta.url)) {
  const { filename, sizeBytes } = await runPackageCheck();
  console.log(`Package check passed (${filename} -> ${FOLDER}/index.html ${(sizeBytes / 1024).toFixed(1)} kB).`);
}
