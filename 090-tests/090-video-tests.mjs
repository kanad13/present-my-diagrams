/**
 * Tests video publishing against a throwaway workspace and a fake GitHub CLI.
 *
 * Architectural Purpose:
 *   An upload is public and permanent, so no test may reach GitHub. Each test
 *   builds its own documents, manifest, and recordings.
 */
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { ROOT } from '../040-scripts/060-project-files.mjs';
import { CLIPS, VIDEO_DIR, assertFillsFrame, clipFingerprint } from '../040-scripts/070-record-videos.mjs';
import { MANIFEST, listStale, parseArgs, publish } from '../040-scripts/080-publish-videos.mjs';

const COMMENT = 'https://github.com/o/r/issues/4#issuecomment-99';
const url = (n) => `https://github.com/user-attachments/assets/0000-${n}`;
const fingerprint = (name) => `hash-${name}`;
const block = (name) => `<!-- video:${name} -->\n\n<!-- /video:${name} -->\n`;

/** Builds a workspace with two recorded clips that no document has published yet. */
function workspace(t, { readme = block('ai-update') + block('present-and-reveal') } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pmd-video-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const write = (file, text) => {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), text);
  };
  write('README.md', readme);
  write('package.json', JSON.stringify({ repository: { url: 'git+https://github.com/o/r.git' } }));
  write(MANIFEST, JSON.stringify({ storageIssue: 4 }));
  for (const name of ['ai-update', 'present-and-reveal']) {
    write(path.join(VIDEO_DIR, `${name}.mp4`), 'video');
    write(path.join(VIDEO_DIR, `${name}.json`), JSON.stringify({ sources: fingerprint(name) }));
  }
  const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
  return { root, read, write };
}

/** Records every call and answers as `gh` does. */
function fakeGh({ answered = ['ai-update', 'present-and-reveal'], fail = null } = {}) {
  const calls = [];
  const gh = (args) => {
    calls.push(args);
    if (args.includes('--help')) return '--attach file';
    if (args[0] === 'api')
      return answered.map((name) => `Clip \`${name}\`\n\n${url(name === 'ai-update' ? 'a1' : 'b2')}`).join('\n\n');
    if (fail) throw Object.assign(new Error('gh failed'), fail);
    return COMMENT;
  };
  const uploads = () => calls.filter((args) => args.includes('--attach')).length;
  return { gh, uploads };
}

const run = (root, gh, ...argv) => publish({ argv, root, gh, fingerprint, log: () => {} });

test('publishing writes each address into its block and the manifest', (t) => {
  const { root, read } = workspace(t);
  const { gh, uploads } = fakeGh();
  assert.equal(run(root, gh), 0);
  assert.equal(
    read('README.md'),
    `<!-- video:ai-update -->\n\n${url('a1')}\n\n<!-- /video:ai-update -->\n<!-- video:present-and-reveal -->\n\n${url('b2')}\n\n<!-- /video:present-and-reveal -->\n`
  );
  assert.equal(JSON.parse(read(MANIFEST)).clips['ai-update'].url, url('a1'));
  assert.deepEqual(listStale(root, fingerprint), []);
  run(root, gh);
  assert.equal(uploads(), 1, 'a second run must upload nothing');
  run(root, gh, '--force');
  assert.equal(uploads(), 2);
});

test('a mistyped option or clip name stops before any upload', () => {
  assert.throws(() => parseArgs(['--dryrun']), /Unknown option --dryrun/);
  assert.throws(() => parseArgs(['hro']), /Unknown clip hro/);
  assert.throws(() => parseArgs(['--from']), /--from needs/);
});

test('a problem that is visible beforehand stops before any upload', (t) => {
  const cases = [
    [
      'a missing closing marker',
      (w) => w.write('README.md', `<!-- video:ai-update -->\n${block('present-and-reveal')}`),
      /one opening and one closing/,
    ],
    ['a block that names no clip', (w) => w.write('README.md', block('nothing')), /names no clip/],
    ['a missing recording', (w) => fs.rmSync(path.join(w.root, VIDEO_DIR, 'ai-update.mp4')), /record it first/],
    [
      'an old recording',
      (w) => w.write(path.join(VIDEO_DIR, 'ai-update.json'), '{"sources":"old"}'),
      /older than its sources/,
    ],
    ['no storage issue', (w) => w.write(MANIFEST, '{}'), /storageIssue/],
  ];
  for (const [name, damage, message] of cases) {
    const w = workspace(t);
    damage(w);
    const { gh, uploads } = fakeGh();
    assert.throws(() => run(w.root, gh), message, name);
    assert.equal(uploads(), 0, name);
  }
});

