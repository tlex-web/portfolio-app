---
phase: 22-region-page-refinements
plan: 13
subsystem: testing
tags: [playwright, full-suite, ci, pull-request, test-count, client-js]

requires:
  - phase: 22-region-page-refinements
    provides: "22-01 to 22-12 and the settled code review: the finished code of the phase"
provides:
  - "Draft pull request #185 to main with every check green"
  - "The phase's full-suite record: run 52855993003 on dec7c41"
  - "The test-count baseline at 4,227"
affects: [22-VERIFICATION, 23, 24, 25]

actuals:
  tokens: 80000
  basis: touched
  tasks: 3
  commits: 1
plan_head_before: 717172ee70748e558195b86f7e42b1ea1f259ea0
plan_head_after: dec7c41938eaf3beb7ec6d04d14965e3f0299aa0

tech-stack:
  added: []
  patterns: []

key-files:
  created:
    - .planning/todos/completed/2026-12-19-keep-the-drone-loop-s-pause-button-on-the-first-screen-on-lo.md
  modified:
    - scripts/guards/test-count.baseline.json
    - .planning/STATE.md
    - .planning/phases/22-region-page-refinements/deferred-items.md

key-decisions:
  - "The one planned full run started only after every check of the pull request was green, so that a fix there could not make its record stale"

patterns-established: []

requirements-completed: [VIDEO-04, REGION-08, REGION-09, PHOTO-09]

coverage:
  - id: D1
    description: "The test-count baseline holds the phase's final figure, 4,227, and CI counts the same"
    verification:
      - kind: other
        ref: "ci.yml run 52854740960, Unit Tests: jest 3214 + e2e 1013 = 4227 (baseline 4227)"
        status: pass
    human_judgment: false
  - id: D2
    description: "One draft pull request to main holds the phase, with every check green"
    verification:
      - kind: other
        ref: "gh pr checks 185; ci.yml run 52855416692"
        status: pass
    human_judgment: false
  - id: D3
    description: "The full suite is green on the code of the pull request, in all five jobs"
    verification:
      - kind: e2e
        ref: "full-suite.yml part=all, run 52855993003 on dec7c41"
        status: pass
    human_judgment: false
  - id: D4
    description: "The drone loop's Pause button is on the first screen on low windows, and its todo is closed"
    requirement: VIDEO-04
    verification:
      - kind: e2e
        ref: "e2e/photos-region.spec.ts, 'Region header on the first screen', in run 52855993003"
        status: pass
    human_judgment: false

duration: 35min
completed: 2026-12-31
status: complete
---

# Phase 22 Plan 13: Closing Run and Pull Request Summary

**The phase waits in draft pull request #185 with every check green, and the full suite passed on exactly that code: 934, 834 and 832 tests in three engines without a retry, all pictures, and both speed budgets.**

Pull request: #185

Full suite record: run 52855993003 on dec7c41938eaf3beb7ec6d04d14965e3f0299aa0, Full suite (all), chromium 934, firefox 834, webkit 832, Visual Regression PASS, Performance Budgets PASS

Client JS: 1,841,930 B in 24 files, 158 B more than the base of 1,841,772 B, inside the 4,096 B of Phase 22 (CI run 52854740960)

Filters: no live page shows them; e2e/photos-filters.spec.ts "Live region pages show no filter" proves it for every region in three engines. Not observed in a browser: that a filter change starts no view transition (UI-SPEC Contract 3), because the page with injected photos runs no scripts; Jest checks the transition type of the filter links, and e2e/photos-region.spec.ts watches the layout switch, which uses the same link

Runs of the phase:

- 52788130243, ci/22-03, visual-baselines.yml, no part, success
- 52791210092, ci/22-03b, full-suite.yml, part=visual, success
- 52796816140, ci/22-05, visual-baselines.yml, no part, success
- 52799606384, ci/22-05b, full-suite.yml, part=visual, success
- 52814617495, ci/22-09, visual-baselines.yml, no part, success
- 52815967056, ci/22-09b, full-suite.yml, part=visual, success
- 52826949663, ci/22-12, full-suite.yml, part=e2e, success
- 52855993003, ci/22-13, full-suite.yml, part=all, success

These are the eight planned runs. No repeat and no extra run was started.

## Performance

- **Duration:** 35 min, most of it waiting for CI
- **Started:** 2026-12-30T22:35Z
- **Completed:** 2026-12-30T23:11Z (2026-12-31 in Zürich)
- **Tasks:** 3
- **Files modified:** 1 outside `.planning`

## Accomplishments

- The test-count baseline rose from 3,833 to 4,227. The phase added 258 Jest and 136 e2e tests and deleted no test file.
- Draft pull request #185 holds the phase and the closing commits of Phase 21, which are not on `main` yet. It has no open CodeQL alert.
- The one planned full run is green in all five jobs, on the first attempt.
- The todo of 2026-12-19 on the Pause button is closed with its measured figures.

`requirements-completed` repeats the plan's list as the template asks. REQUIREMENTS.md, ROADMAP.md and the position in STATE.md are left to the orchestrator.

