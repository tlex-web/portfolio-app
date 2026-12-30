---
phase: 22-region-page-refinements
plan: 10
subsystem: ui
tags: [filters, contact-sheet, search-params, whitelist, server-components, empty-state, focus, fixtures]

requires:
  - phase: 22-region-page-refinements
    provides: "22-06: regionLayoutView, PhotoTile and RegionPhotographs from plain props; 22-07: SegmentLink, SEGMENT_TRACK, CountLine and LAYOUT_SWITCH"
provides:
  - "lib/photos/region-layout.ts: FILTER_MIN_PHOTOS, FILTER_MIN_VALUES, FILTER_MIN_PER_VALUE, SEASONS, SEASON_LABELS, filterShows, parseFilter; regionLayoutHref takes year and season; regionLayoutView returns filters, shown, total and chosen"
  - "regionPhotoTags(id) in lib/regions.ts: slug, year and season per photo, in view order"
  - "components/photos/region/SheetFilters.tsx: the Year and Season groups (hook data-sheet-filters) and EmptySheet"
  - "SegmentLink's disabled prop and SEGMENT_DISABLED; shownCountLabel(shown, total) in RegionSequence.tsx"
  - "e2e/helpers/region-injection.ts: injectedPhotos() and injectedProps(url), nine made-up photos for Jest and Playwright"
affects: [22-11, 22-12, 22-13]

actuals:
  tokens: 69000
  basis: touched
  tasks: 3
  commits: 3
plan_head_before: 67a688398e7fcc076c441c4185dfe72048d423b4
plan_head_after: 515840ef9cec37869107a068351a0243719a4e55

tech-stack:
  added: []
  patterns:
    - "A test builds a component's props from a URL (injectedProps), so a Jest row reads like a page visit"
    - "next/link is wrapped in a mock that records props and still renders the real link"

key-files:
  created:
    - components/photos/region/SheetFilters.tsx
    - components/photos/region/__tests__/SheetFilters.test.tsx
    - e2e/helpers/region-injection.ts
  modified:
    - lib/photos/region-layout.ts
    - lib/regions.ts
    - components/photos/region/RegionSequence.tsx
    - components/photos/region/SegmentLink.tsx
    - components/photos/region/__tests__/SequenceFigure.test.tsx
    - lib/__tests__/region-layout.test.ts
    - lib/__tests__/regions.test.ts

key-decisions:
  - "The made-up photos are titled 'Made-up photo 1' to 'Made-up photo 9', so every tile and link has its own name and nobody can take them for real ones"

patterns-established:
  - "The rule is tested on plain lists of values, so each of its three numbers is tested alone"

requirements-completed: [PHOTO-09]

coverage:
  - id: D1
    description: "A year or season filter exists from 8 photos on, and only when two of its values have 2 or more photos; each filter is judged on its own and on the whole region"
    requirement: PHOTO-09
    verification:
      - kind: unit
        ref: "lib/__tests__/region-layout.test.ts, 'filterShows (D-16 …)' and 'regionLayoutView with filters (D-16 to D-18)'"
        status: pass
    human_judgment: false
  - id: D2
    description: "Year and season come from the URL only as one exact value of the region; anything else counts as All and reaches neither the page nor a link; the parameters stand as layout, year, season"
    requirement: PHOTO-09
    verification:
      - kind: unit
        ref: "lib/__tests__/region-layout.test.ts, 'parseFilter', 'regionLayoutHref with filters' and the odd-value row"
        status: pass
    human_judgment: false
  - id: D3
    description: "With nine made-up photos the sheet shows both groups with true counts, tiles keep their numbers, zero counts are disabled, an empty result says so, and the pressed segment keeps the focus"
    requirement: PHOTO-09
    verification:
      - kind: unit
        ref: "components/photos/region/__tests__/SheetFilters.test.tsx (all rows)"
        status: pass
    human_judgment: false
  - id: D4
    description: "No live page shows a filter, and the markup of the three region pages and of Zermatt's contact sheet is unchanged"
    requirement: PHOTO-09
    verification:
      - kind: unit
        ref: "lib/__tests__/regions.test.ts, 'the layout switch and the filters on the live regions'"
        status: pass
      - kind: other
        ref: "<main> of 8 URLs from the builds before and after this plan, compared with cmp: all equal"
        status: pass
      - kind: e2e
        ref: "npx playwright test --project=chromium photos audit seo keyboard shell service-worker offline (535 passed)"
        status: pass
    human_judgment: false

