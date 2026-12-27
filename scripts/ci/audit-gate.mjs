#!/usr/bin/env node

/**
 * CI helper (CI-06): judges the npm audit report, so that a known hole in production blocks a merge
 *
 * It asks npm twice: once for production alone (--omit=dev), once for everything. A high or critical
 * advisory in production fails. A low or moderate one, and everything in development packages only,
 * is a warning. Advisories are judged, not packages: each GHSA id and package counts on its own.
 *
 * npm's exit code is never read, because it is 1 for findings and for a failed call alike. A call
 * counts as failed when it gives no answer within 60 s, or when the answer is no JSON, has an error
 * or lacks metadata.vulnerabilities. Only a failed call is repeated, three attempts in all with a
 * pause in between; npm itself never repeats this request. When the production call still fails,
 * the gate fails; when only the second call does, the development findings are unknown and that is
 * a warning.
 *
 * What no script can see: a registry that answers with a valid but empty report looks exactly like
 * a clean audit. An npm setting with the same effect can be prevented: with `offline` npm asks
 * nobody, and with `package-lock=false` it ignores the lockfile. So every call states both itself,
 * which wins over .npmrc and the environment.
 *
 * Usage:
 *   npm run audit:gate
 *   npm run audit:gate -- [--exceptions <file>]
 *
 *   --exceptions  exception list (default scripts/ci/audit-exceptions.json)
 *
 * Start it with npm run: it calls the npm that runs it, which it only knows from npm_execpath.
 *
 * Exception list, for an advisory in production without a fix:
 *   [{ "ghsa": "GHSA-xxxx-xxxx-xxxx", "package": "name", "reason": "why it can wait",
 *      "added": "YYYY-MM-DD", "expires": "YYYY-MM-DD" }]
 *   Each entry needs Tim's OK. Try an update and then an entry under "overrides" in package.json
 *   first: npm's "no fix" only means that no direct dependency can be raised, and an override can
 *   still fix it.
 *   An entry takes out one advisory of one package and nothing else. The dates are UTC days, an
 *   entry is valid through its last one, and that is at most MAX_EXCEPTION_DAYS after `added`. An
 *   expired, longer or incomplete entry fails the gate. One that matches no production advisory, or
 *   whose advisory has a fix by now, is a warning.
 *
 * Output, in this order:
 *   retry: REASON                       for each failed attempt that is repeated
 *   blocking | excepted | production | development: SEVERITY ID PACKAGE: TITLE
 *                                       by severity, then id, then package
 *   development: REASON                 when the second call failed
 *   problem: TEXT                       an invalid exception or a report that was misread
 *   ::warning::TEXT                     counts, ids and package names only
 *   OK ... | FAIL ... | ERROR ...
 *
 * Exit code:
 *   0  passed, with or without warnings
 *   1  a high or critical advisory in production, an invalid exception, a package that npm calls
 *      high or critical without such an advisory behind it, or totals that count more such packages
 *      than the report lists (in the last two cases this script misread the report)
 *   2  the production call failed, the exception list can't be read, the script wasn't started with
 *      npm run, or a wrong argument; never a pass
 */

import { spawnSync } from 'child_process';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { withRetry } from '../terrain/fetch-retry.mjs';

/**
 * The most days an exception may last. This is Tim's rule of 2026-12-27, not a technical limit: the
 * line "Advisory exceptions: 30 days at most" in
 * .planning/phases/21-slim-ci-ci-policy/21-02-SUMMARY.md. With 0 no exception is accepted at all.
 */
export const MAX_EXCEPTION_DAYS = 30;

const DAY_MS = 86_400_000;
const SEVERITIES = ['critical', 'high', 'moderate', 'low', 'info'];
/** High and critical. A name that npm doesn't use today blocks too and is listed first, so a new one can't slip through. */
const blocks = (severity) => !['moderate', 'low', 'info'].includes(severity);
const rank = (severity) => SEVERITIES.indexOf(severity);
const keyOf = (id, name) => `${id} ${name}`;
const label = (advisory) => `${advisory.id} (${advisory.package})`;
const listOf = (value) => (Array.isArray(value) ? value : []);
const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Text from outside on one line: line breaks and other control characters become spaces, and `##[`,
 * which GitHub reads as a workflow command anywhere in a line, is broken up.
 */
