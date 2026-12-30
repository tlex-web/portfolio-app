---
phase: 22-region-page-refinements
plan: 09
subsystem: testing
tags: [visual-baselines, playwright, ci, contact-sheet, region]

requires:
  - phase: 22-region-page-refinements
    provides: "22-08: the three declared zermatt-sheet shots; 22-07: the layout switch and the taller heading row; 22-05: baseline set 2 committed"
  - phase: 21-ci-pipeline
    provides: "full-suite.yml with part=visual, check-visual-run.mjs and check-snapshot-commit.mjs"
provides:
  - "Baseline set 3 (contact sheet): 3 new and 2 changed region PNGs, committed by Tim in 08a8d06"
  - "A green Visual Regression, dark and light, on that set"
  - "The client-JS figure from CI after 22-08: 1,841,867 B"
affects: [22-10, 22-11, 22-12, 22-13]

actuals:
  tokens: 32000
  basis: touched
  tasks: 3
  commits: 3
plan_head_before: 34b6830d4df2fa0c726d8a7bd09cc029f5cf3c69
plan_head_after: 8ef1c3f2b5fbead83a983af1094d9294c6637332

tech-stack:
  added: []
  patterns: []

key-files:
  created:
    - e2e/visual/routes.spec.ts-snapshots/region/zermatt-sheet-375-visual-dark-linux.png
    - e2e/visual/routes.spec.ts-snapshots/region/zermatt-sheet-768-visual-dark-linux.png
    - e2e/visual/routes.spec.ts-snapshots/region/zermatt-sheet-1440-visual-dark-linux.png
  modified:
    - e2e/visual/routes.spec.ts-snapshots/region/zermatt-mid-1440-visual-dark-linux.png
    - e2e/visual/routes.spec.ts-snapshots/region/zermatt-end-1440-visual-dark-linux.png

key-decisions: []

patterns-established: []

requirements-completed: [REGION-09]

coverage:
  - id: D1
    description: "Baseline set 3 holds the contact sheet's picture change alone: 3 new and 2 changed region PNGs, byte-identical to the artifact of the one named baseline run"
    requirement: REGION-09
    verification:
      - kind: other
        ref: "22-09-PLAN Task 1, verify 1: exactly the declared set"
        status: pass
      - kind: other
        ref: "node scripts/ci/check-snapshot-commit.mjs --sha 08a8d06 --some --allow region: OK (5 changed)"
        status: pass
      - kind: other
        ref: "22-09-PLAN Task 3, verify 1: 76 committed, 76 in the artifact, 0 differ"
        status: pass
    human_judgment: false
  - id: D2
    description: "Visual Regression passes on the committed set in dark and light"
    requirement: REGION-09
    verification:
      - kind: automated_ui
        ref: "full-suite.yml part=visual, run 52815967056 on 8ef1c3f (152 passed)"
        status: pass
    human_judgment: false

duration: 18min
completed: 2026-12-30
status: complete
---

# Phase 22 Plan 09: Baseline Set 3, the Contact Sheet Summary

**The contact sheet has its own baselines: three new Zermatt pictures and two changed by edge pixels, committed by Tim, equal to the CI artifact by hash and green in Visual Regression, dark and light.**

Baseline set 3: run 52814617495 on 34b6830d4df2fa0c726d8a7bd09cc029f5cf3c69, 2 changed, 3 new

Client JS in CI after 22-08: 1,841,867 B, 95 B against 1,841,772 B

Visual proof 3: ci/22-09b run 52815967056, 8ef1c3f2b5fbead83a983af1094d9294c6637332, Visual Regression PASS

## Performance

- **Duration:** 18 min, including the wait for Tim's review
- **Started:** 2026-12-30T18:32:15Z
- **Completed:** 2026-12-30T18:50Z
- **Tasks:** 3
- **Files modified:** 5 PNGs, no code

## Accomplishments

- One baseline run, after set 2 was committed, produced exactly the declared set (D-23).
- Visual Regression passed on the committed set: 152 tests, 76 per scheme.

## The set

All files are under `e2e/visual/routes.spec.ts-snapshots/region/` with the suffix `-visual-dark-linux.png`.

