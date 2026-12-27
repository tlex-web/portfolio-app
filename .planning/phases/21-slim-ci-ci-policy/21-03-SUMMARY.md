---
phase: 21-slim-ci-ci-policy
plan: 03
subsystem: infra
tags: [github-actions, full-suite, visual-regression, perf-budget, zero-diff, selftest, ci-04, ci-05, d-16, d-17, d-18, d-19, d-20, d-21, d-24, d-27]
status: complete

requires:
  - phase: 21-slim-ci-ci-policy
    provides: "21-01: selftest.mjs --only, the linked-folder case over scripts/ci, and the photo gate that judges what it measured"
provides:
  - ".github/workflows/full-suite.yml: the manual full suite with the input part (all, e2e, visual, perf)"
  - "visual-baselines.yml that only makes screenshots and falls back to changed"
  - "check-visual-run.mjs that finds a workflow by its file and skips runs that left out the job"
  - "scripts/README.md section Full suite (manual), and the zero-diff steps without force pushes"
affects: [21-04, 21-05, 21-slim-ci-ci-policy, phase-22, phase-23, phase-24, phase-25]

actuals:
  tokens: 58000    # chars/4; the diff is counted (52,011 chars), the files read and the command output are estimated
  basis: touched
  tasks: 3
  commits: 3       # measured before this SUMMARY's own commit
plan_head_before: 72c8eeb21862465da007d9203bac684acec45132
plan_head_after: a261573d84e308cda88f9f24dca31f0a33cdfd58

tech-stack:
  added: []
  patterns:
    - "A workflow with a run-name is matched by its file path, never by its name"
    - "A part input is read in job conditions that name the excluded parts, so an empty value runs everything"
    - "Guard cases run on the real workflow file with one fault each, and an edit that changes nothing throws"

key-files:
  created:
    - .github/workflows/full-suite.yml
    - scripts/guards/__selftest__/visual-run/runs-partial.json
    - scripts/guards/__selftest__/visual-run/jobs-skipped.json
  modified:
    - .github/workflows/visual-baselines.yml
    - scripts/ci/check-visual-run.mjs
    - scripts/guards/selftest.mjs
    - scripts/guards/__selftest__/visual-run/runs.json
    - scripts/guards/__selftest__/visual-run/runs-no-ci.json
    - scripts/README.md
    - e2e/visual/README.md
    - playwright.config.ts
    - e2e/perf/home-baseline.spec.ts
    - e2e/perf/photo-baseline.spec.ts

key-decisions:
  - "21-03: the report artifact of the perf job is named playwright-report-perf, so it can't be mistaken for an E2E leg's report"
  - "21-03: a newer run that skipped the visual job doesn't hide an older comparison even while it is still going"
  - "21-03: the cache for the waiting loop is its own exported function, rememberSkipped, so the selftest covers it without a network"

requirements-completed: [CI-04, CI-05]

coverage:
  - id: D1
    description: "full-suite.yml starts by hand only, reads the repository, uses no secret, and its E2E and visual steps equal those of ci.yml"
    requirement: CI-04
    verification:
      - kind: other
        ref: "21-03-PLAN Task 1 verify 1: workflow shape OK"
        status: pass
    human_judgment: false
  - id: D2
    description: "The guard accepts the committed full-suite.yml and rejects five faulty copies of it"
    requirement: CI-04
    verification:
      - kind: unit
        ref: "scripts/guards/selftest.mjs --only ci-gate: (66 of 66, 6 of them on full-suite.yml)"
        status: pass
    human_judgment: false
  - id: D3
    description: "visual-baselines.yml only makes screenshots, and a run without an update mode uses changed"
    requirement: CI-05
    verification:
      - kind: other
        ref: "21-03-PLAN Task 1 verify 1, part 'baseline workflow'"
        status: pass
    human_judgment: false
  - id: D4
    description: "check-visual-run.mjs reports the newest run that did not skip Visual Regression and finds runs by the workflow file"
    requirement: CI-05
    verification:
      - kind: unit
        ref: "scripts/guards/selftest.mjs --only visual-run: (14 of 14)"
        status: pass
      - kind: other
        ref: "21-03-PLAN Task 2 verify 2: PASS on run 52109078791 with --workflow ci.yml, MISSING with exit 2 without it"
        status: pass
    human_judgment: false
  - id: D5
    description: "scripts/README.md says when to run the full suite and what a record is; e2e/visual/README.md holds the new zero-diff and re-baseline steps"
    verification:
      - kind: other
        ref: "21-03-PLAN Task 3 verify 1: docs OK"
        status: pass
    human_judgment: false
  - id: D6
    description: "The full suite and the changed baseline workflow run on GitHub"
    requirement: CI-04
    verification: []
    human_judgment: true
    rationale: "Neither workflow has run yet, because this plan pushes nothing. 21-04 runs both on GitHub and records the results."

duration: 10min
completed: 2026-12-27
---

# Phase 21 Plan 03: The Manual Full Suite Summary

**The three-engine E2E suite, the visual regression and the performance budgets now have a hand-started workflow of their own, and the zero-diff check reads it without being misled by partial runs. Neither workflow has run on GitHub yet; that is 21-04.**

