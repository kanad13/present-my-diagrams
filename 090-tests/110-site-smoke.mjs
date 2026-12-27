/**
 * Runs a post-deploy smoke test against live `https://presentmydiagrams.com`.
 *
 * Architectural Purpose:
 *   Crosses the Cloudflare edge boundary that local checks cannot reach: DNS,
 *   TLS termination, custom-domain routing, `www` 301 redirect rules, real
 *   `_headers` evaluation, `404.html` status handling, and live `/demo/`
 *   rendering in Chromium.
 *
 * Approach & Invariants:
 *   Kept out of offline `npm run verify` so pull-request checks never depend on
 *   external network access or pre-deploy production state. Run after each
 *   production deploy with `npm run smoke:site`.
 *
 * Usage: npm run smoke:site
 */
import assert from 'node:assert/strict';
import { launchChromium } from '../040-scripts/030-browser.mjs';
import { isCommand } from '../040-scripts/060-project-files.mjs';

const ORIGIN = 'https://presentmydiagrams.com';

async function checkSecurityHeaders(res, label) {
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff', `${label}: missing X-Content-Type-Options: nosniff`);
  assert.equal(res.headers.get('x-frame-options'), 'DENY', `${label}: missing X-Frame-Options: DENY`);
  assert.equal(res.headers.get('referrer-policy'), 'no-referrer', `${label}: missing Referrer-Policy: no-referrer`);
  assert.ok((res.headers.get('strict-transport-security') || '').includes('max-age=31536000'), `${label}: missing HSTS`);
  assert.equal(res.headers.get('cross-origin-opener-policy'), 'same-origin', `${label}: missing Cross-Origin-Opener-Policy`);
}

/**
 * Verifies live HTTP responses, redirects, headers, and `/demo/` rendering on Cloudflare.
 */
export async function runSiteSmoke() {
  const rootRes = await fetch(`${ORIGIN}/`);
  assert.equal(rootRes.status, 200, 'GET / must return 200');
  await checkSecurityHeaders(rootRes, 'GET /');
  const rootCsp = rootRes.headers.get('content-security-policy') || '';
  assert.ok(rootCsp.includes("script-src 'self'"), 'GET / CSP must include script-src self');
  assert.ok(rootCsp.includes("frame-ancestors 'none'"), 'GET / CSP must include frame-ancestors none');

  const demoRes = await fetch(`${ORIGIN}/demo/`);
  assert.equal(demoRes.status, 200, 'GET /demo/ must return 200');
  await checkSecurityHeaders(demoRes, 'GET /demo/');
  const demoCsp = demoRes.headers.get('content-security-policy') || '';
  assert.ok(!demoCsp.includes("script-src 'none'"), 'GET /demo/ CSP must detach script-src none');
  assert.ok(demoCsp.includes("script-src 'self' 'unsafe-inline'"), 'GET /demo/ CSP must allow inline scripts');

  const cssRes = await fetch(`${ORIGIN}/assets/site.css`);
  assert.equal(cssRes.status, 200, 'GET /assets/site.css must return 200');
  assert.ok((cssRes.headers.get('content-type') || '').startsWith('text/css'), 'GET /assets/site.css must return text/css');
  assert.ok(cssRes.headers.get('etag'), 'GET /assets/site.css must include an ETag');
  assert.ok(!(cssRes.headers.get('cache-control') || '').includes('immutable'), 'GET /assets/site.css must not use immutable cache');

  const securityRes = await fetch(`${ORIGIN}/.well-known/security.txt`);
  assert.equal(securityRes.status, 200, 'GET /.well-known/security.txt must return 200');
  // The file expires a year after the last deploy, so a quiet site needs a redeploy first.
  const expires = Date.parse(/^Expires: (.+)$/m.exec(await securityRes.text())?.[1] ?? '');
  assert.ok(expires - Date.now() > 30 * 24 * 60 * 60 * 1000, 'security.txt expires within 30 days; deploy the site again.');

  const notFoundRes = await fetch(`${ORIGIN}/nonexistent`);
  assert.equal(notFoundRes.status, 404, 'GET /nonexistent must return 404');
  await checkSecurityHeaders(notFoundRes, 'GET /nonexistent');
  assert.ok((await notFoundRes.text()).includes('Page not found'), 'GET /nonexistent must return 404.html');

  for (const wwwUrl of ['https://www.presentmydiagrams.com/', 'http://www.presentmydiagrams.com/']) {
    const res = await fetch(wwwUrl, { redirect: 'manual' });
    assert.equal(res.status, 301, `${wwwUrl} must return 301`);
    assert.equal(res.headers.get('location'), `${ORIGIN}/`, `${wwwUrl} must redirect to ${ORIGIN}/`);
  }

  const browser = await launchChromium();
  const errors = [];
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await ctx.newPage();
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console error: ${msg.text()}`);
    });
    page.on('pageerror', (err) => errors.push(`page error: ${err.message}`));
    await page.goto(`${ORIGIN}/demo/`, { waitUntil: 'load' });
    await page.locator('.react-flow__node').first().waitFor({ timeout: 15000 });
    assert.equal(await page.title(), 'PresentMyDiagrams');
    assert.equal(errors.length, 0, errors.join('\n'));
    await ctx.close();
  } finally {
    await browser.close();
  }
}

if (isCommand(import.meta.url)) {
  await runSiteSmoke();
  console.log(`Live smoke test passed for ${ORIGIN}.`);
}
