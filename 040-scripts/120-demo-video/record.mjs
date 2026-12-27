/**
 * Records one captioned MP4 tour per configured clip.
 *
 * Purpose: a viewer who has never seen the app learns a task from the video alone.
 * Each video opens on a title card, spotlights one control per step, says what to
 * do before the pointer moves, shows the result, and closes. It uploads nothing.
 *
 * Invariants:
 * - The browser draws at twice the window size, because a 1x picture blurs when a
 *   page stretches it. The screencast ignores an emulated density, so a launch flag
 *   sets it, and each recording is checked for grey padding.
 * - Requests outside the app and `allowHosts` are blocked, so private or third-party
 *   content cannot reach a public video by accident.
 * - A clip that fails a check gets no stamp, so it cannot be published.
 * - ffmpeg converts to H.264, which Apple devices decode, and lowers the quality by
 *   itself until the file fits the upload limit.
 *
 * Usage: node record.mjs [clip...] [--config <file>]
 */
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { DENSITY, fingerprint, isCommand, loadConfig, takeConfigOption } from "./lib.mjs";
import { overlay, THEMES } from "./overlay.mjs";

const BROWSER_ARGS = [`--force-device-scale-factor=${DENSITY}`];
/** Just under the lowest upload limit of GitHub, 10 MB. */
const MAX_BYTES = 9.5 * 1024 * 1024;
const PAD = 8;

const escape = (text) =>
  String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
/** Time to read a caption: a second to find it, then a slow reading pace. */
const readMs = (text) => Math.max(2200, 900 + text.split(/\s+/).length * 290);

/** Steps a viewer performs. Notes and page changes are not numbered. */
const isAction = (step) => !["note", "open", "wait", "move"].includes(step.do);

/** Drives one page: the overlay, the pointer, and the checks. */
async function director(page, size, problems) {
  const { width, height } = size;
  const pause = (ms) => page.waitForTimeout(ms);
  let theme = await page.evaluate(isDark);
  let at = null;
  const moments = [];
  let started = 0;
  const build = async () => {
    await page.evaluate(overlay, THEMES[theme ? "dark" : "light"]);
    if (at) await page.evaluate(([x, y]) => window.tour.cursor(x, y), at);
  };
  const ui = async (name, ...args) => {
    // A full page load removes the overlay, so it is rebuilt on demand.
    if (!(await page.evaluate(() => Boolean(window.tour)))) await build();
    return page.evaluate(([f, a]) => window.tour[f](...a), [name, args]);
  };

  /** Box of one selector, or of several together. Fails or reports when it cannot be shown. */
  const box = async (target, where) => {
    const boxes = [];
    for (const selector of [target].flat()) {
      const element = page.locator(selector).first();
      try {
        await element.waitFor({ state: "visible", timeout: 5000 });
      } catch {
        throw new Error(`${where}: nothing visible matches ${selector}`);
      }
      await element.scrollIntoViewIfNeeded();
      boxes.push(await element.boundingBox());
    }
    const x = Math.min(...boxes.map((b) => b.x));
    const y = Math.min(...boxes.map((b) => b.y));
    const union = {
      x,
      y,
      width: Math.max(...boxes.map((b) => b.x + b.width)) - x,
      height: Math.max(...boxes.map((b) => b.y + b.height)) - y,
    };
    if (x < 0 || y < 0 || x + union.width > width + 1 || y + union.height > height + 1)
      problems.push(`${where}: ${target} does not fit in the window`);
    if (union.width * union.height > width * height * 0.5)
      problems.push(`${where}: ${target} covers most of the window. Name a smaller element, or add "at".`);
    return union;
  };

  /** The panel, menu, or column around a target, which a caption should not hide. */
  const around = (target) =>
    page
      .locator([target].flat()[0])
      .first()
      .evaluate((element) => {
        let best = null;
        for (let a = element.parentElement; a && a !== document.body; a = a.parentElement) {
          const r = a.getBoundingClientRect();
          if (r.width * r.height < innerWidth * innerHeight * 0.2)
            best = { x: r.x, y: r.y, width: r.width, height: r.height };
        }
        return best;
      })
      .catch(() => null);

  /** Follows an app that switches between light and dark during a tour. */
  const retheme = async () => {
    const dark = await page.evaluate(isDark);
    if (dark === theme) return;
    theme = dark;
    await build();
  };

  /** Notes a moment to show on the contact sheet. */
  const mark = () => moments.push((Date.now() - started) / 1000);
  const start = () => (started = Date.now());

  /** Fails a step whose click would land on a banner, tooltip, or dialog over the target. */
  const uncovered = async (selector, [x, y], where) => {
    const free = await page
      .locator(selector)
      .first()
      .evaluate(
        (element, [x, y]) => {
          const hit = element.getRootNode().elementFromPoint(x, y);
          return Boolean(hit) && (element.contains(hit) || hit.closest("label")?.control === element);
        },
        [x, y]
      );
    if (!free)
      problems.push(`${where}: something covers ${selector}. Close it first, or move the pointer with a "move" step.`);
  };

  const center = (b) => [b.x + b.width / 2, b.y + b.height / 2];
  const move = async (x, y) => {
    await page.mouse.move(x, y);
    await ui("cursor", x, y);
    at = [x, y];
  };
  /** Eased travel. The pointer first appears beside its first target and never jumps afterwards. */
  const glide = async ([x, y]) => {
    if (!at) await move(Math.min(width - 30, x + 110), Math.min(height - 30, y + 90));
    const [fromX, fromY] = at;
    const count = Math.max(12, Math.round(Math.min(1100, 450 + Math.hypot(x - fromX, y - fromY) * 0.6) / 33));
    for (let i = 1; i <= count; i += 1) {
      const t = i / count;
      const eased = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      await move(fromX + (x - fromX) * eased, fromY + (y - fromY) * eased);
      await pause(16);
    }
  };

  const caption = async (where, options) => {
    const shown = await ui("call", options);
    if (shown.overlap > 0) problems.push(`${where}: the caption covers the target or its panel. Shorten "say".`);
    if (shown.x < 0 || shown.y < 0 || shown.x + shown.width > width || shown.y + shown.height > height)
      problems.push(`${where}: the caption runs off screen. Shorten "say".`);
  };

  return { page, pause, ui, box, around, center, glide, move, caption, retheme, mark, start, moments, uncovered };
}

