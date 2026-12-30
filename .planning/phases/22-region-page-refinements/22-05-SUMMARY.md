---
phase: 22-region-page-refinements
plan: 05
subsystem: testing
tags: [visual-baselines, playwright, ci, mini-plate, region]

requires:
  - phase: 22-region-page-refinements
    provides: "22-04: the mini plate and the 160 px rail column; 22-03: baseline set 1 committed"
  - phase: 21-ci-pipeline
    provides: "full-suite.yml with part=visual, check-visual-run.mjs and check-snapshot-commit.mjs"
provides:
  - "Baseline set 2 (mini plate): 4 changed region PNGs, committed by Tim in af68515"
  - "A green Visual Regression, dark and light, on that commit"
  - "The client-JS figure from CI after 22-04: 1,841,792 B"
affects: [22-06, 22-07, 22-08, 22-13]

actuals:
  tokens: 40000
  basis: touched
  tasks: 3
  commits: 2
plan_head_before: 932ba5c104e32bdf0d4254795e03f26e8e2d99c8
plan_head_after: af6851547bdab3cdb238931e3dade018b14c5bb7

tech-stack:
  added: []
  patterns: []

key-files:
  created: []
  modified:
    - e2e/visual/routes.spec.ts-snapshots/region/zermatt-mid-768-visual-dark-linux.png
    - e2e/visual/routes.spec.ts-snapshots/region/zermatt-mid-1440-visual-dark-linux.png
    - e2e/visual/routes.spec.ts-snapshots/region/zermatt-end-768-visual-dark-linux.png
    - e2e/visual/routes.spec.ts-snapshots/region/zermatt-end-1440-visual-dark-linux.png

key-decisions:
  - "The 1 px shifts below the last photo in the two zermatt-end pictures belong to set 2; Tim accepted them, their cause is inferred and not proven"

patterns-established: []

requirements-completed: [REGION-08]

coverage:
  - id: D1
    description: "Baseline set 2 holds the mini plate's picture change alone: 4 changed region PNGs and no new one, byte-identical to the artifact of the one named baseline run"
    requirement: REGION-08
    verification:
      - kind: other
        ref: "22-05-PLAN Task 1, verify 1: exactly the declared set"
        status: pass
      - kind: other
        ref: "node scripts/ci/check-snapshot-commit.mjs --sha af68515 --some --allow region: OK (4 changed)"
        status: pass
      - kind: other
        ref: "22-05-PLAN Task 3, verify 1: 73 committed, 73 in the artifact, 0 differ"
        status: pass
    human_judgment: false
  - id: D2
    description: "Visual Regression passes on the committed set in dark and light"
    requirement: REGION-08
    verification:
      - kind: automated_ui
        ref: "full-suite.yml part=visual, run 52799606384 on af68515 (146 passed)"
        status: pass
    human_judgment: false

duration: 25min
completed: 2026-12-30
status: complete
---

# Phase 22 Plan 05: Baseline Set 2, the Mini Plate Summary

**The mini plate has its own baseline set: four changed Zermatt pictures, committed by Tim, equal to the CI artifact by hash and green in Visual Regression, dark and light.**

Baseline set 2: run 52796816140 on 932ba5c104e32bdf0d4254795e03f26e8e2d99c8, 4 changed, 0 new

Client JS in CI after 22-04: 1,841,792 B, 20 B against 1,841,772 B

Visual proof 2: ci/22-05b run 52799606384, af6851547bdab3cdb238931e3dade018b14c5bb7, Visual Regression PASS

## Performance

- **Duration:** 25 min, including the wait for Tim's review
- **Started:** 2026-12-30T16:52:24Z
- **Completed:** 2026-12-30T17:17Z
- **Tasks:** 3
- **Files modified:** 4 PNGs, no code

## Accomplishments

- One baseline run produced exactly the declared set, after set 1 was committed and before the contact sheet changed any picture (D-23).
- Visual Regression passed on the committed set: 146 tests, 73 per scheme.

## The set

All files are under `e2e/visual/routes.spec.ts-snapshots/region/` with the suffix `-visual-dark-linux.png`.

