---
phase: 22-region-page-refinements
plan: 02
subsystem: ui
tags: [responsive, header-slot, sizes, srcset, playwright, visual-baselines, tailwind]

requires:
  - phase: 22-region-page-refinements
    provides: "22-01: the client-JS cap with room for the phase, and the figure of 1,841,779 B"
  - phase: 19-drone-loops
    provides: "the drone loop in the header slot, its 44 px button and the caption row"
provides:
  - "One width class on the wrapper of both header kinds: 17rem reserve, 24rem floor, centred from 640 px"
  - "HEADER_SLOT_RESERVE_PX (272) and HEADER_SLOT_MIN_PX (384) in lib/photos/image-sizes.ts; headerSlotSizes with the same cap"
  - "23 browser rows in the describe 'Region header on the first screen'"
  - "Three visual shots without a PNG yet: region/{zermatt,ortler,saalfelden}-top-1440x800"
affects: [22-03, 22-04, 22-05, 22-08, 22-13, 25]

actuals:
  tokens: 76000
  basis: touched
  tasks: 3
  commits: 3
plan_head_before: c4278e9113d162b4aa74ecefb8cfbf1b3dba5fd9
plan_head_after: 6696ac1fa4005ba1b0afe3d9e92ce1edecd82519

tech-stack:
  added: []
  patterns:
    - "A height cap lives in one class on a server wrapper; the sizes string repeats it from two named constants, and a source scan compares them"
    - "Layout rows compute the expected width from the window with their own numbers, never from the source's constants"

key-files:
  created: []
  modified:
    - components/photos/region/HeaderSlot.tsx
    - lib/photos/image-sizes.ts
    - components/photos/region/__tests__/HeaderSlot.test.tsx
    - lib/__tests__/image-sizes.test.ts
    - e2e/photos-region.spec.ts
    - e2e/visual/routes.spec.ts
    - e2e/visual/README.md

key-decisions:
  - "The low-window rows also resolve the sizes attribute in the browser and compare it with the drawn width, for the 16:9, the 3:2 and the portrait cover"
  - "The new shots have a list and a loop of their own; REGION_SHOTS and HEIGHT are unchanged"

patterns-established:
  - "headerSlotGeometry(page) in e2e/photos-region.spec.ts reads nav, column, box and caption row in one go"

requirements-completed: [VIDEO-04]

coverage:
  - id: D1
    description: "On low windows from 552 px high the header picture or loop, its caption row and the loop's button with its ring are whole on the first screen of all three regions, centred and equally wide"
    requirement: VIDEO-04
    verification:
      - kind: e2e
        ref: "e2e/photos-region.spec.ts, chromium, -g 'first screen' (23 passed; 15 of them low windows)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Below 552 px the box stops at 384 x 216 px and one scroll shows it with its caption row; the caption fits in at most two lines"
    requirement: VIDEO-04
    verification:
      - kind: e2e
        ref: "e2e/photos-region.spec.ts, chromium, the 720 x 450 and 844 x 390 rows (6 passed)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The sizes attribute follows the new width and cannot drift from the class; the page loads with a layout shift of 0"
    requirement: VIDEO-04
    verification:
      - kind: unit
        ref: "lib/__tests__/image-sizes.test.ts and components/photos/region/__tests__/HeaderSlot.test.tsx (with DroneLoop.test.tsx: 70 passed)"
        status: pass
      - kind: e2e
        ref: "e2e/photos-region.spec.ts, chromium, the low-window rows and the layout-shift row at 1440 x 800"
        status: pass
    human_judgment: false
  - id: D4
    description: "Three region top shots at 1440 x 800 are declared for the baseline run"
    requirement: VIDEO-04
    verification:
      - kind: other
        ref: "npx playwright test --project=visual-dark --list (Total: 73 tests)"
        status: pass
    human_judgment: true
    rationale: "The PNGs do not exist yet. 22-03 makes them, and Tim reviews and commits them."

