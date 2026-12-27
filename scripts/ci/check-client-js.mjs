#!/usr/bin/env node

/**
 * CI helper (PERF-03): measures the client JS of a build and checks it against the committed cap
 *
 * The measure is the one behind every v2.1 figure (19-01): the raw byte sum of
 * every .js file below .next/static/chunks after `npm run build`, whole bytes
 * without rounding. Gzip sizes are printed for information only. The cap is the
 * budget's base plus the sum of its allowance lines.
 *
 * CI's Linux build is the figure that counts. Before a local build remove the old
 * chunks (`rm -rf .next/static`), because `next build` leaves them in place and
 * they inflate the sum; afterwards run `git restore public/service-worker.js`.
 *
 * Usage:
 *   npm run budget:client-js
 *   node scripts/ci/check-client-js.mjs [--chunks <dir>] [--budget <file>] [--report-only]
 *
 *   --chunks       folder to measure (default .next/static/chunks)
 *   --budget       budget file (default scripts/ci/client-js-budget.json)
 *   --report-only  print everything, but exit 0 over the cap or without a budget file
 *
 * Budget file:
 *   { "base": { "bytes", "files", "commit", "date", "platform", "runId", "method" },
 *     "perPhaseAllowanceBytes": <bytes>,
 *     "allowances": [{ "phase", "bytes", "reason" }] }
 *   Each allowance line has a phase and a reason, no line is over perPhaseAllowanceBytes and no
 *   phase has two lines; anything else makes the budget invalid.
 *
 * Output, in this order:
 *   client-js: BYTES bytes in COUNT files
 *   every file, largest first and then by name
 *   the base, the allowance lines and the cap
 *   OK N bytes left under the cap | FAIL N bytes over the cap | ERROR <message>
 *
 * Exit code:
 *   0  within the cap, or --report-only
 *   1  over the cap
 *   2  a missing or empty chunks folder, an unreadable or invalid budget (these also with
 *      --report-only), no budget file, or a wrong argument; never a pass
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import zlib from 'zlib';

/** Every .js file below `dir` as { name, bytes }; names are relative to `dir`, with forward slashes. */
export function walk(dir) {
  const files = [];
  (function visit(d) {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const file = path.join(d, entry.name);
      if (entry.isDirectory()) visit(file);
      else if (file.endsWith('.js')) {
        files.push({ name: path.relative(dir, file).split(path.sep).join('/'), bytes: fs.statSync(file).size });
      }
    }
  })(dir);
  return files;
}

/** Largest first, then by name in code unit order, so no locale changes the listing. */
function bySizeThenName(a, b) {
  if (a.bytes !== b.bytes) return b.bytes - a.bytes;
  if (a.name === b.name) return 0;
  return a.name < b.name ? -1 : 1;
}

/** What is wrong with a parsed budget, or null. */
function budgetProblem(budget) {
  if (!Array.isArray(budget?.allowances)) return 'allowances must be a list';
  const numbers = [
    ['base.bytes', budget.base?.bytes],
    ['base.files', budget.base?.files],
    ['perPhaseAllowanceBytes', budget.perPhaseAllowanceBytes],
    ...budget.allowances.map((line, i) => [`allowances[${i}].bytes`, line?.bytes]),
  ];
  const bad = numbers.find(([, value]) => !Number.isSafeInteger(value) || value < 0);
  if (bad) return `${bad[0]} must be a whole number of 0 or more, got ${JSON.stringify(bad[1])}`;
  const lineOf = new Map();
  for (const [i, { phase, bytes, reason }] of budget.allowances.entries()) {
    if (bytes > budget.perPhaseAllowanceBytes) {
      return `allowances[${i}].bytes is ${bytes}, over perPhaseAllowanceBytes ${budget.perPhaseAllowanceBytes}`;
    }
    for (const [field, value] of Object.entries({ phase, reason })) {
      if (typeof value !== 'string' || value.trim() === '') {
        return `allowances[${i}].${field} must be a text that is not empty, got ${JSON.stringify(value)}`;
      }
    }
    const first = lineOf.get(phase.trim());
    if (first !== undefined) return `allowances[${i}].phase ${JSON.stringify(phase)} already has the line allowances[${first}]`;
    lineOf.set(phase.trim(), i);
  }
  return null;
}

/**
 * Pure outcome of a check.
 * @param files   what walk() returned, in any order
 * @param budget  the parsed budget file, or undefined when there is none
 * @returns { total, count, listing, cap, difference, verdict, problem }: `listing` is `files`
 *   sorted, `difference` is cap minus total, and `verdict` is 'ok' | 'over' | 'empty' |
 *   'no-budget' | 'invalid' (then `problem` says why). Without a valid budget, cap and
 *   difference are null.
 */
