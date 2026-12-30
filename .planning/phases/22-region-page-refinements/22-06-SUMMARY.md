---
phase: 22-region-page-refinements
plan: 06
subsystem: ui
tags: [contact-sheet, search-params, whitelist, server-components, sizes, view-transitions, playwright]

requires:
  - phase: 22-region-page-refinements
    provides: "22-01: TRANSITION_SURFACES and restoreFocus by data-photo-id; 22-04: the mini plate and the 160 px rail column; 22-05: baseline sets 1 and 2 settled"
  - phase: 18-immersive-survey-layout
    provides: "SequenceFigure, FigureTransition, the map's badges and key rows, PhotoView.tile"
provides:
  - "lib/photos/region-layout.ts: SHEET_MIN_PHOTOS, offersSheet, parseLayout, regionLayoutHref, regionLayoutView, and the types RegionLayout, RegionParams, RegionLayoutView"
  - "components/photos/region/PhotoTile.tsx: one contact-sheet frame from plain props, hooks data-sheet-tile and data-tile-caption"
  - "RegionPhotographs({ name, views, state, rights, plate }) beside the registry wrapper RegionSequence({ id, params })"
  - "tileSizes(), SHEET_COLUMNS and SHEET_GAP_PX in lib/photos/image-sizes.ts"
  - "expectLanded(page, slug, measured, query) in e2e/photos-region.spec.ts, one landing check for figures and tiles"
affects: [22-07, 22-08, 22-10, 22-11, 22-13, 23]

actuals:
  tokens: 78000
  basis: touched
  tasks: 3
  commits: 3
plan_head_before: 40107bf3a3c21024183428243a5cfa63647b0ebb
plan_head_after: 2daa18e30d7458501473bb2fd08c3cc87f73f37a

tech-stack:
  added: []
  patterns:
    - "The page passes its raw query to one pure model; components read only the checked state object"
    - "A registry wrapper around a presentational component, so tests can hand in photos that do not exist"

key-files:
  created:
    - lib/photos/region-layout.ts
    - components/photos/region/PhotoTile.tsx
    - lib/__tests__/region-layout.test.ts
    - components/photos/region/__tests__/PhotoTile.test.tsx
  modified:
    - components/photos/region/RegionSequence.tsx
    - app/(site)/photos/regions/[region]/page.tsx
    - lib/photos/image-sizes.ts
    - lib/view-transition-names.ts
    - lib/__tests__/image-sizes.test.ts
    - lib/__tests__/client-graph.test.ts
    - e2e/photos-region.spec.ts

key-decisions:
  - "The tile's columns are a named constant (SHEET_COLUMNS) next to SHEET_GAP_PX, so tileSizes and the grid class are compared on both"
  - "Saalfelden's altitude labels do not fit a tile on a phone; the approved nowrap rule stays, and the question is in deferred-items.md"

patterns-established:
  - "expectLanded takes the element to measure, so a jump row for a new layout reuses the same check"

requirements-completed: [REGION-09]

coverage:
  - id: D1
    description: "/photos/regions/zermatt?layout=grid is a contact sheet of seven uncropped tiles in altitude order, in 2 columns at 375 px and 3 at 768 and 1440 px, with no rail and no mini plate"
    requirement: REGION-09
    verification:
      - kind: e2e
        ref: "e2e/photos-region.spec.ts, chromium, 'Region contact sheet' (?layout=grid row and three width rows)"
        status: pass
      - kind: unit
        ref: "components/photos/region/__tests__/PhotoTile.test.tsx and lib/__tests__/image-sizes.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "The threshold is 6 photos, and only the exact single value grid selects the sheet; every other query shows the plain sequence, its canonical link and nothing of the value"
    requirement: REGION-09
    verification:
      - kind: unit
        ref: "lib/__tests__/region-layout.test.ts (all rows)"
        status: pass
      - kind: e2e
        ref: "e2e/photos-region.spec.ts, chromium, the Ortler and Saalfelden rows and six odd-query rows"
        status: pass
    human_judgment: false
  - id: D3
    description: "Each tile's number is the big map's, its title and altitude are the sequence's, and every Zermatt caption fits its tile at 320 px with the altitude on one line"
    requirement: REGION-09
    verification:
      - kind: e2e
        ref: "e2e/photos-region.spec.ts, chromium, the caption row at 320 and the number row"
        status: pass
    human_judgment: false
  - id: D4
    description: "Key rows and badges of the big map jump to the tile, and a tile whose image fails keeps its frame, caption and link"
    requirement: REGION-09
    verification:
      - kind: e2e
        ref: "e2e/photos-region.spec.ts, chromium, two jump rows and the failed-image row"
        status: pass
    human_judgment: false
  - id: D5
    description: "The look of the contact sheet"
    requirement: REGION-09
    verification: []
    human_judgment: true
    rationale: "Its baseline shots come in 22-08, and Tim reviews and commits them."

