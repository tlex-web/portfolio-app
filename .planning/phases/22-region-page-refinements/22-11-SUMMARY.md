---
phase: 22-region-page-refinements
plan: 11
subsystem: testing
tags: [playwright, filters, contact-sheet, axe, keyboard, response-rewrite, xss, server-components]

requires:
  - phase: 22-region-page-refinements
    provides: "22-10: injectedProps(url), SheetFilters, EmptySheet and the filter rule; 22-07: SegmentLink; 22-06: the contact sheet"
provides:
  - "serveInjectedRegion(page) in e2e/helpers/region-injection.ts: Zermatt's real answer with the nine made-up photos in its photograph section"
  - "replacePhotographSection(page, section): the pure step, which throws unless it finds exactly one section"
  - "e2e/photos-filters.spec.ts: 'Tag filters on injected photos' (16 rows) and 'Live region pages show no filter' (8 rows)"
affects: [22-12, 22-13]

actuals:
  tokens: 60000
  basis: touched
  tasks: 3
  commits: 3
plan_head_before: 9ce4c2223575b8115bcd81a281b7b7a88c36c535
plan_head_after: 0a8c4ad29ac908be0d584a1c718a1b10f2855ed8

tech-stack:
  added: []
  patterns:
    - "A spec renders a Server Component in Node and puts it into the production page's answer, so a state no live page has is tested without a route for it"

key-files:
  created:
    - e2e/photos-filters.spec.ts
  modified:
    - e2e/helpers/region-injection.ts

key-decisions:
  - "The wrapping row also runs at 320 px, because the UI-SPEC allows no sideways scrolling at 400 % zoom"
  - "Each track must stay inside the content column, not only inside the window: the page keeps 10 px free for a scrollbar, and a small overflow would hide there"

patterns-established:
  - "expectSheet(page, path) compares the whole filter row, the photos and the count line with what regionLayoutView gives for that URL"

requirements-completed: [PHOTO-09]

coverage:
  - id: D1
    description: "Nine made-up photos stand in Zermatt's own page, in the production stylesheet and without a route, and the helper throws unless it replaced exactly one section"
    requirement: PHOTO-09
    verification:
      - kind: e2e
        ref: "e2e/photos-filters.spec.ts, chromium, the first two rows"
        status: pass
    human_judgment: false
  - id: D2
    description: "Tab and Enter work the filter row, a choice without photos is no tab stop, and the URL carries layout, year and season in this order"
    requirement: PHOTO-09
    verification:
      - kind: e2e
        ref: "e2e/photos-filters.spec.ts, chromium, the two Tab rows, 'each choice loads its URL …' and 'both groups list All first …'"
        status: pass
    human_judgment: false
  - id: D3
    description: "axe finds nothing on the full sheet, a filtered one and the empty result at 1440 and 375 px, and the tracks wrap at 320 and 375 px with nothing cut off"
    requirement: PHOTO-09
    verification:
      - kind: e2e
        ref: "e2e/photos-filters.spec.ts, chromium, six axe rows and two width rows"
        status: pass
    human_judgment: false
  - id: D4
    description: "Filters that never meet show the empty result, and a filter without the contact sheet is ignored"
    requirement: PHOTO-09
    verification:
      - kind: e2e
        ref: "e2e/photos-filters.spec.ts, chromium, 'two filters that never meet …' and 'a filter without the contact sheet …'"
        status: pass
    human_judgment: false
  - id: D5
    description: "No live region page shows a filter, whatever its URL says, and markup in the year parameter is neither run nor printed"
    requirement: PHOTO-09
    verification:
      - kind: e2e
        ref: "e2e/photos-filters.spec.ts, chromium, 'Live region pages show no filter' (8 rows)"
        status: pass
    human_judgment: false

duration: 22min
completed: 2026-12-30
status: complete
---

# Phase 22 Plan 11: Filter Row in the Browser Summary

**The year and season filters now have 16 browser rows on nine made-up photos inside Zermatt's real production page, and 8 rows show that no live page has them. They found no defect in the site, so this plan changed tests only.**

Client JS after 22-11: 1,841,867 B, the same to the byte as after 22-10

## Performance

- **Duration:** 22 min
- **Started:** 2026-12-30T19:20:32Z
- **Completed:** 2026-12-30T19:42Z
- **Tasks:** 3
- **Files modified:** 2, both under `e2e/`

## Accomplishments

- A test can put any state of the photograph section into the real page, with its headers, Content Security Policy and stylesheet. If the section is missing or doubled, the test fails by name instead of checking the seven real photos.
- The filter row works by keyboard, passes axe in three states and wraps on a phone. The empty result leads back to all nine photos.
- "No live page shows the filters" is now a test. Its comment says what a red row means and what has to happen then.

`requirements-completed` repeats the plan's list as the template asks. PHOTO-09 stays open in REQUIREMENTS.md, because the ready-ids gate reports it as blocked by later plans.

