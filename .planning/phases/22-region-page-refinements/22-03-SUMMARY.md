---
phase: 22-region-page-refinements
plan: 03
subsystem: testing
tags: [visual-baselines, playwright, ci, header-slot, region]

requires:
  - phase: 22-region-page-refinements
    provides: "22-02: the capped header slot and three declared shots at 1440 x 800"
  - phase: 21-ci-pipeline
    provides: "full-suite.yml with part=visual, check-visual-run.mjs and check-snapshot-commit.mjs"
provides:
  - "Baseline set 1 (header slot): 7 changed and 3 new region PNGs, committed by Tim in 41a6e9b"
  - "A green Visual Regression, dark and light, on that commit"
  - "The client-JS figure from CI after 22-02: 1,841,779 B"
affects: [22-04, 22-05, 22-08, 22-13]

actuals:
  tokens: 34000
  basis: touched
  tasks: 3
  commits: 2
plan_head_before: 77e33d75b4838f2a967628791d9cf55a9d0f14f8
plan_head_after: 41a6e9b124c71c9683efadc1182d8786a54da0f2

tech-stack:
  added: []
  patterns:
    - "A baseline set is compared with the artifact by git blob hash twice: before Tim's commit against a declared list, after it file by file"

key-files:
  created:
    - e2e/visual/routes.spec.ts-snapshots/region/zermatt-top-1440x800-visual-dark-linux.png
    - e2e/visual/routes.spec.ts-snapshots/region/ortler-top-1440x800-visual-dark-linux.png
    - e2e/visual/routes.spec.ts-snapshots/region/saalfelden-top-1440x800-visual-dark-linux.png
  modified:
    - e2e/visual/routes.spec.ts-snapshots/region/zermatt-top-1440-visual-dark-linux.png
    - e2e/visual/routes.spec.ts-snapshots/region/ortler-top-1440-visual-dark-linux.png
    - e2e/visual/routes.spec.ts-snapshots/region/saalfelden-top-1440-visual-dark-linux.png
    - e2e/visual/routes.spec.ts-snapshots/region/zermatt-plate-1440-visual-dark-linux.png
    - e2e/visual/routes.spec.ts-snapshots/region/ortler-plate-1440-visual-dark-linux.png
    - e2e/visual/routes.spec.ts-snapshots/region/saalfelden-plate-1440-visual-dark-linux.png
    - e2e/visual/routes.spec.ts-snapshots/region/zermatt-end-1440-visual-dark-linux.png

key-decisions:
  - "The Play button's edge under the nav in saalfelden-plate-1440 moved 43 px with the narrower caption row; Tim accepted it as part of set 1"

patterns-established: []

requirements-completed: [VIDEO-04]

coverage:
  - id: D1
    description: "Baseline set 1 holds the header slot's picture change alone: 7 changed and 3 new region PNGs, byte-identical to the artifact of the one named baseline run"
    requirement: VIDEO-04
    verification:
      - kind: other
        ref: "22-03-PLAN Task 1, verify 1: exactly the declared set"
        status: pass
      - kind: other
        ref: "node scripts/ci/check-snapshot-commit.mjs --sha 41a6e9b --some --allow region: OK (10 changed)"
        status: pass
      - kind: other
        ref: "22-03-PLAN Task 3, verify 1: 73 committed, 73 in the artifact, 0 differ"
        status: pass
    human_judgment: false
  - id: D2
    description: "Visual Regression passes on the committed set in dark and light, including the three region tops at 1440 x 800"
    requirement: VIDEO-04
    verification:
      - kind: automated_ui
        ref: "full-suite.yml part=visual, run 52791210092 on 41a6e9b (146 passed)"
        status: pass
    human_judgment: false

duration: 27min
completed: 2026-12-30
status: complete
---

# Phase 22 Plan 03: Baseline Set 1, the Header Slot Summary

**The capped region header has its own baseline set: seven changed and three new PNGs, committed by Tim, equal to the CI artifact by hash and green in Visual Regression, dark and light.**

Baseline set 1: run 52788130243 on 77e33d75b4838f2a967628791d9cf55a9d0f14f8, 7 changed, 3 new

Client JS in CI after 22-02: 1,841,779 B, 7 B against 1,841,772 B

Visual proof 1: ci/22-03b run 52791210092, 41a6e9b124c71c9683efadc1182d8786a54da0f2, Visual Regression PASS

## Performance

- **Duration:** 27 min, including the wait for Tim's review
- **Started:** 2026-12-30T16:04:19Z
- **Completed:** 2026-12-30T16:31Z
- **Tasks:** 3
- **Files modified:** 10 PNGs, no code

