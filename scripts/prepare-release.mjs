import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const nextVersion = process.argv[2];

if (!nextVersion) {
  console.error('Usage: node scripts/prepare-release.mjs <version>');
  process.exit(1);
}

const libPkgPath = resolve('projects/h5webstorage/package.json');
const libPkg = JSON.parse(readFileSync(libPkgPath, 'utf8'));

console.log(`Updating projects/h5webstorage/package.json version: ${libPkg.version} -> ${nextVersion}`);
libPkg.version = nextVersion;
writeFileSync(libPkgPath, `${JSON.stringify(libPkg, null, 2)}\n`, 'utf8');

console.log('Building h5webstorage library...');
execFileSync('npm', ['run', 'build'], { stdio: 'inherit' });

const distPkgPath = resolve('dist/h5webstorage/package.json');
const distPkg = JSON.parse(readFileSync(distPkgPath, 'utf8'));

if (distPkg.version !== nextVersion) {
  console.error(
    `Built dist/h5webstorage/package.json version (${distPkg.version}) does not match expected version (${nextVersion})`,
  );
  process.exit(1);
}

console.log(`Verified dist/h5webstorage/package.json version: ${distPkg.version}`);
