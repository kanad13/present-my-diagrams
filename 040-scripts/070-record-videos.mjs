/**
 * Records calm, focused MP4 demos from `dist/index.html` into `exports/videos/`.
 *
 * Architectural Purpose:
 *   Motion, such as a zoom, a reveal, or a drill-down, does not show in a screenshot.
 *   These clips come from the delivered file, so they match what a reader gets. Every
 *   clip opens with an Intro Slate (visible at frame 0 on GitHub's paused MP4 player),
 *   uses minimal chapter dividers between beats in `hero`, shows only one overlay at
 *   a time, and closes with an Outro Slate. The minimap stays hidden by default so
 *   nothing clutters the frame. Recording is local; `080-publish-videos.mjs` uploads.
 *
 * Approach & Invariants:
 *   Each clip declares the diagrams that it shows and a `play` function that drives
 *   the pointer with calm 800 ms glides and generous holds. A fingerprint per clip
 *   covers only what can change that clip. The browser draws at twice the window size,
 *   and `encodeMp4` steps down CRF or resolution when a clip exceeds 9.5 MB so it
 *   stays safely under GitHub's 10 MB attachment limit. Needs `ffmpeg` and `ffprobe`.
 *
 * Usage: npm run videos:record [-- clip...]
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { blockNetwork, launchChromium } from './030-browser.mjs';
import { MADE_WITH, TOOL_VERSION } from './040-credits.mjs';
import { DIST_HTML, ROOT, assertFreshBuild, isCommand } from './060-project-files.mjs';

/** Folder for recordings, relative to the repository root. Git ignores it. */
export const VIDEO_DIR = path.join('exports', 'videos');

/** Window size that the page lays itself out for, and the recorded size at double density. */
const WINDOW = { width: 1280, height: 720 };
const DENSITY = 2;
const PICTURE = { width: WINDOW.width * DENSITY, height: WINDOW.height * DENSITY };
const BROWSER_ARGS = [`--force-device-scale-factor=${DENSITY}`];
/** Stay safely below GitHub's 10 MB attachment limit on free plans. */
const TARGET_MAX_BYTES = 9.5 * 1024 * 1024;
/** Bare canvas coordinate away from cards and tooltips. */
const PARK_POS = [16, 676];

/**
 * Moves the pointer along an eased path so a viewer can follow it comfortably.
 *
 * @param {import('playwright').Page} page Page being recorded.
 * @param {number[]} at Current pointer position `[x, y]`; updated in place.
 * @param {number} x Target x.
 * @param {number} y Target y.
 * @param {number} [ms] Travel time. 800 ms keeps movement calm and readable.
 */
async function glide(page, at, x, y, ms = 800) {
  const [fromX, fromY] = at;
  const count = Math.max(1, Math.round(ms / 30));
  for (let i = 1; i <= count; i += 1) {
    const t = i / count;
    const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
    await page.mouse.move(fromX + (x - fromX) * eased, fromY + (y - fromY) * eased);
    await page.waitForTimeout(25);
  }
  at[0] = x;
  at[1] = y;
}

/** Moves the pointer to bare canvas margin so hover tooltips never pop up over badges. */
async function parkPointer(page, at) {
  await page.mouse.move(PARK_POS[0], PARK_POS[1]);
  at[0] = PARK_POS[0];
  at[1] = PARK_POS[1];
}

/** Moves to the middle of an element and clicks it with calm pointer travel. */
async function click(page, at, selector, ms = 800) {
  const box = await page.locator(selector).first().boundingBox();
  if (!box) throw new Error(`Missing element for click: ${selector}`);
  await glide(page, at, box.x + box.width / 2, box.y + box.height / 2, ms);
  await page.waitForTimeout(220);
  await page.mouse.down();
  await page.mouse.up();
}

/** Right-drags a zoom box around the combined bounding box of the given node IDs. */
async function zoomToNodes(page, at, nodeIds, margin = 24) {
  const boxes = [];
  for (const id of nodeIds) {
    const box = await page.locator(`.react-flow__node[data-id="${id}"]`).boundingBox();
    if (box) boxes.push(box);
  }
  if (boxes.length === 0) return;
  const left = Math.max(8, Math.min(...boxes.map((b) => b.x)) - margin);
  const top = Math.max(58, Math.min(...boxes.map((b) => b.y)) - margin);
  const right = Math.min(WINDOW.width - 8, Math.max(...boxes.map((b) => b.x + b.width)) + margin);
  const bottom = Math.min(WINDOW.height - 64, Math.max(...boxes.map((b) => b.y + b.height)) + margin);
  await glide(page, at, left, top, 750);
  await page.mouse.down({ button: 'right' });
  await glide(page, at, right, bottom, 950);
  await page.waitForTimeout(300);
  await page.mouse.up({ button: 'right' });
  await page.waitForTimeout(1600);
}

