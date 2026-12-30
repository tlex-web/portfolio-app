---
phase: 22-region-page-refinements
plan: 04
subsystem: ui
tags: [mini-plate, altimeter-rail, server-components, generated-css, sizes, playwright, reduced-motion]

requires:
  - phase: 22-region-page-refinements
    provides: "22-01: room in the client-JS cap; 22-03: baseline set 1 committed, so later picture changes belong to this plan"
  - phase: 18-immersive-survey-layout
    provides: "the altimeter rail with data-rail-current, plateGroups and regionPlateSheet"
provides:
  - "components/photos/region/MiniPlate.tsx (default export, miniPlateCss) with the hooks data-mini-plate, data-mini-spot, data-mini-current"
  - "miniPlateMinRem(n) in lib/photos/region-rail.ts"
  - "RegionRail takes children and renders them above its head label"
  - "RAIL_COLUMN_PX = 160; the photo column is at most 904 px"
  - "The describes 'Region mini plate' (13 rows) and 'Region mini plate without JavaScript' (3 rows) in e2e/photos-region.spec.ts"
affects: [22-05, 22-06, 22-07, 22-08, 22-13, 24]

actuals:
  tokens: 71000
  basis: touched
  tasks: 3
  commits: 4
plan_head_before: 27d127c19742002c03845a7dd280c6e665024b27
plan_head_after: 3b4d841e78d85366b0b8d1e4407be12a3386b404

tech-stack:
  added: []
  patterns:
    - "Server-rendered children of a client island, lit by generated CSS that reads an attribute the island writes on an ancestor"
    - "A media query built from a pure function that Jest checks, so the number exists once"

key-files:
  created:
    - components/photos/region/MiniPlate.tsx
    - components/photos/region/__tests__/MiniPlate.test.tsx
  modified:
    - components/photos/region/RegionRail.tsx
    - components/photos/region/RegionSequence.tsx
    - lib/photos/region-rail.ts
    - lib/photos/image-sizes.ts
    - lib/__tests__/image-sizes.test.ts
    - lib/__tests__/region-rail.test.ts
    - components/photos/__tests__/sequence-figure.test.tsx
    - e2e/photos-region.spec.ts

key-decisions:
  - "The stacking row hit-tests what a visitor sees at each spot and leaves transparent marks out, because every spot's own current mark also lies there at opacity 0"

patterns-established:
  - "A spec that needs pixels decodes the screenshot with a canvas in the page; sharp is allowed in scripts/** only"

requirements-completed: [REGION-08]

coverage:
  - id: D1
    description: "On every photo of all three regions at 1440 x 800, exactly one spot is lit, it holds the photo named by data-rail-current, and the rail's current tick carries that photo's altitude"
    requirement: REGION-08
    verification:
      - kind: e2e
        ref: "e2e/photos-region.spec.ts, chromium, 'Region mini plate' (3 region rows)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The map stands on top of the rail in one sticky 160 px column from 640 px of window height, is gone at 639, and never comes closer than 20 px to a figure's focus ring"
    requirement: REGION-08
    verification:
      - kind: e2e
        ref: "e2e/photos-region.spec.ts, chromium: the 640 and 639 rows and four ring rows"
        status: pass
      - kind: unit
        ref: "lib/__tests__/region-rail.test.ts, miniPlateMinRem for 1 to 16 photos"
        status: pass
    human_judgment: false
  - id: D3
    description: "The marks are true to the data: one per spot, dashed only when every photo at it is approximate, at least 8 px inside the plate, nothing focusable, a stylesheet of integers and fixed selectors"
    requirement: REGION-08
    verification:
      - kind: unit
        ref: "components/photos/region/__tests__/MiniPlate.test.tsx (all rows)"
        status: pass
    human_judgment: false
  - id: D4
    description: "The switch is an opacity fade over 0.25s, instant under reduced motion; the lit mark covers a near neighbour; the map works without its contour file and shows photo 1 without JavaScript"
    requirement: REGION-08
    verification:
      - kind: e2e
        ref: "e2e/photos-region.spec.ts, chromium: the fade, Saalfelden, aborted-contour, 375 and no-JavaScript rows"
        status: pass
    human_judgment: false
  - id: D5
    description: "The look of the plate and the narrower photos in the region baselines"
    requirement: REGION-08
    verification: []
    human_judgment: true
    rationale: "The PNGs follow in 22-05, and Tim reviews and commits them."

