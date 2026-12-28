#!/usr/bin/env node

/**
 * Guard (GUARD-07, GUARD-08, GUARD-11): no ci.yml job can escape the CI OK aggregate, no
 * workflow-level filter can leave CI OK pending, and no other workflow, trigger or
 * concurrency setting can forge or cancel it
 *
 * The main ruleset requires one check, `CI OK` (job `ci-ok` at the end of
 * .github/workflows/ci.yml). It is only as strong as its `needs` list: a job
 * that is not in it can fail without turning CI OK red, and a CI OK that an
 * `if:` can skip reports Success. This guard makes both structural. It also
 * keeps the docs-only fast path (D-08) inside the workflow: a workflow-level
 * path filter would skip the whole run and leave CI OK pending forever. A skip
 * marker on a pull request's head commit is outside this guard: GitHub then
 * starts no run at all. scripts/README.md says how to unblock such a pull request.
 *
 * Checks (all paths relative to --root):
 *   1. .github/workflows/ci.yml exists
 *   2. ci.yml has exactly one job named CI OK; its id is `ci-ok` and its
 *      job-level `if:` is exactly `always()` (`${{ always() }}` is the same
 *      expression and is accepted)
 *   3. `ci-ok.needs` equals, as a set, every other job id under `jobs:`
 *      (order never matters; a missing or an extra id always fails)
 *   4. the ci-ok job runs jq with `-f scripts/ci/ci-ok.jq`, and that file exists
 *   5. no workflow other than ci.yml has a job whose `name:` includes CI OK
 *      (a second CI OK that an `if:` skips would report Success), and every
 *      workflow has jobs this guard can read (19.1 WR-02, WR-06: a `jobs:` key
 *      or map in another form would hide such a job)
 *   6. no workflow line grants `checks: write` or `statuses: write`, directly
 *      or through `permissions: write-all` (such a job could post a forged
 *      CI OK check run or commit status; 19.1 WR-04)
 *   7. every job's token scope is explicit: the workflow has a top-level
 *      `permissions:` block or the job has its own (the repository default
 *      token may include checks: write)
 *   8. ci.yml's `on:` block declares `push` and `pull_request` (without either,
 *      pushes or pull requests would get no CI OK)
 *   9. no `paths:` or `paths-ignore:` key appears anywhere in ci.yml's `on:`
 *      block (D-08: a workflow skipped by its trigger filter never reports)
 *  10. the job ids whose `if:` reads `needs.changes.outputs.docs_only` equal,
 *      as a set, the quoted ids in the single `IN(...)` call of
 *      scripts/ci/ci-ok.jq, and each of those jobs lists `changes` in
 *      `needs` (a heavy job that skips on docs-only but is missing from the
 *      jq list would fail CI OK; one in the list without the condition
 *      would let the jq accept a skip nobody intended)
 *  11. no workflow line, ci.yml's included, names the `pull_request_target`
 *      event (Phase 19.1, D-01): it runs with the base repository's token on
 *      pull requests from anyone. Every line outside a comment is scanned, so
 *      block, flow, list and quoted `on:` forms count, and so does the name in
 *      other text such as an `if:`; that strictness is intended. The limits
 *      are listed at the end
 *  16. every job in ci.yml declares a job-level `timeout-minutes` that is a
 *      positive whole number (13 WR-05: a job without one runs to GitHub's
 *      360-minute default, so a hung step holds CI OK pending for six hours)
 *  18. no job `name:` holds `${{`, in ci.yml either (13 IN-03, 19.1 WR-03:
 *      rules 2 and 5 see only a literal CI OK, so a name built from parts, say
 *      `${{ format('CI {0}', 'OK') }}`, would slip past them and post a CI OK
 *      check run; no workflow needs an expression name)
 *  19. ci.yml's `on:` block declares nothing but the two triggers of rule 8
 *      (Phase 21, D-22): a manual, scheduled or reusable start could post a
 *      CI OK for a commit whose pull request never passed. This is an allow
 *      list, and a line that is no readable event name (a block list, `? name`,
 *      `<<: *x`) counts as a trigger that is not on it
 *  20. no `concurrency` key anywhere in ci.yml, at workflow or job level
 *      (Phase 21, D-23): GitHub cancels a waiting run of the same group even
 *      without `cancel-in-progress`, and production waits for the CI OK of the
 *      merge commit. Every line outside a comment is scanned, as in rule 11
 *  21. no `continue-on-error` key anywhere in ci.yml, on a job or a step (21
 *      WR-02): GitHub then reports the failed job or step as a success, so
 *      `needs` never shows the failure to CI OK. The value doesn't matter, and
 *      every line outside a comment is scanned, as in rule 11
 *  22. no `shell` key anywhere in ci.yml, on a step or under `defaults` (21
 *      WR-04): a shell such as `bash -c "bash {0} || true"` reports every
 *      failure as a success. Every line outside a comment is scanned
 *  23. a job beside ci-ok has a step whose whole `run:` is `npm run lint`, on one
 *      line and without a step-level `if:` (21 WR-04). The selftest watches the
 *      other checks of ci.yml, and it runs in that step, so nothing in lint can
 *      notice that the step was lost, piped or followed by `|| true`
 *  24. the ci-ok job runs this guard in the same exact form, so rules 21 to 23
 *      also hold when the lint step hides its own failure. Lint checks this
 *      rule, and ci-ok checks rule 23: each watches the other
 *
 * Phase 19.1 retired numbers 12 to 15 and 17; before it, 11 was another rule.
 *
 * Usage:
 *   node scripts/guards/check-ci-gate.mjs [--root <dir>]
 *   (Runs from `npm run lint` via `npm run guard:ci`, and in ci.yml's ci-ok job,
 *   without npm ci: import nothing but Node's own modules here)
 *
 * Exit code 1 on any failure (one line per failure), 0 with "ci-gate: OK".
 *
 * YAML is read line by line (no YAML library): comments are stripped, job ids
 * are the keys one level under `jobs:`, and `needs:` is read in flow
 * (`[a, b]`, also across lines), scalar (`needs: a`) and block-list form. A
 * job key may be quoted, and a job `name:` is read whole: a block scalar
 * (`name: >-` with the text below, from raw lines) or a value continued over
 * lines (15 WR-02).
 *
 * Limits: this guard catches mistakes, not somebody who hides a job on purpose
 * (that person could edit the guard too). Some valid YAML gets past it, which
 * Phase 19.1 accepted (19.1-SECURITY.md, AR-19.1-03). Examples, not a full list:
 *   - text after a ` #` in some quoted values (`'it''s # x'`, `"k":"x # y"`, one
 *     continued from the line above); it is dropped as a comment
 *   - a name, event or scope with an escape (`"CI\x20OK"`), split over lines
 *     inside quotes with a `\`, or after a lone CR
 *   - a job written as a flow map (`s: { name: CI OK }`) or with an explicit key
 *     (`? name`)
 *   - an anchor, a tag or an alias on a job's keys or a token scope, or an alias
 *     as a job name (`name: *x`)
 *   - a token scope whose `write` stands on the next line
 *   - `concurrency`, `continue-on-error` or `shell` as an explicit key
 *     (`? concurrency`)
 * The `lint` script in package.json is outside this guard as well.
 */