/** Double right-clicks on empty canvas margin to reset zoom cleanly. */
async function doubleRightReset(page, at) {
  await parkPointer(page, at);
  await page.waitForTimeout(300);
  for (const clickCount of [1, 2]) {
    await page.mouse.down({ button: 'right', clickCount });
    await page.waitForTimeout(70);
    await page.mouse.up({ button: 'right', clickCount });
    await page.waitForTimeout(140);
  }
  await page.waitForTimeout(1400);
}

/** Waits briefly for the React Flow camera to finish gliding. */
async function waitCamera(page, ms = 1400) {
  await page.waitForTimeout(ms);
}

/**
 * Installs recording-only overlay helpers (input badges, chapter pills, dividers, slates).
 * Never ships inside `dist/index.html`.
 */
function installOverlays() {
  const BUTTONS = ['Left', 'Middle', 'Right'];
  const KEYS = { ArrowRight: 'Right arrow', ArrowLeft: 'Left arrow', Escape: 'Esc', '/': '/ (Search)' };
  let badge;
  let timer;
  let held = null;
  const lastDown = {};

  const showBadge = (text, event, hideAfter) => {
    if (!badge) {
      badge = document.createElement('div');
      badge.id = 'pmd-rec-badge';
      badge.style.cssText =
        'position:fixed;left:50%;bottom:96px;z-index:2147483645;pointer-events:none;background:#0f172ae8;color:#fff;font:600 17px system-ui,-apple-system,sans-serif;padding:7px 14px;border-radius:8px;border:1px solid #334155;box-shadow:0 8px 24px #0004;white-space:nowrap';
      document.body.append(badge);
    }
    clearTimeout(timer);
    badge.textContent = text;
    badge.style.display = 'block';
    if (event) {
      const x = Math.min(window.innerWidth - 220, Math.max(16, event.clientX + 20));
      const y = Math.min(window.innerHeight - 64, Math.max(16, event.clientY + 20));
      badge.style.left = `${x}px`;
      badge.style.top = `${y}px`;
      badge.style.bottom = 'auto';
      badge.style.transform = 'none';
    } else {
      badge.style.left = '50%';
      badge.style.transform = 'translateX(-50%)';
      badge.style.top = 'auto';
      badge.style.bottom = '96px';
    }
    if (hideAfter) timer = setTimeout(() => { badge.style.display = 'none'; }, hideAfter);
  };

  addEventListener(
    'mousedown',
    (event) => {
      const name = BUTTONS[event.button];
      const twice = Date.now() - (lastDown[event.button] ?? 0) < 550;
      lastDown[event.button] = Date.now();
      held = { name, x: event.clientX, y: event.clientY, dragged: false };
      showBadge(twice ? `${name}: double-click` : `${name} click`, event);
    },
    true
  );
  addEventListener(
    'mousemove',
    (event) => {
      if (!held) return;
      held.dragged ||= Math.hypot(event.clientX - held.x, event.clientY - held.y) > 6;
      if (held.dragged) showBadge(`${held.name} drag`, event);
    },
    true
  );
  addEventListener(
    'mouseup',
    (event) => {
      if (held) showBadge(held.dragged ? `${held.name} released` : badge?.textContent ?? '', event, 900);
      held = null;
    },
    true
  );
  addEventListener(
    'keydown',
    (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (['Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) return;
      showBadge(`Key: ${KEYS[event.key] ?? event.key}`, null, 900);
    },
    true
  );

  window.__pmdRec = {
    setChapter(text) {
      let pill = document.getElementById('pmd-rec-chapter');
      if (!text) {
        if (pill) pill.remove();
        return;
      }
      if (!pill) {
        pill = document.createElement('div');
        pill.id = 'pmd-rec-chapter';
        pill.style.cssText =
          'position:fixed;right:16px;top:64px;z-index:2147483644;pointer-events:none;background:#0f172ae8;color:#f8fafc;font:600 14px system-ui,-apple-system,sans-serif;padding:7px 14px;border-radius:999px;border:1px solid #3b82f6;box-shadow:0 8px 20px #0003;max-width:460px;line-height:1.3';
        document.body.append(pill);
      }
      pill.textContent = text;
    },
    showDivider(stepLabel, title) {
      this.hideSlate();
      this.hideBadge();
      this.hidePromptCard();
      this.setChapter('');
      const overlay = document.createElement('div');
      overlay.id = 'pmd-rec-slate';
      overlay.style.cssText =
        'position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 20% 20%,#1e293b 0%,#020617 70%);color:#f8fafc;font-family:system-ui,-apple-system,sans-serif;padding:48px';
      const box = document.createElement('div');
      box.style.cssText = 'text-align:center;max-width:760px';
      const tag = document.createElement('div');
      tag.textContent = stepLabel;
      tag.style.cssText =
        'display:inline-block;font:700 13px ui-monospace,monospace;letter-spacing:0.1em;text-transform:uppercase;color:#93c5fd;background:#1e3a8a66;border:1px solid #3b82f688;padding:6px 14px;border-radius:999px;margin-bottom:20px';
      const h2 = document.createElement('div');
      h2.textContent = title;
      h2.style.cssText = 'font-size:44px;font-weight:800;line-height:1.15;letter-spacing:-0.02em;color:#ffffff';
      box.append(tag, h2);
      overlay.append(box);
      document.body.append(overlay);
    },
    showPromptCard(promptText, noteText) {
      this.hidePromptCard();
      this.setChapter('');
      const card = document.createElement('div');
      card.id = 'pmd-rec-prompt';
      card.style.cssText =
        'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2147483646;pointer-events:none;width:720px;max-width:90vw;background:#0f172af5;color:#f8fafc;border:1px solid #3b82f6;border-radius:16px;padding:28px 34px;box-shadow:0 24px 60px #0008;font-family:system-ui,-apple-system,sans-serif';
      const label = document.createElement('div');
      label.textContent = 'YOU TELL YOUR AI AGENT';
      label.style.cssText = 'font:700 12px ui-monospace,monospace;letter-spacing:0.1em;color:#60a5fa;margin-bottom:10px';
      const quote = document.createElement('div');
      quote.textContent = promptText;
      quote.style.cssText = 'font-size:26px;font-weight:700;line-height:1.3;color:#ffffff';
      card.append(label, quote);
      if (noteText) {
        const note = document.createElement('div');
        note.textContent = noteText;
        note.style.cssText = 'font-size:15px;color:#cbd5e1;margin-top:14px;line-height:1.45';
        card.append(note);
      }
      document.body.append(card);
    },
    hidePromptCard() {
      document.getElementById('pmd-rec-prompt')?.remove();
    },
    showSlate(spec) {
      this.hideSlate();
      const overlay = document.createElement('div');
      overlay.id = 'pmd-rec-slate';
      overlay.style.cssText =
        'position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 20% 20%,#1e293b 0%,#020617 70%);color:#f8fafc;font-family:system-ui,-apple-system,sans-serif;padding:48px';
      const box = document.createElement('div');
      box.style.cssText = 'max-width:920px;width:100%';

      const tag = document.createElement('div');
      tag.textContent = spec.tag;
      tag.style.cssText =
        'display:inline-block;font:700 13px ui-monospace,monospace;letter-spacing:0.08em;text-transform:uppercase;color:#93c5fd;background:#1e3a8a66;border:1px solid #3b82f688;padding:6px 14px;border-radius:999px;margin-bottom:22px';
      box.append(tag);

      const h1 = document.createElement('div');
      h1.textContent = spec.headline;
      h1.style.cssText = 'font-size:48px;font-weight:800;line-height:1.12;letter-spacing:-0.02em;color:#ffffff';
      box.append(h1);

      if (spec.subline) {
        const sub = document.createElement('div');
        sub.textContent = spec.subline;
        sub.style.cssText = 'font-size:21px;line-height:1.45;color:#cbd5e1;margin-top:18px;max-width:780px';
        box.append(sub);
      }

      if (spec.bullets?.length) {
        const ul = document.createElement('div');
        ul.style.cssText = 'display:grid;gap:12px;margin-top:28px';
        for (const item of spec.bullets) {
          const row = document.createElement('div');
          row.style.cssText = 'display:flex;align-items:center;gap:12px;font-size:19px;color:#e2e8f0';
          const dot = document.createElement('span');
          dot.style.cssText = 'width:8px;height:8px;border-radius:999px;background:#3b82f6;flex-shrink:0';
          const text = document.createElement('span');
          text.textContent = item;
          row.append(dot, text);
          ul.append(row);
        }
        box.append(ul);
      }

      if (spec.footer) {
        const foot = document.createElement('div');
        foot.textContent = spec.footer;
        foot.style.cssText =
          'font:600 14px ui-monospace,monospace;color:#94a3b8;margin-top:34px;padding-top:18px;border-top:1px solid #1e293b';
        box.append(foot);
      }

      overlay.append(box);
      document.body.append(overlay);
    },
    hideSlate() {
      document.getElementById('pmd-rec-slate')?.remove();
    },
    hideBadge() {
      const b = document.getElementById('pmd-rec-badge');
      if (b) b.style.display = 'none';
    },
  };
}

async function setChapter(page, text) {
  await page.evaluate((t) => window.__pmdRec.setChapter(t), text);
}

async function showDivider(page, stepLabel, title, durationMs = 1700) {
  await page.evaluate(([s, t]) => window.__pmdRec.showDivider(s, t), [stepLabel, title]);
  await page.waitForTimeout(durationMs);
  await page.evaluate(() => window.__pmdRec.hideSlate());
  await page.waitForTimeout(350);
}

async function showSlate(page, spec, durationMs = 3000) {
  await page.evaluate((s) => {
    window.__pmdRec.hideBadge();
    window.__pmdRec.hidePromptCard();
    window.__pmdRec.setChapter('');
    window.__pmdRec.showSlate(s);
  }, spec);
  await page.waitForTimeout(durationMs);
}

async function hideSlate(page) {
  await page.evaluate(() => window.__pmdRec.hideSlate());
}

async function showPromptCard(page, promptText, noteText, durationMs = 2800) {
  await page.evaluate(([p, n]) => window.__pmdRec.showPromptCard(p, n), [promptText, noteText]);
  await page.waitForTimeout(durationMs);
  await page.evaluate(() => window.__pmdRec.hidePromptCard());
}

async function openAddress(page, address, waitMs = 1200) {
  await page.goto(`${pathToFileURL(DIST_HTML)}#/${address}`);
  await page.locator('.react-flow__node').first().waitFor();
  await page.waitForTimeout(waitMs);
}

/**
 * Builds a clean temporary `dist/index.html` in `os.tmpdir()` where `030-c4-container`
 * includes one added `Redis Cache` card and edge, so `ai-update` and `hero` show a real
 * before/after build without ever mutating `030-diagrams/` in the repository.
 */
function buildAfterHtml() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pmd-after-'));
  fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(tmpDir, 'node_modules'));
  for (const name of ['020-app', '040-scripts']) {
    fs.cpSync(path.join(ROOT, name), path.join(tmpDir, name), { recursive: true });
  }
  for (const name of ['index.html', 'LICENSE', 'package.json', 'tsconfig.json', 'vite.config.ts']) {
    fs.copyFileSync(path.join(ROOT, name), path.join(tmpDir, name));
  }
  const diagDir = path.join(tmpDir, '030-diagrams');
  fs.mkdirSync(diagDir);
  for (const entry of fs.readdirSync(path.join(ROOT, '030-diagrams'))) {
    if (entry === '030-c4-container.json') continue;
    fs.symlinkSync(path.join(ROOT, '030-diagrams', entry), path.join(diagDir, entry));
  }
  const doc = JSON.parse(fs.readFileSync(path.join(ROOT, '030-diagrams', '030-c4-container.json'), 'utf8'));
  const apiService = doc.nodes.find((n) => n.id === 'api-service');
  apiService.handles.push({ id: 'cache-out', type: 'source', position: 'top' });
  doc.nodes.push({
    id: 'redis-cache',
    kind: 'baseCard',
    parentId: 'dashboard-boundary',
    title: 'Redis Cache',
    subtitle: 'Hot query response cache',
    tag: 'CACHE',
    tone: 'emerald',
    status: 'active',
    metric: '94% hit',
    details: 'Added by an AI agent from one plain-English prompt, then laid out and verified.',
    handles: [{ id: 'in', type: 'target', position: 'bottom' }],
  });
  doc.edges.push({
    id: 'e-api-cache',
    source: 'api-service',
    target: 'redis-cache',
    sourceHandle: 'cache-out',
    targetHandle: 'in',
    kind: 'animatedSvg',
    label: 'cache lookup',
    tone: 'emerald',
    durationSec: 1.8,
  });
  const afterPath = path.join(diagDir, '030-c4-container.json');
  fs.writeFileSync(afterPath, `${JSON.stringify(doc, null, 2)}\n`);
  execFileSync('node', [path.join(tmpDir, '040-scripts', '010-layout.mjs'), '030-c4-container'], {
    cwd: tmpDir,
    stdio: 'pipe',
  });
  try {
    execFileSync(path.join(ROOT, 'node_modules', '.bin', 'vite'), ['build'], {
      cwd: tmpDir,
      stdio: 'pipe',
    });
  } catch (err) {
    throw new Error(`temp vite build failed: ${err.stderr?.toString() || err.message}`);
  }
  return { tmpDir, htmlPath: path.join(tmpDir, 'dist', 'index.html') };
}