## Performance

- **Duration:** 10 min
- **Started:** 2026-12-27T16:44:14Z
- **Completed:** 2026-12-27T16:54:39Z
- **Tasks:** 3 of 3
- **Files:** 13 changed, 3 of them new

## Accomplishments

- `full-suite.yml` has the jobs E2E Tests (three engines), Visual Regression and Performance Budgets, the one input `part`, and the part in its run name. No job needs another one, and an empty `part` runs all of them.
- `visual-baselines.yml` lost its `suite` input, the perf step and both JSON uploads. Without an update mode it uses `changed`.
- Six selftest cases run the `CI OK` guard on the real `full-suite.yml`: unchanged it passes, and five copies with one fault each fail.
- `check-visual-run.mjs` finds the full suite by its file and takes the newest run that did not skip Visual Regression.
- `scripts/README.md` lists when the full suite is due and what counts as a record. `e2e/visual/README.md` describes new `ci/` branches with plain pushes.

## Task Commits

1. **Task 1: The full-suite workflow and the baseline workflow** - `464c864` (ci)
2. **Task 2: The run checker** - `ae7782b` (feat)
3. **Task 3: When to run it, and the zero-diff steps** - `a261573` (docs)

## Verification Results

| Check | Result |
|-------|--------|
| Task 1, structure | `workflow shape OK`, exit 0 |
| Task 1, guards | `ci-gate: OK`, `parity: OK`, `ci-gate:` cases 66/66 |
| Task 1, container tags | 7 lines: ci.yml 2, full-suite.yml 4, visual-baselines.yml 1 |
| Task 1, part to jobs (extra) | `all` and an empty value give all three jobs; `e2e`, `visual` and `perf` give one each (the conditions evaluated locally as JavaScript) |
| Task 1, an edit without effect (extra) | with "Visual Regression" reworded in a copy of the workflows, the selftest stops with "the edit changed nothing" |
| Task 2, selftest | `visual-run:` 14/14 (5 rewritten, 9 new); `scripts/ci:` 1/1 |
| Task 2, live | `PASS .../runs/52109078791/job/161127780901` with `--workflow ci.yml` (exit 0); `MISSING no "Visual Regression" job ran in full-suite.yml for d5ce656...; start it with: gh workflow run full-suite.yml --ref BRANCH -f part=visual` without it (exit 2) |
| Task 2, `git grep pickRun -- scripts` | nothing |
| Task 3, docs | `docs OK`, exit 0 |
| `npm run lint` | exit 0 before every commit |
| `npm run type-check` | exit 0 on the last commit |
| Full selftest | 325/325 (310 before this plan: 6 new `ci-gate:` and 9 new `visual-run:` cases) |
| `ci.yml`, `STATE.md`, `ROADMAP.md` | no change since `72c8eeb` |

## Red Before the Fix

Task 2 was written test first. Against a temporary version of the script that kept the old judgement behind the new function names, 8 of the 14 `visual-run:` cases failed on their assertions. A passed comparison below a newer e2e-only run read `fail`, a run of `ci.yml` named "Full suite (all)" was taken for the full suite, and a skipped job read `fail` on every poll. The other six cover behaviour that stayed the same. That version was never committed.

The plan words one `feat` commit for the task and asks that every commit passes lint, which runs the selftest, so there is no separate `test(21-03)` commit.

## Decisions Made

- The perf job uploads its report as `playwright-report-perf`. The baseline workflow called it `playwright-report`, which would sit unlabelled beside the three `playwright-report-<engine>` artifacts.
- A newer run that skipped the visual job is passed over even while its other jobs are still going, because the skip is final.
- `rememberSkipped` holds the answers for `--wait` and is exported for the selftest.

## Deviations from Plan

None that change the result. Two cases were added beyond the plan's list: a partial run that is still going, and a re-run (`run_attempt` 2) that has to be asked again.

## Issues Encountered

None.

## User Setup Required

None.

## Next Phase Readiness

- **21-04** can run both workflows. The run name, the job names and the file name are final. GitHub offers a manual start only once the file is on `main`, so the proof needs the temporary `push` trigger of D-46.
- `ci.yml` still runs the E2E and visual jobs, so nothing has stopped running. Until the cut, a `ci/**` push also compares pictures in CI, and `--workflow ci.yml` reads that result.
- The cut has to keep the steps of `full-suite.yml`: Task 1's structure check compares them with `ci.yml`, so it can't be repeated once those jobs are gone.
- Comments about the smoke project and "CI" elsewhere in `playwright.config.ts` were left for 21-05.
- `.github/dependabot.yml` still names only `ci.yml` and `visual-baselines.yml` as places of the container tag (D-35, a later plan).
- `requirements-completed` copies the plan's field. CI-04 and CI-05 are not finished by this plan alone, and `REQUIREMENTS.md` is untouched.

## Self-Check: PASSED

- The three created files exist, and the three commits are ancestors of `HEAD`.
- No file was deleted, and no PNG changed.
- Known stubs: none.
