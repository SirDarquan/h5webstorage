# Developing h5webstorage

This repository is an Angular CLI workspace containing:

- `projects/h5webstorage`: the publishable `h5webstorage` Angular library (built with `@angular/build:library`).
- `projects/example`: the standalone Angular TodoApp demo showcasing `@StorageProperty`, direct bracket access, and hierarchical `ConfigureStorage` prefix scoping.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run build` | Builds the `h5webstorage` library into `dist/h5webstorage` |
| `npm run watch` | Builds the `h5webstorage` library in watch mode (`development` configuration) |
| `npm run build:example` | Builds the `example` application into `dist/example` |
| `npm start` | Serves the `example` application locally with `ng serve example` |
| `npm test` | Runs the `h5webstorage` unit tests with Vitest (`ng test h5webstorage`) |
| `npm run test:all` | Runs unit tests once for both `h5webstorage` and `example` |
| `npm run lint` | Runs ESLint + Prettier with auto-fix across both projects (`ng lint`) |

## Packaging & Publishing

### Automated Publishing (GitHub Actions → npmjs Staged Publishing)

Releases are staged automatically via `.github/workflows/publish.yml` using **npm Trusted Publishing (OIDC)** (`npm stage publish`) with provenance attestation, followed by a 2FA approval on npmjs.com:

1. **One-time setup on npmjs.com**: In the `h5webstorage` package settings (**Settings → Trusted Publisher → GitHub Actions**), link:
   - **Owner**: `SirDarquan`
   - **Repository**: `h5webstorage`
   - **Workflow filename**: `publish.yml`
   - **Environment**: `npm-publish` (matching the `npm-publish` environment in GitHub repository settings)
   - **Allowed actions**: `npm stage publish` (the default)
2. **Release steps**:
   - Bump `"version"` in `projects/h5webstorage/package.json` and merge to `main`.
   - Create and publish a GitHub Release with tag `v<version>` (matching `projects/h5webstorage/package.json`).
   - The workflow runs tests, builds `dist/h5webstorage`, verifies the tag matches the package version, skips staging if that version is already published on npm, and otherwise stages the package with `npm stage publish ./dist/h5webstorage --provenance --access public`.
   - Approve the staged release with 2FA on npmjs.com (or via `npm stage approve <stage-id>`) to make it live.
   - Manual runs via **Actions → Publish to npm → Run workflow** are dry-run only (`--dry-run`) so real publishes always stay in sync with GitHub Releases.

### Manual Publishing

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