/**
 * One entry per video. The name matches a `<!-- video:name -->` block in a document.
 * `diagrams` lists every diagram that appears on screen.
 */
export const CLIPS = {
  hero: {
    address: '020-start-here-hub/overview',
    diagrams: ['020-start-here-hub', '030-c4-container', '110-presentation-slide-layouts', '080-orders-data-model', '040-multi-az-vpc'],
    needsAfterBuild: true,
    intro: {
      tag: 'PresentMyDiagrams · Full Walkthrough · No Sound',
      headline: 'Use agents to visualize work by agents.',
      subline:
        'Open this free, MIT-licensed repo, point your AI coding agent at it, and describe your system in plain English. Never draw a diagram by hand again.',
      bullets: [
        '1. Ask your AI agent for a change → verified diagram',
        '2. Present step-by-step slides on the same live canvas',
        '3. Click into an entity-relationship data model and back',
        '4. Switch diagrams, search, dark mode & pin layout tweaks',
      ],
      footer: 'Free · Open Source (MIT) · Zero servers needed · Works offline',
    },
    outro: {
      tag: 'PresentMyDiagrams · Ready to Try',
      headline: 'Never draw a diagram by hand again.',
      subline: 'Keep your diagrams and presentations in sync automatically as systems change.',
      bullets: [
        '1. Click the live demo link in the README',
        '2. Clone the repo and run: npm install && npm run build',
        '3. Point Claude Code, Codex, or Cursor at it and describe your system',
      ],
      footer: 'presentmydiagrams.com · MIT License',
    },
    play: async (page, at, ctx) => {
      // Beat 1: AI prompt → zoomed-in updated diagram.
      await showDivider(page, '1 of 5', 'Ask your AI agent for a change');
      await parkPointer(page, at);
      await page.waitForTimeout(1600);
      await showPromptCard(
        page,
        '"Add a Redis Cache card connected to API Service."',
        'The agent edits JSON, runs npm run layout, and verifies no overlaps.',
        2800
      );
      await page.goto(`${pathToFileURL(ctx.afterHtml)}#/030-c4-container/overview`);
      await page.locator('.react-flow__node[data-id="redis-cache"]').waitFor();
      await waitCamera(page, 1000);
      await zoomToNodes(page, at, ['api-service', 'redis-cache'], 40);
      await parkPointer(page, at);
      await page.waitForTimeout(2000);

      // Beat 2: Step-by-step revealing slides.
      await openAddress(page, '110-presentation-slide-layouts/slide/3', 1000);
      await showDivider(page, '2 of 5', 'Step-by-step slides on the same canvas');
      await parkPointer(page, at);
      for (let i = 0; i < 3; i += 1) {
        await page.keyboard.press('ArrowRight');
        await page.waitForTimeout(1600);
      }
      await page.waitForTimeout(1000);

      // Beat 3: Inspect card and line rule details (no competing chapter pill while drawer is open).
      await openAddress(page, '040-multi-az-vpc/overview', 1000);
      await showDivider(page, '3 of 5', 'Click lines and ports for hidden details');
      await click(page, at, '[data-pmd-edge-button="e-alb-az2"]');
      await page.waitForTimeout(2200);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(600);
      await parkPointer(page, at);

      // Beat 4: Drill into Orders Data Model ER schema & return to exact slide.
      await openAddress(page, '020-start-here-hub/slide/1', 1000);
      await showDivider(page, '4 of 5', 'Open an ER data model & return');
      await click(page, at, '[data-pmd-node="hub-er"] [data-pmd-diagram-link]');
      await waitCamera(page, 2200);
      await click(page, at, '[data-pmd-back="true"]');
      await waitCamera(page, 1600);

      // Beat 5: Switch diagrams top-left, search, and toggle dark mode from Settings.
      await openAddress(page, '040-multi-az-vpc/overview', 1000);
      await showDivider(page, '5 of 5', 'Switch diagrams, search & dark mode');
      await setChapter(page, 'Search any card with /');
      await page.keyboard.press('/');
      await page.locator('input[aria-label="Search cards"]').fill('primary');
      await page.waitForTimeout(1200);
      await page.keyboard.press('Enter');
      await setChapter(page, '');
      await waitCamera(page, 1800);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
      await click(page, at, '[data-pmd-settings="true"]');
      await click(page, at, '[data-pmd-theme="true"]');
      await page.waitForTimeout(450);
      await click(page, at, '[data-pmd-theme="true"]');
      await page.keyboard.press('Escape');
      await parkPointer(page, at);
      await page.waitForTimeout(1800);
    },
  },
  'ai-update': {
    address: '030-c4-container/overview',
    diagrams: ['030-c4-container'],
    needsAfterBuild: true,
    intro: {
      tag: 'AI Workflow · Before & After',
      headline: 'Ask your AI agent to update the diagram.',
      subline: 'Prompt: "Add a Redis Cache card connected to API Service."',
      bullets: [
        'Recorded before/after of a real layout & build',
        'No manual box dragging required',
        'Automated checks reject overlaps and broken links',
      ],
      footer: 'npm run layout && npm run verify',
    },
    outro: {
      tag: 'Takeaway',
      headline: 'Change diagrams by describing the change.',
      subline: 'Your AI agent updates JSON, computes layout, and verifies the rendered HTML.',
      footer: 'Point Claude Code, Codex, or Cursor at this repo',
    },
    play: async (page, at, ctx) => {
      await parkPointer(page, at);
      await page.waitForTimeout(1800);
      await showPromptCard(
        page,
        '"Add a Redis Cache card connected to API Service."',
        'Before/after of an agent run: edits JSON → runs layout → verifies build.',
        2800
      );
      await page.goto(`${pathToFileURL(ctx.afterHtml)}#/030-c4-container/overview`);
      await page.locator('.react-flow__node[data-id="redis-cache"]').waitFor();
      await waitCamera(page, 1000);
      await zoomToNodes(page, at, ['api-service', 'redis-cache'], 40);
      await parkPointer(page, at);
      await page.waitForTimeout(2400);
    },
  },
  'switch-and-explore': {
    address: '020-start-here-hub/overview',
    diagrams: ['020-start-here-hub', '040-multi-az-vpc'],
    intro: {
      tag: 'Explore · Multi-Diagram Viewer',
      headline: 'Multiple diagrams, search, and detail drawers.',
      subline: 'Every diagram lives inside one offline dist/index.html file.',
      bullets: [
        'Top-left Diagrams dropdown switches pages',
        'Press / to search cards by title, tag, or ID',
        'Click any card, line button, or port for details',
      ],
      footer: 'Try it in the live demo or dist/index.html',
    },
    outro: {
      tag: 'Takeaway',
      headline: 'Switch diagrams top-left. Press / to jump anywhere.',
      subline: 'Every card, line button, and port button opens full details in the side drawer.',
      footer: 'Shortcuts: / Search · Esc Close drawer · ? All shortcuts',
    },
    play: async (page, at) => {
      await setChapter(page, 'Switch diagrams with the top-left dropdown');
      await parkPointer(page, at);
      await page.waitForTimeout(1200);
      await page.locator('#pmd-diagram-select').selectOption('040-multi-az-vpc');
      await waitCamera(page, 1600);
      await setChapter(page, 'Search any card with /');
      await page.keyboard.press('/');
      await page.locator('input[aria-label="Search cards"]').fill('app');
      await page.waitForTimeout(1200);
      await page.keyboard.press('Enter');
      await setChapter(page, '');
      await waitCamera(page, 1800);
      await page.keyboard.press('Escape');
      await click(page, at, '[data-pmd-edge-button="e-alb-az2"]');
      await parkPointer(page, at);
      await page.waitForTimeout(2200);
    },
  },
  'present-and-reveal': {
    address: '110-presentation-slide-layouts/slide/3',
    diagrams: ['110-presentation-slide-layouts'],
    intro: {
      tag: 'Present · Same Live Canvas',
      headline: 'Present step-by-step slides over the live diagram.',
      subline: 'Your presentation and your architecture diagram can never drift apart.',
      bullets: [
        'Press Right arrow to reveal each step cleanly',
        'Toggle Overview to explore the full diagram',
        'Click Present Slides to resume the exact step',
      ],
      footer: 'Shortcuts: → / ← Next/Prev · Esc Overview',
    },
    outro: {
      tag: 'Takeaway',
      headline: 'One diagram. Both reference map and slide deck.',
      subline: 'Upcoming cards stay hidden while the camera stays completely still.',
      footer: 'Export any deck to PDF: npm run export:pdf -- <id>',
    },
    play: async (page, at) => {
      await parkPointer(page, at);
      await page.waitForTimeout(1200);
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(1800);
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(1800);
      await setChapter(page, 'Switch to Overview anytime');
      await click(page, at, '[data-pmd-slide-toggle="true"]');
      await waitCamera(page, 1800);
      await setChapter(page, 'Return right back to the exact step');
      await click(page, at, '[data-pmd-slide-toggle="true"]');
      await waitCamera(page, 1800);
      await parkPointer(page, at);
    },
  },
  'drill-and-zoom': {
    address: '020-start-here-hub/slide/1',
    diagrams: ['020-start-here-hub', '080-orders-data-model'],
    intro: {
      tag: 'Navigate · Depth & Zoom',
      headline: 'Drill into an ER data model and zoom to any area.',
      subline: 'Keep the top diagram readable and link complex schemas into their own file.',
      bullets: [
        'Click Open on Orders Data Model to inspect the ER schema',
        'Right-drag a box to zoom; double right-click to reset',
        'Click Back to return to the exact slide and step',
      ],
      footer: 'Browser Back also preserves your exact position',
    },
    outro: {
      tag: 'Takeaway',
      headline: 'Start simple. Go deeper on click. Zoom with right-drag.',
      subline: 'Double right-click returns to the active slide or full diagram.',
      footer: 'No right mouse button? Use +, -, slider, or 0',
    },
    play: async (page, at) => {
      await parkPointer(page, at);
      await page.waitForTimeout(900);
      await setChapter(page, 'Click Open to inspect Orders Data Model');
      await click(page, at, '[data-pmd-node="hub-er"] [data-pmd-diagram-link]');
      await setChapter(page, '');
      await waitCamera(page, 2200);
      await setChapter(page, 'Right-drag a box to zoom smoothly');
      await zoomToNodes(page, at, ['orders', 'payments'], 26);
      await setChapter(page, 'Double right-click to reset zoom');
      await doubleRightReset(page, at);
      await setChapter(page, 'Back to restores the exact slide');
      await click(page, at, '[data-pmd-back="true"]');
      await setChapter(page, '');
      await waitCamera(page, 1600);
      await parkPointer(page, at);
    },
  },
  'theme-and-pin': {
    address: '040-multi-az-vpc/overview',
    diagrams: ['040-multi-az-vpc'],
    intro: {
      tag: 'Customize · Theme & Layout Pinning',
      headline: 'Dark mode and layout pinning for your AI agent.',
      subline: 'Adjust how the diagram looks, then keep your manual tweaks across future AI edits.',
      bullets: [
        'Cycle System / Light / Dark themes in the top bar',
        'Drag any card to adjust spacing',
        'Open Edit Layout → Copy Positions to pin cards in JSON',
      ],
      footer: 'Pinned cards never move when npm run layout runs again',
    },
    outro: {
      tag: 'Takeaway',
      headline: 'Paste Copy Positions JSON to your AI agent.',
      subline: 'Unpinned cards make room while your pinned positions stay locked.',
      footer: 'Works even when file:// blocks the clipboard',
    },
    play: async (page, at) => {
      await parkPointer(page, at);
      await page.waitForTimeout(1000);
      await click(page, at, '[data-pmd-settings="true"]');
      await click(page, at, '[data-pmd-theme="true"]');
      await page.waitForTimeout(550);
      await click(page, at, '[data-pmd-theme="true"]');
      await page.keyboard.press('Escape');
      await parkPointer(page, at);
      await page.waitForTimeout(1600);
      await setChapter(page, 'Drag a card to fine-tune its spot');
      const card = await page.locator('.react-flow__node[data-id="db-standby"]').boundingBox();
      if (card) {
        await glide(page, at, card.x + card.width / 2, card.y + card.height / 2, 750);
        await page.mouse.down();
        await glide(page, at, card.x + card.width / 2, card.y + card.height / 2 - 70, 850);
        await page.mouse.up();
        await page.waitForTimeout(1000);
      }
      await setChapter(page, '');
      await click(page, at, '[data-pmd-settings="true"]');
      await click(page, at, '[data-pmd-devtools="true"]');
      await page.waitForTimeout(900);
      await click(page, at, 'button:has-text("Copy Positions")');
      await parkPointer(page, at);
      await page.waitForTimeout(2200);
    },
  },
};