## Task Commits

1. **Task 1: nine made-up photos inside the real page** - `08df068` (test)
2. **Task 2: keyboard, axe, wrapping and the empty result** - `efa243e` (test)
3. **Task 3: the live pages show no filter** - `0a8c4ad` (test)

## Verification

| Task | Check | Result |
|------|-------|--------|
| 1 | build, the spec in Chromium, Jest on `SheetFilters.test.tsx`, type check | exit 0; 2 e2e and 12 Jest tests passed |
| 1 | the same command again after the commit (tracer gate) | exit 0 |
| 2 | build, the spec in Chromium | exit 0; 16 passed |
| 3 | build, budget, seven e2e groups in Chromium | exit 0; 1,841,867 B in 24 files, 4,001 B left; 559 passed, 0 flaky |
| 3 | lint, type check, all of Jest | exit 0; 140 suites, 3,199 passed; the one known lint warning |
| 3 | files in the three commits | only the two under `e2e/` |

The 559 are the 535 of 22-10 plus the 24 rows of this plan.

**RED before GREEN.** Task 1 started with helpers that changed nothing. Both rows failed on their assertions: 7 tiles where 9 belong, and the old section where the new one belongs. Tasks 2 and 3 test finished code, so scratch edits stand in for their RED. GSD's RED classifier was not run: it has no adapter for Playwright's output, and this run keeps temporary files out of the repository.

**Scratch edits, each undone from git:**

| Scratch edit | Red rows |
|--------------|----------|
| **The section pattern matches nothing** | **both rows of task 1, with "the page has 0 sections with data-region-sequence, not 1"** |
| The page's scripts load | 15 of 16: React puts the real photos back |
| A choice without photos is a tab stop | the Tab row for 2019 |
| No `aria-disabled` | 7 |
| Choices at half opacity | all 6 axe rows, and only those |
| No minimum height; tracks don't wrap | both width rows each |
| No `aria-current`; groups without a name | 11 each |
| "Show all photographs" keeps the filters | the empty-result row |
| Season before year in the URL | the Enter row |
| Filters without the contact sheet | the D-18 row |
| Seasons starting with winter | the literal table row and one Tab row |
| Filters from 2 photos and one value on, in a new build | 3 live rows |
| The raw year printed as HTML, in a new build | the crafted-value row, by the HTML check; without that check, by a policy violation |

One more edit stayed green: the filter rule from 7 photos on instead of 8. Zermatt's seven photos don't split into two years or seasons, so it still shows no filter. The number itself is guarded in Jest (22-10).

**Looked at by eye** against UI-SPEC Contract 4, in the scratch folder and not committed:

| Width | What was seen |
|-------|---------------|
| 1440 px | Year and Season side by side above the tiles, one line each. Label, count and accent bar as on the layout switch. In the empty result a dashed box over the full width with an outlined link |
| 375 px | Year above Season. Each track fills the column and breaks after the third choice. With 2019 chosen, Summer 0 and Winter 0 are dimmed, and the tiles keep their numbers 2, 5 and 7 |

## What these rows don't show

- **Focus after a press.** The injected page runs no scripts, so a press is a full page load. That the focus stays is proven in Jest (22-10) and on the live layout switch (22-07).
- **No view transition on a filter change.** No browser row observes it. Jest checks the transition type of the links, and 22-07 watches the switch, which uses the same link.
- **Firefox and WebKit.** Only Chromium ran here.

## Files Created/Modified

- `e2e/helpers/region-injection.ts` - `serveInjectedRegion` and `replacePhotographSection`; Jest still imports the file
- `e2e/photos-filters.spec.ts` - the 24 rows

## Decisions Made

- The expected choices, counts and links come from `regionLayoutView`. One row names the table of 22-10 literally, and the Enter row names its URLs literally, so a wrong rule can't agree with itself.
- The crafted-value row checks the HTML, the window flag, the policy violations, the visible text and the links, because each one alone could miss a case.

## Deviations from Plan

None - plan executed as written. The plan asks for the wrapping at 375 px; the row also runs at 320 px.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 22-12: this spec has never run in Firefox or WebKit. Watch the route rewrite (`route.fetch` and `route.fulfill` on a document) and the two width rows. The two Tab rows carry `@needs-tab-to-links`, so WebKit on Windows leaves them out and Linux WebKit runs them.
- 22-13: 24 more e2e tests and no new Jest test (3,199). The baseline is still 3,833 in total. The record should name the gaps under "What these rows don't show".
- No site file changed, so no baseline picture can change because of this plan.

---
*Phase: 22-region-page-refinements*
*Completed: 2026-12-30*

## Self-Check: PASSED

Both files and the three task commits are on the branch, the coverage block classifies without an error, and the ready-ids gate reports PHOTO-09 as blocked.
