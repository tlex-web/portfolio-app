---
phase: 22-region-page-refinements
plan: 08
subsystem: testing
tags: [playwright, lightbox, focus, contact-sheet, mini-plate, service-worker, axe, smoke, visual-baselines]

requires:
  - phase: 22-region-page-refinements
    provides: "22-01: restoreFocus by slug; 22-04: the mini plate and the 160 px rail column; 22-06: the contact sheet and its tiles; 22-07: the layout switch"
provides:
  - "The describe 'Contact sheet and lightbox' (4 rows) in e2e/photos-lightbox.spec.ts, one of them the 26th pinned smoke test"
  - "Six rows in the LBOX-08 matrix: two with the mini plate, three on the surface 'Zermatt sheet', one for a shown photo without a tile"
  - "The audited state 'Zermatt contact sheet' at 375, 768 and 1440 px"
  - "The offline row for a press on Contact sheet, saved and not saved"
  - "Three declared visual shots, region/zermatt-sheet-{375,768,1440}; their PNGs come in 22-09"
affects: [22-09, 22-10, 22-11, 22-12, 22-13]

actuals:
  tokens: 90000
  basis: touched
  tasks: 3
  commits: 4
plan_head_before: 6d9ccebd1591281c60ea93dc0ddcd2fdd7829311
plan_head_after: a856f8fe590ddefcfcd86b6f9d942ea362a892f7

tech-stack:
  added: []
  patterns:
    - "A focus row cancels mousedown and records document.activeElement at the click, so it proves its precondition in every engine"
    - "A per-frame sampler shows that body never has the focus after the dialog closed"

key-files:
  created: []
  modified:
    - e2e/photos-lightbox.spec.ts
    - scripts/guards/smoke-tests.json
    - lib/__tests__/proxy.test.ts
    - lib/__tests__/saved-pages.test.ts
    - e2e/audit.spec.ts
    - e2e/service-worker.spec.ts
    - e2e/visual/routes.spec.ts
    - e2e/visual/README.md

key-decisions:
  - "Both mini-plate rows start at the top of the page: from the page end the last figure stops under the nav, where the sticky column has already begun to leave"
  - "The sheet row at 375 px starts at the page end, so the sheet is tested at the nav's edge as well as at the window's lower edge"

patterns-established:
  - "A row of the LBOX-08 matrix sets plate: true to check the mini plate and the distance to its column"

requirements-completed: [REGION-08, REGION-09, PHOTO-09]

coverage:
  - id: D1
    description: "A tile opens the lightbox with the figure's morph, and Escape, Forward and Back return to ?layout=grid with seven tiles, the same scroll position and the focus on the shown photo's tile"
    requirement: REGION-09
    verification:
      - kind: e2e
        ref: "e2e/photos-lightbox.spec.ts, chromium and smoke, 'Contact sheet and lightbox' (5 runs of 4 rows)"
        status: pass
    human_judgment: false
  - id: D2
    description: "With the mini plate visible at 1440 x 800 and 1024 x 768, the restored focus and its ring are fully in view and end 20 px left of the rail column"
    requirement: REGION-08
    verification:
      - kind: e2e
        ref: "e2e/photos-lightbox.spec.ts, chromium, LBOX-08 rows 'Zermatt at 1440x800' and 'Zermatt at 1024x768'"
        status: pass
    human_judgment: false
  - id: D3
    description: "On the contact sheet focus comes back fully in view in three windows, and to the opened tile when the shown photo has none"
    requirement: PHOTO-09
    verification:
      - kind: e2e
        ref: "e2e/photos-lightbox.spec.ts, chromium, three 'Zermatt sheet' rows and 'step to a photo without a tile'"
        status: pass
    human_judgment: false
  - id: D4
    description: "?layout=grid is never redirected and adds no saved-page row; offline, a press opens the saved sheet or the offline page"
    requirement: REGION-09
    verification:
      - kind: unit
        ref: "lib/__tests__/proxy.test.ts and lib/__tests__/saved-pages.test.ts, the ?layout=grid rows"
        status: pass
      - kind: e2e
        ref: "e2e/service-worker.spec.ts, chromium, 'offline: a press on Contact sheet …'"
        status: pass
    human_judgment: false
  - id: D5
    description: "The contact sheet has no axe, layout-shift, link, image, CSP or console finding at 375, 768 and 1440 px"
    requirement: REGION-09
    verification:
      - kind: e2e
        ref: "e2e/audit.spec.ts, chromium, state 'Zermatt contact sheet'"
        status: pass
    human_judgment: false
  - id: D6
    description: "Three visual shots of the contact sheet are declared"
    requirement: REGION-09
    verification:
      - kind: other
        ref: "npx playwright test --project=visual-dark --list (Total: 76 tests)"
        status: pass
    human_judgment: true
    rationale: "The PNGs do not exist yet. 22-09 makes them, and Tim reviews and commits them."

