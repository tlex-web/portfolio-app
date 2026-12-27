# Phase 21: Slim CI & CI Policy - Context

**Gathered:** 2026-12-27
**Status:** Ready for planning
**Mode:** `/gsd-discuss-phase 21 --auto`. Claude picked the recommended option for every gray area and put no question to Tim. A decision below is Tim's only where it says "Carried forward" and names its source. Every input the roadmap reserves for Tim stays a checkpoint, listed under "Tim's checkpoints"; the matching decision says "recommended, Tim confirms". The decisions below carry dated amendments by Claude after research (`21-RESEARCH.md`, C1 to C8); none of them changes a decision of Tim's.

<domain>
## Phase Boundary

Phase 21 cuts `ci.yml` down to lint, type-check, unit tests, one build with a Chromium smoke suite, the security audit and the dependency review, all feeding the one `CI OK`. The three-engine E2E suite, the visual regression and the performance budgets move to a workflow that is started by hand only. The guard, the audit gate, Dependabot and the branch leftovers follow the new shape, and the leftovers of the Phase 20 budget gates close with the move (20-VALIDATION G2 to G4).

Out of this phase: any UI or feature change, any changed screenshot, any new npm dependency, any change to the `main` ruleset, and any scheduled or path-triggered full run.

The phase merges into `main` alone and closes after that merge, because the Vercel hold and the first full-suite run can only be observed on `main`.

Requirements: CI-01 to CI-08, GUARD-11, GUARD-12, CLEAN-02, CLEAN-03.

</domain>

<decisions>
## Implementation Decisions

### Smoke suite (CI-03)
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
  - Amended by Claude after research, 2026-12-27 (C2): Playwright leaves a test that every project excludes out of its listing. So the check needs a listing-only project without filters (`every-test`), which exists only when `PW_LIST_ALL` is set; `test-count.mjs` sets it. It stays one listing.
- **D-08:** The test-count baseline is raised with `--update` before the cut. It still holds 3,656 from 2026-11-26, and Phase 20 already ran 2,914 Jest tests against 2,805 in it, so tests could vanish during this phase without the ratchet noticing.
  - Amended by Claude after research, 2026-12-27 (C4): `test-count.mjs` sets `CI=1` for the listing it starts, because a listing without `CI` lacks 11 e2e tests. The figures of CI run 52109078791 are 2,925 Jest and 877 e2e tests, 3,802 together.

### Job shape of `ci.yml` (CI-01, CI-02)
- **D-09:** The jobs are `changes`, `lint-and-typecheck`, `unit-tests`, `build-and-smoke` (name "Build and Smoke"), `security-audit`, `dependency-review` and `ci-ok`. `build-and-smoke` replaces `build`, `e2e-tests` and `visual-regression`. It needs only `changes`, so it runs beside lint and unit tests instead of after them.
- **D-10:** `ci.yml`, the `IN(...)` list in `scripts/ci/ci-ok.jq` and the selftest constants (`CI_JOBS`, `HEAVY_JOBS`, `selftest.mjs:149-151`) change in one commit, because lint fails otherwise. In `ci-ok.jq` ids are only removed or renamed; no new skip condition is added.
- **D-11:** `build-and-smoke` runs in the Playwright container, tag equal to the lockfile (parity rule 4), in this order: install, `npm run build`, `npm run budget:client-js`, smoke. The app is built once: a `PW_PREBUILT` switch in `playwright.config.ts`, read only when `CI` is set, makes the web server run `npm run start` alone. The full suite and the baseline workflow don't set it and keep building for themselves.
- **D-12:** The client-JS step stays exactly `npm run budget:client-js`: no pipe, no `continue-on-error`, no `if:`. The two selftest cases that watch the step (`e225406`) follow it to the new job.
- **D-13:** The cap has 0 B of room, and its base was measured on the bare `ubuntu-latest` runner, not in the container. The first push must show 1,841,772 B in 24 files again. If the figure differs with no code change, stop and ask Tim: a base reset is his (20 D-21).
- **D-14:** The `nextjs-build` upload goes, since it never uploaded anything (20-REVIEW IN-04). The Playwright report is uploaded only when the job fails.
- **D-15:** The docs-only fast path and its file list don't change. `.github/dependabot.yml`, the new workflow and the new scripts count as code. Tim changed this for pushes to `main` on 2026-12-27 (21-REVIEW CR-01), which now always run all checks: "yes, run all checks on every push to main, A".

