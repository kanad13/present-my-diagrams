/**
 * Validates the generated SEO website in `dist-site/` and its `/demo/` viewer.
 *
 * Architectural Purpose:
 *   Ensures every landing page, guide page, legal/privacy page, `404.html`,
 *   metadata tag, structured-data block, internal link, external link safety
 *   attribute, sitemap entry with `<lastmod>`, `robots.txt`, `llms.txt`,
 *   `_headers`, `_redirects`, the start sentence, and `wrangler.jsonc` is valid
 *   before deploying to Cloudflare Workers Static Assets. Also serves `dist-site/` with parsed `_headers`
 *   rules and verifies light, dark, mobile viewports and `/demo/` CSP execution
 *   in Chromium.
 *
 * Approach & Invariants:
 *   Parses local HTML files directly, parses `dist-site/_headers` with
 *   Cloudflare's UTF-8 rule order, strict `! <Header>` detach syntax, and
 *   repeated-header merging, serves `dist-site/` over a throwaway 127.0.0.1
 *   HTTP server with those headers and `404.html` status handling, confirms
 *   `dist-site/demo/index.html` matches `dist/index.html` byte-for-byte, and
 *   loads both HTTP `/demo/` and offline `file://` `/demo/` with zero console
 *   or CSP errors.
 *
 * Usage: npm run check:site
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { blockNetwork, launchChromium } from '../040-scripts/030-browser.mjs';
import { DIST_HTML, ROOT, START_SENTENCE, assertFreshBuild, isCommand } from '../040-scripts/060-project-files.mjs';
import { SITE_DIR, SITE_ORIGIN, loadGuides, loadExamples } from '../040-scripts/090-build-site.mjs';
import DEMO from '../demo-video.config.mjs';

const ARTIFACTS_DIR = path.join(ROOT, '.verify-artifacts');
const WRANGLER_FILE = path.join(ROOT, 'wrangler.jsonc');
const REQUIRED_FILES = [
  'index.html',
  'demo/index.html',
  'privacy/index.html',
  'legal/index.html',
  '.well-known/security.txt',
  'sitemap.xml',
  'robots.txt',
  'llms.txt',
  'llms-full.txt',
  '_headers',
  'favicon.svg',
  'apple-touch-icon.png',
  'favicon.ico',
  '404.html',
  'og-image.png',
  'assets/site.css',
  'assets/site.js',
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
};

function checkTargetExists(href) {
  const clean = href.split('#')[0].split('?')[0];
  if (!clean || clean === '/') return fs.existsSync(path.join(SITE_DIR, 'index.html'));
  const rel = clean.slice(1);
  return fs.existsSync(path.join(SITE_DIR, rel)) || fs.existsSync(path.join(SITE_DIR, rel, 'index.html'));
}

/**
 * Strips whole-line comments and parses `wrangler.jsonc`.
 *
 * @param {string} text Raw JSONC text.
 * @returns {object} Parsed configuration object.
 */
function parseJsonc(text) {
  const withoutComments = text.replace(/^\s*\/\/.*$/gm, '');
  return JSON.parse(withoutComments);
}

/**
 * Parses a Cloudflare `_headers` file into sorted path rules.
 *
 * Enforces Cloudflare's mandatory space after `!` on detach lines (`! Header-Name`)
 * and sorts rules in UTF-8 byte order to match Workers Static Assets evaluation.
 *
 * @param {string} text Raw `_headers` contents.
 * @returns {Array<{ pattern: string, ops: Array<{ detach?: string, name?: string, value?: string }> }>}
 */
function parseHeadersFile(text) {
  const rules = [];
  let current = null;
  for (const [index, rawLine] of text.split(/\r?\n/).entries()) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    if (!/^[ \t]/.test(rawLine)) {
      current = { pattern: trimmed, ops: [] };
      rules.push(current);
      continue;
    }
    assert.ok(current, `_headers line ${index + 1}: header without a path pattern`);
    if (trimmed.startsWith('!')) {
      assert.ok(
        trimmed.startsWith('! ') && trimmed.slice(2).trim().length > 0,
        `_headers line ${index + 1}: detach rule must use "! Header-Name" with a space after "!"`
      );
      current.ops.push({ detach: trimmed.slice(2).trim().toLowerCase() });
      continue;
    }
    const colon = trimmed.indexOf(':');
    assert.ok(colon > 0, `_headers line ${index + 1}: expected "Header-Name: value"`);
    const name = trimmed.slice(0, colon).trim().toLowerCase();
    const value = trimmed.slice(colon + 1).trim();
    current.ops.push({ name, value });
  }
  return rules.sort((a, b) => Buffer.compare(Buffer.from(a.pattern, 'utf8'), Buffer.from(b.pattern, 'utf8')));
}