test('a dry run uploads and changes nothing', (t) => {
  const { root, read } = workspace(t);
  const before = read('README.md');
  const { gh, uploads } = fakeGh();
  run(root, gh, '--dry-run');
  assert.equal(uploads(), 0);
  assert.equal(read('README.md'), before);
});

test('a missing address leaves the documents alone, and --from resumes without a second upload', (t) => {
  const { root, read } = workspace(t);
  const before = read('README.md');
  const first = fakeGh({ answered: ['ai-update'], fail: { stdout: `${COMMENT}\n`, stderr: 'one file failed' } });
  assert.throws(() => run(root, first.gh), /No address for present-and-reveal/);
  assert.equal(read('README.md'), before);
  const second = fakeGh();
  run(root, second.gh, '--from', COMMENT);
  assert.equal(second.uploads(), 0);
  assert.ok(read('README.md').includes(url('b2')));
});

test('a new block gets the published address without a second upload', (t) => {
  const { root, read, write } = workspace(t);
  const { gh, uploads } = fakeGh();
  run(root, gh);
  write('010-docs/030-user-guide.md', block('ai-update').replaceAll('\n', '\r\n'));
  assert.deepEqual(listStale(root, fingerprint), ['ai-update']);
  run(root, gh);
  assert.equal(uploads(), 1);
  assert.equal(
    read('010-docs/030-user-guide.md'),
    `<!-- video:ai-update -->\r\n\r\n${url('a1')}\r\n\r\n<!-- /video:ai-update -->\r\n`
  );
});

test('an upload that never reached the documents is not repeated by accident', (t) => {
  const { root } = workspace(t);
  assert.throws(() => run(root, fakeGh({ answered: [] }).gh), /No address/);
  const second = fakeGh();
  assert.throws(() => run(root, second.gh), /--from/);
  assert.equal(second.uploads(), 0);
  assert.throws(() => parseArgs(['--from', COMMENT, '--dry-run']), /cannot join/);
});

test('a clip goes out of date only when its own sources change', (t) => {
  const { root, write } = workspace(t);
  write('020-app/App.tsx', 'viewer');
  write('index.html', 'page');
  for (const id of new Set(Object.values(CLIPS).flatMap((clip) => clip.diagrams))) write(`030-diagrams/${id}.json`, id);
  const before = Object.fromEntries(Object.keys(CLIPS).map((name) => [name, clipFingerprint(name, root)]));
  write('030-diagrams/110-presentation-slide-layouts.json', 'edited');
  const changed = Object.keys(CLIPS).filter((name) => clipFingerprint(name, root) !== before[name]);
  assert.deepEqual(changed, ['hero', 'present-and-reveal']);
  fs.rmSync(path.join(root, '030-diagrams/110-presentation-slide-layouts.json'));
  assert.equal(clipFingerprint('present-and-reveal', root), null);
});

test('every clip names diagrams that exist in this repository or were deleted as samples', () => {
  for (const [name, clip] of Object.entries(CLIPS)) {
    assert.ok(
      clip.diagrams.some((id) => clip.address.startsWith(id)),
      `${name}: its address is not among its diagrams`
    );
  }
  assert.ok(fs.existsSync(path.join(ROOT, MANIFEST)), `${MANIFEST} is missing`);
});

// CI machines may lack ffmpeg, which only recording needs.
const noFfmpeg = spawnSync('ffmpeg', ['-version']).status !== 0 && 'ffmpeg is not installed';

test('a recording with grey padding in place of the app is rejected', { skip: noFfmpeg }, (t) => {
  const { root } = workspace(t);
  const video = (name, color) => {
    const file = path.join(root, `${name}.mp4`);
    execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', `color=${color}:s=64x64:d=1`, '-pix_fmt', 'yuv420p', file]);
    return file;
  };
  assert.doesNotThrow(() => assertFillsFrame(video('full', 'white')));
  assert.throws(() => assertFillsFrame(video('padded', 'gray')), /padding grey/);
});