/**
 * Fingerprints everything that can change what one clip shows.
 *
 * @param {string} name Clip name.
 * @param {string} [root] Repository root.
 * @returns {string | null} Short hash, or `null` when a diagram of the clip is deleted.
 */
export function clipFingerprint(name, root = ROOT) {
  const clip = CLIPS[name];
  const diagrams = clip.diagrams.map((id) => path.join('030-diagrams', `${id}.json`));
  if (diagrams.some((file) => !fs.existsSync(path.join(root, file)))) return null;
  const viewer = fs
    .readdirSync(path.join(root, '020-app'), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.') && !entry.name.endsWith('.md'))
    .map((entry) => path.relative(root, path.join(entry.parentPath, entry.name)));
  const { dependencies } = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const parts = [
    ...[...viewer, ...diagrams, 'index.html']
      .sort()
      .flatMap((file) => [file.split(path.sep).join('/'), fs.readFileSync(path.join(root, file), 'utf8')]),
    JSON.stringify([dependencies, MADE_WITH, TOOL_VERSION, WINDOW, DENSITY, BROWSER_ARGS, clip.intro, clip.outro]),
    clip.address,
    ...[clip.play, glide, click, parkPointer, zoomToNodes, doubleRightReset, installOverlays, showSlate, showDivider, recordClip].map(String),
  ];
  return createHash('sha256').update(parts.join('\0').replaceAll('\r\n', '\n')).digest('hex').slice(0, 16);
}

/**
 * Fails when the app fills only part of the frame. The intro slate is dark, so
 * sample at the midpoint of the clip or the app corner after the slate ends.
 */
export function assertFillsFrame(file) {
  const duration = Number(
    execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], {
      encoding: 'utf8',
    }).trim()
  );
  const sampleAt = Math.min(duration * 0.5, Math.max(0.5, duration - 1));
  const corner = execFileSync('ffmpeg', [
    ...['-v', 'error', '-ss', sampleAt.toFixed(2), '-i', file, '-frames:v', '1'],
    ...['-vf', 'crop=8:8:iw-8:ih-8', '-pix_fmt', 'gray', '-f', 'rawvideo', '-'],
  ]);
  const avg = corner.reduce((sum, v) => sum + v, 0) / corner.length;
  if (avg > 118 && avg < 138) {
    throw new Error(`${file}: the app corner looks like screencast padding grey (${Math.round(avg)}). Do not publish it.`);
  }
}

