/**
 * Shared configuration, fingerprints, and document blocks for the demo video scripts.
 *
 * Purpose: the recorder and the publisher must agree on what a clip is and when its
 * video is old, so both read it from here.
 *
 * Invariant: this module needs only Node.js, so `publish.mjs --check` runs in CI
 * without a browser, ffmpeg, or the GitHub CLI.
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const DENSITY = 2;
const ACTIONS = ["click", "type", "select", "drag", "box", "key", "hover", "move", "note", "open", "wait"];
const SKIPPED = new Set([".git", "node_modules", ".DS_Store"]);

/**
 * Loads the clip configuration and fills in defaults.
 *
 * @param {string} root Repository root.
 * @param {string} file Configuration module, relative to the root.
 * @returns {Promise<object>} Configuration.
 * @throws {Error} When the file is missing or breaks a rule.
 */
export async function loadConfig(root, file) {
  const full = path.resolve(root, file);
  if (!fs.existsSync(full)) throw new Error(`No ${file}. Copy references/clips.example.mjs from the skill to start.`);
  const config = {
    documents: ["README.md"],
    outDir: "demo-videos-out",
    manifest: "demo-videos.json",
    window: { width: 1280, height: 720 },
    allowHosts: [],
    ...(await import(pathToFileURL(full).href)).default,
  };
  const clips = Object.entries(config.clips ?? {});
  if (clips.length === 0) throw new Error(`${file} defines no clips.`);
  for (const [name, clip] of clips) {
    if (!/^[a-z0-9-]+$/.test(name)) throw new Error(`Clip "${name}": use lowercase letters, digits, and hyphens.`);
    checkSteps(name, clip);
    if (!Array.isArray(clip.sources) || clip.sources.length === 0) {
      throw new Error(`Clip "${name}" needs "sources": the files and folders that change what it shows.`);
    }
  }
  if (Boolean(config.server) === Boolean(config.file)) {
    throw new Error(`${file} needs exactly one of "server" or "file".`);
  }
  return config;
}

/** Rejects a clip that the recorder could not turn into an understandable video. */
function checkSteps(name, clip) {
  if (!clip.title || !clip.outcome) throw new Error(`Clip "${name}" needs a "title" and an "outcome".`);
  if (!Array.isArray(clip.steps) || clip.steps.length === 0) throw new Error(`Clip "${name}" needs "steps".`);
  clip.steps.forEach((step, i) => {
    const fail = (what) => {
      throw new Error(`Clip "${name}", step ${i + 1}: ${what}.`);
    };
    if (!ACTIONS.includes(step.do)) fail(`"do" must be one of ${ACTIONS.join(", ")}`);
    if (!["wait", "open", "move"].includes(step.do) && !step.say) fail('"say" is missing');
    if (step.do !== "note" && step.say?.split(/\s+/).length > 14) fail('"say" is over 14 words');
    if (["type", "select", "drag", "box"].includes(step.do) && !step.target) fail('"target" is missing');
    if (["click", "hover", "move"].includes(step.do) && !step.target && !step.at) fail('"target" or "at" is missing');
    if (["type", "select", "key", "open"].includes(step.do) && !step.value) fail('"value" is missing');
    if (step.do === "drag" && !step.to && !step.by) fail('a drag needs "to" or "by"');
    if (step.result && !(step.result.target && step.result.say)) fail('"result" needs "target" and "say"');
  });
}

/** Lists the files under one source path, and fails on a path that matches nothing. */
function filesUnder(root, source, outDir) {
  const full = path.join(root, source);
  if (!fs.existsSync(full)) throw new Error(`Source "${source}" does not exist.`);
  if (fs.statSync(full).isFile()) return [source];
  // Strip trailing slashes so "./demo-videos-out/" matches path.join(".", "demo-videos-out").
  const normalizedOut = path.normalize(outDir).replace(/[/\\]+$/, "");
  return fs
    .readdirSync(full)
    .filter((name) => !SKIPPED.has(name) && path.join(source, name) !== normalizedOut)
    .flatMap((name) => filesUnder(root, path.join(source, name), outDir));
}

