/**
 * Runs the CodeQL analysis of GitHub's code scanning on this computer.
 *
 * Architectural Purpose:
 *   Shows a finding, or proves a fix, before a push publishes anything.
 *
 * Approach & Invariants:
 *   Matches the default setup on GitHub: the same CodeQL version, both languages, and
 *   the `code-scanning` queries. Analyzes a copy of the files that Git does not ignore,
 *   so built pages and installed packages stay out, as in a clean checkout.
 *   `npm run verify` leaves this check out, because it needs a 3 GB install.
 *
 * Usage: npm run check:codeql [-- <folder with an exported checkout>]
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { CODEQL_BIN, CODEQL_VERSION } from '../040-scripts/170-setup-codeql.mjs';
import { ROOT, isCommand } from '../040-scripts/060-project-files.mjs';

const ARTIFACTS_DIR = path.join(ROOT, '.verify-artifacts');
// The languages of the default setup, each with its query pack and suite name.
const LANGUAGES = [
  ['javascript-typescript', 'javascript'],
  ['actions', 'actions'],
];
// Findings that the owner dismissed on GitHub. `hash` is the report's `primaryLocationLineHash`, a
// fingerprint of the flagged code, so another flaw of the same rule in the file still counts.
const DISMISSED = [
  {
    rule: 'js/incomplete-url-substring-sanitization',
    file: '090-tests/100-site-check.mjs',
    hash: '875932dbfbd7ae07:1',
    reason: 'A test asserts that the privacy page links to the Cloudflare policy. Nothing is trusted on the result.',
  },
  {
    rule: 'js/regex-injection',
    file: '040-scripts/120-demo-video/record.mjs',
    hash: 'ba8ed46dde0d31fe:1',
    reason: 'The word must equal a clip name in the repository config, which can already run a shell command.',
  },
];

/**
 * Lists the findings of one report that nobody dismissed.
 *
 * @param {{ runs: Array<{ results: object[] }> }} sarif Parsed SARIF report.
 * @param {Array<{ rule: string, file: string, hash: string }>} dismissed Findings to leave out.
 * @returns {string[]} One line per finding: place, rule, and message.
 */
export function listFindings(sarif, dismissed) {
  return sarif.runs
    .flatMap((run) => run.results)
    .map(({ ruleId, message, locations, partialFingerprints }) => {
      const { artifactLocation, region } = locations[0].physicalLocation;
      const hash = partialFingerprints.primaryLocationLineHash;
      return { rule: ruleId, file: artifactLocation.uri, line: region.startLine, hash, text: message.text };
    })
    .filter((found) => !dismissed.some((entry) => ['rule', 'file', 'hash'].every((key) => entry[key] === found[key])))
    .map((found) => `${found.file}:${found.line} ${found.rule}: ${found.text.replace(/\s+/g, ' ')}`);
}

/** Copies every file that Git does not ignore into `target`. */
function copyCheckout(target) {
  const list = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  for (const file of list.split('\0')) {
    // Git also lists a link to a folder, such as a shared `node_modules`, and a deleted file.
    if (!file || !fs.statSync(path.join(ROOT, file), { throwIfNoEntry: false })?.isFile()) continue;
    fs.mkdirSync(path.join(target, path.dirname(file)), { recursive: true });
    fs.copyFileSync(path.join(ROOT, file), path.join(target, file));
  }
}

/**
 * Analyzes a checkout in every language of the default setup.
 *
 * @param {string} [folder] Exported checkout to analyze in place of this one.
 * @returns {string[]} The open findings.
 * @throws {Error} When CodeQL is missing or cannot analyze the files.
 */
export function runCodeqlCheck(folder) {
  if (!fs.existsSync(CODEQL_BIN))
    throw new Error(`CodeQL ${CODEQL_VERSION} is not installed. Run "npm run setup:codeql" once.`);
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'pmd-codeql-'));
  // CodeQL prints its progress on the error stream, which is shown only when a step fails.
  const codeql = (...args) =>
    execFileSync(CODEQL_BIN, args, { stdio: ['ignore', 'ignore', 'pipe'], maxBuffer: 1 << 28 });
  try {
    const source = folder ? path.resolve(folder) : path.join(workspace, 'source');
    if (!folder) copyCheckout(source);
    fs.mkdirSync(ARTIFACTS_DIR, { recursive: true });
    return LANGUAGES.flatMap(([language, pack]) => {
      const database = path.join(workspace, language);
      const report = path.join(ARTIFACTS_DIR, `codeql-${language}.sarif`);
      const suite = `codeql/${pack}-queries:codeql-suites/${pack}-code-scanning.qls`;
      codeql('database', 'create', database, `--language=${language}`, `--source-root=${source}`);
      codeql('database', 'analyze', database, suite, '--format=sarif-latest', `--output=${report}`, '--threads=0');
      const findings = listFindings(JSON.parse(fs.readFileSync(report, 'utf8')), DISMISSED);
      console.log(`CodeQL ${CODEQL_VERSION}, ${language}: ${findings.length} open finding(s).`);
      return findings;
    });
  } finally {
    fs.rmSync(workspace, { recursive: true, force: true });
  }
}

if (isCommand(import.meta.url)) {
  try {
    const findings = runCodeqlCheck(process.argv[2]);
    for (const finding of findings) console.error(finding);
    if (findings.length > 0) process.exit(1);
  } catch (err) {
    console.error(`CodeQL check failed: ${err.stderr?.toString().slice(-4000) || err.message}`);
    process.exit(1);
  }
}