/** Encodes raw WebM to H.264 MP4, stepping down quality/resolution if needed to stay under 9.5 MB. */
function encodeMp4(raw, mp4) {
  const ladder = [
    ['-c:v', 'libx264', '-preset', 'slow', '-crf', '23'],
    ['-c:v', 'libx264', '-preset', 'slow', '-crf', '26'],
    ['-c:v', 'libx264', '-preset', 'slow', '-crf', '28'],
    ['-vf', 'scale=1920:-2', '-c:v', 'libx264', '-preset', 'slow', '-crf', '25'],
    ['-vf', 'scale=1280:-2', '-c:v', 'libx264', '-preset', 'slow', '-crf', '24'],
  ];
  for (const profile of ladder) {
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', raw, ...profile, '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', mp4]);
    const size = fs.statSync(mp4).size;
    if (size <= TARGET_MAX_BYTES) return size;
  }
  const finalSize = fs.statSync(mp4).size;
  if (finalSize > 10 * 1024 * 1024) {
    throw new Error(`${mp4} is ${(finalSize / (1024 * 1024)).toFixed(2)} MB, exceeding GitHub's 10 MB limit.`);
  }
  return finalSize;
}

/** Creates a 4x6 contact sheet evenly spanning frame 0 through the final frame. */
function writeContactSheet(mp4, png) {
  const duration = Number(
    execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp4], {
      encoding: 'utf8',
    }).trim()
  );
  const fps = (24 / Math.max(duration, 1)).toFixed(4);
  execFileSync('ffmpeg', [
    '-v', 'error', '-y', '-i', mp4,
    '-vf', `fps=${fps},scale=640:-1,tile=4x6`,
    '-frames:v', '1',
    png,
  ]);
  return duration;
}

