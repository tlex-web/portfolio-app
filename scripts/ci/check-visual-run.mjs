#!/usr/bin/env node

/**
 * CI helper: reports the result of the "Visual Regression" job for a commit
 *
 * Reads the public GitHub REST API (no dependencies, Node 24 global fetch).
 * Used by the zero-diff gate in e2e/visual/README.md: the commit is pushed to a
 * new ci/** branch, "Full suite" is started on that branch with part visual,
 * and this script tells whether the pixel comparison passed.
 *
 * "Full suite" can run in parts (D-20), so the newest run that did not skip the
 * job decides: a later e2e or perf run on the same commit changes nothing.
 *
 * Usage:
 *   node scripts/ci/check-visual-run.mjs [--sha <sha>] [--job "Visual Regression"]
 *     [--workflow <file>] [--wait <minutes>]
 *
 *   --sha       commit to check (default: git rev-parse HEAD)
 *   --job       job name inside the workflow run (default "Visual Regression")
 *   --workflow  file name of the workflow (default "full-suite.yml"); a commit
 *               from before Phase 21 was compared by CI, so read it with
 *               --workflow ci.yml
 *   --wait      minutes to keep polling (every 60 s) while the job is pending
 *               or missing (default 0: check once)
 *
 * Owner/repo come from `git remote get-url origin`. GITHUB_TOKEN, when set, is
 * sent as a bearer token (raises the 60 requests/hour anonymous limit).
 *
 * Output and exit code:
 *   PASS <job url>                  exit 0
 *   FAIL <conclusion> <job url>     exit 1
 *   PENDING <run url> | MISSING     exit 2 (after --wait minutes)
 *   ERROR <message>                 exit 2 (API or git failure; never a pass)
 */

import { execFileSync } from 'child_process';
import fs from 'fs';
import { fileURLToPath } from 'url';

const POLL_MS = 60_000;

/**
 * The runs of one workflow file, newest first (by created_at, then id). The file
 * is matched by `path`: `name` holds the run name once a workflow sets run-name.
 */
export function runsOf(runs, workflow) {
  const time = (r) => Date.parse(r.created_at ?? '') || 0;
  return (runs ?? [])
    .filter((r) => String(r?.path ?? '').split('@')[0] === `.github/workflows/${workflow}`)
    .sort((a, b) => time(b) - time(a) || (b.id ?? 0) - (a.id ?? 0));
}

/** The job with the exact name in a run's job list, or null. */
export function pickJob(jobs, job) {
  return (jobs ?? []).find((j) => j && j.name === job) ?? null;
}

/**
 * What one run says about the job.
 * @param jobs  `jobs` of that run
 * @returns 'pass' | 'fail' | 'pending' | 'missing' | 'skipped'
 */
export function judgeRun(run, jobs, job) {
  const found = pickJob(jobs, job);
  if (!found) {
    // Jobs are created as the run starts; a finished run without the job never had it.
    return run.status === 'completed' ? 'missing' : 'pending';
  }
  if (found.status !== 'completed') return 'pending';
  if (found.conclusion === 'skipped') return 'skipped';
  return found.conclusion === 'success' ? 'pass' : 'fail';
}

/**
 * Outcome of a check: the newest run that did not skip the job decides.
 * @param runs    `workflow_runs` from GET /actions/runs?head_sha=<sha>
 * @param jobsOf  (run) => its `jobs`, may be async; not asked about any run
 *                older than the one that decides
 * @returns { outcome: 'pass' | 'fail' | 'pending' | 'missing', run, found }
 */
export async function evaluate(runs, jobsOf, { workflow, job }) {
  for (const run of runsOf(runs, workflow)) {
    const jobs = await jobsOf(run);
    const outcome = judgeRun(run, jobs, job);
    if (outcome !== 'skipped') return { outcome, run, found: pickJob(jobs, job) };
  }
  return { outcome: 'missing', run: null, found: null };
}

/**
 * A `jobsOf` that remembers the answer of a finished run that skipped `job`, so
 * --wait spends no request a minute on it. A re-run counts up `run_attempt` and
 * is asked again.
 */
