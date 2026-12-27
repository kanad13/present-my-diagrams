/**
 * Copies the still of each recorded demo video into the website source.
 *
 * Purpose: the website shows a still before a reader plays a video. The first
 * frame of a video is its dark title card, so the still is the result, taken
 * just before the end card. It shows the reader the product.
 *
 * Usage: node 040-scripts/140-copy-video-posters.mjs, after the videos are recorded.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import DEMO from '../demo-video.config.mjs';
import { ROOT } from './060-project-files.mjs';

const TARGET = path.join(ROOT, '050-site', '040-video-posters');

// Check every still before the first file changes.
const stills = Object.keys(DEMO.clips).map((name, index) => {
  const source = path.join(ROOT, DEMO.outDir, `${name}.mp4`);
  if (!fs.existsSync(source)) throw new Error(`${name}: no video at ${source}. Record the videos first.`);
  return [source, path.join(TARGET, `${String((index + 1) * 10).padStart(3, '0')}-${name}.jpg`)];
});
for (const file of fs.readdirSync(TARGET)) if (file.endsWith('.jpg')) fs.rmSync(path.join(TARGET, file));
for (const [source, target] of stills) {
  // The end card lasts about 3.5 seconds, so this is the result that precedes it.
  // Half the video width stays sharp at the widest column and keeps each file small.
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-sseof', '-4.2', '-i', source, '-frames:v', '1', '-vf', 'scale=1280:-2', '-q:v', '4', target]);
}
console.log(`Copied ${stills.length} stills to 050-site/040-video-posters/.`);