## Accomplishments

- One baseline run produced exactly the declared set, before the mini plate changed any picture (D-23).
- Three new shots at 1440 x 800 show the header picture, its caption row and, on Saalfelden, the control complete on the first screen.
- Visual Regression passed on the committed set: 146 tests, 73 per scheme.

## The set

All files are under `e2e/visual/routes.spec.ts-snapshots/region/` with the suffix `-visual-dark-linux.png`.

| File | Change | Cause |
|------|--------|-------|
| `zermatt-top-1440`, `ortler-top-1440`, `saalfelden-top-1440` | changed | The box is about 1003 x 564 px instead of 1088 x 612 and centred. The caption row is equally wide. |
| `zermatt-plate-1440` | 544 px, largest solid block 1 x 1 | Contours and the edge of pin 3, redrawn at another offset |
| `ortler-plate-1440` | 839 px, block 2 x 2 | Contours, redrawn at another offset |
| `saalfelden-plate-1440` | 599 px, block 2 x 2 | 482 px are contours; 117 px are the moved button edge (below) |
| `zermatt-end-1440` | 51 px, block 2 x 2 | GitHub and Email icons in the footer |
| `zermatt-top-1440x800`, `ortler-top-1440x800`, `saalfelden-top-1440x800` | new | The box is about 825 x 464 px; picture and caption row are complete |

**The moved button edge.** In `saalfelden-plate-1440` the lower edge of the Play button shows under the nav (y 64 to 71). It moved 43 px to the left, because the caption row is narrower now. The counts are inside the edge-pixel limit, but this is a real move and not a redrawn line, so the plan's reason for that file did not cover it. It went to Tim as a question.

## Tim's review

The question: "Is the moved Play button edge in `saalfelden-plate-1440` fine as part of this set, and have you committed the pictures?"

Tim, 2026-12-30: "yes the moved button edge is fine, committed"

His commit is `41a6e9b124c71c9683efadc1182d8786a54da0f2`. The reply covers that button edge and the commit.

## Task Commits

1. **Task 1: push, green CI, baseline run, comparison by hash** - no commit needed
2. **Task 2: Tim commits the PNGs** - `41a6e9b` (test, Tim's own commit)
3. **Task 3: Visual Regression on the committed set** - no commit needed

The measured `commits: 2` also counts `23ed4e6`, the orchestrator's STATE.md note while the plan waited for Tim.

## Runs

Started by hand, both named in the plan. There was no repeat run and no extra run.

| Run | Workflow | Branch and SHA | Result |
|-----|----------|----------------|--------|
| 52788130243 | `visual-baselines.yml`, `update_mode=changed` | `ci/22-03`, 77e33d7 | success |
| 52791210092 | `full-suite.yml`, `part=visual` | `ci/22-03b`, 41a6e9b | success, 146 passed |

Started by the two pushes: CI 52787390540 on `ci/22-03` and CI 52791211668 on `ci/22-03b`, both success. Both branches were new and pushed without force.

## Verification

| Task | Check | Result |
|------|-------|--------|
| 1 | artifact against the declared set | exit 0; 73 in the artifact, 70 committed at 77e33d7, 7 changed, 3 new, "exactly the declared set" |
| 1 | CI and client JS on the same commit | exit 0; 24 files, 4,089 B left under the cap |
| 2 | `check-snapshot-commit.mjs` and the new Zermatt shot | exit 0; `snapshot-commit: OK (10 changed)` |
| 3 | Tim's commit against the artifact | exit 0; 73 committed, 73 in the artifact, 0 differ |
| 3 | `check-visual-run.mjs` on the newest `ci/22-03` branch | exit 0; `PASS`, job 163404646153 |

## Files Created/Modified

The ten PNGs above, by Tim's commit. Claude staged, copied and committed no PNG.

## Decisions Made

None beyond Tim's answer on the button edge.

## Deviations from Plan

None - plan executed as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 22-04 can start: the header slot's pictures are settled, so the next picture change belongs to the mini plate.
- The committed baselines are 73 per scheme, 27 of them under `region/`.
- `requirements-completed` repeats the plan's list as the template asks. VIDEO-04 stays open in REQUIREMENTS.md, because 22-13 declares it too.

---
*Phase: 22-region-page-refinements*
*Completed: 2026-12-30*

## Self-Check: PASSED

The ten PNGs and the commits are on the branch, the coverage block classifies without an error, and the ready-ids gate reports VIDEO-04 as blocked.
