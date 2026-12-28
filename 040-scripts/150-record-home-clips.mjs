/**
 * Records the two videos that the website home page serves itself.
 *
 * Purpose: the home page plays these files from its own address, so a visitor
 * sees the product without a request to another host.
 *
 * Approach: the loop types the sentence that starts a new user, then builds a
 * small diagram with the command line in an empty temporary project and records
 * that page. The loop therefore shows what a user's build looks like. The tour is
 * the recorded `hero` demo video.
 *
 * Usage: npm run record:home, after `node 040-scripts/120-demo-video/record.mjs hero`.
 * Needs ffmpeg.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import DEMO from "../demo-video.config.mjs";
import { blockNetwork, launchChromium } from "./030-browser.mjs";
import { ROOT, USER_COMMAND, isCommand } from "./060-project-files.mjs";

const ASSETS = path.join(ROOT, "050-site", "020-assets");
const SIZE = { width: 1280, height: 720 };
const DIAGRAM = "010-pizza-order";
const REQUEST = `Run ${USER_COMMAND} and follow its instructions to draw how a pizza order gets to my door, as slides.`;
// Readers follow typing at about this pace without waiting for it.
const TYPE_MS = 45;
// Long enough to read one caption and see what changed.
const PAUSE_MS = 1400;

/** The diagram that the loop shows. Pinned places keep the two rows that read like a page. */
function pizzaDiagram() {
  const card = (id, title, subtitle, tag, tone, x, y, handles) => ({
    id,
    kind: "baseCard",
    title,
    subtitle,
    tag,
    tone,
    pinned: true,
    position: { x, y },
    width: 264,
    height: 112,
    handles: handles.map(([port, type, position]) => ({ id: port, type, position, kind: "base" })),
  });
  const line = (id, source, target, label, kind = "standard") => ({
    id,
    source,
    sourceHandle: "out",
    target,
    targetHandle: "in",
    kind,
    tone: "blue",
    label,
  });
  return {
    id: DIAGRAM,
    title: "How a pizza order gets to your door",
    subtitle: "Where it gets stuck",
    direction: "LR",
    initialView: "slides",
    nodes: [
      card("order", "You order a pizza", "On your phone", "STEP 1", "blue", 40, 40, [["out", "source", "right"]]),
      card("pay", "The shop takes payment", "Card or cash", "STEP 2", "blue", 400, 40, [
        ["in", "target", "left"],
        ["out", "source", "right"],
      ]),
      card("make", "The cook makes it", "Dough, sauce, toppings", "STEP 3", "blue", 760, 40, [
        ["in", "target", "left"],
        ["out", "source", "bottom"],
      ]),
      {
        ...card("oven", "The oven bakes it", "Only 2 pizzas fit at a time", "STUCK HERE", "amber", 760, 240, [
          ["in", "target", "top"],
          ["out", "source", "left"],
        ]),
        status: "warning",
      },
      card("drive", "A driver delivers it", "One trip, a few orders", "STEP 5", "emerald", 400, 240, [
        ["in", "target", "right"],
        ["out", "source", "left"],
      ]),
      card("door", "Pizza at your door", "About 40 minutes later", "DONE", "emerald", 40, 240, [
        ["in", "target", "right"],
      ]),
    ],
    edges: [
      line("order-pay", "order", "pay", "order"),
      line("pay-make", "pay", "make", "paid"),
      line("make-oven", "make", "oven", "ready to bake", "animatedSvg"),
      line("oven-drive", "oven", "drive", "baked", "animatedSvg"),
      line("drive-door", "drive", "door", "on the way"),
    ],
    slides: [
      {
        id: "waits",
        title: "Where a pizza order waits",
        targetIds: ["order", "pay", "make", "oven", "drive", "door"],
        steps: [
          { show: ["order", "pay"], caption: "You order, and the shop takes payment." },
          { show: ["make", "oven"], caption: "Stuck here: the oven fits only 2 pizzas." },
          { show: ["drive", "door"], caption: "A driver brings the pizza to your door." },
        ],
      },
    ],
  };
}

/** A plain picture of an AI assistant, so no product is shown that was not recorded. */
const REQUEST_PAGE = `<!doctype html><meta charset="utf-8"><style>
  body { margin: 0; background: #0b0f17; color: #e5e9f0; padding: 110px 80px; font: 30px/1.6 ui-monospace, Menlo, Consolas, monospace; }
  h1 { font: 600 24px system-ui, sans-serif; color: #8b93a3; margin: 0 0 26px; }
  #ask { max-width: 1040px; min-height: 150px; }
  #cursor { display: inline-block; width: 16px; height: 34px; vertical-align: -6px; background: #e5e9f0; }
  #state { color: #7ee787; margin-top: 30px; }
</style><h1>1. You ask your AI assistant</h1><div id="ask">&gt; <span id="text"></span><span id="cursor"></span></div><div id="state"></div>`;