function matchesHeaderPattern(pattern, pathname) {
  const escaped = pattern
    .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '.*');
  return new RegExp(`^${escaped}$`).test(pathname);
}

function resolveHeaders(rules, pathname) {
  const headers = new Map();
  for (const rule of rules) {
    if (!matchesHeaderPattern(rule.pattern, pathname)) continue;
    for (const op of rule.ops) {
      if (op.detach) {
        headers.delete(op.detach);
      } else if (headers.has(op.name)) {
        headers.set(op.name, `${headers.get(op.name)}, ${op.value}`);
      } else {
        headers.set(op.name, op.value);
      }
    }
  }
  return Object.fromEntries(headers);
}

/**
 * Serves a folder on a free local port, with the headers that the website would send.
 *
 * @param {Array<object>} headerRules Parsed `_headers` rules.
 * @param {string} [root] Folder to serve. Nothing outside it is reachable.
 * @returns {Promise<import('node:http').Server>} Server that is listening.
 */
export function startStaticServer(headerRules, root = SITE_DIR) {
  const base = path.resolve(root);
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || '/').split('?')[0].split('#')[0];
      const appliedHeaders = resolveHeaders(headerRules, reqPath);
      const sendNotFound = () => {
        const notFound = path.join(base, '404.html');
        res.writeHead(404, { ...appliedHeaders, 'Content-Type': 'text/html; charset=utf-8' });
        res.end(fs.existsSync(notFound) ? fs.readFileSync(notFound) : 'Not found');
      };
      const requested = path.resolve(base, reqPath === '/' ? 'index.html' : `.${reqPath}`);
      // Any program on this computer can ask for "/../". Refuse it before any file is touched.
      if (!requested.startsWith(base + path.sep)) return sendNotFound();
      const isFolder = fs.existsSync(requested) && fs.statSync(requested).isDirectory();
      const filePath = isFolder ? path.join(requested, 'index.html') : requested;
      if (!fs.existsSync(filePath)) return sendNotFound();
      res.writeHead(200, { ...appliedHeaders, 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

function validateHtmlPage(rel, { requireNoindex = false } = {}) {
  const html = fs.readFileSync(path.join(SITE_DIR, rel), 'utf8');
  assert.ok(/<title>.+<\/title>/.test(html), `${rel}: missing <title>`);
  assert.ok(/<meta name="description" content="[^"]+"/.test(html), `${rel}: missing meta description`);
  if (requireNoindex) {
    assert.ok(/<meta name="robots" content="noindex"/.test(html), `${rel}: missing noindex meta tag`);
  } else {
    assert.ok(/<link rel="canonical" href="https:\/\/presentmydiagrams\.com\/[^"]*"/.test(html), `${rel}: missing canonical`);
  }
  assert.ok(/property="og:title"/.test(html), `${rel}: missing og:title`);
  assert.ok(/property="og:description"/.test(html), `${rel}: missing og:description`);
  assert.ok(/property="og:image"/.test(html), `${rel}: missing og:image`);
  assert.ok(/name="twitter:card"/.test(html), `${rel}: missing twitter:card`);
  assert.ok(!/DrawMyDiagram|draw-my-diagram/i.test(html), `${rel}: contains old brand name`);

  const ldMatch = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html);
  assert.ok(ldMatch, `${rel}: missing JSON-LD`);
  const parsedLd = JSON.parse(ldMatch[1]);
  assert.ok(Array.isArray(parsedLd['@graph']) && parsedLd['@graph'].length > 0, `${rel}: invalid JSON-LD @graph`);

  // Every local href/src must resolve inside dist-site/.
  for (const match of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
    assert.ok(checkTargetExists(match[1]), `${rel}: broken local link ${match[1]}`);
  }

  // Every link opens in a new tab without a referrer, and no page repeats a destination.
  const seen = new Set();
  for (const [, attrs] of html.matchAll(/<a\b([^>]*)>/gi)) {
    assert.ok(/target="_blank"/.test(attrs), `${rel}: link missing target="_blank": ${attrs}`);
    assert.ok(/rel="noopener noreferrer"/.test(attrs), `${rel}: link missing rel="noopener noreferrer": ${attrs}`);
    const href = /href="([^"]*)"/.exec(attrs)[1];
    assert.ok(!seen.has(href), `${rel}: links to ${href} more than once`);
    seen.add(href);
  }
  for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) assert.ok(/ alt="/.test(tag), `${rel}: image without alt: ${tag}`);
  assert.equal((html.match(/<h1[ >]/g) ?? []).length, 1, `${rel}: expected exactly one <h1>`);
  return html;
}

