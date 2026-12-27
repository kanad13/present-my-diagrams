/**
 * Uploads recorded clips to a GitHub issue and writes their addresses into documents.
 *
 * Purpose: GitHub shows a video player in Markdown only for an attachment address.
 * `gh issue comment --attach` creates one, so video files never enter Git.
 *
 * Invariants:
 * - An upload cannot be taken back, so nothing uploads without `--yes`, and every
 *   check that can run before the upload does.
 * - Documents and the manifest change only when every chosen clip has an address.
 * - A half-finished run resumes with `--from` and uploads nothing twice.
 *
 * Usage: node publish.mjs [clip...]            preview, upload nothing
 *        node publish.mjs [clip...] --yes      upload
 *        node publish.mjs --check              exit 1 when a shown video is old
 *        node publish.mjs --from <comment URL> finish an earlier upload
 *        Add --force to upload current clips again, and --config <file>.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {
  blockPattern,
  findBlocks,
  fingerprint,
  isCommand,
  isShown,
  loadConfig,
  readJson,
  readManifest,
  takeConfigOption,
} from "./lib.mjs";

/** The lowest upload limit that GitHub applies, for repositories on a free plan. */
const MAX_BYTES = 10 * 1024 * 1024;

const gh = (args) => execFileSync("gh", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Reads the command line. An unknown word stops the run, so a typo never uploads. */
function parse(words) {
  const options = { names: [], yes: false, check: false, force: false, from: null };
  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];
    if (word === "--yes") options.yes = true;
    else if (word === "--check") options.check = true;
    else if (word === "--force") options.force = true;
    else if (word === "--from") {
      options.from = words[(i += 1)] ?? null;
      if (!options.from) throw new Error("--from needs the address of the upload comment.");
    } else if (word.startsWith("-")) throw new Error(`Unknown option ${word}. Use --yes, --check, --force, or --from.`);
    else options.names.push(word);
  }
  return options;
}

/** Lists shown clips whose sources changed, or whose address a document lacks. */
export function listStale(config, root) {
  const { clips } = readManifest(config, root);
  return [...findBlocks(config, root)]
    .filter(
      ([name, docs]) =>
        !clips[name]?.url ||
        clips[name]?.sources !== fingerprint(config, name, root) ||
        !isShown(root, docs, clips[name].url)
    )
    .map(([name]) => name);
}

/**
 * Puts each published address into its blocks, then saves the manifest.
 * Every text is ready on disk before the first file changes.
 */
function writeAll(config, root, manifest, names) {
  const manifestWrite = [path.join(root, config.manifest), `${JSON.stringify(manifest, null, 2)}\n`];
  const documents = config.documents
    .filter((doc) => fs.existsSync(path.join(root, doc)))
    .map((doc) => {
      let text = fs.readFileSync(path.join(root, doc), "utf8");
      const gap = text.includes("\r\n") ? "\r\n\r\n" : "\n\n";
      // The address needs its own paragraph, or GitHub shows a link instead of a player.
      for (const name of names) text = text.replace(blockPattern(name), `$1${gap}${manifest.clips[name].url}${gap}$3`);
      return [path.join(root, doc), text];
    });
  // The manifest goes first. If a later write fails, the next run adds the address without a second upload.
  const writes = [manifestWrite, ...documents];
  try {
    for (const [file, text] of writes) fs.writeFileSync(`${file}.tmp`, text);
    for (const [file] of writes) fs.renameSync(`${file}.tmp`, file);
  } finally {
    for (const [file] of writes) fs.rmSync(`${file}.tmp`, { force: true });
  }
}

/** Reads every upload made from this machine, newest last. */
const readUploads = (file) => (fs.existsSync(file) ? readJson(file) : []);

/** Reads the addresses of an uploaded comment and writes them down. */
function finish({ config, root, manifest, repository }, upload, unfilled) {
  const id = /#issuecomment-(\d+)/.exec(upload.comment)?.[1];
  const body = gh(["api", `repos/${repository}/issues/comments/${id}`, "-q", ".body"]);
  const pattern = /Clip `([a-z0-9-]+)`\s+(https:\/\/github\.com\/user-attachments\/assets\/[0-9a-f-]+)/g;
  const urls = new Map([...body.matchAll(pattern)].map((match) => [match[1], match[2]]));
  const names = Object.keys(upload.sources);
  const missing = names.filter((name) => !urls.has(name));
  if (missing.length > 0) {
    throw new Error(
      `No address for ${missing.join(", ")} in ${upload.comment}. Documents are unchanged. Run again with --yes --force.`
    );
  }
  for (const name of names) manifest.clips[name] = { url: urls.get(name), sources: upload.sources[name] };
  writeAll(config, root, manifest, [...names, ...unfilled]);
  console.log(`Published ${names.join(", ")}. Review "git diff", then commit.`);
}