export function evaluate(files, budget) {
  const total = files.reduce((sum, f) => sum + f.bytes, 0);
  const result = {
    total,
    count: files.length,
    listing: [...files].sort(bySizeThenName),
    cap: null,
    difference: null,
    problem: null,
  };
  if (total === 0) return { ...result, verdict: 'empty' };
  if (budget === undefined) return { ...result, verdict: 'no-budget' };
  const problem = budgetProblem(budget);
  if (problem) return { ...result, verdict: 'invalid', problem };
  const cap = budget.allowances.reduce((sum, line) => sum + line.bytes, budget.base.bytes);
  return { ...result, cap, difference: cap - total, verdict: total <= cap ? 'ok' : 'over' };
}

function parseArgs(argv) {
  const args = { chunks: '.next/static/chunks', budget: 'scripts/ci/client-js-budget.json', reportOnly: false };
  const valued = { '--chunks': 'chunks', '--budget': 'budget' };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--report-only') {
      args.reportOnly = true;
      continue;
    }
    const key = valued[argv[i]];
    const value = argv[i + 1];
    if (!key) usage(`unknown argument ${argv[i]}`);
    if (value === undefined || value.startsWith('--')) usage(`${argv[i]} needs a value`);
    args[key] = value;
    i++;
  }
  return args;
}

function usage(message) {
  console.error(`check-client-js: ${message}`);
  console.error('usage: check-client-js.mjs [--chunks <dir>] [--budget <file>] [--report-only]');
  process.exit(2);
}

/** The parsed budget file, or undefined when it does not exist; any other failure throws. */
function readBudget(file) {
  let text;
  try {
    text = fs.readFileSync(file, 'utf-8');
  } catch (err) {
    if (err.code === 'ENOENT') return undefined;
    throw err;
  }
  return JSON.parse(text);
}

function printBudget(budget, { cap, count }) {
  const { bytes, files, commit } = budget.base;
  const change = count - files;
  console.log(`base: ${bytes} bytes in ${files} files (commit ${commit}), file count ${change > 0 ? '+' : ''}${change}`);
  for (const line of budget.allowances) console.log(`allowance: phase ${line.phase}, ${line.bytes} bytes, ${line.reason}`);
  console.log(`cap: ${cap} bytes, the base plus ${cap - bytes} bytes from ${budget.allowances.length} allowance lines`);
}

/** Prints the report and returns the exit code. */
function main() {
  const args = parseArgs(process.argv.slice(2));
  let files;
  try {
    files = walk(args.chunks);
  } catch (err) {
    console.log(`ERROR cannot read ${args.chunks} (${err.code ?? err.message}); run npm run build first`);
    return 2;
  }

  let budget;
  let budgetError = null;
  try {
    budget = readBudget(args.budget);
  } catch (err) {
    budgetError = err.message;
  }

  const result = evaluate(files, budget);
  console.log(`client-js: ${result.total} bytes in ${result.count} files`);
  if (result.verdict === 'empty') {
    console.log(`ERROR no client JS below ${args.chunks}; run npm run build first`);
    return 2;
  }

  console.log('files, largest first (gzip is information only):');
  for (const { name, bytes } of result.listing) {
    const gzip = zlib.gzipSync(fs.readFileSync(path.join(args.chunks, name))).length;
    console.log(`  ${String(bytes).padStart(8)} bytes  ${String(gzip).padStart(7)} gzip  ${name}`);
  }

  if (budgetError || result.verdict === 'invalid') {
    console.log(`ERROR ${args.budget}: ${budgetError ?? result.problem}`);
    return 2;
  }
  if (result.verdict === 'no-budget') {
    if (args.reportOnly) {
      console.log(`no budget applies yet: ${args.budget} does not exist (--report-only)`);
      return 0;
    }
    console.log(`ERROR no budget file at ${args.budget}`);
    return 2;
  }

  printBudget(budget, result);
  if (result.verdict === 'ok') {
    console.log(`OK ${result.difference} bytes left under the cap`);
    return 0;
  }
  if (args.reportOnly) console.log('--report-only: the overage below does not fail this run');
  console.log(`FAIL ${-result.difference} bytes over the cap`);
  return args.reportOnly ? 0 : 1;
}

// Both real paths, so a start through a linked folder runs too instead of ending in a silent exit 0.
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  process.exitCode = main();
}