### Full suite (CI-04)
- **D-16:** New file `.github/workflows/full-suite.yml`, workflow name "Full suite", started by `workflow_dispatch` only, top-level `permissions: contents: read`, no secrets. The job names are "E2E Tests" (matrix over three engines), "Visual Regression" and "Performance Budgets". The E2E and visual steps move over unchanged, with `--fail-on-flaky-tests`, `--update-snapshots=none` and their timeouts.
- **D-17:** One input, `part`: `all` (default), `e2e`, `visual` or `perf`. The run name shows the part, so a partial run can't be taken for the full record. Only a green `all` run counts as a phase-close record. The input reaches the shell through `env` only.
  - Amended by Claude after research, 2026-12-27 (C1): the run name stays, but GitHub's API then returns it in place of the workflow name. Tools match this workflow by its file path, never by name.
- **D-18:** The perf suite moves here from `visual-baselines.yml` (20 D-24) with `--project=perf`, no `--retries` flag, `PW_CONTAINER_TAG` set, `PHOTO_LCP_RUNS` not set, and both JSON uploads with `if-no-files-found: error`. `visual-baselines.yml` then only makes screenshots, so its `suite` input goes.
- **D-19:** The list of when to run it goes into `scripts/README.md`, with a short pointer in the workflow's header:
  - before merging an upgrade of Next, React, Playwright, motion or Three, and before any Dependabot major; a monthly group that moves one of these packages counts;
  - after a risky change: lightbox, proxy, CSP, service worker, terrain build, view transitions;
  - once at the close of every feature phase, recorded in its VERIFICATION with run id and SHA;
  - when a smoke failure looks like an engine problem.

### Baseline workflow and zero-diff tools (CI-05)
- **D-20:** `check-visual-run.mjs` defaults to workflow "Full suite". It must skip a run whose "Visual Regression" job was skipped by `part`, because today it takes the newest run and counts anything but `success` as a failure. A later `e2e` run on the same commit would otherwise turn a passed comparison into a failure. The selftest constant (`VISUAL_JOB`, `selftest.mjs:181`) and its fixtures follow.
  - Amended by Claude after research, 2026-12-27 (C1): `--workflow` takes the file name, default `full-suite.yml`, and is compared with the run's `path`.
- **D-21:** `e2e/visual/README.md` is rewritten for the new flow: push a `ci/**` branch, start "Full suite" with `part=visual` on it, then run `check-visual-run.mjs`. The old `ci/07-NN` force-push steps go. Only Tim commits PNGs, as before.

### Guard and selftest (GUARD-11, GUARD-12)
- **D-22:** A new rule allows only `push` and `pull_request` as triggers of `ci.yml`. It is an allow list, so any other event fails, including `workflow_dispatch`, `schedule`, `workflow_call`, `repository_dispatch` and `merge_group`.
  - Amended by Claude after research, 2026-12-27 (C3): the guard's `readTriggers` drops an event silently in four YAML forms. It is fixed together with the rule: a line it can't read stays in the list as its own text, so the allow list rejects it.
- **D-23:** A new rule bans the `concurrency` key in `ci.yml` completely, at workflow and job level. A ban is simpler than judging an expression, and GitHub also cancels a waiting run of a group without `cancel-in-progress`.
- **D-24:** "No other workflow reports `CI OK`" is already covered by rules 5, 6, 11 and 18. The phase checks them against `full-suite.yml` and adds only missing selftest cases.
- **D-25:** A step in the `changes` job fails a pull request whose title holds a GitHub skip marker. `main`'s merge commits carry the pull request title, and a marker there would start no CI run, so production would wait with nothing to re-run. The step reads the current title from the API, because a re-run gets the old event data, and the title reaches the shell only as data. No new job and no new trigger type. What stays open is a title edited after the last run or a hand-written merge message; `scripts/README.md` says so.
- **D-26:** Every failure message of `check-ci-gate.mjs` gets a selftest case that fails when its check is removed. The known gaps are in the v2.1 file `19.1 deferred-items.md`: a job name that only contains `CI OK`, no job with id `ci-ok`, an unknown id in `needs`, more than one `IN(...)`, `ci.yml` without jobs or without `on:`, an unreadable workflow file, and the word boundaries of rule 11.
  - Amended by Claude after research, 2026-12-27 (C5): the research table (Q7) is the task list: 7 open `fail(...)` calls and the two usage errors of the script. The existing `pull_request_target` case for `ci.yml` then reports two failures, not one.
- **D-27:** The guard stays a line-by-line reader without a YAML library (Tim, 19.1). `full-suite.yml` is written in the same plain block style as `ci.yml`.