duration: 13min
completed: 2026-12-30
status: complete
---

# Phase 22 Plan 02: Region Header on the First Screen Summary

**On low windows from 552 px high, the region header's picture or drone loop now shrinks with the window height, so it, its caption and the Pause button are whole on the first screen; `sizes` carries the same cap.**

Client JS after 22-02: 1,841,779 B, the same to the byte as after 22-01

## Performance

- **Duration:** 13 min
- **Started:** 2026-12-30T15:48:29Z
- **Completed:** 2026-12-30T16:01:00Z
- **Tasks:** 3
- **Files modified:** 7

## Accomplishments

- At 1440 x 800 the caption row with the control ends at y = 785 on Zermatt, Ortler and Saalfelden. It ended at 933 before, out of sight. Picture and row share one width, centred in the page column (D-01, D-02).
- Below 640 px, and from 948 px of window height at 1440 px wide, the page looks as before (D-03).
- In windows lower than 552 px the box stops at 384 x 216 px, and one scroll shows it with its row.
- `headerSlotSizes` follows the new width from two named constants. A test compares both with the class.
- Three visual shots at 1440 x 800 are declared; their PNGs come in 22-03.

`requirements-completed` repeats the plan's list as the template asks. VIDEO-04 stays open in REQUIREMENTS.md, because 22-03 and 22-13 declare it too and the ready-ids gate reports it as blocked.

## Task Commits

1. **Task 1: the capped width and its sizes string** - `e86e49c` (feat)
2. **Task 2: the low windows, the floor, the button and the layout shift** - `d81ba4b` (test)
3. **Task 3: the 1440 x 800 shots and the README** - `6696ac1` (test)

## Measured sizes

Chromium on the production build, scroll 0. All three regions gave the same figures in every row of this table except the last.

| Window | Box, measured | Box, UI-SPEC | Row bottom | Air | Air, UI-SPEC |
|--------|---------------|--------------|------------|-----|--------------|
| 1440 x 720 | 682.7 x 384.0 | 683 x 384 | 705.0 | 15.0 | 15 |
| 1440 x 768 | 768 x 432 | 768 x 432 | 753 | 15 | 15 |
| 1440 x 800 | 824.9 x 464.0 | 825 x 464 | 785.0 | 15.0 | 15 |
| 1440 x 900 | 1002.7 x 564.0 | 1003 x 564 | 885.0 | 15.0 | 15 |
| 1440 x 948 | 1088 x 612 | 1088 x 612 | 933 | 15 | at least 15 |
| 1280 x 720 | 682.7 x 384.0 | 683 x 384 | 705.0 | 15.0 | 15 |
| 1024 x 768 | 768 x 432 | 768 x 432 | 753 | 15 | 15 |
| 1366 x 641 | 542.2 x 305.0 | 542 x 305 | 626.0 | 15.0 | 15 |
| 1440 x 552 | 384 x 216 | 384 x 216 | 537 | 15 | 15 |
| 768 x 1024 | 710 x 399.4 | 710 x 399 | 720.4 | 303.6 | 304 |
| 720 x 450 and 844 x 390 | 384 x 216 | floor | 537 | below the fold | below the fold |
| 375 x 812 (Zermatt / Ortler / Saalfelden) | full-bleed, 205.3 high | full-bleed, 205 high | 650.3 / 586.3 / 630.3 | 161.7 / 225.7 / 181.7 | 162 / 226 / 182 |

No difference is over 1 px. The known Zermatt exception showed at 640 px of width, where the band is 60 px taller. At 645 and 646 px it no longer did in this browser.

## Verification

