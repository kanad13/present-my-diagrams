/**
 * Validates folder numbering, required files, links, indexes, and banned banners.
 *
 * Architectural Purpose:
 *   Keeps the repository navigable for a reader or agent who starts at any README.
 *
 * Approach & Invariants:
 *   Looks only at files that Git tracks or would track, so editor and system files
 *   on one machine never fail the check. Allows only known files and tool folders at
 *   the root. Reads links after removing code samples.
 *   Names must match exactly, because Linux treats `Readme.md` and `README.md` as
 *   different files and macOS does not.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, SCHEMA_FILE, isCommand } from '../040-scripts/060-project-files.mjs';

const KEBAB_NUMBERED_RE = /^\d{3}-[a-z0-9]+(-[a-z0-9]+)*$/;
const FOLDER_FILES = ['README.md', 'AGENTS.md'];
const ROOT_FILES = new Set([
  ...FOLDER_FILES,
  '.gitignore',
  'demo-video.config.mjs',
  'LICENSE',
  'index.html',
  'package-lock.json',
  'package.json',
  'tsconfig.json',
  'vite.config.ts',
  'wrangler.jsonc',
]);
const ROOT_DOT_FOLDERS = new Set(['.github']);
// Viewer source files keep their component names instead of numbers. The demo video
// scripts are copies that import each other by name.
const UNNUMBERED_FOLDERS = ['020-app', '040-scripts/120-demo-video'];

// Rule files may quote these labels, so AGENTS.md is exempt.
const BANNER_RES = [
  /^\s*(?:[-*]\s+)?(?:#+\s+)?\**last (?:verified|updated|reviewed|modified)\b\**\s*:/im,
  /^\s*(?:[-*]\s+)?(?:#+\s+)?\**status\s*:?\**\s*:?\s*(?:accepted|draft|proposed|superseded|deprecated|final)\b/im,
];

function listProjectFiles(rootDir) {
  if (fs.existsSync(path.join(rootDir, '.git'))) {
    return execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: rootDir, encoding: 'utf8' })
      .split('\0')
      .filter((file) => file && fs.existsSync(path.join(rootDir, file)));
  }
  // A download without Git holds installed packages too. Plain names in `.gitignore` are enough to skip them.
  const ignoreFile = path.join(rootDir, '.gitignore');
  const ignored = new Set(fs.existsSync(ignoreFile) ? fs.readFileSync(ignoreFile, 'utf8').split(/\r?\n/).map((line) => line.replace(/\/$/, '')) : []);
  return fs
    .readdirSync(rootDir, { recursive: true, withFileTypes: true })
    .filter((entry) => !entry.isDirectory())
    .map((entry) => path.relative(rootDir, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'))
    .filter((file) => !file.split('/').some((part) => ignored.has(part)));
}

/** Removes fenced blocks, and optionally inline code, so samples are not read as links. */
function stripCode(markdown, { inline }) {
  let fence = null;
  const lines = markdown.split('\n').map((line) => {
    const marker = /^\s*(`{3,}|~{3,})(.*)$/.exec(line);
    if (fence) {
      if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) fence = null;
      return '';
    }
    if (marker && !marker[2].includes('`')) {
      fence = marker[1];
      return '';
    }
    return line;
  });
  const text = lines.join('\n');
  return inline ? text.replace(/(`+)(?!`)[\s\S]*?[^`]\1(?!`)/g, '') : text;
}

/**
 * Lists the anchors that GitHub creates for the headings of a file.
 *
 * @param {string} markdown File content.
 * @returns {Set<string>} Anchor names without `#`.
 */
export function listAnchors(markdown) {
  const text = stripCode(markdown, { inline: false });
  const anchors = new Set([...text.matchAll(/<a\s[^>]*?\b(?:id|name)=["']([^"']+)["']/gi)].map((match) => match[1]));
  // A line of `=` or `-` under a text also makes a heading.
  for (const [, marked, underlined] of text.matchAll(/^#{1,6}\s+(.+?)\s*#*\s*$|^(?![#>|\s-])(.+)\n(?:=+|-+)\s*$/gm)) {
    const heading = marked ?? underlined;
    const slug = heading
      .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\p{M}_\s-]/gu, '')
      .replace(/\s/g, '-');
    let name = slug;
    for (let copy = 1; anchors.has(name); copy += 1) name = `${slug}-${copy}`;
    anchors.add(name);
  }
  return anchors;
}

/**
 * Lists the link and image targets of a file.
 *
 * @param {string} markdown File content.
 * @returns {string[]} Targets from inline links, reference definitions, and HTML.
 */