### Audit gate and dependency review (CI-06)
- **D-28:** `scripts/ci/audit-gate.mjs` replaces both audit steps. It parses `npm audit --omit=dev --json` and never judges by the exit code, which is 1 for findings and for a failed call alike. High or critical in production fails. Low and moderate in production, and everything in development dependencies, are warnings.
- **D-29:** A call counts as failed when the output is no JSON, has an `error` key or lacks `metadata.vulnerabilities`. Only a failed call is retried, three attempts in all with a pause between them; findings are never retried. If the production call still fails, the gate fails. If only the second call for development findings fails, that is a warning.
  - Amended by Claude after research, 2026-12-27 (C6): npm doesn't retry this call itself, and one hanging call lasts up to 5 minutes. Each attempt gets its own limit of 60 s, and a timeout counts as a failed call.
- **D-30:** Recommended, Tim confirms: an advisory without a fix goes on a committed exception list with GHSA id, package, reason, date added and an expiry at most 30 days later. An expired, incomplete or longer entry fails the gate, an entry that matches no finding is a warning, and each new entry needs Tim's OK. The list starts empty; production had 0 advisories at the close of Phase 20.
- **D-31:** Fixture selftests prove each case without a network: clean, production high, production critical, production moderate, development only, failed call, failed call that recovers on a retry, non-JSON output, valid exception, expired exception, exception without a reason.
- **D-32:** Recommended, Tim confirms: `dependency-review` keeps `fail-on-severity: moderate`. It only judges packages a pull request adds, where a stricter limit is cheap.

### Dependabot (CI-07)
- **D-33:** Both ecosystems, npm and GitHub Actions, run monthly. The version groups stay `tailwind`, `development-dependencies` and `production-dependencies`; the Actions updates get one group of their own. The `ignore` list doesn't change.
- **D-34:** Security updates get two groups, production and development, with `applies-to: security-updates`, so a broken development fix can't hold up a production fix. They are not bound to the schedule. `@playwright/test` is excluded from every group.
- **D-35:** `reviewers` and `include: scope` go; the second one doubles the scope in titles such as `chore(deps-dev)(deps-dev):`. The comment that names `ci.yml` and `visual-baselines.yml` as the places of the container tag gains `full-suite.yml`.
- **D-36:** Recommended, Tim confirms: `cooldown` of 7 days (`default-days: 7`) for both ecosystems. It never delays security updates.

### Budget-gate leftovers from Phase 20
- **D-37:** The photo LCP gate also checks what it measured (WR-01, G4): the page answered 200, it is the page named in `photo-baseline.json`, the LCP element is that photo in every run (name without the content hash), and the run count equals `runs`. The status is recorded in the sample first, so the evidence survives a failure. The budget stays 4,600 ms.
- **D-38:** `check-client-js.mjs` enforces `perPhaseAllowanceBytes` (WR-03, G2): a line over the amount, a line without phase or reason, or a second line for the same phase is an invalid budget. This has to land before Phase 22 adds the first line.
- **D-39:** `check-client-js.mjs` and `check-visual-run.mjs` compare real paths before running `main()` (WR-04, G3), so a linked folder no longer ends in a silent exit 0. The new `audit-gate.mjs` does the same from the start.
  - Amended by Claude after research, 2026-12-27 (C8): both sides are resolved to their real path, not only the path that was typed.
- **D-40:** After D-37 to D-39 the open rows of `20-VALIDATION.md` are closed with their evidence and `nyquist_compliant` is set.

### CodeQL and limit probe (CLEAN-02, CLEAN-03)
- **D-41:** The goal is to fix all 11 alerts and dismiss none:
  - #8 `fetch-trails.mjs`, `stripTags`: fix in code;
  - #11 `photos-hotspots.test.ts`: compare the host of the parsed URL, not a substring;
  - #12, #13, #14, regular expressions in `summit.test.tsx`, `trail-profiles.test.ts` and `client-graph.test.ts`: rewrite without nested repetition; the last two hold the same helper, so one shared version is enough;
  - #15 to #18 `selftest.mjs`: pass values to the child process as data, not inside the code string;
  - #19, #20 `not-found.spec.ts`, `withoutScripts`: a stricter way to remove script elements.

  Each rewritten test must still fail on the fault it was written for, and no test is deleted. If one can't be fixed without weakening the test, its dismissal and the reason are Tim's.
  - Amended by Claude after research, 2026-12-27 (C7): the shared helper for #13 and #14 goes into `e2e/helpers/`, because Jest runs every file under `__tests__/` as a test.