duration: 18min
completed: 2026-12-30
status: complete
---

# Phase 22 Plan 04: Mini Plate on the Altimeter Rail Summary

**A 160 px contour map now stands on top of the altimeter rail and lights the spot of the current photo. It is server HTML that generated CSS lights from the rail's own `data-rail-current`, so map and rail cannot disagree.**

Client JS after 22-04: 1,841,792 B, 13 B against 22-01

## Performance

- **Duration:** 18 min
- **Started:** 2026-12-30T16:32:11Z
- **Completed:** 2026-12-30T16:50Z
- **Tasks:** 3
- **Files modified:** 10

## Accomplishments

- From 768 px of width a map with the region's contours and one mark per photo spot stands above the rail, in the same sticky box (D-04, D-05). The current spot is twice as large and in the accent colour.
- Map and rail name the same photo on all 11 photos of the three regions. There is no second observer, no scroll listener and no client state for the map (D-09).
- In windows lower than 640 px the map gives way and the rail has the whole column (D-08). A region with 14 to 16 photos would need 720 px.
- The rail column is 160 px wide, so a photo is at most 904 px wide (was 968), and 526 px at a 768 px window (was 590).

`requirements-completed` repeats the plan's list as the template asks. REGION-08 stays open in REQUIREMENTS.md: the ready-ids gate reports it as blocked by later plans.

## Task Commits

1. **Task 1: the rail column grows to 160 px** - `908a613` (feat)
2. **Task 2: the mini plate** - `a79f1fc` (feat)
3. **Task 3: low windows, near spots, reduced motion, failed file** - `aee532c` (test), then `3b4d841` (fix, see "Deviations")

## Verification

| Task | Check | Result |
|------|-------|--------|
| 1 | Jest: image-sizes and components/photos; the constant and the grid class | 15 suites, 323 passed; both present |
| 2 | build, budget, "mini plate" in Chromium | 1,841,792 B in 24 files, 4,076 B left; 3 passed |
| 2 | Jest: components/photos/region, client graph; type check | 6 suites, 127 passed; exit 0 |
| 2 | the browser command again after the commit (tracer gate) | exit 0, 3 passed |
| 3 | Jest: MiniPlate, region-rail | 76 passed |
| 3 | build, budget, seven e2e groups in Chromium, on the final code | 1,841,792 B; 487 passed, 0 flaky |
| 3 | lint, type check, all of Jest | first run: **lint failed** (below); after the fix exit 0, 136 suites, 3,055 passed |

Lint still prints its one known warning in `LightboxDialog.tsx`.

The 13 B are the `children` slot, the figure RESEARCH measured. The unused export `miniPlateMinRem` costs nothing, which answers X3.

**RED before GREEN:**

- Task 1: 9 Jest rows failed, for example `Expected: 160, Received: 96` and `Expected: 904, Received: 968`. On the old build the browser row failed with `Expected: 160, Received: 96`.
- Task 2: against a stub and the old build the three browser rows failed with "every photo has exactly one spot", expected `[1, 2]`, received `[]`. With the stub, 59 Jest rows for the plate, its stylesheet and the height function failed on their assertions.
- Task 3 adds tests to code that already met them, so a mutation stands in for its RED.
- GSD's RED classifier was not run: it has no adapter for Jest's format, and this run keeps temporary files out of the repository.

