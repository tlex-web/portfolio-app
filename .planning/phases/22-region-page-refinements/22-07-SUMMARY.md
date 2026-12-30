---
phase: 22-region-page-refinements
plan: 07
subsystem: ui
tags: [layout-switch, next-link, transition-types, view-transitions, live-region, focus, history, server-components, playwright]

requires:
  - phase: 22-region-page-refinements
    provides: "22-06: the contact sheet at ?layout=grid, RegionPhotographs and the checked state with offersSheet, sequenceHref and sheetHref; 22-01: the transition-name registry and room in the client-JS cap"
  - phase: 18-immersive-survey-layout
    provides: "FigureTransition and the lightbox morph"
provides:
  - "components/photos/region/LayoutSwitch.tsx: the links Sequence and Contact sheet in a group named Photograph layout"
  - "components/photos/region/SegmentLink.tsx: one segment link (href, current, children) with all navigation props, and the track class SEGMENT_TRACK"
  - "LAYOUT_SWITCH in lib/view-transition-names.ts: the transition type of a navigation that must not animate"
  - "The count line as a status line with the hook data-count-text, where the region offers the sheet"
  - "The describes 'Region layout switch' (16 rows) and 'Region layout switch without JavaScript' (1 row) in e2e/photos-region.spec.ts, with layoutSwitch, layoutChoice, expectLayout, placeOf and gotoSwitch"
affects: [22-08, 22-09, 22-10, 22-11, 22-12, 22-13, 24]

actuals:
  tokens: 95000
  basis: touched
  tasks: 3
  commits: 3
plan_head_before: ce80064226895a8b9f9691d204d7b32c4e52746f
plan_head_after: 5a15b285618a423e149e5abbf88b647333d42e01

tech-stack:
  added: []
  patterns:
    - "A Link's transitionTypes plus a share map switches one animation off for one kind of navigation, with no client file for the link"
    - "A test for a missing animation counts startViewTransition calls instead of looking for pseudo-elements"

key-files:
  created:
    - components/photos/region/SegmentLink.tsx
    - components/photos/region/LayoutSwitch.tsx
    - components/photos/region/__tests__/LayoutSwitch.test.tsx
  modified:
    - components/photos/region/RegionSequence.tsx
    - components/photos/region/FigureTransition.tsx
    - lib/view-transition-names.ts
    - components/photos/region/__tests__/SequenceFigure.test.tsx
    - lib/__tests__/view-transition-names.test.tsx
    - e2e/photos-region.spec.ts

key-decisions:
  - "Every navigation prop sits in SegmentLink, so the filters of 22-10 cannot forget one"
  - "Next's route announcer is left as it is and recorded as open, because a cure needs client code or a change in Next"

patterns-established:
  - "expectLayout(page, name) states a whole layout: photos, absence of the other layout, exact URL and the one current choice"

requirements-completed: [REGION-09]

coverage:
  - id: D1
    description: "Two links in Zermatt's heading row switch between sequence and contact sheet by Enter and by mouse, with one history entry, the scroll position kept, the focus kept after Enter, and no view transition started"
    requirement: REGION-09
    verification:
      - kind: e2e
        ref: "e2e/photos-region.spec.ts, chromium, 'Region layout switch' (Enter row and mouse row)"
        status: pass
      - kind: unit
        ref: "components/photos/region/__tests__/LayoutSwitch.test.tsx, 'LayoutSwitch (D-13, D-15)'"
        status: pass
    human_judgment: false
  - id: D2
    description: "Opening a photo still morphs"
    requirement: REGION-09
    verification:
      - kind: e2e
        ref: "e2e/photos-region.spec.ts and e2e/photos-lightbox.spec.ts, chromium, -g 'morphs' (3 rows)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Heading, count, track and skip link keep equal boxes in both layouts at 320, 375, 640, 768, 1024 and 1440 px, and Ortler and Saalfelden keep their heading row"
    requirement: REGION-09
    verification:
      - kind: e2e
        ref: "e2e/photos-region.spec.ts, chromium, six width rows and two rows for the small regions"
        status: pass
      - kind: unit
        ref: "components/photos/region/__tests__/LayoutSwitch.test.tsx, 'the heading row of a region without a contact sheet'"
        status: pass
    human_judgment: false
  - id: D4
    description: "A slow answer leaves the old layout usable, a failed one loads the link's own URL once, and the switch works without JavaScript, in Tab order, with browser Back and into the next region"
    requirement: REGION-09
    verification:
      - kind: e2e
        ref: "e2e/photos-region.spec.ts, chromium, the six rows of Task 3"
        status: pass
    human_judgment: false
  - id: D5
    description: "The count line announces each switch once"
    requirement: REGION-09
    verification:
      - kind: e2e
        ref: "e2e/photos-region.spec.ts, chromium, 'the count line is one status element whose text changes once per switch'"
        status: pass
    human_judgment: true
    rationale: "The rows prove the live region and its text, not the speech. Next's own route announcer may also read the region's name, so a person has to hear how a switch sounds."