duration: 18min
completed: 2026-12-30
status: complete
---

# Phase 22 Plan 08: Contact Sheet Proofs Summary

**The lightbox, the focus, the offline cache and the audit now have browser rows for the contact sheet and the mini plate. They found no defect in the site, so this plan changed tests only.**

Client JS after 22-08: 1,841,867 B, the same to the byte as after 22-07

## Performance

- **Duration:** 18 min
- **Started:** 2026-12-30T18:10:37Z
- **Completed:** 2026-12-30T18:29Z
- **Tasks:** 3
- **Files modified:** 8, all tests, the smoke list and a README

## Accomplishments

- A photo opened from a tile morphs like a figure and comes back to the sheet: same URL, same scroll position, focus on the tile of the photo shown. This also holds after browser Forward and Back (D-14, D-15).
- Restored focus is fully in view with its ring beside the mini plate, on the sheet in three windows, and when the photo shown has no tile (D-19).
- Offline, a press on Contact sheet opens the saved sheet. If only the plain page is saved, it opens the offline page and never the plain page under the sheet's URL.
- Every push now switches to the sheet, opens a photo, closes it and checks the focus.

`requirements-completed` repeats the plan's list as the template asks. All three stay open in REQUIREMENTS.md, because the ready-ids gate reports them as blocked by later plans.

## Task Commits

1. **Task 1: from tile to lightbox and back** - `78b414c` (test)
2. **Task 2: the focus matrix** - `ab13295` (test)
3. **Task 3: audit and offline** - `8fb62f0` (test), **the visual shots** - `a856f8f` (test)

## Verification

| Task | Check | Result |
|------|-------|--------|
| 1 | build, "Contact sheet and lightbox" in Chromium and smoke | exit 0, 5 passed |
| 1 | Jest and the count guard, 26 smoke keys, both `layout=grid` rows | exit 0; Jest 3,127 and e2e 958, together 4,085 (baseline 3,833) |
| 2 | build, "Focus on close stays in view" in Chromium | exit 0, 20 passed |
| 3 | visual listing and README | exit 0, `Total: 76 tests`, three sheet shots |
| 3 | build, budget, seven e2e groups in Chromium | exit 0; 1,841,867 B in 24 files, 4,001 B left; 534 passed, 0 flaky |
| 3 | lint, type check, all of Jest | exit 0; 139 suites, 3,127 passed; the one known lint warning |

The 534 are the 522 of 22-07 plus the 12 rows of this plan. The 25 old smoke keys are unchanged, `REGION_SHOTS` is unchanged, and no PNG was made in the repository or staged.

## Reveal deltas

| New row | Start | Scroll before and after | Delta |
|---------|-------|-------------------------|-------|
| Zermatt at 1440 x 800, mini plate | top | 0 to 5847 | +5847 px |
| Zermatt at 1024 x 768, mini plate | top | 0 to 5559 | +5559 px |
| Zermatt sheet at 1440 x 800 | top | 0 to 1758 | +1758 px |
| Zermatt sheet at 720 x 450 | top | 0 to 2715 | +2715 px |
| Zermatt sheet at 375 x 667 | page end | 3685 to 2864 | -821 px |
| Zermatt sheet at 1440 x 800, photo without a tile | first tile half below the edge | 1088 to 1208 | +120 px |