/**
 * Checks all static artifacts, Cloudflare config, SEO metadata, HTTP headers, rendered themes, and `/demo/` runtime.
 */
export async function runSiteCheck() {
  assertFreshBuild();
  assert.ok(fs.existsSync(SITE_DIR), 'Missing dist-site/. Run "npm run build:site" first.');

  const guides = loadGuides();
  const examples = loadExamples();
  const expectedRequired = [
    ...REQUIRED_FILES,
    'examples/index.html',
    ...examples.map((t) => `examples/${t.slug}/index.html`),
    ...examples.map((t) => `assets/examples/${t.slug}.png`),
    ...guides.map((g) => `${g.slug}/index.html`),
  ];
  for (const rel of expectedRequired) {
    assert.ok(fs.existsSync(path.join(SITE_DIR, rel)), `Missing dist-site/${rel}`);
  }

  // `demo/index.html` must stay byte-identical to the offline `dist/index.html`.
  assert.ok(
    fs.readFileSync(DIST_HTML).equals(fs.readFileSync(path.join(SITE_DIR, 'demo', 'index.html'))),
    'dist-site/demo/index.html differs from dist/index.html'
  );

  // Validate Cloudflare Workers config (`wrangler.jsonc`).
  assert.ok(fs.existsSync(WRANGLER_FILE), 'Missing wrangler.jsonc at repository root.');
  const wrangler = parseJsonc(fs.readFileSync(WRANGLER_FILE, 'utf8'));
  assert.equal(wrangler.assets?.directory, './dist-site', 'wrangler.jsonc assets.directory must be ./dist-site');
  assert.equal(wrangler.assets?.html_handling, 'auto-trailing-slash', 'wrangler.jsonc assets.html_handling must be auto-trailing-slash');
  assert.equal(wrangler.assets?.not_found_handling, '404-page', 'wrangler.jsonc assets.not_found_handling must be 404-page');
  assert.equal(wrangler.workers_dev, false, 'wrangler.jsonc workers_dev must be false');
  assert.equal(wrangler.preview_urls, false, 'wrangler.jsonc preview_urls must be false');
  assert.ok(
    Array.isArray(wrangler.routes) &&
      wrangler.routes.some((r) => r.pattern === 'presentmydiagrams.com' && r.custom_domain === true),
    'wrangler.jsonc routes must bind custom_domain presentmydiagrams.com'
  );

  // Parse and validate `_headers`.
  const rawHeaders = fs.readFileSync(path.join(SITE_DIR, '_headers'), 'utf8');
  assert.ok(
    rawHeaders.includes('Strict-Transport-Security: max-age=31536000; includeSubDomains'),
    'dist-site/_headers missing Strict-Transport-Security: max-age=31536000; includeSubDomains (update _headers in 040-scripts/090-build-site.mjs)'
  );
  const headerRules = parseHeadersFile(rawHeaders);

  const securityTxt = fs.readFileSync(path.join(SITE_DIR, '.well-known', 'security.txt'), 'utf8');
  assert.match(securityTxt, /^Contact: https:\/\//m, 'security.txt needs a Contact line (RFC 9116)');
  const expires = Date.parse(/^Expires: (.+)$/m.exec(securityTxt)?.[1] ?? '');
  assert.ok(expires > Date.now(), 'security.txt needs an Expires date in the future (RFC 9116)');

  // Verify robots.txt, sitemap.xml (including `<lastmod>` when `.git` exists), and llms.txt.
  const robots = fs.readFileSync(path.join(SITE_DIR, 'robots.txt'), 'utf8');
  assert.ok(
    robots.includes('Content-Signal: search=yes, ai-input=yes, ai-train=yes'),
    'dist-site/robots.txt missing Content-Signal: search=yes, ai-input=yes, ai-train=yes (update robots.txt in 040-scripts/090-build-site.mjs)'
  );
  assert.ok(robots.includes(`Sitemap: ${SITE_ORIGIN}/sitemap.xml`), 'robots.txt missing sitemap URL');

  const sitemap = fs.readFileSync(path.join(SITE_DIR, 'sitemap.xml'), 'utf8');
  const expectedRoutes = [
    `${SITE_ORIGIN}/`,
    `${SITE_ORIGIN}/demo/`,
    `${SITE_ORIGIN}/examples/`,
    ...examples.map((t) => `${SITE_ORIGIN}/examples/${t.slug}/`),
    ...guides.map((g) => `${SITE_ORIGIN}/${g.slug}/`),
    `${SITE_ORIGIN}/privacy/`,
    `${SITE_ORIGIN}/legal/`,
  ];
  const hasGit = fs.existsSync(path.join(ROOT, '.git'));
  for (const route of expectedRoutes) {
    assert.ok(sitemap.includes(`<loc>${route}</loc>`), `sitemap.xml missing ${route}`);
    if (hasGit) {
      const entryRe = new RegExp(`<url><loc>${route.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</loc><lastmod>\\d{4}-\\d{2}-\\d{2}</lastmod></url>`);
      assert.ok(entryRe.test(sitemap), `sitemap.xml entry for ${route} is missing a valid <lastmod> date`);
    }
  }

  const llms = fs.readFileSync(path.join(SITE_DIR, 'llms.txt'), 'utf8');
  const fullText = fs.readFileSync(path.join(SITE_DIR, 'llms-full.txt'), 'utf8');
  for (const g of guides) {
    assert.ok(fullText.includes(`${SITE_ORIGIN}/${g.slug}/`), `llms-full.txt missing ${g.slug}`);
    assert.ok(llms.includes(`${SITE_ORIGIN}/${g.slug}/`), `llms.txt missing ${g.slug}`);
  }
  assert.ok(llms.includes(`${SITE_ORIGIN}/examples/`), 'llms.txt missing /examples/');
  for (const t of examples) {
    assert.ok(llms.includes(`${SITE_ORIGIN}/examples/${t.slug}/`), `llms.txt missing ${t.slug}`);
    assert.ok(fullText.includes(`${SITE_ORIGIN}/examples/${t.slug}/`), `llms-full.txt missing ${t.slug}`);
  }

  // Validate HTML pages (landing + examples + guides + privacy + legal + 404).
  const htmlPages = [
    'index.html',
    'examples/index.html',
    ...examples.map((t) => `examples/${t.slug}/index.html`),
    'privacy/index.html',
    'legal/index.html',
    ...guides.map((g) => `${g.slug}/index.html`),
  ];
  for (const rel of htmlPages) {
    const html = validateHtmlPage(rel);
    if (rel === 'privacy/index.html') {
      assert.ok(html.includes('Cloudflare, Inc.'), 'privacy/index.html must name Cloudflare, Inc. as hosting provider');
      assert.ok(html.includes('https://www.cloudflare.com/privacypolicy/'), 'privacy/index.html must link to Cloudflare Privacy Policy');
      assert.ok(!/GitHub Pages/i.test(html), 'privacy/index.html must not claim GitHub Pages hosts the site');
    }
  }
  validateHtmlPage('404.html', { requireNoindex: true });

  // The user guide promises a video for every task, so a new video has to appear there.
  const guide = fs.readFileSync(path.join(ROOT, '010-docs', '030-user-guide.md'), 'utf8');
  const unplayed = Object.keys(DEMO.clips).filter((name) => !new RegExp(`<!-- video:${name} -->\\s*https://`).test(guide));
  assert.deepEqual(unplayed, [], 'the user guide plays no video for these clips');

  // The sentence that starts a new user must be the one that the command line prints.
  for (const rel of ['index.html', 'get-started/index.html', 'llms.txt', 'llms-full.txt']) {
    const text = fs.readFileSync(path.join(SITE_DIR, rel), 'utf8');
    assert.ok(text.includes(START_SENTENCE), `${rel}: missing the sentence that starts a new user`);
  }

  // Saved addresses of the former gallery keep working.
  const redirects = fs.readFileSync(path.join(SITE_DIR, '_redirects'), 'utf8');
  for (const rule of ['/templates /examples/ 301', '/templates/ /examples/ 301', '/templates/* /examples/:splat 301']) {
    assert.ok(redirects.split('\n').includes(rule), `_redirects lacks the rule "${rule}"`);
  }

  // The home page serves its own two clips, so a visitor sees them without a third party.
  const home = fs.readFileSync(path.join(SITE_DIR, 'index.html'), 'utf8');
  assert.ok(/<video [^>]*autoplay[^>]*src="\/assets\/hero-loop\.mp4"/.test(home), 'index.html: missing the intro loop');
  assert.ok(/<video [^>]*preload="none"[^>]*src="\/assets\/hero-cut\.mp4"/.test(home), 'index.html: missing the tour');

  for (const rel of ['features/index.html', 'get-started/index.html', 'how-to/index.html']) {
    const html = fs.readFileSync(path.join(SITE_DIR, rel), 'utf8');
    assert.ok(/<video [^>]*preload="none"[^>]*src="https:\/\/github\.com\/user-attachments\//.test(html), `${rel}: missing video`);
  }

  // Serve dist-site/ with parsed `_headers` and verify HTTP responses + Chromium rendering.
  fs.mkdirSync(ARTIFACTS_DIR, { recursive: true });
  const server = await startStaticServer(headerRules);
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;
  const browser = await launchChromium();
  const errors = [];

  try {
    const rootRes = await fetch(`${baseUrl}/`);
    assert.equal(rootRes.status, 200);
    const rootCsp = rootRes.headers.get('content-security-policy') || '';
    assert.ok(rootCsp.includes("script-src 'self'"), 'GET / CSP must include script-src self');
    assert.ok(rootCsp.includes("frame-ancestors 'none'"), 'GET / CSP must include frame-ancestors none');
    assert.equal(rootRes.headers.get('x-content-type-options'), 'nosniff', 'GET / missing X-Content-Type-Options: nosniff');
    assert.equal(rootRes.headers.get('x-frame-options'), 'DENY', 'GET / missing X-Frame-Options: DENY');
    assert.equal(rootRes.headers.get('referrer-policy'), 'no-referrer', 'GET / missing Referrer-Policy: no-referrer');
    assert.ok(
      (rootRes.headers.get('strict-transport-security') || '').includes('max-age=31536000; includeSubDomains'),
      'GET / missing Strict-Transport-Security: max-age=31536000; includeSubDomains'
    );

    const demoRes = await fetch(`${baseUrl}/demo/`);
    assert.equal(demoRes.status, 200);
    const demoCsp = demoRes.headers.get('content-security-policy') || '';
    assert.ok(!demoCsp.includes("script-src 'none'"), 'GET /demo/ CSP must detach script-src none');
    assert.ok(demoCsp.includes("script-src 'self' 'unsafe-inline'"), 'GET /demo/ CSP must allow inline scripts');
    assert.ok(demoCsp.includes("frame-ancestors 'none'"), 'GET /demo/ CSP must include frame-ancestors none');
    assert.ok(
      (demoRes.headers.get('link') || '').includes(`<${SITE_ORIGIN}/demo/>; rel="canonical"`),
      'GET /demo/ must declare Link: <https://presentmydiagrams.com/demo/>; rel="canonical"'
    );

    const cssRes = await fetch(`${baseUrl}/assets/site.css`);
    assert.equal(cssRes.status, 200);
    assert.ok(!(cssRes.headers.get('cache-control') || '').includes('immutable'), 'Unhashed /assets/* must not use immutable cache');

    const notFoundRes = await fetch(`${baseUrl}/nonexistent`);
    assert.equal(notFoundRes.status, 404, 'GET /nonexistent must return 404');
    assert.ok((await notFoundRes.text()).includes('Page not found'), 'GET /nonexistent must serve 404.html');
    assert.equal(notFoundRes.headers.get('x-content-type-options'), 'nosniff', 'GET /nonexistent missing security headers');

    const viewports = [
      { name: 'site-light-desktop.png', url: `${baseUrl}/`, width: 1280, height: 800, colorScheme: 'light' },
      { name: 'site-dark-desktop.png', url: `${baseUrl}/`, width: 1280, height: 800, colorScheme: 'dark' },
      { name: 'site-light-mobile.png', url: `${baseUrl}/`, width: 390, height: 844, colorScheme: 'light' },
      { name: 'site-examples-desktop.png', url: `${baseUrl}/examples/`, width: 1280, height: 800, colorScheme: 'light' },
      { name: 'site-example-detail.png', url: `${baseUrl}/examples/orders-data-model/`, width: 1280, height: 800, colorScheme: 'light', checkPromptWrap: true },
    ];
    for (const vp of viewports) {
      const ctx = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        colorScheme: vp.colorScheme,
      });
      const page = await ctx.newPage();
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(`${vp.name}: console error: ${msg.text()}`);
      });
      page.on('pageerror', (err) => errors.push(`${vp.name}: page error: ${err.message}`));
      await page.goto(vp.url, { waitUntil: 'networkidle' });
      const check = await page.evaluate((checkWrap) => {
        const overflow = document.documentElement.scrollWidth > document.documentElement.clientWidth;
        const brokenImgs = [...document.querySelectorAll('img')]
          .filter((img) => !img.complete || img.naturalWidth === 0)
          .map((img) => img.src);
        const promptOverflow = checkWrap
          ? [...document.querySelectorAll('.prompt-block')].some((el) => el.scrollWidth > el.clientWidth + 1)
          : false;
        return { overflow, brokenImgs, promptOverflow };
      }, Boolean(vp.checkPromptWrap));
      assert.equal(check.overflow, false, `${vp.name}: horizontal overflow detected`);
      assert.equal(check.promptOverflow, false, `${vp.name}: prompt block overflows horizontally`);
      assert.deepEqual(check.brokenImgs, [], `${vp.name}: broken images: ${check.brokenImgs.join(', ')}`);
      await page.screenshot({ path: path.join(ARTIFACTS_DIR, vp.name), fullPage: true });
      await ctx.close();
    }

    // Confirm `/demo/` runs cleanly under HTTP with the exact `/demo/*` CSP header.
    const httpDemoCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const httpDemoPage = await httpDemoCtx.newPage();
    await httpDemoPage.route('**/*', (route) => {
      const url = route.request().url();
      if (url.startsWith(baseUrl) || url.startsWith('data:')) return route.continue();
      errors.push(`HTTP /demo/ unexpected external request: ${url}`);
      return route.abort();
    });
    httpDemoPage.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`HTTP /demo/ console error: ${msg.text()}`);
    });
    httpDemoPage.on('pageerror', (err) => errors.push(`HTTP /demo/ page error: ${err.message}`));
    await httpDemoPage.goto(`${baseUrl}/demo/`, { waitUntil: 'load' });
    await httpDemoPage.locator('.react-flow__node').first().waitFor({ timeout: 10000 });
    assert.equal(await httpDemoPage.title(), 'PresentMyDiagrams');
    await httpDemoCtx.close();

    // Confirm the copied `/demo/` viewer also opens offline over `file://` with zero errors.
    const demoCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const demoPage = await demoCtx.newPage();
    await blockNetwork(demoPage, errors);
    demoPage.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`file:// demo console error: ${msg.text()}`);
    });
    demoPage.on('pageerror', (err) => errors.push(`file:// demo page error: ${err.message}`));
    await demoPage.goto(pathToFileURL(path.join(SITE_DIR, 'demo', 'index.html')).toString(), { waitUntil: 'load' });
    await demoPage.locator('.react-flow__node').first().waitFor({ timeout: 10000 });
    assert.equal(await demoPage.title(), 'PresentMyDiagrams');
    await demoCtx.close();

    assert.equal(errors.length, 0, errors.join('\n'));
  } finally {
    await browser.close();
    server.close();
  }

  return { pages: htmlPages.length + 1, routes: expectedRoutes.length };
}

if (isCommand(import.meta.url)) {
  const { pages, routes } = await runSiteCheck();
  console.log(`Site check passed (${pages} HTML pages, ${routes} sitemap routes, _headers + wrangler.jsonc + 3 viewports + HTTP/offline demo verified).`);
}
