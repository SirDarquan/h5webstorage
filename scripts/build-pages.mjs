import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

const baseHrefArg = process.argv.find((arg) => arg.startsWith('--base-href='));
const rawBaseHref = baseHrefArg ? baseHrefArg.slice('--base-href='.length) : '';
const baseHref = rawBaseHref ? (rawBaseHref.endsWith('/') ? rawBaseHref : `${rawBaseHref}/`) : '';

const modes = [
  {
    name: 'Standalone · Zoneless',
    configuration: 'production',
    outputDir: 'dist/example',
    subpath: '',
    extraArgs: [],
  },
  {
    name: 'Standalone · Zone.js',
    configuration: 'standalone-zone',
    outputDir: 'dist/example-standalone-zone',
    subpath: 'standalone-zone',
    extraArgs: ['--optimization=true', '--output-hashing=all', '--source-map=false'],
  },
  {
    name: 'NgModule · Zoneless',
    configuration: 'ngmodule-zoneless',
    outputDir: 'dist/example-ngmodule-zoneless',
    subpath: 'ngmodule-zoneless',
    extraArgs: ['--optimization=true', '--output-hashing=all', '--source-map=false'],
  },
  {
    name: 'NgModule · Zone.js',
    configuration: 'ngmodule-zone',
    outputDir: 'dist/example-ngmodule-zone',
    subpath: 'ngmodule-zone',
    extraArgs: ['--optimization=true', '--output-hashing=all', '--source-map=false'],
  },
];

const pagesDir = resolve('dist/pages');
rmSync(pagesDir, { recursive: true, force: true });
mkdirSync(pagesDir, { recursive: true });

const ngBin = resolve('node_modules/.bin/ng');

for (const mode of modes) {
  const modeBaseHref = baseHref ? (mode.subpath ? `${baseHref}${mode.subpath}/` : baseHref) : '';
  const baseHrefFlags = modeBaseHref ? [`--base-href=${modeBaseHref}`] : [];
  console.log(`\nBuilding ${mode.name}${modeBaseHref ? ` (base-href: ${modeBaseHref})` : ''}...`);

  execFileSync(
    ngBin,
    ['build', 'example', `--configuration=${mode.configuration}`, ...baseHrefFlags, ...mode.extraArgs],
    { stdio: 'inherit' },
  );

  const sourceDir = resolve(mode.outputDir, 'browser');
  const targetDir = mode.subpath ? join(pagesDir, mode.subpath) : pagesDir;
  mkdirSync(targetDir, { recursive: true });
  cpSync(sourceDir, targetDir, { recursive: true });
}

console.log(`\nAssembled all 4 modes into ${pagesDir}`);