/** Performs one step: show the control, say what to do, do it, then show the result. */
async function playStep(stage, step, index, total, base) {
  const { page, pause, ui, box, around, center, glide, move, caption, retheme, mark, uncovered } = stage;
  const where = `step ${index + 1}`;
  if (step.do === "wait") return pause(Number(step.value ?? 1000));
  if (step.do === "open") {
    await page.goto(new URL(step.value, base).href);
    return pause(1200);
  }
  await retheme();
  if (step.do === "move") {
    await glide(step.at ?? center(await box(step.target, where)));
    return pause(600);
  }
  if (step.do === "note") {
    await ui("card", `<div class="eye">${escape(step.label ?? "NOTE")}</div><h1>${escape(step.say)}</h1>`);
    await pause(readMs(step.say) + 600 - 500);
    mark();
    await pause(500);
    await ui("card", "");
    return pause(500);
  }

  let target = step.target && !step.at ? await box(step.target, where) : null;
  const destination = step.to ? await box(step.to, where) : null;
  if (step.at) {
    const [x, y] = step.at;
    target = { x: x - 20, y: y - 20, width: 40, height: 40 };
  }
  await ui("spot", target);
  await pause(450);
  await caption(where, {
    label: total > 1 ? `Step ${index + 1} of ${total}` : "Try this",
    i: index,
    n: total,
    say: step.say,
    keys: step.keys,
    box: target ?? { x: page.viewportSize().width / 2, y: page.viewportSize().height - 40, width: 0, height: 0 },
    avoid: [destination, step.target && !step.at ? await around(step.target) : null].filter(Boolean),
  });
  await pause(readMs(step.say) - 500);
  mark();
  await pause(500);

  const point = target && center(target);
  const button = step.button ?? "left";
  if (step.do === "key") {
    await pause(300);
    for (let i = 0; i < (step.times ?? 1); i += 1) {
      await page.keyboard.press(step.value);
      if (step.times > 1) await pause(900);
    }
  } else if (step.do === "box") {
    // A rubber band around the targets, for drag-to-zoom and drag-to-select.
    await glide([target.x - PAD, target.y - PAD]);
    await ui("spot", null);
    await page.mouse.down({ button });
    await glide([target.x + target.width + PAD, target.y + target.height + PAD]);
    await pause(400);
    mark();
    await page.mouse.up({ button });
  } else {
    await glide(point);
    await pause(250);
    if (step.target && !step.at) await uncovered(step.target, point, where);
    await ui("undim");
    if (step.do === "drag") {
      const drop = destination
        ? [destination.x + destination.width / 2, destination.y + Math.min(70, destination.height / 2)]
        : [point[0] + step.by[0], point[1] + step.by[1]];
      // Browsers record no picture of a built-in drag, so a copy of the element follows the pointer.
      await page
        .locator(step.target)
        .first()
        .evaluate((element, [x, y]) => element.draggable && window.tour.lift(element, x, y), point);
      await page.mouse.down({ button });
      if (destination) {
        await ui("spot", null);
        await ui("spot", destination);
        await ui("undim");
      } else await ui("spot", null);
      await glide(drop);
      await pause(350);
      mark();
      await page.mouse.up({ button });
      await ui("drop");
    } else if (step.do === "hover") {
      await pause(1200);
    } else {
      await ui("ripple", ...point);
      await pause(200);
      for (let count = 1; count <= (step.count ?? 1); count += 1) {
        await page.mouse.down({ button, clickCount: count });
        await pause(60);
        await page.mouse.up({ button, clickCount: count });
        await pause(100);
      }
      // These change the screen at once, so the caption must not linger over the new one.
      if (step.do === "click" || step.do === "select") {
        await ui("call", null);
        await ui("spot", null);
      }
      if (step.do === "type") await page.keyboard.type(step.value, { delay: 90 });
      if (step.do === "select") await pause(300);
      if (step.do === "select") await page.locator(step.target).first().selectOption(step.value);
    }
  }
  await pause(250);
  await ui("spot", null);
  await ui("call", null);
  await pause(step.settle ?? 900);
  mark();
  await retheme();

  if (step.result) {
    const shown = await box(step.result.target, `${where} result`);
    await ui("spot", shown);
    await pause(450);
    await caption(`${where} result`, {
      label: "✓ Result",
      i: total - 1,
      n: total,
      say: step.result.say,
      box: shown,
      avoid: [await around(step.result.target)].filter(Boolean),
    });
    await pause(readMs(step.result.say) - 500);
    mark();
    await pause(500);
    await ui("spot", null);
    await ui("call", null);
    await pause(400);
  }
}