duration: 21min
completed: 2026-12-30
status: complete
---

# Phase 22 Plan 10: Year and Season Filters Summary

**The contact sheet can now be narrowed by year and season once a region has eight photos and two values worth choosing between. No live region is that large, so nine made-up photos in the tests are the only place where the filters show.**

Client JS after 22-10: 1,841,867 B, the same to the byte as after 22-08

## Performance

- **Duration:** 21 min
- **Started:** 2026-12-30T18:55:05Z
- **Completed:** 2026-12-30T19:16Z
- **Tasks:** 3
- **Files modified:** 10

## Accomplishments

- Tim's rule is one pure function with three named numbers (8, 2 and 2). Year and Season are judged apart, always on the whole region (D-16, D-17).
- A filtered sheet keeps each tile's number from the whole region, and the count line reads "4 of 9 photographs, lowest first". Without `layout=grid` a filter is ignored (D-18).
- Every state of the row is built: zero counts, a single photo, and "No photographs match" with a link back to the whole sheet.
- Nothing changed on a live page. The `<main>` of the three region pages and of Zermatt's contact sheet is byte for byte what it was (D-20).

`requirements-completed` repeats the plan's list as the template asks. PHOTO-09 stays open in REQUIREMENTS.md, because the ready-ids gate reports it as blocked by later plans.

## Task Commits

1. **Task 1: from nine photos and a query to a filtered sheet** - `063ca4c` (feat)
2. **Task 2: the rule and the URL at their limits, and today's regions** - `1396574` (test)
3. **Task 3: zero, one, nothing found, and the focus** - `515840e` (feat)

## Verification

| Task | Check | Result |
|------|-------|--------|
| 1 | Jest: components/photos, client graph, routes; type check; no production import of the nine photos | exit 0; 447 passed |
| 1 | the same command again after the commit (tracer gate) | exit 0 |
| 1 | no import in `region-layout.ts`, no `'use client'` in `SheetFilters.tsx` | none |
| 2 | Jest: both test files; the two `git grep` checks | exit 0; 194 passed |
| 3 | Jest: components/photos and lib; the two `git grep` checks | exit 0; 2,179 passed |
| 3 | build, budget, seven e2e groups in Chromium | exit 0; 1,841,867 B in 24 files, 4,001 B left; 535 passed, 0 flaky |
| 3 | lint, type check, all of Jest | exit 0; 140 suites, 3,199 passed; the one known lint warning |
| 3 | no file under `app/` in the three commits | none |

The 535 are the 534 of 22-08 plus the one row of the camera name fix.

**Markup before and after.** Eight URLs from the build before this plan and from the new one: the three region pages, `?layout=grid` on Zermatt and Ortler, and Zermatt with `?year=2021`, with both filters, and with a script element as the year. All eight pairs are equal.

**RED before GREEN:**

- Task 1: the two filter rows failed on the missing groups (`Expected: ["Year", "Season"]`, `Received: []`) and on nine tile numbers where four belong. The rows for the sequence and the live sheet passed at once, because they state what already held.
- Task 2 tests code from task 1, so the mutations below stand in for its RED.
- Task 3: four rows failed on the missing `aria-disabled`, the plural after 1, the empty list in place of the message, and the link to a combination without photos. The rows for the count label and the focus passed at once; the focus row has its own mutation.
- GSD's RED classifier was not run: it has no adapter for these formats, and this run keeps temporary files out of the repository.

**The three constants, each changed by one in both directions, all undone from git:**

| Scratch edit | Red rows |
|--------------|----------|
| `FILTER_MIN_PHOTOS` 8 to 7, to 9 | 3, 10 |
| `FILTER_MIN_VALUES` 2 to 1, to 3 | 8, 10 |
| `FILTER_MIN_PER_VALUE` 2 to 1, to 3 | 4, 8 |