const plain = (text) =>
  String(text)
    .replace(/[\p{Cc}\u2028\u2029]+/gu, ' ')
    .replaceAll('##[', '## [');

/** A parsed report as { report }, or { failed } with the reason why the call counts as failed (D-29). */
export function readReport(text) {
  let report;
  try {
    report = JSON.parse(text);
  } catch {
    return { failed: 'the output is no JSON' };
  }
  if (report?.error || report?.message) {
    return { failed: String(report.message || report.error.summary || 'npm reported an error') };
  }
  if (typeof report?.metadata?.vulnerabilities?.total !== 'number' || !isObject(report.vulnerabilities)) {
    return { failed: 'the report has no metadata.vulnerabilities' };
  }
  return { report };
}

/** Listing order: severity, then id, then package, in code unit order, so no locale changes it. */
function byUrgency(a, b) {
  if (a.severity !== b.severity) return rank(a.severity) - rank(b.severity);
  if (a.id !== b.id) return a.id < b.id ? -1 : 1;
  if (a.package === b.package) return 0;
  return a.package < b.package ? -1 : 1;
}

/** Every advisory of a report once per id and package. A text in `via` only points at another package. */
export function advisoriesOf(report) {
  const found = new Map();
  for (const vuln of Object.values(report.vulnerabilities)) {
    for (const via of listOf(vuln.via)) {
      if (!isObject(via)) continue;
      const id = /GHSA(?:-[0-9a-z]{4}){3}/i.exec(via.url ?? '')?.[0] ?? `npm:${via.source}`;
      const advisory = { id, package: String(via.name), severity: via.severity, title: via.title, fix: vuln.fixAvailable };
      const key = keyOf(id, advisory.package);
      if (!found.has(key) || byUrgency(advisory, found.get(key)) < 0) found.set(key, advisory);
    }
  }
  return [...found.values()].sort(byUrgency);
}

/**
 * The packages that npm calls high or critical although no advisory of that kind can be reached
 * through `via`, by name. Any hit means that the report has another shape than this script reads.
 */
export function unexplained(report) {
  const entries = report.vulnerabilities;
  const explained = (name, seen) => {
    if (seen.has(name) || !Object.hasOwn(entries, name)) return false;
    seen.add(name);
    return listOf(entries[name].via).some((via) => (isObject(via) ? blocks(via.severity) : explained(via, seen)));
  };
  return Object.keys(entries)
    .filter((name) => blocks(entries[name].severity) && !explained(name, new Set()))
    .sort();
}

/** How many high and critical packages the report's own totals count beyond the ones it lists; 0 with today's npm. */
function unlisted(report) {
  const { high = 0, critical = 0 } = report.metadata?.vulnerabilities ?? {};
  return high + critical - Object.values(report.vulnerabilities).filter((vuln) => blocks(vuln.severity)).length;
}

/** The UTC day of a YYYY-MM-DD date as a number of days, or null when the text is no such date. */
function dayOf(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const ms = Date.parse(`${date}T00:00:00Z`);
  // A day that doesn't exist, such as 30 February, would move into the next month.
  return Number.isNaN(ms) || new Date(ms).toISOString().slice(0, 10) !== date ? null : ms / DAY_MS;
}