/** Title card markup. The step list appears only when it fits on one screen. */
function titleCard(eyebrow, clip, actions) {
  const list =
    actions.length > 1 && actions.length <= 5
      ? `<ol>${actions.map((step, i) => `<li><b>${i + 1}</b>${escape(step.say)}</li>`).join("")}</ol>`
      : "";
  return `<div class="eye">${eyebrow}</div><h1>${escape(clip.title)}</h1><div class="sub">${escape(clip.outcome)}</div>${list}`;
}

/** Tells whether the app draws on a dark background. */
function isDark() {
  for (const element of [document.body, document.documentElement]) {
    const [r, g, b, a = 1] = getComputedStyle(element)
      .backgroundColor.match(/[\d.]+/g)
      .map(Number);
    if (a > 0) return r * 0.2126 + g * 0.7152 + b * 0.0722 < 110;
  }
  return matchMedia("(prefers-color-scheme: dark)").matches;
}

/** Encodes the recording, lowering the quality until it fits the upload limit. */
function encode(raw, video) {
  const ladder = [
    [23, 0],
    [27, 0],
    [30, 1920],
    [32, 1280],
  ];
  for (const [crf, width] of ladder) {
    execFileSync("ffmpeg", [
      ...["-v", "error", "-y", "-i", raw, ...(width ? ["-vf", `scale=${width}:-2`] : [])],
      ...["-c:v", "libx264", "-preset", "slow", "-crf", String(crf)],
      ...["-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", video],
    ]);
    if (fs.statSync(video).size <= MAX_BYTES) return;
  }
  throw new Error(`${video} is too large even at the lowest quality. Split the tour into two clips.`);
}

/**
 * Fails when the app fills only part of the frame. The screencast pads with mid
 * grey, which then covers the bottom right corner.
 *
 * @param {string} file Video to inspect.
 * @throws {Error} When the corner is padding grey.
 */
export function assertFillsFrame(file) {
  const sampleCorner = (seek) =>
    execFileSync("ffmpeg", [
      ...["-v", "error", "-ss", seek, "-i", file, "-frames:v", "1"],
      ...["-vf", "crop=8:8:iw-8:ih-8", "-pix_fmt", "gray", "-f", "rawvideo", "-"],
    ]);
  // Clips shorter than 0.5s return an empty buffer, which vacuously passes .every().
  let corner = sampleCorner("0.5");
  if (corner.length === 0) corner = sampleCorner("0");
  if (corner.length === 0) {
    throw new Error(`${file}: could not read a frame to check padding.`);
  }
  if (corner.every((value) => value >= 118 && value <= 138)) {
    throw new Error(`${file}: the bottom right corner is padding grey. Do not publish it.`);
  }
}