| Task | Check | Result |
|------|-------|--------|
| 1 | Jest: image-sizes, HeaderSlot, DroneLoop; the constant in the parity test | 70 passed; present |
| 1 | build, budget, "first screen" in Chromium | 1,841,779 B in 24 files, 4,089 B left; 3 passed |
| 1 | the same command again after the commit (tracer gate) | exit 0, 3 passed |
| 2 | build, "first screen" in Chromium | 23 passed |
| 3 | visual listing and README | `Total: 73 tests`, three 1440x800 shots, README says 73 |
| 3 | build, budget, seven e2e groups in Chromium | 1,841,779 B; 471 passed, 0 flaky |
| 3 | lint, type check, all of Jest | exit 0; 135 suites, 2,995 passed |

**RED before GREEN (task 1).** The tests were written first and run against the old page, on the build of 22-01:

- The three 1440 x 800 rows failed on the planned assertion: the caption row's bottom edge plus 4 px was 937, against a window of 800. So the measured bottom edge was **933** on all three regions.
- 11 Jest rows failed as well: the four `sizes` strings, the constants, the class scan and the wrapper of both header kinds.
- These are assertion failures read from the runners' own output. GSD's RED classifier was not run: it only reads a record inside the repository, and this run keeps temporary files out of it.

Task 2 adds tests only. The code of task 1 already met them, so a mutation stands in for its RED.

**Mutation, undone:** with the reserve at 15rem in the class and 240 px in the constant, all 15 low-window rows failed (820.98 against 800 at 1440 x 800, for example) and the other 8 passed. Both files were restored from git, and the 23 rows passed on a fresh build.

**Looked at by eye** (screenshots outside the repository): at 1440 x 800 Saalfelden's whole film frame is visible with the button at its corner, and Ortler's portrait cover is whole between its black sides.

**Failed picture:** with every image request blocked, the box stayed 825 x 464 px in gallery black with an empty alt text, and the caption row stayed at 785. This was a one-off check on Zermatt and Saalfelden, not a test.

`DroneLoop.tsx` and `RegionSequence.tsx` are unchanged, `REGION_SHOTS` is unchanged, and no PNG was made or staged.

## Files Created/Modified

- `components/photos/region/HeaderSlot.tsx` - one class constant on both wrappers
- `lib/photos/image-sizes.ts` - the two constants and the cap in `headerSlotSizes`
- `lib/__tests__/image-sizes.test.ts` - the capped strings and the class scan
- `components/photos/region/__tests__/HeaderSlot.test.tsx` - the new wrapper, and one row per region that box and row share it
- `e2e/photos-region.spec.ts` - the describe "Region header on the first screen"
- `e2e/visual/routes.spec.ts` - `TOP_800` and its loop
- `e2e/visual/README.md` - 27 region PNGs, 73 tests per scheme

## Decisions Made

- The low-window rows also resolve `sizes` in the browser and compare it with the drawn width. The plan's truths ask for that match on all three cover shapes, and the candidate check alone would accept a `sizes` value that is somewhat too large.
- The rows of task 1 became part of the window list of task 2 with the same titles, so no row was dropped.

## Deviations from Plan

None - plan executed as written. Tests and code of task 1 share one commit, because the plan gives one commit subject per task.

## Issues Encountered

Lint reports one warning, `react-hooks/exhaustive-deps` on `openedSlug.current` in `LightboxDialog.tsx`. It comes from 22-01, does not fail lint and is outside this plan. It is recorded in `deferred-items.md`.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 22-03 can start its baseline run. The commit body of `6696ac1` holds the expected list: 3 new, 3 changed (`*-top-1440`), 4 with edge pixels only (`*-plate-1440` of all three regions and `zermatt-end-1440`).
- Until those PNGs are committed, the three new shots fail in every `visual-*` run, because CI does not write a missing baseline.
- 22-08 adds three sheet shots: the README's 73 becomes 76 and its 27 becomes 30.
- A region heading that needs a second line from 646 px of width would push the caption row out; the low-window rows turn red then.

---
*Phase: 22-region-page-refinements*
*Completed: 2026-12-30*

## Self-Check: PASSED

The seven changed files and the three task commits are on the branch, and the coverage block classifies without an error.