| File | Pixels changed | Cause |
|------|----------------|-------|
| `zermatt-mid-1440` | 647,649 | The plate stands above the rail with photo 4's spot lit; the photo is 904 px wide instead of 968 |
| `zermatt-mid-768` | 349,759 | The same plate; the photo is 526 px wide instead of 590, and its neighbours move into the frame |
| `zermatt-end-1440` | 69,967 | The last photo is 904 px wide and the rail's ticks are closer, so 1,668 m shows too; 1 px shift (below) |
| `zermatt-end-768` | 31,745 | The last photo is 526 px wide and 1,668 m shows too; 1 px shift (below) |

In both mid pictures the plate shows contour lines, five resting spots and photo 4 as a larger dashed accent ring with a centre disc. The rail marks the same photo, at 2,760 m.

**The 1 px shifts.** The plan's reason for the end pictures did not cover these, so they went to Tim as a question:

- `zermatt-end-1440`: everything below the photo is 1 px higher. Shifted back, those rows match except for about 280 anti-aliasing pixels.
- `zermatt-end-768`: the contour band ends 1 px lower and the footer is 1 px lower. The footer rows are identical when shifted; "Next region" did not move.

The probable cause is rounding: the photos above are lower now, so the page height above has another fraction of a pixel. This is inferred and not proven.

## Tim's review

The question: "Are the 1 px shifts in the two `zermatt-end` pictures fine as part of this set, and have you committed the four pictures?" He was told that the cause is probably rounding and is not proven.

Tim, 2026-12-30: "yes the 1 px shifts are fine, committed"

His commit is `af6851547bdab3cdb238931e3dade018b14c5bb7`. The reply covers those shifts and the commit, nothing else.

## Task Commits

1. **Task 1: push, green CI, baseline run, comparison by hash** - no commit needed
2. **Task 2: Tim commits the PNGs** - `af68515` (test, Tim's own commit)
3. **Task 3: Visual Regression on the committed set** - no commit needed

The measured `commits: 2` also counts `9a0f3f8`, the orchestrator's STATE.md note while the plan waited for Tim.

## Runs

Started by hand, both named in the plan. There was no repeat run and no extra run.

| Run | Workflow | Branch and SHA | Result |
|-----|----------|----------------|--------|
| 52796816140 | `visual-baselines.yml`, `update_mode=changed` | `ci/22-05`, 932ba5c | success |
| 52799606384 | `full-suite.yml`, `part=visual` | `ci/22-05b`, af68515 | success, 146 passed |

Started by the two pushes: CI 52796124034 on `ci/22-05` and CI 52799608104 on `ci/22-05b`, both success. Both branches were new and pushed without force. `gh run list` shows no other run on them.

## Verification

| Task | Check | Result |
|------|-------|--------|
| 1 | artifact against the declared set | exit 0; 73 in the artifact, 73 committed at 932ba5c, 4 changed, 0 new, "exactly the declared set" |
| 1 | CI and client JS on the same commit | exit 0; 24 files, 4,076 B left under the cap |
| 2 | `check-snapshot-commit.mjs`, the mid shot at 1440, no top or plate shot | exit 0; `snapshot-commit: OK (4 changed)` |
| 3 | Tim's commit against the artifact | exit 0; 73 committed, 73 in the artifact, 0 differ |
| 3 | `check-visual-run.mjs` on the newest `ci/22-05` branch | exit 0; `PASS`, job 163433413978 |

## Files Created/Modified

The four PNGs above, by Tim's commit. Claude staged, copied and committed no PNG.

## Decisions Made

None beyond Tim's answer on the 1 px shifts.

## Deviations from Plan

None - plan executed as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 22-06 and 22-07 can start: the mini plate's pictures are settled, so the next picture change belongs to the contact sheet.
- The committed baselines are still 73 per scheme, 27 of them under `region/`.
- `requirements-completed` repeats the plan's list as the template asks. REGION-08 stays open in REQUIREMENTS.md, because 22-08, 22-12 and 22-13 declare it too.

---
*Phase: 22-region-page-refinements*
*Completed: 2026-12-30*

## Self-Check: PASSED

The four PNGs and the commits are on the branch, the coverage block classifies without an error, and the ready-ids gate reports REGION-08 as blocked.