- **D-42:** The alerts close only when the fix is on `main`. The phase close checks that the list of open alerts is empty.
- **D-43:** The limit probe prints one line with the number of the request that got the 429, how many requests this run had sent by then, and the `Retry-After` value. The "rate limited" message of the default level names its request too. It is proven against a local stub. A run against production locks Tim's IP out for up to an hour, so it is optional and his call.

### `ci/*` branches (CI-08)
- **D-44:** Deletion is the last step, after the merge and Tim's OK at that point. The list is made fresh then, including this phase's own `ci/21-*` branches. For each branch: no open pull request, and its tip is an ancestor of `origin/main`. A tip that is not on `main` gets the tag `archive/ci/<name>` first. On 2026-12-27 all 30 branches are on `main`, so none needs a tag. The `ci/**` trigger stays.

### Proof and rollout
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

### Tim's checkpoints (inputs the roadmap reserves for him)
All open on 2026-12-27. None of these was put to him in this session.
- The rule for an advisory without a fix (D-30), the dependency-review severity (D-32) and the Dependabot cooldown with a monthly cadence for Actions (D-33, D-36). Asked before the plan that builds them.
- Pushes. The `ci/20-*` approval doesn't cover this phase. To ask for: plain pushes of new `ci/21-*` branches, including the two throwaway branches (D-46, D-48); pushing the phase branch and opening its draft pull request; re-runs for the timing. Not included: force pushes, pushes to `main`, PNG commits.
- Any dismissal of a CodeQL alert (D-41), and a client-JS base reset if D-13 calls for one.
- Merging this phase's pull request on its own with a merge commit, then watching the Vercel hold (D-50).
- Starting the first "Full suite" run on `main`, or his OK for Claude to start it.
- The OK to delete the `ci/*` branches, at that time (D-44).

### Carried forward (decided earlier, not re-asked)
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
- Whether the info findings IN-01 to IN-03 of `20-REVIEW.md` are fixed when their files are open anyway. IN-03 (the perf suite described as Home only) goes with D-18.
- The plan split and waves, within the order of D-45.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase scope and requirements
- `.planning/ROADMAP.md` § "Phase 21: Slim CI & CI Policy" and the v2.2 rules above "Phase Details": goal, five success criteria, research flag, inputs from Tim, scope notes, phase close
- `.planning/REQUIREMENTS.md`: CI-01 to CI-08, GUARD-11, GUARD-12, CLEAN-02, CLEAN-03, and the CI rows of "Out of Scope"
- `.planning/STATE.md` § "Blockers/Concerns": the open budget-gate warnings

### Research (v2.2)
- `.planning/research/SUMMARY.md` § "Phase 21" and "Where the Researchers Disagree" #2 to #6
- `.planning/research/PITFALLS.md` Pitfalls 1 to 5, 7, 8, 20 to 23, 25 and 26
- `.planning/research/ARCHITECTURE.md` Patterns 1 and 2 (smoke project, job table, tools that change). D-03 replaces its `auditWidths` option
- `.planning/research/STACK.md` § "Concrete config patterns" 2 to 4. Two parts are overruled: the `concurrency` snippet (D-23) and the inline bash audit (D-28)

### Phase 20 leftovers
- `.planning/phases/20-toolchain-baselines/20-REVIEW.md`: WR-01, WR-03, WR-04 with suggested fixes, IN-01 to IN-04, and "What Phase 21 could break when it moves the gates"
- `.planning/phases/20-toolchain-baselines/20-VALIDATION.md`: gaps G2 to G4
- `.planning/phases/20-toolchain-baselines/20-CONTEXT.md`: D-16 to D-26 (both budgets), D-21 (base reset)
- `.planning/phases/20-toolchain-baselines/20-ADVISORIES.md`: the starting point of the audit gate

### Gate decisions and procedures
- `.planning/PROJECT.md` § "Key Decisions": the `main` ruleset, Vercel Deployment Checks, the docs-only fast path, the guard's stated limits (AR-19.1-03), the zero-diff policy
- `.planning/milestones/v2.1-phases/19.1-close-gap-guard-08-remove-the-skip-relay/19.1-CONTEXT.md`: D-01, D-02
- `.planning/milestones/v2.1-phases/19.1-close-gap-guard-08-remove-the-skip-relay/deferred-items.md`: the selftest gaps for D-26
- `scripts/README.md`: the guard and CI script notes, to be updated with this phase
- `e2e/visual/README.md`: the zero-diff and re-baseline procedure, to be rewritten (D-21)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `e2e/audit.spec.ts` with `e2e/routes.ts` and `e2e/helpers/audit.ts`: the route audit CI-03 asks for already exists. `ROUTES` holds 10 paths, `AUDIT_SWEEP` every other sitemap page.
- `scripts/guards/test-count.mjs`: loads the full Playwright listing once (`loadPlaywrightList`), so D-06 and D-07 need no second listing.
- `scripts/guards/selftest.mjs` with `scripts/guards/__selftest__/`: fixture folders, temp copies of `ci-gate/good`, `ci-ok.jq` cases, and the `workflow-shell` helper that runs a real `run:` block under a stub `gh`, which fits the title check of D-25.
- `.github/workflows/visual-baselines.yml`: the pattern for inputs through `env`, `PW_CONTAINER_TAG` and strict artifact uploads.
- `scripts/ci/check-client-js.mjs`: the pattern for a small CI script with exported functions and exit codes 0, 1 and 2.