export function rememberSkipped(fetchJobs, job) {
  const known = new Map();
  return async (run) => {
    const key = `${run.id}/${run.run_attempt}`;
    if (known.has(key)) return known.get(key);
    const jobs = await fetchJobs(run);
    if (run.status === 'completed' && judgeRun(run, jobs, job) === 'skipped') known.set(key, jobs);
    return jobs;
  };
}

/** The MISSING line. The start command fits only this job of this workflow, so other calls go without it. */
export function missingLine({ workflow, job, sha }) {
  const line = `MISSING no "${job}" job ran in ${workflow} for ${sha}`;
  return workflow === 'full-suite.yml' && job === 'Visual Regression'
    ? `${line}; start it with: gh workflow run full-suite.yml --ref BRANCH -f part=visual`
    : line;
}

function parseArgs(argv) {
  const args = { sha: null, job: 'Visual Regression', workflow: 'full-suite.yml', wait: 0 };
  const valued = { '--sha': 'sha', '--job': 'job', '--workflow': 'workflow', '--wait': 'wait' };
  for (let i = 0; i < argv.length; i++) {
    const key = valued[argv[i]];
    const value = argv[i + 1];
    if (!key) usage(`unknown argument ${argv[i]}`);
    if (value === undefined || value.startsWith('--')) usage(`${argv[i]} needs a value`);
    args[key] = value;
    i++;
  }
  args.wait = Number(args.wait);
  if (!Number.isFinite(args.wait) || args.wait < 0) usage('--wait needs a number of minutes >= 0');
  return args;
}

function usage(message) {
  console.error(`check-visual-run: ${message}`);
  console.error('usage: check-visual-run.mjs [--sha <sha>] [--job <name>] [--workflow <file>] [--wait <minutes>]');
  process.exit(2);
}

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

/** owner/repo from an https or ssh GitHub remote URL. */
export function parseRemote(url) {
  const m = /github\.com[/:]([^/]+)\/([^/]+?)(?:\.git)?\/?$/.exec(String(url).trim());
  return m ? { owner: m[1], repo: m[2] } : null;
}

async function getJson(url) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'portfolio-app-check-visual-run',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(url, { headers });
  if (!res.ok) {
    const remaining = res.headers.get('x-ratelimit-remaining');
    const hint = remaining === '0' ? ' (rate limit reached; set GITHUB_TOKEN)' : '';
    throw new Error(`GET ${url} -> HTTP ${res.status}${hint}`);
  }
  return res.json();
}

const fetchJobs = async (run) => (await getJson(`${run.jobs_url}?per_page=100`)).jobs ?? [];

async function check({ owner, repo, sha, workflow, job, jobsOf }) {
  const runsUrl = `https://api.github.com/repos/${owner}/${repo}/actions/runs?head_sha=${encodeURIComponent(sha)}&per_page=50`;
  return evaluate((await getJson(runsUrl)).workflow_runs, jobsOf, { workflow, job });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  let sha;
  let remote;
  try {
    sha = args.sha ?? git('rev-parse', 'HEAD');
    remote = parseRemote(git('remote', 'get-url', 'origin'));
  } catch (err) {
    console.log(`ERROR git: ${(err.stderr || err.message).toString().trim()}`);
    process.exit(2);
  }
  if (!remote) {
    console.log('ERROR origin is not a github.com remote');
    process.exit(2);
  }

  const jobsOf = rememberSkipped(fetchJobs, args.job);
  const deadline = Date.now() + args.wait * 60_000;
  for (;;) {
    let result = null;
    let error = null;
    try {
      result = await check({ ...remote, sha, workflow: args.workflow, job: args.job, jobsOf });
    } catch (err) {
      error = err.message;
    }
    if (result?.outcome === 'pass') {
      console.log(`PASS ${result.found.html_url}`);
      process.exit(0);
    }
    if (result?.outcome === 'fail') {
      console.log(`FAIL ${result.found.conclusion} ${result.found.html_url}`);
      process.exit(1);
    }
    if (Date.now() + POLL_MS > deadline) {
      if (error) console.log(`ERROR ${error}`);
      else if (result.outcome === 'pending') console.log(`PENDING ${result.run.html_url}`);
      else console.log(missingLine({ ...args, sha }));
      process.exit(2);
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
}

// Both real paths, so a start through a linked folder runs too instead of ending in a silent exit 0.
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  await main();
}