/** What is wrong with one entry of the exception list, starting with the field, or null. */
function exceptionProblem(entry, today, maxDays) {
  if (!isObject(entry)) return ` must be an object, got ${JSON.stringify(entry)}`;
  if (maxDays === 0) return ' is not allowed: no exception is accepted';
  if (!/^GHSA(-[0-9a-z]{4}){3}$/.test(entry.ghsa)) return `.ghsa must be a GHSA id, got ${JSON.stringify(entry.ghsa)}`;
  for (const field of ['package', 'reason']) {
    if (typeof entry[field] !== 'string' || entry[field].trim() === '') {
      return `.${field} must be a text that is not empty, got ${JSON.stringify(entry[field])}`;
    }
  }
  const [added, expires] = [dayOf(entry.added), dayOf(entry.expires)];
  if (added === null) return `.added must be a date as YYYY-MM-DD, got ${JSON.stringify(entry.added)}`;
  if (expires === null) return `.expires must be a date as YYYY-MM-DD, got ${JSON.stringify(entry.expires)}`;
  if (added > dayOf(today)) return `.added is ${entry.added}, after today (${today})`;
  if (expires < dayOf(today)) return `.expires is ${entry.expires}: the exception has expired`;
  if (expires - added > maxDays) return `.expires is ${expires - added} days after added, over the maximum of ${maxDays}`;
  return null;
}

/**
 * Pure outcome of an audit.
 * @param production  the report without development packages
 * @param full        the report with them, or null when it could not be had
 * @param exceptions  the parsed exception list
 * @param today       the current UTC day as YYYY-MM-DD
 * @param maxDays     the most days an exception may last; 0 accepts none
 * @returns { blocking, excepted, below, development, warnings, problems }: four sorted lists of
 *   advisories, where `below` is production under high and `development` is null without a full
 *   report, and two lists of texts. The gate passes when `blocking` and `problems` are empty.
 */
export function evaluate({ production, full, exceptions, today, maxDays }) {
  const problems = [];
  const valid = new Map();
  const indexOf = new Map();
  for (const [i, entry] of exceptions.entries()) {
    const key = keyOf(entry?.ghsa, entry?.package);
    const first = indexOf.get(key);
    const problem =
      exceptionProblem(entry, today, maxDays) ??
      (first === undefined ? null : `.ghsa ${entry.ghsa} (${entry.package}) is already listed as exceptions[${first}]`);
    if (problem) problems.push(`exceptions[${i}]${problem}`);
    else valid.set(key, entry);
    if (first === undefined) indexOf.set(key, i);
  }
  for (const name of unexplained(production)) {
    problems.push(`npm calls ${name} ${production.vulnerabilities[name].severity}, but no such advisory is behind it; the report was misread`);
  }
  const missing = unlisted(production);
  if (missing > 0) problems.push(`npm counts ${missing} high or critical package(s) that the report does not list; the report was misread`);

  const advisories = advisoriesOf(production);
  const known = new Set(advisories.map((a) => keyOf(a.id, a.package)));
  const isExcepted = (a) => valid.has(keyOf(a.id, a.package));
  const excepted = advisories.filter(isExcepted);
  const open = advisories.filter((a) => !isExcepted(a));
  const below = open.filter((a) => !blocks(a.severity));
  const development = full && advisoriesOf(full).filter((a) => !known.has(keyOf(a.id, a.package)));

  const warnings = [];
  const count = (list, what) => {
    if (list.length) warnings.push(`${what} (${list.length}): ${list.map(label).join(', ')}`);
  };
  count(below, 'production advisories below high');
  if (development) count(development, 'development advisories');
  else warnings.push('the development findings are unknown, because the second npm audit call failed');
  const unused = [...valid.values()].filter((e) => !known.has(keyOf(e.ghsa, e.package)));
  count(unused.map((e) => ({ id: e.ghsa, package: e.package })), 'exceptions without a production advisory, to be removed');
  count(excepted.filter((a) => a.fix), 'exceptions whose advisory has a fix by now, to be replaced by it');
  return { blocking: open.filter((a) => blocks(a.severity)), excepted, below, development, warnings, problems };
}

/** Stated in every call, because npm can report a clean tree when .npmrc or the environment says otherwise. */
const FIXED_SETTINGS = ['--offline=false', '--package-lock=true'];

/**
 * The report of `npm audit --json` with `args`, from the running npm. A failed call throws, so it is
 * tried again; findings are a normal answer. The last failure throws with the reason.
 * @param options  npm (its script), timeoutMs per attempt, attempts, backoffMs (times the attempt
 *   number) and onRetry
 */
