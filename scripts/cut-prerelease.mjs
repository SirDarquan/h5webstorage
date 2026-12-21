import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import semver from 'semver';
import { analyzeCommits } from '@semantic-release/commit-analyzer';
import { generateNotes } from '@semantic-release/release-notes-generator';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');

function run(cmd, cmdArgs, options = {}) {
  return execFileSync(cmd, cmdArgs, { encoding: 'utf8', ...options }).trim();
}

const releaseRc = JSON.parse(readFileSync(resolve('.releaserc.json'), 'utf8'));
const analyzerConfig =
  releaseRc.plugins.find((p) => Array.isArray(p) && p[0] === '@semantic-release/commit-analyzer')?.[1] ?? {
    preset: 'conventionalcommits',
  };
const notesConfig =
  releaseRc.plugins.find((p) => Array.isArray(p) && p[0] === '@semantic-release/release-notes-generator')?.[1] ?? {
    preset: 'conventionalcommits',
  };

const allTags = run('git', ['tag', '--list'])
  .split('\n')
  .map((t) => t.trim())
  .filter(Boolean);

const stableTags = allTags
  .filter((tag) => /^v\d+\.\d+\.\d+$/.test(tag) && semver.valid(tag))
  .sort((a, b) => semver.rcompare(a, b));

const lastStableTag = stableTags[0] ?? 'v0.0.0';
const lastStableVersion = lastStableTag.replace(/^v/, '');
const commitRange = stableTags[0] ? `${lastStableTag}..HEAD` : 'HEAD';

const rawCommits = run('git', ['log', commitRange, '--format=%H%x1f%cI%x1f%B%x1e']);
const commits = rawCommits
  .split('\x1e')
  .map((entry) => entry.trim())
  .filter(Boolean)
  .map((entry) => {
    const [hash, committerDate = new Date().toISOString(), message = ''] = entry.split('\x1f');
    return { hash: hash.trim(), committerDate: committerDate.trim(), message: message.trim() };
  });

const logger = { log: (...m) => console.log(...m), error: (...m) => console.error(...m) };
const analyzedType = await analyzeCommits(analyzerConfig, { commits, logger });
const releaseType = analyzedType ?? 'patch';

if (!analyzedType) {
  console.log(`No feat/fix commits detected since ${lastStableTag}; defaulting prerelease bump to patch.`);
}

const targetStable = semver.inc(lastStableVersion, releaseType);
if (!targetStable) {
  console.error(`Failed to compute next version from ${lastStableVersion} (${releaseType}).`);
  process.exit(1);
}

const escapedTarget = targetStable.replaceAll('.', '\\.');
const rcPattern = new RegExp(`^v${escapedTarget}-rc\\.(\\d+)$`);
const existingRcNumbers = allTags
  .map((tag) => rcPattern.exec(tag))
  .filter(Boolean)
  .map((match) => Number.parseInt(match[1], 10));

const nextRcNumber = existingRcNumbers.length > 0 ? Math.max(...existingRcNumbers) + 1 : 1;
const rcVersion = `${targetStable}-rc.${nextRcNumber}`;
const rcTag = `v${rcVersion}`;

console.log(`Last stable tag: ${lastStableTag}`);
console.log(`Release type:    ${releaseType}`);
console.log(`Next prerelease: ${rcTag}`);

const repoUrl = `https://github.com/${process.env.GITHUB_REPOSITORY || 'SirDarquan/h5webstorage'}.git`;
const notes =
  (await generateNotes(notesConfig, {
    cwd: process.cwd(),
    options: { repositoryUrl: repoUrl },
    lastRelease: { gitTag: lastStableTag, version: lastStableVersion },
    nextRelease: { gitTag: rcTag, version: rcVersion },
    commits,
    logger,
  })) || `Prerelease ${rcTag}`;

console.log('\nGenerated release notes:\n' + notes);

try {
  execFileSync('node', ['scripts/prepare-release.mjs', rcVersion], { stdio: 'inherit' });
  const publishArgs = ['scripts/stage-publish.mjs', rcVersion, 'rc'];
  if (dryRun) {
    publishArgs.push('--dry-run');
  }
  execFileSync('node', publishArgs, { stdio: 'inherit' });
} finally {
  // Keep working tree clean (do not pollute feature branch with prerelease version bump commits)
  execFileSync('git', ['checkout', '--', 'projects/h5webstorage/package.json'], { stdio: 'inherit' });
}

if (dryRun) {
  console.log(`\n[dry-run] Would tag ${rcTag} and create GitHub Pre-release ${rcTag}.`);
  process.exit(0);
}

const headSha = run('git', ['rev-parse', 'HEAD']);
execFileSync('git', ['tag', rcTag, headSha], { stdio: 'inherit' });

if (process.env.GITHUB_TOKEN && process.env.GITHUB_REPOSITORY) {
  const remoteUrl = `https://x-access-token:${process.env.GITHUB_TOKEN}@github.com/${process.env.GITHUB_REPOSITORY}.git`;
  execFileSync('git', ['push', remoteUrl, `refs/tags/${rcTag}`], { stdio: 'inherit' });
} else {
  execFileSync('git', ['push', 'origin', `refs/tags/${rcTag}`], { stdio: 'inherit' });
}

execFileSync(
  'gh',
  ['release', 'create', rcTag, '--prerelease', '--title', rcTag, '--notes', notes],
  { stdio: 'inherit' },
);

console.log(`\nPrerelease ${rcTag} tagged, published to GitHub Releases, and staged on npm (@rc).`);