/** Records one clip, converts it, and writes a full-duration contact sheet for visual check. */
async function recordClip(browser, name, out, ctx) {
  const clip = CLIPS[name];
  const context = await browser.newContext({
    viewport: WINDOW,
    deviceScaleFactor: DENSITY,
    colorScheme: 'light',
    reducedMotion: 'no-preference',
  });
  const problems = await blockNetwork(context);
  await context.addInitScript(installOverlays);
  const page = await context.newPage();
  page.on('pageerror', (err) => problems.push(err.message));
  await openAddress(page, clip.address, 1100);
  await page.evaluate((s) => window.__pmdRec.showSlate(s), clip.intro);
  await page.waitForTimeout(200);

  const raw = path.join(out, `${name}.webm`);
  const mp4 = path.join(out, `${name}.mp4`);
  await page.screencast.start({ path: raw, size: PICTURE, quality: 100 });
  await page.screencast.showActions({ cursor: 'pointer', duration: 1, style: { title: 'display:none' } });
  const at = [...PARK_POS];
  await page.mouse.move(...at);
  await page.waitForTimeout(name === 'hero' ? 3400 : 2700);
  await hideSlate(page);
  await page.waitForTimeout(450);
  await clip.play(page, at, ctx);
  await showSlate(page, clip.outro, name === 'hero' ? 3400 : 2700);
  await page.screencast.stop();
  await context.close();
  if (problems.length > 0) throw new Error(`${name}: ${problems.join(', ')}`);

  const bytes = encodeMp4(raw, mp4);
  assertFillsFrame(mp4);
  const duration = writeContactSheet(mp4, path.join(out, `${name}.png`));
  fs.rmSync(raw);
  return { bytes, duration };
}

