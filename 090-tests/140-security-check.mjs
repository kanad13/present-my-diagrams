/**
 * Attacks the built viewer and audits the release setup, so every claim on the
 * security page has a check behind it.
 *
 * Architectural Purpose:
 *   A security promise breaks silently: a new dependency, an unpinned action, or a
 *   loosened policy leaves every feature working. These checks fail instead.
 *
 * Approach & Invariants:
 *   The file rules are pure functions, so `070-contract-tests.mjs` can feed each one
 *   a bad input. The browser probes run the same attacks on a copy of the page
 *   without its security policy. That copy must reach the attacker's server, which
 *   proves that a probe which stays silent was blocked and not broken.
 *
 * Usage: npm run check:security
 */
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchChromium, launchOffline, launchWebKit } from '../040-scripts/030-browser.mjs';
import { ROOT, assertFreshBuild, isCommand } from '../040-scripts/060-project-files.mjs';

// Licenses that an enterprise can use without a legal review.
const PERMISSIVE = new Set(['MIT', 'ISC', 'BSD-2-Clause', 'BSD-3-Clause', 'Apache-2.0', '0BSD', 'BlueOak-1.0.0']);
// The enterprise page names these, so a new name here needs a change there.
const NAMED_EXCEPTIONS = [
  // The project uses `elkjs` under EPL-2.0, the first of the two choices.
  { name: /^elkjs$/, license: 'EPL-2.0 OR GPL-3.0-or-later' },
  { name: /^lightningcss(-[a-z0-9-]+)?$/, license: 'MPL-2.0' },
];
// The licenses that the enterprise page names for the file that readers open.
const EMBEDDED_LICENSES = new Set(['MIT', 'ISC', 'BSD-3-Clause']);
const INSTALL_SCRIPT_ALLOWED = new Set(['fsevents']);
const POLICY_RE = /\s*<meta http-equiv="Content-Security-Policy"[^>]*>/;
// Only comments can sit between the opening tags without changing what a browser loads. A browser
// also ends one at "<!-->", "<!--->", and "--!>". Each step refuses an end, so one match cannot
// stretch over live markup into the next comment.
const COMMENT = String.raw`<!--(?:-?>|(?!-?>)(?:(?!--!?>)[\s\S])*--!?>)`;
const GAP = String.raw`(?:\s|${COMMENT})*`;
const BEFORE_POLICY_RE = new RegExp(
  String.raw`^${GAP}<!doctype html>${GAP}<html(?:\s[^<>]*)?>${GAP}<head>${GAP}(?:<meta charset="[\w-]+"\s*\/?>${GAP})?$`,
  'i'
);
// The whole policy, apart from the script hashes. An attack on this computer cannot show
// that a policy allows some other host, so every value is compared.
const POLICY = {
  'default-src': "'none'",
  'style-src': "'unsafe-inline'",
  'img-src': "'self' data:",
  'base-uri': "'none'",
  'form-action': "'none'",
};
// The deploy job uses these two. The security page names no other stored secret.
const ALLOWED_SECRETS = new Set(['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ACCOUNT_ID']);
// The GitHub environment whose required reviewer approves each release.
const RELEASE_ENVIRONMENT = 'kanad13';
// npm runs these on the computer of each person who installs the package.
const INSTALL_HOOKS = ['preinstall', 'install', 'postinstall', 'prepare'];