/** Starts the configured server and waits until it answers. */
async function startServer({ command, url }, root) {
  const portInUse = () =>
    fetch(url).then(
      () => true,
      () => false
    );
  const ready = () =>
    fetch(url).then(
      (res) => res.status < 500,
      () => false
    );
  // Recording a server that was already running could film another app.
  if (await portInUse())
    throw new Error(`Something already answers at ${url}. Use a free port in "server", or stop it if you started it.`);
  const child = spawn(command, {
    cwd: root,
    shell: true,
    detached: process.platform !== "win32",
    stdio: ["ignore", "ignore", "pipe"],
  });
  let stderr = "";
  child.stderr?.on("data", (chunk) => {
    if (stderr.length < 2048) stderr += chunk.toString("utf8");
  });
  const stop = () => {
    child.stderr?.destroy();
    try {
      if (process.platform === "win32") child.kill();
      else process.kill(-child.pid);
    } catch {
      // The server already stopped.
    }
  };
  // The server has its own process group, so it survives Ctrl-C unless the script stops it, even while it starts.
  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.once(signal, () => {
      stop();
      process.exit(130);
    });
  }
  for (let attempt = 0; attempt < 120; attempt += 1) {
    if (await ready()) return stop;
    if (child.exitCode !== null) break;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  stop();
  const detail = stderr.trim();
  const suffix = detail ? `\nServer stderr:\n${detail.slice(0, 2048)}` : "";
  throw new Error(`"${command}" did not serve ${url} within 60 seconds.${suffix}`);
}

/** Launches Chromium, or installed Chrome when Playwright's build is missing. */
async function launch(root) {
  let playwright;
  try {
    const { createRequire } = await import("node:module");
    playwright = createRequire(path.join(root, "package.json"))("playwright");
  } catch {
    throw new Error("Playwright is missing. Run: npm install --save-dev playwright && npx playwright install chromium");
  }
  try {
    return await playwright.chromium.launch({ args: BROWSER_ARGS });
  } catch (error) {
    if (!/Executable doesn't exist/.test(error.message)) throw error;
    console.warn("Warning: using installed Google Chrome. Run: npx playwright install chromium");
    return playwright.chromium.launch({ args: BROWSER_ARGS, channel: "chrome" });
  }
}

/** Writes the poster and a contact sheet with one frame for each moment worth checking. */
function review(video, moments, out, name) {
  const frames = fs.mkdtempSync(path.join(out, `${name}-frames-`));
  try {
    const length = Number(
      execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", video], {
        encoding: "utf8",
      })
    );
    // The screencast starts a moment after the clock does.
    const times = [0, ...moments.map((time) => time - 0.3), length - 0.5];
    times.forEach((time, i) => {
      execFileSync("ffmpeg", [
        ...["-v", "error", "-y", "-ss", String(Math.max(0, Math.min(time, length - 0.2))), "-i", video],
        ...["-frames:v", "1", "-vf", "scale=960:-2", path.join(frames, `${String(i).padStart(3, "0")}.png`)],
      ]);
    });
    execFileSync("ffmpeg", [
      ...["-v", "error", "-y", "-framerate", "1", "-i", path.join(frames, "%03d.png")],
      ...["-vf", `tile=3x${Math.min(4, Math.ceil(times.length / 3))}:padding=8:color=0x808080`],
      path.join(out, `${name}-sheet-%02d.png`),
    ]);
    execFileSync("ffmpeg", [
      "-v",
      "error",
      "-y",
      "-i",
      video,
      "-frames:v",
      "1",
      "-q:v",
      "3",
      path.join(out, `${name}.jpg`),
    ]);
  } finally {
    fs.rmSync(frames, { recursive: true, force: true });
  }
}