const CAPTION_CSS = `position:fixed;left:50%;bottom:74px;transform:translateX(-50%);z-index:9999;background:#111827;color:#fff;
  font:700 22px system-ui,sans-serif;padding:12px 24px;border-radius:10px;white-space:nowrap`;

/** Builds the diagram as a user does: one file in an empty project, then `build`. */
function buildPage(project) {
  const folder = path.join(project, "presentmydiagrams");
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, `${DIAGRAM}.json`), `${JSON.stringify(pizzaDiagram(), null, 2)}\n`);
  execFileSync(process.execPath, [path.join(ROOT, "040-scripts", "110-cli.mjs"), "build", "--dir", project], {
    stdio: "inherit",
  });
  return path.join(folder, "index.html");
}

async function recordLoop(browser, html, raw) {
  const context = await browser.newContext({ viewport: SIZE, colorScheme: "light", reducedMotion: "no-preference" });
  await blockNetwork(context);
  const page = await context.newPage();
  await page.setContent(REQUEST_PAGE);
  await page.screencast.start({ path: raw, size: SIZE, quality: 100 });
  await page.locator("#text").evaluate(
    (node, [text, delay]) =>
      new Promise((done) => {
        let length = 0;
        const timer = setInterval(() => {
          node.textContent = text.slice(0, (length += 1));
          if (length === text.length) done(clearInterval(timer));
        }, delay);
      }),
    [REQUEST, TYPE_MS]
  );
  const state = async (text) => {
    await page.locator("#state").evaluate((node, value) => (node.textContent = value), text);
    await page.waitForTimeout(PAUSE_MS);
  };
  await state("● Reading your files and drawing…");
  await state("● Done: presentmydiagrams/index.html");

  await page.goto(`${pathToFileURL(html)}#/${DIAGRAM}/slide/1/step/1`);
  await page.locator(".react-flow__node").first().waitFor();
  const caption = (text) =>
    page.evaluate(
      ([value, css]) => {
        const node =
          document.getElementById("home-caption") ?? document.body.appendChild(document.createElement("div"));
        node.id = "home-caption";
        node.style.cssText = css;
        node.textContent = value;
      },
      [text, CAPTION_CSS]
    );
  await caption("2. It draws the picture");
  await page.waitForTimeout(PAUSE_MS * 1.5);
  await caption("3. You present it, one step at a time →");
  for (let step = 0; step < 2; step += 1) {
    await page.waitForTimeout(PAUSE_MS);
    await page.keyboard.press("ArrowRight");
  }
  await page.waitForTimeout(PAUSE_MS * 2);
  await page.screencast.stop();
  await context.close();
}

/**
 * Writes an MP4 that every browser plays and a still that shows before playback.
 * The demo videos are twice the page width, so both are scaled down to it.
 */
function encode(source, name, stillName, stillFromEnd) {
  const video = path.join(ASSETS, `${name}.mp4`);
  execFileSync("ffmpeg", [
    "-v",
    "error",
    "-y",
    "-i",
    source,
    "-an",
    "-vf",
    `scale=${SIZE.width}:-2`,
    "-r",
    "25",
    "-c:v",
    "libx264",
    "-crf",
    "28",
    "-preset",
    "slow",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    video,
  ]);
  execFileSync("ffmpeg", [
    "-v",
    "error",
    "-y",
    "-sseof",
    `-${stillFromEnd}`,
    "-i",
    video,
    "-frames:v",
    "1",
    "-q:v",
    "4",
    path.join(ASSETS, `${stillName}.jpg`),
  ]);
}

if (isCommand(import.meta.url)) {
  const tour = path.join(ROOT, DEMO.outDir, "hero.mp4");
  if (!fs.existsSync(tour)) throw new Error(`No video at ${tour}. Record the "hero" demo video first.`);
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "pmd-home-clips-"));
  const browser = await launchChromium();
  try {
    const raw = path.join(work, "loop.webm");
    await recordLoop(browser, buildPage(path.join(work, "project")), raw);
    encode(raw, "190-hero-loop", "200-hero-loop", 0.2);
    // Re-encoding keeps the tour small. The end card lasts about 3.5 seconds, so its still is the result before it.
    encode(tour, "170-hero-cut", "160-hero-cut", 4.2);
  } finally {
    await browser.close();
    fs.rmSync(work, { recursive: true, force: true });
  }
  console.log("Wrote 160-hero-cut, 170-hero-cut, 190-hero-loop, and 200-hero-loop into 050-site/020-assets/.");
}