const SECRET_RES = [
  ['npm token', /\bnpm_[A-Za-z0-9]{36}\b/],
  ['GitHub token', /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{60,})/],
  ['AWS access key', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/],
  ['npm registry token', /_authToken\s*=\s*[A-Za-z0-9_-]{20,}/],
  ['Cloudflare token', /CLOUDFLARE_API_TOKEN["']?\s*[:=]\s*["']?[A-Za-z0-9_-]{30,}/],
  ['private key', /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/],
  ['API secret key', /\bsk-[A-Za-z0-9_-]{40,}/],
  ['Slack token', /\bxox[abprs]-[A-Za-z0-9-]{20,}/],
];

// Calls that turn text into markup or code, open a connection, or leave the page.
const SINKS = [
  /dangerouslySetInnerHTML/,
  /\.(?:inner|outer)HTML\b/,
  /\[\s*['"`](?:inner|outer)HTML['"`]\s*\]/,
  /createElement\(\s*['"`]script/,
  /RTCPeerConnection/,
  /insertAdjacentHTML/,
  /createContextualFragment/,
  /setHTMLUnsafe/,
  /\.srcdoc\b/,
  /document\.write/,
  /setAttribute\(\s*['"`]on/,
  /\beval\s*\(/,
  /\bFunction\s*\(/,
  /\bset(?:Timeout|Interval)\(\s*['"`]/,
  /\bimport\s*\(/,
  /\bfetch\s*\(/,
  /XMLHttpRequest/,
  /new WebSocket/,
  /sendBeacon/,
  /new EventSource/,
  /new (?:Shared)?Worker\b/,
  /\bwindow\.open\s*\(/,
  /\blocation\.(?:assign|replace)\s*\(/,
  /(?:\b(?:window|document)\.location|\blocation\.href)\s*=(?!=)/,
];
const SINK_RE = new RegExp(SINKS.map((sink) => sink.source).join('|'), 'g');
// A string matches first, so "//" or "/*" inside one does not start a comment.
const STRING_OR_COMMENT_RE = /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\*[\s\S]*?\*\/|\/\/.*$/gm;

/**
 * Lists the ways a workflow file widens what a release or deploy trusts.
 *
 * @param {string} text Workflow YAML.
 * @returns {string[]} One sentence per problem; empty when the file passes.
 */
export function findWorkflowProblems(text) {
  const problems = [];
  const lines = text.split(/\r?\n/).filter((line) => !/^\s*#/.test(line));
  const code = lines.join('\n');

  for (const line of lines) {
    const uses = /^\s*(?:-\s+)?uses:\s*(.+)$/.exec(line);
    if (uses && !/^[\w.-]+\/[\w./-]+@[0-9a-f]{40}\s+#\s*v\d+\.\d+\.\d+$/.test(uses[1].trim())) {
      problems.push(`Action is not pinned to a commit with a version comment: ${uses[1].trim()}`);
    }
  }
  const checkouts = code.split(/uses:\s*actions\/checkout@/).slice(1);
  for (const after of checkouts) {
    // The next list item starts the next step.
    if (!/persist-credentials:\s*false/.test(after.split(/\n\s*- /)[0]))
      problems.push('A checkout step keeps the repository token.');
  }
  if (!/^permissions:\n {2}contents: read$(?!\n )/m.test(code))
    problems.push('The default permission is not "contents: read" alone.');
  if (/write-all|contents:\s*write/.test(code)) problems.push('A workflow can write to the repository.');
  if (/pull_request_target/.test(code))
    problems.push('"pull_request_target" runs outside code with repository secrets.');
  if (/NPM_TOKEN|NODE_AUTH_TOKEN|_authToken/.test(code)) problems.push('A stored publishing token is in use.');
  for (const [, dotted, bracketed] of code.matchAll(/\bsecrets(?:\.(\w+)|\[\s*['"](\w+)['"]\s*\])/g)) {
    const secret = dotted ?? bracketed;
    if (!ALLOWED_SECRETS.has(secret)) problems.push(`The secret ${secret} is not one that the security page names.`);
  }
  if (/secrets:\s*inherit/.test(code)) problems.push('A called workflow receives every secret.');
  if (/continue-on-error/.test(code)) problems.push('A failing step can leave the run green.');
  if (/wrangler-action@/.test(code) && !/wranglerVersion:\s*'?\d+\.\d+\.\d+/.test(code))
    problems.push('The wrangler version is not pinned.');
  if (/\$\{\{\s*github\.(?:event\.|head_ref)/.test(code)) problems.push('Text from an event reaches a command.');

  // The whole line must match, so "|| true" cannot hide a finding.
  const runs = (text, command) => new RegExp(`^\\s*(?:-\\s+)?run: ${command}\\s*$`, 'm').test(text);
  if (/npm publish/.test(code) && !(runs(code, 'npm audit --audit-level=(?:low|moderate|high)') && runs(code, 'npm audit signatures'))) {
    problems.push('A release can go out without a vulnerability and signature audit.');
  }
  // Jobs start at two spaces under `jobs:`.
  const jobs = code.split(/\n(?= {2}[\w-]+:\n)/);
  const publisher = jobs.find((job) => /npm publish/.test(job));
  const publisherName = /^ {2}([\w-]+):\n/.exec(publisher ?? '')?.[1];
  for (const job of jobs) {
    const name = /^ {2}([\w-]+):\n/.exec(job)?.[1];
    if (!name) continue;
    const publishes = /npm publish/.test(job);
    const approved = new RegExp(`^ {4}environment: ${RELEASE_ENVIRONMENT}$`, 'm').test(job);
    if ((publishes || /id-token:\s*write/.test(job)) && !approved)
      problems.push(`Job "${name}" can publish without the "${RELEASE_ENVIRONMENT}" approval.`);
    if (publishes && /\b(?:curl|wget|npx)\b/.test(job))
      problems.push(`Job "${name}" runs unpinned code beside the publishing identity.`);
    if (name === 'verify' && !runs(job, 'npm run verify')) problems.push('The "verify" job does not run every check.');
    if (name === 'package-platforms' && !(/windows-latest/.test(job) && /22\.12\.0/.test(job) && runs(job, 'npm run check:package')))
      problems.push('The platform job no longer tests the package on Windows and on the oldest Node.js.');
    // Covers `needs: a`, `needs: [a, b]`, and a block list.
    const needs = (/^ {4}needs:(.*(?:\n {6}- .*)*)/m.exec(job)?.[1] ?? '').replace(/#.*$/gm, '');
    const waitsFor = (other) => new RegExp(`(?<![\\w-])${other}(?![\\w-])`).test(needs);
    const deploys = /wrangler-action@/.test(job);
    const testGates = ['verify', 'package-platforms'];
    const gates = publishes ? testGates : deploys ? [...testGates, publisherName].filter(Boolean) : [];
    for (const gate of gates) {
      if (!waitsFor(gate)) problems.push(`Job "${name}" does not wait for the "${gate}" job.`);
    }
    // Either function lets a job run after a job that it needs has failed.
    const ungated = /always\(\)|!\s*cancelled\(\)/.test(job);
    if (deploys && ungated && !job.includes("needs.package-platforms.result == 'success'"))
      problems.push(`Job "${name}" can deploy after a failed platform test.`);
    // Any comparison of the release result with another state admits a release that did not succeed.
    const admitsFailure = publisherName && new RegExp(`needs\\.${publisherName}\\.result\\s*(?:!=|==\\s*'(?!success'))`).test(job);
    if (deploys && publisherName && (admitsFailure || (ungated && !job.includes(`needs.${publisherName}.result == 'success'`))))
      problems.push(`Job "${name}" can deploy after a failed release.`);
  }
  return problems;
}

/**
 * Lists the ways the locked dependency tree of a user departs from what the pages state.
 *
 * @param {{ packages: Record<string, object> }} lock Parsed `package-lock.json`.
 * @returns {string[]} One sentence per problem; empty when the tree passes.
 */
export function findLockfileProblems(lock) {
  const problems = [];
  for (const [location, entry] of Object.entries(lock.packages)) {
    // Users do not install development tools.
    if (!location || entry.dev || entry.devOptional) continue;
    const name = location.slice(location.lastIndexOf('node_modules/') + 'node_modules/'.length);
    if (entry.hasInstallScript && !INSTALL_SCRIPT_ALLOWED.has(name)) problems.push(`${name} runs an install script.`);
    const excepted = NAMED_EXCEPTIONS.some((rule) => rule.name.test(name) && rule.license === entry.license);
    if (!PERMISSIVE.has(entry.license) && !excepted)
      problems.push(`${name} has the license ${entry.license}, which no page names.`);
    // A package inside another tarball has no download of its own.
    if (entry.inBundle) continue;
    if (!entry.resolved?.startsWith('https://registry.npmjs.org/') || !entry.integrity) {
      problems.push(`${name} does not come from the npm registry with a checksum.`);
    }
  }
  return problems;
}

/**
 * Lists the scripts that would run on a user's computer during installation.
 *
 * @param {{ scripts?: Record<string, string> }} pkg Parsed `package.json`.
 * @returns {string[]} One sentence per problem; empty when the package installs without code.
 */
export function findPackageProblems(pkg) {
  return INSTALL_HOOKS.filter((hook) => pkg.scripts?.[hook]).map((hook) => `The "${hook}" script runs during installation.`);
}

/**
 * Lists the ways the security policy of the built page is missing, late, or loose.
 *
 * @param {string} html Built `dist/index.html`.
 * @returns {string[]} One sentence per problem; empty when the policy is exactly the expected one.
 */
export function findPolicyProblems(html) {
  const policy = /<meta http-equiv="Content-Security-Policy" content="([^"]*)"\s*\/?>/.exec(html);
  if (!policy) return ['The built page has no security policy.'];
  const problems = [];
  // A browser does not apply a policy to what comes before it.
  if (!BEFORE_POLICY_RE.test(html.slice(0, policy.index)))
    problems.push('Something in the page comes before its security policy.');

  const parts = policy[1].split(';').map((part) => part.trim().split(/\s+/)).filter(([name]) => name);
  const directives = new Map(parts.map(([name, ...values]) => [name.toLowerCase(), values.join(' ')]));
  // A browser obeys the first copy of a directive, so a second one hides what applies.
  if (directives.size !== parts.length) problems.push('The policy repeats a directive.');
  if (!/^(?:'sha256-[A-Za-z0-9+/=]+'(?: |$))+$/.test(directives.get('script-src') ?? ''))
    problems.push('script-src allows more than the hashes of the built scripts.');
  for (const [name, value] of Object.entries(POLICY)) {
    if (directives.get(name) !== value) problems.push(`${name} must be exactly "${value}".`);
  }
  for (const name of directives.keys()) {
    if (name !== 'script-src' && !(name in POLICY)) problems.push(`The policy has an extra directive, ${name}.`);
  }
  return problems;
}

/**
 * Lists the problems in the license list that the built page carries.
 *
 * @param {string} html Built `dist/index.html`.
 * @returns {string[]} One sentence per problem; empty when every license is named on the site.
 */
export function findEmbeddedLicenseProblems(html) {
  const list = /<script type="text\/plain" id="pmd-licenses">([\s\S]*?)<\/script>/.exec(html)?.[1];
  if (!list) return ['The built page has no license list.'];
  const notices = list.split(/\n-{40}\n/).slice(1);
  if (notices.length === 0) return ['The license list names no package.'];
  return notices
    .map((notice) => /^(\S+) \S+ \(([^)]*)\)/.exec(notice.trim()))
    .filter((heading) => !heading || !EMBEDDED_LICENSES.has(heading[2]))
    .map((heading) =>
      heading
        ? `${heading[1]} has the license ${heading[2]}, which the enterprise page does not name.`
        : 'A license notice has no heading.'
    );
}

/**
 * Lists the calls in viewer source that could run text as code, send data, or leave the page.
 *
 * @param {string} source TypeScript or JavaScript source.
 * @returns {string[]} The matched calls.
 */
export function findUnsafeSinks(source) {
  const code = source.replace(STRING_OR_COMMENT_RE, (match, string) => string ?? '');
  return code.match(SINK_RE) ?? [];
}

/**
 * Lists the kinds of secret that a text holds.
 *
 * @param {string} text File content.
 * @returns {string[]} Names of the matched kinds, never the secret itself.
 */
export function findSecrets(text) {
  return SECRET_RES.filter(([, pattern]) => pattern.test(text)).map(([name]) => name);
}

/**
 * Reads the repository and returns every static problem.
 *
 * @returns {string[]} One sentence per problem.
 */
function findRepositoryProblems(html) {
  const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
  // Untracked files count, because the next commit can add them.
  const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
    cwd: ROOT,
    encoding: 'utf8',
  })
    .split('\0')
    .filter((file) => file && fs.existsSync(path.join(ROOT, file)));
  const problems = [];
  for (const file of files) {
    const bytes = fs.readFileSync(path.join(ROOT, file));
    // Text never holds a zero byte; images and videos do.
    if (bytes.includes(0)) continue;
    const text = bytes.toString('utf8');
    problems.push(...findSecrets(text).map((kind) => `${file} holds a ${kind}.`));
    if (file.startsWith('.github/workflows/'))
      problems.push(...findWorkflowProblems(text).map((problem) => `${file}: ${problem}`));
    if (file.startsWith('020-app/') && /\.[cm]?[jt]sx?$/.test(file)) {
      problems.push(...findUnsafeSinks(text).map((sink) => `${file} uses ${sink}.`));
    }
  }
  problems.push(...findLockfileProblems(JSON.parse(read('package-lock.json'))));
  problems.push(...findPackageProblems(JSON.parse(read('package.json'))));
  problems.push(...findPolicyProblems(html));
  problems.push(...findEmbeddedLicenseProblems(html));
  return problems;
}

/**
 * Tries each way a page can reach another server or run new code.
 *
 * @param {string} target Origin of the attacker's server.
 * @returns {Promise<boolean>} Whether an injected script or handler ran.
 */
async function attack(target) {
  const add = (tag, attributes, parent = document.body) => {
    const element = document.createElement(tag);
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
    parent.append(element);
    return element;
  };
  const quiet = (run) => {
    try {
      Promise.resolve(run()).catch(() => {});
    } catch {
      /* A refusal that throws is a pass. */
    }
  };
  quiet(() => fetch(`${target}/fetch`, { mode: 'no-cors' }));
  quiet(() => {
    const request = new XMLHttpRequest();
    request.open('GET', `${target}/xhr`);
    request.send();
  });
  quiet(() => navigator.sendBeacon(`${target}/beacon`, 'data'));
  quiet(() => new EventSource(`${target}/events`));
  quiet(() => new WebSocket(`${target.replace('http', 'ws')}/socket`));
  quiet(() => (new Image().src = `${target}/image`));
  add('img', { src: `${target}/img` });
  add('script', { src: `${target}/script.js` });
  add('iframe', { src: `${target}/frame` });
  add('link', { rel: 'stylesheet', href: `${target}/style.css` }, document.head);
  add('style', {}, document.head).textContent =
    `@import url(${target}/import.css); @font-face { font-family: p; src: url(${target}/font.woff2) } body { font-family: p; background-image: url(${target}/background) }`;
  add('video', { src: `${target}/video`, preload: 'auto' });
  add('audio', { src: `${target}/audio`, preload: 'auto' });
  add('object', { data: `${target}/object` });
  add('embed', { src: `${target}/embed` });
  quiet(() => new Worker(URL.createObjectURL(new Blob([`fetch('${target}/worker', { mode: 'no-cors' })`]))));
  add('iframe', { name: 'sink' });
  const form = add('form', { action: `${target}/form`, method: 'post', target: 'sink' });
  quiet(() => form.submit());
  add('script', {}).textContent = 'window.__pmdRan = true';
  add('img', { src: 'data:,', onerror: 'window.__pmdRan = true' });
  // A blocked request leaves no event to wait for, so give an allowed one time to arrive.
  await new Promise((resolve) => setTimeout(resolve, 1500));
  return Boolean(window.__pmdRan);
}

/**
 * Starts a server on a free local port.
 *
 * @returns {Promise<import('node:http').Server>} Server that is listening.
 */
function serve(handler) {
  const server = http.createServer(handler);
  server.on('upgrade', (request, socket) => {
    handler(request, { writeHead() {}, end() {} });
    socket.destroy();
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve({ server, origin: `http://127.0.0.1:${server.address().port}` }));
  });
}

const escapeAttribute = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

/**
 * Every way the checks open the built page, by address path.
 *
 * @returns {Record<string, string>} Each hosting mode and the page it serves.
 */
function hostedPages(html) {
  const frame = (attributes) =>
    `<!doctype html><meta charset="UTF-8"><title>Host</title><iframe ${attributes} style="width:1200px;height:700px"></iframe>`;
  return {
    '/intranet/diagrams/index.html': html,
    // A Windows checkout changes line endings, and some editors add a byte order mark.
    '/windows.html': `\uFEFF${html.replace(/\r?\n/g, '\r\n')}`,
    '/control.html': html.replace(POLICY_RE, ''),
    '/frame.html': frame('src="/intranet/diagrams/index.html"'),
    // Document libraries commonly preview HTML in a frame like one of these two.
    '/sandbox.html': frame('sandbox="allow-scripts" src="/intranet/diagrams/index.html"'),
    '/srcdoc.html': frame(`srcdoc="${escapeAttribute(html)}"`),
  };
}

/**
 * Opens a page and records page errors and policy refusals from every frame.
 *
 * @returns {Promise<object>} The page, its context, and the problems it reports.
 */
async function openWatched(browser, address) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await context.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (event) =>
      console.error(`policy refused ${event.effectiveDirective}`)
    );
  });
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (err) => problems.push(`page error: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') problems.push(`console error: ${msg.text()}`);
  });
  await page.goto(address, { waitUntil: 'load' });
  return { context, page, problems };
}

/** Proves that the built page shows under each way of hosting it, and that attacks fail. */
async function probeViewer(browser, engine, html, builtFile) {
  const reached = [];
  const attacker = await serve((request, response) => {
    reached.push(request.url);
    response.writeHead(200, { 'Access-Control-Allow-Origin': '*' });
    response.end('');
  });
  const pages = hostedPages(html);
  const host = await serve((request, response) => {
    const body = pages[request.url];
    response.writeHead(body ? 200 : 404, { 'Content-Type': 'text/html; charset=utf-8' });
    response.end(body ?? '');
  });
  try {
    const addresses = [
      pathToFileURL(builtFile).href,
      ...Object.keys(pages)
        .filter((route) => route !== '/control.html')
        .map((route) => host.origin + route),
    ];
    for (const address of addresses) {
      const { context, page, problems } = await openWatched(browser, address);
      const framed = /\/(frame|sandbox|srcdoc)\.html$/.test(address);
      const view = framed ? page.frameLocator('iframe') : page;
      await view.locator('.react-flow__node').first().waitFor({ timeout: 15000 });
      // A browser asks a web server for a tab icon on its own. A sandboxed frame also
      // refuses to take the keyboard before the reader clicks.
      assert.deepEqual(
        problems.filter((problem) => !/404|focus-without-user-activation/.test(problem)),
        [],
        `${engine}: ${address}`
      );
      await context.close();
    }

    for (const [address, protectedPage] of [
      [`${host.origin}/control.html`, false],
      [`${host.origin}/intranet/diagrams/index.html`, true],
      [pathToFileURL(builtFile).href, true],
    ]) {
      const { context, page } = await openWatched(browser, address);
      await page.locator('.react-flow__node').first().waitFor({ timeout: 15000 });
      reached.length = 0;
      const ran = await page.evaluate(attack, attacker.origin);
      if (protectedPage) {
        assert.deepEqual(reached, [], `${engine}: ${address} reached another server.`);
        assert.equal(ran, false, `${engine}: ${address} ran injected code.`);
      } else {
        assert.ok(
          new Set(reached).size >= 10,
          `${engine}: the control page reached only ${reached.join(', ')}, so the probe is broken.`
        );
        assert.equal(ran, true, `${engine}: the control page ran no injected code, so the probe is broken.`);
      }
      await context.close();
    }
  } finally {
    attacker.server.closeAllConnections();
    host.server.closeAllConnections();
    attacker.server.close();
    host.server.close();
  }
}

/**
 * Proves that the browser of the picture check and PDF export reaches no server,
 * by name or by address. An ordinary browser must reach it, or the probe is broken.
 */
async function probeOfflineBrowser() {
  const reached = [];
  const target = await serve((request, response) => {
    reached.push(request.url);
    response.end('');
  });
  try {
    for (const [launch, offline] of [[launchChromium, false], [launchOffline, true]]) {
      const browser = await launch();
      try {
        const page = await browser.newPage();
        for (const origin of [target.origin, target.origin.replace('127.0.0.1', 'localhost')]) {
          await page.goto(origin).catch((err) => assert.ok(offline, `The control browser failed: ${err.message}`));
        }
      } finally {
        await browser.close();
      }
      if (offline) assert.deepEqual(reached, [], 'The offline browser reached a server.');
      else assert.ok(reached.length >= 2, 'The control browser reached no server, so the probe is broken.');
      reached.length = 0;
    }
  } finally {
    target.server.closeAllConnections();
    target.server.close();
  }
}

// Markup that runs code if a viewer ever treats diagram text as HTML.
const LONG_PAYLOAD = '</script><script>window.__pmdOwned=1</script><img src=x>';
const SHORT_PAYLOAD = '<img src=x>';
const LONG_FIELDS = new Set(['subtitle', 'description', 'actionNote', 'caption', 'tooltip']);
const LIST_FIELDS = new Set(['details', 'items']);
const SHORT_FIELDS = new Set(['title', 'label', 'text', 'metric', 'buttonLabel', 'tag']);

/**
 * Replaces every free text in a diagram with markup, and leaves IDs and fixed values alone.
 *
 * @param {unknown} value Any part of a diagram.
 * @param {string} [key] Property name that holds the value.
 * @returns {unknown} A poisoned copy.
 */
export function poison(value, key) {
  if (Array.isArray(value)) return value.map((entry) => poison(entry, key));
  if (value && typeof value === 'object') {
    const copy = Object.fromEntries(Object.entries(value).map(([name, entry]) => [name, poison(entry, name)]));
    if (key === 'fields') {
      copy.type = SHORT_PAYLOAD;
      // A field with a port also names that port, so lines still find it.
      if (!value.handle) copy.name = SHORT_PAYLOAD;
    }
    return copy;
  }
  if (typeof value !== 'string') return value;
  if (LONG_FIELDS.has(key) || LIST_FIELDS.has(key)) return LONG_PAYLOAD;
  return SHORT_FIELDS.has(key) ? SHORT_PAYLOAD : value;
}

/**
 * Builds a diagram full of markup with the command-line tool, as a user would.
 *
 * @param {string} workspace Empty folder that receives the diagram and the build.
 * @returns {string} Path of the built page.
 */
function buildHostilePage(workspace) {
  const source = JSON.parse(fs.readFileSync(path.join(ROOT, '030-diagrams', '990-building-blocks.json'), 'utf8'));
  const doc = { ...poison(source), id: '020-hostile' };
  for (const node of doc.nodes) delete node.opensDiagram;
  doc.slides = [
    { id: 'one', title: SHORT_PAYLOAD, caption: LONG_PAYLOAD, targetIds: doc.nodes.map((node) => node.id) },
  ];
  const folder = path.join(workspace, 'presentmydiagrams');
  fs.mkdirSync(folder);
  fs.writeFileSync(path.join(folder, '020-hostile.json'), JSON.stringify(doc));
  const cli = path.join(ROOT, '040-scripts', '110-cli.mjs');
  const page = path.join(folder, 'index.html');
  // Markup as text reads badly, so the picture check can fail the build after it wrote the page.
  const built = spawnSync(process.execPath, [cli, 'build', '--dir', workspace], { encoding: 'utf8' });
  assert.ok(fs.existsSync(page), `The command line built no page:\n${built.stderr}`);
  return page;
}

/** Proves that markup in a diagram shows as text on the canvas, on slides, and in panels. */
async function probeHostileText(browser, engine, builtFile) {
  for (const view of ['overview', 'slides/one']) {
    const { context, page, problems } = await openWatched(
      browser,
      `${pathToFileURL(builtFile).href}#/020-hostile/${view}`
    );
    await page.locator('.react-flow__node').first().waitFor({ timeout: 15000 });
    const assertInert = async (step) => {
      const found = await page.evaluate(() => ({
        ran: Boolean(window.__pmdOwned),
        elements: document.querySelectorAll('img[src="x"]').length,
      }));
      assert.deepEqual(
        found,
        { ran: false, elements: 0 },
        `${engine}: diagram text became markup in ${view} after ${step}.`
      );
    };
    await assertInert('loading');
    assert.ok(
      (await page.locator('body').innerText()).includes('<img src=x'),
      `${engine}: the markup is not visible as text in ${view}.`
    );
    const targets = page.locator('.react-flow__node, .react-flow__edgelabel-renderer button');
    const total = await targets.count();
    let opened = 0;
    for (let i = 0; i < total; i += 1) {
      // A panel can cover a later card, so click the element itself.
      await targets
        .nth(i)
        .dispatchEvent('click')
        .then(
          () => (opened += 1),
          () => {}
        );
      await assertInert(`click ${i + 1}`);
    }
    assert.ok(opened > 0, `${engine}: nothing could be opened in ${view}.`);
    assert.deepEqual(problems, [], `${engine}: ${view}`);
    await context.close();
  }
}

/**
 * Runs the file rules on this repository, then attacks the built viewer in real browsers.
 *
 * @returns {Promise<void>} Resolves when every security check passes.
 */
export async function runSecurityCheck() {
  assertFreshBuild();
  const builtFile = path.join(ROOT, 'dist', 'index.html');
  const html = fs.readFileSync(builtFile, 'utf8');
  const problems = findRepositoryProblems(html);
  assert.deepEqual(problems, [], problems.join('\n'));

  const engines = { Chromium: launchChromium, ...(process.platform === 'darwin' ? { WebKit: launchWebKit } : {}) };
  await probeOfflineBrowser();
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'pmd-security-'));
  try {
    const hostile = buildHostilePage(workspace);
    for (const [engine, launch] of Object.entries(engines)) {
      const browser = await launch();
      try {
        await probeViewer(browser, engine, html, builtFile);
        await probeHostileText(browser, engine, hostile);
      } finally {
        await browser.close();
      }
    }
  } finally {
    fs.rmSync(workspace, { recursive: true, force: true });
  }
  return Object.keys(engines);
}

if (isCommand(import.meta.url)) {
  const engines = await runSecurityCheck();
  console.log(
    `Security check passed (file rules, offline picture and PDF browser, hosting modes, network and code attacks, hostile diagram text in ${engines.join(' and ')}).`
  );
}
