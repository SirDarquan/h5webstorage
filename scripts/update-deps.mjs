import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const NON_INTERACTIVE_ENV = {
	...process.env,
	CI: 'true',
	NG_CLI_ANALYTICS: 'false',
};

function parseArgs(argv) {
	const options = {
		dryRun: false,
		reportFile: null,
	};

	for (let i = 0; i < argv.length; i += 1) {
		const arg = argv[i];
		if (arg === '--dry-run') {
			options.dryRun = true;
		} else if (arg === '--report-file') {
			const next = argv[i + 1];
			if (!next) {
				throw new Error('--report-file requires a path argument');
			}
			options.reportFile = next;
			i += 1;
		} else if (arg.startsWith('--report-file=')) {
			options.reportFile = arg.slice('--report-file='.length);
		}
	}

	return options;
}

function parseSemverMajor(version) {
	if (!version || typeof version !== 'string') {
		return null;
	}
	const match = /^v?(\d+)\./.exec(version.trim());
	return match ? Number(match[1]) : null;
}

function getRangePrefix(spec) {
	if (typeof spec !== 'string') {
		return '';
	}
	if (spec.startsWith('^')) {
		return '^';
	}
	if (spec.startsWith('~')) {
		return '~';
	}
	return '';
}

function readPackageJson(cwd) {
	const pkgPath = resolve(cwd, 'package.json');
	return {
		path: pkgPath,
		data: JSON.parse(readFileSync(pkgPath, 'utf8')),
	};
}

function getDeclaredSpec(pkgJson, name) {
	if (pkgJson.dependencies && name in pkgJson.dependencies) {
		return { section: 'dependencies', spec: pkgJson.dependencies[name] };
	}
	if (pkgJson.devDependencies && name in pkgJson.devDependencies) {
		return { section: 'devDependencies', spec: pkgJson.devDependencies[name] };
	}
	return null;
}