async function main(names) {
  const unknown = names.filter((name) => !Object.hasOwn(CLIPS, name));
  if (unknown.length > 0)
    throw new Error(`Unknown clip ${unknown.join(', ')}. Choose from ${Object.keys(CLIPS).join(', ')}.`);
  assertFreshBuild();
  for (const bin of ['ffmpeg', 'ffprobe']) {
    try {
      execFileSync(bin, ['-version'], { stdio: 'ignore' });
    } catch {
      throw new Error(`${bin} is missing. Install ffmpeg (on a Mac: brew install ffmpeg), then record again.`);
    }
  }
  const selected = names.length > 0 ? names : Object.keys(CLIPS);
  const out = path.join(ROOT, VIDEO_DIR);
  fs.mkdirSync(out, { recursive: true });
  const ctx = { afterHtml: null };
  let tempAfterDir = null;
  if (selected.some((name) => CLIPS[name].needsAfterBuild)) {
    const built = buildAfterHtml();
    tempAfterDir = built.tmpDir;
    ctx.afterHtml = built.htmlPath;
  }
  const browser = await launchChromium({ args: BROWSER_ARGS });
  try {
    for (const name of selected) {
      const fingerprint = clipFingerprint(name);
      if (!fingerprint) throw new Error(`${name}: it needs the sample diagrams ${CLIPS[name].diagrams.join(', ')}.`);
      const { bytes, duration } = await recordClip(browser, name, out, ctx);
      fs.writeFileSync(path.join(out, `${name}.json`), JSON.stringify({ sources: fingerprint }));
      console.log(
        `Recorded ${VIDEO_DIR}/${name}.mp4 (${duration.toFixed(1)}s, ${(bytes / (1024 * 1024)).toFixed(2)} MB). Open ${name}.png to inspect.`
      );
    }
  } finally {
    await browser.close();
    if (tempAfterDir) fs.rmSync(tempAfterDir, { recursive: true, force: true });
  }
}

if (isCommand(import.meta.url)) {
  main(process.argv.slice(2)).catch((err) => {
    console.error(`Recording failed: ${err.message}`);
    process.exit(1);
  });
}
