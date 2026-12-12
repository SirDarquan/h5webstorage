import { execFileSync } from 'node:child_process';

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

function gh(args, options = {}) {
  return execFileSync('gh', args, { encoding: 'utf8', ...options }).trim();
}

console.log('Fetching latest origin/main and origin/next...');
git(['fetch', 'origin', 'main', 'next']);

const commits = git(['log', 'origin/main..origin/next', '--oneline']);
if (!commits) {
  console.log('origin/next has no commits ahead of origin/main. Nothing to promote.');
  process.exit(0);
}

console.log('\nCommits to promote from next -> main:');
console.log(commits);

const existingPr = gh(['pr', 'list', '--base', 'main', '--head', 'next', '--state', 'open', '--json', 'url', '--jq', '.[0].url']);
if (existingPr) {
  console.log(`\nAn open promotion PR already exists: ${existingPr}`);
  process.exit(0);
}

const body = [
  '## Promote `next` → `main` (Stable Release)',
  '',
  'Merging this PR will trigger `semantic-release` on `main` to:',
  '- Automatically calculate the next stable semver (`patch`, `minor`, or `major`) from Conventional Commits',
  '- Update `projects/h5webstorage/package.json` and `CHANGELOG.md`',
  '- Create a GitHub Release (`Latest`) and stage the package on npm (`--tag latest`)',
  '- Automatically fast-forward `next` back in sync with `main`',
  '',
  '> [!IMPORTANT]',
  '> **Use "Create a merge commit" (do NOT squash merge)** so `semantic-release` preserves shared git history and individual conventional commits between `next` and `main`.',
  '',
  '### Included commits',
  '```',
  commits,
  '```',
].join('\n');

console.log('\nCreating promotion PR...');
const prUrl = gh([
  'pr',
  'create',
  '--base',
  'main',
  '--head',
  'next',
  '--title',
  'chore(release): promote next to main',
  '--body',
  body,
]);

console.log(`\nPromotion PR created: ${prUrl}`);
