---
phase: 19-drone-loops
plan: 04
subsystem: ui
tags: [drone-loop, region-header, registry, zod, poster, text-alternative, no-js, d-01, d-05, d-14, d-15, d-16]
status: complete

requires:
  - phase: 19-01
    provides: "the header's byte-for-byte markup pin, and the cover's LCP on record"
  - phase: 19-03
    provides: "the committed loop with its poster variants, and the Approved copy (JSON) line"
provides:
  - "RegionLoop: an optional, strict loop (clip, title, description) on a region record"
  - "regionLoop(id) in lib/regions.ts: the clip and poster srcsets as plain strings and numbers, checked at module load"
  - "DroneLoop in its server state (S0): poster, transparent video without src, description, title, empty control slot"
  - "Saalfelden's header shows the flight's still, title and description, with or without JavaScript"
affects: [19-05, 19-06, 19-07, 19-08]

actuals:
  tokens: 12285    # chars/4 over the diff a2111c6..0f4cd5f (49,138 chars)
  tasks: 2
  commits: 2       # measured: git rev-list --count a2111c6..HEAD before the SUMMARY commit
plan_head_before: a2111c63cf9c7281035b987a379a4cff15ff47c6
plan_head_after: 0f4cd5f7cc907cee0babbf8b68e24c01a4cb4f85

tech-stack:
  added: []
  patterns:
    - "A length limit that must count UTF-16 units is a refine on s.length: zod 4.6.7's .max() counts Unicode code points"
    - "A schema row asserts the exact path and message, so it can't pass because some other rule refused the record"

key-files:
  created:
    - components/photos/region/DroneLoop.tsx
  modified:
    - components/photos/region/HeaderSlot.tsx
    - components/photos/region/__tests__/HeaderSlot.test.tsx
    - data/schemas/region.ts
    - data/regions/regions.json
    - data/__tests__/photo-map.test.ts
    - lib/regions.ts
    - lib/__tests__/regions.test.ts
    - e2e/photos-region.spec.ts

key-decisions:
  - "19-04: the loop copy's limits (40, 15, 220) count UTF-16 units through refines, because zod 4.6.7's .max() counts Unicode code points"
  - "19-04: HeaderSlot branches on regionLoop(id), so a loop for another region is a data change; DroneLoop has no 'use client' until 19-05 adds the behaviour"

requirements-completed: []  # VIDEO-01 and VIDEO-03 are also claimed by later plans of this phase; both stay Pending

coverage:
  - id: D1
    description: "Saalfelden's header shows the flight's responsive still, eager and fetchpriority high, in place of the cover"
    requirement: VIDEO-01
    verification:
      - kind: unit
        ref: "components/photos/region/__tests__/HeaderSlot.test.tsx#saalfelden: the drone loop, server state"
        status: pass
      - kind: e2e
        ref: "e2e/photos-region.spec.ts#Region header slot (18-08, 19-04; D-05, UI E3)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The approved title and description are in the server HTML and name and describe the video without JavaScript"
    requirement: VIDEO-03
    verification:
      - kind: e2e
        ref: "e2e/photos-region.spec.ts#Region header slot without JavaScript (19-04; VIDEO-03, UI S0)"
        status: pass
      - kind: unit
        ref: "data/__tests__/photo-map.test.ts#the registry holds ortler, saalfelden and zermatt (literal copy pin)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The flight title fits the 44 px caption row in two lines at 320 and 375 px"
    requirement: VIDEO-03
    verification:
      - kind: e2e
        ref: "e2e/photos-region.spec.ts#Region header slot on small screens (19-04; UI E3 backstop)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Zermatt and Ortler render exactly the header markup they had before the phase"
    requirement: VIDEO-01
    verification:
      - kind: unit
        ref: "components/photos/region/__tests__/HeaderSlot.test.tsx#renders exactly the cover markup"
        status: pass
    human_judgment: false
  - id: D5
    description: "A bad loop entry fails the build: wrong copy at the schema, a wrong clip at module load"
    requirement: VIDEO-03
    verification:
      - kind: unit
        ref: "data/__tests__/photo-map.test.ts#a region's drone loop (19-04; VIDEO-03, T-19-11)"
        status: pass
      - kind: unit
        ref: "lib/__tests__/regions.test.ts#each region's drone loop (19-04; VIDEO-01, VIDEO-03, D-01)"
        status: pass
    human_judgment: false

duration: 28min
completed: 2026-12-19
---

# Phase 19 Plan 04: The Flight's Still and Its Words Summary

**Saalfelden's region page now opens with the flight's first frame, its title and its description from the server HTML. They come from an optional loop in the region registry, and a bad entry fails the build. Zermatt and Ortler render the same header markup as before.**

## Performance

- **Duration:** 28 min (from 2026-12-19T16:35:53Z)
- **Tasks:** 2 of 2
- **Files:** 1 created, 8 modified

## Task Commits

1. **Task 1 (tracer): registry, lookup, header branch and server state** - `b20d3b6` (feat)
2. **Task 2: the edges** - `0f4cd5f` (fix: schema and three test files)

## What was built