duration: 22min
completed: 2026-12-30
status: complete
---

# Phase 22 Plan 07: Layout Switch Summary

**Zermatt's heading row now has two server-rendered links, Sequence and Contact sheet. They swap the layouts in one frame, because their transition type turns the photo morph off for this one kind of navigation.**

Client JS after 22-07: 1,841,867 B, 75 B against 22-06

## Performance

- **Duration:** 22 min
- **Started:** 2026-12-30T17:45:08Z
- **Completed:** 2026-12-30T18:07Z
- **Tasks:** 3
- **Files modified:** 9

## Accomplishments

- A visitor reaches the contact sheet and comes back with one press, by mouse or Enter. History length and scroll position do not change, and after Enter the focus stays on the pressed link (D-13, D-15).
- A switch starts no view transition at all, so the page neither fades nor morphs. Opening a photo still morphs.
- The count line became a status line. Its visible text is the same in both layouts, and an ending for screen readers names the layout.
- Nothing in the heading row moves between the layouts at six widths. Ortler and Saalfelden keep exactly the row they had.
- The switch is server HTML without an island, so it also works without JavaScript.

**One truth is not fully met.** The plan says a screen reader hears the switch once, from the count line. The count line does speak once, but Next's own route announcer may also read the region's name; see "Issues Encountered".

`requirements-completed` repeats the plan's list as the template asks. REGION-09 stays open in REQUIREMENTS.md, because the ready-ids gate reports it as blocked by later plans.

## Task Commits

1. **Task 1: switch there and back, instantly, with the focus kept** - `80fb8ca` (feat)
2. **Task 2: the count line speaks the change, and nothing moves** - `5893fc6` (feat)
3. **Task 3: slow answers, failed answers, no JavaScript, the Tab order** - `5a15b28` (test)

## Verification

| Task | Check | Result |
|------|-------|--------|
| 1 | build, budget, "layout switch\|morphs" in Chromium | 1,841,867 B in 24 files, 4,001 B left; 5 passed |
| 1 | the same command again after the commit (tracer gate) | exit 0, 5 passed |
| 1 | `LAYOUT_SWITCH` in FigureTransition; Jest: client graph, registry; type check | present; 50 passed; exit 0 |
| 2 | Jest: components/photos, registry; `data-count-text` in the component | 18 suites, 396 passed; present |
| 2 | build, "layout switch\|Region sequence at" in Chromium | 20 passed |
| 3 | build, budget, seven e2e groups in Chromium | 1,841,867 B, 4,001 B left; 522 passed, 0 flaky |
| 3 | lint, type check, all of Jest | exit 0; 139 suites, 3,124 passed; the one known lint warning |

**Why 75 B and not the measured 33 B.** The `share` map takes 31 B. The registry module is in two chunks, those of `FigureTransition` and `PhotoViewer`, and the constant adds 22 B to each. RESEARCH measured before that module existed.

**RED before GREEN:**

- Task 1, on the old build: both rows failed because the group "Photograph layout" was not there.
- Task 1, with the switch but without the share map: both rows got through URL, tiles, focus, history and scroll position, then failed on `Contact sheet: transitions`, `Expected: 0`, `Received: 1`. So the rows catch the page fade.
- Task 2: 2 Jest rows and the status row failed on the missing `role="status"`, and five width rows on the missing hook. The 320 px row failed first on the sideways scroll of point 2 below, which was there before the switch. The rows for the small regions and the registry passed at once, as they state what already held.
- Task 3 adds tests to code that already met them, so mutations stand in for its RED.
- GSD's RED classifier was not run: it has no adapter for these formats, and this run keeps temporary files out of the repository.

