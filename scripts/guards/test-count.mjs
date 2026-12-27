#!/usr/bin/env node

/**
 * Guard (GUARD-03): test-count ratchet
 *
 * The number of tests may only go up. Tests are counted with the runners'
 * own listings, never a regex:
 *   - Jest: `numTotalTests` from `jest --json` output
 *   - Playwright: `playwright test --list --reporter=json`, counted as the
 *     number of unique `file + title path` keys, so a spec that runs in N
 *     projects counts once
 *     The listing always runs as CI's does (CI=1), so the count is the same on
 *     every machine. PW_LIST_ALL adds the listing-only project `every-test`,
 *     because Playwright leaves out a test that every other project excludes.
 *
 * Fails (exit 1, one line per failure) when:
 *   - jest + e2e < baseline total ("rewrite tests, never delete")
 *   - Jest reports any skipped (pending) or todo test
 *   - any source file under <root>/e2e/ or under a __tests__ directory in
 *     <root>/{app,components,lib,data} calls .only( / .skip( / .fixme(
 *   - a test pinned in smoke-tests.json doesn't run in the `smoke` project, or
 *     that list is empty, unreadable or no array of texts (21 D-06). The smoke
 *     tests stand in for three browser engines on every push, so they must not
 *     disappear quietly
 *   - a listed test runs in none of the full-suite projects, so it would count
 *     here and run nowhere, or the listing has no `every-test` project, without
 *     which such a test stays invisible (21 D-07)
 *
 * smoke-tests.json is a JSON array of `file::title path` keys as the listing
 * gives them, with the file name twice: "a.spec.ts::a.spec.ts > Group > title".
 * A key matches only when it is equal in full; the order doesn't matter. It is a
 * minimum: a new smoke test may join it but doesn't have to. A key leaves the
 * list only in a commit that says why. A renamed smoke test needs its new key.
 *
 * --update records the current counts as the new baseline, but only when
 * every check passes, so the baseline can never be lowered. If no baseline
 * file exists yet, --update creates it.
 *
 * Usage:
 *   node scripts/guards/test-count.mjs --jest jest-results.json
 *     [--list <playwright-list.json>] [--smoke <smoke-tests.json>] [--baseline <file>]
 *     [--root <dir>] [--update]
 *   (CI unit job: `npm run guard:tests` after `jest --json --outputFile=jest-results.json`)
 *
 *   node scripts/guards/test-count.mjs --scan-only [--root <dir>]
 *   (local: `npm run guard:tests:scan`, the last step of `npm run lint`)
 *
 * --scan-only runs only the .only( / .skip( / .fixme( scan. It needs no Jest
 * results and no Playwright listing, so it can run in every local lint; it
 * rejects --jest, --list, --smoke, --baseline and --update. The count ratchet above
 * stays CI's job (GUARD-03).
 */

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const DEFAULT_BASELINE = fileURLToPath(new URL('./test-count.baseline.json', import.meta.url));
const DEFAULT_SMOKE = fileURLToPath(new URL('./smoke-tests.json', import.meta.url));
/** The projects of the "Full suite" workflow. A test in none of them never runs in full. */
const FULL_SUITE_PROJECTS = ['chromium', 'firefox', 'webkit', 'visual-dark', 'visual-light', 'perf'];
const FOCUS_OR_SKIP = /\.(only|skip|fixme)\(/;
const SOURCE_FILE = /\.[cm]?[jt]sx?$/;
const UNIT_TEST_ROOTS = ['app', 'components', 'lib', 'data'];

function usage(message) {
  console.error(`test-count: ${message}`);
  console.error(
    'usage: test-count.mjs --jest <file> [--list <file>] [--smoke <file>] [--baseline <file>] [--root <dir>] [--update]',
  );
  console.error('       test-count.mjs --scan-only [--root <dir>]');
  process.exit(1);
}

function parseArgs(argv) {
  const args = {
    jest: null,
    list: null,
    smoke: DEFAULT_SMOKE,
    baseline: DEFAULT_BASELINE,
    root: process.cwd(),
    update: false,
    scanOnly: false,
  };
  // --smoke and --baseline have defaults, so --scan-only has to know if one was given.
  let defaultReplaced = false;
  const valued = {
    '--jest': 'jest',
    '--list': 'list',
    '--smoke': 'smoke',
    '--baseline': 'baseline',
    '--root': 'root',
  };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (flag === '--update') {
      args.update = true;
    } else if (flag === '--scan-only') {
      args.scanOnly = true;
    } else if (valued[flag]) {
      const value = argv[i + 1];
      if (!value || value.startsWith('--')) usage(`${flag} needs a value`);
      args[valued[flag]] = path.resolve(value);
      if (flag === '--smoke' || flag === '--baseline') defaultReplaced = true;
      i++;
    } else {
      usage(`unknown argument ${flag}`);
    }
  }
  if (args.scanOnly) {
    if (args.jest || args.list || args.update || defaultReplaced) usage('--scan-only takes only --root');
  } else if (!args.jest) {
    usage('--jest <file> is required');
  }
  return args;
}