export function listLinks(markdown) {
  const text = stripCode(markdown, { inline: true });
  return [
    ...text.matchAll(/\]\(\s*(?:<([^>]*)>|([^\s()]*(?:\([^\s()]*\)[^\s()]*)*))(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/g),
    ...text.matchAll(/^\s{0,3}\[[^\]]+\]:\s*(?:<([^>]*)>|(\S+))/gm),
    ...text.matchAll(/<(?:a|img)\b[^>]*?\b(?:href|src)=(?:"([^"]*)"|'([^']*)')/gi),
  ].map((match) => match[1] ?? match[2]);
}

/**
 * Checks one repository tree.
 *
 * @param {string} [rootDir] Repository root.
 * @returns {string[]} One message per problem; empty when the tree is valid.
 */
export function runStructureCheck(rootDir = ROOT) {
  const errors = [];
  const files = listProjectFiles(rootDir);
  const known = new Set(files);
  const folders = new Set(['.']);
  for (const file of files) {
    for (let dir = path.posix.dirname(file); dir !== '.'; dir = path.posix.dirname(dir)) folders.add(dir);
  }
  const exists = (target) => known.has(target) || folders.has(target);
  const read = (file) => fs.readFileSync(path.join(rootDir, file), 'utf8');

  const checkName = (name, place) => {
    const number = Number(name.slice(0, 3));
    if (!KEBAB_NUMBERED_RE.test(name)) errors.push(`${place}: name must look like 010-kebab-case`);
    else if (number === 0 || number % 10 !== 0) errors.push(`${place}: number must be a multiple of 10 above 0`);
  };

  for (const folder of folders) {
    if (folder !== '.') {
      const top = folder.split('/')[0];
      if (top.startsWith('.')) {
        if (folder === top && !ROOT_DOT_FOLDERS.has(top)) errors.push(`${folder}: unexpected folder at the root`);
        continue;
      }
      checkName(path.posix.basename(folder), folder);
    }
    for (const name of FOLDER_FILES) {
      if (!known.has(path.posix.join(folder, name))) errors.push(`${folder}: ${name} is missing`);
    }
  }

  const linksOf = new Map();
  for (const file of files) {
    const folder = path.posix.dirname(file);
    const name = path.posix.basename(file);
    if (folder === '.' && !ROOT_FILES.has(name)) errors.push(`${file}: unexpected file at the root; move it or ignore it in Git`);
    if (folder.startsWith('.') && folder !== '.') continue;
    if (folder !== '.' && !FOLDER_FILES.includes(name) && (/\.mdx?$/i.test(name) || /^\d/.test(name) || !UNNUMBERED_FOLDERS.some((own) => `${folder}/`.startsWith(`${own}/`)))) {
      checkName(name.replace(/\.[^.]+$/, ''), file);
    }
    if (!/\.mdx?$/i.test(name)) continue;

    const markdown = read(file);
    if (name !== 'AGENTS.md' && BANNER_RES.some((re) => re.test(stripCode(markdown, { inline: false })))) {
      errors.push(`${file}: remove the status or "last verified" banner; Git keeps dates`);
    }
    const targets = new Set();
    linksOf.set(file, targets);
    for (const link of listLinks(markdown)) {
      if (/^[a-z][a-z0-9+.-]*:/i.test(link)) continue;
      const [linkPath, anchor] = link.split('#');
      const target = linkPath ? path.posix.join(folder, decodeURI(linkPath)).replace(/\/$/, '') : file;
      if (linkPath.startsWith('/') || !exists(target)) {
        errors.push(`${file}: broken link ${link}`);
        continue;
      }
      targets.add(target);
      const page = folders.has(target) ? path.posix.join(target, 'README.md') : target;
      if (anchor && page.endsWith('.md') && !(known.has(page) && listAnchors(read(page)).has(anchor))) {
        errors.push(`${file}: broken heading link ${link}`);
      }
    }
  }

  // An unlisted file is invisible to a reader who navigates by README.
  for (const file of files) {
    const folder = path.posix.dirname(file);
    if (folder === '.' || folder.startsWith('.')) continue;
    const isReadme = path.posix.basename(file) === 'README.md';
    const index = path.posix.join(isReadme ? path.posix.dirname(folder) : folder, 'README.md');
    if (linksOf.has(index) && !linksOf.get(index).has(file)) errors.push(`${index}: does not list ${file}`);
  }
  if (known.has(`030-diagrams/${SCHEMA_FILE}`) === false && folders.has('030-diagrams')) {
    errors.push(`030-diagrams: ${SCHEMA_FILE} is missing`);
  }
  return errors;
}

if (isCommand(import.meta.url)) {
  const errors = runStructureCheck(process.argv[2]);
  if (errors.length > 0) {
    console.error('Structure check failed:');
    for (const err of errors) console.error(`  - ${err}`);
    process.exit(1);
  }
  console.log('Structure check passed.');
}