- **Registry:** `RegionLoop` is strict and holds a clip, a title and a description. There is no field for a height, a position or a place. Saalfelden's two strings were copied by script from 19-03-SUMMARY's `Approved copy (JSON)` line and are pinned literally in `photo-map.test.ts`.
- **Lookup:** `regionLoop(id)` gives the MP4 path, sizes, strings and two srcsets (640, 1088 and 1280 px). It is `undefined` for a region without a loop and throws RangeError for an unknown id.
- **Markup:** the order is picture, video, description, title, control. The video is transparent and has no `src`, `poster`, `controls` or autoplay.
- **Other regions:** `coverMarkup` from 19-01 is unchanged, and both remaining cover rows pass.

## Title lines, measured

Measured on the production build after Task 1. Task 2 changed no page code.

| Width | Chromium | Firefox | WebKit | Caption row |
|---|---|---|---|---|
| 320 px | 2 lines | 2 lines | 2 lines | 44 px high, scrollHeight 44 |
| 375 px | 2 lines | 2 lines | 2 lines | 44 px high, scrollHeight 44 |
| 1440 px | 1 line | 1 line | 1 line | 44 px high, scrollHeight 44 |

At 375 px the second line holds only the word "orbit". Screenshots at 375 and 1440 px were looked at: the still fills the 16:9 box and the title sits under it.

## RED record

Task 1's action already holds the complete schema and lookup, so rows written after it would have started green. Task 2's rows were therefore written first and run against the untouched code at `a2111c6`, then set aside until Task 1 was committed.

| Run | Result |
|---|---|
| Jest rows at `a2111c6` | 16 failed, 112 passed. The nine schema rows failed on their assertions (`loop` was an unrecognised key), and so did the two bad-clip rows (wrong message). The other five failed because `regionLoop` did not exist |
| E2e rows at `a2111c6`, Chromium | 4 failed on assertions: no title element, no video |
| Jest rows after Task 1 (`b20d3b6`) | 1 failed, 127 passed: "the limits count UTF-16 code units, as string length does" |
| Jest rows after the fix (`0f4cd5f`) | 128 passed |

**Mutation check:** 14 single changes to the schema and the lookup (each limit moved by one, each rule removed, `strictObject` loosened, each load check weakened) all turned a row red.

## Verification

| Command | Result |
|---|---|
| Task 1 Jest, four suites | exit 0, 143 passed |
| Task 1 Playwright, region spec, Chromium and Firefox | exit 0, 259 passed (131 and 128); run again after the commit as the tracer gate: 259 passed |
| Approved copy against the registry | exit 0, only Saalfelden has a loop |
| Task 2 Jest, two suites | exit 0, 128 passed |
| Task 2 Playwright, region, seo and og specs | exit 0, 351 passed (Chromium 179, Firefox 172) |
| JSON-LD, proxy, Next config, service worker and page file against dbad2d3 | exit 0, unchanged |
| `npm run lint` and `npm run type-check` | exit 0 after each task |
| Full Jest | 130 suites, 2860 tests passed (2840 before) |

Two runs the plan doesn't ask for:
- **Header slot and Saalfelden rows in WebKit and Chromium:** 79 passed (WebKit 39, Chromium 40).
- **The audit's sitemap sweep in Chromium,** which covers Saalfelden's axe, CLS and console checks: 1 passed.

No Playwright run had a failed or flaky test after the RED runs.

| Acceptance | Result |
|---|---|
| `regionLoop` in lib/regions.ts | 3 (needs 1 or more) |
| `sizes={headerSlotSizes(ar)}` in HeaderSlot.tsx | 3 |
| `coverMarkup` unchanged | yes |
| seo.spec and og.spec against dbad2d3 | unedited |
| `javaScriptEnabled: false` in the region spec | 2 |
| `check-snapshot-commit.mjs --none` after each commit | OK (0 changed) |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The title and description limits counted code points, not UTF-16 units**
- **Found during:** Task 2, by the row for the plan's VIDEO-03 encoding truth
- **Issue:** The plan says zod and string length both count UTF-16 units. zod 4.6.7's `.max()` counts Unicode code points, so a description of 222 units made of characters outside the BMP was accepted. The word rule already counted units.
- **Fix:** The 40 and 220 limits are refines on `s.length`. The approved strings are plain ASCII, so nothing on the page changes.
- **Files modified:** data/schemas/region.ts
- **Verification:** the row went from red to green, and counting code points again turns it red
- **Committed in:** `0f4cd5f`

### Process

**2. Task 2's rows ran red before Task 1's code**, for the reason given under "RED record".

**Total deviations:** 1 auto-fixed (1 bug), 1 process. No scope change.

## Issues Encountered

None.

## Known Stubs

None. The control slot on Saalfelden is empty in the server HTML by design (UI-SPEC S0); 19-05 puts the button in it at hydration.

## Next Phase Readiness

- Ready for 19-05: it adds `src` to `DroneLoopProps`, the `'use client'` directive and the button. The e2e rows that run with JavaScript say nothing about `src`, a button or the control's content, so they hold after it.
- Saalfelden's visual baselines are stale from here on, as planned. 19-07 renews them. The visual suite was not run and no PNG was committed.
- Nothing was pushed or dispatched. Nothing here needs Tim.

---
*Phase: 19-drone-loops*
*Completed: 2026-12-19*

## Self-Check: PASSED

The created file exists, both commits are ancestors of HEAD, and every verify command and acceptance check above passes.