function readJson(file, label) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf-8'));
  } catch (err) {
    console.error(`test-count: cannot read ${label} ${file} (${err.message})`);
    process.exit(1);
  }
}

function loadPlaywrightList(args) {
  if (args.list) return readJson(args.list, 'Playwright list');
  try {
    const stdout = execSync('npx playwright test --list --reporter=json', {
      cwd: args.root,
      // Without CI the config drops the 11 @prod-only tests from the listing,
      // so a local --update would record too few. PW_LIST_ALL adds every-test.
      env: { ...process.env, CI: '1', PW_LIST_ALL: '1' },
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return JSON.parse(stdout);
  } catch (err) {
    const detail = (err.stderr || err.stdout || err.message || '').toString().trim().split('\n')[0];
    console.error(`test-count: \`playwright test --list\` failed: ${detail}`);
    process.exit(1);
  }
}

/** Every unique `file::suite > ... > title` key in the list, with the names of the projects that run it. */
function playwrightTests(list) {
  const tests = new Map();
  (function walk(suite, titles) {
    for (const child of suite.suites ?? []) walk(child, [...titles, child.title]);
    for (const spec of suite.specs ?? []) {
      const key = `${spec.file}::${[...titles, spec.title].join(' > ')}`;
      // A spec can be listed more than once: its projects add up.
      const projects = tests.get(key) ?? new Set();
      for (const test of spec.tests ?? []) projects.add(test.projectName);
      tests.set(key, projects);
    }
  })(list, []);
  return tests;
}

/** One text per fault of the pinned smoke list against the listing (21 D-06). */
function smokeFailures(pinned, tests, file) {
  if (!Array.isArray(pinned)) return [`the smoke list ${file} is no JSON array of test keys`];
  if (pinned.length === 0) return [`the smoke list ${file} is empty`];
  return pinned.flatMap((key) => {
    if (typeof key !== 'string') return [`the smoke list ${file} holds an entry that is no text: ${JSON.stringify(key)}`];
    if (tests.get(key)?.has('smoke')) return [];
    return [
      `"${key}" does not run in the smoke project (restore the test or its tag '@smoke', or change the smoke list on purpose)`,
    ];
  });
}

/** One text per listed test that the full suite never runs (21 D-07). */
function orphanFailures(tests) {
  const out = [];
  if (![...tests.values()].some((projects) => projects.has('every-test'))) {
    out.push('the listing has no every-test project (PW_LIST_ALL in playwright.config.ts), so a test that runs nowhere would not show');
  }
  for (const [key, projects] of tests) {
    if (FULL_SUITE_PROJECTS.some((name) => projects.has(name))) continue;
    out.push(`"${key}" runs in none of ${FULL_SUITE_PROJECTS.join(', ')}, so it counts but the full suite never runs it`);
  }
  return out;
}

function listSourceFiles(dir, inTestDir, out) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    if (entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      listSourceFiles(full, inTestDir || entry.name === '__tests__', out);
    } else if (inTestDir && SOURCE_FILE.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function findFocusedOrSkipped(root) {
  const files = listSourceFiles(path.join(root, 'e2e'), true, []);
  for (const dir of UNIT_TEST_ROOTS) listSourceFiles(path.join(root, dir), false, files);
  const hits = [];
  for (const file of files) {
    const lines = fs.readFileSync(file, 'utf-8').split(/\r?\n/);
    lines.forEach((line, i) => {
      const m = FOCUS_OR_SKIP.exec(line);
      if (m) {
        const rel = path.relative(root, file).split(path.sep).join('/');
        hits.push(`${rel}:${i + 1}: focused/skipped call ".${m[1]}(" (tests are rewritten, never skipped)`);
      }
    });
  }
  return hits;
}

const args = parseArgs(process.argv.slice(2));

// --scan-only: the focus/skip scan alone, before any Jest read or Playwright spawn.
if (args.scanOnly) {
  const hits = findFocusedOrSkipped(args.root);
  for (const hit of hits) console.error(`test-count: FAIL ${hit}`);
  if (hits.length > 0) {
    console.error(`test-count: ${hits.length} focused/skipped call(s)`);
    process.exit(1);
  }
  console.log('test-count: scan OK');
  process.exit(0);
}

const failures = [];

const jest = readJson(args.jest, 'Jest results');
if (typeof jest.numTotalTests !== 'number') {
  usage(`${args.jest} has no numeric numTotalTests (is it \`jest --json\` output?)`);
}
const smokeList = readJson(args.smoke, 'smoke list');
const list = loadPlaywrightList(args);
for (const err of list.errors ?? []) {
  failures.push(`Playwright could not load a spec: ${String(err.message ?? err).split('\n')[0]}`);
}

const e2eTests = playwrightTests(list);
const now = { jest: jest.numTotalTests, e2e: e2eTests.size };
now.total = now.jest + now.e2e;

const baseline = fs.existsSync(args.baseline) ? readJson(args.baseline, 'baseline') : null;
if (baseline && typeof baseline.total !== 'number') {
  usage(`${args.baseline} has no numeric total`);
}

console.log(
  `test-count: jest ${now.jest} + e2e ${now.e2e} = ${now.total} (baseline ${baseline ? baseline.total : 'none'})`,
);

if (!baseline && !args.update) {
  failures.push(`no baseline at ${args.baseline}; record one with --update`);
}
if (baseline && now.total < baseline.total) {
  failures.push(
    `test count ${now.total} is below the baseline ${baseline.total} (rewrite tests, never delete)`,
  );
}
if ((jest.numPendingTests ?? 0) > 0) {
  failures.push(`${jest.numPendingTests} skipped Jest test(s); tests are rewritten, never skipped`);
}
if ((jest.numTodoTests ?? 0) > 0) {
  failures.push(`${jest.numTodoTests} todo Jest test(s)`);
}
failures.push(...smokeFailures(smokeList, e2eTests, args.smoke));
failures.push(...orphanFailures(e2eTests));
failures.push(...findFocusedOrSkipped(args.root));

if (failures.length > 0) {
  for (const f of failures) console.error(`test-count: FAIL ${f}`);
  if (args.update) console.error('test-count: baseline NOT updated');
  process.exit(1);
}

if (args.update) {
  let commit = null;
  try {
    commit = execSync('git rev-parse HEAD', { cwd: args.root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    commit = null;
  }
  const record = { ...now, recordedAt: new Date().toISOString().slice(0, 10), commit };
  fs.writeFileSync(args.baseline, JSON.stringify(record, null, 2) + '\n', 'utf-8');
  console.log(`test-count: baseline written to ${path.relative(process.cwd(), args.baseline) || args.baseline}`);
}
console.log('test-count: OK');