| File | Change | What it shows, or the cause |
|------|--------|-----------------------------|
| `zermatt-sheet-1440` | new | 3 columns, heading row on one line, Contact sheet chosen; photo 7 is cut by the window's lower edge |
| `zermatt-sheet-768` | new | 3 columns, the switch on the second line, all 7 photos |
| `zermatt-sheet-375` | new | 2 columns, photos 1 to 6; the captions of 5 and 6 are cut by the window's lower edge |
| `zermatt-mid-1440` | 305 pixels, largest solid block 1 x 1 | 303 of them along one line inside the photo, 2 in the sky; not visible by eye |
| `zermatt-end-1440` | 54 pixels, largest solid block 2 x 2 | the three footer icons; nothing moved |

The limit for the two changed files was 1,000 pixels and no solid block of 4 x 4. The other four pictures that were allowed to change (`zermatt-mid` and `zermatt-end` at 375 and 768 px) are byte-identical.

The probable cause of both changes is the taller heading row from 22-07: everything below it stands at another offset, so the browser draws it slightly differently. This is inferred and not proven.

## Tim's review

The question: "Have you committed the five pictures? And should I accept the extra announcement as a known limit (2) and add the small camera name fix (3)?" He was told that `zermatt-mid-1440` differs by 305 pixels along one line inside the photo and `zermatt-end-1440` by 54 pixels in the footer icons.

Tim, 2026-12-30: "committed, yes accept the announcement and fix the camera name"

His commit is `08a8d0623cfde24ca958f79b8436d64d22abc994`. For this plan the reply covers the commit. The other two answers belong to findings of 22-07 and are recorded in `deferred-items.md`: the announcement is a known limit (also WINDOWS.md entry 9, waived), and the camera name gets its own small change after this plan. It was not made here.

## Task Commits

1. **Task 1: push, green CI, baseline run, comparison by hash** - no commit needed
2. **Task 2: Tim commits the PNGs** - `08a8d06` (test, Tim's own commit)
3. **Task 3: Visual Regression on the committed set** - no commit needed

The measured `commits: 3` also counts two notes by the orchestrator: `6b577df` while the plan waited for Tim, and `8ef1c3f` with his decisions.

## Runs

Started by hand, both named in the plan. There was no repeat run and no extra run.

| Run | Workflow | Branch and SHA | Result |
|-----|----------|----------------|--------|
| 52814617495 | `visual-baselines.yml`, `update_mode=changed` | `ci/22-09`, 34b6830 | success |
| 52815967056 | `full-suite.yml`, `part=visual` | `ci/22-09b`, 8ef1c3f | success, 152 passed |

Started by the two pushes: CI 52813895835 on `ci/22-09` and CI 52815966556 on `ci/22-09b`, both success. Both branches were new and pushed without force. `gh run list` shows no other run on them.

## Verification

| Task | Check | Result |
|------|-------|--------|
| 1 | artifact against the declared set | exit 0; 76 in the artifact, 73 committed at 34b6830, 2 changed, 3 new, "exactly the declared set" |
| 1 | CI and client JS on the same commit | exit 0; 24 files, 4,001 B left under the cap |
| 2 | `check-snapshot-commit.mjs`, the sheet shot at 1440, no top or plate shot | exit 0; `snapshot-commit: OK (5 changed)` |
| 3 | Tim's commit against the artifact | exit 0; 76 committed, 76 in the artifact, 0 differ |
| 3 | `check-visual-run.mjs` on the newest `ci/22-09` branch | exit 0; `PASS`, job 163489352330 |

## Files Created/Modified

The five PNGs above, by Tim's commit. Claude staged, copied and committed no PNG.

## Decisions Made

None for this plan.

## Deviations from Plan

None - plan executed as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 22-10 and 22-11 can start. The filters show on no live page, so they must not change a picture.
- **The camera name fix can touch the baselines.** It changes Zermatt's sequence, which `zermatt-mid` and `zermatt-end` show. The text only overflows below 360 px and the narrowest shot is 375 px, so no picture should change, but this is not tested. The plan's statement that no later plan changes a picture was written before this fix was agreed. A changed picture stops and goes to Tim (D-24), and no run is named for the fix yet.
- The committed baselines are now 76 per scheme, 30 of them under `region/`.
- `requirements-completed` repeats the plan's list as the template asks. REGION-09 stays open in REQUIREMENTS.md, because 22-12 and 22-13 declare it too.

---
*Phase: 22-region-page-refinements*
*Completed: 2026-12-30*

## Self-Check: PASSED

The five PNGs and the commits are on the branch, the coverage block classifies without an error, and the ready-ids gate reports REGION-09 as blocked.