export function auditReport(args, options = {}) {
  const { npm = process.env.npm_execpath, timeoutMs = 60_000, attempts = 3, backoffMs = 5_000, onRetry } = options;
  return withRetry(
    `npm audit ${args.join(' ')}`,
    () => {
      const { stdout, error } = spawnSync(process.execPath, [npm, 'audit', '--json', ...FIXED_SETTINGS, ...args], {
        encoding: 'utf-8',
        timeout: timeoutMs,
        killSignal: 'SIGKILL',
        maxBuffer: 64 * 1024 * 1024,
      });
      if (error?.code === 'ETIMEDOUT') throw new Error(`no answer within ${timeoutMs / 1000} s`);
      if (error) throw error;
      const { report, failed } = readReport(stdout);
      if (failed) throw new Error(failed);
      return report;
    },
    { attempts, backoffMs, onRetry }
  );
}

function parseArgs(argv) {
  const args = { exceptions: 'scripts/ci/audit-exceptions.json' };
  const valued = { '--exceptions': 'exceptions' };
  for (let i = 0; i < argv.length; i += 2) {
    const key = valued[argv[i]];
    const value = argv[i + 1];
    if (!key) return { wrong: `unknown argument ${argv[i]}` };
    if (value === undefined || value.startsWith('--')) return { wrong: `${argv[i]} needs a value` };
    args[key] = value;
  }
  return args;
}

/** The parsed exception list. The committed list always exists, so a missing one throws as well. */
function readExceptions(file) {
  const list = JSON.parse(fs.readFileSync(file, 'utf-8'));
  if (!Array.isArray(list)) throw new Error('the exceptions must be a list');
  return list;
}

/**
 * Prints the report and returns the exit code. `options` is for the selftest: those of auditReport,
 * and today, maxDays and log.
 */
export async function main(argv = process.argv.slice(2), options = {}) {
  const { today = new Date().toISOString().slice(0, 10), maxDays = MAX_EXCEPTION_DAYS, log = console.log } = options;
  const say = (text) => log(plain(text));
  const args = parseArgs(argv);
  if (args.wrong) {
    console.error(`audit-gate: ${args.wrong}`);
    console.error('usage: npm run audit:gate -- [--exceptions <file>]');
    return 2;
  }
  let exceptions;
  try {
    exceptions = readExceptions(args.exceptions);
  } catch (err) {
    say(`ERROR ${args.exceptions}: ${err.message}`);
    return 2;
  }
  if (!(options.npm ?? process.env.npm_execpath)) {
    say('ERROR npm_execpath is not set, so there is no npm to ask; start this with npm run audit:gate');
    return 2;
  }

  const call = { onRetry: (attempt, err) => say(`retry: attempt ${attempt} failed, ${err.message}`), ...options };
  let production;
  try {
    production = await auditReport(['--omit=dev'], call);
  } catch (err) {
    say(`ERROR ${err.message}; without this report there is no verdict`);
    return 2;
  }
  // --include=dev, because NODE_ENV=production or an npm setting would leave them out again.
  const full = await auditReport(['--include=dev'], call).catch((err) => {
    say(`development: ${err.message}`);
    return null;
  });

  const result = evaluate({ production, full, exceptions, today, maxDays });
  const { blocking, excepted, below, development, warnings, problems } = result;
  for (const [word, list] of Object.entries({ blocking, excepted, production: below, development })) {
    for (const a of list ?? []) say(`${word}: ${a.severity} ${a.id} ${a.package}: ${a.title}`);
  }
  for (const problem of problems) say(`problem: ${problem}`);
  for (const warning of warnings) say(`::warning::${warning}`);
  if (blocking.length || problems.length) {
    say(`FAIL high or critical advisories in production: ${blocking.length}, problems: ${problems.length}`);
    return 1;
  }
  say(
    `OK no high or critical advisory in production; excepted ${excepted.length}, ` +
      `below high ${below.length}, development only ${development?.length ?? 'unknown'}`
  );
  return 0;
}

// Both real paths, so a start through a linked folder runs too instead of ending in a silent exit 0.
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  process.exitCode = await main();
}
