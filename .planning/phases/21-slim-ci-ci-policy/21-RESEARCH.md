# Phase 21: Slim CI & CI Policy - Research

**Researched:** 2026-12-27
**Domain:** GitHub Actions, Playwright 1.66.1 projects and tags, a line-based YAML guard, npm audit, Dependabot, CodeQL
**Confidence:** HIGH for everything run against this repo's code; MEDIUM for GitHub behaviour taken from its docs; the two points that could not be checked are in the Assumptions Log

<user_constraints>
## User Constraints (from CONTEXT.md)

The text below is copied from `21-CONTEXT.md`. That file came out of `/gsd-discuss-phase 21 --auto`: only the lines under "Carried forward" are Tim's own decisions, the others are Claude's defaults.

### Locked Decisions

#### Smoke suite (CI-03)
- **D-01:** Smoke tests are existing tests with Playwright's details tag (`{ tag: '@smoke' }`), picked up by a new `smoke` project: Desktop Chrome, `grep: /@smoke/`, `grepInvert: CHROMIUM_INVERT`, `testIgnore: [VISUAL, PERF]`, `serviceWorkers: 'block'`. No spec file moves and no title changes, so the ratchet's keys stay the same. The full suite runs the same tests.
- **D-02:** The smoke set, 25 tests that ran in about 95 s with one worker (Chromium leg of `main` run 52109078791, 2026-12-27):

  | Test | Covers | Measured |
  |------|--------|----------|
  | `audit.spec.ts:132`, the 10 `ROUTES` and the 404 | axe, CLS, links, images, CSP, console on every template | 61 s |
  | `audit.spec.ts:186`, the sitemap sweep | every other sitemap page | 15.5 s |
  | `audit.spec.ts:242`, lightbox with hotspots on | axe on the open lightbox | 3.5 s |
  | `audit.spec.ts:398`, contact error summary | the error journey and axe | 1.4 s |
  | `audit.spec.ts:456` and `home-modes.spec.ts:327` | the Home poster under reduced motion | 8.2 s |
  | `photos.spec.ts:190` and `:197` | overview to region, overview to region to lightbox | 1.5 s |
  | `photos-lightbox.spec.ts:990`, `:1297` and the `ROWS` entry "Zermatt at 1366x650, Escape" (`:1421`) | Escape, steps, focus back on the figure; the `ROWS` entry does all three in one test | 2.6 s |
  | `service-worker.spec.ts:114` | the offline page through the real worker | 0.8 s |
  | `not-found.spec.ts:84` (3 tests) | a 404 from the server without echoing the slug | under 0.1 s |

  The planner may swap a test for an equal one, but every item CI-03 names stays covered.
- **D-03:** The route audits keep their three widths (375, 768, 1440) and the smoke run keeps one worker. This drops two ideas of the research, the `auditWidths` option and `--workers=2`, because the measured time doesn't need them. If a timed run misses the CI-01 limits, the first step is one width fewer in smoke, not more workers.
- **D-04:** The service-worker check needs no new override: `service-worker.spec.ts:38` already sets `serviceWorkers: 'allow'` for itself, which beats the project setting. It is in the set although CI-03 doesn't name it, because a broken worker keeps hurting returning visitors after its fix ships. It does not replace `npm run test:prod-form -- service-worker.prod`: the failure found on 2026-12-27 existed only in Vercel's build, which no CI run sees.
- **D-05:** The smoke run uses `--fail-on-flaky-tests`, as the E2E legs do today.
- **D-06:** `test-count.mjs` pins the minimum smoke list. It reads a committed list of `file::title` keys and fails when one of them is missing from the `smoke` project in the listing it already loads. Adding smoke tests needs no edit; removing one shows up as a diff of that list. Selftest cases cover a missing key, an empty list and an unreadable list.
- **D-07:** `test-count.mjs` also fails when a listed test runs in none of the full-suite projects (`chromium`, `firefox`, `webkit`, `visual-dark`, `visual-light`, `perf`), so a test can't stop running everywhere while it still counts (research Pitfall 8). It gets a selftest case with an orphan test.
- **D-08:** The test-count baseline is raised with `--update` before the cut. It still holds 3,656 from 2026-11-26, and Phase 20 already ran 2,914 Jest tests against 2,805 in it, so tests could vanish during this phase without the ratchet noticing.

#### Job shape of `ci.yml` (CI-01, CI-02)
- **D-09:** The jobs are `changes`, `lint-and-typecheck`, `unit-tests`, `build-and-smoke` (name "Build and Smoke"), `security-audit`, `dependency-review` and `ci-ok`. `build-and-smoke` replaces `build`, `e2e-tests` and `visual-regression`. It needs only `changes`, so it runs beside lint and unit tests instead of after them.
- **D-10:** `ci.yml`, the `IN(...)` list in `scripts/ci/ci-ok.jq` and the selftest constants (`CI_JOBS`, `HEAVY_JOBS`, `selftest.mjs:149-151`) change in one commit, because lint fails otherwise. In `ci-ok.jq` ids are only removed or renamed; no new skip condition is added.
- **D-11:** `build-and-smoke` runs in the Playwright container, tag equal to the lockfile (parity rule 4), in this order: install, `npm run build`, `npm run budget:client-js`, smoke. The app is built once: a `PW_PREBUILT` switch in `playwright.config.ts`, read only when `CI` is set, makes the web server run `npm run start` alone. The full suite and the baseline workflow don't set it and keep building for themselves.
- **D-12:** The client-JS step stays exactly `npm run budget:client-js`: no pipe, no `continue-on-error`, no `if:`. The two selftest cases that watch the step (`e225406`) follow it to the new job.
- **D-13:** The cap has 0 B of room, and its base was measured on the bare `ubuntu-latest` runner, not in the container. The first push must show 1,841,772 B in 24 files again. If the figure differs with no code change, stop and ask Tim: a base reset is his (20 D-21).
- **D-14:** The `nextjs-build` upload goes, since it never uploaded anything (20-REVIEW IN-04). The Playwright report is uploaded only when the job fails.
- **D-15:** The docs-only fast path and its file list don't change. `.github/dependabot.yml`, the new workflow and the new scripts count as code.

#### Full suite (CI-04)
- **D-16:** New file `.github/workflows/full-suite.yml`, workflow name "Full suite", started by `workflow_dispatch` only, top-level `permissions: contents: read`, no secrets. The job names are "E2E Tests" (matrix over three engines), "Visual Regression" and "Performance Budgets". The E2E and visual steps move over unchanged, with `--fail-on-flaky-tests`, `--update-snapshots=none` and their timeouts.
- **D-17:** One input, `part`: `all` (default), `e2e`, `visual` or `perf`. The run name shows the part, so a partial run can't be taken for the full record. Only a green `all` run counts as a phase-close record. The input reaches the shell through `env` only.
- **D-18:** The perf suite moves here from `visual-baselines.yml` (20 D-24) with `--project=perf`, no `--retries` flag, `PW_CONTAINER_TAG` set, `PHOTO_LCP_RUNS` not set, and both JSON uploads with `if-no-files-found: error`. `visual-baselines.yml` then only makes screenshots, so its `suite` input goes.
- **D-19:** The list of when to run it goes into `scripts/README.md`, with a short pointer in the workflow's header:
  - before merging an upgrade of Next, React, Playwright, motion or Three, and before any Dependabot major; a monthly group that moves one of these packages counts;
  - after a risky change: lightbox, proxy, CSP, service worker, terrain build, view transitions;
  - once at the close of every feature phase, recorded in its VERIFICATION with run id and SHA;
  - when a smoke failure looks like an engine problem.

#### Baseline workflow and zero-diff tools (CI-05)
- **D-20:** `check-visual-run.mjs` defaults to workflow "Full suite". It must skip a run whose "Visual Regression" job was skipped by `part`, because today it takes the newest run and counts anything but `success` as a failure. A later `e2e` run on the same commit would otherwise turn a passed comparison into a failure. The selftest constant (`VISUAL_JOB`, `selftest.mjs:181`) and its fixtures follow.
- **D-21:** `e2e/visual/README.md` is rewritten for the new flow: push a `ci/**` branch, start "Full suite" with `part=visual` on it, then run `check-visual-run.mjs`. The old `ci/07-NN` force-push steps go. Only Tim commits PNGs, as before.

#### Guard and selftest (GUARD-11, GUARD-12)
- **D-22:** A new rule allows only `push` and `pull_request` as triggers of `ci.yml`. It is an allow list, so any other event fails, including `workflow_dispatch`, `schedule`, `workflow_call`, `repository_dispatch` and `merge_group`.
- **D-23:** A new rule bans the `concurrency` key in `ci.yml` completely, at workflow and job level. A ban is simpler than judging an expression, and GitHub also cancels a waiting run of a group without `cancel-in-progress`.
- **D-24:** "No other workflow reports `CI OK`" is already covered by rules 5, 6, 11 and 18. The phase checks them against `full-suite.yml` and adds only missing selftest cases.
- **D-25:** A step in the `changes` job fails a pull request whose title holds a GitHub skip marker. `main`'s merge commits carry the pull request title, and a marker there would start no CI run, so production would wait with nothing to re-run. The step reads the current title from the API, because a re-run gets the old event data, and the title reaches the shell only as data. No new job and no new trigger type. What stays open is a title edited after the last run or a hand-written merge message; `scripts/README.md` says so.
- **D-26:** Every failure message of `check-ci-gate.mjs` gets a selftest case that fails when its check is removed. The known gaps are in the v2.1 file `19.1 deferred-items.md`: a job name that only contains `CI OK`, no job with id `ci-ok`, an unknown id in `needs`, more than one `IN(...)`, `ci.yml` without jobs or without `on:`, an unreadable workflow file, and the word boundaries of rule 11.
- **D-27:** The guard stays a line-by-line reader without a YAML library (Tim, 19.1). `full-suite.yml` is written in the same plain block style as `ci.yml`.