function detectNgUpdates(cwd) {
	const result = spawnSync('npx', ['--no-install', 'ng', 'update'], {
		cwd,
		env: NON_INTERACTIVE_ENV,
		encoding: 'utf8',
	});

	const combined = `${result.stdout || ''}\n${result.stderr || ''}`.replace(
		// eslint-disable-next-line no-control-regex
		/\u001b\[[0-9;]*m/g,
		'',
	);
	const updates = [];
	const seen = new Set();

	// Match lines like:
	//   @angular/cli   22.3.1 -> 22.3.4   ng update @angular/cli
	const rowRegex = /^\s*(@?[\w.-]+(?:\/[\w.-]+)?)\s+(\d+\.\d+\.\d+[^\s]*)\s*->\s*(\d+\.\d+\.\d+[^\s]*)\s+ng update\s+(.+?)\s*$/gm;
	let match;
	while ((match = rowRegex.exec(combined)) !== null) {
		const [, pkg, current, target] = match;
		if (!seen.has(pkg)) {
			seen.add(pkg);
			updates.push({ name: pkg, from: current, to: target });
		}
	}

	return updates;
}

function runNgUpdates(cwd, updates) {
	if (updates.length === 0) {
		return;
	}

	const packages = updates.map((u) => u.name);
	console.log(`Running ng update for: ${packages.join(', ')}`);
	execFileSync(
		'npx',
		['--no-install', 'ng', 'update', ...packages, '--create-commits=false', '--allow-dirty'],
		{
			cwd,
			env: NON_INTERACTIVE_ENV,
			stdio: 'inherit',
		},
	);
}

function getNpmOutdated(cwd) {
	const result = spawnSync('npm', ['outdated', '--json'], {
		cwd,
		env: NON_INTERACTIVE_ENV,
		encoding: 'utf8',
	});

	const stdout = (result.stdout || '').trim();
	if (!stdout) {
		return {};
	}

	try {
		return JSON.parse(stdout);
	} catch (error) {
		throw new Error(`Failed to parse npm outdated JSON output: ${error.message}\n${stdout}`);
	}
}

function classifyOutdated(outdatedMap, pkgJson, skipNames) {
	const minorOrPatchUpdates = [];
	const skippedMajors = [];

	for (const [name, info] of Object.entries(outdatedMap)) {
		if (skipNames.has(name)) {
			continue;
		}
		if (!info || !info.current || !info.latest) {
			continue;
		}

		const declared = getDeclaredSpec(pkgJson, name);
		if (!declared) {
			continue;
		}

		const currentMajor = parseSemverMajor(info.current);
		const latestMajor = parseSemverMajor(info.latest);
		const prefix = getRangePrefix(declared.spec);

		let target = null;
		if (prefix === '~') {
			// Respect tilde pins (e.g. typescript, rxjs) by only advancing to wanted patch versions.
			if (info.wanted && info.wanted !== info.current) {
				target = info.wanted;
			}
		} else if (currentMajor !== null && latestMajor !== null && latestMajor === currentMajor) {
			if (info.latest !== info.current) {
				target = info.latest;
			}
		} else if (info.wanted && info.wanted !== info.current) {
			target = info.wanted;
		}

		if (target) {
			minorOrPatchUpdates.push({
				name,
				section: declared.section,
				from: info.current,
				to: target,
				newSpec: `${prefix}${target}`,
			});
		}

		if (currentMajor !== null && latestMajor !== null && latestMajor > currentMajor) {
			skippedMajors.push({
				name,
				current: info.current,
				latest: info.latest,
			});
		}
	}

	minorOrPatchUpdates.sort((a, b) => a.name.localeCompare(b.name));
	skippedMajors.sort((a, b) => a.name.localeCompare(b.name));

	return { minorOrPatchUpdates, skippedMajors };
}

function applyMinorPatchUpdates(cwd, updates) {
	if (updates.length === 0) {
		return;
	}

	const { path: pkgPath, data: pkgJson } = readPackageJson(cwd);
	for (const update of updates) {
		if (pkgJson[update.section] && update.name in pkgJson[update.section]) {
			pkgJson[update.section][update.name] = update.newSpec;
		}
	}

	writeFileSync(pkgPath, `${JSON.stringify(pkgJson, null, 2)}\n`, 'utf8');

	console.log(`Installing ${updates.length} minor/patch package update(s)...`);
	execFileSync('npm', ['install', '--no-audit', '--no-fund'], {
		cwd,
		env: NON_INTERACTIVE_ENV,
		stdio: 'inherit',
	});
}

function buildMarkdownReport({ dryRun, angularUpdates, minorOrPatchUpdates, skippedMajors }) {
	const lines = [
		dryRun ? '## Dependency Update Dry-Run Summary' : '## Weekly Angular & Dependency Updates',
		'',
	];

	if (angularUpdates.length > 0) {
		lines.push('### Angular Updates (`ng update`)', '', '| Package | From | To |', '| --- | --- | --- |');
		for (const u of angularUpdates) {
			lines.push(`| \`${u.name}\` | \`${u.from}\` | \`${u.to}\` |`);
		}
		lines.push('');
	} else {
		lines.push('### Angular Updates (`ng update`)', '', 'No Angular updates available.', '');
	}

	if (minorOrPatchUpdates.length > 0) {
		lines.push(
			'### Minor & Patch Package Updates',
			'',
			'| Package | From | To |',
			'| --- | --- | --- |',
		);
		for (const u of minorOrPatchUpdates) {
			lines.push(`| \`${u.name}\` | \`${u.from}\` | \`${u.to}\` |`);
		}
		lines.push('');
	} else {
		lines.push('### Minor & Patch Package Updates', '', 'No minor or patch updates available.', '');
	}

	if (skippedMajors.length > 0) {
		lines.push(
			'### Skipped Major Updates (Manual Review)',
			'',
			'| Package | Current | Latest |',
			'| --- | --- | --- |',
		);
		for (const u of skippedMajors) {
			lines.push(`| \`${u.name}\` | \`${u.current}\` | \`${u.latest}\` |`);
		}
		lines.push('');
	} else {
		lines.push('### Skipped Major Updates (Manual Review)', '', 'None.', '');
	}

	lines.push(
		'### Verification',
		'- `npm run lint`',
		'- `npm run test:all`',
		'- `npm run build`',
		'- `npm run build:example:all`',
		'',
	);

	return lines.join('\n');
}

function main() {
	const options = parseArgs(process.argv.slice(2));
	const cwd = process.cwd();

	console.log(`Checking for Angular updates${options.dryRun ? ' (dry-run)' : ''}...`);
	const angularUpdates = detectNgUpdates(cwd);

	if (!options.dryRun && angularUpdates.length > 0) {
		runNgUpdates(cwd, angularUpdates);
	}

	console.log('Checking for outdated npm packages...');
	const outdatedMap = getNpmOutdated(cwd);
	const { data: pkgJson } = readPackageJson(cwd);
	const skipNames = options.dryRun ? new Set(angularUpdates.map((u) => u.name)) : new Set();
	const { minorOrPatchUpdates, skippedMajors } = classifyOutdated(outdatedMap, pkgJson, skipNames);

	if (!options.dryRun && minorOrPatchUpdates.length > 0) {
		applyMinorPatchUpdates(cwd, minorOrPatchUpdates);
	}

	const report = buildMarkdownReport({
		dryRun: options.dryRun,
		angularUpdates,
		minorOrPatchUpdates,
		skippedMajors,
	});

	if (options.reportFile) {
		const reportPath = resolve(cwd, options.reportFile);
		writeFileSync(reportPath, report, 'utf8');
		console.log(`Wrote update report to ${reportPath}`);
	}

	console.log(`\n${report}`);
}

main();