### Established Patterns
- `check-ci-gate.mjs` rules 3 and 10 compare the job ids, `ci-ok.needs` and the jq list, so a half-finished cut fails lint. Rule 16 wants a timeout on every `ci.yml` job, rule 18 a literal job name.
- `check-install-parity.mjs` checks every Playwright tag, `npm ci` and `node-version-file` in every workflow, so `full-suite.yml` is covered as soon as it exists.
- `playwright.config.ts`: under `CI` the web server always builds, retries are 2 and workers 1. `reuse` is off under `CI`.
- All actions are pinned to a major version; no new action is needed.

### Integration Points
- `.github/workflows/ci.yml`: `e2e-tests` (`:168`), `visual-regression` (`:230`), `build` (`:275`), `security-audit` (`:336`), `ci-ok` (`:372`).
- `scripts/ci/ci-ok.jq`: the `IN(...)` list and the header that says "six ids".
- `scripts/guards/selftest.mjs`: `:149-151` (job lists), `:181` (`VISUAL_JOB`), `:2058` and `:2668` (budget step), `:3318-3370` (jq cases).
- `scripts/ci/check-visual-run.mjs`: `pickRun` and `evaluate` (D-20), the defaults in `parseArgs`.
- `playwright.config.ts`: the projects and `webServer`.
- `e2e/prod/contact-form.prod.ts`: `expectNotRateLimited` and the opt-in limit test (D-43).
- `.github/dependabot.yml`.

</code_context>

<specifics>
## Specific Ideas

- Timings today, from nine green runs on 2026-12-27: wall time 19 to 24 minutes. Lint 107 to 161 s, unit tests 52 to 90 s, build job 35 to 46 s, security audit 8 to 15 s, dependency review 8 to 9 s, `changes` 4 to 12 s, `ci-ok` 4 to 6 s. The three E2E legs take 754 to 1,389 s each and Visual Regression 205 to 257 s.
- Estimate for the new shape, not measured: `build-and-smoke` about 3 to 4 minutes, `CI OK` after about 4 to 5 minutes, about 7 to 9 job-minutes.
- CodeQL on 2026-12-27: 11 open alerts, #8, #11 to #20.
- `main` uses `merge_commit_message: PR_TITLE`, which is why a marker in a title matters (D-25).
- The first monthly Dependabot run after the merge is on the 1st of a month. If the phase isn't merged by 2027-01-01, the weekly schedule simply continues until it is.
- Pull request #173 (Playwright 1.66.1) was still open on 2026-12-27 although `main` has 1.66.1. Phase 20 D-09 applies: if Dependabot doesn't close it, Tim does.
- Two `dependabot/*` branches on origin have no open pull request (`production-dependencies-8bc86981af`, `sharp-0.35.0`). CI-08 covers only `ci/*`, so they are only mentioned to Tim at the same checkpoint.

</specifics>

<deferred>
## Deferred Ideas

- A scheduled or path-triggered full run: Tim chose manual only.
- Pinning `codecov/codecov-action` to a commit SHA: optional hardening from the research, in no requirement.
- Raising the client-JS cap or resetting its base without a cause: the first allowance line belongs to Phase 22's first plan (20 D-20).

### Reviewed Todos (not folded)
- "Keep the drone loop's Pause button on the first screen on low windows" (`.planning/todos/pending/2026-12-19-keep-the-drone-loop-s-pause-button-on-the-first-screen-on-lo.md`). The matcher scored it 0.9, above auto mode's 0.4 threshold, but it is not folded: its frontmatter says `resolves_phase: 22`, the roadmap puts VIDEO-04 in Phase 22 by Tim's decision, and this phase allows no UI change. Phase 20 handled it the same way.

</deferred>

---

*Phase: 21-slim-ci-ci-policy*
*Context gathered: 2026-12-27*