#### Audit gate and dependency review (CI-06)
- **D-28:** `scripts/ci/audit-gate.mjs` replaces both audit steps. It parses `npm audit --omit=dev --json` and never judges by the exit code, which is 1 for findings and for a failed call alike. High or critical in production fails. Low and moderate in production, and everything in development dependencies, are warnings.
- **D-29:** A call counts as failed when the output is no JSON, has an `error` key or lacks `metadata.vulnerabilities`. Only a failed call is retried, three attempts in all with a pause between them; findings are never retried. If the production call still fails, the gate fails. If only the second call for development findings fails, that is a warning.
- **D-30:** Recommended, Tim confirms: an advisory without a fix goes on a committed exception list with GHSA id, package, reason, date added and an expiry at most 30 days later. An expired, incomplete or longer entry fails the gate, an entry that matches no finding is a warning, and each new entry needs Tim's OK. The list starts empty; production had 0 advisories at the close of Phase 20.
- **D-31:** Fixture selftests prove each case without a network: clean, production high, production critical, production moderate, development only, failed call, failed call that recovers on a retry, non-JSON output, valid exception, expired exception, exception without a reason.
- **D-32:** Recommended, Tim confirms: `dependency-review` keeps `fail-on-severity: moderate`. It only judges packages a pull request adds, where a stricter limit is cheap.

#### Dependabot (CI-07)
- **D-33:** Both ecosystems, npm and GitHub Actions, run monthly. The version groups stay `tailwind`, `development-dependencies` and `production-dependencies`; the Actions updates get one group of their own. The `ignore` list doesn't change.
- **D-34:** Security updates get two groups, production and development, with `applies-to: security-updates`, so a broken development fix can't hold up a production fix. They are not bound to the schedule. `@playwright/test` is excluded from every group.
- **D-35:** `reviewers` and `include: scope` go; the second one doubles the scope in titles such as `chore(deps-dev)(deps-dev):`. The comment that names `ci.yml` and `visual-baselines.yml` as the places of the container tag gains `full-suite.yml`.
- **D-36:** Recommended, Tim confirms: `cooldown` of 7 days (`default-days: 7`) for both ecosystems. It never delays security updates.

#### Budget-gate leftovers from Phase 20
- **D-37:** The photo LCP gate also checks what it measured (WR-01, G4): the page answered 200, it is the page named in `photo-baseline.json`, the LCP element is that photo in every run (name without the content hash), and the run count equals `runs`. The status is recorded in the sample first, so the evidence survives a failure. The budget stays 4,600 ms.
- **D-38:** `check-client-js.mjs` enforces `perPhaseAllowanceBytes` (WR-03, G2): a line over the amount, a line without phase or reason, or a second line for the same phase is an invalid budget. This has to land before Phase 22 adds the first line.
- **D-39:** `check-client-js.mjs` and `check-visual-run.mjs` compare real paths before running `main()` (WR-04, G3), so a linked folder no longer ends in a silent exit 0. The new `audit-gate.mjs` does the same from the start.
- **D-40:** After D-37 to D-39 the open rows of `20-VALIDATION.md` are closed with their evidence and `nyquist_compliant` is set.

#### CodeQL and limit probe (CLEAN-02, CLEAN-03)
- **D-41:** The goal is to fix all 11 alerts and dismiss none:
  - #8 `fetch-trails.mjs`, `stripTags`: fix in code;
  - #11 `photos-hotspots.test.ts`: compare the host of the parsed URL, not a substring;
  - #12, #13, #14, regular expressions in `summit.test.tsx`, `trail-profiles.test.ts` and `client-graph.test.ts`: rewrite without nested repetition; the last two hold the same helper, so one shared version is enough;
  - #15 to #18 `selftest.mjs`: pass values to the child process as data, not inside the code string;
  - #19, #20 `not-found.spec.ts`, `withoutScripts`: a stricter way to remove script elements.

  Each rewritten test must still fail on the fault it was written for, and no test is deleted. If one can't be fixed without weakening the test, its dismissal and the reason are Tim's.
- **D-42:** The alerts close only when the fix is on `main`. The phase close checks that the list of open alerts is empty.
- **D-43:** The limit probe prints one line with the number of the request that got the 429, how many requests this run had sent by then, and the `Retry-After` value. The "rate limited" message of the default level names its request too. It is proven against a local stub. A run against production locks Tim's IP out for up to an hour, so it is optional and his call.

#### `ci/*` branches (CI-08)
- **D-44:** Deletion is the last step, after the merge and Tim's OK at that point. The list is made fresh then, including this phase's own `ci/21-*` branches. For each branch: no open pull request, and its tip is an ancestor of `origin/main`. A tip that is not on `main` gets the tag `archive/ci/<name>` first. On 2026-12-27 all 30 branches are on `main`, so none needs a tag. The `ci/**` trigger stays.

#### Proof and rollout
- **D-45:** Order of work:
  1. Raise the ratchet baseline (D-08) and close the budget-gate leftovers (D-37 to D-39).
  2. Add `full-suite.yml` and the tools around it, and prove it (D-46).
  3. Add the smoke tags, the smoke project and the ratchet checks.
  4. Cut `ci.yml` together with its guard rules and selftests.
  5. The audit gate, Dependabot, CodeQL and the limit probe can land at any point, but not in the commit of step 4.

  The old CI covers everything before step 4.
- **D-46:** GitHub starts a `workflow_dispatch` workflow only once its file is on `main`. To prove it before the merge, one commit on a throwaway `ci/21-*` branch adds a temporary `push` trigger. That commit never enters the phase branch.
- **D-47:** The push path of the slim `ci.yml` is proven on a `ci/21-*` branch before the pull request, since a `push` run differs from a pull request run and the merge commit gets the `push` run.
- **D-48:** A throwaway `ci/21-*` branch with one deliberately failing `@smoke` test shows `CI OK` red (success criterion 2). It is never merged.
- **D-49:** The three timed runs are three `CI` runs of the phase's own pull request, each on a code diff; re-running the whole workflow counts. Wall time is from the run's start to the end of `CI OK`; job-minutes are the sum of all job durations. Limits: 7 minutes and 12 job-minutes in each run. The closing pull request, which holds only `.planning/` files, shows the docs-only fast path.
- **D-50 [informational]:** After the merge, VERIFICATION records the Vercel hold and release with timestamps, the first green "Full suite" run on `main` with run id and SHA, and that `CI OK` is still the only required check. The recovery steps for a stuck release go into `scripts/README.md`: re-run the workflow for the merge commit, or Force Promote in Vercel when no run exists.
- **D-51 [informational]:** Branch `gsd/phase-21-slim-ci-ci-policy` was cut on 2026-12-27 from the tip of `fix/service-worker-build-hash` (`d59762e`, which is `main` `d5ce656` plus one planning commit), as STATE.md asks.

#### Tim's checkpoints (inputs the roadmap reserves for him)
All open on 2026-12-27. None of these was put to him in this session.
- The rule for an advisory without a fix (D-30), the dependency-review severity (D-32) and the Dependabot cooldown with a monthly cadence for Actions (D-33, D-36). Asked before the plan that builds them.
- Pushes. The `ci/20-*` approval doesn't cover this phase. To ask for: plain pushes of new `ci/21-*` branches, including the two throwaway branches (D-46, D-48); pushing the phase branch and opening its draft pull request; re-runs for the timing. Not included: force pushes, pushes to `main`, PNG commits.
- Any dismissal of a CodeQL alert (D-41), and a client-JS base reset if D-13 calls for one.
- Merging this phase's pull request on its own with a merge commit, then watching the Vercel hold (D-50).
- Starting the first "Full suite" run on `main`, or his OK for Claude to start it.
- The OK to delete the `ci/*` branches, at that time (D-44).

#### Carried forward (decided earlier, not re-asked)
- Tim, 2026-12-26 (ROADMAP v2.2 rules, REQUIREMENTS "Out of Scope"): the full suite is "Manual only"; no `concurrency` block that can cancel a run on `main`; no manual start in `ci.yml`; no new npm dependencies; CI before features.
- Tim, 2026-12-26 (PROJECT.md Key Decisions): Dependabot monthly and grouped; the audit fails on production high or critical and on a failed call, development findings warn; `ci/*` "Delete old, keep trigger".
- Tim, 2026-12-27: "G1 now, rest in Phase 21" for the open gaps of `20-VALIDATION.md` (D-37 to D-39).
- Phase 19.1: `pull_request_target` is banned in every workflow (D-01), and `ci.yml` has no manual start (D-02). A pull request whose head commit has a skip marker stays blocked until a commit without one is pushed.
- Phase 13: `CI OK` is the only required check, no bypass, merge commits only, Tim merges, settings are his (D-01 to D-05). The docs-only fast path lives inside `ci.yml`, never in a path filter (D-08, D-09).
- Tests are rewritten, never deleted; per-platform tags with a reason, never `test.skip` (GUARD-03, 12-23).
- Install with the bundled npm, not the global 11.6.1 shim.

### Claude's Discretion

- File names of the smoke list, the exception list and the fixtures; npm script names; rule numbers and messages.
- Timeouts of the new jobs, above the observed runs but far below 60 minutes.
- Where the shared helper for #13 and #14 lives.
- Whether the info findings IN-01 to IN-03 of `20-REVIEW.md` are fixed when their files are open anyway. IN-03 (the perf suite described as Home only) goes with D-18.
- The plan split and waves, within the order of D-45.

### Deferred Ideas (OUT OF SCOPE)

- A scheduled or path-triggered full run: Tim chose manual only.
- Pinning `codecov/codecov-action` to a commit SHA: optional hardening from the research, in no requirement.
- Raising the client-JS cap or resetting its base without a cause: the first allowance line belongs to Phase 22's first plan (20 D-20).