duration: 24min
completed: 2026-12-30
status: complete
---

# Phase 22 Plan 06: Contact Sheet at ?layout=grid Summary

**`/photos/regions/zermatt?layout=grid` now shows the region as a server-rendered contact sheet of seven uncropped tiles, numbered like the pins on the map. The query goes through one whitelist, and the plain region pages kept their markup byte for byte.**

Client JS after 22-06: 1,841,792 B, the same to the byte as after 22-04

## Performance

- **Duration:** 24 min
- **Started:** 2026-12-30T17:18:22Z
- **Completed:** 2026-12-30T17:42Z
- **Tasks:** 3
- **Files modified:** 11

## Accomplishments

- The sheet has two columns below 768 px and three from there. Each photo keeps its own ratio, tiles hang from a common top edge, and the seventh starts at the left (D-11).
- The rule is one pure module: from 6 photos on, and only for the exact value `grid`. Ortler, Saalfelden and every other query show the sequence, with the plain canonical link (D-10, D-15).
- A tile shows number, title and altitude, for example "3 · Matterhorn from the Glacier Trail · 2,585 m". The number is the one on the big map (D-12).
- Map badges and key rows jump to the tiles. The sheet renders neither rail nor mini plate (D-14).

The switch that leads here comes in 22-07; until then only the URL does. `requirements-completed` repeats the plan's list as the template asks. REGION-09 stays open in REQUIREMENTS.md, because the ready-ids gate reports it as blocked by later plans.

## Task Commits

1. **Task 1: from the query string to seven tiles** - `a95cc54` (feat)
2. **Task 2: the model and the tile in Jest** - `43755e5` (test)
3. **Task 3: columns, captions, jumps and odd URLs in the browser** - `2daa18e` (test)

## Measured sizes

Chromium on the production build, Zermatt with `?layout=grid`:

| Window width | Columns | Tile width | UI-SPEC | Sheet height | UI-SPEC | Caption lines |
|--------------|---------|------------|---------|--------------|---------|---------------|
| 320 | 2 | 131.0 px | 131 | 693 px | about 695 | 3 |
| 375 | 2 | 158.5 px | 159 | 761 px | about 760 | 2 to 3 |
| 640 | 2 | 283.0 px | 283 | 990 px | about 990 | 1 to 2 |
| 768 | 3 | 220.7 px | 221 | 641 px | about 640 | 2 |
| 1024 | 3 | 300.7 px | 301 | 766 px | about 785 | 1 to 2 |
| 1440 | 3 | 346.7 px | 347 | 809 px | about 830 | 1 |

At 1024 and 1440 px the sheet is about 20 px lower than the UI-SPEC's figure, the height of one caption line. At 1440 every caption takes one line here, where the UI-SPEC says 1 to 2; the longest one has about 9 px to spare.

## Verification

| Task | Check | Result |
|------|-------|--------|
| 1 | build, budget, "contact sheet" in Chromium | 1,841,792 B in 24 files, 4,076 B left; 2 passed |
| 1 | the same command again after the commit (tracer gate) | exit 0, 2 passed |
| 1 | Jest: components/photos, registry, routes, client graph; type check | 19 suites, 468 passed; exit 0 |
| 1 | no import in `region-layout.ts`; the build log | none; `ƒ /photos/regions/[region]` |
| 2 | Jest: the two new files, image-sizes, client-graph; the three `git grep` checks | 98 passed; exit 0 |
| 3 | build, budget, seven e2e groups in Chromium | first run failed on one new row (see "Issues Encountered"); after the fix 505 passed, 0 flaky, 1,841,792 B |
| 3 | lint, type check, all of Jest | exit 0; 138 suites, 3,114 passed; the one known lint warning |

**Markup of the plain pages.** The `<main>` of all three region pages, fetched from the build before this plan and from the new one, is identical. So are Ortler and Saalfelden with `?layout=grid`, and Zermatt with a script element in the query. In that last answer the value occurs only URL-encoded, in Next's own flight data.

**RED before GREEN:**

