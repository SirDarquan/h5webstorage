import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const positional = args.filter((arg) => !arg.startsWith('--'));

const distDir = resolve('dist/h5webstorage');
const distPkgPath = resolve(distDir, 'package.json');

if (!existsSync(distPkgPath)) {
  console.error('dist/h5webstorage/package.json not found. Run `npm run build` first.');
  process.exit(1);
}

const distPkg = JSON.parse(readFileSync(distPkgPath, 'utf8'));
const version = positional[0] || distPkg.version;
const explicitTag = positional[1];

if (distPkg.version !== version) {
  console.error(
    `Version mismatch: expected ${version}, but dist/h5webstorage/package.json has ${distPkg.version}`,
  );
  process.exit(1);
}

function deriveDistTag(ver) {
  const withoutBuild = ver.split('+')[0];
  const dashIdx = withoutBuild.indexOf('-');
  if (dashIdx === -1) {
    return 'latest';
  }
  const id = withoutBuild.slice(dashIdx + 1).split('.')[0];
  return /^[A-Za-z][A-Za-z0-9-]*$/.test(id) ? id : 'next';
}

const distTag = explicitTag || deriveDistTag(version);

// Idempotency guard: skip staging if this exact version is already published on npm
let alreadyPublished = false;
try {
  execFileSync('npm', ['view', `${distPkg.name}@${version}`, 'version'], {
    stdio: 'ignore',
  });
  alreadyPublished = true;
} catch {
  alreadyPublished = false;
}

if (alreadyPublished) {
  console.log(`${distPkg.name}@${version} is already published on npm; skipping stage publish.`);
  process.exit(0);
}

const publishArgs = ['stage', 'publish', './dist/h5webstorage', '--access', 'public', '--tag', distTag];
if (dryRun) {
  publishArgs.push('--dry-run');
} else {
  publishArgs.push('--provenance');
}

console.log(`Running: npm ${publishArgs.join(' ')}`);
execFileSync('npm', publishArgs, { stdio: 'inherit' });