#### Reviewed Todos (not folded)
- "Keep the drone loop's Pause button on the first screen on low windows" (`.planning/todos/pending/2026-12-19-keep-the-drone-loop-s-pause-button-on-the-first-screen-on-lo.md`). The matcher scored it 0.9, above auto mode's 0.4 threshold, but it is not folded: its frontmatter says `resolves_phase: 22`, the roadmap puts VIDEO-04 in Phase 22 by Tim's decision, and this phase allows no UI change. Phase 20 handled it the same way.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description (short; full text in REQUIREMENTS.md) | Research support |
|----|---------------------------------------------------|------------------|
| CI-01 | Only the basics plus smoke on every PR and `main` push; `CI OK` within 7 min and 12 job-min in three runs | Q3, Q4, "Timing"; draft cut passed both guards in a scratch copy |
| CI-02 | `CI OK` stays the only required check and the Vercel gate | Q8, Q13; ruleset read today: `required_status_checks: [CI OK]` |
| CI-03 | Smoke suite by `@smoke` tag, pinned minimum | Q1; the 25 tests ran green as a `smoke` project |
| CI-04 | Full suite by hand only, no test lost, ratchet counts all | Q2, Q5, contradiction C1 and C2 |
| CI-05 | Baseline workflow and zero-diff tools follow | Q6, Q12 |
| CI-06 | Audit gate | Q9, prototype checked against real reports |
| CI-07 | Dependabot monthly, grouped | Q10 |
| CI-08 | Delete `ci/*` branches after Tim's OK | 30 branches on origin today; procedure in D-44 needs nothing new |
| GUARD-11 | Trigger allow list, `concurrency` ban | Q7, contradiction C3 |
| GUARD-12 | A selftest case per failure message | Q7, mutation table |
| CLEAN-02 | 11 CodeQL alerts | Q11 |
| CLEAN-03 | Limit probe prints request and `Retry-After` | "Limit probe" under Code Examples |
</phase_requirements>

## Summary

The planned shape works. I built it in a scratch copy: a `smoke` project with the 25 tests of D-02, a `PW_PREBUILT` switch, a new `ci.yml` with one `build-and-smoke` job, and a draft `full-suite.yml`. Both guards accept the files, the 25 tests pass against a build that ran as an earlier step (78 s including the server start, one worker), and the client-JS figure is still 1,841,772 B in 24 files. The chunk names and sizes of my Windows build are identical to CI's Linux build, so the container is unlikely to change them.

Four planned details don't work as written and need a small change in the plan. First, once `run-name` is set, GitHub's API returns the run name in the `name` field, so `check-visual-run.mjs` can't find its workflow by name any more; it has to match `path`. Second, a test that every project excludes is not in Playwright's listing at all, so D-07 can't see it without a listing-only project. Third, the guard's trigger reader loses event names in four YAML forms, which would be holes in an allow list. Fourth, `test-count.mjs` sees 11 tests fewer when `CI` is unset, so a local `--update` would record too low a baseline.

GUARD-12 is smaller than it looks: of 30 `fail(...)` calls, 23 already have a case that goes red when the call is removed, and 7 don't.

**Primary recommendation:** Follow D-45's order, with the four corrections of "Findings That Change a CONTEXT Decision" built in from the start, and prove `full-suite.yml` with a push-triggered run on a throwaway branch, which also covers D-37's perf proof.

## Findings That Change a CONTEXT Decision

CONTEXT.md is unchanged. Each row is a proposal for the planner.

