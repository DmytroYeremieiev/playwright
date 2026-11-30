import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const resultsDir = process.env.RESULTS_DIR ?? '/results';
const referenceDir = process.env.REFERENCE_DIR ?? '/reference';
const excludedPaths = new Set(['probedAt', 'canvasSha256', 'requestHeaders.host']);

function flatten(value, path = '', output = {}) {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    for (const [key, child] of Object.entries(value))
      flatten(child, path ? `${path}.${key}` : key, output);
  } else {
    output[path] = value;
  }
  return output;
}

function equal(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}

function isExpectedImprovement(path, reference, current) {
  if (path === 'navigator.webdriver')
    return reference === true && current === false;
  if (path === 'contradictions')
    return equal(reference, ['navigator.webdriver=true']) && equal(current, []);
  return false;
}

function isAcceptedEnvironmentDifference(path, reference, current) {
  if (path === 'screen.outerWidth' || path === 'screen.outerHeight')
    return true;
  if (path === 'screen.devicePixelRatio')
    return Math.abs(reference - current) <= 0.000001;
  return false;
}

async function compare(name, referenceFile, currentFile) {
  const reference = JSON.parse(await readFile(join(referenceDir, referenceFile), 'utf8'));
  const current = JSON.parse(await readFile(join(resultsDir, currentFile), 'utf8'));
  const left = flatten(reference);
  const right = flatten(current);
  const paths = [...new Set([...Object.keys(left), ...Object.keys(right)])].sort();
  const differences = [];
  const expectedImprovements = [];
  const acceptedEnvironmentDifferences = [];
  let matchingFields = 0;
  for (const path of paths) {
    if (excludedPaths.has(path) || equal(left[path], right[path])) {
      if (!excludedPaths.has(path)) matchingFields++;
      continue;
    }
    const difference = { path, reference: left[path], current: right[path] };
    if (isExpectedImprovement(path, left[path], right[path]))
      expectedImprovements.push(difference);
    else if (isAcceptedEnvironmentDifference(path, left[path], right[path]))
      acceptedEnvironmentDifferences.push(difference);
    else
      differences.push(difference);
  }
  return { name, referenceFile, currentFile, matchingFields, expectedImprovements, acceptedEnvironmentDifferences, differences };
}

const comparisons = [];
comparisons.push(await compare(
  'Direct Firefox versus the Fedora reference',
  'linux-native.json',
  'linux-native-fedora45.json',
));
comparisons.push(await compare(
  'Playwright Firefox versus the Fedora Playwright reference',
  'playwright-linux-native.json',
  'playwright-fedora45.json',
));

const output = { excludedPaths: [...excludedPaths], comparisons };
await writeFile(join(resultsDir, 'comparison-fedora45.json'), `${JSON.stringify(output, null, 2)}\n`);
for (const comparison of comparisons) {
  console.log(`\n${comparison.name}`);
  console.log(`Matching fields: ${comparison.matchingFields}`);
  console.log(`Expected improvements: ${comparison.expectedImprovements.length}`);
  console.log(`Accepted environment differences: ${comparison.acceptedEnvironmentDifferences.length}`);
  console.log(`Other differences: ${comparison.differences.length}`);
  for (const difference of comparison.expectedImprovements)
    console.log(`  EXPECTED ${difference.path}: ${JSON.stringify(difference.reference)} -> ${JSON.stringify(difference.current)}`);
  for (const difference of comparison.acceptedEnvironmentDifferences)
    console.log(`  ACCEPTED ${difference.path}: ${JSON.stringify(difference.reference)} -> ${JSON.stringify(difference.current)}`);
  for (const difference of comparison.differences)
    console.log(`  DIFFERENT ${difference.path}: ${JSON.stringify(difference.reference)} -> ${JSON.stringify(difference.current)}`);
}