- Task 1, on the old build: the sheet row failed with `Expected: 7`, `Received: 0` on `li[data-sheet-tile]`. The plain-page row passed, as it should.
- The Jest rows of task 2 were written before the code and run against stubs: 49 failed on their assertions, 49 passed (the older rows of the two extended files among them).
- Task 3 adds tests to code that already met them, so mutations stand in for its RED.
- GSD's RED classifier was not run: it has no adapter for these formats, and this run keeps temporary files out of the repository.

**Mutations, all undone from git:**

| Scratch edit | Red |
|--------------|-----|
| `SHEET_MIN_PHOTOS` = 7 | 5 rows of `region-layout.test.ts` |
| `SHEET_MIN_PHOTOS` = 5 | 4 rows of `region-layout.test.ts` |
| `RegionRail.tsx` imports a value from the layout model | `client-graph.test.ts`, with `RegionRail.tsx -> lib/photos/region-layout.ts` |
| One build with wrong numbers, square frames, titles that do not wrap, no `:target` colour, a threshold of 2 and the raw query printed | all 16 rows of task 3 |
| One build with two columns at every width and tiles hung from the bottom | the three width rows, on column count and reading order |

**Looked at by eye** (screenshots outside the repository) at 320, 768 and 1440 px: the frames read as one calm group, and the lower panorama sits at the top edge of its row.

**Not run here:** Firefox and WebKit, whose builds for this Playwright version are not installed. The full suite covers them.

## Files Created/Modified

- `lib/photos/region-layout.ts` - threshold, whitelist, hrefs and the one state object; no import
- `components/photos/region/PhotoTile.tsx` - the tile, a Server Component
- `components/photos/region/RegionSequence.tsx` - the registry wrapper and `RegionPhotographs`
- `app/(site)/photos/regions/[region]/page.tsx` - passes the awaited query on
- `lib/photos/image-sizes.ts` - `tileSizes()` and its two constants
- `lib/view-transition-names.ts` - the tile's row
- Tests: `region-layout.test.ts`, `PhotoTile.test.tsx` (new), `image-sizes.test.ts`, `client-graph.test.ts`, `photos-region.spec.ts`

## Decisions Made

- `SHEET_COLUMNS` is exported beside `SHEET_GAP_PX`. The plan asks for a check of the columns against the constants `tileSizes` uses, and that needs a constant.
- `PhotoTile.test.tsx` also renders the sheet through `RegionSequence`: number per place, no rail hooks, and the same markup as the plain page for the two small regions.

## Deviations from Plan

One check covers less than the plan's Jest and browser rows might suggest, see the first point of "Issues Encountered". Otherwise the plan was executed as written. The Jest rows were written before task 1's code but are in task 2's commit, where the plan lists those files.

## Issues Encountered

**1. Saalfelden's altitude labels are too wide for a tile on a phone (open).** The plan and the UI-SPEC name `ground 880 m` as the longest ground form. Both Saalfelden photos also have an approximate position, so their live labels are `ground 820 m approx.` and `ground 880 m approx.`. Each needs 168 px, and a tile has 131 px at 320 and 159 px at 375.

- No page shows this today: Saalfelden has 2 photos and no sheet. Zermatt's labels all fit.
- The altitude's nowrap rule is an approved line of the UI-SPEC, so I did not change it. The question is in `deferred-items.md`, and the live-regions row in `region-layout.test.ts` turns red before a sheet could show it.
- The 320 px row tests every Zermatt caption as it is, and the other regions' texts with the ground altitudes in the UI-SPEC's form, without ` approx.`.

**2. The first full run of task 3 had one red row.** It came from the row's own check for ground labels, which looked for a plain space where the label has a no-break space. Looking into it showed that both labels end in `approx.`, not only one. The row was corrected before the commit, and the whole command was run again.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 22-07: `state` already holds `offersSheet`, `sequenceHref` and `sheetHref`. The heading row is unchanged. Without the `share` change in `FigureTransition`, a soft navigation between the layouts would morph the photos.
- 22-08: the sheet has no `data-rail-current`, so a shot or test must wait on `li[data-sheet-tile]`. The `<ol>` has the same name in both layouts.
- 22-10: `RegionPhotographs` numbers tiles by their place in `views`, so filtered tiles must still map over the whole list. `regionLayoutView` takes `photos` with a slug and returns one object, ready to grow.
- Phase 23: `PhotoTile` renders an `li` with `id="photo-{slug}"` and mounts the photo's transition name. Beside a region page both would be there twice, so the lightbox index needs a variant without them.

---
*Phase: 22-region-page-refinements*
*Completed: 2026-12-30*

## Self-Check: PASSED

The four created files and the three task commits are on the branch, the coverage block classifies without an error, and the ready-ids gate reports REGION-09 as blocked.
