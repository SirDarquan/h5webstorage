import { execFileSync } from 'node:child_process';

const dryRun = process.argv.includes('--dry-run');
const branch = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { encoding: 'utf8' }).trim();

if (!branch || branch === 'HEAD') {
  console.error('Cannot trigger prerelease from a detached HEAD. Checkout a branch first.');
  process.exit(1);
}

const mode = dryRun ? 'dry-run' : 'prerelease';
console.log(`Triggering Publish to npm workflow on branch "${branch}" (mode: ${mode})...`);

execFileSync('gh', ['workflow', 'run', 'publish.yml', '--ref', branch, '-f', `mode=${mode}`], {
  stdio: 'inherit',
});

console.log('\nWorkflow dispatched! Approve the npm-publish environment in GitHub Actions to continue.');