## The code review

It was settled before anything was merged or started: `issues_found` at 717172e, with 0 critical findings and no warning left. WR-01 is fixed in 8cdc67c and WR-02 in 5573f8a. Three info findings stay open in `deferred-items.md`:

| Finding | What | Who decided |
|---------|------|-------------|
| IN-01 | "Show all photographs" drops the keyboard focus; only with filters, so on no live page | Tim: "record the info findings" |
| IN-02 | A filter change that leaves the same number of photos is not announced; only with filters | Tim: "record the info findings" |
| IN-03 | At 320 px a separator could start a line after a camera name of 33 characters or more; the longest today has 20 | Recorded by the orchestrator. Tim has not been asked |

## The full run

| Job | Result | In 22-12 |
|-----|--------|----------|
| E2E Tests (chromium) | 934 passed | 915 |
| E2E Tests (firefox) | 834 passed | 815 |
| E2E Tests (webkit) | 832 passed | 813 |
| Visual Regression | 152 passed | not part of that run |
| Performance Budgets | photo page LCP 4,180 ms (limit 4,600); Home LCP 3,072 ms (limit 4,692) and 449,467 B of JS (limit 468,770) | not part of that run |

No test failed, was flaky or was skipped, and each needed one attempt (read from the three HTML reports).

**Two things this run proves for the first time:**

- **The review fixes change no baseline picture.** The visual jobs had not run on 8cdc67c and 5573f8a before.
- **Firefox and WebKit have the view-transition API** that the two layout-switch rows count on. The rows now require it (e8df14e), and both passed. That closes the open item from 22-12.

## What stays unproven

For 22-VERIFICATION:

- The filter row has been seen only on made-up photos in a rewritten page answer, and "a filter change starts no view transition" only in Jest (the `Filters:` line above).
- The eight rows that run in Chromium only are listed in 22-12-SUMMARY. The rows added since then run in all three engines.
- Nobody has listened to the contact sheet with a screen reader yet (22-07). Next may also read the region's name after a switch, which Tim accepted as a known limit.

## Checks of the pull request

All on `dec7c41`:

| Check | Push run 52854740960 | Pull request run 52855416692 |
|-------|----------------------|------------------------------|
| Classify changes | pass | pass |
| Lint and Type Check | pass | pass |
| Unit Tests | pass | pass |
| Build and Smoke | pass, 26 smoke tests | pass |
| Security Audit | pass | pass |
| Dependency Review | skipped, it runs on pull requests only | pass |
| CI OK | pass | pass |

CodeQL with its two analyses, Vercel and Vercel Preview Comments pass too. No check was re-run.

## Task Commits

1. **Task 1: the final code on top of main, counted and green in CI** - `dec7c41` (test). `main` had not moved, so there was no merge.
2. **Task 2: one draft pull request** - no commit; no check needed a fix.
3. **Task 3: the closing run, its record and the todo** - the commit that holds this file (docs).

## Verification

| Task | Check | Result |
|------|-------|--------|
| 1 | review gate | exit 0, "review settled: issues_found at 717172e" |
| 1 | `main` is contained, CI green on this code, its count is the committed one | exit 0; 4,227 and 4,227 |
| 1 | all of Jest, count guard, lint, type check | exit 0; 3,214 passed; the one known lint warning |
| 2 | one draft pull request, seven named checks passed, none red or running | exit 0 |
| 2 | the pull request holds this branch's code | exit 0 |
| 3 | the record names the green run, its SHA and five green jobs | exit 0 |
| 3 | hand-started runs on `ci/22-*` | exit 0; 8 runs, 0 repeats and extras |
| 3 | todo moved, client-JS and filter lines present | exit 0 |

`git log origin/main..HEAD` holds no attribution line and no CI skip marker, and neither do the title and body of #185.

## Decisions Made

- The full run waited until every check of #185 was green. Only one was allowed, and a fix in the pull request would have made its record stale.

## Deviations from Plan

- `deferred-items.md` is changed as well, although the plan does not list it: the item on view transitions in Firefox and WebKit is now `resolved`, because this run is the proof it waited for.
- The text of #185 was edited once after the full run, to replace "follows" with the result.

No auto-fix was needed.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

**Steps for Tim:**

1. Look at #185 and its Vercel preview, above all `/photos/regions/zermatt` and its contact sheet.
2. Try the contact sheet once with a screen reader: switch the layout and open a photo.
3. Merge it: "Ready for review", then "Create a merge commit". This releases to production.

**For the orchestrator:**

- Any later change to code makes the full-suite record stale, and a new `part=all` run needs Tim.
- After the verification, push the last planning commits to the pull request branch. The commit of this file is not on GitHub yet.
- The eight `ci/22-*` branches stay until Tim decides.

---
*Phase: 22-region-page-refinements*
*Completed: 2026-12-31*

## Self-Check: PASSED

The run ids, the SHA and the totals match the API and the reports, the commit and the moved todo are on the branch, and the coverage block classifies without an error.