import fs from 'fs';
import path from 'path';

const WORKFLOW_DIR = '.github/workflows';
const CI_FILE = `${WORKFLOW_DIR}/ci.yml`;
const CI_OK_ID = 'ci-ok';
const CI_OK_NAME = 'CI OK';
const CI_OK_JQ = 'scripts/ci/ci-ok.jq';
/** Rule 6: the scopes that can report a required check, each as [scope, pattern]. */
const REPORTING_SCOPES = ['checks', 'statuses'].map((scope) => [scope, new RegExp(`(^|[\\s{,])['"]?${scope}['"]?\\s*:\\s*['"]?write\\b`)]);
const WRITE_ALL = /(^|[\s{,])['"]?permissions['"]?\s*:\s*['"]?write-all\b/;
/** Rule 11: the event name as a whole word, on any line (readTriggers sees only the `on:` block, and no block lists). */
const PULL_REQUEST_TARGET = /(^|[^A-Za-z0-9_-])pull_request_target(?![A-Za-z0-9_-])/;
/** Rules 8 and 19: the events that must start ci.yml, and the only ones that may. */
const REQUIRED_TRIGGERS = ['push', 'pull_request'];
/** Rule 9: a `paths:` or `paths-ignore:` key anywhere in the `on:` block. */
const PATHS_FILTER = /(^|[\s{,])['"]?(paths|paths-ignore)['"]?\s*:/;
/** Rule 20: a `concurrency` key anywhere in ci.yml, at workflow or job level, in block or flow form. */
const CONCURRENCY = /(^|[\s{,])['"]?concurrency['"]?\s*:/;
/** Rule 21: a `continue-on-error` key anywhere in ci.yml, on a job or a step, in block or flow form. */
const CONTINUE_ON_ERROR = /(^|[\s{,])['"]?continue-on-error['"]?\s*:/;
/** Rule 22: a `shell` key anywhere in ci.yml, on a step or under `defaults`, in block or flow form. */
const SHELL = /(^|[\s{,])['"]?shell['"]?\s*:/;
/** Rules 23 and 24: the lint step, and this guard's own step in the ci-ok job. */
const LINT_RUN = 'npm run lint';
const GUARD_RUN = 'node scripts/guards/check-ci-gate.mjs';
/** Rule 10: the classifier job and the output the heavy jobs' `if:` reads. */
const CHANGES_ID = 'changes';
const DOCS_ONLY_OUTPUT = 'needs.changes.outputs.docs_only';

function parseArgs(argv) {
  const args = { root: process.cwd() };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--root') {
      const value = argv[i + 1];
      if (!value) {
        console.error('ci-gate: --root needs a directory');
        process.exit(1);
      }
      args.root = path.resolve(value);
      i++;
    } else {
      console.error(`ci-gate: unknown argument ${argv[i]}`);
      process.exit(1);
    }
  }
  return args;
}

const { root } = parseArgs(process.argv.slice(2));
const failures = [];
const fail = (file, message) => failures.push(`${file}: ${message}`);

/** Reads a file as raw lines (comments kept), or null. */
function readRawLines(rel) {
  try {
    return fs.readFileSync(path.join(root, rel), 'utf-8').split(/\r?\n/);
  } catch {
    return null;
  }
}

/** Reads a workflow as comment-stripped lines (line count preserved), or null. */
function readLines(rel) {
  return readRawLines(rel)?.map(stripComment) ?? null;
}

/**
 * Drops a YAML comment: a `#` at the start of the line or after whitespace,
 * outside a quoted scalar. A quote opens a scalar only at a value start (line
 * start, after whitespace, `[`, `{` or `,`), so `Tim's` stays plain text.
 */
function stripComment(line) {
  let quote = null;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    const prev = i === 0 ? ' ' : line[i - 1];
    if (quote) {
      if (c === quote) quote = null;
    } else if ((c === '"' || c === "'") && /[\s[{,]/.test(prev)) {
      quote = c;
    } else if (c === '#' && /\s/.test(prev)) {
      return line.slice(0, i).trimEnd();
    }
  }
  return line;
}

const indentOf = (line) => line.length - line.trimStart().length;
const unquote = (value) => value.trim().replace(/^(['"])(.*)\1$/, '$2').trim();

/** `${{ always() }}` and `always()` are the same expression. */
function normalizeIf(value) {
  const bare = unquote(value);
  const m = /^\$\{\{\s*(.*?)\s*\}\}$/.exec(bare);
  return (m ? m[1] : bare).replace(/\s+/g, ' ');
}

/**
 * Returns [{ id, keyIndent, lines, at, raw }] for every job under the top-level
 * `jobs:` key, or null when there is no `jobs:` key or a line in the place of a
 * job key is not one (the id may be quoted). `lines` are the job's body lines and
 * `at` their file line indexes; `raw` is the file's raw lines (comments kept);
 * `keyIndent` is the indentation of its own keys.
 */
function readJobs(lines, raw) {
  const start = lines.findIndex((l) => /^jobs:\s*$/.test(l));
  if (start === -1) return null;
  const jobs = [];
  let jobIndent = null;
  let current = null;
  for (let i = start + 1; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim() === '') continue;
    const indent = indentOf(line);
    if (indent === 0) break; // next top-level key
    if (jobIndent === null) jobIndent = indent;
    if (indent < jobIndent) break;
    if (indent === jobIndent) {
      const m = /^\s*(['"]?)([A-Za-z0-9_-]+)\1\s*:/.exec(line);
      if (!m) return null; // a flow map, an anchor or a tag in the place of a job key (19.1 WR-06)
      current = { id: m[2], keyIndent: null, lines: [], at: [], raw };
      jobs.push(current);
      continue;
    }
    if (current.keyIndent === null) current.keyIndent = indent;
    current.lines.push(line);
    current.at.push(i);
  }
  return jobs;
}

/**
 * A job-level key: { value, index } of the line at the job's key indent, or
 * null. The key may be quoted (`"name":`, 15 WR-02).
 */
function jobKey(job, key) {
  const re = new RegExp(`^\\s*(['"]?)${key}\\1\\s*:\\s*(.*)$`);
  for (let i = 0; i < job.lines.length; i++) {
    const line = job.lines[i];
    if (indentOf(line) !== job.keyIndent) continue;
    const m = re.exec(line);
    if (m) return { value: m[2].trim(), index: i };
  }
  return null;
}

/** The job ids a job `needs`, in flow, scalar or block-list form. */
function readNeeds(job) {
  const entry = jobKey(job, 'needs');
  if (!entry) return [];
  let value = entry.value;
  if (value.startsWith('[')) {
    for (let i = entry.index + 1; !value.includes(']') && i < job.lines.length; i++) {
      value += ` ${job.lines[i].trim()}`;
    }
    const inner = value.slice(1, value.includes(']') ? value.indexOf(']') : undefined);
    return inner.split(',').map(unquote).filter(Boolean);
  }
  if (value !== '') return [unquote(value)];
  const ids = [];
  for (let i = entry.index + 1; i < job.lines.length; i++) {
    const line = job.lines[i];
    if (line.trim() === '') continue;
    if (indentOf(line) <= job.keyIndent) break;
    const m = /^\s*-\s*(.+)$/.exec(line);
    if (m) ids.push(unquote(m[1]));
  }
  return ids;
}

/** The shell text of every `run:` step (block scalars included). */
function extractRunCommands(lines) {
  const commands = [];
  for (let i = 0; i < lines.length; i++) {
    const m = /^(\s*)(?:-\s+)?run:\s*(.*)$/.exec(lines[i]);
    if (!m) continue;
    const keyIndent = m[1].length;
    const value = m[2].trim();
    if (/^[|>][+-]?\d*$/.test(value)) {
      const block = [];
      for (let j = i + 1; j < lines.length; j++) {
        const line = lines[j];
        if (line.trim() === '') continue;
        if (indentOf(line) <= keyIndent) break;
        block.push(line.trim());
      }
      commands.push(block.join('\n'));
    } else {
      commands.push(unquote(value));
    }
  }
  return commands;
}

/**
 * True when the job has a step whose whole `run:` is `command`, on one line and
 * without a step-level `if:` (rules 23 and 24). A step in another form, such as a
 * flow map or a block scalar, isn't recognised, so the guard fails instead of
 * guessing.
 */
function runsExactly(job, command) {
  const entry = jobKey(job, 'steps');
  if (!entry) return false;
  const steps = [];
  let itemIndent = null;
  for (const line of job.lines.slice(entry.index + 1)) {
    const indent = indentOf(line);
    const item = /^\s*- /.test(line);
    if (indent < job.keyIndent || (indent === job.keyIndent && !item)) break; // the job's next key
    itemIndent ??= indent;
    if (item && indent === itemIndent) steps.push([]);
    steps.at(-1)?.push(item && indent === itemIndent ? line.replace('- ', '  ') : line);
  }
  return steps.some((lines) => {
    const keyIndent = indentOf(lines[0]);
    const keys = lines.filter((l) => indentOf(l) === keyIndent);
    const at = lines.findIndex((l) => indentOf(l) === keyIndent && /^\s*(['"]?)run\1\s*:/.test(l));
    // A plain value may go on below (`| tee x` on the next line), so a deeper line spoils the match.
    if (at === -1 || (lines[at + 1] !== undefined && indentOf(lines[at + 1]) > keyIndent)) return false;
    return unquote(lines[at].slice(lines[at].indexOf(':') + 1)) === command && !keys.some((l) => /^\s*(['"]?)if\1\s*:/.test(l));
  });
}

/** A block scalar header (`|`, `>-`, `|2+`), optionally followed by a comment. */
const BLOCK_SCALAR = /^([|>])[-+0-9]*(?:\s+#.*)?$/;

/** The lines of a job after its line `index` that sit deeper than its key indent. */
function continuation(job, index) {
  const more = [];
  for (let i = index + 1; i < job.lines.length && indentOf(job.lines[i]) > job.keyIndent; i++) {
    more.push(job.lines[i].trim());
  }
  return more;
}

/**
 * A job's `name:` as GitHub reads it (15 WR-02), so rules 2, 5 and 18 see the
 * whole value. A block scalar (`name: >-` with the text on the lines below) is
 * read from the raw lines indented deeper than the key (a `#` there is text,
 * not a comment), folded with spaces (`>`) or kept line by line (`|`); a plain
 * or quoted scalar continued over deeper lines is joined with spaces.
 */
const jobName = (job) => {
  const entry = jobKey(job, 'name');
  if (!entry) return null;
  const block = BLOCK_SCALAR.exec(entry.value);
  if (!block) return unquote([entry.value, ...continuation(job, entry.index)].join(' '));
  const text = [];
  for (let i = job.at[entry.index] + 1; i < job.raw.length; i++) {
    const line = job.raw[i];
    if (line.trim() === '') continue;
    if (indentOf(line) <= job.keyIndent) break;
    text.push(line.trim());
  }
  return text.join(block[1] === '>' ? ' ' : '\n');
};

/** How many flow brackets a line opens minus how many it closes, outside quotes. */
const openBrackets = (line) => {
  const bare = line.replace(/'[^']*'|"[^"]*"/g, '');
  return (bare.match(/[[{]/g) ?? []).length - (bare.match(/[\]}]/g) ?? []).length;
};

/**
 * The top-level `on:` key and its body as [{ line, index }] (key line first), or
 * null. A line at column 0 ends it, except where YAML goes on: the items of a
 * block list, and anything before an open flow bracket is closed (rule 19).
 */
function readOnBlock(lines) {
  const start = lines.findIndex((l) => /^['"]?on['"]?\s*:/.test(l));
  if (start === -1) return null;
  const block = [{ line: lines[start], index: start }];
  let open = openBrackets(lines[start]);
  for (let i = start + 1; i < lines.length; i++) {
    const line = lines[i];
    if (open <= 0 && line.trim() !== '' && indentOf(line) === 0 && !/^-\s/.test(line)) break;
    block.push({ line, index: i });
    open += openBrackets(line);
  }
  return block;
}

/**
 * The event names an `on:` block declares: block-map keys one level down, or
 * the inline value as a scalar (`on: push`), a flow list (`[push, ...]`) or
 * the top-level keys of a flow map (`{ push: {...}, ... }`). A line of the
 * block form that is no readable event name comes back as its own text, so rule
 * 19 rejects it instead of missing it.
 */
function readTriggers(block) {
  const inline = block[0].line.replace(/^['"]?on['"]?\s*:\s*/, '').trim();
  if (inline === '') {
    const body = block.slice(1).filter(({ line }) => line.trim() !== '');
    if (body.length === 0) return [];
    const childIndent = indentOf(body[0].line);
    return body
      .filter(({ line }) => indentOf(line) === childIndent)
      .map(({ line }) => /^\s*(['"]?)([A-Za-z_]+)\1\s*(?::|$)/.exec(line)?.[2] ?? line.trim());
  }
  const text = [inline, ...block.slice(1).map(({ line }) => line.trim())].join(' ');
  if (!text.startsWith('[') && !text.startsWith('{')) return [unquote(text)];
  // Flow forms: names at nesting depth 1, before a `:` (map) or a `,`/`]` (list).
  const names = [];
  let depth = 0;
  let token = '';
  let atKey = true;
  for (const c of text) {
    if (c === '[' || c === '{') {
      if (depth === 1 && atKey && token.trim()) names.push(unquote(token));
      depth++;
      token = '';
    } else if (c === ']' || c === '}') {
      if (depth === 1 && atKey && token.trim()) names.push(unquote(token));
      depth--;
      token = '';
    } else if (depth === 1 && c === ',') {
      if (atKey && token.trim()) names.push(unquote(token));
      token = '';
      atKey = true;
    } else if (depth === 1 && c === ':') {
      if (atKey && token.trim()) names.push(unquote(token));
      token = '';
      atKey = false;
    } else if (depth === 1) {
      token += c;
    }
  }
  return names;
}

/**
 * The quoted job ids inside the single IN(...) call of scripts/ci/ci-ok.jq
 * (comments stripped), [] when the file has no IN(...) call, or null when the
 * file cannot be read (rule 4 already reports that).
 */
function readJqHeavyList() {
  let text;
  try {
    text = fs.readFileSync(path.join(root, CI_OK_JQ), 'utf-8');
  } catch {
    return null;
  }
  const code = text
    .split(/\r?\n/)
    .map((l) => l.replace(/#.*$/, ''))
    .join('\n');
  const calls = [...code.matchAll(/\bIN\(([^)]*)\)/g)];
  if (calls.length > 1) {
    fail(CI_OK_JQ, `has ${calls.length} IN(...) calls; the heavy-job list must be exactly one`);
  }
  if (calls.length === 0) return [];
  return [...calls[0][1].matchAll(/"([^"]*)"/g)].map((m) => m[1]);
}

/** Rule 16: a positive whole number of minutes (quotes allowed, as YAML allows them). */
const TIMEOUT_MINUTES = /^[1-9]\d*$/;
/** 16. every job declares timeout-minutes, a positive whole number. */
function checkTimeouts(rel, jobs) {
  for (const job of jobs) {
    const entry = jobKey(job, 'timeout-minutes');
    if (!entry) {
      fail(rel, `job ${job.id} has no timeout-minutes (it would run to GitHub's 360-minute default and hold CI OK pending)`);
    } else if (!TIMEOUT_MINUTES.test(unquote(entry.value))) {
      fail(rel, `job ${job.id} has timeout-minutes: ${entry.value}; expected a positive whole number of minutes`);
    }
  }
}

// 1. ci.yml exists
const ciLines = readLines(CI_FILE);
if (ciLines === null) {
  fail(CI_FILE, 'cannot be read');
} else {
  const jobs = readJobs(ciLines, readRawLines(CI_FILE));
  if (!jobs || jobs.length === 0) {
    fail(CI_FILE, 'has no jobs under a top-level "jobs:" key');
  } else {
    // 2. exactly one CI OK, id ci-ok, if: always()
    const named = jobs.filter((j) => (jobName(j) ?? '').includes(CI_OK_NAME));
    const ciOk = jobs.find((j) => j.id === CI_OK_ID);
    if (named.length === 0) fail(CI_FILE, `no job is named ${CI_OK_NAME}`);
    if (named.length > 1) {
      fail(CI_FILE, `${named.length} jobs are named ${CI_OK_NAME} (${named.map((j) => j.id).join(', ')}); exactly one may be`);
    }
    for (const j of named) {
      if (j.id !== CI_OK_ID) fail(CI_FILE, `the job named ${jobName(j)} has id ${j.id}, expected ${CI_OK_ID}`);
      else if (jobName(j) !== CI_OK_NAME) fail(CI_FILE, `${CI_OK_ID} is named "${jobName(j)}", expected exactly "${CI_OK_NAME}"`);
    }
    if (!ciOk) {
      fail(CI_FILE, `no job has id ${CI_OK_ID}`);
    } else {
      if (!named.includes(ciOk)) fail(CI_FILE, `${CI_OK_ID} is named ${JSON.stringify(jobName(ciOk))}, expected "${CI_OK_NAME}"`);
      const cond = jobKey(ciOk, 'if');
      // A job skipped by its `if:` reports Success, so anything but always()
      // could let CI OK pass without running; no `if:` at all means success().
      if (!cond) {
        fail(CI_FILE, `CI OK must use if: always() (${CI_OK_ID} has no job-level if:, which defaults to success())`);
      } else if (normalizeIf(cond.value) !== 'always()') {
        fail(CI_FILE, `CI OK must use if: always() (${CI_OK_ID} has if: ${cond.value})`);
      }

      // 3. needs = every other job id, as sets
      const needs = new Set(readNeeds(ciOk));
      const others = jobs.filter((j) => j !== ciOk).map((j) => j.id);
      for (const id of others) {
        if (!needs.has(id)) fail(CI_FILE, `ci-ok needs is missing ${id}`);
      }
      for (const id of needs) {
        if (!others.includes(id)) fail(CI_FILE, `ci-ok needs lists unknown job ${id}`);
      }

      // 4. the verdict comes from scripts/ci/ci-ok.jq
      const runsJq = extractRunCommands(ciOk.lines).some((cmd) =>
        cmd.split('\n').some((l) => /(^|[\s|;&(])jq\s(.*\s)?-f\s+['"]?scripts\/ci\/ci-ok\.jq['"]?(\s|$)/.test(l)),
      );
      if (!runsJq) fail(CI_FILE, `${CI_OK_ID} does not run jq with -f ${CI_OK_JQ}`);
      if (!fs.existsSync(path.join(root, CI_OK_JQ))) fail(CI_OK_JQ, 'does not exist');

      // 24. ci-ok runs this guard, outside the lint step it protects
      if (!runsExactly(ciOk, GUARD_RUN)) fail(CI_FILE, `${CI_OK_ID} has no step that runs exactly "${GUARD_RUN}" without an if:`);
    }

    // 23. the lint step runs and can't hide its failure
    if (!jobs.some((j) => j !== ciOk && runsExactly(j, LINT_RUN))) {
      fail(CI_FILE, `no job has a step that runs exactly "${LINT_RUN}" without an if:; the selftest in it watches the other checks`);
    }

    // 10. the docs-only skip set equals the heavy-job list in ci-ok.jq
    const docsOnlyJobs = jobs.filter((j) => (jobKey(j, 'if')?.value ?? '').includes(DOCS_ONLY_OUTPUT));
    for (const j of docsOnlyJobs) {
      if (!readNeeds(j).includes(CHANGES_ID)) {
        fail(CI_FILE, `job ${j.id} has the docs-only condition but does not need ${CHANGES_ID}`);
      }
    }
    const heavy = readJqHeavyList();
    if (heavy !== null) {
      const skipSet = docsOnlyJobs.map((j) => j.id).sort();
      const jqSet = [...new Set(heavy)].sort();
      if (skipSet.join(',') !== jqSet.join(',')) {
        fail(
          CI_FILE,
          `docs-only skip set differs from ${CI_OK_JQ} (jobs with the ${DOCS_ONLY_OUTPUT} condition: ${skipSet.join(', ') || 'none'}; IN(...) list: ${jqSet.join(', ') || 'none'})`,
        );
      }
    }

    // 16. every job has an explicit timeout
    checkTimeouts(CI_FILE, jobs);
  }

  // 20. no concurrency key, with or without an on: block
  // 21. no continue-on-error key
  // 22. no shell key
  ciLines.forEach((line, i) => {
    if (CONCURRENCY.test(line)) {
      fail(CI_FILE, `line ${i + 1} sets concurrency; GitHub would cancel or replace runs of the group, and production waits for a run on main that never finishes`);
    }
    if (CONTINUE_ON_ERROR.test(line)) {
      fail(CI_FILE, `line ${i + 1} sets continue-on-error; the failure would count as a success and never reach CI OK`);
    }
    if (SHELL.test(line)) {
      fail(CI_FILE, `line ${i + 1} sets shell; a shell of its own can report a failed step as a success`);
    }
  });

  // 8. push and pull_request triggers
  // 19. and no other trigger
  // 9. no workflow-level paths or paths-ignore filter
  const on = readOnBlock(ciLines);
  if (!on) {
    fail(CI_FILE, 'has no top-level on: block');
  } else {
    const triggers = readTriggers(on);
    for (const t of REQUIRED_TRIGGERS) {
      if (!triggers.includes(t)) fail(CI_FILE, `ci.yml has no ${t} trigger`);
    }
    for (const t of triggers) {
      if (!REQUIRED_TRIGGERS.includes(t)) fail(CI_FILE, `ci.yml has the trigger "${t}"; only push and pull_request may start it`);
    }
    for (const { line, index } of on) {
      const m = PATHS_FILTER.exec(line);
      if (m) fail(CI_FILE, `workflow-level paths filter in ${CI_FILE} (line ${index + 1} declares ${m[2]}:)`);
    }
  }
}

/** Every workflow under .github/workflows as { file, rel, lines, jobs }. */
function readWorkflows() {
  let files = [];
  try {
    files = fs
      .readdirSync(path.join(root, WORKFLOW_DIR))
      .filter((f) => /\.ya?ml$/.test(f))
      .sort();
  } catch {
    return [];
  }
  return files.flatMap((file) => {
    const rel = `${WORKFLOW_DIR}/${file}`;
    const lines = readLines(rel);
    if (lines === null) {
      fail(rel, 'cannot be read');
      return [];
    }
    const jobs = readJobs(lines, readRawLines(rel)) ?? [];
    // Fails closed (19.1 WR-02): "no jobs" would pass rules 5, 7 and 18 unread. Rule 2 says it for ci.yml.
    if (jobs.length === 0 && file !== 'ci.yml') fail(rel, 'has no jobs the guard can read under a top-level "jobs:" key');
    return [{ file, rel, lines, jobs }];
  });
}

for (const { file, rel, lines, jobs } of readWorkflows()) {
  for (const job of jobs) {
    const name = jobName(job) ?? '';
    // 5. CI OK is emitted by ci.yml only
    if (file !== 'ci.yml' && name.includes(CI_OK_NAME)) fail(rel, `a job named CI OK outside ci.yml: ${rel} (job ${job.id})`);
    // 18. no expression job name, in ci.yml either
    if (name.includes('${{')) fail(rel, `expression job name: ${rel} (job ${job.id})`);
  }

  // 6. no checks: write or statuses: write, directly or through write-all
  // 11. no pull_request_target
  lines.forEach((line, i) => {
    for (const [scope, pattern] of REPORTING_SCOPES) {
      if (pattern.test(line)) fail(rel, `line ${i + 1} grants ${scope}: write`);
    }
    if (WRITE_ALL.test(line)) fail(rel, `line ${i + 1} grants checks: write (permissions: write-all)`);
    if (PULL_REQUEST_TARGET.test(line)) {
      fail(rel, `line ${i + 1} uses pull_request_target; no workflow may, because it runs with the base repository's token on pull requests from anyone`);
    }
  });

  // 7. an explicit token scope for every job
  if (!lines.some((l) => /^permissions\s*:/.test(l))) {
    for (const job of jobs) {
      if (!jobKey(job, 'permissions')) {
        fail(rel, `job ${job.id} has no permissions block and the workflow sets none (the default token may grant checks: write)`);
      }
    }
  }
}

if (failures.length > 0) {
  for (const f of failures) console.error(`ci-gate: FAIL ${f}`);
  console.error(`ci-gate: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log('ci-gate: OK');
