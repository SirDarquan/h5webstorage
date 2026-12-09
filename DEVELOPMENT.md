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

1. Build the library:
   ```bash
   npm run build
   ```
2. Inspect the package tarball before publishing:
   ```bash
   npm pack ./dist/h5webstorage
   ```
3. Publish from the built output:
   ```bash
   npm publish ./dist/h5webstorage
   ```