The ring ends 20 px left of the rail column in both mini-plate rows (1079 against 1099 px, and 802 against 822 px).

## Mutations

All rows test behaviour that already worked, so none was red at first. Each one was turned red by a scratch edit, and every edit was undone from git:

| Scratch edit | Red |
|--------------|-----|
| `legacyViewRedirect` also reads `layout`, on any path below /photos | both new proxy rows (and three old ones) |
| Saved pages accept `?layout=grid` | the new saved-pages row |
| `FigureTransition` shares no morph, and closing pushes the plain region URL | all four rows of "Contact sheet and lightbox" |
| A second element in the tile with the same transition name | the duplicate-name row and the morph row |
| **The old fallback: focus the element that was active at open time** | **the hidden-photo row alone; the other 19 pass** |
| The reveal ignores the ring (0 instead of 4 px) | all 12 Zermatt rows of the matrix, the six new ones among them |
| The rail column moved 48 px left, and no reveal for the opened tile | the two mini-plate rows and the hidden-photo row |
| The worker matches without the query (`ignoreSearch`) | the offline row: "Zermatt, Switzerland" where the offline page belongs |
| The switch without `replace` | the offline row, 3 history entries instead of 2 |
| Captions at 30 % opacity | the audited state, colour contrast |
| Sheet only from 8 photos on | the audited state, no tile |

GSD's RED classifier was not run: it has no adapter for these formats, and this run keeps temporary files out of the repository.

**A limit of the duplicate-name row.** If figures and tiles keep their names while a photo is open, that row stays green in a production build; the morph row turns red instead. The older row for the sequence works the same way.

## What the hidden-photo row proves

No live page has filters, so no real filtered sheet was opened in the lightbox. The row removes one tile's `data-photo-id`, which is what `restoreFocus` would miss under a filter. It cancels `mousedown` and checks that body has the focus at the click, so the old fallback should fail in every engine, not only in Safari.

## The three shots

`region/zermatt-sheet-*` scroll the photograph band to the nav's lower edge by measuring both, and check the result to within 1 px. I ran the same steps in a script outside the visual projects, twice per width: the pictures were equal byte for byte. By eye they show the switch with Contact sheet chosen, two, three and three columns, and uncropped tiles with their captions.

**Not run here:** Firefox and WebKit, whose builds for this Playwright version are not installed. The hidden-photo row is written for every engine but has only run in Chromium; the full suite in 22-12 is the first run in the others.

## Files Created/Modified

- `e2e/photos-lightbox.spec.ts` - the new describe and the six matrix rows; `morphPseudos` and the console listener moved to module scope, so both morph describes use them
- `scripts/guards/smoke-tests.json` - the 26th key
- `lib/__tests__/proxy.test.ts`, `lib/__tests__/saved-pages.test.ts` - the `?layout=grid` rows
- `e2e/audit.spec.ts` - the state "Zermatt contact sheet"
- `e2e/service-worker.spec.ts` - the offline press
- `e2e/visual/routes.spec.ts`, `e2e/visual/README.md` - the three shots, 30 region PNGs, 76 tests per scheme

## Decisions Made

- The 1024 x 768 mini-plate row first started at the page end. There the restored figure stops under the nav, and only a fifth of the plate is still in the window, because the sticky column ends with the last figure. That is how a sticky column works and covers nothing, so the row starts at the top instead.

## Deviations from Plan

None - plan executed as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 22-09 can start its baseline run. The commit body of `a856f8f` holds the expected list: 3 new, 6 that may change by edge pixels. This plan changes no page, so the pictures that change come from 22-07.
- Until those PNGs are committed, the three new shots fail in every `visual-*` run, because CI does not write a missing baseline.
- 22-10: the filters must hide a tile completely. The focus fallback is proven for a missing `data-photo-id`.
- 22-12: watch the hidden-photo row in Firefox and WebKit.
- 22-13: raise the test-count baseline there; it is still 3,833.

---
*Phase: 22-region-page-refinements*
*Completed: 2026-12-30*

## Self-Check: PASSED

The eight changed files and the four task commits are on the branch, the coverage block classifies without an error, and the ready-ids gate reports all three requirements as blocked.
