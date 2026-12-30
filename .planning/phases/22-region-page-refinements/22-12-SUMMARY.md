---
phase: 22-region-page-refinements
plan: 12
subsystem: testing
tags: [playwright, firefox, webkit, full-suite, ci, cross-engine]

requires:
  - phase: 22-region-page-refinements
    provides: "22-02, 22-04, 22-06 to 22-08 and 22-11: the browser rows of the first screen, the mini plate, the contact sheet, the switch, the lightbox and the filters"
provides:
  - "One green part=e2e run in Chromium, Firefox and Linux WebKit for the phase's code"
  - "The list of this phase's rows that run in Chromium only"
affects: [22-13]

actuals:
  tokens: 35000
  basis: touched
  tasks: 2
  commits: 0
plan_head_before: 99493e82acc9ff0cb9d62335489af3570e51e5a5
plan_head_after: 99493e82acc9ff0cb9d62335489af3570e51e5a5

tech-stack:
  added: []
  patterns: []

key-files:
  created: []
  modified:
    - .planning/phases/22-region-page-refinements/deferred-items.md

key-decisions:
  - "The missing counter-check for view transitions in Firefox is recorded and not fixed here, because a test change after the run would need a new engine run"

patterns-established: []

requirements-completed: [REGION-08, REGION-09, PHOTO-09]

coverage:
  - id: D1
    description: "Every row of the phase that is meant for all engines passes in Chromium, Firefox and Linux WebKit, without a retry"
    requirement: REGION-09
    verification:
      - kind: e2e
        ref: "full-suite.yml part=e2e, run 52826949663: chromium 915, firefox 815, webkit 813 passed"
        status: pass
    human_judgment: false
  - id: D2
    description: "In Firefox a layout switch by Enter keeps the focus, the history length and the scroll position"
    requirement: REGION-09
    verification:
      - kind: e2e
        ref: "e2e/photos-region.spec.ts, firefox, 'Enter switches to the contact sheet and back at once …'"
        status: pass
    human_judgment: false
  - id: D3
    description: "In Firefox a layout switch starts no view transition"
    requirement: REGION-09
    verification:
      - kind: e2e
        ref: "e2e/photos-region.spec.ts, firefox, the Enter row and the mouse row"
        status: pass
    human_judgment: true
    rationale: "The rows count startViewTransition calls, and no Firefox row shows that the counter can count there. They would also pass without the API, so a person has to look at a switch in Firefox, or the row needs the check named in deferred-items.md."

duration: 36min
completed: 2026-12-30
status: complete
---

# Phase 22 Plan 12: Engine Run Summary

**Firefox and Linux WebKit ran the phase's rows for the first time, and all of them passed on the first try. The one named run was enough, and no code changed.**

Engine run: run 52826949663 on 99493e82acc9ff0cb9d62335489af3570e51e5a5, chromium 915, firefox 815, webkit 813

Engines: all green, no finding

## Performance

- **Duration:** 36 min, most of it waiting for CI
- **Started:** 2026-12-30T19:44Z
- **Completed:** 2026-12-30T20:21Z
- **Tasks:** 2
- **Files modified:** none outside `.planning`

## Accomplishments

- The rows of this phase that are meant for every engine pass in all three.
- A layout switch keeps the focus, the history length and the scroll position in Firefox too, which no local browser could show.
- "No view transition starts" also passed in Firefox, but that check is weaker than it looks; see "What this run doesn't show".

`requirements-completed` repeats the plan's list as the template asks. REQUIREMENTS.md is unchanged.

## The run

`ci/22-12` was pushed once at `99493e8`. Its own CI run (52826273410) was green before the named run started.

| Engine | Passed | On 2026-12-28 | Failed, flaky, skipped | Job time |
|--------|--------|---------------|------------------------|----------|
| Chromium | 915 | 804 | 0 | 14.5 min |
| Firefox | 815 | 712 | 0 | 16 min |
| Linux WebKit | 813 | 710 | 0 | 27 min |

The reports show one attempt per test. No repeat and no extra run was started.

**The rows to watch**, read by title in the Firefox and WebKit reports: all passed.

| Rows | From |
|------|------|
| Focus on the opened tile when the photo shown has none | 22-08 |
| The layout switch, 18 rows with the one without JavaScript | 22-07 |
| The mini plate, 16 rows with the three without JavaScript | 22-04 |
| The camera line on a narrow window | the fix after 22-09 |
| The filters, all 24 rows, with the rewritten page answer and both Tab rows | 22-11 |

## What this run doesn't show

**1. "No view transition" has no counter-check in Firefox and WebKit.** The switch rows count `startViewTransition` calls, and the counter stays at 0 where a browser lacks the API. The rows that show it counting run in Chromium only. For WebKit, 22-RESEARCH observed a switch on a local build. For Firefox nothing else exists, so assumption A1 is confirmed for the focus and only likely for the transition. The item is open in `deferred-items.md` with a one-line fix.

**2. Eight rows of this phase run in Chromium only.** They got that tag when they were written, not because an engine failed:

- the morph from a tile into the lightbox (22-08)
- restored focus beside the mini plate at 1440 x 800 and 1024 x 768, and on the sheet at 1440 x 800, 720 x 450 and 375 x 667 (22-08; Chromium is the engine of that matrix)
- the layout-shift check of Saalfelden's first screen (22-02; only Chromium reports layout shifts)
- the offline press on Contact sheet (22-08)

In Firefox and WebKit, restored focus is therefore checked on the sequence at 720 x 450, where the mini plate is hidden, and on the sheet for a photo without a tile.

**3. A2** (Linux WebKit focuses a clicked link) is not settled. The focus row cancels `mousedown`, so it passes either way.

## Task Commits

None. The run judged the code of 22-11, and three green legs leave Task 2 nothing to fix.

## Verification

| Task | Check | Result |
|------|-------|--------|
| 1 | the newest `part=e2e` run on `ci/22-12*` is for HEAD's code, and each engine passed more tests than on 2026-12-28 | exit 0; 915, 815, 813 |
| 2 | the newest engine run is a success for HEAD's code | exit 0 |
| 2 | lint, type check, all of Jest | exit 0; 140 suites, 3,199 passed; the one known lint warning |
| 2 | test count (Jest results written outside the repository) | 3,199 + 994 = 4,193, baseline 3,833; no spec changed since 22-11 |

## Decisions Made

- The gap in point 1 stays open instead of being fixed here. A changed test would make this run stale, and another engine run needs Tim. If the line goes in before 22-13, the closing run covers it.

## Deviations from Plan

None - plan executed as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Next is the phase's code review, not 22-13. The review can settle the open item of point 1.
- 22-13: this plan has one run, and neither a `Repeat run` nor an `Extra run` line. VERIFICATION should name the eight Chromium-only rows, and the Firefox gap if it is still open.

---
*Phase: 22-region-page-refinements*
*Completed: 2026-12-30*

## Self-Check: PASSED

The run id, the SHA and the three totals match the API and the job logs, the coverage block classifies without an error, and the ready-ids gate reports all three requirements as blocked by later plans.