**Other mutations, all undone:**

| Scratch edit | Red rows |
|--------------|----------|
| Years unsorted; seasons starting with winter | 3 each |
| The current segment can be disabled | 1 |
| Filters judged without the sheet; year judged on the filtered photos | 2; 6 |
| A segment's key changes with its state | the focus row |
| No `prefetch={false}` on "Show all photographs" | 1 |
| Zero segments stay links; the zero look on top of the normal one | 2; 1 |
| Tiles numbered by their place in the filtered sheet | 3 |
| "Show all photographs" keeps the filters | 2 |

**Looked at by eye** in Chromium with the nine photos in the real page, from a script outside the repository, at 320, 375, 768 and 1440 px and in three states. Nothing scrolls sideways.

| Window width | Year track | Season track | Row height |
|--------------|------------|--------------|------------|
| 320 | 278 x 102 px, two lines | 278 x 102 px, two lines | 276 px |
| 375 | 333 x 102 px, two lines | 333 x 102 px, two lines | 276 px |
| 768 | 351 x 54 px | 413 x 54 px, below Year | 180 px |
| 1440 | 351 x 54 px | 413 x 54 px, beside Year | 82 px |

## Files Created/Modified

- `lib/photos/region-layout.ts` - the rule, the parsing, the counts and the links; still without an import
- `lib/regions.ts` - `regionPhotoTags`
- `components/photos/region/SheetFilters.tsx` - the filter row and `EmptySheet`, Server Components
- `components/photos/region/SegmentLink.tsx` - the disabled segment
- `components/photos/region/RegionSequence.tsx` - the row, the filtered tiles, the count line and the empty result
- `e2e/helpers/region-injection.ts` - the nine photos and the props builder
- Tests: `SheetFilters.test.tsx` (new), `SequenceFigure.test.tsx`, `region-layout.test.ts`, `regions.test.ts`

## Decisions Made

- The made-up photos use Zermatt's pictures and heights, but their own titles and alts. Two views are used twice, and equal titles would give two links the same name.
- `parseFilter` returns the matching entry of the region's list instead of the checked parameter. The comparison is the same exact match as `includes`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `region-layout.test.ts` changed in task 1 already**
- **Found during:** Task 1
- **Issue:** `regionLayoutView` now needs year and season per photo and returns more fields, so the older rows neither compiled nor matched. The plan lists the file for task 2 only.
- **Fix:** its helper builds photos with tags, and two expected states name the new fields. No row was removed.
- **Files modified:** `lib/__tests__/region-layout.test.ts`
- **Verification:** type check and all 41 rows pass
- **Committed in:** `063ca4c`

---

**Total deviations:** 1 auto-fixed (blocking)
**Impact on plan:** none; the task 1 commit would not have passed the type check otherwise.

## Issues Encountered

- The first full Jest run overlapped with the build, which the run rules forbid. It passed; I repeated it alone after the build, with the same result.
- "Show all photographs" disappears when it is pressed, so the focus cannot stay on it. The route log's empty state has the same limit. No live page can show it, and only a typed URL would lead there. I did not test where the focus goes.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 22-11: `injectedProps(url)` takes the absolute request URL. A trial with `renderToStaticMarkup(createElement(RegionPhotographs, injectedProps(url)))` put into the page's answer worked, with one match for the `data-region-sequence` section. Playwright loads the helper and the registry JSON without a change.
- 22-11: `?layout=grid&year=2024` gives two disabled segments (Autumn and Winter), and `&year=2019&season=summer` the empty result. A disabled segment is a `span` with the role `link`, so `getByRole('link')` finds it and Tab does not.
- 22-11: tile images load lazily, so a picture taken at once shows empty frames.
- 22-12: no live markup changed, so no baseline picture should change because of this plan.
- 22-13: Jest has 3,199 tests now. The baseline is still 3,833 in total.

---
*Phase: 22-region-page-refinements*
*Completed: 2026-12-30*

## Self-Check: PASSED

The three created files and the three task commits are on the branch, the coverage block classifies without an error, and the ready-ids gate reports PHOTO-09 as blocked.