/** Picks the clips to upload and runs every check that needs no network. */
function choose({ config, root, manifest, saved }, options, blocks) {
  const sources = {};
  const unfilled = [];
  for (const name of options.names.length > 0 ? options.names : blocks.keys()) {
    if (!blocks.has(name)) throw new Error(`No document has a <!-- video:${name} --> block.`);
    const current = fingerprint(config, name, root);
    const published = manifest.clips[name];
    if (published?.url && published?.sources === current && !options.force) {
      if (!isShown(root, blocks.get(name), published.url)) unfilled.push(name);
      continue;
    }
    const file = path.join(root, config.outDir, `${name}.mp4`);
    const stamp = path.join(root, config.outDir, `${name}.json`);
    if (!fs.existsSync(file) || !fs.existsSync(stamp)) throw new Error(`${name}: record it first.`);
    if (readJson(stamp).sources !== current)
      throw new Error(`${name}: the recording is older than its sources. Record it again.`);
    if (fs.statSync(file).size > MAX_BYTES) throw new Error(`${name}: the file is larger than the 10 MB upload limit.`);
    sources[name] = current;
  }
  // An upload that never reached the documents must be finished, not repeated.
  const uploads = readUploads(saved);
  const uploaded = (name) => uploads.findLast((upload) => upload.sources[name] === sources[name]);
  const repeated = Object.keys(sources).filter(
    (name) => uploaded(name) && manifest.clips[name]?.sources !== sources[name]
  );
  if (repeated.length > 0 && !options.force) {
    throw new Error(
      `${repeated.join(", ")} is uploaded already. Run again with: --from ${uploaded(repeated[0]).comment}`
    );
  }
  return { sources, unfilled };
}

/** Uploads the chosen clips in one comment and saves its address. */
function send({ config, root, repository, saved }, sources) {
  const names = Object.keys(sources);
  if (!gh(["issue", "comment", "--help"]).includes("--attach")) {
    throw new Error('Update the GitHub CLI: "gh issue comment" has no --attach option.');
  }
  const out = path.join(root, config.outDir);
  const bodyFile = path.join(out, "comment.md");
  fs.writeFileSync(bodyFile, `${names.map((name) => `Clip \`${name}\`\n\n![](./${name}.mp4)`).join("\n\n")}\n`);
  const attach = names.flatMap((name) => ["--attach", path.join(out, `${name}.mp4`)]);
  let output;
  let failure = null;
  try {
    output = gh([
      "issue",
      "comment",
      String(config.storageIssue),
      "-R",
      repository,
      "--body-file",
      bodyFile,
      ...attach,
    ]);
  } catch (error) {
    // `gh` posts the comment with the files that did upload, then fails.
    output = `${error.stdout ?? ""}`;
    failure = error;
  }
  // Only an address of the storage issue counts; a warning may name other comments.
  const issue = `https://github.com/${repository}/issues/${config.storageIssue}`;
  const comment = new RegExp(`${escape(issue)}#issuecomment-\\d+`).exec(output)?.[0];
  if (!comment) {
    throw new Error(
      `The upload failed: ${`${failure?.stderr ?? output}`.trim()}. Check issue ${config.storageIssue} before you try again.`
    );
  }
  // Print the address before saving it, so a full disk cannot hide the upload.
  console.log(`Uploaded to ${comment}. If the next step fails, run again with: --from ${comment}`);
  fs.writeFileSync(saved, JSON.stringify([...readUploads(saved), { comment, sources }]));
  return { comment, sources };
}

async function publish(argv, root = process.cwd()) {
  const { words, configFile } = takeConfigOption(argv);
  const options = parse(words);
  if (options.from && options.check) throw new Error("--from writes documents, so it cannot join --check.");
  const config = await loadConfig(root, configFile);
  const unknown = options.names.filter((name) => !Object.hasOwn(config.clips, name));
  if (unknown.length > 0) throw new Error(`Unknown clip ${unknown.join(", ")}.`);
  if (options.check) {
    const stale = listStale(config, root);
    console.log(stale.length > 0 ? `Out of date: ${stale.join(", ")}.` : "Videos are current.");
    return stale.length > 0 ? 1 : 0;
  }
  const hasIssue = Number.isInteger(config.storageIssue) && config.storageIssue > 0;
  const needIssue = () => {
    if (!hasIssue)
      throw new Error(`Set "storageIssue" in ${configFile} to the number of the issue that holds the uploads.`);
  };
  const blocks = findBlocks(config, root);
  if (blocks.size === 0) throw new Error(`No <!-- video:name --> block in ${config.documents.join(", ")}.`);
  const view = JSON.parse(
    gh(["repo", "view", ...(config.repository ? [config.repository] : []), "--json", "nameWithOwner,visibility"])
  );
  const repository = view.nameWithOwner;
  const manifest = readManifest(config, root);
  const saved = path.join(root, config.outDir, "uploads.json");
  const context = { config, root, manifest, repository, saved };
  if (options.from) {
    needIssue();
    const upload = readUploads(saved).findLast((entry) => entry.comment === options.from);
    if (!upload) throw new Error(`No saved upload for ${options.from}. Run again with --yes --force.`);
    finish(context, upload, []);
    return 0;
  }
  const { sources, unfilled } = choose(context, options, blocks);
  const names = Object.keys(sources);
  if (names.length === 0) {
    // A new block for a published clip needs its address, not a second upload.
    if (unfilled.length === 0) console.log("Videos are current. Nothing to upload.");
    else if (!options.yes) console.log(`Preview only. Would add the published address of ${unfilled.join(", ")}.`);
    else {
      writeAll(config, root, manifest, unfilled);
      console.log(`Added the published address of ${unfilled.join(", ")}.`);
    }
    return 0;
  }
  if (!options.yes) {
    const audience =
      view.visibility === "PUBLIC" ? "anyone can watch them" : "people with access to the repository can watch them";
    console.log(
      `Preview only. Would upload ${names.join(", ")} to ${hasIssue ? `issue ${config.storageIssue}` : "a new storage issue"} of ${repository} (${view.visibility}: ${audience}).`
    );
    console.log("An upload cannot be taken back. Get the user's approval, then run again with --yes.");
    return 0;
  }
  needIssue();
  finish(context, send(context, sources), unfilled);
  return 0;
}

if (isCommand(import.meta.url)) {
  publish(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (error) => {
      console.error(`Publish failed: ${error.message}`);
      process.exit(1);
    }
  );
}
