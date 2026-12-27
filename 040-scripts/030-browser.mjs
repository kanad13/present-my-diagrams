/**
 * Shared browser launchers and network guard for screenshots, exports, and checks.
 *
 * Architectural Purpose:
 *   Keeps one browser choice for every script that opens `dist/index.html`, so
 *   checks and screenshots never use different engines.
 *
 * Approach & Invariants:
 *   Tries the Chromium build that the installed Playwright version expects. Falls
 *   back to the newest older build, then to installed Chrome or Edge, and prints a
 *   warning, because a different engine can render or fail differently. WebKit, the engine of
 *   Safari, serves the navigation and security checks only.
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { WORKDIR } from './060-project-files.mjs';

const SETUP_HINT = 'Run "npm run setup:browser" to install the matching browsers.';
const PLAYWRIGHT_MISSING =
  'PDF export requires Playwright. Install it in your repo with: npm install -D playwright && npx playwright install chromium';

/**
 * Loads Playwright lazily from the package tree or the caller's workspace.
 *
 * Consumer repos install Playwright as an optional peer/dev dependency, so a
 * top-level static import would crash with a stack trace before the CLI can
 * print actionable install instructions.
 *
 * @returns {Promise<{ chromium: import('playwright').BrowserType, webkit: import('playwright').BrowserType }>}
 * @throws {Error} When Playwright cannot be resolved from either location.
 */
async function loadPlaywright() {
  try {
    return await import('playwright');
  } catch (err) {
    if (err?.code !== 'ERR_MODULE_NOT_FOUND' && err?.code !== 'MODULE_NOT_FOUND') throw err;
  }
  // Node.js searches upward from this path, so the file itself does not need to exist.
  try {
    return createRequire(path.join(WORKDIR, 'package.json'))('playwright');
  } catch (err) {
    if (err?.code !== 'ERR_MODULE_NOT_FOUND' && err?.code !== 'MODULE_NOT_FOUND') throw err;
  }
  throw new Error(PLAYWRIGHT_MISSING);
}
const EXECUTABLE_NAMES = new Set(['chrome-headless-shell', 'chrome-headless-shell.exe', 'chrome', 'chrome.exe', 'Google Chrome for Testing']);
const LOCAL_URL_RE = /^(file|data|blob|about):/;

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
 * @param {import('playwright').LaunchOptions} [options] Extra launch options.
 * @returns {Promise<import('playwright').Browser>} Running browser; the caller closes it.
 * @throws {Error} When no Chromium, Chrome, or Edge starts.
 */
export async function launchChromium(options = {}) {
  const { chromium } = await loadPlaywright();
  try {
    return await chromium.launch(options);
  } catch (err) {
    if (!/Executable doesn't exist/.test(err.message)) throw err;
  }
  for (const executablePath of listCachedChromium()) {
    try {
      const browser = await chromium.launch({ ...options, executablePath });
      console.warn(`Warning: using an older cached Chromium (${executablePath}). ${SETUP_HINT}`);
      return browser;
    } catch {
      // A partial download cannot start, so try the next one.
    }
  }
  // Company computers often block browser downloads but ship Chrome or Edge.
  for (const [channel, label] of [['chrome', 'Google Chrome'], ['msedge', 'Microsoft Edge']]) {
    try {
      const browser = await chromium.launch({ ...options, channel });
      console.warn(`Warning: using installed ${label}. ${SETUP_HINT}`);
      return browser;
    } catch {
      // Not installed, so try the next one.
    }
  }
  throw new Error(`No Chromium found. ${SETUP_HINT}`);
}

/**
 * Launches headless WebKit and warns when the matching build is missing.
 *
 * @returns {Promise<import('playwright').Browser>} Running browser; the caller closes it.
 * @throws {Error} When no WebKit starts.
 */
export async function launchWebKit() {
  const { webkit } = await loadPlaywright();
  try {
    return await webkit.launch();
  } catch (err) {
    if (!/Executable doesn't exist/.test(err.message)) throw err;
  }
  const cacheDir = getCacheDir();
  for (const folder of listCachedFolders(cacheDir, /^webkit-\d+$/)) {
    try {
      const browser = await webkit.launch({ executablePath: path.join(cacheDir, folder, 'pw_run.sh') });
      console.warn(`Warning: using an older cached WebKit (${folder}). ${SETUP_HINT}`);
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
 * @param {import('playwright').BrowserContext} context Context to guard before it opens a page.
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