| # | Decision | What the evidence shows | Proposal |
|---|----------|-------------------------|----------|
| C1 | D-17 with D-20 | With `run-name` set, `workflow_runs[].name` is the run name, not the workflow name. `cli/cli` `deployment.yml` has `name: Deployment` and `run-name: ${{ inputs.tag_name }} / ...`; the API returns `"name":"v2.108.0 / production"`. Without `run-name` (this repo's CI), `name` is `CI` [VERIFIED: GitHub API, read 2026-12-27]. `pickRun` compares `r.name === workflow` (`scripts/ci/check-visual-run.mjs:38`), so it would always say MISSING | Keep the run name of D-17 and match on `path`. `--workflow` takes the file name, default `full-suite.yml` |
| C2 | D-07 ("fails when a listed test runs in none of the full-suite projects", "no second listing") | A test tagged `@chromium-only @not-chromium` does not appear in `playwright test --list` at all: the listing still had 877 keys after I added one. With a project without filters it had 878 keys and 1 orphan [VERIFIED: local run, Playwright 1.66.1] | Add a listing-only project (`every-test`, no `grep`) that exists only when `PW_LIST_ALL` is set, and let `test-count.mjs` set that variable. It stays one listing |
| C3 | D-22 | `readTriggers` (`check-ci-gate.mjs:325-365`) drops an event silently in four forms: a flow list with its `]` at column 0, a flow map with a bare last name and `}` at column 0, an explicit key (`? workflow_dispatch`) and a merge key (`<<: *x`) [VERIFIED: local run] | Fix the reader together with the rule: an unreadable line stays in the list as its own text, so the allow list rejects it. A tested patch is under Code Examples |
| C4 | D-08 | `playwright.config.ts:41` makes the filters depend on `CI`. Unset, 866 e2e tests are listed; set, 877. A local `--update` would record 866 | `test-count.mjs` sets `CI=1` for the listing it starts. Until that is in, run `CI=1 npm run guard:tests -- --update`. Today's CI figures are jest 2925 + e2e 877 = 3802 (run 52109078791) |
| C5 | D-26 | Two failures are not `fail(...)` calls: `--root needs a directory` and `unknown argument`. They have no case either. One existing case has to change: `pull_request_target` in `ci.yml` now breaks two rules, so it reports 2 failures, not 1 | Add both to the task list |
| C6 | D-28, D-29 | npm does not retry this call: its HTTP client never retries a POST. The default `fetch-timeout` is 5 minutes, so three hanging attempts would pass the job's 10-minute limit | Our retry is the only one, so it is needed. Give each attempt its own limit (60 s) and count a timeout as a failed call |
| C7 | D-41 (shared helper for #13 and #14) | Jest runs every file under `__tests__/` as a test (`jest.config.js`, `testMatch`), so a helper there fails with "must contain at least one test" | Put it in `e2e/helpers/`, from which 9 Jest files already import |
| C8 | D-39 | The fix in 20-REVIEW compares `import.meta.url` with the real path of `argv[1]`. It still fails with `--preserve-symlinks-main` | Compare the real path of both sides (Code Examples) |

Confirmed, no change: D-01, D-02 (exactly 25 tests), D-04, D-05, D-09 to D-12, D-15, D-16, D-24 (no new rule needed), D-33 to D-36.

## Architectural Responsibility Map

| Capability | Primary tier | Secondary tier | Rationale |
|------------|--------------|----------------|-----------|
| Merge and release gate | GitHub Actions `ci.yml`, job `ci-ok` | GitHub ruleset, Vercel Deployment Checks | Both read the check `CI OK`; settings are Tim's |
| Smoke selection | Playwright config (project `smoke`) and tags in the specs | `test-count.mjs` pins the minimum | One config, so the ratchet sees everything |
| Full suite, visual, perf | `full-suite.yml` (manual) | `check-visual-run.mjs`, `scripts/README.md` | Never part of the gate |
| Gate shape rules | `scripts/guards/check-ci-gate.mjs` | `selftest.mjs`, `check-install-parity.mjs` | Run in `npm run lint` |
| Audit verdict | `scripts/ci/audit-gate.mjs` | npm registry | The script judges, npm only delivers data |
| Update policy | `.github/dependabot.yml` | Repository setting "Dependabot security updates" (enabled today) | The setting, not the file, keeps security updates on |
| Client-JS and LCP budgets | `scripts/ci/check-client-js.mjs`, `e2e/perf/photo-baseline.spec.ts` | `ci.yml`, `full-suite.yml` | Unchanged owners, new jobs |

## Answers to the 13 Questions

### Q1. Tags, titles and the JSON listing

`{ tag: '@smoke' }` leaves `spec.title` unchanged. I tagged the 25 tests in a scratch copy: the key sets of the listing before and after are identical, 877 with `CI`, 866 without. [VERIFIED: local run]

- Tags: `spec.tags`, without the `@`, title tags included, e.g. `["chromium-only","smoke"]`. Titles containing ` @1440` also yield a tag `1440`, so match the exact word `smoke`.
- Projects: `spec.tests[].projectName`, one entry per project. A test that runs in two projects is one spec with two `tests`.
- `test-count.mjs` keys look like `audit.spec.ts::audit.spec.ts > Audit: every sitemap page (VERIFY-05) > every sitemap page once in Chromium @chromium-only`. The file name occurs twice, because the file suite's title is part of the path.
- `grep` is matched against project name, file, titles and tags together. `/@smoke/` is right; `/smoke/` would match every test of a project called `smoke`.
- The list reporter prints the tag behind the title. That is display only.

Loops: the options object is the second argument, so it goes into the loop body once and covers every generated test. For one entry of `ROWS`, add a field to the row:

```ts
// e2e/photos-lightbox.spec.ts: type Row gets `smoke?: true`, the 1366x650 Zermatt row sets it
test(`${surface} at ${width}x${height}: ... ${tags}`, { tag: row.smoke ? ['@smoke'] : [] }, async ({ page, browserName }) => {
```

An empty array is valid. The smoke project lists 25 tests with `CI` and 24 without (the service-worker test is `@prod-only`).

### Q2. Tests that run in none of the full-suite projects

None today. Listed with an unfiltered extra project, on real Windows and with `process.platform` set to `linux`: [VERIFIED: local run]

| Listing | All tests | chromium | firefox | webkit | visual (each) | perf | Orphans |
|---------|-----------|----------|---------|--------|---------------|------|---------|
| `CI=1`, Linux filters | 877 | 804 | 712 | 710 | 70 | 2 | 0 |
| `CI=1`, Windows filters | 877 | 804 | 712 | 669 | 70 | 2 | 0 |
| `CI` unset, Linux filters | 877 | 793 | 707 | 705 | 70 | 2 | 11 |
| `CI` unset, Windows filters | 877 | 793 | 707 | 666 | 70 | 2 | 11 |

The 11 are the `@prod-only` tests. GitHub Actions always sets `CI`, so the unit job sees 0. The Linux chromium, firefox and webkit figures equal the totals of the known-good run 52044682777.

The check therefore needs `CI=1` and the extra project (C2, C4). It must also fail when the listing has no `every-test` project, otherwise a renamed project would turn the check off. `e2e/prod/*.prod.ts` is outside the default `testMatch` and stays uncounted, as today.

Fixture consequence: the existing `test-count` selftest cases pass `--list` files that hold neither `every-test` nor smoke tests. They need the new project in the fixture lists and a `--smoke <file>` option that points at a fixture list.

### Q3. `PW_PREBUILT`

Smallest change, next to `reuse` in `playwright.config.ts:51` and in `webServer.command` (`:167`):

```ts
/** CI only: the job built the app in an earlier step, so the web server just starts it. */
const prebuilt = !!process.env.CI && process.env.PW_PREBUILT === '1';
// webServer
command: prebuilt ? 'npm run start' : prod ? 'npm run build && npm run start' : 'npm run dev',
```

- `reuseExistingServer` stays `false` under `CI` (`!prod || reuse`). If something already answers on port 3000, Playwright stops with "is already used". Keep it that way.
- `timeout` (240 s) covers the start alone then. No change needed.
- Forgotten switch: a second `npm run build` in the same checkout fails, because `prebuild` finds no placeholder in `public/service-worker.js` any more ("already injected by an earlier build?", exit 1). So a missing `PW_PREBUILT` fails loudly and never builds twice.
- Switch without a build: `next start` stops with "Could not find a production build", and Playwright reports "Process from config.webServer was not able to start. Exit code: 1".
- Service worker: the injection writes to `public/service-worker.js` in the checkout, and `next start` reads `public/` from disk. The offline smoke test passed against the prebuilt app.

Evidence: 25 of 25 passed with `CI=1 PW_PREBUILT=1 --project=smoke --fail-on-flaky-tests` in 78.5 s on Windows, on port 3111. The switch must go to the smoke step only, as a step-level `env`.

### Q4. Can chunk bytes differ in the container?

I found no reason, and one strong sign against it. The scratch build on Windows with Node 26, in another folder and without `.git`, gave the same 24 hashed file names with the same sizes as CI's Linux build with Node 24.24.0 (run 52109078791). A second build with another `HOME`, `CI=1`, other dummy keys, `GITHUB_SHA` and `PLAYWRIGHT_BROWSERS_PATH` did too. [VERIFIED: local builds compared with the CI log]

What Next 16.5.3 inlines into client code (`node_modules/next/dist/lib/static-env.js`, `build/define-env.js`):

| Value | Used in this repo's client code | Effect measured |
|-------|---------------------------------|-----------------|
| every `NEXT_PUBLIC_*` variable | yes, two: `NEXT_PUBLIC_VERCEL_OBSERVABILITY_BASEPATH` and `..._CLIENT_CONFIG` (`components/SpeedInsightsRoute.tsx:32-33`) | setting the first one changed a chunk (-57 B) |
| `NEXT_DEPLOYMENT_ID` | yes, through Next's runtime | setting it added 95 B |
| `NODE_ENV` | yes | always `production` in a build |
| `env` in `next.config.ts` | not used | none |
| about 60 `__NEXT_*` values from the Next config | yes | change only with the config |
| `NEXT_TELEMETRY_DISABLED` | defined as a constant, no effect on any chunk | none: with and without it, same names |

Not inlined: `RESEND_API_KEY`, the two `FEEDBACK_*` values, `VERCEL_*`, `HOME`, the path, git data. The random service-worker hash goes into `public/`, not into a chunk. The Playwright image sets only `LANG`, `LC_ALL` and `PLAYWRIGHT_BROWSERS_PATH` [CITED: microsoft/playwright `utils/docker/Dockerfile.noble` at v1.66.1].

Rule for the plan: set no `NEXT_PUBLIC_*` and no `NEXT_DEPLOYMENT_ID` in the job. D-13's check on the first push stays, because the container itself wasn't measured (A1).

### Q5. `full-suite.yml`

```yaml
name: Full suite

run-name: Full suite (${{ inputs.part || 'all' }})

on:
  workflow_dispatch:
    inputs:
      part:
        description: 'Which part to run; only a green "all" run is a phase-close record'
        type: choice
        options: [all, e2e, visual, perf]
        default: all

permissions:
  contents: read

jobs:
  # "Not another part", so an empty input (the push trigger of the proof) runs everything.
  e2e-tests:
    name: E2E Tests
    if: inputs.part != 'visual' && inputs.part != 'perf'
  visual-regression:
    name: Visual Regression
    if: inputs.part != 'e2e' && inputs.part != 'perf'
  performance-budgets:
    name: Performance Budgets
    if: inputs.part != 'e2e' && inputs.part != 'visual'
```

- **Push trigger with no input:** the `inputs` context exists only for `workflow_dispatch` and reusable workflows, and a missing property evaluates to an empty string [CITED: docs.github.com, Contexts]. The conditions above are then all true and the run name says `all`. The proof commit adds only the `push:` lines.
- **`part` never reaches a shell**, so no `env` is needed for it. `PW_PROJECT` stays in `env` as today.
- **Skipped jobs:** a job skipped by its `if:` gives one check run with the conclusion `skipped`. A matrix job is not expanded then: it reads `E2E Tests`, not three legs. Seen on this repo's docs-only commit `94a3079d` [VERIFIED: GitHub API]. A run with skipped jobs still concludes `success`, so the record in VERIFICATION has to state the run name and that all five jobs ran.
- **Guards:** `check-ci-gate.mjs` and `check-install-parity.mjs` accept the file, with the extra `push` trigger too. I broke it on purpose: a job named `CI OK` (rule 5), an expression in a job name (18), `checks: write` (6), no `permissions` (7), `pull_request_target` (11) and a wrong container tag (parity rule 4) all fail. D-24 therefore needs no new rule, only cases that read the real file.
- **Dispatch before the merge:** "This event will only trigger a workflow run if the workflow file exists on the default branch" [CITED: docs.github.com, Events that trigger workflows].
- The perf job in that proof run is the container proof of D-37. No separate dispatch is needed.

### Q6. `check-visual-run.mjs`

Today one check costs two API calls: `GET /actions/runs?head_sha=<sha>&per_page=50` (`:120`) and the `jobs_url` of the newest matching run (`:123`). `evaluate` counts every conclusion except `success` as `fail` (`:68`), a skipped job included.

Change: go through the runs of the workflow file from the newest to the oldest, fetch the jobs of one run at a time, and stop at the first run whose job was not skipped. The cost is 1 call plus one per skipped run on that commit plus 1. Normally that is still two.

With `--wait 30` the script polls every 60 s, so it already makes about 60 calls an hour, the anonymous limit. Keep `GITHUB_TOKEN` in the README text, and remember the answer for a finished run whose job was skipped, keyed by run id and `run_attempt`.

A prototype gave: visual pass then a later e2e run → `pass` of the older run; visual fail then a later perf run → `fail`; only skipped runs → `missing`; newest run without jobs yet → `pending`; a `CI` run → ignored; cancelled → `fail`. The five `visual-run:` cases and the `runs*.json` fixtures need a `path` field.

Old commits, from before the cut: `--workflow ci.yml`.

### Q7. The guard: coverage, triggers, `concurrency`

I replaced each `fail(...)` call of `check-ci-gate.mjs` with a no-op, one at a time, and ran all 60 `ci-gate` cases against it. "Open" means no case went red. This is the task list for GUARD-12. [VERIFIED: mutation run on a copy of 495fbc0]

| Line | Message | Covered | How to trigger the open ones |
|------|---------|---------|------------------------------|
| 385 | `has N IN(...) calls; the heavy-job list must be exactly one` | **open** | a second identical `IN("build")` in the jq fixture; needs a helper that edits `ci-ok.jq` |
| 398 | `job X has no timeout-minutes` | yes | |
| 400 | `job X has timeout-minutes: V; expected a positive whole number` | yes | |
| 408 | `ci.yml: cannot be read` | yes | |
| 412 | `has no jobs under a top-level "jobs:" key` | **open** | rename `jobs:` to `"jobs":` in `ci.yml` |
| 417 | `no job is named CI OK` | yes | |
| 419 | `N jobs are named CI OK` | yes | |
| 422 | `the job named X has id Y, expected ci-ok` | yes | |
| 423 | `ci-ok is named "X", expected exactly "CI OK"` | **open** | name it `CI OK (all)` |
| 426 | `no job has id ci-ok` | **open** | rename the id to `gate`; line 422 reports too, so 2 failures |
| 428 | `ci-ok is named "X", expected "CI OK"` | yes | |
| 433 | `CI OK must use if: always() (... no job-level if:)` | yes | |
| 435 | `CI OK must use if: always() (ci-ok has if: X)` | yes | |
| 442 | `ci-ok needs is missing X` | yes | |
| 445 | `ci-ok needs lists unknown job X` | **open** | add `- ghost` to `needs` |
| 452 | `ci-ok does not run jq with -f ...` | yes | |
| 453 | `ci-ok.jq: does not exist` | yes | |
| 460 | `job X has the docs-only condition but does not need changes` | yes | |
| 468 | `docs-only skip set differs from ...` | yes | |
| 483 | `has no top-level on: block` | **open** | remove the `on:` block |
| 487 | `ci.yml has no X trigger` | yes | |
| 491 | `workflow-level paths filter ...` | yes | |
| 511 | `<other>.yml: cannot be read` | **open** | a folder named `broken.yml`: it is listed and can't be read, on Windows and Linux |
| 516 | `has no jobs the guard can read ...` | yes | |
| 525 | `a job named CI OK outside ci.yml` | yes | |
| 527 | `expression job name` | yes | |
| 534 | `line N grants checks: write` / `statuses: write` | yes | |
| 536 | `grants checks: write (permissions: write-all)` | yes | |
| 538 | `uses pull_request_target` | yes | |
| 546 | `job X has no permissions block and the workflow sets none` | yes | |
| 114, 120 | usage: `--root needs a directory`, `unknown argument` | **open** | spawn with the bad arguments |

Weakened checks that no case notices: the two word boundaries of rule 11 (`:99`; cases that must pass: `x_pull_request_target`, `pull_request_targets`), `includes` against `===` in rule 2 (`:415`, closed by the case for line 423), the word boundary after `write` in rule 6 (`:96`), the de-duplication of the jq list (`:466`), and rule 4 reading only `run:` text (`:449`). The first two are on the 19.1 list; the last three are cheap extras.

**Trigger rule.** Add it next to rule 8, as rule 19 (12 to 15 and 17 are retired numbers). What today's reader returns:

| Form in `on:` | Reads all names today | With the patch |
|---------------|-----------------------|----------------|
| block map, quoted event, quoted `"on":`, CRLF | yes | rejected if not allowed |
| `on: [push, ...]`, `on: { push: {}, ... }` | yes | rejected if not allowed |
| `on: push` | yes | fails rule 8 as before |
| block list, also at column 0; flow list on the next line | returns nothing, so rule 8 fails | same, plus a named line |
| flow list with `]` at column 0 | **last name lost** | last name kept |
| flow map, bare last name, `}` at column 0 | **last name lost** | last name kept |
| `? workflow_dispatch`, `<<: *x` | **line lost** | rejected as text |

**`concurrency` ban.** One pattern on every comment-stripped line of `ci.yml`, like rules 6 and 11, as rule 20. It catches the key at workflow and job level, inline, as a block, in a flow map, quoted and with CRLF, and ignores comments. It would also flag the word as a key inside a `run:` text; that strictness fits the other line rules.

GitHub's docs confirm the reason for the ban: "By default, any existing `pending` job or workflow in the same concurrency group will be canceled" [CITED: docs.github.com, concurrency].

I ran the patch: the 60 `ci-gate` cases pass except the one in C5, and the 13 forms with a forbidden trigger or `concurrency` that pass today all fail.

### Q8. The pull request title and the skip markers

**Permission.** `contents: read` is enough. GitHub's own API data lists for `GET /repos/{owner}/{repo}/pulls/{pull_number}` two permission sets, "Pull requests" read or "Contents" read, plus public read [CITED: github/docs `src/rest/data/fpt-2022-11-28/pulls.json`]. The `changes` job keeps its block.

**Markers** [CITED: docs.github.com, Skipping workflow runs]: `[skip ci]`, `[ci skip]`, `[no ci]`, `[skip actions]`, `[actions skip]`, and the trailer `skip-checks:true` or `skip-checks: true` at the end of the message. They apply to `push` and `pull_request` only.

**Where they count.** The docs say "the commit message in a push, or the HEAD commit of a pull request" and don't name subject or body. In this repo's merge commits the title is in the **body**: `merge_commit_title` is `MERGE_MESSAGE`, `merge_commit_message` is `PR_TITLE` [VERIFIED: GitHub API]. Every live proof in this repo had the marker in the subject, so the body case is unproven (A2). The check is right either way.

**Which commits of a push count.** GitHub's 2021 changelog says "any commit message in your push". This repo shows otherwise: `1f300e7` ("... `[ci skip]`") was the head of pull request #109, and the push of its merge commit `559bd72` to `main` ran CI. So only the head commit of the push counts, and checking the title is enough; the commits inside a pull request don't need a check.

The step, in the `changes` job after "Classify the diff" (sketch; the pattern was tested):

```yaml
      - name: No skip marker in the pull request title
        if: github.event_name == 'pull_request'
        env:
          GH_TOKEN: ${{ github.token }}
          REPO: ${{ github.repository }}
          PR: ${{ github.event.pull_request.number }}
        run: |
          set -euo pipefail
          # The API, not the event: a re-run gets the old event data.
          gh api "repos/$REPO/pulls/$PR" > "$RUNNER_TEMP/pull.json"
          title=$(jq -r .title "$RUNNER_TEMP/pull.json")
          if grep -qiE '\[(skip ci|ci skip|no ci|skip actions|actions skip)\]|skip-checks:[[:space:]]*true' <<< "$title"; then
            echo "::error::The pull request title holds a GitHub skip marker. The merge commit would carry it and start no CI on main. Edit the title and re-run."
            exit 1
          fi
```

Don't print the title: a line starting with `::` would be read as a workflow command. A failed API call fails the step, and `changes` with it; a re-run repairs that. When `changes` fails, the heavy jobs are skipped and `ci-ok.jq` fails, which existing cases already cover.

The stub `gh` in `scripts/guards/lib/workflow-shell.mjs:111-127` answers only the compare path. It needs a `repos/*/pulls/*` branch, and `PR` belongs in the list of variables it clears (`:163`).

### Q9. `npm audit` JSON

Captured with npm 11.21.3, the version in CI's audit job, from scratch projects and a local stub registry. [VERIFIED: local run]

| Situation | Exit | Output |
|-----------|------|--------|
| clean | 0 | `auditReportVersion: 2`, `vulnerabilities: {}`, `metadata.vulnerabilities` all 0 |
| findings | 1 | `vulnerabilities.<package>` with `severity`, `isDirect`, `via`, `effects`, `range`, `nodes`, `fixAvailable` |
| registry answers 500 or 400 | 1 | `{ message, method, uri, headers, statusCode, body, error: { summary: "", detail: "" } }` |
| registry answers HTML, or refuses the connection | 1 | `{ message, error: { summary: "", detail: "" } }` |
| no lockfile | 1 | `{ error: { code: "ENOLOCK", summary, detail } }` |
| registry answers `{}` | 0 | looks exactly like a clean report |

- A failed call has an `error` key whose texts are empty; the reason is in `message`. Test for the key, print `message`.
- `via` holds objects (advisories of that package) and strings (names of other entries in the same report that make this package vulnerable). A parent such as `request` can be `critical` only through `form-data`.
- The GHSA id is only in `via[].url` (`https://github.com/advisories/GHSA-fjxv-7rqg-78g4`). `source` is npm's numeric id. `via[].severity` is the advisory's level, `via[].name` its package. Don't use `cvss.score`; it is 0 for a critical one above.
- `fixAvailable`: `false`, `true` (an in-range fix) or `{ name, version, isSemVerMajor }`, where `name` is the top-level package to change. `false` means npm sees no upgrade; an `overrides` entry can still fix it.
- `metadata.vulnerabilities` counts packages, not advisories. Use it only as the sign of a valid report.
- **`node_modules` is not needed**, with or without `--package-lock-only`: npm's audit always loads the lockfile (`arborist/index.js:252-291`, `loadVirtual`), the two outputs were byte-equal, and CI's audit job has no install step today.
- The empty-answer row is a limit no script can see. Say so in the header.

**One exception, several advisories.** Judge advisories, not packages: collect every `via` object from all entries, keyed by GHSA id and package, and drop the strings. Blocking are those with `high` or `critical` in the `--omit=dev` report. An exception removes exactly one id and package pair, so a second advisory of the same package still fails, and the parents need no exceptions of their own. As a safety net, fail when a package is `high` or `critical` and no such advisory can be reached through its `via` chain; that means the shape was misread.

Development findings: the pairs in the full report that are not in the production report.

Suggested entry: `{ "ghsa", "package", "reason", "added", "expires" }`, dates as `YYYY-MM-DD` in UTC, valid through the `expires` day. Print a warning when `fixAvailable` of an excepted advisory is no longer `false`.

Starting npm: under `npm run`, `process.env.npm_execpath` is the running npm's script, so `spawnSync(process.execPath, [npm_execpath, 'audit', ...], { timeout: 60_000 })` works on Linux and Windows and uses the same npm. A selftest can point `npm_execpath` at a stub script that fails once and then succeeds.

This repo today: 0 findings, with and without development packages.

### Q10. `dependabot.yml`

Checked against the options reference in `github/docs` (last change 2026-11-25). [CITED: docs.github.com, Dependabot options reference]

- `cooldown.default-days` works for npm and GitHub Actions. The `semver-*-days` keys don't work for Actions, so use `default-days` only.
- "The `cooldown` option is only available for *version* updates, not *security* updates." Without the key a 3-day default applies already, so D-36 raises 3 to 7.
- `applies-to` defaults to version updates. `dependency-type` works for npm in both kinds; the reference limits only `group-by` to version updates, and dependabot-core applies the same matching to both (`dependency_group.rb`).
- `@playwright/test` in `exclude-patterns`: "Any outdated dependencies that do not match a rule are updated in individual pull requests", version and security updates alike. Excluding it does not turn its security updates off.
- `monthly` runs "on the first day of each month"; `day` is for `weekly` only and has to go.
- `reviewers` was removed on 2025-08-08 [CITED: GitHub changelog].
- `include: scope` is what doubles the title: the prefix gets `(deps)` or `(deps-dev)` appended (`pr_name_prefixer.rb:125`). Without it, `chore(deps)` becomes `chore(deps): ...`.
- `open-pull-requests-limit` counts version updates only.
- The `ignore` entries use `version-update:semver-major`, which doesn't stop security updates.
- Group names must start and end with a letter.
- A transitive package counts as production unless every use of it is development only, so mixed ones land in the production group.
- Majors match no version group (`minor`, `patch` only), so each still opens on its own, except `tailwind`.

Security groups to add under npm:

```yaml
      production-security:
        applies-to: security-updates
        dependency-type: "production"
        exclude-patterns: ["@playwright/test"]
      development-security:
        applies-to: security-updates
        dependency-type: "development"
        exclude-patterns: ["@playwright/test"]
```

A security update of `tailwindcss` or `@tailwindcss/postcss` alone would split the pair that must move together. If that should not happen, put a third security group for both in front of these two. That is a small addition to D-34, for the planner to take or leave.

### Q11. The 11 CodeQL alerts

All rewrites below were applied in a scratch copy: the four Jest files pass (62 tests), the whole selftest passes (304 of 304), both type checks are clean. Whether an alert closes is only visible after the merge (D-42); I read the query sources in `github/codeql` to judge that.

| Alerts | Place | Rewrite | Does the test still prove the same? |
|--------|-------|---------|--------------------------------------|
| #8 `js/incomplete-multi-character-sanitization` | `scripts/terrain/fetch-trails.mjs:114` | repeat the replacement until the text no longer changes; the query skips a replace whose result feeds itself in a loop | identical output for the labels the script reads |
| #11 `js/incomplete-url-substring-sanitization` | `lib/__tests__/photos-hotspots.test.ts:73` | `new URL(s.href).hostname.endsWith('.wikipedia.org')` | stricter; same facts found, and `toBeGreaterThan(0)` stays |
| #12 `js/redos` | `components/home/__tests__/summit.test.tsx:73` | `/(?:^\|\s)(?:\S+:)?bg-(?:linear\|radial\|conic\|gradient)-/` | same language: `\S` includes `:`, so any chain of `x:` parts is one `\S+:`. 400,000 random strings, 0 differences |
| #13, #14 `js/redos` | `data/__tests__/trail-profiles.test.ts:119`, `lib/__tests__/client-graph.test.ts:120` | comment part becomes `\/\*[^*]*\*+(?:[^/*][^*]*\*+)*\/`; one shared function | same result for all 467 source files (39 client modules). Random strings differ only where the old form is wrong: it let a comment run past its first `*/` over code. No string is accepted only by the new form |
| #15 to #18 `js/bad-code-sanitization` | `scripts/guards/selftest.mjs:1275`, `:1287` (2), `:1294` | one fixed code string; module URL, function name and arguments go through stdin as JSON. Three near-copies become one helper | same calls, all cases pass |
| #19 `js/bad-tag-filter`, #20 `js/incomplete-multi-character-sanitization` | `e2e/not-found.spec.ts:41` | parse the server HTML in the browser with `DOMParser`, remove every `script` element, return `outerHTML`; no regular expression left | yes: the 200 page has no 404 text after removal, the 404 page still has it, so a leak still fails. Upper-case tags, `</script foo>` and an unclosed script are now handled |

The test at `not-found.spec.ts` that uses `withoutScripts` needs the `page` fixture as well. `DOMParser` runs no scripts. Its output writes the apostrophe literally, which `H1_HTML` already accepts.

Time of the old and new forms on the attack strings: #12 with 26 repeats 38.7 ms against 0.0 ms; #13 with 25 repeats 39.9 ms against 0.0 ms, and 0.5 ms for 20,000 repeats.

### Q12. Places that name jobs or workflows that change

| File | Lines | What |
|------|-------|------|
| `.github/workflows/ci.yml` | 18, 86-90, 158-167, 226-229, 298-317, 364-376 | "six heavy jobs", job budgets, the E2E and visual comments, build job, `needs` |
| `.github/workflows/visual-baselines.yml` | 10-14, 54, 63-75, 79, 86-102 | `suite` input, perf steps and uploads |
| `.github/dependabot.yml` | 7-8, 15, 19-20, 42-46, 78-79, 83 | schedule, scope, reviewers, comment on the container tag |
| `playwright.config.ts` | 10-14, 46-50, 94-96, 107-109, 124-126, 151-153 | perf "from the Update visual baselines workflow", "always build fresh", CI engines |
| `scripts/ci/ci-ok.jq` | 19, 41 | "the six ids", the list |
| `scripts/ci/classify-changes.mjs` | 8 | "the six heavy CI jobs" |
| `scripts/ci/check-visual-run.mjs` | 4-19, 38, 72 | defaults, `ci/07-NN`, name match |
| `scripts/guards/selftest.mjs` | 149, 155, 181, 2393-2414, 3322, 3330-3331, 3338, 3350, 3358-3359, 3366-3367 | constants, "seven", "six", four `ci-ok.jq` cases with old ids |
| `scripts/guards/__selftest__/visual-run/*.json` | `runs.json`, `runs-no-ci.json` | need `path` |
| `scripts/guards/check-ci-gate.mjs` | 16-58 | rule list in the header |
| `scripts/guards/test-count.mjs` | 5-34 | header: smoke list, orphans |
| `scripts/README.md` | 115-147, 152, 155 | gate section, "six heavy jobs", ratchet, "CI build job"; new: full-suite list (D-19), audit gate, recovery steps (D-50) |
| `e2e/visual/README.md` | 68-72, 78-79, 94-95, 97-155 | baseline workflow, "CI compare job", `ci/07-NN` flow, `-f suite=visual` |
| `.github/copilot-instructions.md` | 42, 47, 53, 158-163, 202 | "CI runs e2e tests on Chromium, Firefox, and WebKit", job list |
| `e2e/perf/home-baseline.spec.ts` | 32 | where to start the perf suite |
| `e2e/perf/photo-baseline.spec.ts` | 28-30 | same, "Phase 21 moves it" |
| `e2e/visual/routes.spec.ts` | 420 | history, can stay |
| `.planning/codebase/STACK.md` | 153, 155 | job list |

`package.json` names no job. `scripts/ci/client-js-budget.json:7` ("CI build job") says where the base was measured and stays. `e2e/visual/README.md`, `scripts/README.md` and `.github/copilot-instructions.md` are on the docs-only list, the rest is code.

Two parts need no edit: the `client-js:` wiring cases find the budget step in whatever job it is (they passed on the draft), and the ci-gate fixtures use their own job names.

The four `ci-ok.jq` cases with old ids go red as soon as `CI_JOBS` changes, because `needsOf` ignores an override for an unknown id. Rewrite them for `build-and-smoke`, and let `needsOf` throw on an unknown id.

### Q13. Which workflow version runs

- "Each workflow run will use the version of the workflow that is present in the associated commit SHA or Git ref of the event" [CITED: docs.github.com, About triggers].
- **Pull request run:** the merge ref `refs/pull/N/merge`, so the phase's pull request runs its own new `ci.yml` merged with `main`. Its scripts come from the same merge.
- **Merge commit on `main`:** the merge commit's version, so the new `ci.yml`, by the `push` path. That path differs from the pull request path: no `dependency-review`, no title step, compare base is the previous tip. D-47 covers it before the merge.
- **Re-run:** same SHA, ref and event data, so a fixed workflow needs a new commit, not a re-run.
- **Merge conflict:** no `pull_request` run starts at all, and `CI OK` stays missing.
- **Open pull requests at merge time** (#173 today) keep the `CI OK` of the old pipeline until they get a new commit.
- **Same commit on `ci/21-*` and the pull request:** two `CI OK` check runs on one SHA, as in Phase 19.1. The failing proof (D-48) has its own commit, so it can't touch the pull request's head.
- **After the merge:** `gh workflow run full-suite.yml --ref <branch>` works only for branches that contain the file. Feature branches cut from the new `main` do.

## Timing

Measured today on main run 52109078791; the last column is an estimate.

| Part | Measured | In the new job |
|------|----------|----------------|
| container, checkout, Node, `npm ci` | 45 s (chromium leg) | 45 s |
| build and server start | 23 s (chromium leg) | 23 s |
| client-JS step | under 1 s | 1 s |
| 25 smoke tests | about 95 s | 95 to 105 s |
| post steps | 3 s | 3 s |
| **`build-and-smoke`** | | **about 170 to 180 s** |

Job-minutes: `changes` 10 s, lint 107 to 161 s, unit tests 52 to 90 s, `build-and-smoke` 180 s, audit 8 to 15 s, dependency review 9 s, `ci-ok` 6 s make 6.2 to 7.9 minutes. Wall time is `changes`, the slowest job and `ci-ok` plus queueing, about 4 minutes. Both are inside the limits of 12 and 7. For comparison, the old run took 59.3 job-minutes and 20.2 minutes.

Measuring (tested on the run above):

```bash
gh api "repos/$REPO/actions/runs/$RUN/attempts/$N" --jq .run_started_at   # per attempt, unlike created_at
gh api "repos/$REPO/actions/runs/$RUN/attempts/$N/jobs?per_page=100" \
  --jq '[.jobs[] | select(.conclusion != "skipped") | (.completed_at | fromdate) - (.started_at | fromdate)] | add / 60'
```

## Standard Stack

No new package (Tim, 2026-12-26). The phase uses what is installed:

| Tool | Version | Purpose |
|------|---------|---------|
| `@playwright/test` | 1.66.1 (lockfile) | projects, tags, listing |
| npm | 11.21.3 in CI | `npm audit --json` |
| Node | 24.24.0 in CI | scripts, no dependencies |
| jq | on `ubuntu-latest`, 1.8.2 local | `ci-ok.jq`, title step |
| `gh` | on `ubuntu-latest` | compare and pull request API |
| `actions/checkout@v7`, `setup-node@v7`, `upload-artifact@v7`, `dependency-review-action@v5`, `codecov-action@v7` | majors in use | unchanged |

## Package Legitimacy Audit

Not applicable: the phase installs no package.

## Architecture Patterns

### System Architecture Diagram

```text
pull request / push (main, ci/**)
        |
        v
   ci.yml ── changes ──(title marker? fail)──────────────────────────────┐
                |  docs_only = true ──> heavy jobs skipped                |
                |  docs_only = false                                      |
                ├─> lint-and-typecheck (guards, selftest, tsc)            |
                ├─> unit-tests (Jest, ratchet: count, smoke list, orphans)|
                ├─> build-and-smoke: npm ci > build > client JS > smoke   |
                └─> security-audit (audit-gate.mjs <-> npm registry)      |
          dependency-review (pull requests only)                          |
                |                                                         |
                v                                                         v
             ci-ok (jq verdict over needs) ──> check "CI OK"
                                                 |            |
                                          ruleset main   Vercel promotes

started by hand
   full-suite.yml (part) ── E2E Tests x3 / Visual Regression / Performance Budgets
        |                                          ^
        v                                          | PNGs committed by Tim
   check-visual-run.mjs (by workflow file)   visual-baselines.yml
```

### Order of work

D-45 holds. Notes from the experiments:

1. Ratchet baseline (3802 today) together with the `CI=1` listing fix, budget-gate leftovers.
2. `full-suite.yml`, `visual-baselines.yml`, `check-visual-run.mjs` and its fixtures. The proof run on a throwaway branch covers the perf gate too.
3. Tags, `smoke` project, `every-test` project, the two ratchet checks.
4. The cut: `ci.yml`, `ci-ok.jq`, selftest constants, the four jq cases, rules 19 and 20, `PW_PREBUILT`. One commit, because lint fails in between.
5. The rest at any time. `security-audit` and `changes` are edited in `ci.yml` as well, so keep those edits out of commit 4.

### Anti-Patterns to Avoid

- **Judging by exit code** (npm audit) or by a run's conclusion (a partial full-suite run is `success`).
- **A guard that drops what it can't read.** Unreadable input has to fail, as rule 5 does since 19.1.
- **A silent skip in the ratchet:** if the smoke list, the `every-test` project or the listing is missing, fail.
- **Printing data from outside** (titles, advisory texts) at the start of a log line.

## Don't Hand-Roll

| Problem | Don't build | Use instead | Why |
|---------|-------------|-------------|-----|
| Finding smoke tests | a regex over spec files | the Playwright listing | loops and data-driven titles |
| Removing scripts from HTML | a better regex | `DOMParser` in the page | tag syntax has too many forms |
| Advisory data | an own database call | `npm audit --json` | npm resolves ranges and parents |
| Waiting for a run | a polling script | `gh run watch`, `check-visual-run.mjs --wait` | exists |
| YAML parsing in the guard | a library | the line reader, made strict (D-27) | Tim's 19.1 decision |

## Runtime State Inventory

The phase renames and moves jobs, so state outside git matters.

| Category | Items found | Action |
|----------|-------------|--------|
| Stored data | none: no data store holds job names (checked the scripts and workflows) | none |
| Live service config | Ruleset `main` requires `CI OK` (integration 15368). Vercel Deployment Checks match by job name; per PROJECT.md the check is `CI OK`, which keeps its name | none; re-read both after the merge (D-50) |
| OS-registered state | none: no local task refers to these workflows | none |
| Secrets and variables | `full-suite.yml` and `build-and-smoke` use dummy values only; Upstash secrets stay in the keep-alive workflow | none |
| Build artifacts | the CI artifact `nextjs-build` was never uploaded; visual diffs now hang on "Full suite" runs | text in `e2e/visual/README.md` |

## Common Pitfalls

### Pitfall 1: The smoke step rebuilds
**What goes wrong:** `PW_PREBUILT` is missing or set to another value. **Sign:** "already injected by an earlier build?" and a red smoke step. **Avoid:** step-level `env`, value `'1'`; no fallback that restores the placeholder.

### Pitfall 2: A local listing is not CI's listing
**What goes wrong:** without `CI`, 11 `@prod-only` tests and one smoke test are missing, so a local ratchet run reports false failures or records a low baseline. **Avoid:** the script sets `CI=1` for its own listing.

### Pitfall 3: `npx playwright test` without `--project` now also runs `smoke`
The 25 tests run twice, as `visual-*` and `perf` already run along today. `npm run test:e2e` is affected. Mention `--project` in the docs, or accept it.

### Pitfall 4: An over-budget build hides the smoke result
The steps run in order (D-11), so a red client-JS step skips smoke in that run. That is right for the gate; when reading a red run, fix the budget first.

### Pitfall 5: The local LCP run now fails the gate
`PHOTO_LCP_RUNS=1` is meant for a local look. With D-37's run-count check it fails on purpose. Say so in the header comment.

### Pitfall 6: D-37 has no automatic test
The perf spec runs by hand only. Put the comparison (status, page, file stem, run count, budget) into a pure function in `e2e/perf/` and test it with Jest, as `lib/__tests__/audit-routes.test.ts` does with `e2e/routes.ts`. The gate then has a fast proof for each fault.

### Pitfall 7: Deleting a scratch folder with a linked `node_modules`
A recursive delete through a junction can empty the real folder. Remove the link first (`cmd /c rmdir`).

## Code Examples

All tested in the scratch copy unless marked as a sketch.

### Guard rules 19 and 20 (`check-ci-gate.mjs`)

```js
/** Rule 20: a `concurrency` key anywhere in ci.yml, at workflow or job level, block or flow. */
const CONCURRENCY = /(^|[\s{,])['"]?concurrency['"]?\s*:/;

// readTriggers, block form: a line that is no readable event name stays as its own text
.map(({ line }) => /^\s*(['"]?)([A-Za-z_]+)\1\s*(?::|$)/.exec(line)?.[2] ?? line.trim());

// readTriggers, flow form, before `return names`: the closing bracket may stand at column 0
if (depth > 0 && atKey && token.trim()) names.push(unquote(token));

// next to rule 8
for (const t of triggers) {
  if (!REQUIRED_TRIGGERS.includes(t)) fail(CI_FILE, `ci.yml has the trigger ${t}; only push and pull_request may start it`);
}
ciLines.forEach((line, i) => {
  if (CONCURRENCY.test(line)) fail(CI_FILE, `line ${i + 1} sets concurrency; ...`);
});
```

### Projects (`playwright.config.ts`)

```ts
// Listing only: test-count.mjs sets PW_LIST_ALL, so a test that every other project drops still shows up.
...(process.env.PW_LIST_ALL ? [{ name: 'every-test', testMatch: /.*\.spec\.ts$/ }] : []),
{
  name: 'smoke',
  testIgnore: [VISUAL, PERF],
  grep: /@smoke/,
  grepInvert: CHROMIUM_INVERT,
  use: { ...devices['Desktop Chrome'], serviceWorkers: 'block' },
},
```

### Picking the run (`check-visual-run.mjs`)

```js
/** The runs of one workflow file, newest first. `name` is the run name once run-name is set, so match the path. */
export function runsOf(runs, workflow) {
  const time = (r) => Date.parse(r.created_at ?? '') || 0;
  return (runs ?? [])
    .filter((r) => String(r?.path ?? '').split('@')[0] === `.github/workflows/${workflow}`)
    .sort((a, b) => time(b) - time(a) || (b.id ?? 0) - (a.id ?? 0));
}
/** The newest run that did not skip the job decides; `jobsOf(run)` is asked only until then. */
export async function evaluate(runs, jobsOf, { workflow, job }) {
  for (const run of runsOf(runs, workflow)) {
    const jobs = await jobsOf(run);
    const outcome = judgeRun(run, jobs, job); // 'skipped' when the job's conclusion is skipped
    if (outcome !== 'skipped') return { outcome, run, found: pickJob(jobs, job) };
  }
  return { outcome: 'missing', run: null, found: null };
}
```

### Reading an audit report (`audit-gate.mjs`)

```js
/** A parsed report, or why the call counts as failed (D-29). The exit code is never read. */
export function readReport(text) {
  let report;
  try { report = JSON.parse(text); } catch { return { failed: 'the output is no JSON' }; }
  if (report?.error || report?.message) return { failed: report.message || report.error?.summary || 'npm reported an error' };
  if (typeof report?.metadata?.vulnerabilities?.total !== 'number' || !report.vulnerabilities) return { failed: 'the report has no metadata.vulnerabilities' };
  return { report };
}
/** Every advisory once. A string in `via` only points at another package of the report. */
export function advisoriesOf(report) {
  const found = new Map();
  for (const vuln of Object.values(report.vulnerabilities)) {
    for (const via of vuln.via) {
      if (typeof via === 'string') continue;
      const id = /GHSA(?:-[0-9a-z]{4}){3}/i.exec(via.url ?? '')?.[0] ?? `npm:${via.source}`;
      found.set(`${id} ${via.name}`, { id, package: via.name, severity: via.severity, title: via.title, fix: vuln.fixAvailable });
    }
  }
  return [...found.values()];
}
```

On the captured report this gives 10 advisories, 4 of them blocking (two for `form-data`, one each for `ip` and `minimist`), and nothing for the parents `request` and `mkdirp`. The five failure outputs were classified correctly.

### Started directly, also through a link (D-39)

```js
const direct = process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
```

True for the real path, for a junction, for other letter case on Windows and with `--preserve-symlinks-main`. A selftest can make the link with `fs.symlinkSync(target, link, 'junction')`, which needs no rights on Windows.

### Limit probe (D-43, sketch)

Count in `postFeedback` (a module-level counter; the config has one worker, no retries and the tests are `serial`, so it holds for the run). The browser send of `PROD_FORM_SEND` goes through the page and has to be counted by hand. Print one line, for example `LIMIT-PROBE: 429 on request 6 of this run (6 sent), Retry-After 3540 s`, and name the request in `expectNotRateLimited` too. The foreign-origin post is refused before the limiter, so it is sent but uses no slot; the header table says that already.

Proof without production: a small local server that answers `200 {"code":"ok"}` three times and then `429` with `Retry-After`, then `PROD_URL=http://127.0.0.1:<port> PROD_FORM_LIMIT=1 npm run test:prod-form -- -g "limiter refuses"`. `playwright.prod.config.ts:24` reads `PROD_URL`.

### `check-client-js.mjs` (D-38)

The loop in 20-REVIEW WR-03 fits as written, after the number check. The existing cases stay green: `clientJsBudget` in the selftest already gives each line its own phase, a reason and less than 4,096 B.

## State of the Art

| Old | Current | Since | Effect here |
|-----|---------|-------|-------------|
| `reviewers` in `dependabot.yml` | removed, CODEOWNERS instead | 2025-08-08 | delete the key; Tim stays assignee |
| no Dependabot cooldown | 3 days by default | in the current reference | D-36 raises it |
| `pull_request_target` | blocked by default on public repos | 2026-12-02 (19.1) | banned by rule 11 |

## Assumptions Log

| # | Claim | Section | Risk if wrong |
|---|-------|---------|---------------|
| A1 | The build in the Playwright container gives the same 1,841,772 B | Q4 | The first push fails the budget step; D-13 says stop and ask Tim. Docker was not running here, so I didn't measure it |
| A2 | A skip marker in the body of a merge commit counts like one in the subject | Q8 | None for the plan: the title check is only stricter than needed |
| A3 | The rewrites close alerts #8 and #11 to #20 | Q11 | An alert stays open after the merge; then a follow-up or Tim's dismissal (D-41). Judged from the query sources, not from a CodeQL run |
| A4 | The new job takes about 170 to 180 s | Timing | D-03 names the first step: one width fewer |

## Open Questions

These need Tim. CONTEXT.md records a recommendation for each, but no ruling, so all four are **open**.

1. **What happens to an advisory without a fix?** Recommended in D-30: an exception list with an expiry of at most 30 days. Research adds that `fixAvailable: false` doesn't exclude a fix by `overrides`, so check that first. Status: open.
2. **`dependency-review` severity.** Recommended in D-32: keep `moderate`. Status: open.
3. **Dependabot cooldown and the Actions cadence.** Recommended in D-33 and D-36: 7 days, monthly for both. Not deciding means 3 days, not 0. Status: open.
4. **Pushes, the draft pull request, re-runs, the merge, the branch deletion.** Listed under "Tim's checkpoints" in CONTEXT.md. Status: open.

## Environment Availability

| Dependency | Needed by | Available here | Version | Fallback |
|------------|-----------|----------------|---------|----------|
| Node | scripts, tests | yes | 26.15.1 local, 24.24.0 in CI | CI is the reference |
| npm (bundled) | audit, install | yes | 11.21.3 | not the global 11.6.1 shim |
| jq | selftest | yes | 1.8.2 | none, cases fail without it |
| Git Bash | workflow-shell cases | yes | 5.3 | none |
| `gh`, logged in | proofs, timing | yes | | |
| Playwright Chromium | smoke, locally | yes | build of 1.66.1 | |
| Docker | container check | installed, daemon not running | 29.10.2 | the first `ci/21-*` push |

Nothing missing blocks the phase.

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Jest 30.5 (jsdom), Playwright 1.66.1, guard selftest (`scripts/guards/selftest.mjs`, 304 cases) |
| Config | `jest.config.js`, `playwright.config.ts`, selftest file itself |
| Quick run | `npm run guard:ci && npm run guard:parity && npm run guard:selftest` (about 60 s here, 86 s in Phase 20's audit) |
| Full local run | `npm run lint && npm run type-check && npm test` |
| Full proof | `CI` on a `ci/21-*` push, plus the push-triggered "Full suite" proof |

### Phase Requirements to Test Map

| Req | Behaviour | Type | Command or proof | Exists? |
|-----|-----------|------|------------------|---------|
| CI-01 | job set matches guard and jq | selftest | `npm run guard:ci`, `ci-ok.jq:` cases | cases to rewrite |
| CI-01 | time limits | CI | the two `gh api` calls under Timing, three attempts | new, in the plan's verify step |
| CI-02 | only `CI OK` required | API | `gh api repos/.../rulesets/27216079` | manual after the merge |
| CI-02 | hold and release | manual | Vercel timestamps on the merge | observed on `main` |
| CI-02 | title without marker | selftest | `workflow-shell` cases: each marker, clean title, failed API call, title with shell characters | Wave 0 (stub path) |
| CI-03 | smoke passes | e2e | `CI=1 PW_PREBUILT=1 npx playwright test --project=smoke --fail-on-flaky-tests` after a build | tags and project new |
| CI-03 | minimum list | selftest | `test-count` cases: missing key, empty list, unreadable list | Wave 0 |
| CI-03 | red smoke fails `CI OK` | CI | throwaway branch (D-48) | live proof |
| CI-04 | workflow shape | selftest | cases that run the guard on the real `full-suite.yml` with one fault each | Wave 0 |
| CI-04 | no orphan, count kept | guard | `npm run guard:tests` in the unit job; orphan fixture; "no `every-test` project" fixture | Wave 0 |
| CI-04 | perf gate checks what it measured | unit | Jest on the pure gate function: status, page, file, run count, budget | Wave 0 |
| CI-04 | full run green | dispatch | "Full suite (all)" on `main` | after the merge |
| CI-05 | right run is picked | selftest | `visual-run:` cases of Q6 | fixtures to extend |
| CI-06 | the 11 cases of D-31, plus two advisories with one exception, a hanging call and a broken `via` chain | selftest | `npm run guard:selftest` | Wave 0 (captured shapes in Q9) |
| CI-07 | file shape | review | GitHub validates the file after the merge (Insights, Dependency graph, Dependabot) | manual; no local validator |
| CI-08 | tips on `main`, no open PR | git, API | loop of D-44 | at the end |
| GUARD-11 | triggers, `concurrency` | selftest | one case per form of Q7's table | Wave 0 |
| GUARD-12 | every message has a case | selftest | the 9 open rows of Q7; repeat the mutation run once at the end | Wave 0 |
| CLEAN-02 | tests keep their strength | unit, e2e | the four Jest files, `not-found.spec.ts`, selftest; alerts by API after the merge | exist |
| CLEAN-03 | one line with request and `Retry-After` | stub run | command under Code Examples | new |
| 20 G2, G3 | allowance rules, linked path | selftest | `client-js:` cases: over the amount, no reason, no phase, same phase twice, junction | Wave 0 |

### Sampling Rate

- **Per task commit:** the quick run, plus the touched Jest file or spec.
- **Per wave:** the full local run; a `ci/21-*` push where the plan asks for one.
- **Phase gate:** three timed green runs on the pull request, the full-suite proof run, then the observations on `main`.

### Wave 0 Gaps

- [ ] helper in `selftest.mjs` that edits the fixture's `ci-ok.jq`
- [ ] `repos/*/pulls/*` in the stub `gh`, `PR` in its cleared variables
- [ ] `test-count` fixtures with `every-test` and `smoke`, an orphan, and smoke lists (good, empty, unreadable)
- [ ] `visual-run` fixtures with `path`, a run with a skipped job
- [ ] audit fixtures from the shapes in Q9, and an npm stub that fails once
- [ ] pure gate function for the photo LCP and its Jest test

No framework install is needed.

## Security Domain

### Applicable ASVS Categories

| Category | Applies | Control |
|----------|---------|---------|
| V2 Authentication, V3 Session | no | no login in this phase |
| V4 Access Control | yes | `permissions: contents: read` at the top of both workflows; rules 6, 7 and 11 |
| V5 Input Validation | yes | title, dispatch input and advisory data only as data: `env`, files, JSON; strict exception list |
| V6 Cryptography | no | none |
| V14 Configuration | yes | lockfile-exact install, audit gate, dependency review, Dependabot |

### Threat Patterns

| Pattern | STRIDE | Mitigation |
|---------|--------|------------|
| Forged `CI OK` from another workflow or a second trigger | Spoofing | rules 5, 6, 11, 18, new rule 19 |
| Code in a pull request title | Tampering, elevation | API to file to `jq`, never an expression in `run:`; not printed |
| Vulnerable production dependency ships | Tampering | gate on `--omit=dev`; exceptions expire |
| Audit outage read as "clean" | Repudiation | a call without a valid report fails after three tries |
| Release never goes live | Denial of service | title check, `concurrency` ban, recovery steps in `scripts/README.md` |
| A test stops running unnoticed | Repudiation | smoke list and orphan check |

Fork pull requests get a read-only token and no secrets. Nothing in the new jobs needs either.

## Project Constraints (from AGENTS.md)

There is no `CLAUDE.md` in the repo and no project skill folder. `AGENTS.md` says: this Next.js version differs from older ones, so read the guide in `node_modules/next/dist/docs/` before writing Next code, and leave the block that `next dev` writes in place. The phase writes no Next code; `playwright.config.ts` only starts Next.

From Tim's working rules: no attribution lines in commits, check that a change to working code is safe before making it, no force pushes, no pushes to `main`, only Tim commits PNGs.

## Sources

### Primary (HIGH)
- This repo at `495fbc0`: all files named above, read this session; scratch copies for the builds, listings, mutation run, audits and rewrites
- GitHub API, read only: runs 52109078791 and 50607584049, checks of `94a3079d`, ruleset 27216079, repository settings, the 11 code-scanning alerts, runs of `cli/cli`
- Installed sources: `next@16.5.3`, `playwright@1.66.1`, npm 11.21.3 with its arborist and `make-fetch-happen`

### Secondary (MEDIUM)
- [Skipping workflow runs](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/skip-workflow-runs)
- [Events that trigger workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows), [Contexts](https://docs.github.com/en/actions/reference/workflows-and-actions/contexts), [Workflow syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax)
- [Dependabot options reference](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference), [reviewers removed](https://github.blog/changelog/2025-08-08-dependabot-reviewers-configuration-option-is-replaced-by-code-owners/)
- [Vercel Deployment Checks](https://vercel.com/docs/deployment-checks)
- `github/codeql` query sources, `dependabot/dependabot-core`, `microsoft/playwright` Dockerfile at v1.66.1

### Contradicting source
- [GitHub changelog 2021-02-08](https://github.blog/changelog/2021-02-08-github-actions-skip-pull-request-and-push-workflows-with-skip-ci/) ("any commit message in your push") against this repo's run on `559bd72`; see Q8

## Metadata

**Confidence:** job shape, smoke project, guard rules, audit parsing HIGH (run here); GitHub, Dependabot and CodeQL behaviour MEDIUM (docs and sources); timing MEDIUM (parts measured, sum estimated).

**Valid until:** 2027-01-26 for the design. Advisory data and Dependabot defaults can change sooner.