**Mutation, undone:** in a scratch edit `z-10` and the reduced-motion classes were removed from the current mark. The stacking row turned red (photo 1's mark was on top at neither spot) and so did the fade row (`opacity 0.25s` under reduced motion); the other 14 passed. `MiniPlate.tsx` was restored from git and the rows passed on a fresh build.

**Looked at by eye** (screenshots outside the repository): all three regions at 1440 x 800 and Zermatt at 768 x 1024. The four dashes and the centre disc of an approximate spot are clear, and Zermatt's photos 1 and 2 stay apart.

**Spots on the 160 px plate:** the one nearest an edge is Ortler's photo 2, 24.5 px from the right.

**Not run here:** Firefox and WebKit. Their builds for this Playwright version are not installed on this machine, so the attempt ended at the browser launch. The full suite covers them.

## Which pictures change

Measured on the final build for every region shot, by where the sequence grid lies in the window:

- **In view:** only `zermatt-mid` and `zermatt-end`, at 375, 768 and 1440. At 375 the column is hidden and neither the figure width nor `sizes` changes.
- **Out of view:** every top, plate and 1440 x 800 shot. The nearest is `plate-1440`, where the grid starts 149 px below the window's edge. Everything above the grid is unchanged.
- **Lightbox shots:** opened from the Zermatt page, but the dialog covers it and `stageSizes` is unchanged.

So no picture outside 22-05's declared list should change. This is geometry, not a pixel comparison; the baseline run decides.

## Files Created/Modified

- `components/photos/region/MiniPlate.tsx` - the plate, its marks and its generated stylesheet; no `'use client'`
- `components/photos/region/RegionRail.tsx` - the `children` slot; imports neither MiniPlate nor plate-layout.ts
- `components/photos/region/RegionSequence.tsx` - the 10rem column and the plate as the rail's child
- `lib/photos/region-rail.ts` - `miniPlateMinRem`
- `lib/photos/image-sizes.ts` - 160 px column, 904 px photo column
- Tests: `MiniPlate.test.tsx` (new), `region-rail.test.ts`, `image-sizes.test.ts`, `sequence-figure.test.tsx`, `photos-region.spec.ts`

## Decisions Made

- `sequence-figure.test.tsx` has one more row: at 1440 x 900 a 3:2 figure meets the 904 px column. The plan's behaviour names it, and the rewritten row now stands at 840 px.
- The aborted-contour row has a control: after a reload with the file allowed, the same corner of the plate holds contour lines.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The first Task 3 commit did not pass lint**
- **Found during:** Task 3
- **Issue:** `aee532c` imported `sharp` into the spec to read pixels. Lint forbids that outside `scripts/**` (DATA-01). I committed before reading the lint result, so that one commit is red under lint. Nothing has been pushed yet, so CI only sees the fixed code.
- **Fix:** the row decodes the screenshot with a canvas in the page. The lint rule is untouched.
- **Files modified:** `e2e/photos-region.spec.ts`
- **Verification:** lint, type check, Jest and the whole Chromium command passed on the final code.
- **Committed in:** `3b4d841`

---

**Total deviations:** 1 auto-fixed (Rule 1)
**Impact on plan:** one extra commit; no change to the site. Tests and code of Tasks 1 and 2 share a commit each, because the plan gives one subject per task; the Jest rows written before Task 2's code are in Task 3's commit, where the plan lists those files.

## Issues Encountered

None beyond the lint failure.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 22-05 can start. Expect `region/zermatt-mid` and `region/zermatt-end` at 768 and 1440 px, and photo 4's spot lit as a dashed ring with a centre disc in the mid shots.
- 22-05's precondition finds `aee532c` by its subject; the code to push is `3b4d841` or later.
- 22-06 and 22-07: the contact sheet renders neither rail nor plate. A sheet must not carry `data-mini-*` or `data-rail-current`.
- 22-08 adds the two LBOX-08 rows with the plate visible. `MINI`, `miniSpots` and `expectLit` in `photos-region.spec.ts` read the lit spot.

---
*Phase: 22-region-page-refinements*
*Completed: 2026-12-30*

## Self-Check: PASSED

Both created files and the four commits are on the branch, the coverage block classifies without an error, and the ready-ids gate reports REGION-08 as blocked.