/**
 * Hashes everything that can change what one clip shows: its source files, its
 * steps, the window, and the recorder itself.
 *
 * @param {object} config Loaded configuration.
 * @param {string} name Clip name.
 * @param {string} root Repository root.
 * @returns {string} Short hash.
 */
export function fingerprint(config, name, root) {
  const clip = config.clips[name];
  const hash = createHash("sha256");
  // Git may check files out with Windows line endings, which change no picture.
  const add = (text) => hash.update(`${text.replaceAll("\r\n", "\n")}\0`, "latin1");
  for (const file of clip.sources.flatMap((source) => filesUnder(root, source, config.outDir)).sort()) {
    add(file.split(path.sep).join("/"));
    add(fs.readFileSync(path.join(root, file), "latin1"));
  }
  const app = [config.file, config.server?.command, config.server?.url, config.build, config.allowHosts];
  add(JSON.stringify([config.window, DENSITY, clip.path ?? "", clip.ready ?? "", app]));
  add(JSON.stringify([clip.title, clip.outcome, clip.colorScheme ?? "", clip.steps]));
  add(fs.readFileSync(fileURLToPath(new URL("./lib.mjs", import.meta.url)), "latin1"));
  add(fs.readFileSync(fileURLToPath(new URL("./record.mjs", import.meta.url)), "latin1"));
  add(fs.readFileSync(fileURLToPath(new URL("./overlay.mjs", import.meta.url)), "latin1"));
  return hash.digest("hex").slice(0, 16);
}

/** Matches one video block, with its markers as groups 1 and 3. */
export const blockPattern = (name) => new RegExp(`(<!-- video:${name} -->)([\\s\\S]*?)(<!-- /video:${name} -->)`, "g");

/**
 * Lists the video blocks of every configured document and rejects broken pairs.
 *
 * @returns {Map<string, string[]>} Clip name to the documents that show it.
 * @throws {Error} When a block misses a marker or names no clip.
 */
export function findBlocks(config, root) {
  const found = new Map();
  for (const doc of config.documents) {
    const file = path.join(root, doc);
    if (!fs.existsSync(file)) continue;
    const text = fs.readFileSync(file, "utf8");
    for (const name of new Set([...text.matchAll(/<!-- \/?video:(\S+) -->/g)].map((match) => match[1]))) {
      if (!Object.hasOwn(config.clips, name)) {
        throw new Error(`${doc}: the video block "${name}" names no clip in the configuration.`);
      }
      const markers = [...text.matchAll(new RegExp(`<!-- (/?)video:${name} -->`, "g"))].map((m) => m[1] || "open");
      if (markers.join() !== "open,/") {
        throw new Error(`${doc}: the video block "${name}" needs one opening and one closing marker, in that order.`);
      }
      found.set(name, [...(found.get(name) ?? []), doc]);
    }
  }
  return found;
}

export const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));

/** Reads the published state, which is empty before the first upload. */
export function readManifest(config, root) {
  const file = path.join(root, config.manifest);
  return { clips: {}, ...(fs.existsSync(file) ? readJson(file) : {}) };
}

/** Tells whether every document with a block for a clip holds its address. */
export function isShown(root, docs, address) {
  return docs.every((doc) => fs.readFileSync(path.join(root, doc), "utf8").includes(address));
}

/** Splits `--config <file>` from the other command line words. */
export function takeConfigOption(argv) {
  const words = [...argv];
  const at = words.indexOf("--config");
  if (at < 0) return { words, configFile: "demo-video.config.mjs" };
  const [, configFile] = words.splice(at, 2);
  if (!configFile) throw new Error("--config needs a file.");
  return { words, configFile };
}

/** Tells whether a module runs as a command rather than as an import. */
export const isCommand = (url) => Boolean(process.argv[1]) && fileURLToPath(url) === fs.realpathSync(process.argv[1]);
