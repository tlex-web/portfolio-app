#!/usr/bin/env node

/**
 * Guard self-test: proves every guard in scripts/guards/ can fail
 *
 * Each case spawns `node <guard> ...args` against a fixture under
 * scripts/guards/__selftest__/ and compares the exit code (and, where
 * given, required output fragments) with what the case expects. A guard
 * that cannot fail on a bad fixture is not a guard.
 *
 * Case shape: { name, guard, args, expectExit, expectOutput?, input?, cwd?, nodeArgs?, setup?, check? }
 *   or { name, fn } for pure helpers (fn returns, or resolves to, an error string or null; no spawn)
 *   - input: optional, piped to the guard's stdin
 *   - nodeArgs: optional, node flags placed before the guard path
 *   - cwd: optional, working directory of the spawn (defaults to this process's cwd)
 *   - setup(): optional, runs before the spawn and may return extra args
 *   - check(output): optional, runs after the spawn with its combined stdout+stderr; returns an error string or null
 *
 * Usage:
 *   node scripts/guards/selftest.mjs [--only <text>]
 *   (Runs from `npm run lint` via `npm run guard:selftest`, always without --only)
 *
 *   --only  run only the cases whose name starts with <text>, for example
 *           "client-js:"; the last line names the filter
 *
 * Exit code 1 if any case's result differs from its expectation, or if no case
 * matches --only.
 */

import { spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import crypto from 'crypto';
import { createRequire } from 'module';
import proj4 from 'proj4';
import sharp from 'sharp';
import { evaluate, missingLine, rememberSkipped, runsOf } from '../ci/check-visual-run.mjs';
import { evaluateSnapshotChanges, snapshotDiffArgs } from '../ci/check-snapshot-commit.mjs';
import { DOCS_ONLY_FILES, classify } from '../ci/classify-changes.mjs';
import { evaluate as evaluateClientJs, walk as walkClientJs } from '../ci/check-client-js.mjs';
import {
  MAX_EXCEPTION_DAYS,
  evaluate as evaluateAudit,
  main as runAuditGate,
  readReport,
  unexplained,
} from '../ci/audit-gate.mjs';
import { boxes, checkMp4 } from './lib/mp4-boxes.mjs';
import { extractRunBlock, runStep } from './lib/workflow-shell.mjs';
import { LEGACY_DEAD_FILES, assertNoImporters, isLegacyDeadFile } from './lib/legacy-dead-files.mjs';
import { extentProblem, extentText, parseArgs as parsePlateArgs } from '../terrain/plate-args.mjs';
import { finalError, reasonOf, withRetry } from '../terrain/fetch-retry.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..', '..');
const fixtures = path.join(here, '__selftest__');
const PARITY = path.join(here, 'check-install-parity.mjs');
const TEST_COUNT = path.join(here, 'test-count.mjs');
const ESLINT = path.join(repoRoot, 'node_modules', 'eslint', 'bin', 'eslint.js');
const SAME_CLASSNAMES = path.join(here, 'same-classnames.mjs');
const SNAPSHOT_COMMIT = path.join(repoRoot, 'scripts', 'ci', 'check-snapshot-commit.mjs');
const PALETTE = path.join(here, 'check-palette.mjs');
const CONTRAST = path.join(here, 'check-contrast.mjs');
const IDENTITY = path.join(here, 'check-identity.mjs');
const SERVED = path.join(here, 'check-served-images.mjs');
// GUARD_SELFTEST_CI_GATE points the ci-gate cases at a mutated copy of the guard, to prove they can fail (GUARD-12).
const CI_GATE = process.env.GUARD_SELFTEST_CI_GATE ?? path.join(here, 'check-ci-gate.mjs');
const CLIENT_JS = path.join(repoRoot, 'scripts', 'ci', 'check-client-js.mjs');
const AUDIT_GATE = path.join(repoRoot, 'scripts', 'ci', 'audit-gate.mjs');
const cig = (name) => path.join(fixtures, 'ci-gate', name);
const con = (name) => path.join(fixtures, 'contrast', name);
const idf = (name) => path.join(fixtures, 'identity', name);
const si = (name) => path.join(fixtures, 'served-images', name);
/** The clean 0.2 s fixture clip (see served-images/good-mp4/README.md). */
const goodMp4 = () => fs.readFileSync(path.join(si('good-mp4'), 'public', 'media', 'coin-flip-toss.d423c62633.mp4'));
/*
 * Telemetry-track MP4 fixtures (generated, synthetic; DATA-15, D-23): each clip
 * is the committed good-mp4 clip with one extra `trak` spliced into its `moov`
 * after the video track, built in memory by a Node `Buffer.concat` (no ffmpeg).
 * The extra track is trak{tkhd, mdia{mdhd, hdlr(<handler>), minf{nmhd,
 * stbl{stsd{<entry>}}}}} with zero timestamps and zero-filled payloads: no camera
 * data, no GPS, no device tags, never a real drone or camera file. A clip is a
 * pure function of the committed clip's bytes, so every run builds the same
 * bytes (a determinism case pins them). Write spliced clips only into temp
 * roots; never write one into scripts/guards/__selftest__/ or commit one,
 * because a real telemetry track carries take-off GPS that git history cannot
 * forget. The walker reads only the hdlr handler; the stsd entry (djmd, dbgi,
 * gpmd, tx3g) mirrors what a DJI or GoPro file holds. Stale stco offsets after
 * the splice do not matter to the walker.
 *
 * djiShapedMp4 (19 D-24) puts everything a whole drone recording carries into one
 * clip: the telemetry, debug and timecode tracks, the preview image as a second
 * video track, a position box and a trailing uuid box. It is synthetic too: built
 * from the same committed clip on every run, every added payload zeros, written only
 * into temp roots and never made from a real recording.
 */
const box = (type, ...payload) => {
  const body = Buffer.concat(payload);
  const header = Buffer.alloc(8);
  header.writeUInt32BE(8 + body.length);
  header.write(type, 4, 'latin1');
  return Buffer.concat([header, body]);
};
/** A FullBox version byte and 24-bit flags. */
const full = (version, flags = 0) => Buffer.from([version, (flags >> 16) & 255, (flags >> 8) & 255, flags & 255]);
const zeros = (n) => Buffer.alloc(n);
/** One non-video track: `handler` in its hdlr (meta, sbtl, text) and one `entry` sample description. */
function trak(handler, entry) {
  const tkhd = box('tkhd', full(0, 3), zeros(80));
  const mdhd = box('mdhd', full(0), zeros(20));
  const hdlr = box('hdlr', full(0), zeros(4), Buffer.from(handler, 'latin1'), zeros(12), Buffer.from('\0'));
  const stsd = box('stsd', full(0), Buffer.from([0, 0, 0, 1]), box(entry, zeros(8)));
  return box('trak', tkhd, box('mdia', mdhd, hdlr, box('minf', box('nmhd', full(0)), box('stbl', stsd))));
}
/** `buf` with track `t` inserted after its first trak and its moov size grown to match. */
function withTrack(buf, t) {
  const all = boxes(buf);
  const moov = all.find((b) => b.type === 'moov');
  const first = all.find((b) => b.type === 'trak');
  const at = first.offset + first.size;
  const out = Buffer.concat([buf.subarray(0, at), t, buf.subarray(at)]);
  out.writeUInt32BE(moov.size + t.length, moov.offset);
  return out;
}
/** A synthetic clip shaped like a whole DJI recording; its tracks read vide, meta, meta, tmcd, vide. */
function djiShapedMp4() {
  // withTrack inserts right after the first track, so the tracks go in last to first.
  const tracks = [trak('vide', 'jpeg'), trak('tmcd', 'tmcd'), trak('meta', 'dbgi'), trak('meta', 'djmd')];
  const buf = tracks.reduce((clip, t) => withTrack(clip, t), goodMp4());
  const moov = boxes(buf).find((b) => b.type === 'moov');
  const end = moov.offset + moov.size;
  const udta = box('udta', box('©xyz', zeros(24)));
  const out = Buffer.concat([buf.subarray(0, end), udta, buf.subarray(end), box('uuid', zeros(32))]);
  out.writeUInt32BE(moov.size + udta.length, moov.offset);
  return out;
}
/** The clean fixture clip padded to exactly `size` bytes with a zero-filled free box. */
function paddedMp4(size) {
  const good = goodMp4();
  const out = Buffer.concat([good, box('free', zeros(size - good.length - 8))]);
  if (out.length !== size) throw new Error(`paddedMp4: ${out.length} B, expected ${size} B`);
  return out;
}
/** The five D-23 telemetry-track kinds: clip name, hdlr handler, stsd entry. */
const TELEMETRY_TRACKS = [
  { name: 'DJI_0001.MP4', handler: 'meta', entry: 'djmd', kind: 'DJI djmd telemetry' },
  { name: 'DJI_0002.MP4', handler: 'meta', entry: 'dbgi', kind: 'DJI dbgi debug' },
  { name: 'GX010001.MP4', handler: 'meta', entry: 'gpmd', kind: 'GoPro gpmd telemetry' },
  { name: 'DJI_0003.MP4', handler: 'sbtl', entry: 'tx3g', kind: 'subtitle (sbtl)' },
  { name: 'DJI_0004.MP4', handler: 'text', entry: 'tx3g', kind: 'text' },
];
const TRACK_MESSAGE = (handler) => `tracks: vide,${handler} (need exactly one video track: no audio, telemetry or subtitle track)`;
const tc = (...parts) => path.join(fixtures, 'test-count', ...parts);
const pal = (...parts) => path.join(fixtures, 'palette', ...parts);
const sc = (...parts) => path.join(fixtures, 'same-classnames', ...parts);
const tap = process.argv.includes('--tap');
const onlyAt = process.argv.indexOf('--only');
/** The --only text, or null for every case. */
const only = onlyAt === -1 ? null : process.argv[onlyAt + 1];
if (only === undefined || only === '' || only?.startsWith('--')) {
  console.error('selftest: --only needs a value');
  process.exit(1);
}

// scripts/ci/ci-ok.jq: the CI OK verdict over toJSON(needs) (GUARD-07, GUARD-08)
const CI_OK_JQ = path.join(repoRoot, 'scripts', 'ci', 'ci-ok.jq');
const CI_JOBS = ['lint-and-typecheck', 'unit-tests', 'build-and-smoke', 'dependency-review', 'security-audit'];
/** The jobs a docs-only diff skips (D-08); dependency-review is not one of them. */
const HEAVY_JOBS = CI_JOBS.filter((id) => id !== 'dependency-review');
/**
 * A `needs` object for ci.yml: the `changes` job (result "success", output
 * docs_only `docsOnly`; null gives it no outputs, as a failed job has) plus
 * the five jobs, every result "success" unless overridden. An override
 * `changes: null` leaves the `changes` entry out. One for an unknown id throws,
 * because it would change nothing and the case would test "all success".
 */
const needsOf = (overrides = {}, docsOnly = 'false') => {
  const unknown = Object.keys(overrides).filter((id) => id !== 'changes' && !CI_JOBS.includes(id));
  if (unknown.length > 0) throw new Error(`needsOf: no ci.yml job with the id ${unknown.join(', ')}`);
  const needs = {};
  if (overrides.changes !== null) {
    needs.changes = { result: overrides.changes ?? 'success', outputs: docsOnly === null ? {} : { docs_only: docsOnly } };
  }
  for (const id of CI_JOBS) needs[id] = { result: overrides[id] ?? 'success', outputs: {} };
  return needs;
};
/** Every heavy job with the same result, for spreading into needsOf overrides. */
const allHeavy = (result) => Object.fromEntries(HEAVY_JOBS.map((id) => [id, result]));
/** Runs `jq -e --arg event <event> -f ci-ok.jq` on `needs`; null when the exit status is `expectExit`. */
function ciOkCase(event, needs, expectExit) {
  const r = spawnSync('jq', ['-e', '--arg', 'event', event, '-f', CI_OK_JQ], {
    encoding: 'utf-8',
    input: JSON.stringify(needs),
  });
  if (r.error) return `jq could not run (${r.error.code ?? r.error.message}); install jq 1.6+ for the CI OK cases`;
  if (r.status === expectExit) return null;
  return `jq exited ${r.status}, expected ${expectExit} (stdout ${JSON.stringify(r.stdout.trim())}, stderr ${JSON.stringify(r.stderr.trim())})`;
}

// check-visual-run.mjs: CI API responses captured as fixtures (no network here)
const vr = (name) => JSON.parse(fs.readFileSync(path.join(fixtures, 'visual-run', name), 'utf-8'));
const VISUAL_JOB = { workflow: 'full-suite.yml', job: 'Visual Regression' };
const runs = vr('runs.json').workflow_runs;
const runsCompleted = runs.map((r) => (r.id === 102 ? { ...r, status: 'completed', conclusion: 'success' } : r));
/** Run 201 ran everything; the newer run 202 of the same commit ran one part and skipped the visual job. */
const runsPartial = vr('runs-partial.json').workflow_runs;
/** A `jobsOf` that answers from `files` (run id to jobs fixture) and notes in `asked` which runs it was asked about. */
const jobsFrom = (files, asked = []) => async (run) => {
  asked.push(run.id);
  if (!(run.id in files)) throw new Error(`asked about run ${run.id}, which has no jobs here`);
  return files[run.id] === null ? [] : vr(files[run.id]).jobs;
};
/** evaluate() on `list`: null when the outcome, the deciding run and the runs it asked about are as expected. */
async function visualCase(list, files, outcome, runId, askedIds) {
  const asked = [];
  const result = await evaluate(list, jobsFrom(files, asked), VISUAL_JOB);
  return (
    expectEqual('outcome', result.outcome, outcome) ??
    expectEqual('run id', result.run?.id ?? null, runId) ??
    expectEqual('runs asked about', asked.join(','), askedIds.join(','))
  );
}
/** Returns null when `actual` equals `expected`, else an error string. */
const expectEqual = (label, actual, expected) =>
  actual === expected ? null : `${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`;

// check-contrast.mjs on a real stylesheet (07 IN-06): the table order and each pair
// against its own threshold, never pinned ratios, so retuning a token that still
// passes cannot break lint. Exact ratios stay in the fixture cases.
const CONTRAST_SURFACES = ['surface', 'surface-raised', 'surface-overlay'];
const contrastPairs = (fgs, bgs) => fgs.flatMap((fg) => bgs.map((bg) => `${fg}/${bg}`));
/** The GUARD-05 pair labels in table order (07-, 08-, 10- and 11-UI-SPEC "Color"). */
const CONTRAST_ORDER = [
  ...contrastPairs(['ink', 'ink-muted'], [...CONTRAST_SURFACES, 'gallery']),
  ...contrastPairs(['accent', 'danger', 'caution', 'success'], CONTRAST_SURFACES),
  ...contrastPairs(['ink-inverse'], ['accent', 'accent-hover']),
  ...contrastPairs(['focus', 'line-strong'], CONTRAST_SURFACES),
  ...contrastPairs(['ink-inverse'], ['accent-strong']),
  ...contrastPairs(['accent-strong'], CONTRAST_SURFACES),
  ...contrastPairs(['accent'], ['gallery']),
  ...contrastPairs(['gallery'], ['ink']),
  ...contrastPairs(['focus', 'line-strong'], ['gallery']),
  ...contrastPairs(['ink-inverse'], ['ink']),
  ...contrastPairs(['trail-mountain', 'trail-alpine'], ['trail-blaze']),
  ...contrastPairs(['trail-mountain', 'trail-alpine'], CONTRAST_SURFACES),
  ...contrastPairs(['trail-blaze', 'trail-yellow'], ['surface-raised']),
];
// The table prints ratios to 2 dp; the guard compares raw floats, so a pair that
// passes at 4.4996 prints 4.50. Half a display step absorbs that rounding.
const CONTRAST_TOLERANCE = 0.005;
/** Runs the contrast guard on `css`; returns null when it passes every pair in table order, else an error string. */
function contrastTableCheck(css) {
  const result = spawnSync(process.execPath, [CONTRAST, '--css', css], { encoding: 'utf-8' });
  const out = `${result.stdout ?? ''}${result.stderr ?? ''}`.replace(/\r\n/g, '\n');
  const problems = [];
  if (result.status !== 0) problems.push(`expected exit 0, got ${result.status}`);
  if (!out.includes(`contrast: OK (${CONTRAST_ORDER.length} pairs)`)) problems.push(`output lacks: contrast: OK (${CONTRAST_ORDER.length} pairs)`);
  const rows = [...out.matchAll(/^(\S+\/\S+) (\S+) (\S+) (PASS|FAIL)$/gm)].map(([, label, ratio, min, verdict]) => ({ label, ratio: Number(ratio), min: Number(min), verdict }));
  const order = rows.map((r) => r.label).join(', ');
  if (order !== CONTRAST_ORDER.join(', ')) problems.push(`table order differs: got ${order}`);
  for (const r of rows) {
    if (r.verdict !== 'PASS' || !(r.ratio >= r.min - CONTRAST_TOLERANCE)) problems.push(`${r.label} ${r.ratio} is below ${r.min}:1 (${r.verdict})`);
  }
  return problems.length === 0 ? null : problems.join('; ');
}

// scripts/ci/classify-changes.mjs: the docs-only verdict of the `changes` job (D-08, D-09)
const CLASSIFY = path.join(repoRoot, 'scripts', 'ci', 'classify-changes.mjs');
/** classify(paths, opts).docsOnly must equal `expected` and come with a non-empty reason. */
function classifyCase(paths, opts, expected) {
  const result = classify(paths, opts);
  const label = `classify(${JSON.stringify(paths)}${opts ? `, ${JSON.stringify(opts)}` : ''})`;
  if (typeof result?.reason !== 'string' || result.reason === '') return `${label} gave no reason: ${JSON.stringify(result)}`;
  return expectEqual(`${label}.docsOnly`, result.docsOnly, expected);
}

// app/globals.css vs DOCS_ONLY_FILES (13 WR-02): a diff of only those files skips the build,
// so none may be a Tailwind source. The scan is Tailwind's own, set up the way
// @tailwindcss/postcss sets it up (its automatic root, **/* at the directory next build runs in,
// plus the stylesheet's compiled @source entries), with the plugin's own node and oxide packages.
const GLOBALS_CSS = path.join(repoRoot, 'app', 'globals.css');
const tailwindRequire = createRequire(createRequire(import.meta.url).resolve('@tailwindcss/postcss'));
/** The repo-relative files Tailwind's scanner reads for `css`, compiled as app/globals.css. */
async function tailwindSourceFiles(css) {
  const { compile } = tailwindRequire('@tailwindcss/node');
  const { Scanner } = tailwindRequire('@tailwindcss/oxide');
  const compiler = await compile(css, { base: path.dirname(GLOBALS_CSS), onDependency: () => {} });
  const root =
    compiler.root === 'none' ? [] : compiler.root === null ? [{ base: repoRoot, pattern: '**/*', negated: false }] : [{ ...compiler.root, negated: false }];
  const scanner = new Scanner({ sources: [...root, ...compiler.sources] });
  scanner.scan();
  return scanner.files.map((f) => path.relative(repoRoot, f).split(path.sep).join('/'));
}
/** The DOCS_ONLY_FILES entries Tailwind reads for `css`, or an error string when the scan reads no app/ source at all. */
async function docsOnlyTailwindSources(css) {
  const files = await tailwindSourceFiles(css);
  if (!files.includes('app/layout.tsx')) return { error: `the scan read ${files.length} files but not app/layout.tsx, so it proves nothing` };
  return { scanned: DOCS_ONLY_FILES.filter((f) => files.includes(f)) };
}

// Workflow shell: the `changes` job's run blocks of the real ci.yml, run under a stub gh (GUARD-08, 13-VALIDATION G2; the title step: D-25).
// GUARD_SELFTEST_WORKFLOW_DIR points the cases (and the ci-gate cases on full-suite.yml) at mutated copies, to prove they can fail.
const WORKFLOW_DIR = process.env.GUARD_SELFTEST_WORKFLOW_DIR ?? path.join(repoRoot, '.github', 'workflows');
const CI_YML = path.join(WORKFLOW_DIR, 'ci.yml');
const classifyBlock = () => extractRunBlock(CI_YML, { name: 'Classify the diff' });
const REPO_SLUG = 'octo/site';
const HEAD_SHA = '1234567890abcdef1234567890abcdef12345678';
const BASE_SHA = 'abcdef1234567890abcdef1234567890abcdef12';
/** What the classify step gets on a pull request. */
const PULL_REQUEST_ENV = { GH_TOKEN: 'dummy', REPO: REPO_SLUG, EVENT: 'pull_request', REF: 'refs/pull/41/merge', BASE: BASE_SHA, HEAD: HEAD_SHA };
const tail = (r) => `(exit ${r.status}; stdout ${JSON.stringify(r.stdout.trim())}; stderr ${JSON.stringify(r.stderr.trim())}; calls ${JSON.stringify(r.calls)})`;
/** `${problemsOf(problems)} ${tail(r)}` when there are problems, else null. */
const withTail = (problems, r) => (problems.length === 0 ? null : `${problems.join('; ')} ${tail(r)}`);

/** First non-null result of fn over each item (stops at the first problem). */
const firstProblem = (items, fn) => {
  for (const item of items) {
    const error = fn(item);
    if (error) return error;
  }
  return null;
};

/**
 * The classify step with a canned compare body (and, when given, a separate one for a
 * compare against main); null when it exits 0 with GITHUB_OUTPUT exactly docs_only=<expected>
 * (and, when given, with exactly the gh calls `calls` and the stdout `log`).
 */
function changesCase(compare, expected, { env = {}, calls, compareMain, log } = {}) {
  const r = runStep(classifyBlock(), {
    cwd: repoRoot,
    compare,
    compareMain,
    env: { ...PULL_REQUEST_ENV, ...env },
  });
  const problems = [];
  if (r.status !== 0) problems.push(`expected exit 0, got ${r.status}`);
  if (r.output !== `docs_only=${expected}\n`) problems.push(`GITHUB_OUTPUT is ${JSON.stringify(r.output)}, expected docs_only=${expected}`);
  if (calls && JSON.stringify(r.calls) !== JSON.stringify(calls)) problems.push(`gh calls ${JSON.stringify(r.calls)}, expected ${JSON.stringify(calls)}`);
  if (log !== undefined && r.stdout.replace(/\r/g, '') !== log) problems.push(`stdout is not ${JSON.stringify(log)}`);
  return withTail(problems, r);
}
const filesOf = (...names) => ({ files: names.map((filename) => (typeof filename === 'string' ? { filename } : filename)) });
const manyDocs = (n) => filesOf(...Array.from({ length: n }, (_, i) => `.planning/phases/note-${i}.md`));

const titleBlock = () => extractRunBlock(CI_YML, { name: 'No skip marker in the pull request title' });
/** The one line the title step prints for a title with a marker, whatever the title says. */
const TITLE_ERROR =
  '::error::The pull request title holds a GitHub skip marker. The merge commit would carry it, so main would start no CI and production would wait. Edit the title and re-run this workflow.\n';
/**
 * The title step on a pull request body; null when it reads that pull request once and either exits 0
 * without a word (`blocked` false) or fails with exactly TITLE_ERROR. Comparing the whole output
 * proves that no part of a title is printed.
 */
function titleCase(pull, blocked) {
  const r = runStep(titleBlock(), { pull, env: { GH_TOKEN: 'dummy', REPO: REPO_SLUG, PR: '41' } });
  const problems = [];
  if (blocked ? r.status === 0 : r.status !== 0) problems.push(`expected ${blocked ? 'a failure' : 'exit 0'}, got ${r.status}`);
  if (r.stdout.replace(/\r/g, '') !== (blocked ? TITLE_ERROR : '')) problems.push(blocked ? 'stdout is not the one error line' : 'stdout is not empty');
  if (r.stderr !== '') problems.push('stderr is not empty');
  if (JSON.stringify(r.calls) !== JSON.stringify([`gh api repos/${REPO_SLUG}/pulls/41`])) problems.push('expected one call for the pull request');
  return withTail(problems, r);
}
/** titleCase over several titles, naming the first one that fails. */
const titlesCase = (titles, blocked) =>
  firstProblem(titles, (title) => {
    const error = titleCase({ title }, blocked);
    return error && `title ${JSON.stringify(title)}: ${error}`;
  });
/** What GitHub reads as "start no run" (docs: Skipping workflow runs). */
const SKIP_MARKERS = ['[skip ci]', '[ci skip]', '[no ci]', '[skip actions]', '[actions skip]', 'skip-checks:true', 'skip-checks: true'];

const WORKFLOW_SHELL_CASES = [
  // changes / Classify the diff (G2)
  {
    name: 'workflow-shell changes: a pull_request compares its base with HEAD',
    fn: () => changesCase(filesOf('README.md'), 'true', { calls: [`gh api repos/${REPO_SLUG}/compare/${BASE_SHA}...${HEAD_SHA}`] }),
  },
  {
    name: 'workflow-shell changes: a push to a branch other than main compares main...HEAD, not the previous tip (13 WR-01)',
    fn: () =>
      firstProblem(['refs/heads/ci/13-proof-docs', 'refs/heads/develop', 'refs/heads/feature/main'], (ref) => {
        const error = changesCase(filesOf('README.md'), 'true', {
          env: { EVENT: 'push', REF: ref, BASE: BASE_SHA },
          calls: [`gh api repos/${REPO_SLUG}/compare/main...${HEAD_SHA}`],
        });
        return error && `ref ${ref}: ${error}`;
      }),
  },
  {
    name: 'workflow-shell changes: a docs-only push on top of an untested code push to a ci/ branch runs the full CI (13 WR-01)',
    fn: () =>
      changesCase(filesOf('README.md'), 'false', {
        env: { EVENT: 'push', REF: 'refs/heads/ci/13-proof-docs', BASE: BASE_SHA },
        compareMain: filesOf('lib/site.ts', 'README.md'),
      }),
  },
  {
    // Vercel releases what a green CI OK on main covers, so no push there may skip the checks.
    name: 'workflow-shell changes: a docs-only push to main runs every check, says so and makes no compare call (21 CR-01)',
    fn: () =>
      changesCase(filesOf('.planning/STATE.md'), 'false', {
        env: { EVENT: 'push', REF: 'refs/heads/main', BASE: BASE_SHA },
        calls: [],
        log: 'A push to main runs all checks.\n',
      }),
  },
  {
    name: 'workflow-shell changes: a push to main with code, or without a base commit, runs every check without a compare call (21 CR-01)',
    fn: () =>
      firstProblem([BASE_SHA, '0'.repeat(40), ''], (base) => {
        const error = changesCase(filesOf('lib/site.ts'), 'false', { env: { EVENT: 'push', REF: 'refs/heads/main', BASE: base }, calls: [] });
        return error && `base ${JSON.stringify(base)}: ${error}`;
      }),
  },
  {
    name: 'workflow-shell changes: a docs-only pull request still takes the fast path (21 CR-01)',
    fn: () =>
      changesCase(filesOf('.planning/STATE.md'), 'true', { calls: [`gh api repos/${REPO_SLUG}/compare/${BASE_SHA}...${HEAD_SHA}`] }),
  },
  {
    name: 'workflow-shell changes: a docs-only push to a ci/ branch still takes the fast path (21 CR-01)',
    fn: () =>
      changesCase(filesOf('lib/site.ts'), 'true', {
        env: { EVENT: 'push', REF: 'refs/heads/ci/21-proof-docs', BASE: BASE_SHA },
        compareMain: filesOf('.planning/STATE.md'),
        calls: [`gh api repos/${REPO_SLUG}/compare/main...${HEAD_SHA}`],
      }),
  },
  {
    name: 'workflow-shell changes: a new-branch push (all-zero or empty before) still runs the full CI with no gh call',
    fn: () =>
      changesCase(filesOf('README.md'), 'false', { env: { EVENT: 'push', REF: 'refs/heads/ci/13-new', BASE: '0'.repeat(40) }, calls: [] }) ??
      changesCase(filesOf('README.md'), 'false', { env: { EVENT: 'push', REF: 'refs/heads/ci/13-new', BASE: '' }, calls: [] }),
  },
  {
    name: 'workflow-shell changes: an empty BASE gives docs_only=false, exit 0 and no gh call',
    fn: () => changesCase(filesOf('README.md'), 'false', { env: { BASE: '' }, calls: [] }),
  },
  {
    name: 'workflow-shell changes: an all-zero BASE (a new branch) gives docs_only=false, exit 0 and no gh call',
    fn: () => changesCase(filesOf('README.md'), 'false', { env: { BASE: '0'.repeat(40) }, calls: [] }),
  },
  {
    name: 'workflow-shell changes: a failing compare call gives docs_only=false, exit 0 and the ::warning:: line',
    fn: () => {
      const r = runStep(classifyBlock(), { cwd: repoRoot, env: { ...PULL_REQUEST_ENV, STUB_COMPARE_FAIL: '1' } });
      const problems = [];
      if (r.status !== 0) problems.push(`expected exit 0, got ${r.status}`);
      if (r.output !== 'docs_only=false\n') problems.push(`GITHUB_OUTPUT is ${JSON.stringify(r.output)}`);
      if (!r.stdout.includes(`::warning::The compare call for ${BASE_SHA}...${HEAD_SHA} failed; running the full CI.`)) problems.push('no ::warning:: line');
      return withTail(problems, r);
    },
  },
  {
    name: 'workflow-shell changes: only docs files give docs_only=true',
    fn: () => changesCase(filesOf('.planning/phases/13-x/13-01-PLAN.md', 'README.md', 'scripts/README.md', 'AGENTS.md'), 'true'),
  },
  {
    name: 'workflow-shell changes: a code file among docs files gives docs_only=false',
    fn: () => changesCase(filesOf('README.md', 'lib/site.ts'), 'false') ?? changesCase(filesOf('docs/README.md'), 'false'),
  },
  {
    name: 'workflow-shell changes: 300 files pass --truncated and give docs_only=false, while 299 docs files stay docs-only',
    fn: () => changesCase(manyDocs(300), 'false') ?? changesCase(manyDocs(299), 'true'),
  },
  {
    name: 'workflow-shell changes: a rename from lib/ into .planning/ gives docs_only=false (the old name counts)',
    fn: () =>
      changesCase(filesOf({ filename: '.planning/notes/x.ts', previous_filename: 'lib/x.ts', status: 'renamed' }), 'false') ??
      changesCase(filesOf({ filename: '.planning/notes/y.md', previous_filename: '.planning/old/y.md', status: 'renamed' }), 'true'),
  },
  {
    name: 'workflow-shell changes: a file name containing a line break gives docs_only=false',
    fn: () => changesCase(filesOf('.planning/a\nb.md'), 'false') ?? changesCase(filesOf('.planning/a\rb.md'), 'false') ?? changesCase(filesOf('.planning/ab.md'), 'true'),
  },
  {
    name: 'workflow-shell changes: a compare body with no files key gives docs_only=false',
    fn: () => changesCase({ status: 'identical' }, 'false'),
  },
  // changes / No skip marker in the pull request title (D-25)
  ...SKIP_MARKERS.map((marker) => ({
    name: `workflow-shell changes: a pull request title with ${marker} fails, in any letter case and place`,
    fn: () => titlesCase([marker, `Fix the map ${marker}`, `${marker.toUpperCase()} Fix the map`], true),
  })),
  {
    name: 'workflow-shell changes: a pull request title that only talks about skipping passes without output',
    fn: () => titlesCase(['Skip CI for docs', 'Explain the ci skip marker', '[ci] skip a flaky test', 'Fix [skip] ci', 'skip-checks: false', 'Fix the map'], false),
  },
  {
    name: 'workflow-shell changes: a pull request title with shell code or a workflow command is judged by its marker alone, runs nothing and is not printed',
    fn: () => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-selftest-'));
      try {
        const ran = path.join(dir, 'ran');
        const touch = `touch ${ran.split(path.sep).join('/')}`;
        const titles = [`$(${touch})`, `\`${touch}\``, `"; ${touch}; "`, `'; ${touch}; '`, `x\\"$(${touch})`, '::error::pwned', '::add-mask::map', '-e $HOME *'];
        return (
          titlesCase(titles, false) ??
          titlesCase(
            titles.map((title) => `${title} [skip ci]`),
            true,
          ) ??
          (fs.existsSync(ran) ? 'a title was run as shell code' : null)
        );
      } finally {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    },
  },
  {
    name: 'workflow-shell changes: a failing pull request call fails the title step after one call',
    fn: () => {
      const r = runStep(titleBlock(), { env: { GH_TOKEN: 'dummy', REPO: REPO_SLUG, PR: '41', STUB_PULL_FAIL: '1' } });
      const problems = [];
      if (r.status === 0) problems.push('expected a failure, got exit 0');
      if (r.stdout !== '') problems.push('stdout is not empty');
      if (JSON.stringify(r.calls) !== JSON.stringify([`gh api repos/${REPO_SLUG}/pulls/41`])) problems.push('expected one call for the pull request');
      return withTail(problems, r);
    },
  },
  {
    name: 'workflow-shell changes: an answer without a title fails the title step instead of passing unread',
    fn: () => {
      const r = runStep(titleBlock(), { pull: { number: 41 }, env: { GH_TOKEN: 'dummy', REPO: REPO_SLUG, PR: '41' } });
      return r.status === 0 ? `expected a failure, got exit 0 ${tail(r)}` : null;
    },
  },
  {
    name: 'workflow-shell changes: the title step holds no expression in its shell text',
    fn: () => (titleBlock().includes('${{') ? 'an expression stands in the run block, so its value would be read as shell code' : null),
  },
];

// check-snapshot-commit.mjs: in-memory `git show --name-status` entries
const SNAP = 'e2e/visual/routes.spec.ts-snapshots';
const snap = (status, rel) => ({ status, path: `${SNAP}/${rel}` });
/** Runs the rule check and compares ok plus the required violation fragments. */
function snapshotCase(entries, opts, expectOk, fragments = []) {
  const result = evaluateSnapshotChanges(entries, opts);
  const problems = [];
  if (result.ok !== expectOk) problems.push(`expected ok=${expectOk}, got ok=${result.ok}`);
  for (const fragment of fragments) {
    if (!result.violations.some((v) => v.includes(fragment))) problems.push(`no violation mentions: ${fragment}`);
  }
  return problems.length ? `${problems.join('; ')} (violations: ${JSON.stringify(result.violations)})` : null;
}

/** Copies a fixture baseline into a fresh temp dir so --update cases never touch the fixture. */
function tempBaseline(fixtureName) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-selftest-'));
  const file = path.join(dir, 'baseline.json');
  fs.copyFileSync(tc(fixtureName), file);
  return file;
}
/**
 * Writes `content` (a text as it is, anything else as JSON) into a fresh temp dir:
 * the smoke lists and listings of the test-count cases that need no committed fixture.
 */
function tempTestCountFile(content) {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'guard-selftest-')), 'input.json');
  fs.writeFileSync(file, typeof content === 'string' ? content : JSON.stringify(content, null, 2) + '\n');
  testCountTempFiles.push(file);
  return file;
}
const testCountTempFiles = [];
/** The keys of the committed good smoke list. */
const goodSmoke = () => JSON.parse(fs.readFileSync(tc('smoke-good.json'), 'utf-8'));
/** The 25-test listing without the project `name`. */
function listWithoutProject(name) {
  const list = JSON.parse(fs.readFileSync(tc('list-25.json'), 'utf-8'));
  let removed = 0;
  (function walk(suite) {
    for (const child of suite.suites ?? []) walk(child);
    for (const spec of suite.specs ?? []) {
      const kept = spec.tests.filter((t) => t.projectName !== name);
      removed += spec.tests.length - kept.length;
      spec.tests = kept;
    }
  })(list);
  if (removed === 0) throw new Error(`listWithoutProject: no test runs in ${name}`);
  return list;
}
/**
 * One case for the smoke-list or the orphan check: 66 Jest and 25 e2e tests at the
 * baseline of 91, so nothing else can fail. `fails` holds one text per expected
 * FAIL line; an empty list means the run passes.
 */
function smokeCase(name, { list = 'list-25.json', smoke = goodSmoke, fails }) {
  return {
    name: `test-count: ${name}`,
    guard: TEST_COUNT,
    args: ['--jest', tc('jest-66.json'), '--baseline', tc('baseline-91.json'), '--root', tc('clean')],
    setup: () => [
      '--list',
      typeof list === 'function' ? tempTestCountFile(list()) : tc(list),
      '--smoke',
      tempTestCountFile(smoke()),
    ],
    expectExit: fails.length > 0 ? 1 : 0,
    expectOutput: ['test-count: jest 66 + e2e 25 = 91 (baseline 91)', ...fails, ...(fails.length > 0 ? [] : ['test-count: OK'])],
    check: (output) => {
      const lines = output.split(/\r?\n/).filter((line) => line.startsWith('test-count: FAIL')).length;
      return lines === fails.length ? null : `expected ${fails.length} FAIL line(s), got ${lines}`;
    },
  };
}
const NOT_IN_SMOKE = (key) => `"${key}" does not run in the smoke project`;
const ORPHAN = (key) => `"${key}" runs in none of chromium, firefox, webkit, visual-dark, visual-light, perf`;
const ALPHA_1 = 'a.spec.ts::a.spec.ts > Alpha > alpha test 1';
const ALPHA_2 = 'a.spec.ts::a.spec.ts > Alpha > alpha test 2';
const BETA_1 = 'b.spec.ts::b.spec.ts > Beta > beta test 1';
const BETA_13 = 'b.spec.ts::b.spec.ts > Beta > beta test 13';
/** The smoke-list and orphan checks of test-count.mjs (21 D-06, D-07; CI-03, CI-04). */
const SMOKE_LIST_CASES = [
  smokeCase('a smoke project that runs more than the pinned list passes (CI-03)', { smoke: () => [ALPHA_1], fails: [] }),
  smokeCase('a pinned test that lost its smoke tag fails and is named (CI-03)', {
    smoke: () => [...goodSmoke(), ALPHA_2],
    fails: [NOT_IN_SMOKE(ALPHA_2)],
  }),
  smokeCase('a pinned key that is only the start of a title counts as missing (CI-03)', {
    smoke: () => [ALPHA_1, BETA_1.slice(0, -2)],
    fails: [NOT_IN_SMOKE(BETA_1.slice(0, -2))],
  }),
  smokeCase('the pinned list in another order passes (CI-03)', { smoke: () => goodSmoke().reverse(), fails: [] }),
  smokeCase('an empty smoke list fails (CI-03)', { smoke: () => [], fails: ['is empty'] }),
  smokeCase('a smoke list that is no array fails (CI-03)', { smoke: () => ({ keys: goodSmoke() }), fails: ['is no JSON array'] }),
  smokeCase('a smoke list with an entry that is no text fails (CI-03)', {
    smoke: () => [...goodSmoke(), 7],
    fails: ['holds an entry that is no text: 7'],
  }),
  {
    name: 'test-count: a smoke list that is no JSON fails (CI-03)',
    guard: TEST_COUNT,
    args: ['--jest', tc('jest-66.json'), '--list', tc('list-25.json'), '--baseline', tc('baseline-91.json'), '--root', tc('clean')],
    setup: () => ['--smoke', tempTestCountFile('["a.spec.ts::')],
    expectExit: 1,
    expectOutput: ['test-count: cannot read smoke list'],
  },
  {
    name: 'test-count: a missing smoke list fails (CI-03)',
    guard: TEST_COUNT,
    args: ['--jest', tc('jest-66.json'), '--list', tc('list-25.json'), '--smoke', tc('no-such-list.json'), '--baseline', tc('baseline-91.json'), '--root', tc('clean')],
    expectExit: 1,
    expectOutput: ['test-count: cannot read smoke list', 'no-such-list.json'],
  },
  smokeCase('a listing without the smoke project fails for every pinned test (CI-03)', {
    list: () => listWithoutProject('smoke'),
    fails: [NOT_IN_SMOKE(ALPHA_1), NOT_IN_SMOKE(BETA_1)],
  }),
  smokeCase('a test that only every-test or only every-test and smoke list is an orphan (CI-04)', {
    list: 'list-orphan.json',
    fails: [ORPHAN(ALPHA_1), ORPHAN(BETA_13)],
  }),
  smokeCase('a listing without the every-test project fails (CI-04)', {
    list: 'list-no-every-test.json',
    fails: ['no every-test project'],
  }),
  ...[
    { fault: 'a pinned smoke test is missing', list: 'list-25.json', smoke: () => [...goodSmoke(), ALPHA_2] },
    { fault: 'a test runs nowhere', list: 'list-orphan.json', smoke: goodSmoke },
    { fault: 'the every-test project is missing', list: 'list-no-every-test.json', smoke: goodSmoke },
  ].map(({ fault, list, smoke }) => {
    let baseline;
    return {
      name: `test-count: --update writes no baseline while ${fault} (CI-03, CI-04)`,
      guard: TEST_COUNT,
      args: ['--jest', tc('jest-66.json'), '--list', tc(list), '--root', tc('clean'), '--update'],
      setup: () => {
        baseline = tempTestCountFile(fs.readFileSync(tc('baseline-90.json'), 'utf-8'));
        return ['--smoke', tempTestCountFile(smoke()), '--baseline', baseline];
      },
      expectExit: 1,
      expectOutput: ['test-count: baseline NOT updated'],
      check: () =>
        fs.readFileSync(baseline, 'utf-8') === fs.readFileSync(tc('baseline-90.json'), 'utf-8')
          ? null
          : 'baseline copy was modified by a refused --update',
    };
  }),
  {
    name: 'test-count: --scan-only rejects --smoke',
    guard: TEST_COUNT,
    args: ['--scan-only', '--smoke', tc('smoke-good.json')],
    expectExit: 1,
    expectOutput: ['--scan-only takes only --root'],
  },
];
let lowerUpdateBaseline = null;
let raiseUpdateBaseline = null;

/** Copies a palette fixture ratchet into a fresh temp dir so --update cases never touch the fixture. */
function tempRatchet(fixtureName) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-selftest-'));
  const file = path.join(dir, 'palette-ratchet.json');
  fs.copyFileSync(pal(fixtureName, 'palette-ratchet.json'), file);
  return file;
}
let raisePaletteRatchet = null;
let lowerPaletteRatchet = null;

/**
 * Copies the bad-png-untracked fixture (only an e2e/.gitkeep is committed) into a
 * fresh temp git work tree, with the repo's visual-baseline ignore rule and a
 * git-ignored local Playwright PNG, as a local visual run leaves them (07 WR-03).
 * `stray` adds an untracked PNG that no rule ignores. Nothing is committed in the
 * temp repo, so both PNGs are untracked. Nested one level down so the cleanup
 * loop's path.dirname removes the mkdtemp directory.
 */
function tempPngRoot({ stray }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-selftest-'));
  const root = path.join(dir, 'root');
  fs.cpSync(pal('bad-png-untracked'), root, { recursive: true });
  const init = spawnSync('git', ['init', '-q'], { cwd: root, encoding: 'utf-8' });
  if (init.status !== 0) throw new Error(`selftest: git init failed in ${root}: ${init.stderr}`);
  fs.writeFileSync(path.join(root, '.gitignore'), 'e2e/**/*-win32.png\n');
  fs.mkdirSync(path.join(root, 'e2e', 'visual'), { recursive: true });
  fs.writeFileSync(path.join(root, 'e2e', 'visual', 'home-visual-dark-win32.png'), '');
  if (stray) fs.writeFileSync(path.join(root, 'e2e', 'stray.png'), '');
  return root;
}
let pngIgnoredRoot = null;
let pngStrayRoot = null;

/**
 * Copies a parity fixture into a fresh temp dir and restores its real manifest
 * names. The fixtures are stored under other names because GitHub's dependency
 * graph scans every manifest in the repository, and the guard reads the real
 * names through --root. Nested one level down so the cleanup loop's
 * path.dirname removes the mkdtemp directory.
 */
function tempParityRoot(fixtureName) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-selftest-'));
  const root = path.join(dir, 'root');
  fs.cpSync(path.join(fixtures, 'parity', fixtureName), root, { recursive: true });
  fs.renameSync(path.join(root, 'package.fixture.json'), path.join(root, 'package.json'));
  fs.renameSync(path.join(root, 'package-lock.fixture.json'), path.join(root, 'package-lock.json'));
  return root;
}
let parityGoodRoot = null;
let parityBadRoot = null;
let parityNestedFloorRoot = null;
let parityUnflooredLineRoot = null;

/**
 * Copies the ci-gate good fixture into a fresh temp dir and rewrites its ci.yml
 * with `edit(text)`. Nested one level down so the cleanup loop's path.dirname
 * removes the mkdtemp directory.
 */
function tempCiGateRoot(edit) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-selftest-'));
  const root = path.join(dir, 'root');
  fs.cpSync(cig('good'), root, { recursive: true });
  const workflow = path.join(root, '.github', 'workflows', 'ci.yml');
  const before = fs.readFileSync(workflow, 'utf-8');
  const after = edit(before);
  if (after === before) throw new Error('tempCiGateRoot: the edit changed nothing');
  fs.writeFileSync(workflow, after);
  return root;
}
let ciGateRenamedRoot = null;
let ciGateNoChangesNeedRoot = null;
let ciGateUnconditionedRoot = null;
let ciGatePathsIgnoreRoot = null;

// check-ci-gate.mjs parser edge cases (GUARD-07, GUARD-08, 13-VALIDATION G3): flow, scalar and quoted
// `on:` forms, CRLF workflows, rule 16 (a timeout-minutes on every job; 13 WR-05), job names (rules 2, 5
// and 18) and token scopes (rule 6) on shapes the fixtures do not hold.
const ciGateTempRoots = [];
/** The top-level `on:` block of a workflow, up to the `permissions:` key that follows it. */
const ON_BLOCK = /^on:\r?\n(?:[ \t].*\r?\n|\r?\n)*?(?=permissions:)/m;
/** A temp copy of the good fixture whose ci.yml `on:` block is replaced by `replacement`. */
const tempOnForm = (replacement) => {
  const root = tempCiGateRoot((text) => text.replace(ON_BLOCK, () => replacement));
  ciGateTempRoots.push(root);
  return root;
};
/** A temp copy of the good fixture with `edit` applied to ci.yml. */
const tempCiEdit = (edit) => {
  const root = tempCiGateRoot(edit);
  ciGateTempRoots.push(root);
  return root;
};
/** A temp copy of the good fixture as it is. */
const tempGoodRoot = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-selftest-'));
  const root = path.join(dir, 'root');
  fs.cpSync(cig('good'), root, { recursive: true });
  ciGateTempRoots.push(root);
  return root;
};
/** A temp copy of the good fixture plus one extra workflow `.github/workflows/<file>` holding `text`. */
const tempExtraWorkflow = (file, text) => {
  const root = tempGoodRoot();
  fs.writeFileSync(path.join(root, '.github', 'workflows', file), text);
  return root;
};
/** A temp copy of the good fixture with `edit` applied to scripts/ci/ci-ok.jq, and `editCi` to ci.yml when given. */
const tempJqEdit = (edit, editCi) => {
  const root = editCi ? tempCiEdit(editCi) : tempGoodRoot();
  const file = path.join(root, 'scripts', 'ci', 'ci-ok.jq');
  const before = fs.readFileSync(file, 'utf-8');
  const after = edit(before);
  if (after === before) throw new Error('tempJqEdit: the edit changed nothing');
  fs.writeFileSync(file, after);
  return root;
};
/** A temp copy of the good fixture with a folder named broken.yml among the workflows: it is listed and can't be read. */
const tempFolderWorkflow = () => {
  const root = tempGoodRoot();
  fs.mkdirSync(path.join(root, '.github', 'workflows', 'broken.yml'));
  return root;
};
/** A workflow with one job, scoped and timed, whose name is `name` under the key `key` (rules 5 and 18). */
const namedJobWorkflow = (name, key = 'name') =>
  `name: Other\n\non:\n  push:\n\njobs:\n  shadow:\n    ${key}: ${name}\n    runs-on: ubuntu-latest\n    timeout-minutes: 5\n    permissions:\n      contents: read\n    steps:\n      - run: echo hi\n`;
/** What the guard says about a workflow `other.yml` whose jobs it cannot read (rule 5). */
const UNREADABLE_JOBS = 'other.yml: has no jobs the guard can read under a top-level "jobs:" key';
/** A workflow with one scoped and timed job, whose `on:` block is the text `on` (rule 11). */
const labelsWorkflow = (on) =>
  `name: Labels\n\n${on}\n\njobs:\n  labels:\n    name: Labels\n    runs-on: ubuntu-latest\n    timeout-minutes: 5\n    permissions:\n      contents: read\n    steps:\n      - run: echo hi\n`;
/** `on:` forms that name pull_request_target (rule 11), as [form, text]. */
const TARGET_ON_FORMS = [
  ['a block map', 'on:\n  pull_request_target:\n    types: [opened]'],
  ['a flow list', 'on: [push, pull_request_target]'],
  ['a flow map', 'on: { push: {}, pull_request_target: { types: [opened] } }'],
  ['a block map under a quoted "on": key', '"on":\n  pull_request_target:'],
  ['a quoted event name', "on:\n  'pull_request_target':"],
  ['a block list', 'on:\n  - push\n  - pull_request_target'],
  ['a block list at column 0', 'on:\n- push\n- pull_request_target'],
  ['a flow list over several lines', 'on: [\n  push,\n  pull_request_target\n]'],
];
/** A rule 11 case: the workflow `text`, saved as `file`, fails only for the line that names the event. */
const targetCase = (form, text, file = 'other.yml') => {
  const line = text.split('\n').findIndex((l) => l.includes('pull_request_target')) + 1;
  return ciGateCase(`rule 11: pull_request_target in another workflow as ${form} fails`, () => tempExtraWorkflow(file, text), 1, [
    `${file}: line ${line} uses pull_request_target`,
    'ci-gate: 1 failure(s)',
  ]);
};
/** The good fixture's build-job `timeout-minutes: 5` line (group 1: the job's lines before it; group 2: the line ending). */
const BUILD_TIMEOUT = /^( {2}build:\r?\n(?: {4}.*\r?\n)*?) {4}timeout-minutes: 5(\r?\n)/m;
/**
 * A temp copy of the good fixture with every workflow and scripts/ci/ci-ok.jq
 * rewritten to CRLF line endings (a checkout with core.autocrlf=true), after
 * `edit(text)` is applied to ci.yml when given.
 */
function tempCrlfRoot(edit) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-selftest-'));
  const root = path.join(dir, 'root');
  fs.cpSync(cig('good'), root, { recursive: true });
  const files = [
    ...fs.readdirSync(path.join(root, '.github', 'workflows')).map((f) => path.join(root, '.github', 'workflows', f)),
    path.join(root, 'scripts', 'ci', 'ci-ok.jq'),
  ];
  for (const file of files) {
    let text = fs.readFileSync(file, 'utf-8').replace(/\r\n/g, '\n');
    if (edit && path.basename(file) === 'ci.yml') {
      const after = edit(text);
      if (after === text) throw new Error('tempCrlfRoot: the edit changed nothing');
      text = after;
    }
    fs.writeFileSync(file, text.replace(/\n/g, '\r\n'));
  }
  ciGateTempRoots.push(root);
  return root;
}
const BOTH_TRIGGERS_FLOW = 'on: [push, pull_request]\n\n';
const ciGateCase = (name, makeRoot, expectExit, expectOutput) => ({
  name: `ci-gate: ${name}`,
  guard: CI_GATE,
  args: [],
  setup: () => ['--root', makeRoot()],
  expectExit,
  expectOutput,
});
/**
 * The real full-suite.yml beside the good fixture, after `edit(text)` when given (D-24): rules 5, 6, 7,
 * 11 and 18 hold for every workflow, and these cases prove it on the file that runs. An edit that
 * changes nothing throws, so a reworded workflow can't leave a case that tests the intact file.
 */
const fullSuiteCase = (name, edit, expectExit, expectOutput) =>
  ciGateCase(
    `full-suite.yml ${name}`,
    () => {
      const text = fs.readFileSync(path.join(WORKFLOW_DIR, 'full-suite.yml'), 'utf-8');
      const after = edit ? edit(text) : text;
      if (edit && after === text) throw new Error(`full-suite.yml ${name}: the edit changed nothing`);
      return tempExtraWorkflow('full-suite.yml', after);
    },
    expectExit,
    expectOutput,
  );

/** `push:` and `pull_request:` as a block map, for the forms that add one more event below them. */
const BOTH_TRIGGERS_BLOCK = 'on:\n  push:\n  pull_request:';
/**
 * `on:` forms of ci.yml with a trigger beside push and pull_request, or one the reader can't read as an
 * event name (rule 19, D-22), as [form, text, what the guard names, number of failures (default 1)].
 */
const FORBIDDEN_ON_FORMS = [
  ...['workflow_dispatch', 'schedule', 'workflow_call', 'repository_dispatch', 'merge_group', 'pull_request_review'].map((event) => [
    `${event} in a block map`,
    `${BOTH_TRIGGERS_BLOCK}\n  ${event}:`,
    [event],
  ]),
  ['a quoted event name', `${BOTH_TRIGGERS_BLOCK}\n  'workflow_dispatch':`, ['workflow_dispatch']],
  ['an event under a quoted "on": key', '"on":\n  push:\n  pull_request:\n  workflow_dispatch:', ['workflow_dispatch']],
  ['an event in a flow list', 'on: [push, pull_request, workflow_dispatch]', ['workflow_dispatch']],
  ['an event in a flow list that closes at column 0', 'on: [\n  push,\n  pull_request,\n  workflow_dispatch\n]', ['workflow_dispatch']],
  ['an event at column 0 of a flow list', 'on: [push, pull_request,\nworkflow_dispatch]', ['workflow_dispatch']],
  ['an event in a flow map', 'on: { push: {}, pull_request: {}, workflow_dispatch: {} }', ['workflow_dispatch']],
  ['a bare last event in a flow map that closes at column 0', 'on: {\n  push: {},\n  pull_request: {},\n  workflow_dispatch\n}', ['workflow_dispatch']],
  ['an event below a branches list that closes at column 0', 'on:\n  push:\n  pull_request:\n    branches: [main\n]\n  workflow_dispatch:', ['workflow_dispatch']],
  ['an event name that only starts like an allowed one', `${BOTH_TRIGGERS_BLOCK}\n  push-x:`, ['push-x:']],
  ['an explicit key', `${BOTH_TRIGGERS_BLOCK}\n  ? workflow_dispatch`, ['? workflow_dispatch']],
  ['a merge key', `${BOTH_TRIGGERS_BLOCK}\n  <<: *manual`, ['<<: *manual']],
  // Valid forms the reader doesn't read: every line counts as a forbidden trigger, beside the two of rule 8.
  ['a block list', 'on:\n  - push\n  - pull_request', ['- push', '- pull_request'], 4],
  ['a block list at column 0', 'on:\n- push\n- pull_request', ['- push', '- pull_request'], 4],
  ['a flow list on the next line', 'on:\n  [push, pull_request]', ['[push, pull_request]'], 3],
];
/** What rule 19 says about the triggers `names`. */
const forbiddenTriggers = (names) => names.map((name) => `ci.yml: ci.yml has the trigger "${name}"; only push and pull_request may start it`);
/** `on:` forms of ci.yml with nothing but push and pull_request, which pass rules 8 and 19 in either order. */
const ALLOWED_ON_FORMS = [
  ['a block map', 'on:\n  pull_request:\n  push:'],
  ['a flow list', 'on: [pull_request, push]'],
  ['a flow list that closes at column 0', 'on: [\n  pull_request,\n  push\n]'],
  ['a flow map', 'on: { pull_request: {}, push: {} }'],
  ['a block map with a lone bracket in a quoted branch filter', "on:\n  pull_request:\n    branches: ['x[']\n  push:"],
];
/** Adds `lines` above the top-level `jobs:` key, and to the build job below its name. */
const atTop = (lines) => (text) => text.replace(/^jobs:/m, () => `${lines}\n\njobs:`);
const inBuildJob = (lines) => (text) => text.replace(/^ {4}name: Build Application(?=\r?$)/m, (name) => `${name}\n${lines}`);
/** Ways to write `concurrency` in ci.yml (rule 20, D-23), as [form, edit of ci.yml, number of failures (default 1)]. */
const CONCURRENCY_FORMS = [
  ['as text at the top', atTop('concurrency: ci-main')],
  ['as a block at the top', atTop('concurrency:\n  group: ci-main\n  cancel-in-progress: false')],
  ['as a flow map at the top', atTop('concurrency: { group: ci-main }')],
  ['with a quoted key', atTop('"concurrency": ci-main')],
  ['as text in a job', inBuildJob('    concurrency: build')],
  ['as a block in a job', inBuildJob('    concurrency:\n      group: build')],
  // Such a job also breaks rules 3 and 16.
  ['as a key in a job written as a flow map', (text) => text.replace(/^ {2}build:/m, '  extra: { runs-on: ubuntu-latest, concurrency: extra }\n$&'), 3],
];
const CONCURRENCY_FOUND = ['ci.yml: line ', ' sets concurrency; '];
/** Adds a step with the first line `step` to the end of the build job. */
const inBuildSteps = (step) => (text) => text.replace(/^ {2}build:\r?\n(?: {4}.*\r?\n|\r?\n(?= {4}))*/m, (job) => `${job}      ${step}\n`);
/** Ways to write `continue-on-error` in ci.yml (rule 21), in the shape of CONCURRENCY_FORMS. */
const CONTINUE_ON_ERROR_FORMS = [
  ['on a job', inBuildJob('    continue-on-error: true')],
  ['on a job with a quoted key', inBuildJob("    'continue-on-error': true")],
  ['on a job as an expression', inBuildJob("    continue-on-error: ${{ github.event_name == 'push' }}")],
  ['on a step', inBuildSteps('- run: npm run lint\n        continue-on-error: true')],
  ['as the first key of a step', inBuildSteps('- continue-on-error: true\n        run: npm run lint')],
  ['in a step written as a flow map', inBuildSteps('- { run: npm run lint, continue-on-error: true }')],
  ['as the first, quoted key of a flow map', inBuildSteps('- {"continue-on-error":true, run: npm run lint}')],
];
const CONTINUE_ON_ERROR_FOUND = ['ci.yml: line ', ' sets continue-on-error; '];
/** A shell that reports every failure as a success (rule 22). */
const FORGIVING_SHELL = 'bash -c "bash {0} || true"';
/** Ways to write `shell` in ci.yml (rule 22), as [form, edit of ci.yml]. */
const SHELL_FORMS = [
  ['on a step', inBuildSteps(`- run: npm test\n        shell: ${FORGIVING_SHELL}`)],
  ['as the first, quoted key of a step', inBuildSteps(`- 'shell': ${FORGIVING_SHELL}\n        run: npm test`)],
  ['as the default of a job', inBuildJob(`    defaults:\n      run:\n        shell: ${FORGIVING_SHELL}`)],
  ['as the default of a job in a flow map', inBuildJob(`    defaults: { run: { "shell": '${FORGIVING_SHELL}' } }`)],
  ['as the default of the workflow', atTop(`defaults:\n  run:\n    shell: ${FORGIVING_SHELL}`)],
  ['as the default of the workflow in a flow map', atTop(`defaults: { run: {shell: '${FORGIVING_SHELL}'} }`)],
];
const SHELL_FOUND = ['ci.yml: line ', ' sets shell; '];
/** The two steps of ci.yml that watch each other, with what the guard says when one no longer counts (rules 23 and 24). */
const WATCHED_STEPS = [
  { rule: 23, step: 'the lint step', run: 'npm run lint', found: 'no job has a step that runs exactly "npm run lint" without an if:' },
  {
    rule: 24,
    step: "the guard's own step",
    run: 'node scripts/guards/check-ci-gate.mjs',
    found: 'ci-ok has no step that runs exactly "node scripts/guards/check-ci-gate.mjs" without an if:',
  },
];
/** Replaces the good fixture's step `- run: <run>` by `lines`; without `lines` the step is gone. */
const editStep = (run, lines) => (text) => {
  const step = `      - run: ${run}`;
  const at = text.split(/\r?\n/).indexOf(step);
  if (at === -1) throw new Error(`editStep: no step "${run}"`);
  return text
    .split('\n')
    .flatMap((line, i) => (i === at ? (lines ?? []).map((l) => `      ${l}`) : [line]))
    .join('\n');
};
/** Ways to lose or weaken the step that runs `run`, as [form, its new lines]. */
const weakSteps = (run) => [
  ['deleted', []],
  ['commented out', [`# - run: ${run}`]],
  ['with its failure ignored', [`- run: ${run} || true`]],
  ['with its failure ignored after a semicolon', [`- run: ${run}; true`]],
  ['piped', [`- run: ${run} | tee report.txt`]],
  ['piped on the next line', [`- run: ${run}`, '    | tee report.txt']],
  ['with an if: below it', [`- run: ${run}`, '  if: false']],
  ['with an if: above it', ['- if: false', `  run: ${run}`]],
  ['with a quoted "if": key', [`- run: ${run}`, '  "if": false']],
  ['as text of another step', [`- name: ${run}`, `  run: 'echo ${run}'`]],
  ['as a script input of an action', ['- uses: some/action@v1', '  with:', `    run: ${run}`]],
];
/** Forms of the same step that still run it and stop at its failure. */
const soundSteps = (run) => [
  ['with a name and variables', ['- name: Watched', `  run: ${run}`, '  env:', '    A: b']],
  ['with a quoted command and a comment', [`- "run": '${run}' # watched`]],
];

/** Adds the unknown id `ghost` to the ci-ok job's block list of needs. */
const ghostNeed = (text) => text.replace(/^ {6}- changes(\r?\n)/m, '$&      - ghost$1');

const CI_GATE_PARSER_CASES = [
  ciGateCase('a ci.yml job without timeout-minutes fails rule 16 (13 WR-05)', () => tempCiEdit((text) => text.replace(BUILD_TIMEOUT, '$1')), 1, [
    "ci.yml: job build has no timeout-minutes (it would run to GitHub's 360-minute default",
    'ci-gate: 1 failure(s)',
  ]),
  ciGateCase('a ci.yml timeout-minutes of 0 fails rule 16', () => tempCiEdit((text) => text.replace(BUILD_TIMEOUT, '$1    timeout-minutes: 0$2')), 1, [
    'ci.yml: job build has timeout-minutes: 0; expected a positive whole number of minutes',
    'ci-gate: 1 failure(s)',
  ]),
  ciGateCase("a quoted timeout-minutes: '15' passes rule 16", () => tempCiEdit((text) => text.replace(BUILD_TIMEOUT, "$1    timeout-minutes: '15'$2")), 0, ['ci-gate: OK']),
  ciGateCase('ci.yml on: in flow-list form with both triggers passes', () => tempOnForm(BOTH_TRIGGERS_FLOW), 0, ['ci-gate: OK']),
  ciGateCase('ci.yml on: in flow-list form without pull_request fails rule 8', () => tempOnForm('on: [push]\n\n'), 1, [
    'ci.yml has no pull_request trigger',
    'ci-gate: 1 failure(s)',
  ]),
  ciGateCase('ci.yml on: in flow-list form without push fails rule 8', () => tempOnForm('on: [pull_request]\n\n'), 1, [
    'ci.yml has no push trigger',
    'ci-gate: 1 failure(s)',
  ]),
  ciGateCase(
    'ci.yml on: in flow-map form carrying a paths: filter fails rule 9',
    () => tempOnForm('on: { push: {}, pull_request: { paths: [app] } }\n\n'),
    1,
    ['workflow-level paths filter in .github/workflows/ci.yml', 'declares paths:'],
  ),
  ciGateCase('ci.yml on: in flow-map form with both triggers and no filter passes', () => tempOnForm('on: { push: {}, pull_request: {} }\n\n'), 0, ['ci-gate: OK']),
  ciGateCase('ci.yml scalar on: push fails rule 8', () => tempOnForm('on: push\n\n'), 1, [
    'ci.yml has no pull_request trigger',
    'ci-gate: 1 failure(s)',
  ]),
  ciGateCase('ci.yml with a quoted "on": key is read like on: and passes with both triggers', () => tempOnForm('"on":\n  push:\n  pull_request:\n\n'), 0, ['ci-gate: OK']),
  ciGateCase('ci.yml with a quoted "on": key and no pull_request fails rule 8', () => tempOnForm('"on":\n  push:\n\n'), 1, [
    'ci.yml has no pull_request trigger',
    'ci-gate: 1 failure(s)',
  ]),
  ciGateCase('a CRLF copy of the good fixture still passes', () => tempCrlfRoot(), 0, ['ci-gate: OK']),
  ciGateCase(
    'a CRLF copy without pull_request fails rule 8',
    () => tempCrlfRoot((text) => text.replace(/^ {2}pull_request:\n {4}branches: \[main\]\n/m, '')),
    1,
    ['ci.yml has no pull_request trigger', 'ci-gate: 1 failure(s)'],
  ),
  ciGateCase(
    'rule 18: an expression job name in another workflow fails (13 IN-03)',
    () => tempExtraWorkflow('other.yml', namedJobWorkflow("${{ format('CI {0}', 'OK') }}")),
    1,
    [
      'other.yml: expression job name: .github/workflows/other.yml (job shadow)',
      'ci-gate: 1 failure(s)',
    ],
  ),
  ciGateCase(
    'a literal job name in another workflow passes rule 18',
    () => tempExtraWorkflow('other.yml', namedJobWorkflow('Format check')),
    0,
    ['ci-gate: OK'],
  ),
  // 15 WR-02: the name is read whole, so a block scalar, a continued scalar or a quoted key cannot hide it.
  ciGateCase(
    'rule 18: a folded block-scalar job name (name: >-) with the expression on the next line fails (15 WR-02)',
    () => tempExtraWorkflow('other.yml', namedJobWorkflow(">-\n      ${{ format('CI {0}', 'OK') }}")),
    1,
    [
      'other.yml: expression job name: .github/workflows/other.yml (job shadow)',
      'ci-gate: 1 failure(s)',
    ],
  ),
  ciGateCase(
    'rule 18: a literal block-scalar job name (name: |) with the expression on the next line fails (15 WR-02)',
    () => tempExtraWorkflow('other.yml', namedJobWorkflow("|\n      ${{ format('CI {0}', 'OK') }}")),
    1,
    ['other.yml: expression job name: .github/workflows/other.yml (job shadow)', 'ci-gate: 1 failure(s)'],
  ),
  ciGateCase(
    'rule 18: a block-scalar job name whose expression sits after a "#" fails (raw lines, 15 WR-02)',
    () => tempExtraWorkflow('other.yml', namedJobWorkflow("|\n      # ${{ format('CI {0}', 'OK') }}")),
    1,
    ['other.yml: expression job name: .github/workflows/other.yml (job shadow)', 'ci-gate: 1 failure(s)'],
  ),
  ciGateCase(
    'rule 18: a quoted "name": key holding an expression fails (15 WR-02)',
    () => tempExtraWorkflow('other.yml', namedJobWorkflow("${{ format('CI {0}', 'OK') }}", '"name"')),
    1,
    ['other.yml: expression job name: .github/workflows/other.yml (job shadow)', 'ci-gate: 1 failure(s)'],
  ),
  ciGateCase(
    'rule 5: a block-scalar job name (name: >-) of CI OK in another workflow fails (15 WR-02)',
    () => tempExtraWorkflow('other.yml', namedJobWorkflow('>-\n      CI OK')),
    1,
    ['other.yml: a job named CI OK outside ci.yml: .github/workflows/other.yml (job shadow)', 'ci-gate: 1 failure(s)'],
  ),
  ciGateCase(
    'rule 5: a plain job name continued over lines (CI / OK) in another workflow fails (15 WR-02)',
    () => tempExtraWorkflow('other.yml', namedJobWorkflow('CI\n      OK')),
    1,
    ['other.yml: a job named CI OK outside ci.yml: .github/workflows/other.yml (job shadow)', 'ci-gate: 1 failure(s)'],
  ),
  ciGateCase(
    "rule 5: a quoted 'name': key of CI OK in another workflow fails (15 WR-02)",
    () => tempExtraWorkflow('other.yml', namedJobWorkflow('CI OK', "'name'")),
    1,
    ['other.yml: a job named CI OK outside ci.yml: .github/workflows/other.yml (job shadow)', 'ci-gate: 1 failure(s)'],
  ),
  ciGateCase(
    'a literal block-scalar job name (name: >-) in another workflow passes rules 5 and 18 (15 WR-02)',
    () => tempExtraWorkflow('other.yml', namedJobWorkflow('>-\n      Format check')),
    0,
    ['ci-gate: OK'],
  ),
  ciGateCase(
    'a literal job name under a quoted "name": key passes rules 5 and 18 (15 WR-02)',
    () => tempExtraWorkflow('other.yml', namedJobWorkflow('Format check', '"name"')),
    0,
    ['ci-gate: OK'],
  ),
  // 19.1 WR-02: a workflow whose jobs the guard cannot read fails instead of counting as "no jobs".
  ciGateCase(
    'rule 5: a job named CI OK under a quoted "jobs": key fails as unreadable (19.1 WR-02)',
    () => tempExtraWorkflow('other.yml', namedJobWorkflow('CI OK').replace(/^jobs:/m, '"jobs":')),
    1,
    [UNREADABLE_JOBS, 'ci-gate: 1 failure(s)'],
  ),
  ciGateCase(
    'rule 5: a job named CI OK in a jobs: flow map fails as unreadable (19.1 WR-02)',
    () =>
      tempExtraWorkflow(
        'other.yml',
        'name: Other\n\non: push\n\npermissions: {}\n\njobs: { shadow: { name: CI OK, runs-on: ubuntu-latest, steps: [{ run: echo hi }] } }\n',
      ),
    1,
    [UNREADABLE_JOBS, 'ci-gate: 1 failure(s)'],
  ),
  ciGateCase(
    'rule 5: a job named CI OK in a flow map on the line after jobs: fails as unreadable (19.1 WR-06)',
    () =>
      tempExtraWorkflow(
        'other.yml',
        'name: Other\n\non: push\n\npermissions: {}\n\njobs:\n  { shadow: { name: CI OK, runs-on: ubuntu-latest, steps: [{ run: echo hi }] } }\n',
      ),
    1,
    [UNREADABLE_JOBS, 'ci-gate: 1 failure(s)'],
  ),
  ciGateCase(
    'rule 5: a job named CI OK below an anchor on the line after jobs: fails as unreadable (19.1 WR-06)',
    () => tempExtraWorkflow('other.yml', namedJobWorkflow('CI OK').replace(/^jobs:\n/m, 'jobs:\n    &j\n')),
    1,
    [UNREADABLE_JOBS, 'ci-gate: 1 failure(s)'],
  ),
  ciGateCase(
    'a quoted job id in another workflow passes rule 5 (19.1 WR-06)',
    () => tempExtraWorkflow('other.yml', namedJobWorkflow('Format check').replace('  shadow:', '  "shadow":')),
    0,
    ['ci-gate: OK'],
  ),
  ciGateCase(
    'rule 18: an expression job name in ci.yml itself fails (19.1 WR-03)',
    () => tempCiEdit((text) => text.replace(/^ {4}name: Build Application(?=\r?$)/m, () => "    name: ${{ format('CI {0}', 'OK') }}")),
    1,
    ['ci.yml: expression job name: .github/workflows/ci.yml (job build)', 'ci-gate: 1 failure(s)'],
  ),
  // 19.1 WR-04: a commit status named CI OK is as good a forgery as a check run.
  ciGateCase(
    'rule 6: a job granting statuses: write fails (19.1 WR-04)',
    () => tempExtraWorkflow('other.yml', namedJobWorkflow('Other').replace('contents: read', 'statuses: write')),
    1,
    ['other.yml: line 12 grants statuses: write', 'ci-gate: 1 failure(s)'],
  ),
  ciGateCase(
    'rule 6: checks and statuses: write in one flow map both fail (19.1 WR-04)',
    () =>
      tempExtraWorkflow(
        'other.yml',
        namedJobWorkflow('Other').replace(/permissions:\n +contents: read/, "permissions: { checks: write, 'statuses': write }"),
      ),
    1,
    ['other.yml: line 11 grants checks: write', 'other.yml: line 11 grants statuses: write', 'ci-gate: 2 failure(s)'],
  ),
  // 19.1 WR-05: the two parts of rule 2 that guard the required check directly and had no case.
  ciGateCase(
    'rule 2: a second job named CI OK in ci.yml fails (19.1 WR-05)',
    () => tempCiEdit((text) => text.replace(/^ {4}name: Build Application(?=\r?$)/m, '    name: CI OK')),
    1,
    ['2 jobs are named CI OK (build, ci-ok)', 'the job named CI OK has id build, expected ci-ok', 'ci-gate: 2 failure(s)'],
  ),
  ciGateCase(
    'rule 2: ci-ok without a job-level if: fails (19.1 WR-05)',
    () => tempCiEdit((text) => text.replace(/^ {4}if: always\(\)\r?\n/m, '')),
    1,
    ['ci-ok has no job-level if:', 'ci-gate: 1 failure(s)'],
  ),
  // Phase 19.1 (D-01): no workflow may use pull_request_target, whatever form its on: takes.
  ...TARGET_ON_FORMS.map(([form, on]) => targetCase(form, labelsWorkflow(on))),
  targetCase('a block map in a CRLF file', labelsWorkflow('on:\n  pull_request_target:').replace(/\n/g, '\r\n')),
  targetCase('a scalar in a .yaml file', labelsWorkflow('on: pull_request_target'), 'other.yaml'),
  ciGateCase(
    'rule 11: pull_request_target beside push and pull_request in ci.yml fails',
    () => tempCiEdit((text) => text.replace(/^ {2}pull_request:(\r?\n)/m, '  pull_request_target:$1$&')),
    1,
    ['ci.yml: line 10 uses pull_request_target', ...forbiddenTriggers(['pull_request_target']), 'ci-gate: 2 failure(s)'],
  ),
  ciGateCase(
    'rule 11: the event name only in a comment passes',
    () => tempExtraWorkflow('other.yml', labelsWorkflow('# never pull_request_target\non:\n  pull_request: # not pull_request_target')),
    0,
    ['ci-gate: OK'],
  ),
  // Started on push, so the rule 11 ban does not hide what rules 5 and 18 say.
  ciGateCase(
    "rules 5 and 18: the removed relay's file name, job id and name expression get no exception",
    () =>
      tempExtraWorkflow(
        'ci-skip-relay.yml',
        `name: CI skip relay\n\non:\n  push:\n\npermissions: {}\n\njobs:\n  detect:\n    name: Detect\n    runs-on: ubuntu-latest\n    timeout-minutes: 5\n    outputs:\n      skipped: 'true'\n    steps:\n      - run: echo hi\n\n  relay:\n    name: \${{ needs.detect.outputs.skipped == 'true' && 'CI OK' || 'CI skip relay' }}\n    needs: detect\n    runs-on: ubuntu-latest\n    timeout-minutes: 5\n    steps:\n      - run: echo hi\n`,
      ),
    1,
    [
      'ci-skip-relay.yml: a job named CI OK outside ci.yml: .github/workflows/ci-skip-relay.yml (job relay)',
      'ci-skip-relay.yml: expression job name: .github/workflows/ci-skip-relay.yml (job relay)',
      'ci-gate: 2 failure(s)',
    ],
  ),
  // Phase 21 (GUARD-12, D-26): the messages no case noticed, one case each, and both usage errors.
  ciGateCase(
    'rule 10: a ci-ok.jq with two IN(...) calls fails (GUARD-12)',
    () => tempJqEdit((text) => text.replace('IN("build")', 'IN("build") or IN("build")')),
    1,
    ['ci-ok.jq: has 2 IN(...) calls; the heavy-job list must be exactly one', 'ci-gate: 1 failure(s)'],
  ),
  ciGateCase('a ci.yml whose jobs: key is quoted fails as a workflow without jobs (GUARD-12)', () => tempCiEdit((text) => text.replace(/^jobs:/m, '"jobs":')), 1, [
    'ci.yml: has no jobs under a top-level "jobs:" key',
    'ci-gate: 1 failure(s)',
  ]),
  ciGateCase(
    'rule 2: a ci-ok job whose name only contains CI OK fails (GUARD-12)',
    () => tempCiEdit((text) => text.replace(/^ {4}name: CI OK(?=\r?$)/m, '    name: CI OK (all)')),
    1,
    ['ci.yml: ci-ok is named "CI OK (all)", expected exactly "CI OK"', 'ci-gate: 1 failure(s)'],
  ),
  ciGateCase(
    'rule 2: the CI OK job under the id gate fails for the id and for the name (GUARD-12)',
    () => tempCiEdit((text) => text.replace(/^ {2}ci-ok:/m, '  gate:')),
    1,
    ['ci.yml: no job has id ci-ok', 'ci.yml: the job named CI OK has id gate, expected ci-ok', 'ci-gate: 2 failure(s)'],
  ),
  ciGateCase('rule 3: an unknown id in ci-ok needs fails (GUARD-12)', () => tempCiEdit(ghostNeed), 1, ['ci.yml: ci-ok needs lists unknown job ghost', 'ci-gate: 1 failure(s)']),
  ciGateCase('rule 3: an unknown id in ci-ok needs fails in a CRLF copy too (GUARD-12)', () => tempCrlfRoot(ghostNeed), 1, [
    'ci.yml: ci-ok needs lists unknown job ghost',
    'ci-gate: 1 failure(s)',
  ]),
  ciGateCase('a ci.yml without an on: block fails (GUARD-12)', () => tempOnForm(''), 1, ['ci.yml: has no top-level on: block', 'ci-gate: 1 failure(s)']),
  ciGateCase('a workflow that is listed but cannot be read fails (GUARD-12)', tempFolderWorkflow, 1, ['broken.yml: cannot be read', 'ci-gate: 1 failure(s)']),
  {
    name: 'ci-gate: --root without a value fails with the usage error (GUARD-12)',
    guard: CI_GATE,
    args: ['--root'],
    expectExit: 1,
    expectOutput: ['ci-gate: --root needs a directory'],
  },
  {
    name: 'ci-gate: an unknown argument fails with the usage error (GUARD-12)',
    guard: CI_GATE,
    args: ['--root', cig('good'), '--bogus'],
    expectExit: 1,
    expectOutput: ['ci-gate: unknown argument --bogus'],
  },
  // The word boundaries of rule 11: neither name is the banned event.
  ciGateCase('rule 11: an event name with a prefix joined by _ passes (GUARD-12)', () => tempExtraWorkflow('other.yml', labelsWorkflow('on:\n  x_pull_request_target:')), 0, [
    'ci-gate: OK',
  ]),
  ciGateCase('rule 11: an event name with a plural s passes (GUARD-12)', () => tempExtraWorkflow('other.yml', labelsWorkflow('on:\n  pull_request_targets:')), 0, ['ci-gate: OK']),
  // Weaker readings that no case noticed: write as a whole word, the jq list as a set, and rule 4 on run: text only.
  ciGateCase(
    'rule 6: a scope value that only starts with write passes (GUARD-12)',
    () => tempExtraWorkflow('other.yml', namedJobWorkflow('Other').replace('contents: read', 'checks: writer')),
    0,
    ['ci-gate: OK'],
  ),
  ciGateCase('rule 10: a ci-ok.jq list that names an id twice passes (GUARD-12)', () => tempJqEdit((text) => text.replace('IN("build")', 'IN("build", "build")')), 0, ['ci-gate: OK']),
  ciGateCase(
    'rule 10: a ci-ok.jq list in another order than the jobs passes (GUARD-12)',
    () =>
      tempJqEdit(
        (text) => text.replace('IN("build")', 'IN("dependency-review", "build")'),
        (text) => text.replace(/^ {4}if: github\.event_name == 'pull_request'(\r?\n)/m, "    needs: [changes]$1    if: needs.changes.outputs.docs_only != 'true'$1"),
      ),
    0,
    ['ci-gate: OK'],
  ),
  ciGateCase(
    'rule 4: the jq command in an env value but in no run: fails (GUARD-12)',
    () => tempCiEdit((text) => text.replace(/^ {8}run: printf .*jq .*?(?=\r?$)/m, '          CHECK: jq -e -f scripts/ci/ci-ok.jq\n        run: echo done')),
    1,
    ['ci.yml: ci-ok does not run jq with -f scripts/ci/ci-ok.jq', 'ci-gate: 1 failure(s)'],
  ),
  // Phase 21 (GUARD-11, D-22): nothing but push and pull_request starts ci.yml, whatever form its on: takes.
  ...FORBIDDEN_ON_FORMS.map(([form, on, names, count = 1]) =>
    ciGateCase(`rule 19: ci.yml with ${form} fails`, () => tempOnForm(`${on}\n\n`), 1, [...forbiddenTriggers(names), `ci-gate: ${count} failure(s)`]),
  ),
  ciGateCase('rule 19: ci.yml with an event in a CRLF file fails', () => tempCrlfRoot((text) => text.replace(ON_BLOCK, () => `${BOTH_TRIGGERS_BLOCK}\n  workflow_dispatch:\n\n`)), 1, [
    ...forbiddenTriggers(['workflow_dispatch']),
    'ci-gate: 1 failure(s)',
  ]),
  ...ALLOWED_ON_FORMS.map(([form, on]) => ciGateCase(`rule 19: pull_request and push, in that order, as ${form} pass`, () => tempOnForm(`${on}\n\n`), 0, ['ci-gate: OK'])),
  ciGateCase('ci.yml with an empty on: block fails rule 8 for both triggers (GUARD-11)', () => tempOnForm('on:\n\n'), 1, [
    'ci.yml has no push trigger',
    'ci.yml has no pull_request trigger',
    'ci-gate: 2 failure(s)',
  ]),
  // Phase 21 (GUARD-11, D-23): no concurrency key, so no run on main is cancelled or replaced.
  ...CONCURRENCY_FORMS.map(([form, edit, count = 1]) =>
    ciGateCase(`rule 20: concurrency ${form} fails`, () => tempCiEdit(edit), 1, [...CONCURRENCY_FOUND, `ci-gate: ${count} failure(s)`]),
  ),
  ciGateCase('rule 20: concurrency in a CRLF file fails', () => tempCrlfRoot(atTop('concurrency: ci-main')), 1, [...CONCURRENCY_FOUND, 'ci-gate: 1 failure(s)']),
  ciGateCase('rule 20: concurrency in a ci.yml without an on: block fails beside the missing block', () => tempCiEdit((text) => atTop('concurrency: ci-main')(text.replace(ON_BLOCK, ''))), 1, [
    ...CONCURRENCY_FOUND,
    'has no top-level on: block',
    'ci-gate: 2 failure(s)',
  ]),
  ciGateCase('rule 20: concurrency only in comments passes', () => tempCiEdit(atTop('# concurrency: never in this file')), 0, ['ci-gate: OK']),
  // Phase 21 (21 WR-02): no continue-on-error key, so no failure is hidden from CI OK.
  ...CONTINUE_ON_ERROR_FORMS.map(([form, edit]) =>
    ciGateCase(`rule 21: continue-on-error ${form} fails`, () => tempCiEdit(edit), 1, [...CONTINUE_ON_ERROR_FOUND, 'ci-gate: 1 failure(s)']),
  ),
  ciGateCase('rule 21: continue-on-error in a CRLF file fails', () => tempCrlfRoot(CONTINUE_ON_ERROR_FORMS[0][1]), 1, [...CONTINUE_ON_ERROR_FOUND, 'ci-gate: 1 failure(s)']),
  ciGateCase(
    'rule 21: continue-on-error only in comments passes',
    () => tempCiEdit(inBuildJob('    # continue-on-error: true would hide a failure\n    env: { A: b } # continue-on-error: true')),
    0,
    ['ci-gate: OK'],
  ),
  // Phase 21 (21 WR-04): no shell of its own, and the lint step and the guard's step in ci-ok watch each other.
  ...SHELL_FORMS.map(([form, edit]) => ciGateCase(`rule 22: shell ${form} fails`, () => tempCiEdit(edit), 1, [...SHELL_FOUND, 'ci-gate: 1 failure(s)'])),
  ciGateCase('rule 22: shell in a CRLF file fails', () => tempCrlfRoot(SHELL_FORMS[0][1]), 1, [...SHELL_FOUND, 'ci-gate: 1 failure(s)']),
  ciGateCase(
    'rule 22: shell only in comments and in other words passes',
    () => tempCiEdit(inBuildJob('    # shell: bash\n    env: { no-shell: a, shells: b } # shell: bash')),
    0,
    ['ci-gate: OK'],
  ),
  ...WATCHED_STEPS.flatMap(({ rule, step, run, found }) => [
    ...weakSteps(run).map(([form, lines]) =>
      ciGateCase(`rule ${rule}: ${step} ${form} fails`, () => tempCiEdit(editStep(run, lines)), 1, [`ci.yml: ${found}`, 'ci-gate: 1 failure(s)']),
    ),
    ...soundSteps(run).map(([form, lines]) => ciGateCase(`rule ${rule}: ${step} ${form} passes`, () => tempCiEdit(editStep(run, lines)), 0, ['ci-gate: OK'])),
  ]),
  ciGateCase(
    'rule 23: a lint step only in ci-ok fails',
    () => tempCiEdit((text) => `${editStep('npm run lint')(text).trimEnd()}\n      - run: npm run lint\n`),
    1,
    [`ci.yml: ${WATCHED_STEPS[0].found}`, 'ci-gate: 1 failure(s)'],
  ),
  ciGateCase(
    "rule 24: the guard's own step in another job fails",
    () => tempCiEdit((text) => inBuildSteps(`- run: ${WATCHED_STEPS[1].run}`)(editStep(WATCHED_STEPS[1].run)(text))),
    1,
    [`ci.yml: ${WATCHED_STEPS[1].found}`, 'ci-gate: 1 failure(s)'],
  ),
  // Phase 21 (D-24): the manual full suite can't report the required check, and the guard says so on the real file.
  fullSuiteCase('as committed passes', null, 0, ['ci-gate: OK']),
  fullSuiteCase(
    'with Visual Regression renamed to CI OK fails rule 5',
    (text) => text.replace(/^ {4}name: Visual Regression(?=\r?$)/m, '    name: CI OK'),
    1,
    ['full-suite.yml: a job named CI OK outside ci.yml: .github/workflows/full-suite.yml (job visual-regression)', 'ci-gate: 1 failure(s)'],
  ),
  fullSuiteCase(
    'with an expression in a job name fails rule 18',
    (text) => text.replace(/^ {4}name: E2E Tests(?=\r?$)/m, () => '    name: E2E Tests (${{ matrix.project }})'),
    1,
    ['full-suite.yml: expression job name: .github/workflows/full-suite.yml (job e2e-tests)', 'ci-gate: 1 failure(s)'],
  ),
  fullSuiteCase(
    'with checks: write at the top fails rule 6',
    (text) => text.replace(/^permissions:(\r?\n) {2}contents: read(?=\r?$)/m, '$&$1  checks: write'),
    1,
    ['full-suite.yml: line ', ' grants checks: write', 'ci-gate: 1 failure(s)'],
  ),
  fullSuiteCase(
    'without the top-level permissions fails rule 7 once per job',
    (text) => text.replace(/^permissions:\r?\n {2}contents: read\r?\n/m, ''),
    1,
    [
      'full-suite.yml: job e2e-tests has no permissions block',
      'full-suite.yml: job visual-regression has no permissions block',
      'full-suite.yml: job performance-budgets has no permissions block',
      'ci-gate: 3 failure(s)',
    ],
  ),
  fullSuiteCase(
    'with pull_request_target beside its manual start fails rule 11',
    (text) => text.replace(/^on:(\r?\n)/m, '$&  pull_request_target:$1'),
    1,
    ['full-suite.yml: line ', ' uses pull_request_target', 'ci-gate: 1 failure(s)'],
  ),
];

// scripts/photos/: characterization of the photo scripts through --root (VERIFY-06, 10-VALIDATION G5/G6)
const PHOTO_DATA = path.join(repoRoot, 'scripts', 'photos', 'build-photo-data.mjs');
/** The flag the npm photo scripts pass: the .ts schema imports otherwise warn on stderr. */
const PHOTO_NODE_ARGS = ['--disable-warning=MODULE_TYPELESS_PACKAGE_JSON'];
/**
 * The committed source of every plate the repository's data/terrain/plates.json
 * registers: each plate's `<source>/source.json` and the `<source>/<file>` that
 * record names, as forward-slash repo-relative paths in registry order. Reads the
 * repository's registry, never a temp copy, so fixture plates a temp root adds
 * after the copy are not listed (16-12).
 */
function plateSourceFiles() {
  const registry = JSON.parse(fs.readFileSync(path.join(repoRoot, 'data/terrain/plates.json'), 'utf-8'));
  return registry.plates.flatMap((plate) => {
    const dir = plate.source.replace(/\\/g, '/').replace(/\/+$/, '');
    const record = JSON.parse(fs.readFileSync(path.join(repoRoot, dir, 'source.json'), 'utf-8'));
    return [`${dir}/source.json`, `${dir}/${record.file}`];
  });
}
/** The plate ids the repository's data/terrain/plates.json registers. */
const repoPlateIds = () => JSON.parse(fs.readFileSync(path.join(repoRoot, 'data/terrain/plates.json'), 'utf-8')).plates.map((p) => p.id);
/**
 * Every input build-photo-data.mjs reads (sidecar, corrections, photo map, region
 * and plate registries, the Home list) and the outputs --check compares, except
 * the plate DEM sources: those follow data/terrain/plates.json through
 * plateSourceFiles(), because photos:build loads the source of every plate a photo
 * is sampled on (16-14: the Saalfelden stills need the saalfelden source, and a
 * plate 16-16 registers is copied with no edit here). The three registries joined
 * in 15-06; without them the control case fails (15-RESEARCH Pitfall 5). The Home
 * list and the Home output joined in 16-05: a copy holds the real Home list and
 * its four real photos, so the Home-id check passes.
 */
const PHOTO_DATA_INPUTS = [
  'data/photos/exif-sidecar.json',
  'data/photos/corrections.json',
  'data/photos/photo-map.json',
  'data/regions/regions.json',
  'data/terrain/plates.json',
  'data/home-waypoints.ts',
  'data/generated/photos.ts',
  'data/generated/home-photos.ts',
];
/**
 * Copies the photo data build's inputs into a fresh temp root. `edit`, when
 * given, receives the parsed { sidecar, corrections, photoMap, regions, plates }
 * JSON and mutates it in place; the result is written back and must differ from
 * the original. Nested one level down so the cleanup loop's path.dirname removes
 * the mkdtemp directory.
 */
function tempPhotoDataRoot(edit) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-selftest-'));
  const root = path.join(dir, 'root');
  for (const rel of [...PHOTO_DATA_INPUTS, ...plateSourceFiles()]) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.copyFileSync(path.join(repoRoot, rel), path.join(root, rel));
  }
  if (edit) {
    const files = {
      sidecar: 'data/photos/exif-sidecar.json',
      corrections: 'data/photos/corrections.json',
      photoMap: 'data/photos/photo-map.json',
      regions: 'data/regions/regions.json',
      plates: 'data/terrain/plates.json',
    };
    const before = Object.fromEntries(Object.entries(files).map(([k, rel]) => [k, fs.readFileSync(path.join(root, rel), 'utf-8')]));
    const data = Object.fromEntries(Object.entries(before).map(([k, text]) => [k, JSON.parse(text)]));
    edit(data);
    let changed = false;
    for (const [k, rel] of Object.entries(files)) {
      const after = `${JSON.stringify(data[k], null, 2)}\n`;
      if (JSON.stringify(JSON.parse(before[k])) !== JSON.stringify(data[k])) changed = true;
      fs.writeFileSync(path.join(root, rel), after);
    }
    if (!changed) throw new Error('tempPhotoDataRoot: the edit changed nothing');
  }
  return root;
}
/** The sidecar entry `id`, or a throw (a fixture edit must never miss silently). */
const sidecarEntry = (sidecar, id) => {
  const entry = sidecar.photos.find((p) => p.id === id);
  if (!entry) throw new Error(`selftest: ${id} is not in the sidecar`);
  return entry;
};
/** The photo-map record `id`, or a throw (a fixture edit must never miss silently). */
const mapRecord = (photoMap, id) => {
  const record = photoMap.photos[id];
  if (!record) throw new Error(`selftest: ${id} is not in the photo map`);
  return record;
};
/** The region `id` in the registry copy, or a throw. */
const regionEntry = (regions, id) => {
  const region = regions.regions.find((r) => r.id === id);
  if (!region) throw new Error(`selftest: region ${id} is not in the registry`);
  return region;
};
/**
 * Adds a photo-map record and rebuilds `photos` sorted by key, so the schema's
 * sorted-keys refine never fires and the case fails on the rule it names.
 */
function addMapRecord(photoMap, id, record) {
  if (photoMap.photos[id]) throw new Error(`selftest: ${id} is already in the photo map`);
  const entries = [...Object.entries(photoMap.photos), [id, record]];
  entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  photoMap.photos = Object.fromEntries(entries);
}
/**
 * A fixture region's country, cover and facts: Region requires the country and
 * facts since 16-14 and the cover since 17-07 (17 D-13), and no selftest case is
 * about them, so every fixture region carries the same valid set. The generators
 * check only the cover's shape (the schema); whether it is one of the region's
 * photos is checked by data/__tests__/photo-map.test.ts and lib/regions.ts.
 */
const FIXTURE_REGION = {
  country: 'CH',
  cover: 'fixture-cover',
  facts: [{ text: 'A selftest fixture region.', source: 'Tim' }],
};
/** Inserts a region at its sorted position, for the same reason. */
function addRegion(regions, region) {
  if (regions.regions.some((r) => r.id === region.id)) throw new Error(`selftest: region ${region.id} already exists`);
  regions.regions.push(region);
  regions.regions.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}
/** Fails a case whose output names a sort refine: the edit broke the order, not the rule it tests. */
const noSortRefine = (output) =>
  /sorted ascending/.test(output) ? 'the output names a sorted-order refine; the fixture edit broke the order' : null;
let photoDataControlRoot = null;
let photoDataOffsetRoot = null;
let photoDataRomeRoot = null;
let photoDataHomeCauseRoot = null;
let photoDataGpsRoot = null;
let photoDataOffPlateRoot = null;
let photoDataAerialAltRoot = null;
let photoDataDjiGroundRoot = null;
let photoDataGroundSourceRoot = null;
let photoMapMissingRoot = null;
let photoMapOrphanRoot = null;
let photoMapDuplicateRoot = null;
let photoMapUnknownRegionRoot = null;
let photoMapUnknownPlateRoot = null;
let photoMapCountryRoot = null;
let photoMapMovedRoot = null;

/**
 * Runs git in a temp fixture repo with a fixed identity (no global config needed)
 * and throws on failure, so a broken fixture never reads as a guard result.
 */
const GIT_FIXTURE_CONFIG = ['-c', 'user.name=selftest', '-c', 'user.email=selftest@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false'];
function gitIn(root, ...args) {
  const r = spawnSync('git', [...GIT_FIXTURE_CONFIG, ...args], { cwd: root, encoding: 'utf-8' });
  if (r.status !== 0) throw new Error(`selftest: git ${args.join(' ')} failed in ${root}: ${r.stderr}`);
  return r.stdout;
}
/** Writes { rel: text } into root, creating directories. */
function putFiles(root, files) {
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), text);
  }
}

/**
 * DATA-15 sidecar fixtures (generated, no real data): a fresh temp root holding
 * each named file as a few bytes of placeholder text. Generated at run time,
 * never committed, because the D-22 .gitignore block would ignore a committed
 * .srt, .xmp or .dat fixture and a real sidecar would carry take-off GPS.
 * Nested one level down so the cleanup loop's path.dirname removes the mkdtemp
 * directory.
 */
const telemetryTempRoots = [];
function tempTelemetryRoot(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-selftest-'));
  const root = path.join(dir, 'root');
  fs.mkdirSync(root);
  putFiles(root, Object.fromEntries(files.map((rel) => [rel, 'selftest placeholder, no telemetry\n'])));
  telemetryTempRoots.push(root);
  return root;
}
/**
 * A fresh temp root with one spliced telemetry-track clip at clips/<name>
 * (outside public/ and any hashed directory, so only the video rule fires).
 * Nested one level down like tempTelemetryRoot.
 */
function tempMp4TrackRoot(name, handler, entry) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-selftest-'));
  const root = path.join(dir, 'root');
  fs.mkdirSync(path.join(root, 'clips'), { recursive: true });
  fs.writeFileSync(path.join(root, 'clips', name), withTrack(goodMp4(), trak(handler, entry)));
  telemetryTempRoots.push(root);
  return root;
}
/**
 * A fresh temp root with `bytes` as the correctly hashed clip `id` in `dir`, and a
 * media manifest that lists its URL, so only the rule under test fires. Nested one
 * level down like tempTelemetryRoot.
 */
function tempMediaRoot(id, bytes, dir = 'public/media') {
  const root = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'guard-selftest-')), 'root');
  const name = `${id}.${crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 10)}.mp4`;
  fs.mkdirSync(path.join(root, dir), { recursive: true });
  fs.writeFileSync(path.join(root, dir, name), bytes);
  putFiles(root, {
    'data/generated/media-manifest.ts': `export const mediaManifest = { src: '${dir.replace(/^public/, '')}/${name}' };\n`,
  });
  telemetryTempRoots.push(root);
  return root;
}
/**
 * D-21 repo-mode fixture: a temp git work tree (nothing committed) with the
 * given `.gitignore` lines and placeholder files, plus `git add -f` of each
 * `forceAdd` path, as a force-added sidecar would be staged. The guard then runs
 * with no --root and this root as its cwd. Nested one level down like
 * tempTelemetryRoot.
 */
function tempTelemetryRepo({ files, ignore = [], forceAdd = [] }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-selftest-'));
  const root = path.join(dir, 'root');
  fs.mkdirSync(root);
  telemetryTempRoots.push(root);
  gitIn(root, 'init', '-q');
  putFiles(root, { '.gitignore': ignore.map((line) => `${line}\n`).join('') });
  putFiles(root, Object.fromEntries(files.map((rel) => [rel, 'selftest placeholder, no telemetry\n'])));
  for (const rel of forceAdd) gitIn(root, 'add', '-f', '--', rel);
  return root;
}
const telemetryUntrackedRepo = tempTelemetryRepo({ files: ['DJI_0001.SRT'] });
const telemetryPublicRepo = tempTelemetryRepo({ files: ['public/flight.gpx'], ignore: ['public/flight.gpx'] });
const telemetryOriginalRepo = tempTelemetryRepo({ files: ['assets/photos-original/IMG_0001.xmp'], ignore: ['assets/photos-original/'] });
const telemetryForcedRepo = tempTelemetryRepo({
  files: ['assets/photos-original/route.KML'],
  ignore: ['assets/photos-original/'],
  forceAdd: ['assets/photos-original/route.KML'],
});
/**
 * A fresh temp directory with no `git init`, for the "never a silent pass" case.
 * `insideWorkTree` records whether git still finds a work tree there (a temp dir
 * under some checkout), which would make the case prove nothing; the case
 * reports it instead of passing.
 */
function tempNoGitDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-selftest-'));
  const root = path.join(dir, 'root');
  fs.mkdirSync(root);
  telemetryTempRoots.push(root);
  const r = spawnSync('git', ['rev-parse', '--is-inside-work-tree'], { cwd: root, encoding: 'utf-8' });
  return { root, insideWorkTree: r.status === 0 };
}
const telemetryNoGit = tempNoGitDir();
/** The 13 D-20 types in mixed case (DATA-15), plus a GeoJSON file that must pass. */
const TELEMETRY_FILES = ['DJI_0001.SRT', 'DJI_0001.LRF', 'FLY001.DAT', 'GL010001.LRV', 'GOPR0001.THM', 'IMG_0001.xmp', 'track.GPX', 'route.Kml', 'route.kmz', 'log.NMEA', 'flight.igc', 'ride.FIT', 'run.tcx'];

/**
 * 07 WR-04 fixture: a temp git repo with app/card.tsx committed, then `edit(root)`
 * applied to the work tree (same-classnames compares HEAD with the work tree).
 * Nested one level down so the cleanup loop's path.dirname removes the mkdtemp
 * directory.
 */
const CARD_TSX = [
  'export function Card({ title }: { title: string }) {',
  '  return (',
  '    <section className="flex flex-col gap-4 p-6">',
  '      <h2 className="text-xl font-semibold">{title}</h2>',
  '      <p className={`text-sm ${title ? "text-ink" : "text-dim"}`}>Body copy for the card.</p>',
  '      <footer className="mt-auto border-t pt-4">Footer</footer>',
  '    </section>',
  '  );',
  '}',
  '',
].join('\n');
function tempClassnamesRepo(edit) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-selftest-'));
  const root = path.join(dir, 'root');
  fs.mkdirSync(root);
  gitIn(root, 'init', '-q');
  putFiles(root, { 'app/card.tsx': CARD_TSX });
  gitIn(root, 'add', '-A');
  gitIn(root, 'commit', '-q', '-m', 'base');
  edit(root);
  return root;
}
const classnamesMovedRoot = tempClassnamesRepo((root) => {
  fs.mkdirSync(path.join(root, 'app', '(site)'));
  gitIn(root, 'mv', 'app/card.tsx', 'app/(site)/card.tsx');
});
const classnamesMovedChangedRoot = tempClassnamesRepo((root) => {
  fs.mkdirSync(path.join(root, 'app', '(site)'));
  gitIn(root, 'mv', 'app/card.tsx', 'app/(site)/card.tsx');
  putFiles(root, { 'app/(site)/card.tsx': CARD_TSX.replace('gap-4 p-6', 'gap-4 p-8') });
});
const classnamesUnchangedRoot = tempClassnamesRepo(() => {});

/**
 * 07 IN-07 fixture: a temp git repo with two --no-ff merge commits.
 * - tag merge-png: the merged branch added a Linux PNG under contact/.
 * - tag merge-text: the merged branch changed only e2e/visual/routes.spec.ts,
 *   while the first-parent branch added a PNG under photos/ before the merge.
 *   Diffed against the first parent the merge changes no PNG; diffed against
 *   the second parent it would show the photos/ PNG.
 * Nested one level down so the cleanup loop's path.dirname removes the mkdtemp
 * directory.
 */
function tempMergeRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-selftest-'));
  const root = path.join(dir, 'root');
  fs.mkdirSync(root);
  gitIn(root, 'init', '-q', '-b', 'main');
  const commit = (files, message) => {
    putFiles(root, files);
    gitIn(root, 'add', '-A');
    gitIn(root, 'commit', '-q', '-m', message);
  };
  commit({ 'e2e/visual/README.md': 'baselines\n', 'e2e/visual/routes.spec.ts': 'export {};\n' }, 'base');
  gitIn(root, 'checkout', '-q', '-b', 'side-png');
  commit({ [`${SNAP}/contact/375-reduced-visual-dark-linux.png`]: 'png-bytes\n' }, 'side: contact baseline');
  gitIn(root, 'checkout', '-q', 'main');
  commit({ 'notes.txt': 'main moves on\n' }, 'main: notes');
  gitIn(root, 'merge', '-q', '--no-ff', '-m', 'merge side-png', 'side-png');
  gitIn(root, 'tag', 'merge-png');
  gitIn(root, 'checkout', '-q', '-b', 'side-text');
  commit({ 'e2e/visual/routes.spec.ts': 'export const routes = [];\n' }, 'side: spec text');
  gitIn(root, 'checkout', '-q', 'main');
  commit({ [`${SNAP}/photos/375-reduced-visual-dark-linux.png`]: 'png-bytes\n' }, 'main: photos baseline');
  gitIn(root, 'merge', '-q', '--no-ff', '-m', 'merge side-text', 'side-text');
  gitIn(root, 'tag', 'merge-text');
  return root;
}
const snapshotMergeRoot = tempMergeRepo();

const PHOTO_DERIVE = path.join(repoRoot, 'scripts', 'photos', 'build-derivatives.mjs');
/** Every file under `root`, as a posix relative path -> its bytes. */
function snapshotTree(root) {
  const files = new Map();
  const walk = (dir) => {
    for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
      const abs = path.join(dir, d.name);
      if (d.isDirectory()) walk(abs);
      else files.set(path.relative(root, abs).split(path.sep).join('/'), fs.readFileSync(abs));
    }
  };
  walk(root);
  return files;
}
/** Null when `root` holds exactly the files in `before`, byte for byte; else what changed. */
function treeUnchanged(root, before) {
  const after = snapshotTree(root);
  const problems = [];
  for (const [rel, bytes] of before) {
    if (!after.has(rel)) problems.push(`${rel} was deleted`);
    else if (!after.get(rel).equals(bytes)) problems.push(`${rel} changed`);
  }
  for (const rel of after.keys()) if (!before.has(rel)) problems.push(`${rel} is new`);
  return problems.length ? `fixture tree changed: ${problems.join(', ')}` : null;
}
/**
 * G6 fixture (generated, no camera data): a temp root with two originals in
 * assets/photos-original/ (img-0001 a 32 x 24 sRGB JPEG, img-0002 bytes sharp
 * cannot decode), a sidecar listing both in ascending order with each file's
 * real sha256, one stale derivative in public/images/photos/ and an existing
 * data/generated/image-manifest.ts. The valid photo comes first, so a script
 * that writes as it encodes, or unlinks stale files before validating, changes
 * the tree. Built with top-level await because case setup hooks are synchronous.
 */
async function tempDeriveRoot() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-selftest-'));
  const root = path.join(dir, 'root');
  const valid = await sharp({ create: { width: 32, height: 24, channels: 3, background: { r: 90, g: 120, b: 150 } } })
    .jpeg()
    .toBuffer();
  const originals = { 'img-0001': valid, 'img-0002': Buffer.from('selftest: these bytes are not an image\n') };
  const put = (rel, bytes) => {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), bytes);
  };
  const photos = Object.entries(originals).map(([id, bytes]) => {
    put(`assets/photos-original/${id}.jpg`, bytes);
    return {
      id,
      file: `${id}.jpg`,
      sha256: crypto.createHash('sha256').update(bytes).digest('hex'),
      width: 32,
      height: 24,
      orientation: null,
      space: 'srgb',
      iccDescription: null,
      make: null,
      model: null,
      lens: null,
      focalLengthMm: null,
      fNumber: null,
      exposureTimeS: null,
      iso: null,
      dateTimeOriginal: null,
      offsetTimeOriginal: null,
      gps: null,
    };
  });
  put('data/photos/exif-sidecar.json', `${JSON.stringify({ schemaVersion: 1, photos }, null, 2)}\n`);
  put('public/images/photos/img-0001-640.0123456789.webp', await sharp(valid).webp().toBuffer());
  put('data/generated/image-manifest.ts', '// selftest: the committed manifest before the run\nexport const imageManifest = {} as const;\n');
  return root;
}
const photoDeriveRoot = await tempDeriveRoot();
const photoDeriveBefore = snapshotTree(photoDeriveRoot);

// 15-07 (DATA-10, D-01): photos:exif takes each original's id from the photo map.
const PHOTO_EXIF = path.join(repoRoot, 'scripts', 'photos', 'extract-exif.mjs');
const EXIF_SIDECAR_REL = 'data/photos/exif-sidecar.json';
/**
 * Extraction fixture (generated, no camera data): a temp root with two sharp
 * JPEGs in assets/photos-original/ (no EXIF, no GPS, no serial; nothing is copied
 * from the real originals) and a data/photos/photo-map.json mapping both, keys
 * sorted. DJI_0001.JPG is a name the old IMG_/R regex could never parse, and
 * IMG_0605.jpg is a second camera's file the regex would have called img-0605;
 * the map gives them img-9001 and img-9002. `mapEdit(map)` mutates the map
 * before it is written. No sidecar exists until a run writes one. Built with
 * top-level await because case setup hooks are synchronous; nested one level
 * down so the cleanup loop's path.dirname removes the mkdtemp directory.
 */
async function tempExifRoot({ mapEdit } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-selftest-'));
  const root = path.join(dir, 'root');
  const put = (rel, bytes) => {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), bytes);
  };
  const jpeg = (r) => sharp({ create: { width: 16, height: 12, channels: 3, background: { r, g: 110, b: 140 } } }).jpeg().toBuffer();
  put('assets/photos-original/DJI_0001.JPG', await jpeg(60));
  put('assets/photos-original/IMG_0605.jpg', await jpeg(180));
  const map = {
    schemaVersion: 1,
    photos: {
      'img-9001': { file: 'DJI_0001.JPG', region: 'zermatt', country: 'CH', precision: '4dp', kind: 'ground' },
      'img-9002': { file: 'IMG_0605.jpg', region: 'zermatt', country: 'CH', precision: '4dp', kind: 'ground' },
    },
  };
  if (mapEdit) mapEdit(map);
  put('data/photos/photo-map.json', `${JSON.stringify(map, null, 2)}\n`);
  return root;
}
const exifMappedRoot = await tempExifRoot();
const exifUnmappedRoot = await tempExifRoot({ mapEdit: (map) => delete map.photos['img-9002'] });
const exifDuplicateRoot = await tempExifRoot({
  mapEdit: (map) => {
    map.photos['img-9002'].file = 'DJI_0001.JPG';
  },
});
/** Null when each named file's sidecar entry carries the expected id; else what is wrong. */
function exifSidecarIds(root, expected) {
  const abs = path.join(root, EXIF_SIDECAR_REL);
  if (!fs.existsSync(abs)) return `${EXIF_SIDECAR_REL} was not written`;
  const { photos } = JSON.parse(fs.readFileSync(abs, 'utf-8'));
  const problems = [];
  for (const [file, id] of Object.entries(expected)) {
    const entry = photos.find((p) => p.file === file);
    if (!entry) problems.push(`no sidecar entry for ${file}`);
    else if (entry.id !== id) problems.push(`${file} has id ${entry.id}, expected ${id}`);
  }
  return problems.length ? problems.join('; ') : null;
}
/** A failed extraction writes no sidecar. */
const noExifSidecar = (root) => () =>
  fs.existsSync(path.join(root, EXIF_SIDECAR_REL)) ? `${EXIF_SIDECAR_REL} was written by a failing run` : null;

// 16-01 (DATA-14, D-01 to D-04): location privacy through both photo stages on
// generated JPEGs with hand-assembled EXIF GPS (15 D-23: generated data only).
const GEO_URL = pathToFileURL(path.join(repoRoot, 'lib', 'geo.ts')).href;
/**
 * The child's whole program, the same text for every call: module URL, function
 * name and argument lists arrive on stdin as JSON, so no value is ever part of
 * the code (CodeQL js/bad-code-sanitization).
 */
const CHILD_CODE =
  "let s = ''; for await (const c of process.stdin) s += c; const { url, fn, argLists } = JSON.parse(s); const m = await import(url); process.stdout.write(JSON.stringify(argLists.map((args) => m[fn](...args))));";
/**
 * `fn` of the module at `url` applied to each argument list of `argLists`
 * (spread), in a child node with the photo scripts' flag (importing a .ts module
 * here would print a module-type warning into every selftest run). Stdin also
 * keeps a long batch off the Windows command line. JSON round-trips a double
 * exactly. `what` names the call when the child fails.
 */
function callInChild(url, fn, argLists, what) {
  const r = spawnSync(process.execPath, [...PHOTO_NODE_ARGS, '--input-type=module', '-e', CHILD_CODE], { encoding: 'utf-8', input: JSON.stringify({ url, fn, argLists }) });
  if (r.status !== 0) throw new Error(`selftest: ${what} failed: ${r.error?.message ?? r.stderr}`);
  return JSON.parse(r.stdout);
}
/** `fn` of lib/geo.ts applied to each of `args`. */
function geoBatch(fn, args) {
  return callInChild(GEO_URL, fn, args.map((a) => [a]), `lib/geo.ts ${fn}`);
}
const geo = (fn, arg) => geoBatch(fn, [arg])[0];

// 16-09 (D-09): the plate grid dispatch in scripts/photos/plate-dem.mjs, which
// imports lib/geo.ts (EPSG:2056) and proj4 (EPSG:3035).
const PLATE_DEM_URL = pathToFileURL(path.join(repoRoot, 'scripts', 'photos', 'plate-dem.mjs')).href;
/** `fn` ('toGrid' or 'fromGrid') of plate-dem.mjs on `crs` for each of `args`. */
function plateGridBatch(fn, crs, args) {
  return callInChild(PLATE_DEM_URL, fn, args.map((a) => [crs, a]), `plate-dem.mjs ${fn} ${crs}`);
}
/** `fn` of plate-dem.mjs applied to each argument list of `argLists` (spread). */
function plateDemBatch(fn, argLists) {
  return callInChild(PLATE_DEM_URL, fn, argLists, `plate-dem.mjs ${fn}`);
}
/** Euclidean distance in metres between two grid points { e, n }. */
const gridDistance = (a, b) => Math.hypot(a.e - b.e, a.n - b.n);
/** The Ortler default plate, LV95 (EPSG:2056). */
const ORTLER_LV95 = { west: 2832000, south: 1150000, east: 2844000, north: 1162000 };
/** The Saalfelden default plate (RESEARCH Option A), EPSG:3035. */
const SAALFELDEN_LAEA = { west: 4529000, south: 2701000, east: 4541000, north: 2713000 };
/** Half-up rounding to `d` decimals, the extraction contract (16 D-01). */
const roundDp = (v, d) => Math.round(v * 10 ** d) / 10 ** d;
/** Half-up rounding to a multiple of `step` metres (16 D-03). */
const roundStep = (v, step) => Math.round(v / step) * step;
/** The privacy fixture plate's LV95 extent: 400 x 400 cells of 10 m. */
const PRIVACY_EXTENT = { west: 2600000, south: 1200000, east: 2604000, north: 1204000 };
/**
 * The fixture DEM's height in metres at easting `e`: a linear ramp rising 1 m per
 * 5 m east. Its value at every pixel centre (e = west + 10 x + 5) is a whole
 * number of decimetres (10,010 + 20 x), so the grey16 PNG stores it exactly and
 * a bilinear sample between the outermost centres equals this formula.
 */
const rampM = (e) => 1000 + (e - PRIVACY_EXTENT.west) / 5;
const insideExtent = ({ e, n }, x = PRIVACY_EXTENT) => e >= x.west && e <= x.east && n >= x.south && n <= x.north;
/** Throws when `v` lies within 0.01 m of a rounding boundary of `step` (a fixture choice must be unambiguous). */
function clearOfBoundary(v, step, what) {
  const r = ((v % step) + step) % step;
  if (Math.abs(r - step / 2) < 0.01) throw new Error(`selftest: ${what} lies on a ${step} m rounding boundary; pick another point`);
}
/**
 * Unsigned decimal degrees -> EXIF degrees, minutes and seconds (seconds in
 * millionths), plus the value extract-exif.mjs decodes from them, computed with
 * the same expression, so the "true" position a case asserts against is the
 * extraction's own input bit for bit.
 */
function toDms(v) {
  const a = Math.abs(v);
  let deg = Math.floor(a);
  let min = Math.floor((a - deg) * 60);
  let secM = Math.round(((a - deg) * 60 - min) * 60 * 1e6);
  if (secM >= 60e6) {
    secM -= 60e6;
    min += 1;
  }
  if (min >= 60) {
    min -= 60;
    deg += 1;
  }
  const decoded = deg / 1 + min / 1 / 60 + secM / 1000000 / 3600;
  return { rationals: [[deg, 1], [min, 1], [secM, 1000000]], decoded: v < 0 ? -decoded : decoded };
}
/**
 * A 16 x 12 sharp JPEG with a hand-assembled EXIF APP1 segment spliced after SOI:
 * little-endian TIFF, IFD0 with Make (when given) and a GPSInfo pointer (when
 * `lat` is given), and a GPS IFD with LatitudeRef/Latitude/LongitudeRef/Longitude
 * as rational degrees-minutes-seconds and AltitudeRef/Altitude (when `altM` is
 * given). Resolves to { bytes, lat, lon }, the decoded true position.
 */
async function gpsJpeg({ make = null, lat = null, lon = null, altM = null } = {}) {
  const base = await sharp({ create: { width: 16, height: 12, channels: 3, background: { r: 90, g: 120, b: 150 } } }).jpeg().toBuffer();
  const ifd0 = [];
  const gpsEntries = [];
  let decoded = { lat: null, lon: null };
  if (make !== null) ifd0.push({ tag: 0x010f, type: 2, data: Buffer.from(`${make}\0`, 'latin1') });
  if (lat !== null) {
    const la = toDms(lat);
    const lo = toDms(lon);
    decoded = { lat: la.decoded, lon: lo.decoded };
    const rational = (pairs) => {
      const b = Buffer.alloc(pairs.length * 8);
      pairs.forEach(([num, den], i) => {
        b.writeUInt32LE(num, i * 8);
        b.writeUInt32LE(den, i * 8 + 4);
      });
      return b;
    };
    gpsEntries.push({ tag: 0x0001, type: 2, data: Buffer.from(lat < 0 ? 'S\0' : 'N\0', 'latin1') });
    gpsEntries.push({ tag: 0x0002, type: 5, count: 3, data: rational(la.rationals) });
    gpsEntries.push({ tag: 0x0003, type: 2, data: Buffer.from(lon < 0 ? 'W\0' : 'E\0', 'latin1') });
    gpsEntries.push({ tag: 0x0004, type: 5, count: 3, data: rational(lo.rationals) });
    if (altM !== null) {
      gpsEntries.push({ tag: 0x0005, type: 1, data: Buffer.from([altM < 0 ? 1 : 0]) });
      gpsEntries.push({ tag: 0x0006, type: 5, count: 1, data: rational([[Math.round(Math.abs(altM) * 10), 10]]) });
    }
    ifd0.push({ tag: 0x8825, type: 4, gpsPointer: true });
  }
  // Lay out IFD0, then its out-of-line values, then the GPS IFD and its values.
  const ifdSize = (n) => 2 + n * 12 + 4;
  const chunks = [];
  let at = 8;
  const place = (bytes) => {
    const offset = at;
    chunks.push(bytes);
    at += bytes.length + (bytes.length % 2);
    if (bytes.length % 2) chunks.push(Buffer.alloc(1));
    return offset;
  };
  const writeIfd = (entries) => {
    const ifd = Buffer.alloc(ifdSize(entries.length));
    const ifdOffset = place(ifd);
    ifd.writeUInt16LE(entries.length, 0);
    entries.forEach((entry, i) => {
      const p = 2 + i * 12;
      ifd.writeUInt16LE(entry.tag, p);
      ifd.writeUInt16LE(entry.type, p + 2);
      if (entry.gpsPointer) {
        ifd.writeUInt32LE(1, p + 4);
        entry.patch = (value) => ifd.writeUInt32LE(value, p + 8);
        return;
      }
      ifd.writeUInt32LE(entry.count ?? entry.data.length, p + 4);
      if (entry.data.length <= 4) entry.data.copy(ifd, p + 8);
      else ifd.writeUInt32LE(place(entry.data), p + 8);
    });
    ifd.writeUInt32LE(0, 2 + entries.length * 12);
    return ifdOffset;
  };
  writeIfd(ifd0);
  if (gpsEntries.length) {
    const gpsOffset = writeIfd(gpsEntries);
    ifd0.find((e) => e.gpsPointer).patch(gpsOffset);
  }
  const header = Buffer.from([0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00]);
  const tiff = Buffer.concat([header, ...chunks]);
  const payload = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff]);
  const app1 = Buffer.alloc(4);
  app1.writeUInt16BE(0xffe1, 0);
  app1.writeUInt16BE(payload.length + 2, 2);
  return { bytes: Buffer.concat([base.subarray(0, 2), app1, payload, base.subarray(2)]), ...decoded };
}
/** The privacy fixture plate (2D, like the terrain fixture) and its region. */
const PRIVACY_PLATE = {
  id: 'fixture',
  prefix: 'fixture-',
  source: 'data/terrain/plates/fixture',
  home: false,
  threeD: false,
  outputs: { contours: ['hero', 'strip'], hillshade: [1100, 640] },
  strip: { centreN: 1202000 },
};
/** The 400 x 400 grey16 ramp DEM in decimetres (see rampM), built from a Uint16Array. */
async function privacyDem() {
  const n = 400;
  const u16 = new Uint16Array(n * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) u16[y * n + x] = Math.round(rampM(PRIVACY_EXTENT.west + 10 * x + 5) * 10);
  }
  // Pass the Uint16Array itself: a Buffer with raw depth 'ushort' corrupts silently (build-terrain.mjs encodeGrey16).
  return sharp(u16, { raw: { width: n, height: n, channels: 1 } }).toColourspace('grey16').png().toBuffer();
}
/** The privacy fixture's EPSG:3035 plate extent (16 D-09): 400 x 400 cells of 10 m, synthetic. */
const PRIVACY_LAEA_EXTENT = { west: 4000000, south: 2000000, east: 4004000, north: 2004000 };
/** The LAEA ramp: 1,000 m plus 1 m per 4 m east of the plate's west edge. */
const laeaRampM = (e) => 1000 + (e - PRIVACY_LAEA_EXTENT.west) / 4;
/**
 * At every pixel centre (e = west + 10 x + 5) the ramp ends in half a decimetre
 * (10,012.5 + 25 x dm), which the grey16 PNG stores rounded half-up, so the stored
 * DEM is this constant above laeaRampM everywhere. A constant offset keeps the
 * bilinear sample between centres exactly linear.
 */
const LAEA_RAMP_STORED_M = 0.05;
/** The height the plate DEM holds (and a bilinear sample returns) at easting `e`. */
const laeaDemM = (e) => laeaRampM(e) + LAEA_RAMP_STORED_M;
/** The privacy fixture's EPSG:3035 plate (2D) and its region. */
const PRIVACY_LAEA_PLATE = {
  id: 'fixture-laea',
  prefix: 'fixture-laea-',
  source: 'data/terrain/plates/fixture-laea',
  home: false,
  threeD: false,
  outputs: { contours: ['hero', 'strip'], hillshade: [1100, 640] },
  strip: { centreN: 2002000 },
};
/** The 400 x 400 grey16 LAEA ramp DEM in decimetres (laeaRampM, stored half-up). */
async function privacyLaeaDem() {
  const n = 400;
  const u16 = new Uint16Array(n * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) u16[y * n + x] = Math.round(laeaRampM(PRIVACY_LAEA_EXTENT.west + 10 * x + 5) * 10);
  }
  // Pass the Uint16Array itself: a Buffer with raw depth 'ushort' corrupts silently (build-terrain.mjs encodeGrey16).
  return sharp(u16, { raw: { width: n, height: n, channels: 1 } }).toColourspace('grey16').png().toBuffer();
}
const privacyTempRoots = [];
/**
 * A temp root for both photo stages: the real region and plate registries and
 * the Matterhorn source (the plate registry needs its home plate), plus a region
 * `fixture` on the plate `fixture` with the ramp DEM; the synthetic originals;
 * a photo map of only the synthetic records; and corrections giving each
 * synthetic id a film-scan medium and a year capture (so no camera EXIF is
 * needed), merged with `corrections[id]`. `records` maps an id to its photo-map
 * record plus `bytes`, the original. With `laeaPlate`, also a region
 * `fixture-laea` on the BEV-variant EPSG:3035 plate `fixture-laea` with the LAEA
 * ramp DEM (16 D-09); the Home list stays empty either way. Nested one level down
 * so the cleanup loop's path.dirname removes the mkdtemp directory.
 */
async function tempPrivacyRoot({ records, corrections = {}, laeaPlate = false }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-selftest-'));
  const root = path.join(dir, 'root');
  privacyTempRoots.push(root);
  const put = (rel, bytes) => {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), bytes);
  };
  const json = (value) => `${JSON.stringify(value, null, 2)}\n`;
  for (const rel of ['data/terrain/source/source.json', 'data/terrain/source/dem-10m.png']) put(rel, fs.readFileSync(path.join(repoRoot, rel)));
  const regions = JSON.parse(fs.readFileSync(path.join(repoRoot, 'data/regions/regions.json'), 'utf-8'));
  addRegion(regions, { id: 'fixture', name: 'Fixture', ...FIXTURE_REGION, plate: 'fixture' });
  if (laeaPlate) addRegion(regions, { id: 'fixture-laea', name: 'Fixture LAEA', ...FIXTURE_REGION, plate: PRIVACY_LAEA_PLATE.id });
  put('data/regions/regions.json', json(regions));
  const plates = JSON.parse(fs.readFileSync(path.join(repoRoot, 'data/terrain/plates.json'), 'utf-8'));
  plates.plates.push(PRIVACY_PLATE);
  if (laeaPlate) plates.plates.push(PRIVACY_LAEA_PLATE);
  put('data/terrain/plates.json', json(plates));
  if (laeaPlate) {
    const laeaPng = await privacyLaeaDem();
    put(`${PRIVACY_LAEA_PLATE.source}/dem-10m.png`, laeaPng);
    put(`${PRIVACY_LAEA_PLATE.source}/source.json`, json(bevFixtureSource({ extent: PRIVACY_LAEA_EXTENT, width: 400, height: 400, png: laeaPng })));
  }
  const png = await privacyDem();
  put(`${PRIVACY_PLATE.source}/dem-10m.png`, png);
  put(`${PRIVACY_PLATE.source}/source.json`, json({
    product: 'swissALTIRegio',
    stacItemUrl: 'https://example.invalid/fixture/stac-item',
    cogUrl: 'https://example.invalid/fixture/dem.tif',
    stacDatetime: '2026-05-28T00:00:00Z',
    stacUpdated: '2026-05-28T00:00:00Z',
    checksum: `1220${'0'.repeat(64)}`,
    edition: '2026-05',
    editionSource: 'stac:datetime',
    crs: 'EPSG:2056',
    heightSystem: 'LN02',
    extent: PRIVACY_EXTENT,
    cellM: 10,
    width: 400,
    height: 400,
    heightScale: 0.1,
    file: 'dem-10m.png',
    sha256: crypto.createHash('sha256').update(png).digest('hex'),
  }));
  const ids = Object.keys(records).sort();
  const map = { schemaVersion: 1, photos: {} };
  const fixes = { schemaVersion: 1, photos: {} };
  for (const id of ids) {
    const { bytes, ...record } = records[id];
    put(`assets/photos-original/${record.file}`, bytes);
    map.photos[id] = record;
    fixes.photos[id] = {
      medium: 'film-scan',
      captureOverride: { precision: 'year', year: 2020, source: 'Tim', reason: 'selftest: a generated JPEG has no camera date' },
      ...(corrections[id] ?? {}),
    };
  }
  put('data/photos/photo-map.json', json(map));
  put('data/photos/corrections.json', json(fixes));
  // 16-05: photos:build reads the Home list under --root. This photo map holds only
  // synthetic records, so no Home waypoint: an empty list (overwriting any copy)
  // keeps the Home-id check in place and writes an empty homePhotoFacts.
  put('data/home-waypoints.ts', 'export const homeWaypointIds = [];\n');
  return root;
}
/**
 * Runs photos:exif, then (when it passed) photos:build, in write mode on `root`.
 * Returns both results, their combined output, and the written sidecar entry and
 * generated fact of `id` (null when absent).
 */
function privacyRun(root, id) {
  const run = (script) => spawnSync(process.execPath, [...PHOTO_NODE_ARGS, script, '--root', root], { encoding: 'utf-8' });
  const exif = run(PHOTO_EXIF);
  const build = exif.status === 0 ? run(PHOTO_DATA) : null;
  const text = (r) => (r ? `${r.stdout ?? ''}${r.stderr ?? ''}` : '');
  return { exif, build, output: `${text(exif)}${text(build)}`, ...privacyWritten(root, id) };
}
/** The sidecar entry and generated fact of `id` written in `root` (null when absent). */
function privacyWritten(root, id) {
  const sidecarPath = path.join(root, EXIF_SIDECAR_REL);
  const entry = fs.existsSync(sidecarPath) ? JSON.parse(fs.readFileSync(sidecarPath, 'utf-8')).photos.find((p) => p.id === id) ?? null : null;
  const factsPath = path.join(root, 'data/generated/photos.ts');
  let fact = null;
  if (fs.existsSync(factsPath)) {
    const m = /export const photos = ([\s\S]*) as const;\s*$/.exec(fs.readFileSync(factsPath, 'utf-8'));
    fact = m ? JSON.parse(m[1]).find((p) => p.id === id) ?? null : null;
  }
  return { entry, fact };
}
/** Null when every [label, actual, expected] pair is equal (Object.is); else the first difference. */
function firstDifference(pairs) {
  for (const [label, actual, expected] of pairs) {
    if (!Object.is(actual, expected)) return `${label}: got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`;
  }
  return null;
}
/** A run that must pass both stages; null when it did, else the tail of its output. */
const bothPassed = ({ exif, build, output }) =>
  exif.status === 0 && build?.status === 0 ? null : `a stage failed (exif ${exif.status}, build ${build?.status ?? 'not run'}): ${output.trim().split('\n').slice(-3).join(' | ')}`;
/** The true position's fixed-decimal strings that must never appear in any output (D-12). */
const leaks = (output, values) => values.filter((s) => output.includes(s));
/**
 * The coarse-photo case shared by the 3dp tracer and the 2dp case: one synthetic
 * photo at LV95 `point` through both stages; asserts the sidecar is rounded before
 * the write with no GPS altitude and the true-spot ramp height rounded to `step`,
 * and the generated position is approximate and precision-tagged.
 */
async function coarseCase({ id, point, precision, d, step, radiusM, reasonPart }) {
  const truth = geo('lv95ToWgs84', point);
  const file = `${id.toUpperCase()}.jpg`;
  const jpeg = await gpsJpeg({ make: 'SELFTEST', lat: truth.lat, lon: truth.lon, altM: 1234.5 });
  const trueGrid = geo('wgs84ToLv95', { lat: jpeg.lat, lon: jpeg.lon });
  const ground = rampM(trueGrid.e);
  clearOfBoundary(ground, step, 'the true-spot ramp height');
  const rounded = { lat: roundDp(jpeg.lat, d), lon: roundDp(jpeg.lon, d) };
  if (!insideExtent(geo('wgs84ToLv95', rounded))) throw new Error('selftest: the rounded position leaves the fixture plate; pick another point');
  const root = await tempPrivacyRoot({ records: { [id]: { file, region: 'fixture', country: 'CH', precision, kind: 'ground', bytes: jpeg.bytes } } });
  const result = privacyRun(root, id);
  const failed = bothPassed(result);
  if (failed) return failed;
  const { entry, fact, output } = result;
  if (!entry?.gps || !fact?.position) return 'no sidecar GPS or no generated position was written';
  const leaked = leaks(output, [jpeg.lat.toFixed(5), jpeg.lon.toFixed(5)]);
  if (leaked.length) return `an output line holds the true position at 5 decimals (${leaked.length} strings)`;
  return firstDifference([
    ['sidecar lat', entry.gps.lat, rounded.lat],
    ['sidecar lon', entry.gps.lon, rounded.lon],
    ['sidecar altM', entry.gps.altM, null],
    ['sidecar groundM', entry.gps.groundM, roundStep(ground, step)],
    // 16-REVIEW WR-02: the height names the plate source it was sampled on.
    ['sidecar groundSourceSha256', entry.gps.groundSourceSha256, JSON.parse(fs.readFileSync(path.join(root, PRIVACY_PLATE.source, 'source.json'), 'utf-8')).sha256],
    ['position.approximate', fact.position.approximate, true],
    ['position.radiusM', fact.position.radiusM, radiusM],
    ['position.precision', fact.position.precision, precision],
    ['position.reason names the rounding', fact.position.reason?.includes(reasonPart), true],
    ['elevation.m', fact.elevation?.m, entry.gps.groundM],
  ]);
}

// scripts/terrain/: the plate registry through --root (DATA-11, 15-05 D-13)
const TERRAIN_BUILD = path.join(repoRoot, 'scripts', 'terrain', 'build-terrain.mjs');
const TERRAIN_PUBLIC = 'public/terrain';
/**
 * The Alps overview's inputs, read by every terrain build since 16-15: the 16-13
 * source and parameters, and the region registry (one outline per region).
 */
const TERRAIN_OVERVIEW_INPUTS = [
  'data/terrain/overview/source.json',
  'data/terrain/overview/dem.png',
  'data/terrain/overview.json',
  'data/regions/regions.json',
];
/** The overview's outputs: its server-only module and its contour file in public/terrain/. */
const OVERVIEW_MODULE = 'data/generated/overview.ts';
const OVERVIEW_CONTOURS_RE = /^overview-contours-alps\.[0-9a-f]{10}\.svg$/;
/**
 * Every file a terrain build reads or compares, besides public/terrain/ (copied
 * whole) and the plate sources: those follow data/terrain/plates.json through
 * plateSourceFiles(), so a newly registered plate needs no edit here (16-12).
 */
const TERRAIN_INPUTS = [
  'data/terrain/plates.json',
  'data/generated/terrain.ts',
  'data/generated/precache.json',
  'data/generated/plates.ts',
  'data/generated/home-plate.ts',
  // The Alps overview (16-15): built in the same run from its committed grid,
  // parameters and the region registry (one outline per region).
  ...TERRAIN_OVERVIEW_INPUTS,
  OVERVIEW_MODULE,
];
/** The modules a fixture plate must leave byte-equal (D-14, D-15): the home sheet module too (16-07). */
const TERRAIN_HOME_MODULES = ['data/generated/terrain.ts', 'data/generated/precache.json', 'data/generated/home-plate.ts'];
/** The synthetic second plate (D-13): a 2D plate with the declared output set (D-12). */
const FIXTURE_PLATE = {
  id: 'fixture',
  prefix: 'fixture-',
  source: 'data/terrain/plates/fixture',
  home: false,
  threeD: false,
  outputs: { contours: ['hero', 'strip'], hillshade: [1100, 640] },
  strip: { centreN: 1200500 },
};
/** The six files a 2D fixture plate with `prefix` builds, flat in public/terrain/ (D-11). */
const plateFileRes = (prefix) => [
  new RegExp(`^${prefix}contours-hero\\.[0-9a-f]{10}\\.svg$`),
  new RegExp(`^${prefix}contours-strip\\.[0-9a-f]{10}\\.svg$`),
  new RegExp(`^${prefix}hillshade-1100\\.[0-9a-f]{10}\\.avif$`),
  new RegExp(`^${prefix}hillshade-1100\\.[0-9a-f]{10}\\.webp$`),
  new RegExp(`^${prefix}hillshade-640\\.[0-9a-f]{10}\\.avif$`),
  new RegExp(`^${prefix}hillshade-640\\.[0-9a-f]{10}\\.webp$`),
];
const FIXTURE_FILES = plateFileRes(FIXTURE_PLATE.prefix);
/**
 * The synthetic BEV ALS DTM plate (16 D-09): a 2D plate on LAEA Europe
 * (EPSG:3035) over a synthetic extent, built from its own BEV-variant source.
 */
const LAEA_FIXTURE_PLATE = {
  id: 'fixture-laea',
  prefix: 'fixture-laea-',
  source: 'data/terrain/plates/fixture-laea',
  home: false,
  threeD: false,
  outputs: { contours: ['hero', 'strip'], hillshade: [1100, 640] },
  strip: { centreN: 2000500 },
};
const LAEA_FIXTURE_FILES = plateFileRes(LAEA_FIXTURE_PLATE.prefix);
/** The terrain fixture's synthetic EPSG:3035 extent: 100 x 100 cells of 10 m. */
const LAEA_FIXTURE_EXTENT = { west: 4000000, south: 2000000, east: 4001000, north: 2001000 };
/**
 * A BEV-variant source.json for a synthetic EPSG:3035 window: example.invalid
 * URLs, a selftest credit and the PNG's real sha256 (no real BEV record).
 */
function bevFixtureSource({ extent, width, height, png }) {
  return {
    product: 'BEV ALS DTM',
    tiles: [{ url: 'https://example.invalid/fixture-laea/tile.tif', contentLength: 1024, lastModified: 'Mon, 15 Sep 2025 00:00:00 GMT' }],
    doi: '10.0000/selftest-fixture',
    metadataUrl: 'https://example.invalid/fixture-laea/metadata',
    edition: '2025-09',
    editionSource: 'https://example.invalid/fixture-laea/metadata',
    crs: 'EPSG:3035',
    heightSystem: 'EVRF2000-AT',
    heightSystemEpsg: 'EPSG:9274',
    resampling: 'bilinear from overview level 3 (about 8 m) to 10 m cell centres',
    credit: 'selftest fixture',
    licence: 'CC BY 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
    extent,
    cellM: 10,
    width,
    height,
    heightScale: 0.1,
    file: 'dem-10m.png',
    sha256: crypto.createHash('sha256').update(png).digest('hex'),
  };
}
/**
 * The fixture DEM: 100 x 100 grey16 PNG bytes, a cosine hill from 1,500 m at the
 * corners to about 2,500 m at the centre, stored in decimetres (heightScale 0.1),
 * so 100 m contours exist. Synthetic, so no network and no real region data.
 */
async function fixtureDem() {
  const n = 100;
  const u16 = new Uint16Array(n * n);
  const rMax = Math.hypot(49.5, 49.5);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const r = Math.hypot(x - 49.5, y - 49.5) / rMax;
      u16[y * n + x] = Math.round((1500 + 1000 * (0.5 + 0.5 * Math.cos(Math.PI * r))) * 10);
    }
  }
  // Pass the Uint16Array itself: a Buffer with raw depth 'ushort' corrupts silently (build-terrain.mjs encodeGrey16).
  return sharp(u16, { raw: { width: n, height: n, channels: 1 } }).toColourspace('grey16').png().toBuffer();
}
/**
 * Copies the terrain build's inputs and every public/terrain/ file into a fresh
 * temp root. With `fixture`, writes the synthetic plate (its DEM and source.json
 * under data/terrain/plates/fixture/) and lists it in the copy's registry, before
 * matterhorn when `fixtureFirst` (registry order must change no Matterhorn byte).
 * With `bevFixture`, also writes the EPSG:3035 plate LAEA_FIXTURE_PLATE (the same
 * hill DEM, a BEV-variant source.json) and lists it last. `fixtureCentreN`
 * overrides the 2D fixture's strip.centreN (the 16 D-22 IN-05 and 16 IN-06 cases).
 * Async because sharp makes the DEM; nested one level down so the cleanup loop's
 * path.dirname removes the mkdtemp directory.
 */
async function tempTerrainRoot({ fixture = false, fixtureFirst = false, bevFixture = false, fixtureCentreN = null } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-selftest-'));
  const root = path.join(dir, 'root');
  const put = (rel, bytes) => {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), bytes);
  };
  const terrainFiles = fs
    .readdirSync(path.join(repoRoot, TERRAIN_PUBLIC), { withFileTypes: true })
    .filter((d) => d.isFile())
    .map((d) => `${TERRAIN_PUBLIC}/${d.name}`);
  for (const rel of [...TERRAIN_INPUTS, ...plateSourceFiles(), ...terrainFiles]) put(rel, fs.readFileSync(path.join(repoRoot, rel)));
  if (fixture) {
    const png = await fixtureDem();
    put(`${FIXTURE_PLATE.source}/dem-10m.png`, png);
    const source = {
      product: 'swissALTIRegio',
      stacItemUrl: 'https://example.invalid/fixture/stac-item',
      cogUrl: 'https://example.invalid/fixture/dem.tif',
      stacDatetime: '2026-05-28T00:00:00Z',
      stacUpdated: '2026-05-28T00:00:00Z',
      checksum: `1220${'0'.repeat(64)}`,
      edition: '2026-05',
      editionSource: 'stac:datetime',
      crs: 'EPSG:2056',
      heightSystem: 'LN02',
      extent: { west: 2600000, south: 1200000, east: 2601000, north: 1201000 },
      cellM: 10,
      width: 100,
      height: 100,
      heightScale: 0.1,
      file: 'dem-10m.png',
      sha256: crypto.createHash('sha256').update(png).digest('hex'),
    };
    put(`${FIXTURE_PLATE.source}/source.json`, `${JSON.stringify(source, null, 2)}\n`);
    const plate = fixtureCentreN === null ? FIXTURE_PLATE : { ...FIXTURE_PLATE, strip: { centreN: fixtureCentreN } };
    const registry = JSON.parse(fs.readFileSync(path.join(root, 'data/terrain/plates.json'), 'utf-8'));
    registry.plates = fixtureFirst ? [plate, ...registry.plates] : [...registry.plates, plate];
    put('data/terrain/plates.json', `${JSON.stringify(registry, null, 2)}\n`);
  }
  if (bevFixture) {
    const png = await fixtureDem();
    put(`${LAEA_FIXTURE_PLATE.source}/dem-10m.png`, png);
    const source = bevFixtureSource({ extent: LAEA_FIXTURE_EXTENT, width: 100, height: 100, png });
    put(`${LAEA_FIXTURE_PLATE.source}/source.json`, `${JSON.stringify(source, null, 2)}\n`);
    const registry = JSON.parse(fs.readFileSync(path.join(root, 'data/terrain/plates.json'), 'utf-8'));
    registry.plates.push(LAEA_FIXTURE_PLATE);
    put('data/terrain/plates.json', `${JSON.stringify(registry, null, 2)}\n`);
  }
  return root;
}
/** Runs the terrain build in write mode on `root`; null on success, else why it failed. */
function terrainWrite(root) {
  const r = spawnSync(process.execPath, [...PHOTO_NODE_ARGS, TERRAIN_BUILD, '--root', root], { encoding: 'utf-8' });
  if (r.status === 0) return null;
  return `terrain:build (write) on the fixture root exited ${r.status}: ${`${r.stdout ?? ''}${r.stderr ?? ''}`.trim().split('\n').slice(-5).join(' | ')}`;
}
/** The file names in `root`'s public/terrain/. */
const terrainListing = (root) => fs.readdirSync(path.join(root, TERRAIN_PUBLIC)).sort();
/** Each repo file in `rels` that differs in `root`, by name; null when all are byte-equal. */
function terrainBytesEqual(root, rels) {
  const differ = rels.filter((rel) => {
    const p = path.join(root, rel);
    return !fs.existsSync(p) || !fs.readFileSync(p).equals(fs.readFileSync(path.join(repoRoot, rel)));
  });
  return differ.length ? `not byte-equal to the repo: ${differ.join(', ')}` : null;
}
/** The plate ids of `root`'s generated plates.ts, in file order. */
function terrainPlateIds(root) {
  const text = fs.readFileSync(path.join(root, 'data/generated/plates.ts'), 'utf-8');
  const m = /export const plates = ([\s\S]*) as const;\s*$/.exec(text);
  return m ? Object.keys(JSON.parse(m[1])) : [];
}
/** The Matterhorn files the repo serves today (the nine D-15 names). */
const matterhornFiles = () => terrainListing(repoRoot).map((f) => `${TERRAIN_PUBLIC}/${f}`);
/**
 * The fixture case's assertions after a write run: Matterhorn files and the home
 * modules byte-equal, exactly the six prefixed files new, plates.ts lists both.
 */
function fixturePlateProblems(root, writeError, { plate = FIXTURE_PLATE, files = FIXTURE_FILES } = {}) {
  if (writeError) return writeError;
  const problems = [];
  const same = terrainBytesEqual(root, [...matterhornFiles(), ...TERRAIN_HOME_MODULES]);
  if (same) problems.push(same);
  const repoNames = new Set(terrainListing(repoRoot));
  const added = terrainListing(root).filter((f) => !repoNames.has(f));
  const unmatched = added.filter((f) => !files.some((re) => re.test(f)));
  if (unmatched.length) problems.push(`unexpected new files: ${unmatched.join(', ')}`);
  for (const re of files) {
    const n = added.filter((f) => re.test(f)).length;
    if (n !== 1) problems.push(`${n} files match ${re.source}, expected 1`);
  }
  if (added.some((f) => f.startsWith(`${plate.prefix}heightmap-`) || f.startsWith(`${plate.prefix}contours-map-`)))
    problems.push('a 2D plate got a heightmap or a map LOD (D-12)');
  // The registry's plates plus the fixture this root registered: a fixed list would fail once a real plate joins (16-12).
  const ids = terrainPlateIds(root);
  const expected = [...repoPlateIds(), plate.id].sort();
  if (JSON.stringify([...ids].sort()) !== JSON.stringify(expected))
    problems.push(`plates.ts lists ${ids.join(', ') || 'nothing'}, expected ${expected.join(', ')}`);
  return problems.length ? problems.join('; ') : null;
}
const terrainFixtureRoot = await tempTerrainRoot({ fixture: true, fixtureFirst: true });
let terrainFixtureWrite = null;
/** 16 D-09: a BEV ALS DTM plate on EPSG:3035 builds through the same builder. */
const terrainLaeaRoot = await tempTerrainRoot({ bevFixture: true });
let terrainLaeaWrite = null;
/** The `id` sheet of `root`'s generated plates.ts, or null. */
function terrainSheet(root, id) {
  const m = /export const plates = ([\s\S]*) as const;\s*$/.exec(fs.readFileSync(path.join(root, 'data/generated/plates.ts'), 'utf-8'));
  return m ? JSON.parse(m[1])[id] ?? null : null;
}
/** 16 D-22 IN-05: the 2D fixture's strip centre 1 km south of its extent. */
const terrainStripRoot = await tempTerrainRoot({ fixture: true, fixtureCentreN: 1199000 });
let terrainStripBefore = null;
/**
 * 16 IN-06: the 2D fixture's strip centre 40 m inside its south edge. Its 200 m
 * band, snapped to 100 m, would start at 1199900, below the extent.
 */
const terrainStripBandRoot = await tempTerrainRoot({ fixture: true, fixtureCentreN: 1200040 });
let terrainStripBandBefore = null;
/** 16 D-22 IN-06: a root whose terrain.ts is cut in half (unreadable to committedMeta). */
const terrainUnreadableRoot = await tempTerrainRoot();
{
  const meta = path.join(terrainUnreadableRoot, 'data/generated/terrain.ts');
  const text = fs.readFileSync(meta, 'utf-8');
  fs.writeFileSync(meta, text.slice(0, Math.floor(text.length / 2)));
}
let terrainUnreadableBefore = null;
/** Pitfall 4: a deleted prefixed file must be named by --check. */
const terrainMissingRoot = await tempTerrainRoot({ fixture: true });
let terrainMissingWrite = null;
let terrainMissingFile = null;
/** F15 / T-15-33: dropping a plate from the registry sweeps exactly its files. */
const terrainRemoveRoot = await tempTerrainRoot({ fixture: true });
let terrainRemoveWrite = null;
let terrainRemoveBuilt = 0;
/** 15 WR-01: a hillshade size dropped from a plate's outputs is named by --check and swept by a write. */
const FIXTURE_1100 = /^fixture-hillshade-1100\.[0-9a-f]{10}\.(avif|webp)$/;
/**
 * Builds the fixture plate in write mode, then drops 1100 from its declared
 * hillshade sizes in `root`'s registry. Returns the write error (or null) and
 * the 1100 file names that write produced.
 */
function terrainDropSize(root) {
  const writeError = terrainWrite(root);
  const dropped = terrainListing(root).filter((f) => FIXTURE_1100.test(f));
  const rel = path.join(root, 'data/terrain/plates.json');
  const registry = JSON.parse(fs.readFileSync(rel, 'utf-8'));
  for (const p of registry.plates) if (p.id === FIXTURE_PLATE.id) p.outputs.hillshade = [640];
  fs.writeFileSync(rel, `${JSON.stringify(registry, null, 2)}\n`);
  return { writeError, dropped };
}
const terrainDropCheckRoot = await tempTerrainRoot({ fixture: true });
let terrainDropCheck = { writeError: null, dropped: [] };
const terrainDropWriteRoot = await tempTerrainRoot({ fixture: true });
let terrainDropWrite = { writeError: null, dropped: [] };
/**
 * 16-15 (DATA-12, RESEARCH Pitfall 4): a copy of the repo whose overview outputs
 * are deleted before a write, so the write must rebuild them in the same run as
 * the plates, and the sweep must keep them.
 */
const terrainOverviewRoot = await tempTerrainRoot();
let terrainOverviewWrite = null;
/** The overview contour files in `root`'s public/terrain/. */
const overviewContourFiles = (root) => terrainListing(root).filter((f) => OVERVIEW_CONTOURS_RE.test(f));
/** Rewrites the JSON file `rel` under `root` through `edit` (which mutates the parsed value). */
function editRootJson(root, rel, edit) {
  const p = path.join(root, rel);
  const value = JSON.parse(fs.readFileSync(p, 'utf-8'));
  edit(value);
  fs.writeFileSync(p, `${JSON.stringify(value, null, 2)}\n`);
}
/** `root`'s generated overview as data, or null when unreadable. */
function overviewMeta(root) {
  const m = /export const overview = ([\s\S]*) as const;\s*$/.exec(fs.readFileSync(path.join(root, OVERVIEW_MODULE), 'utf-8'));
  return m ? JSON.parse(m[1]) : null;
}
/** DATA-12 edge "empty": an overview.json with two summits must fail before anything is written. */
const terrainTwoSummitsRoot = await tempTerrainRoot();
editRootJson(terrainTwoSummitsRoot, 'data/terrain/overview.json', (c) => {
  c.summits = c.summits.slice(0, 2);
});
/** D-17: a region whose plate is not registered has no extent to outline. */
const terrainNoPlateRoot = await tempTerrainRoot();
editRootJson(terrainNoPlateRoot, 'data/regions/regions.json', (r) => {
  r.regions[r.regions.length - 1].plate = 'unregistered';
});
/** DATA-12 edge "one region": a registry of one region still gets its one outline. */
const terrainOneRegionRoot = await tempTerrainRoot();
let terrainOneRegionWrite = null;

// scripts/terrain/fetch-*.mjs (16 D-09, D-28): only the argument refusals run here, offline.
// The fetchers are manual and networked (T-08-09); every case below exits during argument parsing.
const FETCH_DEM = path.join(repoRoot, 'scripts', 'terrain', 'fetch-dem.mjs');
const FETCH_BEV = path.join(repoRoot, 'scripts', 'terrain', 'fetch-bev.mjs');
/** The repository's data/terrain tree, which a refused fetch must leave byte-equal. */
const REPO_TERRAIN = path.join(repoRoot, 'data', 'terrain');
let fetchRepoBefore = null;
/** An empty --out directory a refused fetch must leave empty. */
const fetchOutRoot = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'guard-selftest-')), 'out');
fs.mkdirSync(fetchOutRoot);
/** Null when the empty --out directory is still empty. */
const fetchOutEmpty = () => {
  const left = fs.readdirSync(fetchOutRoot);
  return left.length ? `--out directory is not empty: ${left.join(', ')}` : null;
};

// tsconfig.jest.json type-checks every file Jest runs (GUARD-10, 15 WR-03): probe files in a temp copy of the configs.
const TSC = createRequire(import.meta.url).resolve('typescript/bin/tsc');
/** The jest.config.js testMatch the probes model; changing it means updating tsconfig.jest.json's include too. */
const JEST_TEST_MATCH = "testMatch: ['**/__tests__/**/*.[jt]s?(x)', '**/?(*.)+(spec|test).[jt]s?(x)'],";
/** TypeScript files that testMatch runs, inside and outside __tests__/ (e2e/ is in testPathIgnorePatterns). */
const JEST_RUN_PROBES = [
  'lib/__tests__/probe.ts',
  'components/__tests__/probe.tsx',
  'lib/probe.test.ts',
  'components/probe.test.tsx',
  'lib/probe.spec.ts',
  'components/probe.spec.tsx',
];
/** Files no Jest run reaches, which tsconfig.jest.json must leave to their own configs. */
const JEST_SKIP_PROBES = ['e2e/probe.spec.ts', 'scripts/guards/__selftest__/probe.test.ts'];
/** A plain source file: the base tsconfig.json checks it, tsconfig.jest.json does not. */
const SOURCE_PROBE = 'lib/probe.ts';
/** The files `tsc -p <config> --listFilesOnly` lists under `root`, as root-relative paths. */
function tscListFiles(root, config) {
  const r = spawnSync(process.execPath, [TSC, '-p', path.join(root, config), '--listFilesOnly'], { encoding: 'utf-8' });
  if (r.status !== 0) throw new Error(`tsc -p ${config} --listFilesOnly exited ${r.status}: ${`${r.stdout}${r.stderr}`.trim()}`);
  const marker = '/root/';
  return new Set(
    r.stdout
      .split(/\r?\n/)
      .map((f) => f.trim().replace(/\\/g, '/'))
      .filter((f) => f.includes(marker))
      .map((f) => f.slice(f.lastIndexOf(marker) + marker.length)),
  );
}
function jestTypeCheckCoverage() {
  const jestConfig = fs.readFileSync(path.join(repoRoot, 'jest.config.js'), 'utf-8');
  if (!jestConfig.includes(JEST_TEST_MATCH))
    return `jest.config.js no longer holds ${JEST_TEST_MATCH}; align tsconfig.jest.json's include and these probes with the new testMatch`;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-selftest-'));
  const root = path.join(dir, 'root');
  try {
    putFiles(root, {
      'tsconfig.json': fs.readFileSync(path.join(repoRoot, 'tsconfig.json'), 'utf-8'),
      'tsconfig.jest.json': fs.readFileSync(path.join(repoRoot, 'tsconfig.jest.json'), 'utf-8'),
      ...Object.fromEntries([...JEST_RUN_PROBES, ...JEST_SKIP_PROBES, SOURCE_PROBE].map((rel) => [rel, 'export {};\n'])),
    });
    const jestFiles = tscListFiles(root, 'tsconfig.jest.json');
    const baseFiles = tscListFiles(root, 'tsconfig.json');
    const problems = [];
    for (const rel of JEST_RUN_PROBES) {
      if (!jestFiles.has(rel)) problems.push(`tsconfig.jest.json does not type-check ${rel}, which Jest runs`);
      if (baseFiles.has(rel)) problems.push(`tsconfig.json also checks ${rel}, without the Jest globals`);
    }
    for (const rel of JEST_SKIP_PROBES) if (jestFiles.has(rel)) problems.push(`tsconfig.jest.json reaches ${rel}, which Jest does not run`);
    if (!baseFiles.has(SOURCE_PROBE) || jestFiles.has(SOURCE_PROBE)) problems.push(`${SOURCE_PROBE} should be checked by tsconfig.json only`);
    return problems.length ? problems.join('; ') : null;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// check-client-js.mjs (PERF-03): the chunk folders are built here, because a committed .js
// fixture would change its size with the line endings of the checkout.
const clientJsTempRoots = [];
/** Copies of scripts/ci, each with a link beside it (20 WR-04). */
const ciScriptTempRoots = [];
/** A budget of `bytes` in `files` files plus one allowance line per amount. */
const clientJsBudget = (bytes, allowances = [], files = 2) => ({
  base: { bytes, files, commit: 'abc1234', date: '2026-01-01', platform: 'selftest', runId: '1', method: 'selftest' },
  perPhaseAllowanceBytes: 4096,
  allowances: allowances.map((amount, i) => ({ phase: String(22 + i), bytes: amount, reason: 'selftest' })),
});
/**
 * A temp root with chunks/ holding `sizes` ({ name: bytes }; null for no folder) and, when given,
 * budget.json. Returns the arguments that point the check at both. Nested one level down so the
 * cleanup loop's path.dirname removes the mkdtemp directory.
 */
function clientJsArgs(sizes, budget) {
  const root = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'guard-selftest-')), 'root');
  clientJsTempRoots.push(root);
  fs.mkdirSync(sizes ? path.join(root, 'chunks') : root, { recursive: true });
  for (const [name, bytes] of Object.entries(sizes ?? {})) putFiles(root, { [`chunks/${name}`]: Buffer.alloc(bytes, 'x') });
  if (budget) putFiles(root, { 'budget.json': JSON.stringify(budget) });
  return ['--chunks', path.join(root, 'chunks'), '--budget', path.join(root, 'budget.json')];
}
/** Null when each [budget, field] is invalid with a problem that starts with `field`, else what differs. */
function allowanceProblems(pairs) {
  for (const [budget, field] of pairs) {
    const v = evaluateClientJs([{ name: 'a.js', bytes: 1 }], budget);
    if (v.verdict !== 'invalid' || !v.problem.startsWith(field)) return `${JSON.stringify(budget.allowances)}: ${JSON.stringify(v)}`;
  }
  return null;
}
/** Two valid allowance lines, the second one changed by `patch`. */
const secondAllowance = (patch) => {
  const budget = clientJsBudget(1000, [1, 1]);
  Object.assign(budget.allowances[1], patch);
  return budget;
};
/** 1,000 bytes of client JS in two files. */
const CLIENT_JS_1000 = { 'a.js': 700, 'nested/b.js': 300 };
/** Null when `fragments` start lines of `output` in this order and the last one starts its last line. */
function linesInOrder(output, fragments) {
  const lines = output.trimEnd().split(/\r?\n/).map((l) => l.trim());
  let from = 0;
  for (const fragment of fragments) {
    const at = lines.findIndex((l, i) => i >= from && l.startsWith(fragment));
    if (at === -1) return `no line starting "${fragment}" after line ${from}`;
    from = at + 1;
  }
  return from === lines.length ? null : `"${lines.at(-1)}" follows the verdict`;
}

// audit-gate.mjs (CI-06): the reports are npm's own shapes, trimmed, in audit-gate/reports.json. The pure
// functions get today's date and the maximum days as arguments; the runs get a stub in place of npm, so no
// case asks the registry.
const auditTempRoots = [];
/** A fresh copy of the fixture reports by name, so a case may change one. */
const auditReports = () => JSON.parse(fs.readFileSync(path.join(fixtures, 'audit-gate', 'reports.json'), 'utf-8'));
const AUDIT_TODAY = '2026-03-10';
/** An entry for the only advisory of prod-high, 30 days long and valid on AUDIT_TODAY, changed by `patch`. */
const auditException = (patch = {}) => ({
  ghsa: 'GHSA-2p57-rm9w-gvfp',
  package: 'ip',
  reason: 'selftest',
  added: '2026-03-01',
  expires: '2026-03-31',
  ...patch,
});
/** The two advisories of form-data in the report two-advisories, as entries. */
const FORM_DATA_EXCEPTIONS = ['GHSA-fjxv-7rqg-78g4', 'GHSA-hmw2-7cc7-3qxx'].map((ghsa) =>
  auditException({ ghsa, package: 'form-data' })
);
/** evaluate() for the reports `production` and `full` (names, or the reports themselves) on AUDIT_TODAY. */
function judgeAudit(production, { full = production, exceptions = [], maxDays = 30 } = {}) {
  const reports = auditReports();
  const pick = (report) => (typeof report === 'string' ? reports[report] : report);
  return evaluateAudit({ production: pick(production), full: pick(full), exceptions, today: AUDIT_TODAY, maxDays });
}
/** The ids of some advisories, in order. */
const auditIds = (advisories) => advisories.map((a) => a.id).join(' ');
/** Null when a list with these entries has one problem, which starts with `start`, and excepts nothing. */
function exceptionProblem(entry, start, maxDays) {
  const v = judgeAudit('prod-high', { exceptions: [entry], maxDays });
  return v.problems.length === 1 && v.problems[0].startsWith(start) && v.blocking.length === 1
    ? null
    : `${JSON.stringify(entry)}: ${JSON.stringify(v)}`;
}
/** A stand-in for npm: answers the n-th call of a kind with the n-th text, always exits 1, and hangs on null. */
const NPM_STUB = `const fs = require('fs');
const path = require('path');
const file = (name) => path.join(__dirname, name);
const kind = process.argv.includes('--omit=dev') ? 'production' : 'full';
fs.appendFileSync(file('calls.txt'), kind + '\\n');
fs.appendFileSync(file('argv.txt'), process.argv.slice(2).join(' ') + '\\n');
const n = fs.readFileSync(file('calls.txt'), 'utf-8').split('\\n').filter((l) => l === kind).length;
const answers = JSON.parse(fs.readFileSync(file('answers.json'), 'utf-8'))[kind];
const answer = answers[Math.min(n, answers.length) - 1];
if (answer === null) setTimeout(() => {}, 60000);
else process.stdout.write(answer);
process.exitCode = 1;
`;
/**
 * A temp folder with the stub, its answers and an exception list. `production` and `full` hold one answer per
 * call: a report name, a text as it is, or null for no answer; the last one repeats. `exceptions` is the parsed
 * list, a text, or null for no file.
 */
function auditStub({ production, full = production, exceptions = [] }) {
  const root = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'guard-selftest-')), 'root');
  auditTempRoots.push(root);
  const reports = auditReports();
  const texts = (answers) => answers.map((a) => (a !== null && Object.hasOwn(reports, a) ? JSON.stringify(reports[a]) : a));
  putFiles(root, {
    'npm-stub.cjs': NPM_STUB,
    'calls.txt': '',
    'answers.json': JSON.stringify({ production: texts(production), full: texts(full) }),
  });
  if (exceptions !== null) {
    putFiles(root, { 'exceptions.json': typeof exceptions === 'string' ? exceptions : JSON.stringify(exceptions) });
  }
  return {
    npm: path.join(root, 'npm-stub.cjs'),
    args: ['--exceptions', path.join(root, 'exceptions.json')],
    /** How often each report was asked for, as "production N, full N". */
    calls: () => {
      const lines = fs.readFileSync(path.join(root, 'calls.txt'), 'utf-8').split('\n');
      return ['production', 'full'].map((kind) => `${kind} ${lines.filter((l) => l === kind).length}`).join(', ');
    },
    /** The arguments of every call, one call per line. */
    argv: () => fs.readFileSync(path.join(root, 'argv.txt'), 'utf-8').trim(),
  };
}
/**
 * Runs the gate against a stub and compares the exit code, the calls (when given), one text that some output
 * line starts with per `lines`, and the first word of the last line. `also(output)` may add an error text.
 */
async function auditRun(answers, { code, last, calls, lines = [], options, also }) {
  const stub = auditStub(answers);
  const output = [];
  const exit = await runAuditGate(stub.args, {
    npm: stub.npm,
    backoffMs: 0,
    today: AUDIT_TODAY,
    log: (line) => output.push(line),
    ...options,
  });
  const text = output.join('\n');
  const missing = lines.find((start) => !text.split('\n').some((l) => l.startsWith(start)));
  const error =
    expectEqual('exit code', exit, code) ??
    (calls ? expectEqual('calls', stub.calls(), calls) : null) ??
    (missing ? `no line starts with "${missing}"` : null) ??
    expectEqual('last line', output.at(-1)?.split(' ')[0], last) ??
    also?.(text);
  return error ? `${error}\n${text}` : null;
}

// The CI wiring of the client-JS check, the smoke suite and the audit: these prove that ci.yml runs all three.
const BUDGET_RUN = 'npm run budget:client-js';
const BUDGET_SCRIPT = 'node scripts/ci/check-client-js.mjs';
const SMOKE_RUN = 'npx playwright test --project=smoke --fail-on-flaky-tests';
const AUDIT_RUN = 'npm run audit:gate';
const AUDIT_SCRIPT = 'node scripts/ci/audit-gate.mjs';
/**
 * The steps of ci.yml that must run. `step` names one in messages, `run` is its exact run line,
 * `afterBuild` says that it has to follow npm run build in the same job, and `script` is the
 * package.json script behind it with its exact command, where there is one.
 */
const BUDGET_GATE = { step: 'budget step', run: BUDGET_RUN, afterBuild: true, script: { name: 'budget:client-js', command: BUDGET_SCRIPT } };
const SMOKE_GATE = { step: 'smoke step', run: SMOKE_RUN, afterBuild: true };
const AUDIT_WIRING = { step: 'audit step', run: AUDIT_RUN, afterBuild: false, script: { name: 'audit:gate', command: AUDIT_SCRIPT } };
/** The other checks a pull request rests on (21 WR-04). Lint itself is rule 23 of the guard: this file runs in it. */
const PLAIN_CHECKS = [
  {
    step: 'type check step',
    run: 'npm run type-check',
    afterBuild: false,
    script: { name: 'type-check', command: 'tsc --noEmit && tsc -p tsconfig.jest.json && tsc -p tsconfig.e2e.json' },
  },
  { step: 'Jest step', run: 'npm test -- --coverage --json --outputFile=jest-results.json', afterBuild: false, script: { name: 'test', command: 'jest' } },
  {
    step: 'test-count step',
    run: 'npm run guard:tests',
    afterBuild: false,
    script: { name: 'guard:tests', command: 'node scripts/guards/test-count.mjs --jest jest-results.json' },
  },
];
/** The key of a YAML line (quoted or not) as [, indent, name, value], or null. */
const yamlKey = (line) => /^( *)["']?([\w-]+)["']?:(?: +(.*))?$/.exec(line);
/** `lines` cut before every line that starts a block at the indent of the first one. */
function yamlBlocks(lines) {
  const indent = lines[0]?.search(/\S/);
  const blocks = [];
  for (const line of lines) {
    if (line.search(/\S/) === indent) blocks.push([line]);
    else blocks.at(-1)?.push(line);
  }
  return blocks;
}
/** The lines below the key `name` among `lines` at `indent`, with its inline value first. */
function yamlBody(lines, indent, name) {
  const at = lines.findIndex((l) => yamlKey(l)?.[2] === name && yamlKey(l)[1].length === indent);
  if (at === -1) return null;
  const body = [yamlKey(lines[at])[3] ?? ''];
  for (const line of lines.slice(at + 1)) {
    const depth = line.search(/\S/);
    if (depth < indent || (depth === indent && !line.trimStart().startsWith('- '))) break;
    body.push(line);
  }
  return body;
}
/** True when the `defaults` key at `indent` among `lines` sets a shell, in block or flow notation. */
const hasDefaultShell = (lines, indent) => /(?<![\w-])shell["']? *:/.test(yamlBody(lines, indent, 'defaults')?.join('\n') ?? '');
/**
 * The problems with how ci.yml and package.json run `gate`; [] when some job in ci-ok.needs runs
 * exactly its run line, unconditionally, and after the build if the gate asks for that. No job id
 * is fixed, so the step may move. Comment lines are dropped first: a commented-out step is no step.
 */
function gateWiringProblems(workflow, pkg, gate) {
  const lines = workflow.split(/\r?\n/).map((l) => l.replace(/(^|\s)#.*$/, '').trimEnd()).filter(Boolean);
  const jobs = yamlBlocks(yamlBody(lines, 0, 'jobs')?.slice(1) ?? []).map(([head, ...body]) => ({
    id: yamlKey(head)?.[2],
    body,
    indent: body[0]?.search(/\S/),
  }));
  const ciOk = jobs.find((j) => j.id === 'ci-ok');
  const needs = (ciOk && yamlBody(ciOk.body, ciOk.indent, 'needs'))?.join(' ').match(/[\w-]+/g) ?? [];
  const problems = [];
  if (gate.script && pkg.scripts?.[gate.script.name] !== gate.script.command) problems.push(`package.json ${gate.script.name} is not "${gate.script.command}"`);
  const found = [];
  for (const job of jobs) {
    let built = false;
    for (const [first, ...rest] of yamlBlocks(yamlBody(job.body, job.indent, 'steps')?.slice(1) ?? [])) {
      const step = [first.replace('- ', '  '), ...rest];
      const indent = step[0].search(/\S/);
      // A plain value may continue on deeper lines (`| tee x` on the next one), so read all of it.
      const run = yamlBody(step, indent, 'run')
        ?.map((l) => l.trim())
        .filter((l) => !/^([|>][-+0-9]*)?$/.test(l))
        .join('\n')
        .replace(/^(["'])(.*)\1$/, '$2');
      if (run === 'npm run build') built = true;
      if (run !== gate.run) continue;
      const faults = [];
      if (gate.afterBuild && !built) faults.push('does not come after npm run build');
      for (const key of ['if', 'continue-on-error', 'shell']) {
        if (yamlBody(step, indent, key)) faults.push(`has ${key}:`);
      }
      if (yamlBody(job.body, job.indent, 'continue-on-error')) faults.push('is in a job with continue-on-error:');
      if (hasDefaultShell(job.body, job.indent)) faults.push('is in a job with a default shell (defaults: run: shell:)');
      if (hasDefaultShell(lines, 0)) faults.push('is in a workflow with a default shell (defaults: run: shell:)');
      if (!needs.includes(job.id)) faults.push('is in a job that ci-ok does not need');
      found.push(faults.map((fault) => `the ${gate.step} in ${job.id} ${fault}`));
    }
  }
  if (found.length === 0) problems.push(`no step runs exactly "${gate.run}"`);
  else if (!found.some((faults) => faults.length === 0)) problems.push(...found.flat());
  return problems;
}
/** The real ci.yml (with LF endings) and package.json. */
const gateWiring = () => ({
  workflow: fs.readFileSync(CI_YML, 'utf-8').replace(/\r\n/g, '\n'),
  pkg: JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf-8')),
});
/** The problems with `gate` in the real ci.yml, read with LF and with CRLF endings, as text or null. */
function realGateProblems(gate) {
  const { workflow, pkg } = gateWiring();
  const problems = [workflow, workflow.replace(/\n/g, '\r\n')].flatMap((text) => gateWiringProblems(text, pkg, gate));
  return problems.length ? problems.join('; ') : null;
}
/**
 * Copies of `workflow` (LF endings) in which the step of `gate` is lost or no longer counts, by
 * label, and `renamed`, a copy in which only its job has another id. `weakerRuns` adds run lines of
 * this gate, by label. Null when the workflow has no such run line.
 */
function gateCopies(workflow, gate, weakerRuns) {
  const line = new RegExp(`^( *(?:- )?)run: ${gate.run}$`, 'm').exec(workflow);
  if (!line) return null;
  const [run, lead] = line;
  const steps = [...workflow.matchAll(/^( *)- .*\n(?:\1 .*\n|\n)*/gm)];
  const step = steps.find((s) => s.index <= line.index && line.index < s.index + s[0].length);
  const build = steps.findLast((s) => s.index < step.index && /run: npm run build\n/.test(s[0]));
  const jobs = [...workflow.slice(0, line.index).matchAll(/^  ([\w-]+):$/gm)];
  const id = jobs.at(-1)[1];
  const word = new RegExp(`(?<![\\w-])${id}(?![\\w-])`);
  const addLine = (extra) => workflow.replace(run, () => `${run}\n${' '.repeat(lead.length)}${extra}`);
  const editRun = (to) => workflow.replace(run, () => `${lead}${to}`);
  const lost = {
    'step deleted': workflow.replace(step[0], ''),
    'step commented out': editRun(`# run: ${gate.run}`),
    ...Object.fromEntries(Object.entries(weakerRuns).map(([label, weaker]) => [label, editRun(`run: ${weaker}`)])),
    piped: editRun(`run: ${gate.run} | tee report.txt`),
    'piped on a continuation line': addLine('  | tee report.txt'),
    'failure ignored': editRun(`run: ${gate.run} || true`),
    'continue-on-error on the step': addLine('continue-on-error: true'),
    'if on the step': addLine('if: false'),
    'a shell of its own on the step': addLine('shell: bash -c "bash {0} || true"'),
    // `defaults: run: shell:` does the same as `shell` on the step, from two places and in two notations.
    'a default shell on the job': workflow.replace(jobs.at(-1)[0], (head) => `${head}\n    defaults:\n      run:\n        shell: bash -c "bash {0} || true"`),
    'a default shell on the job, as a flow map': workflow.replace(jobs.at(-1)[0], (head) => `${head}\n    defaults: { run: { "shell": 'bash -c "bash {0} || true"' } }`),
    'a default shell in the workflow': workflow.replace(/^jobs:$/m, (key) => `defaults:\n  run:\n    shell: bash -c "bash {0} || true"\n${key}`),
    'a default shell in the workflow, as a flow map': workflow.replace(/^jobs:$/m, (key) => `defaults: { run: { shell: 'bash -c "bash {0} || true"' } }\n${key}`),
    'continue-on-error on the job': workflow.replace(jobs.at(-1)[0], (head) => `${head}\n    continue-on-error: true`),
    ...(gate.afterBuild && { 'step before the build': build && workflow.replace(step[0], '').replace(build[0], () => step[0] + build[0]) }),
    'job not in ci-ok.needs': workflow.replace(/^  ci-ok:\n[\s\S]*/m, (ciOk) =>
      ciOk.replace(/needs:[^\n]*/, (needs) => needs.replace(new RegExp(`${word.source},? *`), ''))),
  };
  const renamed = workflow
    .replace(jobs.at(-1)[0], '  moved-job:')
    .replace(/^ +needs:.*$/gm, (needs) => needs.replace(word, 'moved-job'));
  return { lost, renamed };
}
/** Which lost copy of `gate` nobody would notice, or null. An edit that changes nothing would prove nothing, so it fails too. */
function unnoticedLoss(workflow, pkg, gate, lost) {
  for (const [label, text] of Object.entries(lost)) {
    if (!text || text === workflow) return `${label}: the mutation changed nothing`;
    if (gateWiringProblems(text, pkg, gate).length === 0) return `${label}: not reported`;
  }
  return null;
}

const cases = [
  {
    name: 'parity: good fixture passes',
    guard: PARITY,
    args: [],
    setup: () => {
      parityGoodRoot = tempParityRoot('good');
      return ['--root', parityGoodRoot];
    },
    expectExit: 0,
    expectOutput: ['parity: OK'],
  },
  {
    name: 'parity: bad fixture fails (npm install, node-version 20, container tag drift)',
    guard: PARITY,
    args: [],
    setup: () => {
      parityBadRoot = tempParityRoot('bad');
      return ['--root', parityBadRoot];
    },
    expectExit: 1,
    expectOutput: [
      'vercel.json: installCommand is "npm install"',
      '.node-version: contains "20"',
      'engines.node is "20.x"',
      `literal "node-version: '20'"`,
      'run step uses npm install instead of npm ci: npm install',
      'run step uses npm install instead of npm ci: npm i sharp',
      'Playwright image v1.58.0-noble does not match lockfile @playwright/test 1.60.0',
      'next 16.2.6 is below the floor 16.3.0',
      'framer-motion is a forbidden direct dependency',
    ],
  },
  {
    // 12 IN-12: the hoisted copies meet their floors, the nested copies do not
    name: 'parity: nested-floor fixture fails on nested lockfile copies below their floor (12 IN-12)',
    guard: PARITY,
    args: [],
    setup: () => {
      parityNestedFloorRoot = tempParityRoot('nested-floor');
      return ['--root', parityNestedFloorRoot];
    },
    expectExit: 1,
    expectOutput: [
      'next 16.1.4 at node_modules/eslint-config-next/node_modules/next is below the floor 16.2.0',
      'fflate 0.6.10 at node_modules/three-stdlib/node_modules/fflate is below the floor 0.6.11',
      'parity: 2 failure(s)',
    ],
  },
  {
    // 12 IN-12 (option A, per-line floors): a copy on a line with no floor fails,
    // lower or higher; the 0.6.11 and 0.8.3 copies meet their own lines' floors
    name: 'parity: unfloored-line fixture fails on lockfile copies whose version line has no floor (12 IN-12)',
    guard: PARITY,
    args: [],
    setup: () => {
      parityUnflooredLineRoot = tempParityRoot('unfloored-line');
      return ['--root', parityUnflooredLineRoot];
    },
    expectExit: 1,
    expectOutput: [
      'fflate 0.7.4 at node_modules/unzip-lite/node_modules/fflate has no floor for version line 0.7 (floors 0.6.11, 0.8.3)',
      'fflate 1.0.0 at node_modules/zip-next/node_modules/fflate has no floor for version line 1 (floors 0.6.11, 0.8.3)',
      'parity: 2 failure(s)',
    ],
  },
  {
    name: 'test-count: total equal to the baseline passes',
    guard: TEST_COUNT,
    args: ['--jest', tc('jest-66.json'), '--list', tc('list-25.json'), '--smoke', tc('smoke-good.json'), '--baseline', tc('baseline-91.json'), '--root', tc('clean')],
    expectExit: 0,
    expectOutput: ['test-count: jest 66 + e2e 25 = 91 (baseline 91)'],
  },
  {
    name: 'test-count: total one below the baseline fails',
    guard: TEST_COUNT,
    args: ['--jest', tc('jest-65.json'), '--list', tc('list-25.json'), '--smoke', tc('smoke-good.json'), '--baseline', tc('baseline-91.json'), '--root', tc('clean')],
    expectExit: 1,
    expectOutput: ['test-count: jest 65 + e2e 25 = 90 (baseline 91)', 'rewrite tests, never delete'],
  },
  {
    name: 'test-count: a spec listed under two projects counts once',
    guard: TEST_COUNT,
    args: ['--jest', tc('jest-66.json'), '--list', tc('list-25-two-projects.json'), '--smoke', tc('smoke-good.json'), '--baseline', tc('baseline-91.json'), '--root', tc('clean')],
    expectExit: 0,
    expectOutput: ['test-count: jest 66 + e2e 25 = 91 (baseline 91)'],
  },
  {
    name: 'test-count: a skipped Jest test fails',
    guard: TEST_COUNT,
    args: ['--jest', tc('jest-pending.json'), '--list', tc('list-25.json'), '--smoke', tc('smoke-good.json'), '--baseline', tc('baseline-91.json'), '--root', tc('clean')],
    expectExit: 1,
    expectOutput: ['1 skipped Jest test'],
  },
  {
    name: 'test-count: a test.only( call under e2e/ fails',
    guard: TEST_COUNT,
    args: ['--jest', tc('jest-66.json'), '--list', tc('list-25.json'), '--smoke', tc('smoke-good.json'), '--baseline', tc('baseline-91.json'), '--root', tc('focused')],
    expectExit: 1,
    expectOutput: ['focused/skipped call', 'x.ts:2'],
  },
  {
    name: 'test-count: --scan-only fails on a focused call under e2e/',
    guard: TEST_COUNT,
    args: ['--scan-only', '--root', tc('focused')],
    expectExit: 1,
    expectOutput: ['focused/skipped call', 'x.ts:2'],
  },
  {
    name: 'test-count: --scan-only fails on a .fixme( call under e2e/',
    guard: TEST_COUNT,
    args: ['--scan-only', '--root', tc('fixme')],
    expectExit: 1,
    expectOutput: ['focused/skipped call', 'y.ts:2', '.fixme('],
  },
  {
    name: 'test-count: --scan-only passes a clean tree',
    guard: TEST_COUNT,
    args: ['--scan-only', '--root', tc('clean')],
    expectExit: 0,
    expectOutput: ['test-count: scan OK'],
  },
  {
    name: 'test-count: --scan-only rejects --jest',
    guard: TEST_COUNT,
    args: ['--scan-only', '--jest', tc('jest-66.json')],
    expectExit: 1,
    expectOutput: ['--scan-only takes only --root'],
  },
  {
    name: 'test-count: --update with a lower total fails and leaves the baseline unchanged',
    guard: TEST_COUNT,
    args: ['--jest', tc('jest-65.json'), '--list', tc('list-25.json'), '--smoke', tc('smoke-good.json'), '--root', tc('clean'), '--update'],
    setup: () => {
      lowerUpdateBaseline = tempBaseline('baseline-91.json');
      return ['--baseline', lowerUpdateBaseline];
    },
    expectExit: 1,
    expectOutput: ['rewrite tests, never delete'],
    check: () =>
      fs.readFileSync(lowerUpdateBaseline, 'utf-8') === fs.readFileSync(tc('baseline-91.json'), 'utf-8')
        ? null
        : 'baseline copy was modified by a refused --update',
  },
  {
    name: 'test-count: --update with a higher total raises the baseline',
    guard: TEST_COUNT,
    args: ['--jest', tc('jest-66.json'), '--list', tc('list-25.json'), '--smoke', tc('smoke-good.json'), '--root', tc('clean'), '--update'],
    setup: () => {
      raiseUpdateBaseline = tempBaseline('baseline-90.json');
      return ['--baseline', raiseUpdateBaseline];
    },
    expectExit: 0,
    expectOutput: ['test-count: jest 66 + e2e 25 = 91 (baseline 90)'],
    check: () => {
      const written = JSON.parse(fs.readFileSync(raiseUpdateBaseline, 'utf-8'));
      return written.jest === 66 && written.e2e === 25 && written.total === 91 && typeof written.recordedAt === 'string'
        ? null
        : `baseline not raised: ${JSON.stringify(written)}`;
    },
  },
  ...SMOKE_LIST_CASES,
  {
    // GUARD-06: a jsx-a11y violation must fail lint (exit 1 with a jsx-a11y rule id).
    // ESLint exits 2 on a config or parse fault, so exit 1 plus the rule prefix proves the rule fired.
    name: 'a11y probe',
    guard: ESLINT,
    args: ['--stdin', '--stdin-filename', 'probe.tsx'],
    input: 'export const X = () => <div onClick={() => {}} />;\n',
    cwd: repoRoot,
    expectExit: 1,
    expectOutput: ['jsx-a11y/'],
  },
  {
    // A bare R3F <Canvas> has no error boundary: without WebGL it replaces the route (R3F >= 9.8).
    name: 'bare R3F Canvas import probe',
    guard: ESLINT,
    args: ['--stdin', '--stdin-filename', 'probe.tsx'],
    input: "import { Canvas } from '@react-three/fiber';\nexport const X = Canvas;\n",
    cwd: repoRoot,
    expectExit: 1,
    expectOutput: ['no-restricted-imports', 'SafeCanvas'],
  },
  {
    // DATA-01: generator libraries are build-time only and never reach shipped code.
    name: 'generator import ban: d3-contour in components/ fails',
    guard: ESLINT,
    args: ['--stdin', '--stdin-filename', 'components/probe.tsx'],
    input: "import { contours } from 'd3-contour';\nexport const X = contours;\n",
    cwd: repoRoot,
    expectExit: 1,
    expectOutput: ['no-restricted-imports', 'Build-time only'],
  },
  {
    name: 'generator import ban: d3-contour in scripts/**/*.mjs passes',
    guard: ESLINT,
    args: ['--stdin', '--stdin-filename', 'scripts/terrain/probe.mjs'],
    input: "import { contours } from 'd3-contour';\nexport const X = contours;\n",
    cwd: repoRoot,
    expectExit: 0,
  },
  {
    name: 'generator import ban: sharp in lib/ fails',
    guard: ESLINT,
    args: ['--stdin', '--stdin-filename', 'lib/probe.ts'],
    input: "import sharp from 'sharp';\nexport const X = sharp;\n",
    cwd: repoRoot,
    expectExit: 1,
    expectOutput: ['no-restricted-imports', 'Build-time only'],
  },
  {
    // The scripts/**/*.mjs override must restate the old bans (flat config replaces options).
    name: 'generator import ban: framer-motion in scripts/**/*.mjs still fails',
    guard: ESLINT,
    args: ['--stdin', '--stdin-filename', 'scripts/terrain/probe.mjs'],
    input: "import { motion } from 'framer-motion';\nexport const X = motion;\n",
    cwd: repoRoot,
    expectExit: 1,
    expectOutput: ['no-restricted-imports', 'motion/react'],
  },
  {
    name: 'same-classnames: entity escape, <a> to <Link> and a JSX comment are neutral',
    guard: SAME_CLASSNAMES,
    args: ['--files', sc('before.tsx.txt'), sc('after-neutral.tsx.txt')],
    expectExit: 0,
    expectOutput: ['same-classnames: OK'],
  },
  {
    name: 'same-classnames: a changed className literal fails',
    guard: SAME_CLASSNAMES,
    args: ['--files', sc('before.tsx.txt'), sc('after-changed.tsx.txt')],
    expectExit: 1,
    expectOutput: ['className literals differ', '- "flex gap-4 p-2"', '+ "flex gap-4 p-3"'],
  },
  {
    // 07 WR-04: a move used to show as D + A and was skipped, so nothing was compared
    name: 'same-classnames: a moved file with identical classNames is compared and passes (07 WR-04)',
    guard: SAME_CLASSNAMES,
    args: ['HEAD'],
    cwd: classnamesMovedRoot,
    expectExit: 0,
    expectOutput: ['same-classnames: OK (1 file(s) compared'],
  },
  {
    name: 'same-classnames: a moved file whose classNames changed fails (07 WR-04)',
    guard: SAME_CLASSNAMES,
    args: ['HEAD'],
    cwd: classnamesMovedChangedRoot,
    expectExit: 1,
    expectOutput: ['className literals differ: app/card.tsx -> app/(site)/card.tsx', '- "flex flex-col gap-4 p-6"', '+ "flex flex-col gap-4 p-8"'],
  },
  {
    name: 'same-classnames: a run that compared zero files fails (07 WR-04)',
    guard: SAME_CLASSNAMES,
    args: ['HEAD'],
    cwd: classnamesUnchangedRoot,
    expectExit: 1,
    expectOutput: ['same-classnames: compared 0 files'],
  },
  {
    name: 'visual-run: the runs of the named workflow file come newest first',
    fn: () => expectEqual('run ids', runsOf(runs, 'full-suite.yml').map((r) => r.id).join(','), '102,101'),
  },
  {
    name: 'visual-run: a successful Visual Regression job is pass',
    fn: () => visualCase(runs, { 102: 'jobs-pass.json' }, 'pass', 102, [102]),
  },
  {
    name: 'visual-run: a failed Visual Regression job is fail',
    fn: () => visualCase(runs, { 102: 'jobs-fail.json' }, 'fail', 102, [102]),
  },
  {
    name: 'visual-run: an in-progress job, or a running run without the job yet, is pending',
    fn: async () =>
      (await visualCase(runs, { 102: 'jobs-pending.json' }, 'pending', 102, [102])) ??
      (await visualCase(runs, { 102: 'jobs-no-visual.json' }, 'pending', 102, [102])),
  },
  {
    name: 'visual-run: no full-suite run, or a finished run without the job, is missing',
    fn: async () =>
      (await visualCase([], {}, 'missing', null, [])) ??
      (await visualCase(runsCompleted, { 102: 'jobs-no-visual.json' }, 'missing', 102, [102])),
  },
  // Phase 21 (D-20): the full suite can run in parts, so the newest run of a commit may not have compared a pixel.
  {
    name: 'visual-run: a passed comparison below a newer e2e-only run is pass and names the older run (D-20)',
    fn: () => visualCase(runsPartial, { 202: 'jobs-skipped.json', 201: 'jobs-pass.json' }, 'pass', 201, [202, 201]),
  },
  {
    name: 'visual-run: a newer e2e-only run that is still going does not hide a passed comparison (D-20)',
    fn: () =>
      visualCase(
        runsPartial.map((r) => (r.id === 202 ? { ...r, status: 'in_progress', conclusion: null } : r)),
        { 202: 'jobs-skipped.json', 201: 'jobs-pass.json' },
        'pass',
        201,
        [202, 201],
      ),
  },
  {
    name: 'visual-run: a failed comparison below a newer perf-only run is fail (D-20)',
    fn: () =>
      visualCase(
        runsPartial.map((r) => (r.id === 202 ? { ...r, name: 'Full suite (perf)' } : r)),
        { 202: 'jobs-skipped.json', 201: 'jobs-fail.json' },
        'fail',
        201,
        [202, 201],
      ),
  },
  {
    name: 'visual-run: only runs that skipped the job are missing (D-20)',
    fn: () => visualCase(runsPartial, { 202: 'jobs-skipped.json', 201: 'jobs-skipped.json' }, 'missing', null, [202, 201]),
  },
  {
    name: 'visual-run: the newest run without any jobs yet is pending, whatever an older run says',
    fn: () => visualCase(runs, { 102: null, 101: 'jobs-pass.json' }, 'pending', 102, [102]),
  },
  {
    name: 'visual-run: a cancelled Visual Regression job is fail',
    fn: async () => {
      const cancelled = vr('jobs-pass.json').jobs.map((j) => (j.name === VISUAL_JOB.job ? { ...j, conclusion: 'cancelled' } : j));
      return expectEqual('outcome', (await evaluate(runsCompleted, async () => cancelled, VISUAL_JOB)).outcome, 'fail');
    },
  },
  {
    name: 'visual-run: a run of another workflow file is ignored, even when it is named Full suite (all)',
    fn: () => visualCase(vr('runs-no-ci.json').workflow_runs, {}, 'missing', null, []),
  },
  {
    name: 'visual-run: no run older than the one that decided is asked for its jobs',
    fn: () =>
      visualCase(
        [...runsPartial, { ...runsPartial[0], id: 200, created_at: '2026-10-10T09:00:00Z' }],
        { 202: 'jobs-skipped.json', 201: 'jobs-pass.json' },
        'pass',
        201,
        [202, 201],
      ),
  },
  {
    name: 'visual-run: while waiting, a finished run that skipped the job is asked for its jobs once per attempt',
    fn: async () => {
      const asked = [];
      const jobsOf = rememberSkipped(jobsFrom({ 202: 'jobs-skipped.json', 201: 'jobs-pending.json' }, asked), VISUAL_JOB.job);
      const older = { ...runsPartial[0], status: 'in_progress', conclusion: null };
      const poll = (attempt) => evaluate([older, { ...runsPartial[1], run_attempt: attempt }], jobsOf, VISUAL_JOB);
      const outcomes = [];
      for (const attempt of [1, 1, 2, 2]) outcomes.push((await poll(attempt)).outcome);
      return (
        expectEqual('outcomes', outcomes.join(','), 'pending,pending,pending,pending') ??
        expectEqual('runs asked about', asked.join(','), '202,201,201,202,201,201')
      );
    },
  },
  {
    name: 'visual-run: MISSING names the start command only for Visual Regression in full-suite.yml (21 IN-01)',
    fn: () => {
      const line = (over) => missingLine({ ...VISUAL_JOB, sha: 'abc', ...over });
      const plain = (job, workflow) => `MISSING no "${job}" job ran in ${workflow} for abc`;
      return (
        expectEqual('default', line(), `${plain('Visual Regression', 'full-suite.yml')}; start it with: gh workflow run full-suite.yml --ref BRANCH -f part=visual`) ??
        expectEqual('--workflow ci.yml', line({ workflow: 'ci.yml' }), plain('Visual Regression', 'ci.yml')) ??
        expectEqual('--job', line({ job: 'Performance Budgets' }), plain('Performance Budgets', 'full-suite.yml'))
      );
    },
  },
  {
    name: 'snapshot-commit: linux PNGs inside an allowed subdirectory pass',
    fn: () =>
      snapshotCase(
        [
          snap('M', 'photos/375-reduced-visual-dark-linux.png'),
          snap('A', 'photos/768-reduced-visual-light-linux.png'),
          { status: 'M', path: 'e2e/visual/routes.spec.ts' },
        ],
        { allow: ['photos'] },
        true,
      ),
  },
  {
    name: 'snapshot-commit: a non-linux PNG fails even with --allow-all',
    fn: () => snapshotCase([snap('A', 'home/1440-reduced-visual-dark-win32.png')], { allowAll: true }, false, ['only -linux.png']),
  },
  {
    name: 'snapshot-commit: --none fails on any added or modified PNG',
    fn: () =>
      snapshotCase([snap('M', 'home/375-reduced-visual-dark-linux.png')], { none: true }, false, ['must not change PNGs']) ??
      snapshotCase([{ status: 'M', path: 'e2e/visual/routes.spec.ts' }], { none: true }, true),
  },
  {
    name: 'snapshot-commit: --some fails when no PNG changed',
    fn: () => snapshotCase([{ status: 'M', path: 'e2e/visual/README.md' }], { some: true, allowAll: true }, false, ['--some requires']),
  },
  {
    name: 'snapshot-commit: a PNG outside the allow-list fails unless --allow-all',
    fn: () =>
      snapshotCase([snap('M', 'contact/375-reduced-visual-dark-linux.png')], { allow: ['photos'] }, false, ['outside the allowed']) ??
      snapshotCase([snap('M', 'contact/375-reduced-visual-dark-linux.png')], { allowAll: true }, true),
  },
  {
    name: 'snapshot-commit: a deleted PNG fails unless --allow-deletions',
    fn: () =>
      snapshotCase([snap('D', 'photos/375-reduced-visual-light-linux.png')], { allowAll: true }, false, ['deleted']) ??
      snapshotCase([snap('D', 'photos/375-reduced-visual-light-linux.png')], { allowAll: true, allowDeletions: true }, true),
  },
  {
    name: 'snapshot-commit: a git failure exits 2, never a silent pass',
    guard: SNAPSHOT_COMMIT,
    args: ['--sha', 'no-such-rev-for-selftest', '--allow-all'],
    cwd: repoRoot,
    expectExit: 2,
    expectOutput: ['git show no-such-rev-for-selftest failed'],
  },
  {
    // 07 IN-07: a merge is read against its first parent, a single-parent or root commit with git show
    name: 'snapshot-commit: a merge commit is diffed against its first parent (07 IN-07)',
    fn: () => {
      const show = (sha) => ['show', '--no-renames', '--name-status', '--format=', sha, '--', 'e2e'];
      const same = (label, actual, expected) => expectEqual(label, JSON.stringify(actual), JSON.stringify(expected));
      return (
        same('merge', snapshotDiffArgs('m1', ['p1', 'p2']), ['diff', '--no-renames', '--name-status', 'p1', 'm1', '--', 'e2e']) ??
        same('single parent', snapshotDiffArgs('c1', ['p1']), show('c1')) ??
        same('root commit', snapshotDiffArgs('r1', []), show('r1'))
      );
    },
  },
  {
    name: 'snapshot-commit: a merge commit that brings in a PNG outside the allow-list fails (07 IN-07)',
    guard: SNAPSHOT_COMMIT,
    args: ['--sha', 'merge-png', '--allow', 'photos'],
    cwd: snapshotMergeRoot,
    expectExit: 1,
    expectOutput: [`${SNAP}/contact/375-reduced-visual-dark-linux.png: outside the allowed snapshot directories (--allow photos)`],
  },
  {
    name: 'snapshot-commit: a merge commit with no PNG change against its first parent passes --none (07 IN-07)',
    guard: SNAPSHOT_COMMIT,
    args: ['--sha', 'merge-text', '--none'],
    cwd: snapshotMergeRoot,
    expectExit: 0,
    expectOutput: ['snapshot-commit: OK (0 changed)'],
  },
  {
    name: 'client-js: a sum below the cap passes and prints total, files, base, cap and verdict in order (PERF-03)',
    guard: CLIENT_JS,
    args: [],
    setup: () => clientJsArgs(CLIENT_JS_1000, clientJsBudget(1200, [], 3)),
    expectExit: 0,
    check: (output) =>
      expectEqual('first line', output.split(/\r?\n/)[0], 'client-js: 1000 bytes in 2 files') ??
      linesInOrder(output, [
        'client-js: 1000 bytes in 2 files',
        '700 bytes',
        '300 bytes',
        'base: 1200 bytes in 3 files (commit abc1234), file count -1',
        'cap: 1200 bytes',
        'OK 200 bytes left under the cap',
      ]),
  },
  {
    name: 'client-js: a sum exactly at the cap passes with 0 bytes left',
    guard: CLIENT_JS,
    args: [],
    setup: () => clientJsArgs(CLIENT_JS_1000, clientJsBudget(1000)),
    expectExit: 0,
    expectOutput: ['OK 0 bytes left under the cap'],
  },
  {
    name: 'client-js: one byte over the cap fails and names the overage',
    guard: CLIENT_JS,
    args: [],
    setup: () => clientJsArgs(CLIENT_JS_1000, clientJsBudget(999)),
    expectExit: 1,
    expectOutput: ['FAIL 1 bytes over the cap'],
  },
  {
    name: 'client-js: two allowance lines raise the cap by their sum',
    guard: CLIENT_JS,
    args: [],
    setup: () => clientJsArgs(CLIENT_JS_1000, clientJsBudget(900, [60, 50])),
    expectExit: 0,
    expectOutput: ['cap: 1010 bytes', 'OK 10 bytes left under the cap'],
  },
  {
    name: 'client-js: the same files fail with only the first allowance line',
    guard: CLIENT_JS,
    args: [],
    setup: () => clientJsArgs(CLIENT_JS_1000, clientJsBudget(900, [60])),
    expectExit: 1,
    expectOutput: ['cap: 960 bytes', 'FAIL 40 bytes over the cap'],
  },
  {
    name: 'client-js: a missing chunks folder exits 2',
    guard: CLIENT_JS,
    args: [],
    setup: () => clientJsArgs(null, clientJsBudget(1000)),
    expectExit: 2,
    expectOutput: ['ERROR', 'chunks'],
  },
  {
    name: 'client-js: a missing chunks folder exits 2 with --report-only too',
    guard: CLIENT_JS,
    args: ['--report-only'],
    setup: () => clientJsArgs(null, clientJsBudget(1000)),
    expectExit: 2,
    expectOutput: ['ERROR', 'chunks'],
  },
  {
    name: 'client-js: a chunks folder without a .js file exits 2 even with --report-only',
    guard: CLIENT_JS,
    args: ['--report-only'],
    setup: () => clientJsArgs({ 'a.css': 10 }, clientJsBudget(1000)),
    expectExit: 2,
    expectOutput: ['ERROR', 'no client JS'],
  },
  {
    name: 'client-js: over the cap with --report-only exits 0 and still prints the overage',
    guard: CLIENT_JS,
    args: ['--report-only'],
    setup: () => clientJsArgs(CLIENT_JS_1000, clientJsBudget(990)),
    expectExit: 0,
    expectOutput: ['FAIL 10 bytes over the cap'],
  },
  {
    name: 'client-js: no budget file exits 2, after the measurement',
    guard: CLIENT_JS,
    args: [],
    setup: () => clientJsArgs(CLIENT_JS_1000),
    expectExit: 2,
    expectOutput: ['client-js: 1000 bytes in 2 files', 'ERROR', 'budget.json'],
  },
  {
    name: 'client-js: no budget file with --report-only exits 0 and says that no budget applies yet',
    guard: CLIENT_JS,
    args: ['--report-only'],
    setup: () => clientJsArgs(CLIENT_JS_1000),
    expectExit: 0,
    expectOutput: ['client-js: 1000 bytes in 2 files', 'no budget applies yet'],
  },
  {
    name: 'client-js: an invalid budget exits 2 even with --report-only',
    guard: CLIENT_JS,
    args: ['--report-only'],
    setup: () => clientJsArgs(CLIENT_JS_1000, clientJsBudget(1000.5)),
    expectExit: 2,
    expectOutput: ['ERROR', 'base.bytes'],
  },
  {
    name: 'client-js: a missing, negative, fractional or quoted number in any budget field is invalid',
    fn: () => {
      const fields = {
        'base.bytes': (b, v) => (b.base.bytes = v),
        'base.files': (b, v) => (b.base.files = v),
        perPhaseAllowanceBytes: (b, v) => (b.perPhaseAllowanceBytes = v),
        'allowances[1].bytes': (b, v) => (b.allowances[1].bytes = v),
      };
      const files = [{ name: 'a.js', bytes: 1 }];
      for (const [field, set] of Object.entries(fields)) {
        for (const value of [undefined, -1, 1.5, '4096']) {
          const budget = clientJsBudget(1000, [1, 1]);
          set(budget, value);
          const v = evaluateClientJs(files, budget);
          if (v.verdict !== 'invalid' || !v.problem.includes(field)) return `${field} = ${value}: ${JSON.stringify(v)}`;
        }
      }
      for (const budget of [null, {}, { ...clientJsBudget(1000), allowances: undefined }]) {
        const v = evaluateClientJs(files, budget);
        if (v.verdict !== 'invalid') return `${JSON.stringify(budget)}: ${JSON.stringify(v)}`;
      }
      return null;
    },
  },
  {
    name: 'client-js: an allowance line one byte over perPhaseAllowanceBytes exits 2 (20 WR-03)',
    guard: CLIENT_JS,
    args: [],
    setup: () => clientJsArgs(CLIENT_JS_1000, clientJsBudget(1000, [4097])),
    expectExit: 2,
    expectOutput: ['ERROR', 'allowances[0].bytes', '4097', '4096'],
  },
  {
    name: 'client-js: an allowance line of exactly perPhaseAllowanceBytes is valid',
    guard: CLIENT_JS,
    args: [],
    setup: () => clientJsArgs(CLIENT_JS_1000, clientJsBudget(1000, [4096])),
    expectExit: 0,
    expectOutput: ['OK 4096 bytes left under the cap'],
  },
  {
    name: 'client-js: an allowance line without a phase is invalid (20 WR-03)',
    fn: () => allowanceProblems([undefined, '', ' ', 22].map((phase) => [secondAllowance({ phase }), 'allowances[1].phase'])),
  },
  {
    name: 'client-js: an allowance line without a reason is invalid (20 WR-03)',
    fn: () => allowanceProblems([undefined, '', ' ', 22].map((reason) => [secondAllowance({ reason }), 'allowances[1].reason'])),
  },
  {
    name: 'client-js: a second allowance line for the same phase is invalid, also with a space around it (20 WR-03)',
    fn: () => allowanceProblems(['22', ' 22', '22 '].map((phase) => [secondAllowance({ phase }), 'allowances[1].phase'])),
  },
  {
    name: 'client-js: walk counts nested .js files and ignores .js.map and .css files',
    fn: () => {
      const [, dir] = clientJsArgs({ 'a.js': 5, 'a.js.map': 50, 'b.css': 60, 'app/deep/c.js': 7 });
      const found = walkClientJs(dir).sort((a, b) => a.bytes - b.bytes);
      return expectEqual('files', JSON.stringify(found), JSON.stringify([{ name: 'a.js', bytes: 5 }, { name: 'app/deep/c.js', bytes: 7 }]));
    },
  },
  {
    name: 'client-js: files are listed by size and then by name, whatever order they arrive in',
    fn: () => {
      const files = [{ name: 'a.js', bytes: 5 }, { name: 'c.js', bytes: 9 }, { name: 'B.js', bytes: 5 }, { name: 'b.js', bytes: 5 }];
      const names = (list) => evaluateClientJs(list, clientJsBudget(100)).listing.map((f) => f.name).join(' ');
      return (
        expectEqual('as given', names(files), 'c.js B.js a.js b.js') ??
        expectEqual('reversed', names([...files].reverse()), 'c.js B.js a.js b.js')
      );
    },
  },
  {
    name: 'client-js: an unknown argument exits 2',
    guard: CLIENT_JS,
    args: ['--report-onyl'],
    setup: () => clientJsArgs(CLIENT_JS_1000, clientJsBudget(1000)),
    expectExit: 2,
    expectOutput: ['unknown argument --report-onyl', 'usage:'],
  },
  {
    name: 'client-js: a flag without its value exits 2',
    guard: CLIENT_JS,
    args: ['--budget', '--report-only'],
    expectExit: 2,
    expectOutput: ['--budget needs a value', 'usage:'],
  },
  {
    name: 'client-js: ci.yml runs the budget check after the build, in a job CI OK needs (PERF-03)',
    fn: () => realGateProblems(BUDGET_GATE),
  },
  {
    name: 'client-js: a lost or weakened budget step is reported, a renamed job is not (PERF-03)',
    fn: () => {
      const { workflow, pkg } = gateWiring();
      const copies = gateCopies(workflow, BUDGET_GATE, { 'report-only': `${BUDGET_RUN} -- --report-only` });
      if (!copies) return 'no run line to mutate';
      const unnoticed = unnoticedLoss(workflow, pkg, BUDGET_GATE, copies.lost);
      if (unnoticed) return unnoticed;
      const script = { scripts: { ...pkg.scripts, 'budget:client-js': `${BUDGET_SCRIPT} --report-only` } };
      if (gateWiringProblems(workflow, script, BUDGET_GATE).length === 0) return 'changed package script: not reported';
      if (copies.renamed === workflow) return 'renamed job: the mutation changed nothing';
      const problems = gateWiringProblems(copies.renamed, pkg, BUDGET_GATE);
      return problems.length ? `renamed job: ${problems.join('; ')}` : null;
    },
  },
  ...PLAIN_CHECKS.flatMap((gate) => [
    { name: `plain-checks: ci.yml has the ${gate.step}, in a job CI OK needs (21 WR-04)`, fn: () => realGateProblems(gate) },
    {
      name: `plain-checks: a lost or weakened ${gate.step} is reported (21 WR-04)`,
      fn: () => {
        const { workflow, pkg } = gateWiring();
        const copies = gateCopies(workflow, gate, {});
        if (!copies) return 'no run line to mutate';
        const unnoticed = unnoticedLoss(workflow, pkg, gate, copies.lost);
        if (unnoticed) return unnoticed;
        const script = { scripts: { ...pkg.scripts, [gate.script.name]: `${gate.script.command} || true` } };
        return gateWiringProblems(workflow, script, gate).length === 0 ? 'weakened package script: not reported' : null;
      },
    },
  ]),
  {
    name: 'smoke-step: ci.yml runs the smoke suite after the build, in a job CI OK needs (CI-03)',
    fn: () => realGateProblems(SMOKE_GATE),
  },
  {
    name: 'smoke-step: a lost or weakened smoke step is reported (CI-03)',
    fn: () => {
      const { workflow, pkg } = gateWiring();
      const copies = gateCopies(workflow, SMOKE_GATE, { 'flaky tests allowed': SMOKE_RUN.replace(' --fail-on-flaky-tests', '') });
      return copies ? unnoticedLoss(workflow, pkg, SMOKE_GATE, copies.lost) : 'no run line to mutate';
    },
  },
  {
    name: 'audit-gate: a clean report passes, whatever the exit code of npm is (D-31)',
    fn: () =>
      auditRun({ production: ['clean'] }, {
        code: 0,
        last: 'OK',
        calls: 'production 1, full 1',
        also: (text) => (text.includes('::warning::') ? 'a clean report warns' : null),
      }),
  },
  {
    name: 'audit-gate: a production high fails and names id and package, and is never asked for again (D-31)',
    fn: () =>
      auditRun({ production: ['prod-high'] }, {
        code: 1,
        last: 'FAIL',
        calls: 'production 1, full 1',
        lines: ['blocking: high GHSA-2p57-rm9w-gvfp ip: '],
      }),
  },
  {
    name: 'audit-gate: a production critical fails and names id and package (D-31)',
    fn: () =>
      auditRun({ production: ['prod-critical'] }, {
        code: 1,
        last: 'FAIL',
        calls: 'production 1, full 1',
        lines: ['blocking: critical GHSA-xvch-5gv4-984h minimist: '],
      }),
  },
  {
    name: 'audit-gate: a production moderate passes with a warning (D-31)',
    fn: () =>
      auditRun({ production: ['prod-moderate'] }, {
        code: 0,
        last: 'OK',
        lines: ['production: moderate GHSA-p8p7-x288-28g6 request: ', '::warning::production advisories below high (1): GHSA-p8p7-x288-28g6 (request)'],
      }),
  },
  {
    name: 'audit-gate: a high in development only passes with a warning (D-31)',
    fn: () =>
      auditRun({ production: ['clean'], full: ['dev-only'] }, {
        code: 0,
        last: 'OK',
        lines: ['development: high GHSA-grv7-fg5c-xmjg braces: ', '::warning::development advisories (1): GHSA-grv7-fg5c-xmjg (braces)'],
      }),
  },
  {
    name: 'audit-gate: a failed production call is tried three times and exits 2 (D-31)',
    fn: () =>
      auditRun({ production: ['failed-call'] }, {
        code: 2,
        last: 'ERROR',
        calls: 'production 3, full 0',
        also: (text) => (text.includes('500 Internal Server Error') ? null : "npm's reason is not printed"),
      }),
  },
  {
    name: 'audit-gate: a failed call that recovers on the second try gives the verdict of the report (D-31)',
    fn: async () =>
      (await auditRun({ production: ['failed-call', 'clean'], full: ['clean'] }, { code: 0, last: 'OK', calls: 'production 2, full 1' })) ??
      auditRun({ production: ['failed-call', 'prod-high'], full: ['prod-high'] }, { code: 1, last: 'FAIL', calls: 'production 2, full 1' }),
  },
  {
    name: 'audit-gate: an answer that is no JSON counts as a failed call (D-31)',
    fn: () => auditRun({ production: ['<html>502 Bad Gateway</html>'] }, { code: 2, last: 'ERROR', calls: 'production 3, full 0' }),
  },
  {
    name: 'audit-gate: a valid exception lets its advisory pass and still lists it (D-31)',
    fn: () =>
      auditRun({ production: ['prod-high'], exceptions: [auditException()] }, {
        code: 0,
        last: 'OK',
        lines: ['excepted: high GHSA-2p57-rm9w-gvfp ip: '],
      }),
  },
  {
    name: 'audit-gate: an exception that expired yesterday fails, one that expires today passes (D-31)',
    fn: async () =>
      (await auditRun({ production: ['prod-high'], exceptions: [auditException({ expires: '2026-03-09' })] }, {
        code: 1,
        last: 'FAIL',
        lines: ['problem: exceptions[0].expires ', 'blocking: high '],
      })) ??
      auditRun({ production: ['prod-high'], exceptions: [auditException({ expires: AUDIT_TODAY })] }, { code: 0, last: 'OK' }),
  },
  {
    name: 'audit-gate: an exception without a reason fails and is named by its index and field (D-31)',
    fn: async () =>
      (await auditRun({ production: ['prod-high'], exceptions: [auditException({ reason: undefined })] }, {
        code: 1,
        last: 'FAIL',
        lines: ['problem: exceptions[0].reason '],
      })) ?? exceptionProblem(auditException({ reason: '  ' }), 'exceptions[0].reason '),
  },
  {
    name: 'audit-gate: a failed call for the development findings only warns, and hides no production finding (D-29)',
    fn: async () =>
      (await auditRun({ production: ['clean'], full: ['failed-call'] }, {
        code: 0,
        last: 'OK',
        calls: 'production 1, full 3',
        lines: ['::warning::the development findings are unknown'],
      })) ?? auditRun({ production: ['prod-high'], full: ['failed-call'] }, { code: 1, last: 'FAIL', calls: 'production 1, full 3' }),
  },
  {
    name: 'audit-gate: {} and an empty output count as a failed call',
    fn: async () => {
      for (const answer of ['{}', '']) {
        const error = await auditRun({ production: [answer] }, { code: 2, last: 'ERROR', calls: 'production 3, full 0' });
        if (error) return `${JSON.stringify(answer)}: ${error}`;
      }
      return null;
    },
  },
  {
    // Every attempt hangs, so a slow start of the stub can't change the verdict.
    name: 'audit-gate: a call that hangs past its time limit is stopped and counts as failed',
    fn: () =>
      auditRun({ production: [null] }, {
        code: 2,
        last: 'ERROR',
        options: { timeoutMs: 300, attempts: 2 },
        also: (text) => (text.includes('no answer within 0.3 s') && text.includes('after 2 attempts') ? null : 'the time limit is not named'),
      }),
  },
  {
    name: 'audit-gate: readReport takes a report and refuses every other shape with a reason',
    fn: () => {
      const reports = auditReports();
      for (const name of ['clean', 'prod-high', 'dev-only', 'two-advisories']) {
        if (!readReport(JSON.stringify(reports[name])).report) return `${name} was refused`;
      }
      const bad = {
        ...Object.fromEntries(['null', '[]', '7', 'npm error', '{"error":{"code":"ENOLOCK","summary":"no lockfile"}}'].map((t) => [t, t])),
        'the failed call': JSON.stringify(reports['failed-call']),
        'a report with an error key': JSON.stringify({ ...reports.clean, error: { summary: '', detail: '' } }),
        'a report without vulnerabilities': JSON.stringify({ ...reports.clean, vulnerabilities: undefined }),
        'a report without metadata.vulnerabilities': JSON.stringify({ ...reports.clean, metadata: {} }),
      };
      for (const [label, text] of Object.entries(bad)) {
        const { report, failed } = readReport(text);
        if (report || typeof failed !== 'string' || failed === '') return `${label}: ${JSON.stringify({ report, failed })}`;
      }
      return expectEqual('ENOLOCK reason', readReport(bad['{"error":{"code":"ENOLOCK","summary":"no lockfile"}}']).failed, 'no lockfile');
    },
  },
  {
    name: 'audit-gate: an exception takes out one advisory, a second one of the same package still fails',
    fn: () => {
      const [first, second] = FORM_DATA_EXCEPTIONS;
      return (
        expectEqual('no exception', auditIds(judgeAudit('two-advisories').blocking), `${first.ghsa} ${second.ghsa}`) ??
        expectEqual('first excepted', auditIds(judgeAudit('two-advisories', { exceptions: [first] }).blocking), second.ghsa) ??
        expectEqual('second excepted', auditIds(judgeAudit('two-advisories', { exceptions: [second] }).blocking), first.ghsa) ??
        expectEqual(
          'the same id for another package',
          auditIds(judgeAudit('two-advisories', { exceptions: [{ ...first, package: 'request' }, second] }).blocking),
          first.ghsa
        )
      );
    },
  },
  {
    name: 'audit-gate: a parent package needs no exception of its own',
    fn: () => {
      const v = judgeAudit('two-advisories', { exceptions: FORM_DATA_EXCEPTIONS });
      return v.blocking.length === 0 && v.problems.length === 0 && v.warnings.length === 0 && v.excepted.length === 2
        ? null
        : JSON.stringify(v);
    },
  },
  {
    name: 'audit-gate: an exception of exactly the maximum days is valid, one day more is not',
    fn: async () => {
      // Without a maxDays option, so MAX_EXCEPTION_DAYS decides.
      const length = (days) => {
        const expires = new Date(Date.parse(`${AUDIT_TODAY}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
        return { production: ['prod-high'], exceptions: [auditException({ added: AUDIT_TODAY, expires })] };
      };
      return (
        (await auditRun(length(MAX_EXCEPTION_DAYS), { code: 0, last: 'OK' })) ??
        auditRun(length(MAX_EXCEPTION_DAYS + 1), { code: 1, last: 'FAIL', lines: ['problem: exceptions[0].expires '] })
      );
    },
  },
  {
    name: 'audit-gate: an entry with a missing or wrong field, a date that is none or a future start is invalid',
    fn: () => {
      for (const [patch, field] of [
        [{ ghsa: undefined }, 'ghsa'],
        [{ ghsa: 'GHSA-2p57' }, 'ghsa'],
        [{ ghsa: 'x GHSA-2p57-rm9w-gvfp' }, 'ghsa'],
        [{ package: '' }, 'package'],
        [{ package: 7 }, 'package'],
        [{ added: undefined }, 'added'],
        [{ added: '2026-02-30' }, 'added'],
        [{ added: '2026-03-01T00:00:00Z' }, 'added'],
        [{ added: '2026-03-11' }, 'added'],
        [{ expires: undefined }, 'expires'],
        [{ expires: '2026-13-01' }, 'expires'],
        [{ expires: '31.03.2026' }, 'expires'],
      ]) {
        const error = exceptionProblem(auditException(patch), `exceptions[0].${field} `);
        if (error) return error;
      }
      for (const entry of [null, 'GHSA-2p57-rm9w-gvfp', []]) {
        const error = exceptionProblem(entry, 'exceptions[0]');
        if (error) return error;
      }
      return null;
    },
  },
  {
    name: 'audit-gate: the same advisory listed twice is invalid, and the second entry is named',
    fn: () => {
      const { problems } = judgeAudit('prod-high', { exceptions: [auditException(), auditException({ reason: 'again' })] });
      return problems.length === 1 && problems[0].startsWith('exceptions[1].ghsa ') ? null : JSON.stringify(problems);
    },
  },
  {
    name: 'audit-gate: with a maximum of 0 days every entry fails',
    fn: () =>
      exceptionProblem(auditException(), 'exceptions[0]', 0) ??
      exceptionProblem(auditException({ added: AUDIT_TODAY, expires: AUDIT_TODAY }), 'exceptions[0]', 0),
  },
  {
    name: 'audit-gate: an entry that matches no production advisory is a warning',
    fn: () => {
      for (const [production, full] of [
        ['clean', 'clean'],
        ['clean', 'prod-high'],
      ]) {
        const v = judgeAudit(production, { full, exceptions: [auditException()] });
        const said = v.warnings.filter((w) => w.includes('GHSA-2p57-rm9w-gvfp (ip)') && w.startsWith('exceptions without a production advisory'));
        if (v.problems.length || v.blocking.length || said.length !== 1) return `${production}, ${full}: ${JSON.stringify(v)}`;
      }
      return null;
    },
  },
  {
    name: 'audit-gate: an exception whose advisory has a fix by now is a warning',
    fn: () => {
      const exceptions = [auditException()];
      const before = judgeAudit('prod-high', { exceptions });
      if (before.warnings.length) return `without a fix: ${JSON.stringify(before.warnings)}`;
      for (const fix of [true, { name: 'ip', version: '3.0.0', isSemVerMajor: true }]) {
        const report = auditReports()['prod-high'];
        report.vulnerabilities.ip.fixAvailable = fix;
        const v = judgeAudit(report, { exceptions });
        if (v.problems.length || v.blocking.length || v.warnings.length !== 1 || !v.warnings[0].endsWith('GHSA-2p57-rm9w-gvfp (ip)')) {
          return `${JSON.stringify(fix)}: ${JSON.stringify(v)}`;
        }
      }
      return null;
    },
  },
  {
    name: 'audit-gate: a high or critical package without such an advisory behind it fails',
    fn: async () => {
      const reports = auditReports();
      const names = unexplained(reports['broken-via']).join(' ');
      const explained = ['prod-high', 'prod-critical', 'prod-moderate', 'two-advisories'].filter((n) => unexplained(reports[n]).length);
      const lost = [
        ['a via that points nowhere', { via: ['gone'] }],
        ['no via', { via: undefined }],
        ['only a moderate advisory', { via: [{ ...reports['prod-high'].vulnerabilities.ip.via[0], severity: 'moderate' }] }],
      ].filter(([, patch]) => {
        const report = auditReports()['prod-high'];
        Object.assign(report.vulnerabilities.ip, patch);
        return judgeAudit(report).problems.length !== 1;
      });
      return (
        expectEqual('broken-via', names, 'form-data request') ??
        (explained.length ? `reported although explained: ${explained.join(' ')}` : null) ??
        (lost.length ? `not reported: ${lost.map(([label]) => label).join(', ')}` : null) ??
        auditRun({ production: ['broken-via'] }, { code: 1, last: 'FAIL', lines: ['problem: '] })
      );
    },
  },
  {
    name: 'audit-gate: totals that name more high or critical packages than the entries fail, no other mismatch does (21 IN-02)',
    fn: async () => {
      const withTotals = (name, totals) => {
        const report = auditReports()[name];
        Object.assign(report.metadata.vulnerabilities, totals);
        return report;
      };
      for (const [name, totals, want] of [
        ['clean', { high: 3, total: 3 }, 1],
        ['clean', { critical: 1, total: 1 }, 1],
        ['prod-high', { high: 2, total: 2 }, 1],
        ['prod-moderate', { moderate: 0, high: 1 }, 1],
        ['clean', { moderate: 3, total: 3 }, 0],
        ['clean', { total: 3 }, 0],
        ['prod-high', { high: 0, total: 0 }, 0],
        ['prod-high', { high: 0, critical: 1 }, 0],
      ]) {
        const { problems } = judgeAudit(withTotals(name, totals), { full: 'clean' });
        if (problems.length !== want) return `${name} ${JSON.stringify(totals)}: ${JSON.stringify(problems)}`;
      }
      const answer = JSON.stringify(withTotals('clean', { high: 3, total: 3 }));
      return auditRun({ production: [answer] }, { code: 1, last: 'FAIL', calls: 'production 1, full 1', lines: ['problem: npm counts 3 '] });
    },
  },
  {
    name: 'audit-gate: a severity that npm does not use today fails, on the advisory and on the package',
    fn: () => {
      const report = auditReports()['prod-moderate'];
      report.vulnerabilities.request.severity = 'severe';
      const onPackage = judgeAudit(report);
      report.vulnerabilities.request.via[0].severity = 'severe';
      const onBoth = judgeAudit(report);
      return onPackage.problems.length === 1 && onBoth.blocking.length === 1 ? null : JSON.stringify({ onPackage, onBoth });
    },
  },
  {
    name: 'audit-gate: findings are listed by severity, id and package in any input order',
    fn: () => {
      const all = Object.values(auditReports()).flatMap((r) => Object.values(r.vulnerabilities ?? {}));
      // The same id for two packages, so the package decides.
      const twin = structuredClone(all.find((v) => v.name === 'ip'));
      Object.assign(twin, { name: 'ip-twin' });
      Object.assign(twin.via[0], { name: 'ip-twin' });
      const listed = (entries) => {
        const report = { vulnerabilities: Object.fromEntries(entries.map((v) => [v.name, v])) };
        const v = judgeAudit(report);
        return [...v.blocking, ...v.below].map((a) => `${a.severity} ${a.id} ${a.package}`).join('\n');
      };
      const broken = auditReports()['broken-via'].vulnerabilities;
      const entries = [...all.filter((v) => v.via.some((via) => via.title) && !Object.values(broken).includes(v)), twin];
      const want = [
        'critical GHSA-fjxv-7rqg-78g4 form-data',
        'critical GHSA-xvch-5gv4-984h minimist',
        'high GHSA-2p57-rm9w-gvfp ip',
        'high GHSA-2p57-rm9w-gvfp ip-twin',
        'high GHSA-grv7-fg5c-xmjg braces',
        'high GHSA-hmw2-7cc7-3qxx form-data',
        'moderate GHSA-p8p7-x288-28g6 request',
      ].join('\n');
      return expectEqual('as given', listed(entries), want) ?? expectEqual('reversed', listed(entries.toReversed()), want);
    },
  },
  {
    // GitHub reads `::` at the start of a line and `##[` anywhere in it as a command.
    name: 'audit-gate: text of an advisory never starts a line and holds no workflow command (T-21-36)',
    fn: async () => {
      const report = auditReports()['prod-high'];
      const [via] = report.vulnerabilities.ip.via;
      via.title = '::error::one\n::add-mask::two\r\n##[add-mask]three\u2028::stop-commands::four\u001b[2K';
      via.name = 'ip\n::error::five';
      const check = (text) => {
        const bad = text.split(/[\r\n\u2028]/).find((l) => (l.startsWith('::') && !l.startsWith('::warning::')) || l.includes('##['));
        if (bad) return `a command got through: ${JSON.stringify(bad)}`;
        if (text.includes('\u001b')) return 'a control character got through';
        const titled = text.split('\n').find((l) => l.startsWith('::warning::') && l.includes('stop-commands'));
        return titled ? `a warning holds the title: ${titled}` : null;
      };
      const failedCall = JSON.stringify({ message: 'boom\n::error::six ##[error]seven', error: {} });
      return (
        (await auditRun({ production: [JSON.stringify(report)] }, { code: 1, last: 'FAIL', also: check })) ??
        (await auditRun({ production: ['clean'], full: [JSON.stringify(report)] }, { code: 0, last: 'OK', also: check })) ??
        (await auditRun({ production: [failedCall] }, { code: 2, last: 'ERROR', also: check })) ??
        auditRun({ production: ['clean'], full: [failedCall] }, { code: 0, last: 'OK', also: check })
      );
    },
  },
  {
    name: 'audit-gate: a missing, unreadable or wrongly shaped exception list exits 2 before npm is asked',
    fn: async () => {
      for (const exceptions of [null, '', '[', '{}', 'null']) {
        const error = await auditRun({ production: ['clean'], exceptions }, { code: 2, last: 'ERROR', calls: 'production 0, full 0' });
        if (error) return `${JSON.stringify(exceptions)}: ${error}`;
      }
      return null;
    },
  },
  {
    name: 'audit-gate: an unknown argument exits 2',
    guard: AUDIT_GATE,
    args: ['--exception'],
    expectExit: 2,
    expectOutput: ['unknown argument --exception', 'usage:'],
  },
  {
    name: 'audit-gate: a flag without its value exits 2',
    guard: AUDIT_GATE,
    args: ['--exceptions'],
    expectExit: 2,
    expectOutput: ['--exceptions needs a value', 'usage:'],
  },
  {
    name: 'audit-gate: started as a script it asks the npm that runs it, and without one it exits 2 and names the npm script',
    fn: () => {
      const stub = auditStub({ production: ['prod-high'] });
      const start = (npm) => {
        const env = { ...process.env };
        delete env.npm_execpath;
        if (npm) env.npm_execpath = npm;
        const r = spawnSync(process.execPath, [AUDIT_GATE, ...stub.args], { encoding: 'utf-8', env });
        return { status: r.status, out: `${r.stdout ?? ''}${r.stderr ?? ''}` };
      };
      const withNpm = start(stub.npm);
      const without = start(null);
      return (
        expectEqual('exit code with npm', withNpm.status, 1) ??
        expectEqual('calls', stub.calls(), 'production 1, full 1') ??
        expectEqual('exit code without npm', without.status, 2) ??
        (without.out.includes('npm run audit:gate') ? null : `no hint in ${JSON.stringify(without.out)}`)
      );
    },
  },
  {
    // With either setting in .npmrc or the environment npm can report a clean tree over a lockfile with a high advisory.
    name: 'audit-gate: both calls override the npm settings offline and package-lock (21 WR-01)',
    fn: async () => {
      const stub = auditStub({ production: ['clean'] });
      await runAuditGate(stub.args, { npm: stub.npm, backoffMs: 0, today: AUDIT_TODAY, log: () => {} });
      const start = 'audit --json --offline=false --package-lock=true';
      return expectEqual('arguments', stub.argv(), `${start} --omit=dev\n${start} --include=dev`);
    },
  },
  {
    name: 'audit-gate: ci.yml runs the audit in a job CI OK needs (CI-06)',
    fn: () => realGateProblems(AUDIT_WIRING),
  },
  {
    name: 'audit-gate: a lost or weakened audit step is reported (CI-06)',
    fn: () => {
      const { workflow, pkg } = gateWiring();
      const copies = gateCopies(workflow, AUDIT_WIRING, {
        'another exception list': `${AUDIT_RUN} -- --exceptions other.json`,
        'npm audit itself': 'npm audit --omit=dev --audit-level=high',
      });
      if (!copies) return 'no run line to mutate';
      const unnoticed = unnoticedLoss(workflow, pkg, AUDIT_WIRING, copies.lost);
      if (unnoticed) return unnoticed;
      for (const command of [undefined, `${AUDIT_SCRIPT} || true`]) {
        const script = { scripts: { ...pkg.scripts, 'audit:gate': command } };
        if (gateWiringProblems(workflow, script, AUDIT_WIRING).length === 0) return `npm script ${command}: not reported`;
      }
      return null;
    },
  },
  {
    // A link to a copy, never to the repo: the cleanup loop deletes recursively.
    name: 'scripts/ci: every script runs through a linked folder (20 WR-04)',
    fn: () => {
      const root = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'guard-selftest-')), 'root');
      ciScriptTempRoots.push(root);
      const copy = path.join(root, 'ci');
      const link = path.join(root, 'link');
      fs.cpSync(path.join(repoRoot, 'scripts', 'ci'), copy, { recursive: true });
      // audit-gate.mjs takes its retry from the terrain scripts, one folder up and across.
      fs.mkdirSync(path.join(root, 'terrain'));
      fs.copyFileSync(path.join(repoRoot, 'scripts', 'terrain', 'fetch-retry.mjs'), path.join(root, 'terrain', 'fetch-retry.mjs'));
      fs.symlinkSync(copy, link, 'junction');
      const scripts = fs.readdirSync(copy).filter((name) => name.endsWith('.mjs'));
      const problems = [];
      for (const name of ['audit-gate.mjs', 'check-client-js.mjs', 'check-snapshot-commit.mjs', 'check-visual-run.mjs', 'classify-changes.mjs']) {
        if (!scripts.includes(name)) problems.push(`${name} is not in scripts/ci`);
      }
      for (const name of scripts) {
        for (const [label, dir, flags] of [
          ['directly', copy, []],
          ['through the link', link, []],
          ['through the link with --preserve-symlinks-main', link, ['--preserve-symlinks-main']],
        ]) {
          const r = spawnSync(process.execPath, [...flags, path.join(dir, name), '--bogus'], { encoding: 'utf-8', input: '' });
          const out = `${r.stdout ?? ''}${r.stderr ?? ''}`;
          if (!r.status || !out.includes('unknown argument --bogus')) {
            problems.push(`${name} started ${label}: exit ${r.status}, output ${JSON.stringify(out.slice(0, 200))}`);
          }
        }
      }
      return problems.length ? problems.join('; ') : null;
    },
  },
  {
    name: 'palette: semantic utilities, (c), the prompt glyph and a white utility at its ratchet pass',
    guard: PALETTE,
    args: ['--root', pal('good')],
    expectExit: 0,
    expectOutput: ['palette: OK'],
  },
  {
    name: 'palette: a dark: variant utility fails',
    guard: PALETTE,
    args: ['--root', pal('bad-dark')],
    expectExit: 1,
    expectOutput: ['app/page.tsx:3 dark dark:'],
  },
  {
    name: 'palette: a stock palette class inside an object map fails',
    guard: PALETTE,
    args: ['--root', pal('bad-stock')],
    expectExit: 1,
    expectOutput: ['app/badges.tsx:4 stock hover:text-red-500/80'],
  },
  {
    name: 'palette: directional borders, ring offsets and shadow-colour classes fail the stock and wb rules (07 WR-02)',
    guard: PALETTE,
    args: ['--root', pal('bad-directional')],
    expectExit: 1,
    expectOutput: [
      'app/page.tsx:7 stock border-t-red-500',
      'app/page.tsx:7 stock hover:border-x-cyan-400',
      'app/page.tsx:8 stock ring-offset-red-500',
      'app/page.tsx:8 stock inset-ring-blue-500',
      'app/page.tsx:9 stock drop-shadow-red-500',
      'app/page.tsx:9 stock inset-shadow-red-500',
      'app/page.tsx:9 stock text-shadow-red-500',
      'app/page.tsx:10 wb border-l-white/10',
      'app/page.tsx:10 wb ring-offset-white',
      'app/page.tsx:10 wb drop-shadow-black',
      'app/page.tsx wb 3 white/black utilities above the ratchet of 0',
      'palette: 11 violations',
    ],
  },
  {
    name: 'palette: one white/black utility above the ratchet fails',
    guard: PALETTE,
    args: ['--root', pal('bad-wb')],
    expectExit: 1,
    expectOutput: ['app/page.tsx wb 2 white/black utilities above the ratchet of 1', 'app/page.tsx:6 wb hover:bg-white/10'],
  },
  {
    name: 'palette: a white/black count below the ratchet fails until --update records it',
    guard: PALETTE,
    args: ['--root', pal('wb-tighten')],
    expectExit: 1,
    expectOutput: ['app/page.tsx wb 1 white/black utilities below the ratchet of 2', 'ratchet can tighten'],
  },
  {
    name: 'palette: a non-linux PNG under e2e/ fails',
    guard: PALETTE,
    args: ['--root', pal('bad-png')],
    expectExit: 1,
    expectOutput: ['e2e/x-win32.png:0 png'],
  },
  {
    name: 'palette: a git-ignored local -win32.png under e2e/ passes, so lint survives a local visual run (07 WR-03)',
    guard: PALETTE,
    args: [],
    setup: () => {
      pngIgnoredRoot = tempPngRoot({ stray: false });
      return ['--root', pngIgnoredRoot];
    },
    expectExit: 0,
    expectOutput: ['palette: OK'],
  },
  {
    name: 'palette: an untracked PNG under e2e/ that no rule ignores still fails beside an ignored one (07 WR-03)',
    guard: PALETTE,
    args: [],
    setup: () => {
      pngStrayRoot = tempPngRoot({ stray: true });
      return ['--root', pngStrayRoot];
    },
    expectExit: 1,
    expectOutput: ['e2e/stray.png:0 png', 'palette: 1 violations'],
  },
  {
    name: 'palette: an emoji in a data map fails',
    guard: PALETTE,
    args: ['--root', pal('bad-emoji')],
    expectExit: 1,
    expectOutput: ['data/tags.ts:3 emoji'],
  },
  {
    name: 'palette: --skip emoji turns the emoji rule off',
    guard: PALETTE,
    args: ['--root', pal('bad-emoji'), '--skip', 'emoji'],
    expectExit: 0,
    expectOutput: ['palette: OK'],
  },
  {
    name: 'palette: an emoji in a non-legacy component fails',
    guard: PALETTE,
    args: ['--root', pal('bad-emoji-component')],
    expectExit: 1,
    expectOutput: ['components/Badge.tsx:3 emoji ❤'],
  },
  {
    name: 'palette: the same emoji in an unimported components/Footer.tsx fails (no dead-file exemption)',
    guard: PALETTE,
    args: ['--root', pal('bad-emoji-former-dead')],
    expectExit: 1,
    expectOutput: ['components/Footer.tsx:3 emoji ❤', 'palette: 1 violations'],
  },
  {
    name: 'palette: an imported components/Footer.tsx fails on its emoji alone, with no importer line',
    guard: PALETTE,
    args: ['--root', pal('bad-emoji-former-dead-imported')],
    expectExit: 1,
    expectOutput: ['components/Footer.tsx:3 emoji ❤', 'palette: 1 violations'],
  },
  {
    name: 'palette: @custom-variant dark and a stock class in CSS @apply fail',
    guard: PALETTE,
    args: ['--root', pal('bad-variant')],
    expectExit: 1,
    expectOutput: ['app/globals.css:3 variant @custom-variant dark', 'app/globals.css:6 stock text-amber-400'],
  },
  {
    name: 'palette: a v1 alias name in a new shell file fails',
    guard: PALETTE,
    args: ['--root', pal('bad-v1names')],
    expectExit: 1,
    expectOutput: ['components/site/SiteNav.tsx:3 v1names frost-4'],
  },
  {
    name: 'palette: a v1 alias name in a live (non-shell) component fails',
    guard: PALETTE,
    args: ['--root', pal('bad-v1names-live')],
    expectExit: 1,
    expectOutput: ['components/Card.tsx:1 v1names frost-500'],
  },
  {
    name: 'palette: a v1 alias name in an unimported components/Header.tsx fails (no dead-file exemption)',
    guard: PALETTE,
    args: ['--root', pal('bad-v1names-former-dead')],
    expectExit: 1,
    expectOutput: ['components/Header.tsx:3 v1names snow-50', 'palette: 1 violations'],
  },
  {
    name: 'palette: a --color-<v1>-NNN alias definition line in app/globals.css fails (no alias exemption)',
    guard: PALETTE,
    args: ['--root', pal('bad-v1names-alias-defs')],
    expectExit: 1,
    expectOutput: [
      'app/globals.css:3 v1names alpine-950',
      'app/globals.css:4 v1names frost-600',
      'app/globals.css:5 v1names rust-400',
      'palette: 3 violations',
    ],
  },
  {
    name: 'palette: --update refuses a raise and leaves the ratchet unchanged',
    guard: PALETTE,
    args: ['--root', pal('bad-wb'), '--update'],
    setup: () => {
      raisePaletteRatchet = tempRatchet('bad-wb');
      return ['--ratchet', raisePaletteRatchet];
    },
    expectExit: 1,
    expectOutput: ['--update refused'],
    check: () =>
      fs.readFileSync(raisePaletteRatchet, 'utf-8') === fs.readFileSync(pal('bad-wb', 'palette-ratchet.json'), 'utf-8')
        ? null
        : 'ratchet copy was modified by a refused --update',
  },
  {
    name: 'palette: --update records a lower count',
    guard: PALETTE,
    args: ['--root', pal('wb-tighten'), '--update'],
    setup: () => {
      lowerPaletteRatchet = tempRatchet('wb-tighten');
      return ['--ratchet', lowerPaletteRatchet];
    },
    expectExit: 0,
    expectOutput: ['palette: ratchet written', 'palette: OK'],
    check: () => {
      const written = JSON.parse(fs.readFileSync(lowerPaletteRatchet, 'utf-8'));
      return written['app/page.tsx'] === 1 && Object.keys(written).length === 1
        ? null
        : `ratchet not lowered: ${JSON.stringify(written)}`;
    },
  },
  {
    name: 'identity: real record, derived author, in-word Portfolio and a record-driven components/Footer.tsx pass',
    guard: IDENTITY,
    args: ['--root', idf('good')],
    expectExit: 0,
    expectOutput: ['identity: OK'],
  },
  {
    name: 'identity: contact@example.com in a live component fails',
    guard: IDENTITY,
    args: ['--root', idf('bad-placeholder')],
    expectExit: 1,
    expectOutput: ['components/ContactCard.tsx:3 forbidden contact@example.com', 'identity: 1 violations'],
  },
  {
    name: 'identity: the split P + ortfolio wordmark fails',
    guard: IDENTITY,
    args: ['--root', idf('bad-wordmark')],
    expectExit: 1,
    expectOutput: ['components/Brand.tsx:6 forbidden split wordmark', 'identity: 1 violations'],
  },
  {
    name: 'identity: a package.json author that drifts from data/site.ts fails',
    guard: IDENTITY,
    args: ['--root', idf('bad-author')],
    expectExit: 1,
    expectOutput: ['package.json: author', 'expected "Tim Lui (https://github.com/tlex-web)"', 'identity: 1 violations'],
  },
  {
    name: 'identity: a bare https://linkedin.com in data/site.ts fails',
    guard: IDENTITY,
    args: ['--root', idf('bad-linkedin')],
    expectExit: 1,
    // Line 9: the fixture's url line (D-13, 12-25) sits above links.linkedin.
    expectOutput: [
      'data/site.ts:9 forbidden bare LinkedIn root href',
      'links.linkedin "https://linkedin.com" is not a full',
      'identity: 2 violations',
    ],
  },
  {
    name: 'identity: an example.com email in data/site.ts fails the shape check',
    guard: IDENTITY,
    args: ['--root', idf('bad-email')],
    expectExit: 1,
    expectOutput: ['data/site.ts: email "hello@example.com" is not a real address', 'identity: 1 violations'],
  },
  {
    name: 'identity: an http, trailing-slash example.com base url in data/site.ts fails the url rule (D-13)',
    guard: IDENTITY,
    args: ['--root', idf('bad-url')],
    expectExit: 1,
    expectOutput: ['data/site.ts: url "http://example.com/" is not an https origin', 'identity: 1 violations'],
  },
  {
    name: 'identity: v1 placeholders in components/Header.tsx and Footer.tsx fail like any file; their importers add nothing',
    guard: IDENTITY,
    args: ['--root', idf('bad-former-dead-files')],
    expectExit: 1,
    expectOutput: [
      'components/Footer.tsx:3 forbidden My Portfolio',
      'components/Header.tsx:6 forbidden split wordmark',
      'identity: 2 violations',
    ],
  },
  {
    name: 'legacy-dead-files: the list stays empty and the repository has no dead-file importer (VERIFY-01)',
    fn: () =>
      LEGACY_DEAD_FILES.length !== 0
        ? `LEGACY_DEAD_FILES must stay empty, got ${JSON.stringify(LEGACY_DEAD_FILES)}`
        : isLegacyDeadFile('components/Header.tsx') || assertNoImporters(repoRoot).length !== 0
          ? 'an empty list must exempt no file and report no importer'
          : null,
  },
  {
    name: 'served-images: a listed hashed WebP and strip SVG, both manifests and a clean derivative script pass',
    guard: SERVED,
    args: ['--root', si('good')],
    expectExit: 0,
    expectOutput: ['served-images: OK'],
  },
  {
    name: 'served-images: a JPEG with an EXIF GPS IFD fails the metadata rule',
    guard: SERVED,
    args: ['--root', si('bad-exif-gps')],
    expectExit: 1,
    expectOutput: ['public/images/a.jpg metadata: exif'],
  },
  {
    name: 'served-images: a JPEG with XMP but no EXIF fails the metadata rule',
    guard: SERVED,
    args: ['--root', si('bad-xmp-only')],
    expectExit: 1,
    expectOutput: ['public/images/x.jpg metadata: xmp'],
  },
  {
    name: 'served-images: a public/ WebP 2600 px wide fails the size rule',
    guard: SERVED,
    args: ['--root', si('bad-oversize')],
    expectExit: 1,
    expectOutput: ['public/images/big.webp oversize: 2600x1'],
  },
  {
    name: 'served-images: a public/ JPEG with orientation 6 fails the orientation rule',
    guard: SERVED,
    args: ['--root', si('bad-orientation')],
    expectExit: 1,
    expectOutput: ['public/images/o.jpg orientation: tag 6'],
  },
  {
    name: 'served-images: a raw camera file under public fails as unreadable',
    guard: SERVED,
    args: ['--root', si('bad-raw')],
    expectExit: 1,
    expectOutput: ['public/images/x.dng metadata: unreadable by sharp'],
  },
  {
    name: 'served-images: a terrain file whose name hash does not match its bytes fails',
    guard: SERVED,
    args: ['--root', si('bad-hash-name')],
    expectExit: 1,
    expectOutput: ['public/terrain/contours-strip.0000000000.svg hash-name: name hash 0000000000'],
  },
  {
    name: 'served-images: a correctly hashed SVG with a script element fails',
    guard: SERVED,
    args: ['--root', si('bad-svg-script')],
    expectExit: 1,
    expectOutput: ['svg-content: script element'],
  },
  {
    name: 'served-images: a hashed photo no manifest lists fails as an orphan',
    guard: SERVED,
    args: ['--root', si('bad-orphan')],
    expectExit: 1,
    expectOutput: ['public/images/photos/y-640.7a4b0211a0.webp orphan:'],
  },
  {
    name: 'served-images: a manifest URL with no file behind it fails as missing',
    guard: SERVED,
    args: ['--root', si('bad-missing')],
    expectExit: 1,
    expectOutput: ['public/images/photos/z-640.0123456789.webp missing: listed in data/generated/image-manifest.ts'],
  },
  {
    name: 'served-images: a scripts/photos call to withMetadata() fails',
    guard: SERVED,
    args: ['--root', si('bad-metadata-call')],
    expectExit: 1,
    expectOutput: ['scripts/photos/x.mjs metadata-call: line 2 calls .withMetadata()'],
  },
  {
    name: 'served-images: a clean faststart MP4 and its WebP poster, hashed and listed in the media manifest, pass',
    guard: SERVED,
    args: ['--root', si('good-mp4')],
    expectExit: 0,
    expectOutput: ['served-images: OK'],
  },
  {
    name: 'served-images: an MP4 with a planted creation_time and location fails the video rule',
    guard: SERVED,
    args: ['--root', si('bad-mp4-metadata')],
    expectExit: 1,
    expectOutput: [
      'public/media/coin-flip-toss.59f6287d49.mp4 video: mvhd timestamps not zero',
      'public/media/coin-flip-toss.59f6287d49.mp4 video: forbidden box loci',
      'public/media/coin-flip-toss.59f6287d49.mp4 video: metadata items in ilst',
    ],
  },
  {
    name: 'served-images: an MP4 with an AAC audio track fails the video rule',
    guard: SERVED,
    args: ['--root', si('bad-mp4-audio')],
    expectExit: 1,
    expectOutput: ['public/media/coin-flip-toss.4c95121c6a.mp4 video: tracks: vide,soun'],
  },
  {
    name: 'served-images: an MP4 without +faststart (mdat before moov) fails the video rule',
    guard: SERVED,
    args: ['--root', si('bad-mp4-order')],
    expectExit: 1,
    expectOutput: ['public/media/coin-flip-toss.08507707c1.mp4 video: moov must precede mdat'],
  },
  {
    name: 'served-images: an MP4 with a top-level uuid box fails the video rule',
    guard: SERVED,
    args: ['--root', si('bad-mp4-uuid')],
    expectExit: 1,
    expectOutput: ['public/media/coin-flip-toss.fe7f168ef1.mp4 video: forbidden box uuid'],
  },
  {
    name: 'served-images: an MP4 with an XMP packet in a udta XMP_ box fails the video and metadata rules',
    guard: SERVED,
    args: ['--root', si('bad-mp4-xmp')],
    expectExit: 1,
    expectOutput: [
      'public/media/coin-flip-toss.41c2fd1ba3.mp4 video: forbidden box XMP_',
      'public/media/coin-flip-toss.41c2fd1ba3.mp4 metadata: XMP packet marker in bytes, XMP namespace marker in bytes',
    ],
  },
  {
    name: 'served-images: a WebM under public/media fails as a non-MP4 video',
    guard: SERVED,
    args: ['--root', si('bad-video-format')],
    expectExit: 1,
    expectOutput: ['public/media/coin-flip-toss.eebff415df.webm video-format: only MP4 is served'],
  },
  {
    name: 'served-images: telemetry: a DJI .SRT sidecar fails',
    guard: SERVED,
    args: [],
    setup: () => ['--root', tempTelemetryRoot(['clips/DJI_0001.SRT'])],
    expectExit: 1,
    expectOutput: ['clips/DJI_0001.SRT telemetry:', 'served-images: 1 violations'],
  },
  {
    name: 'served-images: telemetry: every sidecar and track type fails in any case, GeoJSON passes',
    guard: SERVED,
    args: [],
    setup: () => ['--root', tempTelemetryRoot([...TELEMETRY_FILES, 'map.geojson'])],
    expectExit: 1,
    expectOutput: [...TELEMETRY_FILES.map((rel) => `${rel} telemetry:`), `served-images: ${TELEMETRY_FILES.length} violations`],
    check: (output) => (output.includes('map.geojson') ? 'the output names map.geojson, which must stay allowed (D-20)' : null),
  },
  {
    name: 'served-images: telemetry: an untracked unignored sidecar fails',
    guard: SERVED,
    args: [],
    cwd: telemetryUntrackedRepo,
    expectExit: 1,
    expectOutput: ['DJI_0001.SRT telemetry:', 'served-images: 1 violations'],
  },
  {
    name: 'served-images: telemetry: an ignored file under public/ fails',
    guard: SERVED,
    args: [],
    cwd: telemetryPublicRepo,
    expectExit: 1,
    expectOutput: ['public/flight.gpx telemetry:', 'served-images: 1 violations'],
  },
  {
    name: "served-images: telemetry: an ignored untracked original's sidecar passes",
    guard: SERVED,
    args: [],
    cwd: telemetryOriginalRepo,
    expectExit: 0,
    expectOutput: ['served-images: OK'],
  },
  {
    name: 'served-images: telemetry: a force-added sidecar under the originals folder fails',
    guard: SERVED,
    args: [],
    cwd: telemetryForcedRepo,
    expectExit: 1,
    expectOutput: ['assets/photos-original/route.KML telemetry:', 'served-images: 1 violations'],
  },
  {
    name: 'served-images: telemetry: outside a git work tree the scan fails, never a silent pass',
    guard: SERVED,
    args: [],
    cwd: telemetryNoGit.root,
    expectExit: 1,
    expectOutput: ['scope: git ls-files failed', 'served-images: 1 violations'],
    check: () => (telemetryNoGit.insideWorkTree ? `git finds a work tree at ${telemetryNoGit.root}, so this case proves nothing` : null),
  },
  ...TELEMETRY_TRACKS.map(({ name, handler, entry, kind }) => ({
    name: `served-images: an MP4 with a ${kind} track fails the video rule`,
    guard: SERVED,
    args: [],
    setup: () => ['--root', tempMp4TrackRoot(name, handler, entry)],
    expectExit: 1,
    expectOutput: [`clips/${name} video: tracks: vide,${handler}`, 'served-images: 1 violations'],
  })),
  ...TELEMETRY_TRACKS.map(({ handler, entry, kind }) => ({
    name: `mp4-boxes: checkMp4 reports only the track rule for a spliced ${kind} track (${handler}/${entry})`,
    fn: () => expectEqual('violations', checkMp4(withTrack(goodMp4(), trak(handler, entry))).join('; '), TRACK_MESSAGE(handler)),
  })),
  {
    name: 'mp4-boxes: the spliced telemetry clips are deterministic',
    fn: () => {
      const good = goodMp4();
      for (const { handler, entry, kind } of TELEMETRY_TRACKS) {
        const t = trak(handler, entry);
        const a = withTrack(goodMp4(), trak(handler, entry));
        const b = withTrack(goodMp4(), trak(handler, entry));
        if (Buffer.compare(a, b) !== 0) return `${kind}: two builds differ`;
        if (a.length !== good.length + t.length) return `${kind}: ${a.length} B, expected ${good.length} + ${t.length} B`;
        if (a.length !== 1348) return `${kind}: ${a.length} B, expected 1,348 B (15-RESEARCH measurement)`;
      }
      return null;
    },
  },
  // 19 D-12: the loop's own cap holds for its exact name directly in public/media/, and to the byte.
  ...[
    { title: 'saalfelden-loop passes at 2,000,000 B, above the general cap', size: 2_000_000 },
    { title: "the same bytes as coin-flip-toss fail: saalfelden-loop's cap is its own", id: 'coin-flip-toss', size: 2_000_000, over: 1572864 },
    { title: 'saalfelden-loop passes at exactly its cap, 3,735,552 B', size: 3_735_552 },
    { title: 'saalfelden-loop fails one byte over its cap', size: 3_735_553, over: 3735552 },
    { title: 'saalfelden-loop in public/clips/ gets the general cap', size: 2_000_000, dir: 'public/clips', over: 1572864 },
    { title: 'saalfelden-loop-2 gets the general cap', id: 'saalfelden-loop-2', size: 2_000_000, over: 1572864 },
  ].map(({ title, id = 'saalfelden-loop', size, dir, over }) => ({
    name: `served-images: clip cap: ${title}`,
    guard: SERVED,
    args: [],
    setup: () => ['--root', tempMediaRoot(id, paddedMp4(size), dir)],
    expectExit: over ? 1 : 0,
    expectOutput: over ? [`video: size ${size} B over ${over} B`, 'served-images: 1 violations'] : ['served-images: OK'],
  })),
  {
    name: "served-images: a DJI-shaped recording under saalfelden-loop's name fails on its tracks, position box and uuid box",
    guard: SERVED,
    args: [],
    setup: () => ['--root', tempMediaRoot('saalfelden-loop', djiShapedMp4())],
    expectExit: 1,
    expectOutput: ['video: forbidden box ©xyz', 'video: forbidden box uuid', 'video: tracks: vide,meta,meta,tmcd,vide', 'served-images: 3 violations'],
  },
  {
    name: 'mp4-boxes: the DJI-shaped clip is deterministic',
    fn: () => (Buffer.compare(djiShapedMp4(), djiShapedMp4()) === 0 ? null : 'two builds differ'),
  },
  {
    name: 'mp4-boxes: checkMp4 finds no violation in the clean fixture clip',
    fn: () => expectEqual('violations', checkMp4(goodMp4()).join('; '), ''),
  },
  {
    name: 'mp4-boxes: checkMp4 with a 100-byte budget reports the size',
    fn: () => expectEqual('violations', checkMp4(goodMp4(), { maxBytes: 100 }).join('; '), `size ${goodMp4().length} B over 100 B`),
  },
  {
    name: 'mp4-boxes: checkMp4 reports only the forbidden uuid box in the bad-mp4-uuid clip',
    fn: () => expectEqual('violations', checkMp4(fs.readFileSync(path.join(si('bad-mp4-uuid'), 'public', 'media', 'coin-flip-toss.fe7f168ef1.mp4'))).join('; '), 'forbidden box uuid'),
  },
  {
    name: 'mp4-boxes: checkMp4 reports only the forbidden XMP_ box in the bad-mp4-xmp clip',
    fn: () => expectEqual('violations', checkMp4(fs.readFileSync(path.join(si('bad-mp4-xmp'), 'public', 'media', 'coin-flip-toss.41c2fd1ba3.mp4'))).join('; '), 'forbidden box XMP_'),
  },
  {
    name: 'contrast: the real app/globals.css passes all 47 pairs (28 UI-SPEC + 4 accent-strong + 4 gallery + 1 toggle + 10 trail) in table order, each against its own threshold (07 IN-06)',
    fn: () => contrastTableCheck(path.join(repoRoot, 'app', 'globals.css')),
  },
  {
    name: 'contrast: the table check accepts other passing ratios (at-threshold.css), so retuning a passing token cannot fail it (07 IN-06)',
    fn: () => contrastTableCheck(con('at-threshold.css')),
  },
  {
    name: 'contrast: the table check fails when a pair drops below its threshold (low-ink.css) (07 IN-06)',
    fn: () => {
      const error = contrastTableCheck(con('low-ink.css'));
      return error?.includes('ink/surface 3 is below 4.5:1 (FAIL)') ? null : `expected the ink/surface pair to fail the check, got: ${error}`;
    },
  },
  {
    name: 'contrast: a pair exactly at 4.5:1 passes (inclusive raw-float threshold)',
    guard: CONTRAST,
    args: ['--css', con('at-threshold.css')],
    expectExit: 0,
    expectOutput: ['ink-muted/surface 4.50 4.5 PASS', 'ink-muted/surface-overlay 4.50 4.5 PASS', 'contrast: OK (47 pairs)'],
  },
  {
    name: 'contrast: a pair 0.01 below 4.5:1 fails',
    guard: CONTRAST,
    args: ['--css', con('below-threshold.css')],
    expectExit: 1,
    expectOutput: ['ink-muted/surface 4.49 4.5 FAIL'],
  },
  {
    name: 'contrast: --color-ink resolving to 3:1 on surface fails',
    guard: CONTRAST,
    args: ['--css', con('low-ink.css')],
    expectExit: 1,
    expectOutput: ['ink/surface 3.00 4.5 FAIL', 'contrast: 1 failures'],
  },
  {
    name: 'contrast: a waymark bar below 3:1 on its white neighbour fails (trail paint read from :root)',
    guard: CONTRAST,
    args: ['--css', con('low-trail.css')],
    expectExit: 1,
    expectOutput: ['trail-mountain/trail-blaze 1.40 3 FAIL', 'trail-alpine/trail-blaze 4.20 3 PASS', 'contrast: 1 failures'],
  },
  {
    name: 'contrast: an unknown --color-foo token fails',
    guard: CONTRAST,
    args: ['--css', con('unknown-token.css')],
    expectExit: 1,
    expectOutput: ['unknown token --color-foo'],
  },
  {
    name: 'contrast: a missing --color-danger fails its pairs',
    guard: CONTRAST,
    args: ['--css', con('missing-danger.css')],
    expectExit: 1,
    expectOutput: ['missing token for pair danger/surface', 'missing token for pair danger/surface-overlay'],
  },
  {
    name: 'contrast: a file with no :root or @theme block fails',
    guard: CONTRAST,
    args: ['--css', con('empty.css')],
    expectExit: 1,
    expectOutput: ['no :root or @theme block'],
  },
  {
    name: 'contrast: a var() cycle fails instead of recursing',
    guard: CONTRAST,
    args: ['--css', con('var-cycle.css')],
    expectExit: 1,
    expectOutput: ['var() cycle'],
  },
  {
    name: 'contrast: a :root nested in @media cannot mask a failing base token, and is reported (07 WR-01)',
    guard: CONTRAST,
    args: ['--css', con('media-override.css')],
    expectExit: 1,
    expectOutput: [
      'ink/surface 3.00 4.5 FAIL',
      ':root inside @media (prefers-color-scheme: light) declares --dim',
      'contrast: 2 failures',
    ],
  },
  {
    name: 'ci-ok.jq: push, all success, dependency-review skipped passes',
    fn: () => ciOkCase('push', needsOf({ 'dependency-review': 'skipped' }), 0),
  },
  {
    name: 'ci-ok.jq: pull_request, all five success passes',
    fn: () => ciOkCase('pull_request', needsOf(), 0),
  },
  {
    name: 'ci-ok.jq: pull_request with dependency-review skipped fails',
    fn: () => ciOkCase('pull_request', needsOf({ 'dependency-review': 'skipped' }), 1),
  },
  {
    name: 'ci-ok.jq: build-and-smoke failure fails',
    fn: () => ciOkCase('push', needsOf({ 'dependency-review': 'skipped', 'build-and-smoke': 'failure' }), 1),
  },
  {
    name: 'ci-ok.jq: unit-tests cancelled fails (a cancelled re-run never reports green)',
    fn: () => ciOkCase('pull_request', needsOf({ 'unit-tests': 'cancelled' }), 1),
  },
  {
    name: 'ci-ok.jq: build-and-smoke skipped on push fails (only dependency-review may skip)',
    fn: () => ciOkCase('push', needsOf({ 'dependency-review': 'skipped', 'build-and-smoke': 'skipped' }), 1),
  },
  {
    name: 'ci-ok.jq: an empty needs object fails',
    fn: () => ciOkCase('push', {}, 1),
  },
  {
    name: 'ci-ok.jq: needs without changes fails even when every other job succeeded',
    fn: () => ciOkCase('pull_request', needsOf({ changes: null }), 1),
  },
  {
    name: 'ci-ok.jq: docs-only pull_request with the four heavy jobs skipped passes',
    fn: () => ciOkCase('pull_request', needsOf(allHeavy('skipped'), 'true'), 0),
  },
  {
    name: 'ci-ok.jq: docs-only push with the heavy jobs and dependency-review skipped passes',
    fn: () => ciOkCase('push', needsOf({ ...allHeavy('skipped'), 'dependency-review': 'skipped' }, 'true'), 0),
  },
  {
    name: 'ci-ok.jq: docs-only with build-and-smoke failure fails',
    fn: () => ciOkCase('pull_request', needsOf({ ...allHeavy('skipped'), 'build-and-smoke': 'failure' }, 'true'), 1),
  },
  {
    name: 'ci-ok.jq: changes failure with the heavy jobs skipped fails',
    fn: () => ciOkCase('pull_request', needsOf({ ...allHeavy('skipped'), changes: 'failure' }, null), 1),
  },
  {
    name: 'ci-ok.jq: docs_only "false" with build-and-smoke skipped fails',
    fn: () => ciOkCase('pull_request', needsOf({ 'build-and-smoke': 'skipped' }, 'false'), 1),
  },
  {
    name: 'ci-ok.jq: docs-only does not excuse dependency-review skipped on a pull_request',
    fn: () => ciOkCase('pull_request', needsOf({ ...allHeavy('skipped'), 'dependency-review': 'skipped' }, 'true'), 1),
  },
  {
    name: 'classify: .planning notes plus README.md are docs-only',
    fn: () => classifyCase(['.planning/x.md', 'README.md'], undefined, true),
  },
  {
    name: 'classify: every D-09 file and a nested .planning path are docs-only',
    fn: () =>
      expectEqual('DOCS_ONLY_FILES', JSON.stringify(DOCS_ONLY_FILES), JSON.stringify(['README.md', 'AGENTS.md', 'scripts/README.md', 'e2e/visual/README.md', '.github/copilot-instructions.md'])) ??
      classifyCase([...DOCS_ONLY_FILES, '.planning/phases/13-x/13-07-PLAN.md'], undefined, true),
  },
  {
    name: 'tailwind-sources: no DOCS_ONLY_FILES entry is a Tailwind source of app/globals.css (13 WR-02)',
    fn: async () => {
      const { error, scanned } = await docsOnlyTailwindSources(fs.readFileSync(GLOBALS_CSS, 'utf-8'));
      if (error) return error;
      return scanned.length === 0 ? null : `Tailwind scans ${scanned.join(', ')}; add @source not "../<file>" to app/globals.css`;
    },
  },
  {
    name: 'tailwind-sources: the same scan reports README.md and AGENTS.md once their @source not lines are removed',
    fn: async () => {
      const css = fs.readFileSync(GLOBALS_CSS, 'utf-8');
      const stripped = DOCS_ONLY_FILES.reduce((text, f) => text.split(`@source not "../${f}";`).join(''), css);
      if (stripped === css) return 'app/globals.css has no @source not line for any DOCS_ONLY_FILES entry';
      const { error, scanned } = await docsOnlyTailwindSources(stripped);
      if (error) return error;
      return ['README.md', 'AGENTS.md'].every((f) => scanned.includes(f)) ? null : `expected README.md and AGENTS.md among the scanned docs files, got ${JSON.stringify(scanned)}`;
    },
  },
  {
    name: 'classify: a guard selftest fixture README is code (no *.md rule)',
    fn: () => classifyCase(['scripts/guards/__selftest__/served-images/a/README.md'], undefined, false),
  },
  {
    name: 'classify: docs/README.md is code (exact list, not a file name)',
    fn: () => classifyCase(['docs/README.md'], undefined, false),
  },
  {
    name: 'classify: .planningX/ and a bare .planning file are not .planning/',
    fn: () => classifyCase(['.planningX/a.md'], undefined, false) ?? classifyCase(['.planning'], undefined, false),
  },
  {
    name: 'classify: an empty diff cannot be classified (full CI)',
    fn: () => classifyCase([], undefined, false),
  },
  {
    name: 'classify: a truncated file list cannot be classified (full CI)',
    fn: () => classifyCase(['README.md'], { truncated: true }, false),
  },
  {
    name: 'classify: a rename from lib/ into .planning/ is code (the old name counts)',
    fn: () => classifyCase(['lib/x.ts', '.planning/x.ts'], undefined, false),
  },
  {
    name: 'classify CLI: docs-only paths on stdin print docs_only=true',
    guard: CLASSIFY,
    args: [],
    input: '.planning/a.md\nREADME.md\n',
    expectExit: 0,
    expectOutput: ['docs_only=true', 'reason='],
  },
  {
    name: 'classify CLI: CRLF line endings are read as plain lines',
    guard: CLASSIFY,
    args: [],
    input: '.planning/a.md\r\nAGENTS.md\r\n',
    expectExit: 0,
    expectOutput: ['docs_only=true'],
  },
  {
    name: 'classify CLI: --truncated prints docs_only=false',
    guard: CLASSIFY,
    args: ['--truncated'],
    input: 'README.md\n',
    expectExit: 0,
    expectOutput: ['docs_only=false', 'reason='],
  },
  {
    name: 'classify CLI: empty stdin prints docs_only=false',
    guard: CLASSIFY,
    args: [],
    input: '',
    expectExit: 0,
    expectOutput: ['docs_only=false'],
  },
  {
    name: 'classify CLI: an unknown argument exits 1',
    guard: CLASSIFY,
    args: ['--docs'],
    input: 'README.md\n',
    expectExit: 1,
    expectOutput: ['unknown argument --docs'],
  },
  {
    name: 'ci-gate: good fixture passes (needs in block form, out of job order; changes, one heavy job)',
    guard: CI_GATE,
    args: ['--root', cig('good')],
    expectExit: 0,
    expectOutput: ['ci-gate: OK'],
  },
  {
    name: 'ci-gate: a job missing from ci-ok needs fails (flow form)',
    guard: CI_GATE,
    args: ['--root', cig('bad-missing-need')],
    expectExit: 1,
    expectOutput: ['ci-ok needs is missing build', 'scripts/ci/ci-ok.jq: does not exist'],
  },
  {
    name: 'ci-gate: a root without .github/workflows/ci.yml fails',
    guard: CI_GATE,
    args: ['--root', path.join(fixtures, 'ci-gate')],
    expectExit: 1,
    expectOutput: ['.github/workflows/ci.yml: cannot be read'],
  },
  {
    name: 'ci-gate: ci-ok renamed and not running ci-ok.jq fails',
    guard: CI_GATE,
    args: [],
    setup: () => {
      ciGateRenamedRoot = tempCiGateRoot((text) =>
        text.replace(/^ {4}name: CI OK(?=\r?$)/m,'    name: All green').replace('-f scripts/ci/ci-ok.jq', '-f scripts/ci/other.jq'),
      );
      return ['--root', ciGateRenamedRoot];
    },
    expectExit: 1,
    expectOutput: ['no job is named CI OK', 'ci-ok is named "All green", expected "CI OK"', 'ci-ok does not run jq with -f scripts/ci/ci-ok.jq'],
  },
  {
    name: 'ci-gate: CI OK with if: success() fails',
    guard: CI_GATE,
    args: ['--root', cig('bad-ci-ok-if')],
    expectExit: 1,
    expectOutput: ['CI OK must use if: always()'],
  },
  {
    name: 'ci-gate: a second workflow with a job named CI OK fails',
    guard: CI_GATE,
    args: ['--root', cig('bad-duplicate-ci-ok')],
    expectExit: 1,
    expectOutput: ['a job named CI OK outside ci.yml: .github/workflows/other.yml (job shadow)'],
  },
  {
    name: 'ci-gate: a job granting checks: write fails (the comment saying so does not)',
    guard: CI_GATE,
    args: ['--root', cig('bad-checks-write')],
    expectExit: 1,
    expectOutput: ['ci.yml: line 19 grants checks: write', 'ci-gate: 2 failure(s)'],
  },
  {
    name: 'ci-gate: a paths filter under pull_request fails',
    guard: CI_GATE,
    args: ['--root', cig('bad-paths-filter')],
    expectExit: 1,
    expectOutput: ['workflow-level paths filter in .github/workflows/ci.yml'],
  },
  {
    name: 'ci-gate: a paths-ignore filter under push fails',
    guard: CI_GATE,
    args: [],
    setup: () => {
      ciGatePathsIgnoreRoot = tempCiGateRoot((text) => text.replace(/^ {2}push:(\r?\n)/m, "  push:$1    paths-ignore:$1      - '.planning/**'$1"));
      return ['--root', ciGatePathsIgnoreRoot];
    },
    expectExit: 1,
    expectOutput: ['workflow-level paths filter in .github/workflows/ci.yml', 'paths-ignore'],
  },
  {
    name: 'ci-gate: a docs-only job missing from the ci-ok.jq heavy list fails',
    guard: CI_GATE,
    args: ['--root', cig('bad-heavy-mismatch')],
    expectExit: 1,
    expectOutput: ['docs-only skip set differs from scripts/ci/ci-ok.jq', 'unit-tests'],
  },
  {
    name: 'ci-gate: a ci-ok.jq heavy id whose job lacks the docs-only condition fails',
    guard: CI_GATE,
    args: [],
    setup: () => {
      ciGateUnconditionedRoot = tempCiGateRoot((text) => text.replace(/^ {4}if: needs\.changes\.outputs\.docs_only != 'true'\r?\n/m, ''));
      return ['--root', ciGateUnconditionedRoot];
    },
    expectExit: 1,
    expectOutput: ['docs-only skip set differs from scripts/ci/ci-ok.jq'],
  },
  {
    name: 'ci-gate: a docs-only job that does not need changes fails',
    guard: CI_GATE,
    args: [],
    setup: () => {
      ciGateNoChangesNeedRoot = tempCiGateRoot((text) => text.replace(/^ {4}needs: \[changes\]\r?\n/m, ''));
      return ['--root', ciGateNoChangesNeedRoot];
    },
    expectExit: 1,
    expectOutput: ['job build has the docs-only condition but does not need changes'],
  },
  {
    name: 'ci-gate: write-all and a job on the default token scope fail',
    guard: CI_GATE,
    args: ['--root', cig('bad-token-scope')],
    expectExit: 1,
    expectOutput: [
      'other.yml: line 20 grants checks: write (permissions: write-all)',
      'other.yml: job inherits has no permissions block and the workflow sets none',
    ],
  },
  {
    name: 'G5 photos:build --check: an unmodified copy of the inputs passes',
    guard: PHOTO_DATA,
    nodeArgs: PHOTO_NODE_ARGS,
    args: ['--check'],
    setup: () => {
      photoDataControlRoot = tempPhotoDataRoot();
      return ['--root', photoDataControlRoot];
    },
    expectExit: 0,
    expectOutput: ['photos:build: OK'],
  },
  {
    name: 'G5 photos:build --check: an EXIF offset +01:00 on a September Zurich capture fails (WR-03)',
    guard: PHOTO_DATA,
    nodeArgs: PHOTO_NODE_ARGS,
    args: ['--check'],
    setup: () => {
      photoDataOffsetRoot = tempPhotoDataRoot(({ sidecar }) => {
        const entry = sidecarEntry(sidecar, 'img-0605');
        if (!entry.dateTimeOriginal?.startsWith('2021-09-')) throw new Error('selftest: img-0605 is no longer a September capture');
        entry.offsetTimeOriginal = '+01:00';
      });
      return ['--root', photoDataOffsetRoot];
    },
    expectExit: 1,
    expectOutput: ['img-0605: EXIF OffsetTimeOriginal +01:00 is not the Europe/Zurich offset +02:00', 'photos:build: stale'],
  },
  // 17 D-26: a capture's offset is derived in its photo's country zone, so an Ortler
  // (IT) photo is checked against Europe/Rome, not Europe/Zurich.
  {
    name: "G5 photos:build --check: an Ortler (IT) photo's EXIF offset is checked against Europe/Rome (D-26)",
    guard: PHOTO_DATA,
    nodeArgs: PHOTO_NODE_ARGS,
    args: ['--check'],
    setup: () => {
      photoDataRomeRoot = tempPhotoDataRoot(({ sidecar, photoMap }) => {
        const entry = sidecarEntry(sidecar, 'sam-20160717-120906');
        if (mapRecord(photoMap, 'sam-20160717-120906').country !== 'IT') throw new Error('selftest: sam-20160717-120906 is no longer an IT photo');
        if (!entry.dateTimeOriginal?.startsWith('2016-07-')) throw new Error('selftest: sam-20160717-120906 is no longer a July capture');
        entry.offsetTimeOriginal = '+01:00';
      });
      return ['--root', photoDataRomeRoot];
    },
    expectExit: 1,
    expectOutput: ['sam-20160717-120906: EXIF OffsetTimeOriginal +01:00 is not the Europe/Rome offset +02:00', 'photos:build: stale'],
  },
  // 16 IN-04: a Home list that fails to load reports its own cause, not a bare "cannot read".
  {
    name: 'photos:build: an unreadable data/home-waypoints.ts names its cause (16 IN-04)',
    guard: PHOTO_DATA,
    nodeArgs: PHOTO_NODE_ARGS,
    args: ['--check'],
    setup: () => {
      photoDataHomeCauseRoot = tempPhotoDataRoot();
      fs.writeFileSync(path.join(photoDataHomeCauseRoot, 'data/home-waypoints.ts'), "throw new Error('selftest-in04-cause');\n");
      return ['--root', photoDataHomeCauseRoot];
    },
    expectExit: 1,
    expectOutput: ['cannot read data/home-waypoints.ts (', 'selftest-in04-cause'],
  },
  {
    name: 'G5 photos:build --check: a GPS UTC time one hour off the capture time fails (D-04)',
    guard: PHOTO_DATA,
    nodeArgs: PHOTO_NODE_ARGS,
    args: ['--check'],
    setup: () => {
      photoDataGpsRoot = tempPhotoDataRoot(({ sidecar }) => {
        const gps = sidecarEntry(sidecar, 'img-0605').gps;
        if (!gps?.utc) throw new Error('selftest: img-0605 has no GPS UTC time');
        gps.utc = new Date(Date.parse(gps.utc) + 3600 * 1000).toISOString();
      });
      return ['--root', photoDataGpsRoot];
    },
    expectExit: 1,
    expectOutput: ['img-0605: local 2021-09-06T10:48:46 minus GPS UTC', 'not +02:00 within 60 s (D-04)', 'photos:build: stale'],
  },
  {
    name: 'G5 photos:build --check: a hand-placed position off the plate fails (WR-01)',
    guard: PHOTO_DATA,
    nodeArgs: PHOTO_NODE_ARGS,
    args: ['--check'],
    setup: () => {
      photoDataOffPlateRoot = tempPhotoDataRoot(({ corrections }) => {
        const position = corrections.photos['r004-011']?.position;
        if (position?.source !== 'hand-placed') throw new Error('selftest: r004-011 has no hand-placed position');
        // Sion, about 40 km west of the Zermatt plate.
        position.lat = 46.2333;
        position.lon = 7.36;
      });
      return ['--root', photoDataOffPlateRoot];
    },
    expectExit: 1,
    expectOutput: ['r004-011: position lies outside the DEM extent; plate matterhorn', 'photos:build: stale'],
    // 16 D-12: the message names the photo and the plate, never a uv or a position.
    check: (output) => (/uv|46\.2333|7\.36/.test(output) ? 'the off-plate message prints a uv or the position' : null),
  },
  // 16-REVIEW WR-01: the D-03/D-04 sidecar rules, re-checked by stage 2 where CI runs.
  {
    name: 'G5 photos:build --check: an aerial record whose sidecar keeps a GPS altitude fails (16 D-04)',
    guard: PHOTO_DATA,
    nodeArgs: PHOTO_NODE_ARGS,
    args: ['--check'],
    setup: () => {
      photoDataAerialAltRoot = tempPhotoDataRoot(({ sidecar, photoMap }) => {
        if (sidecarEntry(sidecar, 'img-0605').gps?.altM == null) throw new Error('selftest: img-0605 has no GPS altitude');
        const record = mapRecord(photoMap, 'img-0605');
        if (record.kind !== 'ground') throw new Error('selftest: img-0605 is no longer a ground record');
        record.kind = 'aerial';
      });
      return ['--root', photoDataAerialAltRoot];
    },
    expectExit: 1,
    expectOutput: ['img-0605: a 4dp aerial photo carries gps.altM; run npm run photos:exif with its original (16 D-03, D-04)', 'photos:build: stale'],
    // 16 D-12: the message names the photo, never the altitude.
    check: (output) => {
      const alt = JSON.parse(fs.readFileSync(path.join(repoRoot, 'data/photos/exif-sidecar.json'), 'utf-8')).photos.find((p) => p.id === 'img-0605')?.gps?.altM;
      return alt != null && output.includes(String(alt)) ? 'the message prints the GPS altitude' : null;
    },
  },
  {
    name: 'G5 photos:build --check: a DJI still on a ground record fails (16 D-04)',
    guard: PHOTO_DATA,
    nodeArgs: PHOTO_NODE_ARGS,
    args: ['--check'],
    setup: () => {
      photoDataDjiGroundRoot = tempPhotoDataRoot(({ sidecar, photoMap }) => {
        if (sidecarEntry(sidecar, 'dji-20260919-162232').make?.toLowerCase() !== 'dji') throw new Error('selftest: dji-20260919-162232 is no longer a DJI still');
        const record = mapRecord(photoMap, 'dji-20260919-162232');
        if (record.kind !== 'aerial') throw new Error('selftest: dji-20260919-162232 is no longer an aerial record');
        record.kind = 'ground';
      });
      return ['--root', photoDataDjiGroundRoot];
    },
    expectExit: 1,
    expectOutput: ["dji-20260919-162232: a DJI still must be kind 'aerial' in data/photos/photo-map.json (16 D-04)", 'photos:build: stale'],
  },
  // 16-REVIEW WR-02: a coarse photo's groundM sampled on another plate source.
  {
    name: 'G5 photos:build --check: a coarse groundM sampled on another plate source fails (16 D-03)',
    guard: PHOTO_DATA,
    nodeArgs: PHOTO_NODE_ARGS,
    args: ['--check'],
    setup: () => {
      photoDataGroundSourceRoot = tempPhotoDataRoot(({ sidecar }) => {
        const gps = sidecarEntry(sidecar, 'sam-20160717-120906').gps;
        if (gps?.groundSourceSha256 === undefined) throw new Error('selftest: sam-20160717-120906 has no groundSourceSha256');
        // A real but different source: the Saalfelden plate's, as after a region change.
        const other = JSON.parse(fs.readFileSync(path.join(repoRoot, 'data/terrain/plates/saalfelden/source.json'), 'utf-8')).sha256;
        if (other === gps.groundSourceSha256) throw new Error('selftest: the two plate sources share a sha256');
        gps.groundSourceSha256 = other;
      });
      return ['--root', photoDataGroundSourceRoot];
    },
    expectExit: 1,
    expectOutput: ["sam-20160717-120906: gps.groundM was sampled on another source than plate ortler's; run npm run photos:exif with its original", 'photos:build: stale'],
  },
  // 15-06 (DATA-10, D-01 to D-05): the photo map and the region registry. Write mode
  // (no --check) except the stale case: a failing build writes nothing.
  {
    name: 'photos:build: a sidecar photo with no photo-map record fails',
    guard: PHOTO_DATA,
    nodeArgs: PHOTO_NODE_ARGS,
    args: [],
    setup: () => {
      photoMapMissingRoot = tempPhotoDataRoot(({ photoMap }) => {
        mapRecord(photoMap, 'img-0629');
        delete photoMap.photos['img-0629'];
      });
      return ['--root', photoMapMissingRoot];
    },
    expectExit: 1,
    expectOutput: ['photos:build: add a record for IMG_0629', '(img-0629) to data/photos/photo-map.json', 'photos:build: nothing written'],
    check: noSortRefine,
  },
  {
    name: 'photos:build: a photo-map record with no sidecar entry fails',
    guard: PHOTO_DATA,
    nodeArgs: PHOTO_NODE_ARGS,
    args: [],
    setup: () => {
      photoMapOrphanRoot = tempPhotoDataRoot(({ photoMap }) => {
        // Sorted between img-0662 and r004-011.
        addMapRecord(photoMap, 'img-9999', { file: 'IMG_9999.jpg', region: 'zermatt', country: 'CH', precision: '4dp', kind: 'ground' });
      });
      return ['--root', photoMapOrphanRoot];
    },
    expectExit: 1,
    expectOutput: ['data/photos/photo-map.json has img-9999, but the sidecar has no entry', 'photos:build: nothing written'],
    check: noSortRefine,
  },
  {
    name: 'photos:build: two records naming one file fail',
    guard: PHOTO_DATA,
    nodeArgs: PHOTO_NODE_ARGS,
    args: [],
    setup: () => {
      photoMapDuplicateRoot = tempPhotoDataRoot(({ photoMap }) => {
        mapRecord(photoMap, 'img-0629').file = mapRecord(photoMap, 'img-0605').file;
      });
      return ['--root', photoMapDuplicateRoot];
    },
    expectExit: 1,
    expectOutput: ['is named by both img-0605 and img-0629; one original has one record', 'photos:build: nothing written'],
    check: noSortRefine,
  },
  {
    name: 'photos:build: an unknown region fails',
    guard: PHOTO_DATA,
    nodeArgs: PHOTO_NODE_ARGS,
    args: [],
    setup: () => {
      photoMapUnknownRegionRoot = tempPhotoDataRoot(({ photoMap }) => {
        mapRecord(photoMap, 'img-0662').region = 'saas';
      });
      return ['--root', photoMapUnknownRegionRoot];
    },
    expectExit: 1,
    expectOutput: ['img-0662: region saas is not in data/regions/regions.json', 'photos:build: nothing written'],
    check: noSortRefine,
  },
  {
    name: 'photos:build: a region on an unknown plate fails',
    guard: PHOTO_DATA,
    nodeArgs: PHOTO_NODE_ARGS,
    args: [],
    setup: () => {
      photoMapUnknownPlateRoot = tempPhotoDataRoot(({ regions }) => {
        regionEntry(regions, 'zermatt').plate = 'monte-rosa';
      });
      return ['--root', photoMapUnknownPlateRoot];
    },
    expectExit: 1,
    expectOutput: ['region zermatt: plate monte-rosa is not in data/terrain/plates.json', 'photos:build: nothing written'],
    check: noSortRefine,
  },
  {
    name: 'photos:build: a lowercase country fails the closed enum',
    guard: PHOTO_DATA,
    nodeArgs: PHOTO_NODE_ARGS,
    args: [],
    setup: () => {
      photoMapCountryRoot = tempPhotoDataRoot(({ photoMap }) => {
        mapRecord(photoMap, 'img-0605').country = 'ch';
      });
      return ['--root', photoMapCountryRoot];
    },
    expectExit: 1,
    expectOutput: ['photos:build: schema photos.img-0605.country:', 'photos:build: 1 schema violations', 'photos:build: nothing written'],
    check: noSortRefine,
  },
  {
    name: 'photos:build: a moved photo makes photos.ts stale',
    guard: PHOTO_DATA,
    nodeArgs: PHOTO_NODE_ARGS,
    args: ['--check'],
    setup: () => {
      photoMapMovedRoot = tempPhotoDataRoot(({ photoMap, regions }) => {
        // Sorted before zermatt; same plate, so only the region in photos.ts changes.
        addRegion(regions, { id: 'saas', name: 'Saas', ...FIXTURE_REGION, plate: 'matterhorn' });
        mapRecord(photoMap, 'img-0662').region = 'saas';
      });
      return ['--root', photoMapMovedRoot];
    },
    expectExit: 1,
    expectOutput: ['photos:build: data/generated/photos.ts differs from a fresh build', 'photos:build: stale'],
    check: noSortRefine,
  },
  // 15-07 (DATA-10, D-01): extraction ids come from the photo map, never the file name.
  // Write mode on generated JPEGs (tempExifRoot); a failing run writes no sidecar.
  {
    name: 'photos:exif: ids come from the photo map',
    guard: PHOTO_EXIF,
    nodeArgs: PHOTO_NODE_ARGS,
    args: ['--root', exifMappedRoot],
    expectExit: 0,
    expectOutput: ['photos:exif: wrote data/photos/exif-sidecar.json (2 photos)', 'photos:exif: OK'],
    check: () => exifSidecarIds(exifMappedRoot, { 'DJI_0001.JPG': 'img-9001', 'IMG_0605.jpg': 'img-9002' }),
  },
  {
    name: 'photos:exif: an original with no photo-map record fails',
    guard: PHOTO_EXIF,
    nodeArgs: PHOTO_NODE_ARGS,
    args: ['--root', exifUnmappedRoot],
    expectExit: 1,
    expectOutput: ['photos:exif: add a record for IMG_0605.jpg to data/photos/photo-map.json'],
    check: noExifSidecar(exifUnmappedRoot),
  },
  {
    name: 'photos:exif: two records naming one file fail',
    guard: PHOTO_EXIF,
    nodeArgs: PHOTO_NODE_ARGS,
    args: ['--root', exifDuplicateRoot],
    expectExit: 1,
    expectOutput: ['DJI_0001.JPG is named by both img-9001 and img-9002; one original has one record', 'photos:exif: data/photos/photo-map.json: 1 schema violations'],
    check: noExifSidecar(exifDuplicateRoot),
  },
  // 16-01 (DATA-14, D-01 to D-04): location privacy through both stages on generated
  // JPEGs with EXIF GPS (gpsJpeg, tempPrivacyRoot). Every true position is computed
  // here, inside the synthetic fixture plate; no real photo data is read.
  {
    name: 'privacy: a 3dp photo is rounded before the write, gets a 10 m ground height and an approximate position',
    fn: () =>
      coarseCase({
        id: 'img-9101',
        point: { e: 2601234.567, n: 1201789.123 },
        precision: '3dp',
        d: 3,
        step: 10,
        radiusM: 100,
        reasonPart: 'about 100 m',
      }),
  },
  {
    name: 'privacy: a 2dp photo gets a 50 m ground height and a 1 km radius',
    fn: () =>
      coarseCase({
        id: 'img-9102',
        point: { e: 2602345.678, n: 1202123.456 },
        precision: '2dp',
        d: 2,
        step: 50,
        radiusM: 1000,
        reasonPart: 'about 1 km',
      }),
  },
  {
    name: 'privacy: an aerial DJI still keeps no GPS altitude',
    fn: async () => {
      const id = 'img-9103';
      const truth = geo('lv95ToWgs84', { e: 2601567.891, n: 1202456.789 });
      const jpeg = await gpsJpeg({ make: 'DJI', lat: truth.lat, lon: truth.lon, altM: 2500.3 });
      const rounded = { lat: roundDp(jpeg.lat, 4), lon: roundDp(jpeg.lon, 4) };
      const height = rampM(geo('wgs84ToLv95', rounded).e);
      clearOfBoundary(height, 1, 'the ramp height at the 4dp position');
      const root = await tempPrivacyRoot({
        records: { [id]: { file: 'DJI_0153.JPG', region: 'fixture', country: 'CH', precision: '4dp', kind: 'aerial', bytes: jpeg.bytes } },
      });
      const result = privacyRun(root, id);
      const failed = bothPassed(result);
      if (failed) return failed;
      const { entry, fact, output } = result;
      if (!entry?.gps || !fact?.position) return 'no sidecar GPS or no generated position was written';
      if (Object.hasOwn(entry.gps, 'groundM')) return 'a 4dp aerial photo got a groundM';
      if (output.includes('2500')) return 'an output line holds the GPS altitude';
      return firstDifference([
        ['sidecar make', entry.make, 'DJI'],
        ['sidecar altM', entry.gps.altM, null],
        ['sidecar lat', entry.gps.lat, rounded.lat],
        ['sidecar lon', entry.gps.lon, rounded.lon],
        ['elevation.m', fact.elevation?.m, Math.round(height)],
        ['kind', fact.kind, 'aerial'],
        ['position.approximate', fact.position.approximate, false],
        ['position.precision', fact.position.precision, '4dp'],
      ]);
    },
  },
  {
    name: 'privacy: a DJI still not marked aerial fails and writes nothing',
    fn: async () => {
      const id = 'img-9104';
      const truth = geo('lv95ToWgs84', { e: 2601500, n: 1202500 });
      const jpeg = await gpsJpeg({ make: 'dji', lat: truth.lat, lon: truth.lon, altM: 2400 });
      const file = 'DJI_0163.JPG';
      const root = await tempPrivacyRoot({
        records: { [id]: { file, region: 'fixture', country: 'CH', precision: '4dp', kind: 'ground', bytes: jpeg.bytes } },
      });
      const { exif, build, output } = privacyRun(root, id);
      if (exif.status !== 1 || build !== null) return `photos:exif exited ${exif.status}, expected 1`;
      if (!output.includes(`${file} is a DJI still`) || !output.includes('"kind": "aerial"')) return `the message lacks the file or the fix: ${output.trim()}`;
      return noExifSidecar(root)();
    },
  },
  {
    name: 'privacy: a record without a precision fails naming the file',
    fn: async () => {
      const id = 'img-9105';
      const truth = geo('lv95ToWgs84', { e: 2601500, n: 1202500 });
      const jpeg = await gpsJpeg({ make: 'SELFTEST', lat: truth.lat, lon: truth.lon });
      const file = 'IMG_9105.jpg';
      const root = await tempPrivacyRoot({ records: { [id]: { file, region: 'fixture', country: 'CH', kind: 'ground', bytes: jpeg.bytes } } });
      const { exif, output } = privacyRun(root, id);
      if (exif.status !== 1) return `photos:exif exited ${exif.status}, expected 1`;
      if (!output.includes(`add a precision ('4dp', '3dp' or '2dp') to the record for ${file} in data/photos/photo-map.json`)) {
        return `the message lacks the fix or the file: ${output.trim()}`;
      }
      return noExifSidecar(root)();
    },
  },
  {
    name: 'privacy: a coarse photo rounded off its plate fails without printing its position',
    fn: async () => {
      // Scan points 20 to 500 m inside each edge for a true spot on the plate whose
      // 2-decimal rounding lands off it; assert the choice before running.
      const x = PRIVACY_EXTENT;
      const candidates = [];
      for (let t = 1; t < 16; t++) {
        const along = t * 250;
        for (let dist = 20; dist <= 500; dist += 20) {
          candidates.push({ e: x.west + dist, n: x.south + along }, { e: x.east - dist, n: x.south + along });
          candidates.push({ e: x.west + along, n: x.south + dist }, { e: x.west + along, n: x.north - dist });
        }
      }
      const raws = geoBatch('lv95ToWgs84', candidates);
      // The position extraction decodes from the EXIF rationals gpsJpeg writes for each raw value.
      const truths = raws.map(({ lat, lon }) => ({ lat: toDms(lat).decoded, lon: toDms(lon).decoded }));
      const roundeds = truths.map(({ lat, lon }) => ({ lat: roundDp(lat, 2), lon: roundDp(lon, 2) }));
      const trueGrids = geoBatch('wgs84ToLv95', truths);
      const roundedGrids = geoBatch('wgs84ToLv95', roundeds);
      const inner = { west: x.west + 10, south: x.south + 10, east: x.east - 10, north: x.north - 10 };
      const pick = candidates.findIndex((_, i) => insideExtent(trueGrids[i], inner) && !insideExtent(roundedGrids[i]));
      if (pick < 0) throw new Error('selftest: no candidate rounds off the fixture plate');
      const truth = truths[pick];
      const rounded = roundeds[pick];
      const id = 'img-9106';
      const jpeg = await gpsJpeg({ make: 'SELFTEST', lat: raws[pick].lat, lon: raws[pick].lon, altM: 1500 });
      if (jpeg.lat !== truth.lat || jpeg.lon !== truth.lon) throw new Error('selftest: the encoded position differs from the scanned one');
      const root = await tempPrivacyRoot({
        records: { [id]: { file: 'IMG_9106.jpg', region: 'fixture', country: 'CH', precision: '2dp', kind: 'ground', bytes: jpeg.bytes } },
      });
      const { exif, build, output } = privacyRun(root, id);
      if (exif.status !== 0) return `photos:exif exited ${exif.status}; the true spot is on the plate: ${output.trim()}`;
      if (build?.status !== 1) return `photos:build exited ${build?.status}, expected 1`;
      if (!output.includes('img-9106: position lies outside the DEM extent; plate fixture')) return `the message lacks the off-plate fix: ${output.trim()}`;
      const strings = [truth.lat.toFixed(5), truth.lon.toFixed(5), truth.lat.toFixed(4), truth.lon.toFixed(4), rounded.lat.toFixed(2), rounded.lon.toFixed(2)];
      const leaked = leaks(output, strings);
      return leaked.length ? `the output holds the true or the rounded position (${leaked.length} strings)` : null;
    },
  },
  {
    name: 'privacy: a hand-placed position finer than its precision fails',
    fn: async () => {
      const id = 'img-9107';
      const centre = geo('lv95ToWgs84', { e: 2602111, n: 1202222 });
      const placed = { lat: roundDp(centre.lat, 4), lon: roundDp(centre.lon, 4) };
      if (roundDp(placed.lat, 3) === placed.lat && roundDp(placed.lon, 3) === placed.lon) throw new Error('selftest: the hand-placed position has only 3 decimals; pick another point');
      const jpeg = await gpsJpeg({ make: 'SELFTEST' });
      const root = await tempPrivacyRoot({
        records: { [id]: { file: 'R900-001.jpg', region: 'fixture', country: 'CH', precision: '3dp', kind: 'ground', bytes: jpeg.bytes } },
        corrections: { [id]: { position: { ...placed, source: 'hand-placed', approximate: true, reason: 'selftest: placed by hand', radiusM: 100 } } },
      });
      const { exif, build, output } = privacyRun(root, id);
      if (exif.status !== 0) return `photos:exif exited ${exif.status}: ${output.trim()}`;
      if (build?.status !== 1) return `photos:build exited ${build?.status}, expected 1`;
      if (!output.includes('img-9107: position has more decimals than its precision 3dp')) return `the message lacks the precision rule: ${output.trim()}`;
      const leaked = leaks(output, [String(placed.lat), String(placed.lon)]);
      return leaked.length ? 'the output holds the hand-placed position' : null;
    },
  },
  {
    name: 'privacy: a photo on an EPSG:3035 plate gets its uv and height through proj4',
    fn: async () => {
      // Two synthetic photos inside the LAEA plate, placed through fromGrid('EPSG:3035'):
      // a 4dp one (stage 2 projects and samples the rounded position) and a 3dp one
      // (stage 1 samples the true spot; stage 2 projects the rounded position).
      const x = PRIVACY_LAEA_EXTENT;
      const [fine, coarse] = plateGridBatch('fromGrid', 'EPSG:3035', [
        { e: 4001234.567, n: 2001789.123 },
        { e: 4002345.678, n: 2002123.456 },
      ]);
      const fineJpeg = await gpsJpeg({ make: 'SELFTEST', lat: fine.lat, lon: fine.lon });
      const coarseJpeg = await gpsJpeg({ make: 'SELFTEST', lat: coarse.lat, lon: coarse.lon, altM: 1500 });
      const fineRounded = { lat: roundDp(fineJpeg.lat, 4), lon: roundDp(fineJpeg.lon, 4) };
      const coarseRounded = { lat: roundDp(coarseJpeg.lat, 3), lon: roundDp(coarseJpeg.lon, 3) };
      const [fineGrid, coarseTrueGrid, coarseGrid] = plateGridBatch('toGrid', 'EPSG:3035', [
        fineRounded,
        { lat: coarseJpeg.lat, lon: coarseJpeg.lon },
        coarseRounded,
      ]);
      for (const g of [fineGrid, coarseTrueGrid, coarseGrid]) {
        if (!insideExtent(g, { west: x.west + 10, south: x.south + 10, east: x.east - 10, north: x.north - 10 })) throw new Error('selftest: a fixture position leaves the LAEA plate; pick another point');
      }
      const fineHeight = laeaDemM(fineGrid.e);
      clearOfBoundary(fineHeight, 1, 'the LAEA ramp height at the 4dp position');
      const coarseGround = laeaDemM(coarseTrueGrid.e);
      clearOfBoundary(coarseGround, 10, 'the LAEA ramp height at the 3dp true spot');
      const [fineUv, coarseUv] = plateDemBatch('gridToUv', [
        [fineGrid, x],
        [coarseGrid, x],
      ]).map(({ u, v }) => ({ u: roundDp(u, 4), v: roundDp(v, 4) }));
      const root = await tempPrivacyRoot({
        laeaPlate: true,
        records: {
          'img-9108': { file: 'IMG_9108.jpg', region: 'fixture-laea', country: 'AT', precision: '4dp', kind: 'ground', bytes: fineJpeg.bytes },
          'img-9109': { file: 'IMG_9109.jpg', region: 'fixture-laea', country: 'AT', precision: '3dp', kind: 'ground', bytes: coarseJpeg.bytes },
        },
      });
      const result = privacyRun(root, 'img-9108');
      const failed = bothPassed(result);
      if (failed) return failed;
      const { entry: fineEntry, fact: fineFact } = result;
      const { entry: coarseEntry, fact: coarseFact } = privacyWritten(root, 'img-9109');
      if (!fineEntry?.gps || !fineFact?.uv || !coarseEntry?.gps || !coarseFact?.uv) return 'no sidecar GPS or no generated uv was written';
      const leaked = leaks(result.output, [coarseJpeg.lat.toFixed(5), coarseJpeg.lon.toFixed(5)]);
      if (leaked.length) return `an output line holds the 3dp true position at 5 decimals (${leaked.length} strings)`;
      return firstDifference([
        ['4dp sidecar lat', fineEntry.gps.lat, fineRounded.lat],
        ['4dp sidecar lon', fineEntry.gps.lon, fineRounded.lon],
        ['4dp groundM absent', Object.hasOwn(fineEntry.gps, 'groundM'), false],
        ['4dp uv.u', fineFact.uv.u, fineUv.u],
        ['4dp uv.v', fineFact.uv.v, fineUv.v],
        ['4dp elevation.m', fineFact.elevation?.m, Math.round(fineHeight)],
        ['4dp country', fineFact.country, 'AT'],
        ['3dp sidecar lat', coarseEntry.gps.lat, coarseRounded.lat],
        ['3dp sidecar lon', coarseEntry.gps.lon, coarseRounded.lon],
        ['3dp sidecar altM', coarseEntry.gps.altM, null],
        ['3dp sidecar groundM', coarseEntry.gps.groundM, roundStep(coarseGround, 10)],
        ['3dp uv.u', coarseFact.uv.u, coarseUv.u],
        ['3dp uv.v', coarseFact.uv.v, coarseUv.v],
        ['3dp elevation.m', coarseFact.elevation?.m, coarseEntry.gps.groundM],
        ['3dp position.approximate', coarseFact.position?.approximate, true],
      ]);
    },
  },
  {
    name: 'G6 photos:derive: an undecodable source after a valid one exits 1 and leaves every file in place (WR-05)',
    guard: PHOTO_DERIVE,
    nodeArgs: PHOTO_NODE_ARGS,
    args: ['--root', photoDeriveRoot],
    expectExit: 1,
    expectOutput: ['photos:derive: encoded img-0001 (9 files)', 'unsupported image format'],
    check: () => treeUnchanged(photoDeriveRoot, photoDeriveBefore),
  },
  {
    // D-13: the fixture is listed before matterhorn, so a byte-equal Matterhorn also proves registry order changes no output.
    name: 'terrain: a fixture 2D plate gets its own prefixed files and Matterhorn stays byte-equal',
    guard: TERRAIN_BUILD,
    nodeArgs: PHOTO_NODE_ARGS,
    args: ['--check'],
    setup: () => {
      terrainFixtureWrite = terrainWrite(terrainFixtureRoot);
      return ['--root', terrainFixtureRoot];
    },
    expectExit: 0,
    expectOutput: ['terrain: OK'],
    check: () => fixturePlateProblems(terrainFixtureRoot, terrainFixtureWrite),
  },
  {
    // 16 D-09: the --check run after the write must print terrain: OK on the same root.
    name: 'terrain: an EPSG:3035 fixture plate gets its own prefixed files and a laea sheet',
    guard: TERRAIN_BUILD,
    nodeArgs: PHOTO_NODE_ARGS,
    args: ['--check'],
    setup: () => {
      terrainLaeaWrite = terrainWrite(terrainLaeaRoot);
      return ['--root', terrainLaeaRoot];
    },
    expectExit: 0,
    expectOutput: ['terrain: OK'],
    check: () => {
      const problems = fixturePlateProblems(terrainLaeaRoot, terrainLaeaWrite, { plate: LAEA_FIXTURE_PLATE, files: LAEA_FIXTURE_FILES });
      if (problems) return problems;
      const sheet = terrainSheet(terrainLaeaRoot, LAEA_FIXTURE_PLATE.id);
      if (!sheet) return 'plates.ts has no fixture-laea sheet';
      return firstDifference([
        ['sheet crs', sheet.crs, 'EPSG:3035'],
        ['sheet dem.product', sheet.dem?.product, 'BEV ALS DTM'],
        ['sheet extent.laea', JSON.stringify(sheet.extent?.laea), JSON.stringify(LAEA_FIXTURE_EXTENT)],
        ['sheet extent has no lv95', Object.hasOwn(sheet.extent ?? {}, 'lv95'), false],
        ['sheet strip has laea', Object.hasOwn(sheet.contours?.strip ?? {}, 'laea'), true],
        ['sheet strip has no lv95', Object.hasOwn(sheet.contours?.strip ?? {}, 'lv95'), false],
      ]);
    },
  },
  {
    name: 'terrain: a strip centre outside its plate fails',
    guard: TERRAIN_BUILD,
    nodeArgs: PHOTO_NODE_ARGS,
    args: [],
    setup: () => {
      terrainStripBefore = snapshotTree(terrainStripRoot);
      return ['--root', terrainStripRoot];
    },
    expectExit: 1,
    expectOutput: ['terrain: plate fixture: strip.centreN 1199000 is outside its extent (1200000..1201000); fix data/terrain/plates.json'],
    check: () => treeUnchanged(terrainStripRoot, terrainStripBefore),
  },
  {
    name: 'terrain: a strip band that would leave its plate extent fails (16 IN-06)',
    guard: TERRAIN_BUILD,
    nodeArgs: PHOTO_NODE_ARGS,
    args: [],
    setup: () => {
      terrainStripBandBefore = snapshotTree(terrainStripBandRoot);
      return ['--root', terrainStripBandRoot];
    },
    expectExit: 1,
    expectOutput: [
      'terrain: plate fixture: strip band 1199900..1200100 for centreN 1200040 leaves its extent (1200000..1201000); fix data/terrain/plates.json',
    ],
    check: () => treeUnchanged(terrainStripBandRoot, terrainStripBandBefore),
  },
  {
    name: 'terrain: an unreadable terrain.ts refuses to re-encode posters',
    guard: TERRAIN_BUILD,
    nodeArgs: PHOTO_NODE_ARGS,
    args: [],
    setup: () => {
      terrainUnreadableBefore = snapshotTree(terrainUnreadableRoot);
      return ['--root', terrainUnreadableRoot];
    },
    expectExit: 1,
    expectOutput: ['terrain: cannot read data/generated/terrain.ts; refusing to re-encode posters'],
    check: (output) => (output.includes('wrote ') ? 'the run wrote a file' : treeUnchanged(terrainUnreadableRoot, terrainUnreadableBefore)),
  },
  {
    // RESEARCH anti-pattern: a no-flag terrain:fetch used to rewrite the Matterhorn source (T-16-26).
    name: 'fetch: terrain:fetch without --plate refuses and writes nothing',
    guard: FETCH_DEM,
    nodeArgs: PHOTO_NODE_ARGS,
    args: [],
    setup: () => {
      fetchRepoBefore = snapshotTree(REPO_TERRAIN);
      return [];
    },
    expectExit: 1,
    expectOutput: ['terrain:fetch: needs --plate <id>', '--plate matterhorn --force-home', 'terrain:fetch: nothing written'],
    check: () => treeUnchanged(REPO_TERRAIN, fetchRepoBefore),
  },
  {
    name: 'fetch: --plate matterhorn needs --force-home',
    guard: FETCH_DEM,
    nodeArgs: PHOTO_NODE_ARGS,
    args: ['--plate', 'matterhorn'],
    setup: () => {
      fetchRepoBefore = snapshotTree(REPO_TERRAIN);
      return [];
    },
    expectExit: 1,
    expectOutput: ['terrain:fetch: --plate matterhorn needs --force-home', 'terrain:fetch: nothing written'],
    check: () => treeUnchanged(REPO_TERRAIN, fetchRepoBefore),
  },
  {
    // RESEARCH Pitfall 10: 12 x 10 km is refused before the STAC request.
    name: 'fetch: a non-square extent is refused before any request',
    guard: FETCH_DEM,
    nodeArgs: PHOTO_NODE_ARGS,
    args: ['--plate', 'probe', '--extent', '2832000,1150000,2844000,1160000', '--out', fetchOutRoot],
    expectExit: 1,
    expectOutput: ['terrain:fetch: --extent must be square (got 12000 x 10000 m', 'terrain:fetch: nothing written'],
    check: (output) => (output.includes('STAC') ? 'the run reached the STAC request' : fetchOutEmpty()),
  },
  {
    // D-28: one tile, no multi-tile path. A 12 km square across the E 4,550,000 tile edge needs two.
    name: 'fetch: terrain:fetch:bev refuses an extent outside one BEV tile',
    guard: FETCH_BEV,
    nodeArgs: PHOTO_NODE_ARGS,
    args: ['--plate', 'probe', '--extent', '4545000,2701000,4557000,2713000', '--out', fetchOutRoot],
    expectExit: 1,
    expectOutput: [
      'terrain:fetch:bev: extent 4545000,2701000,4557000,2713000 needs 2 BEV tiles',
      'ALS_DTM_CRS3035RES50000mN2700000E4500000.tif',
      'ALS_DTM_CRS3035RES50000mN2700000E4550000.tif',
      'terrain:fetch:bev: nothing written',
    ],
    check: (output) => (output.includes('https://') ? 'the run reached a BEV request' : fetchOutEmpty()),
  },
  {
    // 16 IN-08: the plate extent rules live once in scripts/terrain/plate-args.mjs, for fetch-dem and fetch-bev.
    name: 'fetch: plate-args rejects a non-square, an oversized and an off-grid extent',
    fn: () => {
      const refused = [
        [{ west: 2832000, south: 1150000, east: 2844000, north: 1160000 }, 'must be square'],
        [{ west: 0, south: 0, east: 25000, north: 25000 }, 'over the 20000 m limit'],
        [{ west: 2832005, south: 1150005, east: 2844005, north: 1162005 }, '10 m grid'],
      ];
      for (const [extent, rule] of refused) {
        const got = extentProblem(extent);
        if (typeof got !== 'string' || !got.includes(rule))
          return `extentProblem(${extentText(extent)}) gave ${got}, expected the '${rule}' rule`;
      }
      const valid = { west: 2832000, south: 1150000, east: 2844000, north: 1162000 };
      const got = extentProblem(valid);
      return got === null ? null : `a valid 12 km square on the 10 m grid gave ${got}`;
    },
  },
  {
    // 16 IN-08: one argument parser for the three fetchers, each refusal carrying the caller's usage line.
    name: "fetch: parseArgs refuses a missing value, a repeated option and an unknown argument with the caller's usage",
    fn: () => {
      const spec = { values: ['plate', 'out'], flags: ['force-home'], usage: 'usage: probe' };
      const refusals = [
        [['--plate'], '--plate needs a value (usage: probe)'],
        [['--plate', '--out', 'x'], '--plate needs a value (usage: probe)'],
        [['--out', 'a', '--out', 'b'], '--out given twice'],
        [['--bogus'], 'unknown argument --bogus (usage: probe)'],
      ];
      for (const [argv, msg] of refusals) {
        let got = null;
        try {
          parsePlateArgs(argv, spec);
        } catch (err) {
          got = err.message;
        }
        if (got !== msg) return `parseArgs(${argv.join(' ')}) threw ${got}, expected ${msg}`;
      }
      const opts = JSON.stringify(parsePlateArgs(['--force-home', '--force-home', '--plate', 'probe'], spec));
      const want = JSON.stringify({ plate: 'probe', out: null, forceHome: true });
      return opts === want ? null : `parsed ${opts}, expected ${want}`;
    },
  },
  {
    // 16 IN-08: one bounded retry for fetch-bev and fetch-overview (RESEARCH Pitfall 3).
    name: 'fetch: fetch-retry retries a network error and stops on a final error',
    fn: async () => {
      const cause = new Error('ECONNRESET');
      let calls = 0;
      const retried = [];
      let thrown = null;
      try {
        await withRetry(
          'probe tile',
          async () => {
            calls++;
            throw new Error('fetch failed', { cause });
          },
          { attempts: 3, backoffMs: 0, onRetry: (n) => retried.push(n) }
        );
      } catch (err) {
        thrown = err;
      }
      if (calls !== 3) return `a failing attempt ran ${calls} times, expected 3`;
      if (retried.join(',') !== '1,2') return `onRetry saw attempts ${retried.join(',')}, expected 1,2`;
      const wantText = 'probe tile failed after 3 attempts: fetch failed (ECONNRESET)';
      if (!thrown || thrown.message !== wantText) return `the last failure said ${thrown && thrown.message}, expected ${wantText}`;

      const final = finalError('probe tile returned HTTP 404');
      calls = 0;
      thrown = null;
      try {
        await withRetry(
          'probe tile',
          async () => {
            calls++;
            throw final;
          },
          { attempts: 3, backoffMs: 0 }
        );
      } catch (err) {
        thrown = err;
      }
      if (thrown !== final || calls !== 1) return `a finalError ran ${calls} attempts and threw ${thrown && thrown.message}`;

      calls = 0;
      const value = await withRetry(
        'probe tile',
        async () => {
          if (++calls < 2) throw new Error('HTTP 503');
          return 'ok';
        },
        { attempts: 3, backoffMs: 0 }
      );
      if (value !== 'ok' || calls !== 2) return `a second attempt that succeeds returned ${value} after ${calls} calls`;
      const reason = reasonOf(new Error('fetch failed', { cause }));
      return reason === 'fetch failed (ECONNRESET)' ? null : `reasonOf gave ${reason}, without the cause message`;
    },
  },
  {
    name: 'terrain: --check sees a missing prefixed plate file',
    guard: TERRAIN_BUILD,
    nodeArgs: PHOTO_NODE_ARGS,
    args: ['--check'],
    setup: () => {
      terrainMissingWrite = terrainWrite(terrainMissingRoot);
      terrainMissingFile = terrainListing(terrainMissingRoot).find((f) => /^fixture-hillshade-640\.[0-9a-f]{10}\.webp$/.test(f)) ?? null;
      if (terrainMissingFile) fs.unlinkSync(path.join(terrainMissingRoot, TERRAIN_PUBLIC, terrainMissingFile));
      return ['--root', terrainMissingRoot];
    },
    expectExit: 1,
    expectOutput: ['terrain: 1 stale'],
    check: (output) => {
      if (terrainMissingWrite) return terrainMissingWrite;
      if (!terrainMissingFile) return 'the write run built no fixture-hillshade-640.<hash>.webp to delete';
      return output.includes(`${TERRAIN_PUBLIC}/${terrainMissingFile} (missing)`) ? null : `output does not name ${terrainMissingFile} as missing`;
    },
  },
  {
    name: 'terrain: removing a plate sweeps only its files',
    guard: TERRAIN_BUILD,
    nodeArgs: PHOTO_NODE_ARGS,
    args: [],
    setup: () => {
      terrainRemoveWrite = terrainWrite(terrainRemoveRoot);
      terrainRemoveBuilt = terrainListing(terrainRemoveRoot).filter((f) => f.startsWith('fixture-')).length;
      const rel = path.join(terrainRemoveRoot, 'data/terrain/plates.json');
      const registry = JSON.parse(fs.readFileSync(rel, 'utf-8'));
      registry.plates = registry.plates.filter((p) => p.id !== FIXTURE_PLATE.id);
      fs.writeFileSync(rel, `${JSON.stringify(registry, null, 2)}\n`);
      return ['--root', terrainRemoveRoot];
    },
    expectExit: 0,
    expectOutput: ['terrain: removed stale public/terrain/fixture-', 'terrain: OK'],
    check: () => {
      if (terrainRemoveWrite) return terrainRemoveWrite;
      if (terrainRemoveBuilt !== FIXTURE_FILES.length) return `the first write built ${terrainRemoveBuilt} fixture files, expected ${FIXTURE_FILES.length}`;
      const left = terrainListing(terrainRemoveRoot).filter((f) => f.startsWith('fixture-'));
      if (left.length) return `fixture files survived the sweep: ${left.join(', ')}`;
      if (JSON.stringify(terrainListing(terrainRemoveRoot)) !== JSON.stringify(terrainListing(repoRoot)))
        return `public/terrain/ lists ${terrainListing(terrainRemoveRoot).join(', ')}, not the repo's files`;
      return terrainBytesEqual(terrainRemoveRoot, [...matterhornFiles(), ...TERRAIN_HOME_MODULES, 'data/generated/plates.ts']);
    },
  },
  {
    name: 'terrain: --check names the files of a hillshade size dropped from a plate (15 WR-01)',
    guard: TERRAIN_BUILD,
    nodeArgs: PHOTO_NODE_ARGS,
    args: ['--check'],
    setup: () => {
      terrainDropCheck = terrainDropSize(terrainDropCheckRoot);
      return ['--root', terrainDropCheckRoot];
    },
    expectExit: 1,
    expectOutput: ['terrain: stale data/generated/plates.ts (bytes differ from a fresh build)', 'terrain: 3 stale'],
    check: (output) => {
      const { writeError, dropped } = terrainDropCheck;
      if (writeError) return writeError;
      if (dropped.length !== 2) return `the first write built ${dropped.length} fixture-hillshade-1100 files, expected 2`;
      const unnamed = dropped.filter((f) => !output.includes(`terrain: extra ${TERRAIN_PUBLIC}/${f}`));
      return unnamed.length ? `output does not name ${unnamed.join(', ')} as extra` : null;
    },
  },
  {
    name: 'terrain: a write sweeps a dropped hillshade size, plates.ts stops naming it, Matterhorn stays byte-equal (15 WR-01)',
    guard: TERRAIN_BUILD,
    nodeArgs: PHOTO_NODE_ARGS,
    args: [],
    setup: () => {
      terrainDropWrite = terrainDropSize(terrainDropWriteRoot);
      return ['--root', terrainDropWriteRoot];
    },
    expectExit: 0,
    expectOutput: ['terrain: removed stale public/terrain/fixture-hillshade-1100.', 'terrain: OK'],
    check: () => {
      const { writeError, dropped } = terrainDropWrite;
      if (writeError) return writeError;
      if (dropped.length !== 2) return `the first write built ${dropped.length} fixture-hillshade-1100 files, expected 2`;
      const left = terrainListing(terrainDropWriteRoot).filter((f) => FIXTURE_1100.test(f));
      if (left.length) return `dropped-size files survived the sweep: ${left.join(', ')}`;
      const kept = terrainListing(terrainDropWriteRoot).filter((f) => f.startsWith('fixture-'));
      if (kept.length !== FIXTURE_FILES.length - 2) return `${kept.length} fixture files left, expected ${FIXTURE_FILES.length - 2}: ${kept.join(', ')}`;
      const plates = fs.readFileSync(path.join(terrainDropWriteRoot, 'data/generated/plates.ts'), 'utf-8');
      if (plates.includes('fixture-hillshade-1100')) return 'plates.ts still references a fixture-hillshade-1100 poster';
      const same = terrainBytesEqual(terrainDropWriteRoot, [...matterhornFiles(), ...TERRAIN_HOME_MODULES]);
      if (same) return same;
      const r = spawnSync(process.execPath, [...PHOTO_NODE_ARGS, TERRAIN_BUILD, '--check', '--root', terrainDropWriteRoot], { encoding: 'utf-8' });
      return r.status === 0 ? null : `--check after the sweep exited ${r.status}: ${`${r.stdout ?? ''}${r.stderr ?? ''}`.trim()}`;
    },
  },
  {
    // 16-15 (DATA-12, T-16-37): the overview is built by the same write as every plate, so its
    // files survive the sweep, and the --check that follows prints terrain: OK on the same root.
    name: 'terrain: the overview builds in the same run and Matterhorn stays byte-equal',
    guard: TERRAIN_BUILD,
    nodeArgs: PHOTO_NODE_ARGS,
    args: ['--check'],
    setup: () => {
      for (const f of overviewContourFiles(terrainOverviewRoot)) fs.unlinkSync(path.join(terrainOverviewRoot, TERRAIN_PUBLIC, f));
      fs.rmSync(path.join(terrainOverviewRoot, OVERVIEW_MODULE), { force: true });
      terrainOverviewWrite = terrainWrite(terrainOverviewRoot);
      return ['--root', terrainOverviewRoot];
    },
    expectExit: 0,
    expectOutput: ['terrain: OK'],
    check: () => {
      if (terrainOverviewWrite) return terrainOverviewWrite;
      const built = overviewContourFiles(terrainOverviewRoot);
      if (built.length !== 1) return `${built.length} overview-contours-alps files after the write, expected 1`;
      if (!fs.existsSync(path.join(terrainOverviewRoot, OVERVIEW_MODULE))) return `the write did not rebuild ${OVERVIEW_MODULE}`;
      if (JSON.stringify(terrainListing(terrainOverviewRoot)) !== JSON.stringify(terrainListing(repoRoot)))
        return `public/terrain/ lists ${terrainListing(terrainOverviewRoot).join(', ')}, not the repo's files`;
      // Every repo file in public/terrain/ (Matterhorn's nine, the plates', the overview's) and the four home modules.
      return terrainBytesEqual(terrainOverviewRoot, [...matterhornFiles(), ...TERRAIN_HOME_MODULES, 'data/generated/plates.ts', OVERVIEW_MODULE]);
    },
  },
  {
    // DATA-12 edge "empty": OverviewConfig holds 3 to 5 summits; the failure names the file and writes nothing.
    name: 'terrain: an overview.json with two summits fails, naming the file, and writes nothing',
    guard: TERRAIN_BUILD,
    nodeArgs: PHOTO_NODE_ARGS,
    args: ['--root', terrainTwoSummitsRoot],
    expectExit: 1,
    expectOutput: ['terrain: data/terrain/overview.json: summits: '],
    check: () =>
      terrainBytesEqual(terrainTwoSummitsRoot, [...matterhornFiles(), ...TERRAIN_HOME_MODULES, 'data/generated/plates.ts', OVERVIEW_MODULE]),
  },
  {
    // D-17: each region is drawn as its plate's extent, so a region on an unregistered plate fails (write and --check alike).
    name: 'terrain: a region whose plate is not registered fails, naming regions.json',
    guard: TERRAIN_BUILD,
    nodeArgs: PHOTO_NODE_ARGS,
    args: ['--check', '--root', terrainNoPlateRoot],
    expectExit: 1,
    expectOutput: ['terrain: data/regions/regions.json: region ', 'plate unregistered is not in data/terrain/plates.json'],
  },
  {
    // DATA-12 edge "one region": the overview still writes that region's one outline, and the plates are untouched.
    name: 'terrain: with one region the overview holds one outline',
    guard: TERRAIN_BUILD,
    nodeArgs: PHOTO_NODE_ARGS,
    args: ['--check'],
    setup: () => {
      editRootJson(terrainOneRegionRoot, 'data/regions/regions.json', (r) => {
        r.regions = r.regions.slice(0, 1);
      });
      terrainOneRegionWrite = terrainWrite(terrainOneRegionRoot);
      return ['--root', terrainOneRegionRoot];
    },
    expectExit: 0,
    expectOutput: ['terrain: OK'],
    check: () => {
      if (terrainOneRegionWrite) return terrainOneRegionWrite;
      const meta = overviewMeta(terrainOneRegionRoot);
      if (!meta) return `${OVERVIEW_MODULE} is unreadable after the write`;
      const first = JSON.parse(fs.readFileSync(path.join(repoRoot, 'data/regions/regions.json'), 'utf-8')).regions[0];
      const outlines = meta.outlines.map((o) => `${o.region}/${o.plate}`);
      if (JSON.stringify(outlines) !== JSON.stringify([`${first.id}/${first.plate}`]))
        return `outlines are ${outlines.join(', ') || 'none'}, expected ${first.id}/${first.plate}`;
      if (meta.outlines[0].corners.length !== 4) return `the outline has ${meta.outlines[0].corners.length} corners, expected 4`;
      return terrainBytesEqual(terrainOneRegionRoot, [...matterhornFiles(), ...TERRAIN_HOME_MODULES, 'data/generated/plates.ts']);
    },
  },
  {
    name: 'geo: lib/geo.ts agrees with proj4 within 1 m over the Ortler plate',
    fn: () => {
      // EPSG:2056 CH1903+ / LV95 as published in the EPSG registry (epsg.io/2056.proj4).
      const lv95 =
        '+proj=somerc +lat_0=46.9524055555556 +lon_0=7.43958333333333 +k_0=1 +x_0=2600000 +y_0=1200000 +ellps=bessel +towgs84=674.374,15.056,405.346,0,0,0,0 +units=m +no_defs +type=crs';
      const x = ORTLER_LV95;
      const points = [];
      for (let i = 0; i <= 12; i++) {
        for (let j = 0; j <= 12; j++) {
          points.push({ e: x.west + ((x.east - x.west) * i) / 12, n: x.south + ((x.north - x.south) * j) / 12 });
        }
      }
      // proj4 takes and returns [x, y]: easting/northing in, longitude/latitude out.
      const wgs = points.map(({ e, n }) => {
        const [lon, lat] = proj4(lv95, 'EPSG:4326', [e, n]);
        return { lat, lon };
      });
      const back = geoBatch('wgs84ToLv95', wgs);
      const worst = Math.max(...points.map((pt, i) => gridDistance(pt, back[i])));
      return worst <= 1 ? null : `lib/geo.ts is up to ${worst.toFixed(3)} m from proj4 over the Ortler plate (limit 1 m)`;
    },
  },
  {
    name: 'geo: EPSG:3035 maps its centre to its false origin and round-trips the Saalfelden corners',
    fn: () => {
      // lat_0 52, lon_0 10 is the LAEA projection centre; x_0 / y_0 its false origin.
      const [centre] = plateGridBatch('toGrid', 'EPSG:3035', [{ lat: 52, lon: 10 }]);
      const off = gridDistance(centre, { e: 4321000, n: 3210000 });
      if (!(off <= 0.001)) return `the centre maps ${off.toFixed(4)} m from the false origin (limit 0.001 m)`;
      const x = SAALFELDEN_LAEA;
      const corners = [
        { e: x.west, n: x.south },
        { e: x.east, n: x.south },
        { e: x.east, n: x.north },
        { e: x.west, n: x.north },
      ];
      const back = plateGridBatch('toGrid', 'EPSG:3035', plateGridBatch('fromGrid', 'EPSG:3035', corners));
      const worst = Math.max(...corners.map((c, i) => gridDistance(c, back[i])));
      return worst <= 0.001 ? null : `a Saalfelden corner round-trips ${worst.toFixed(4)} m off (limit 0.001 m)`;
    },
  },
  {
    name: "type-check: tsconfig.jest.json covers every file Jest's testMatch runs, outside __tests__/ too (15 WR-03)",
    fn: jestTypeCheckCoverage,
  },
  ...WORKFLOW_SHELL_CASES,
  ...CI_GATE_PARSER_CASES,
];

let failed = 0;
const selected = only === null ? cases : cases.filter((c) => c.name.startsWith(only));
if (tap) console.log(`TAP version 13\n1..${selected.length}`);
for (const [index, c] of selected.entries()) {
  if (c.fn) {
    let error;
    try {
      // A case may be async (the Tailwind scan cases); a sync one is unchanged by await.
      error = await c.fn();
    } catch (err) {
      error = `threw: ${err.message}`;
    }
    report(index, c, error ? [error] : [], '');
    continue;
  }
  const extraArgs = c.setup ? c.setup() ?? [] : [];
  const result = spawnSync(process.execPath, [...(c.nodeArgs ?? []), c.guard, ...c.args, ...extraArgs], {
    encoding: 'utf-8',
    input: c.input,
    cwd: c.cwd,
  });
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;
  const problems = [];
  if (result.error) problems.push(`spawn error: ${result.error.message}`);
  if (result.status !== c.expectExit) {
    problems.push(`expected exit ${c.expectExit}, got ${result.status}`);
  }
  for (const fragment of c.expectOutput ?? []) {
    if (!output.includes(fragment)) problems.push(`output lacks: ${fragment}`);
  }
  const checkError = c.check ? c.check(output) : null;
  if (checkError) problems.push(checkError);
  report(index, c, problems, output);
}

function report(index, c, problems, output) {
  if (problems.length > 0) failed++;
  if (tap) {
    // TAP 13 report (for tooling that consumes a standard test format)
    console.log(`${problems.length === 0 ? 'ok' : 'not ok'} ${index + 1} - ${c.name}`);
    if (problems.length > 0) {
      console.log('  ---');
      console.log(`  message: ${JSON.stringify(problems.join('; '))}`);
      console.log('  ...');
    }
  } else if (problems.length === 0) {
    console.log(`PASS ${c.name}`);
  } else {
    console.log(`FAIL ${c.name}`);
    for (const p of problems) console.log(`  - ${p}`);
    if (output) console.log(output.replace(/\r\n/g, '\n').replace(/^/gm, '    | '));
  }
}

for (const file of [lowerUpdateBaseline, raiseUpdateBaseline, raisePaletteRatchet, lowerPaletteRatchet, pngIgnoredRoot, pngStrayRoot, classnamesMovedRoot, classnamesMovedChangedRoot, classnamesUnchangedRoot, snapshotMergeRoot, parityGoodRoot, parityBadRoot, parityNestedFloorRoot, parityUnflooredLineRoot, ciGateRenamedRoot, ciGateNoChangesNeedRoot, ciGateUnconditionedRoot, ciGatePathsIgnoreRoot, photoDataControlRoot, photoDataOffsetRoot, photoDataRomeRoot, photoDataHomeCauseRoot, photoDataGpsRoot, photoDataOffPlateRoot, photoDataAerialAltRoot, photoDataDjiGroundRoot, photoDataGroundSourceRoot, photoMapMissingRoot, photoMapOrphanRoot, photoMapDuplicateRoot, photoMapUnknownRegionRoot, photoMapUnknownPlateRoot, photoMapCountryRoot, photoMapMovedRoot, photoDeriveRoot, exifMappedRoot, exifUnmappedRoot, exifDuplicateRoot, terrainFixtureRoot, terrainLaeaRoot, terrainStripRoot, terrainStripBandRoot, terrainUnreadableRoot, terrainMissingRoot, terrainRemoveRoot, terrainDropCheckRoot, terrainDropWriteRoot, fetchOutRoot, ...testCountTempFiles, ...ciGateTempRoots, ...clientJsTempRoots, ...ciScriptTempRoots, ...auditTempRoots, ...telemetryTempRoots, ...privacyTempRoots]) {
  if (file) fs.rmSync(path.dirname(file), { recursive: true, force: true });
}

const filter = only === null ? '' : ` (--only ${only})`;
if (selected.length === 0) {
  console.error(`selftest: no case name starts with the text${filter}`);
} else if (tap) {
  console.log(`# tests ${selected.length}\n# pass ${selected.length - failed}\n# fail ${failed}${filter}`);
} else {
  console.log(`selftest: ${selected.length - failed}/${selected.length} cases passed${filter}`);
}
process.exit(failed > 0 || selected.length === 0 ? 1 : 0);
