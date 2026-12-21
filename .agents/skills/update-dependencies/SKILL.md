---
name: update-dependencies
description: Run non-interactive Angular updates (ng update) and minor/patch outdated npm package updates in an isolated worktree off origin/main, verify lint/tests/builds, and open or update a PR targeting main.
---

# Unattended Angular & Dependency Update Workflow

Use this skill when running scheduled or on-demand dependency updates for `h5webstorage`.

## Antigravity Permission Guardrails (Critical for Unattended Runs)

In Antigravity Automations, unapproved shell commands are **blocked automatically**. To stay within the pre-approved prefix grants (`git`, `npm`, `npx`, `node`, `gh`):

- **Never** use command substitution (`$(...)`), backticks, brace expansion (`{a,b}`), process substitution (`<(...)`), or `git -c` flags — these disable prefix matching and trigger an automatic block.
- **Always** run plain, literal commands (pipelines and `&&` chains of allowed commands are fine).
- **Always** keep all temporary files and the worktree inside the repository directory (`.worktrees/deps-update`).

## Step-by-Step Procedure

### 1. Prepare a Clean Isolated Worktree off `origin/main`

From the repository root, fetch `origin/main` and reset the dedicated worktree so uncommitted edits in the main working copy are never touched:

```bash
git fetch origin +refs/heads/main:refs/remotes/origin/main
git worktree remove --force .worktrees/deps-update || true
git worktree prune
git worktree add -B chore/deps-update .worktrees/deps-update origin/main
```

### 2. Install Dependencies and Run the Non-Interactive Update Script

Run all subsequent commands with working directory `.worktrees/deps-update`:

```bash
npm ci --ignore-scripts
node scripts/update-deps.mjs --report-file .deps-update-report.md
```

- `scripts/update-deps.mjs` runs with `CI=true` and `NG_CLI_ANALYTICS=false`.
- It runs all available `ng update` migrations with `--create-commits=false --allow-dirty` (preventing `.husky/commit-msg` `commitlint` rejections on Angular's auto-generated commit messages).
- It updates minor/patch outdated packages while preserving range prefixes (`^`, `~`, exact pins), and records any skipped non-Angular major updates in `.deps-update-report.md`.
- If a **major Angular update** was applied, inspect `projects/h5webstorage/package.json` `peerDependencies` (`@angular/common`, `@angular/core`) and note in `.deps-update-report.md` if a manual peerDependency review is warranted.

### 3. Check Whether Any Changes Were Produced

Run:

```bash
git status --porcelain
```

Ignore `.deps-update-report.md` (untracked). If there are **no** tracked changes (`package.json`, `package-lock.json`, or migrated source files):

1. Read `.deps-update-report.md` so you can summarize any skipped major updates.
2. Clean up the worktree from the repository root:
   ```bash
   git worktree remove --force .worktrees/deps-update
   ```
3. Stop and report that all Angular and minor/patch dependencies are already up to date (listing any skipped major updates).

### 4. Verify Lint, Tests, and Builds

Inside `.worktrees/deps-update`, run the full verification suite:

```bash
npm run lint
npm run test:all
npm run build
npm run build:example:all
```

- If `npm run lint` auto-fixes formatting after an `ng update` migration, re-run `npm run lint` to confirm zero remaining errors.
- If a test or build fails, inspect the error. If it is a straightforward migration fix (e.g., a deprecated import or signature updated by `ng update`), fix it and re-run the full verification suite.
- If verification still fails, **do not** push a broken branch or open a failing PR. Clean up `.worktrees/deps-update` and report the exact failing command and error output.

### 5. Commit, Push, and Open or Update the PR Targeting `main`

Inside `.worktrees/deps-update`:

1. Stage all tracked and new project files (do **not** stage `.deps-update-report.md`):
   ```bash
   git add -A
   git reset -- .deps-update-report.md
   ```
2. Commit with a Conventional Commit message (required by `.husky/commit-msg` and `ci.yml`):
   ```bash
   git commit -m "chore(deps): update Angular and outdated packages"
   ```
3. Push the branch:
   ```bash
   git push --force-with-lease -u origin chore/deps-update
   ```
4. Check if an open PR already exists for `chore/deps-update` → `main`:
   ```bash
   gh pr list --base main --head chore/deps-update --state open --json number,url
   ```
   - **If an open PR exists**: update its body with the latest report:
     ```bash
     gh pr edit <PR_NUMBER> --body-file .deps-update-report.md
     ```
   - **If no open PR exists**: create one with a Conventional PR title:
     ```bash
     gh pr create --base main --head chore/deps-update --title "chore(deps): update Angular and outdated packages" --body-file .deps-update-report.md
     ```

### 6. Clean Up the Worktree

Always clean up from the repository root before finishing:

```bash
git worktree remove --force .worktrees/deps-update
```

Report the PR URL and a brief summary of updated packages and any skipped major updates.