**Mutations, both undone from git:**

| Scratch edit | Red |
|--------------|-----|
| No `replace`, no transition type, the skip link before the switch, the next region's link with `?layout=grid` | 7 rows: Enter, mouse, held answer, failed answer, Tab order, Back, next region |
| Sequence linking to the sheet, and no `scroll={false}` | 6 rows, among them the one without JavaScript |

**Measured heading row** (the same in both layouts): track 264 x 54 px at every width, as in the UI-SPEC. One line from 1024 px, two from 640 px, four rows below. The row is 54 px high at 1024 and 1440, 102 px at 640 and 768, and 178 px at 320 and 375.

**Looked at by eye** (screenshots outside the repository) at 320, 768 and 1440 px.

**Not run here:** Firefox and WebKit, whose builds for this Playwright version are not installed. The run of 22-12 is their first look at the switch.

## Files Created/Modified

- `components/photos/region/SegmentLink.tsx` - one segment link and the track class; no `'use client'`
- `components/photos/region/LayoutSwitch.tsx` - the group with the two links; no `'use client'`
- `components/photos/region/RegionSequence.tsx` - the switch beside the skip link, and `CountLine`
- `components/photos/region/FigureTransition.tsx` - the share map; the only client file that changed
- `lib/view-transition-names.ts` - `LAYOUT_SWITCH`
- Tests: `LayoutSwitch.test.tsx` (new), `SequenceFigure.test.tsx`, `view-transition-names.test.tsx`, `photos-region.spec.ts`

## Decisions Made

- The next-region row starts from Zermatt and from Saalfelden. Ortler has no sheet, so only the step to Zermatt can show that the choice does not travel.
- The row for the count line records every text change in the page's live regions, so it proves "once" and not only the final text.

## Deviations from Plan

No code differs from the plan. One check is narrower than its behaviour line: the 320 px row allows one named exception to "nothing scrolls sideways", see point 2 below.

## Issues Encountered

**1. Next's route announcer may read the region's name after a switch (open).** On a soft navigation within one page the `<title>` is gone for about 2 to 4 ms. Next's announcer looks at that moment, finds no title and reads the h1. On Zermatt the first switch gave "Zermatt, Switzerland" beside the count line; later ones gave that, the full title or nothing.

- The filters on `/roadmap` already behave like this on the live site.
- Metadata that is not streamed gives the same result, so no setting cures it. A cure needs client code, which this plan forbids, or a change in Next.
- The browser row therefore covers the page's own live regions and says so. The item is in `deferred-items.md` and open in `WINDOWS.md` (entry 9), where it blocks `/gsd-ship` until it is fixed or waived.

**2. Zermatt's sequence scrolls 40 px sideways at 320 px (open, not from this plan).** A camera name that never wraps is wider than the window. It has been so since Phase 18, and `SequenceFigure.tsx` is not among this plan's files. The width rows name this one exception and fail on any other. It is in `deferred-items.md`.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 22-08: `gotoSwitch`, `layoutChoice` and `expectLayout` can be reused for the offline press and the rows that open a tile. The failed-answer row aborts only requests with `_rsc`.
- 22-09: only Zermatt's heading row grew, and the photos under it moved down. By layout, no picture outside 22-09's declared list should change; the baseline run decides.
- 22-10: use `SegmentLink` and `SEGMENT_TRACK` for the filters. The filtered count goes into `CountLine`, which today takes the full number. A zero segment still needs its look and `aria-disabled`.
- 22-12: check the switch in Firefox and WebKit.
- For the check by ear: listen for "Zermatt, Switzerland" on the first press as well.

---
*Phase: 22-region-page-refinements*
*Completed: 2026-12-30*

## Self-Check: PASSED

The three created files and the three task commits are on the branch, the coverage block classifies without an error, and the ready-ids gate reports REGION-09 as blocked.
