/**
 * Shared browser launchers and network guard for screenshots, exports, and checks.
 *
 * Architectural Purpose:
 *   Keeps one browser choice for every script that opens `dist/index.html`, so
 *   checks and screenshots never use different engines.
 *
 * Approach & Invariants:
 *   Tries the Chromium build that the installed Playwright version expects, then
 *   the newest older build, then installed Chrome, Edge, or Chromium. The npm
 *   package ships `playwright-core`, which downloads no browser, so a user's
 *   computer normally ends at its own browser. A repository checkout warns on each fallback,
 *   because a different engine can render or fail differently. WebKit, the engine
 *   of Safari, serves the navigation and security checks only.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium, webkit } from 'playwright-core';
import { ROOT } from './060-project-files.mjs';

const SETUP_HINT = 'Run "npm run setup:browser" to install the matching browsers.';
// An installed package lives under node_modules. Its users have no setup script to run.
const IN_CHECKOUT = !ROOT.split(path.sep).includes('node_modules');
const warnFallback = (what) => IN_CHECKOUT && console.warn(`Warning: using ${what}. ${SETUP_HINT}`);
const EXECUTABLE_NAMES = new Set(['chrome-headless-shell', 'chrome-headless-shell.exe', 'chrome', 'chrome.exe', 'Google Chrome for Testing']);
const LOCAL_URL_RE = /^(file|data|blob|about):/;
// Playwright has no channel name for a Chromium that Linux or a person installed.
const SYSTEM_CHROMIUM = [
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/snap/bin/chromium',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
];

function getCacheDir() {
  const custom = process.env.PLAYWRIGHT_BROWSERS_PATH;
  if (custom && custom !== '0') return custom;
  const home = os.homedir();
  if (process.platform === 'darwin') return path.join(home, 'Library', 'Caches', 'ms-playwright');
  if (process.platform === 'win32') return path.join(home, 'AppData', 'Local', 'ms-playwright');
  return path.join(home, '.cache', 'ms-playwright');
}

function listCachedFolders(cacheDir, nameRe) {
  if (!fs.existsSync(cacheDir)) return [];
  const revision = (name) => Number(name.split('-').at(-1));
  return fs
    .readdirSync(cacheDir)
    .filter((name) => nameRe.test(name))
    .sort((a, b) => revision(b) - revision(a));
}

/**
 * Lists downloaded Chromium programs, newest revision first.
 *
 * @param {string} [cacheDir] Playwright's download folder.
 * @returns {string[]} Paths of executable files.
 */
export function listCachedChromium(cacheDir = getCacheDir()) {
  return listCachedFolders(cacheDir, /^chromium(_headless_shell)?-\d+$/)
    .flatMap((name) =>
      fs
        .readdirSync(path.join(cacheDir, name), { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && EXECUTABLE_NAMES.has(entry.name))
        .map((entry) => path.join(entry.parentPath, entry.name))
    );
}

/**
 * Launches headless Chromium and warns when the matching build is missing.
 *
 * @param {import('playwright-core').LaunchOptions} [options] Extra launch options.
 * @returns {Promise<import('playwright-core').Browser>} Running browser; the caller closes it.
 * @throws {Error} When no Chromium, Chrome, or Edge starts.
 */
export async function launchChromium(options = {}) {
  try {
    return await chromium.launch(options);
  } catch (err) {
    if (!/Executable doesn't exist/.test(err.message)) throw err;
  }
  for (const executablePath of listCachedChromium()) {
    try {
      const browser = await chromium.launch({ ...options, executablePath });
      warnFallback(`an older cached Chromium (${executablePath})`);
      return browser;
    } catch {
      // A partial download cannot start, so try the next one.
    }
  }
  // Company computers often block browser downloads but ship Chrome or Edge.
  for (const [channel, label] of [['chrome', 'Google Chrome'], ['msedge', 'Microsoft Edge']]) {
    try {
      const browser = await chromium.launch({ ...options, channel });
      warnFallback(`installed ${label}`);
      return browser;
    } catch {
      // Not installed, so try the next one.
    }
  }
  for (const executablePath of SYSTEM_CHROMIUM.filter((file) => fs.existsSync(file))) {
    try {
      const browser = await chromium.launch({ ...options, executablePath });
      warnFallback(`installed Chromium (${executablePath})`);
      return browser;
    } catch {
      // A broken installation cannot start, so try the next one.
    }
  }
  throw new Error(IN_CHECKOUT ? `No Chromium found. ${SETUP_HINT}` : 'No Chrome, Edge, or Chromium found on this computer.');
}

/**
 * Launches a Chromium that reaches no server.
 *
 * The picture check and the PDF export open only local files. An installed Chrome
 * still calls a Google server on its own, so no host name resolves in this browser.
 *
 * @returns {Promise<import('playwright-core').Browser>} Running browser; the caller closes it.
 * @throws {Error} When no Chromium, Chrome, or Edge starts.
 */
export function launchOffline() {
  return launchChromium({ args: ['--host-resolver-rules=MAP * ~NOTFOUND'] });
}

/**
 * Launches headless WebKit and warns when the matching build is missing.
 *
 * @returns {Promise<import('playwright-core').Browser>} Running browser; the caller closes it.
 * @throws {Error} When no WebKit starts.
 */
export async function launchWebKit() {
  try {
    return await webkit.launch();
  } catch (err) {
    if (!/Executable doesn't exist/.test(err.message)) throw err;
  }
  const cacheDir = getCacheDir();
  for (const folder of listCachedFolders(cacheDir, /^webkit-\d+$/)) {
    try {
      const browser = await webkit.launch({ executablePath: path.join(cacheDir, folder, 'pw_run.sh') });
      warnFallback(`an older cached WebKit (${folder})`);
      return browser;
    } catch {
      // A partial download cannot start, so try the next one.
    }
  }
  throw new Error(`No WebKit found. ${SETUP_HINT}`);
}

/**
 * Blocks and records everything that would leave the local machine.
 *
 * Guards the whole context, so pop-up windows and WebSockets are covered too.
 *
 * @param {import('playwright-core').BrowserContext} context Context to guard before it opens a page.
 * @returns {Promise<string[]>} Live list that collects each blocked address.
 */
export async function blockNetwork(context) {
  const blocked = [];
  await context.route('**/*', (route) => {
    const url = route.request().url();
    if (LOCAL_URL_RE.test(url)) return route.continue();
    blocked.push(url);
    return route.abort();
  });
  await context.routeWebSocket(/.*/, (socket) => {
    blocked.push(socket.url());
    socket.close();
  });
  return blocked;
}
