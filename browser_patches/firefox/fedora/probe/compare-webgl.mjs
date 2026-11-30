import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const reference = JSON.parse(await readFile('/reference/webgl-158/results.json', 'utf8'));
const direct = JSON.parse(await readFile('/results/webgl-direct.json', 'utf8'));
const playwright = JSON.parse(await readFile('/results/webgl-playwright.json', 'utf8'));
const scene = await readFile('/reference/webgl-158/scene.html');
assert.equal(createHash('sha256').update(scene).digest('hex'), reference.sceneSha256);
const directPixels = await readFile('/results/webgl-direct.rgba');
const playwrightPixels = await readFile('/results/webgl-playwright.rgba');
assert.equal(directPixels.length, 384 * 256 * 4);
assert.equal(playwrightPixels.length, directPixels.length);

let differentPixels = 0;
let maxChannelDifference = 0;
for (let index = 0; index < directPixels.length; index += 4) {
  let pixelDifferent = false;
  for (let channel = 0; channel < 4; channel++) {
    const difference = Math.abs(directPixels[index + channel] - playwrightPixels[index + channel]);
    if (difference !== 0) pixelDifferent = true;
    if (difference > maxChannelDifference) maxChannelDifference = difference;
  }
  if (pixelDifferent) differentPixels++;
}

const referenceHash = reference.runs[0].hashes[0];
const output = {
  referenceHash,
  directHash: direct.hashes[0],
  playwrightHash: playwright.hashes[0],
  directMatchesReference: direct.hashes[0] === referenceHash,
  playwrightMatchesReference: playwright.hashes[0] === referenceHash,
  directMatchesPlaywright: direct.hashes[0] === playwright.hashes[0],
  directVersusPlaywright: {
    differentPixels,
    totalPixels: 384 * 256,
    maxChannelDifference,
  },
  directWebdriver: direct.webdriver,
  playwrightWebdriver: playwright.webdriver,
  renderer: playwright.renderer,
};
await writeFile('/results/webgl-comparison-fedora45.json', `${JSON.stringify(output, null, 2)}\n`);
console.log(JSON.stringify(output, null, 2));