/** Records one clip, converts it, writes its poster and contact sheets, and returns the failed checks. */
async function recordClip(browser, config, name, root) {
  const clip = config.clips[name];
  const out = path.join(root, config.outDir);
  const context = await browser.newContext({
    viewport: config.window,
    deviceScaleFactor: DENSITY,
    colorScheme: clip.colorScheme ?? "light",
    reducedMotion: "no-preference",
  });
  const base = config.file ? pathToFileURL(path.join(root, config.file)).href : config.server.url;
  const hosts = new Set([...(config.server ? [new URL(config.server.url).host] : []), ...config.allowHosts]);
  const blocked = new Set();
  const errors = [];
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (["file:", "data:", "blob:", "about:"].includes(url.protocol) || hosts.has(url.host)) return route.continue();
    blocked.add(url.host);
    return route.abort();
  });
  // A dev server's reload socket stays open; sockets to other hosts are closed.
  await context.routeWebSocket(/.*/, (socket) => {
    const { host } = new URL(socket.url());
    if (hosts.has(host)) return void socket.connectToServer();
    blocked.add(host);
    socket.close();
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  const start = config.file ? `${base}${clip.path ?? ""}` : new URL(clip.path ?? "/", base).href;
  await page.goto(start);
  if (clip.ready) await page.locator(clip.ready).first().waitFor();
  await page.waitForTimeout(1200);
  if (!page.screencast)
    throw new Error("This Playwright has no page.screencast. Update it: npm install -D playwright@latest");

  const problems = [];
  const stage = await director(page, config.window, problems);
  const actions = clip.steps.filter(isAction);
  const eyebrow = actions.length === 1 ? "QUICK TIP" : `QUICK TOUR · ${actions.length} STEPS`;

  const raw = path.join(out, `${name}.webm`);
  const video = path.join(out, `${name}.mp4`);
  const size = { width: config.window.width * DENSITY, height: config.window.height * DENSITY };
  // The raw recording goes away even when the page or ffmpeg fails.
  try {
    // The title card is up before recording starts, so it is the frame a paused player shows.
    await stage.ui("card", titleCard(eyebrow, clip, actions));
    await stage.pause(400); // Let the card paint, or the first frame shows the app.
    await page.screencast.start({ path: raw, size, quality: 100 });
    stage.start();
    await stage.pause(2200 + Math.min(actions.length, 5) * 700);
    await stage.ui("card", "");
    await stage.pause(700);
    let done = 0;
    for (const step of clip.steps) {
      await playStep(stage, step, done, actions.length, start);
      if (isAction(step)) done += 1;
    }
    await stage.ui("cursor", 0, 0, 0);
    await stage.ui("card", titleCard("✓ DONE", clip, actions));
    await stage.pause(2500);
    await page.screencast.stop();
    await context.close();
    if (blocked.size > 0) console.warn(`Warning: ${name}: blocked requests to ${[...blocked].join(", ")}.`);
    if (errors.length > 0) problems.push(`the page threw: ${errors.join("; ")}`);
    encode(raw, video);
  } finally {
    fs.rmSync(raw, { force: true });
  }
  assertFillsFrame(video);
  review(video, stage.moments, out, name);
  return problems;
}

async function main(argv) {
  const { words, configFile } = takeConfigOption(argv);
  const root = process.cwd();
  const config = await loadConfig(root, configFile);
  const unknown = words.filter((word) => !Object.hasOwn(config.clips, word));
  if (unknown.length > 0)
    throw new Error(`Unknown clip ${unknown.join(", ")}. Choose from ${Object.keys(config.clips).join(", ")}.`);
  try {
    execFileSync("ffmpeg", ["-version"], { stdio: "ignore" });
  } catch {
    throw new Error("ffmpeg is missing. Install it (on a Mac: brew install ffmpeg), then record again.");
  }
  const out = path.join(root, config.outDir);
  fs.mkdirSync(out, { recursive: true });
  if (config.build) execFileSync(config.build, { cwd: root, shell: true, stdio: "inherit" });
  const stop = config.server ? await startServer(config.server, root) : () => {};
  let browser;
  try {
    browser = await launch(root);
    let failed = 0;
    for (const name of words.length > 0 ? words : Object.keys(config.clips)) {
      // A failed run must not leave an earlier video that looks current.
      // Exact names only, so a clip never removes the files of a clip with a longer name.
      const own = new RegExp(`^${name}(\\.json|\\.mp4|\\.jpg|-sheet-\\d+\\.png)$`);
      for (const file of fs.readdirSync(out)) {
        if (own.test(file)) fs.rmSync(path.join(out, file));
      }
      const sources = fingerprint(config, name, root);
      // One broken selector must not stop the other videos.
      const problems = await recordClip(browser, config, name, root).catch((error) => [error.message]);
      // Only a clean recording gets a stamp, and the publisher refuses a video without one.
      if (problems.length === 0) {
        fs.writeFileSync(path.join(out, `${name}.json`), JSON.stringify({ sources }));
        console.log(`Recorded ${config.outDir}/${name}.mp4. Open every ${name}-sheet-*.png before you publish.`);
      } else {
        failed += 1;
        console.error(`${name}: fix these, then record again:\n  ${problems.join("\n  ")}`);
      }
    }
    if (failed > 0) throw new Error(`${failed} video(s) failed their checks.`);
  } finally {
    await browser?.close();
    stop();
  }
}
if (isCommand(import.meta.url)) {
  main(process.argv.slice(2)).then(
    () => process.exit(0),
    (error) => {
      console.error(`Recording failed: ${error.message}`);
      process.exit(1);
    }
  );
}
