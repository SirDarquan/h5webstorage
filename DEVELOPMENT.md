# Developing h5webstorage

This repository is an Angular CLI workspace containing:

- `projects/h5webstorage`: the publishable `h5webstorage` Angular library (built with `@angular/build:library`).
- `projects/example`: the standalone Angular TodoApp demo showcasing `@StorageProperty`, direct bracket access, and hierarchical `ConfigureStorage` prefix scoping.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run build` | Builds the `h5webstorage` library into `dist/h5webstorage` |
| `npm run watch` | Builds the `h5webstorage` library in watch mode (`development` configuration) |
| `npm run build:example` | Builds the `example` application (Standalone + Zoneless) into `dist/example` |
| `npm run build:example:all` | Builds all 4 `example` modes (Standalone/NgModules × Zoneless/Zone.js) |
| `npm run build:pages` | Builds and assembles all 4 modes into `dist/pages` with the clickable header switcher |
| `npm start` | Serves `example` in Standalone + Zoneless mode (`provideWebStorage()`) |
| `npm run start:standalone-zone` | Serves `example` in Standalone + Zone.js mode (`provideWebStorage()` + `zone.js`) |
| `npm run start:ngmodule-zoneless` | Serves `example` in NgModule + Zoneless mode (`WebStorageModule.forRoot()`) |
| `npm run start:ngmodule-zone` | Serves `example` in NgModule + Zone.js mode (`WebStorageModule.forRoot()` + `zone.js`) |
| `npm test` | Runs the zoneless `h5webstorage` unit tests with coverage (`ng test h5webstorage`) |
| `npm run test:zone` | Runs the isolated Zone.js `h5webstorage` integration tests (`--configuration=zone`) |
| `npm run test:all` | Runs zoneless library tests, Zone.js library tests, and `example` tests |
| `npm run lint` | Runs ESLint + Prettier with auto-fix across both projects (`ng lint`) |
| `npm run release:dry-run` | Previews the next semantic-release version and changelog locally without publishing |
| `npm run release:promote` | Opens a `next` → `main` promotion PR with the list of commits ready for stable release |
| `npm run deps:update:dry-run` | Previews available `ng update` and minor/patch outdated package updates without modifying files |
| `npm run deps:update` | Runs non-interactive `ng update` and minor/patch outdated package updates and prints a summary report |

## Release & Publishing Workflow

Releases are fully automated via [semantic-release](https://semantic-release.gitbook.io/) in `.github/workflows/publish.yml` using **npm Trusted Publishing (OIDC)** (`npm stage publish`) with provenance attestation, followed by 2FA approval on npmjs.com.

### Branch Channels

| Branch | npm dist-tag | GitHub Release | Purpose |
| --- | --- | --- | --- |
| `next` | `rc` | Pre-release (`vX.Y.Z-rc.N`) | Day-to-day feature & bugfix integration and prerelease testing |
| `main` | `latest` | Latest (`vX.Y.Z`) | Stable releases (`patch`, `minor`, `major`) + GitHub Pages demo |

### Conventional Commits → Version Bump

Commits are validated locally via Husky + `commitlint` and on PRs via CI:

| Commit Prefix | Release Impact |
| --- | --- |
| `fix:` / `perf:` | `patch` (`1.0.1-rc.N` → `1.0.1`) |
| `feat:` | `minor` (`1.1.0-rc.N` → `1.1.0`) |
| `feat!:` or `BREAKING CHANGE:` footer | `major` (`2.0.0-rc.N` → `2.0.0`) |
| `feat(example):` / `fix(example):` | **No npm release** (deploys demo to GitHub Pages on `main`) |
| `docs:` / `chore:` / `ci:` / `test:` / `refactor:` | **No npm release** |

### Day-to-Day Lifecycle

1. **Create a feature or fix**:
   - Branch off `next` (e.g., `git checkout -b feat/my-feature origin/next` or `fix/my-bug`).
   - Write Conventional Commits (enforced locally by `.husky/commit-msg`).
   - Open a PR targeting `next`.
2. **Automatic Prerelease (`rc`)**:
   - Merge the PR into `next`.
   - `.github/workflows/publish.yml` runs `analyze` first—if no releasable commits exist, it exits cleanly without requesting approval.
   - When a release is warranted, approve the `npm-publish` environment gate. `semantic-release` automatically bumps `projects/h5webstorage/package.json`, updates `CHANGELOG.md`, builds `dist/h5webstorage`, tags `v<version>`, creates a GitHub **Pre-release**, comments on merged PRs/issues, and stages the package via `npm stage publish --provenance --access public --tag rc`.
   - Approve the staged release with 2FA on npmjs.com (or via `npm stage approve <stage-id>`).
3. **Graduate Prerelease → Stable (`patch` / `minor` / `major`)**:
   - Run `npm run release:promote` (or open a PR from `next` → `main` on GitHub).
   - Merge using **Create a merge commit** (do **not** squash merge, so `semantic-release` retains shared ancestry and sees every individual conventional commit).
   - Approve the `npm-publish` environment gate. `semantic-release` automatically computes the stable `patch`/`minor`/`major` version, updates `CHANGELOG.md` and `projects/h5webstorage/package.json`, creates the **Latest** GitHub Release, stages the package with `--tag latest`, and automatically fast-forwards `next` back in sync with `main`.
   - Approve the staged release with 2FA on npmjs.com.
4. **Urgent Hotfix**:
   - Branch `fix/...` directly off `main`, open a PR to `main`, and merge—`publish.yml` releases the patch on `@latest` and syncs `main` back into `next`.

### One-Time npmjs.com Trusted Publisher Setup

In the `h5webstorage` package settings on npmjs.com (**Settings → Trusted Publisher → GitHub Actions**):
- **Owner**: `SirDarquan`
- **Repository**: `h5webstorage`
- **Workflow filename**: `publish.yml`
- **Environment**: `npm-publish`
- **Allowed actions**: `npm stage publish`

Manual runs via **Actions → Publish to npm → Run workflow** are dry-run only (`--dry-run`).

### Manual Publishing (Fallback)

1. Build the library:
   ```bash
   npm run build
   ```
2. Inspect the package tarball before publishing:
   ```bash
   npm pack ./dist/h5webstorage --dry-run
   ```
3. Publish from the built output:
   ```bash
   npm publish ./dist/h5webstorage --access public
   ```

## Automated Dependency Updates

This repository includes a non-interactive dependency update workflow (`scripts/update-deps.mjs`) that runs `ng update` with `CI=true`, `NG_CLI_ANALYTICS=false`, and `--create-commits=false`, updates minor/patch outdated packages while respecting tilde (`~`) pins, and lists any skipped non-Angular major updates in the PR body.

Both cloud options below run completely off your local machine and share the same `chore/deps-update` → `next` PR (updating any existing open PR rather than creating duplicates):

### Option 1: GitHub Actions (`.github/workflows/deps-update.yml`)

Runs automatically on GitHub's cloud runners every **Monday at 9:00 AM `America/Panama`** (`0 14 * * 1` UTC, no DST), or on demand via **Actions → Dependency Updates → Run workflow** (with an optional `dry_run` toggle).

- **One-time GitHub repo setting**: Under **Settings → Actions → General → Workflow permissions**, enable **Allow GitHub Actions to create and approve pull requests** so the workflow can open PRs using `GITHUB_TOKEN`.
- Runs `node scripts/update-deps.mjs`, `npm run lint`, `npm run test:all`, `npm run build`, and `npm run build:example:all` before opening or updating the PR targeting `next`.

### Option 2: Antigravity Remote Automations (Cloud)

Runs in a Google-managed cloud environment even when your computer is off, using the repo-tracked skill at `.agents/skills/update-dependencies/SKILL.md` (and can automatically fix straightforward migration failures if `ng update` breaks a lint rule or test):

1. Open your `h5webstorage` Remote project on [antigravity.google.com](https://antigravity.google.com) (with GitHub connected) and go to **Automations**.
2. Create a schedule (for example, Mondays at 9:00 AM `America/Panama`) with the prompt:
   > `Use the update-dependencies skill to run the weekly non-interactive Angular and dependency update workflow, verify lint/tests/builds, and open or update the PR targeting next.`
3. Keep the Remote permission preset on its default **Always proceed (Turbo)** so the cloud agent runs without pausing for approvals.


