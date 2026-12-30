---
phase: 22-region-page-refinements
plan: 01
subsystem: ui
tags: [view-transitions, focus, lightbox, client-js-budget, jest, playwright]

requires:
  - phase: 20-toolchain-baselines
    provides: "the client-JS base of 1,841,772 B and the per-phase allowance rule (20 D-20)"
  - phase: 18-immersive-survey-layout
    provides: "the region sequence, FigureTransition and the lightbox morph"
provides:
  - "4,096 B of room in the client-JS cap for phase 22 (cap 1,845,868 B)"
  - "lib/view-transition-names.ts: photoTransitionName, TRANSITION_FAMILIES, TRANSITION_SURFACES"
  - "a test that fails on a hand-built transition name, on a surface without a row and on two rows that can be mounted together"
  - "restoreFocus(shown, opened): focus after the lightbox is found by photo slug"
affects: [22-02, 22-03, 22-04, 22-06, 22-07, 22-08, 22-10, 24]

actuals:
  tokens: 76000
  basis: touched
  tasks: 3
  commits: 3
plan_head_before: d59a2e94663fb089bd8ee5ece1f90a52e65e7a2d
plan_head_after: cf23e5094faadd26839c518639ba6d92338fbd96

tech-stack:
  added: []
  patterns:
    - "One builder per view-transition name family, plus a table row per surface that mounts a name"
    - "Focus targets are found by data-photo-id and slug, never by document.activeElement"

key-files:
  created:
    - lib/view-transition-names.ts
    - lib/__tests__/view-transition-names.test.tsx
  modified:
    - scripts/ci/client-js-budget.json
    - components/photos/region/FigureTransition.tsx
    - components/photos/PhotoViewer.tsx
    - components/photos/LightboxDialog.tsx
    - components/photos/__tests__/lightbox-dialog.test.tsx

key-decisions:
  - "A surface with the state 'always' clashes with every other state of its page and family, not only with a second 'always'"
  - "The test also compares each component's name families with its table rows, so a row with the wrong family fails"

patterns-established:
  - "A new component that renders ViewTransition or FigureTransition gets a row in TRANSITION_SURFACES in the same commit"

requirements-completed: [REGION-08, REGION-09, PHOTO-09]

coverage:
  - id: D1
    description: "The client-JS cap has one allowance line of 4,096 B for phase 22, in a commit of its own"
    verification:
      - kind: other
        ref: "node scripts/guards/selftest.mjs --only client-js: (24/24) and npm run budget:client-js (OK 4096 bytes left on unchanged code)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Both ends of the photo morph take their name from one registry, and a second carrier turns a test red"
    verification:
      - kind: unit
        ref: "lib/__tests__/view-transition-names.test.tsx (34 rows)"
        status: pass
      - kind: e2e
        ref: "e2e/photos-lightbox.spec.ts and e2e/photos-region.spec.ts, chromium, -g 'morphs|view-transition-name' (4 passed)"
        status: pass
    human_judgment: false
  - id: D3
    description: "After the lightbox closes, focus goes to the photo shown, else to the photo opened with the same reveal, else to the main h1"
    verification:
      - kind: unit
        ref: "components/photos/__tests__/lightbox-dialog.test.tsx (23 rows)"
        status: pass
      - kind: e2e
        ref: "chromium: photos audit seo keyboard shell service-worker offline (448 passed; the existing LBOX-08 rows)"
        status: pass
    human_judgment: false

duration: 12min
completed: 2026-12-30
status: complete
---

# Phase 22 Plan 01: Budget Line, Transition-Name Registry and Focus by Photo Summary

**One registry now names both ends of the lightbox morph, with a test that catches a second carrier; focus after a close is found by photo slug instead of `document.activeElement`; and the client-JS cap has 4,096 B of room for the phase.**

Client JS after 22-01: 1,841,779 B, 7 B against 1,841,772 B

## Performance

- **Duration:** 12 min
- **Started:** 2026-12-30T15:33:05Z
- **Completed:** 2026-12-30T15:44:42Z
- **Tasks:** 3
- **Files modified:** 7

## Accomplishments

- The client-JS cap has one allowance line of 4,096 B for phase 22, in a commit that holds no other file (D-21).
- `photoTransitionName` names the sequence figure's half and the viewer's half of the morph. A test fails on a hand-built name, on a component without a row and on two rows that can be mounted together (D-22).
- `restoreFocus(shown, opened)` finds its target by slug: the photo shown, else the photo opened with the same two reveals, else the main h1 (D-19).

There is no visible change. `requirements-completed` repeats the plan's list as the template asks; none of the three requirements is finished by this plan. It lays their base, and later plans of the phase build the features.

## Task Commits

1. **Task 1: the allowance line for Phase 22** - `a70a46b` (ci)
2. **Task 2: one registry names both ends of the morph** - `4c61522` (feat)
3. **Task 3: focus returns by photo** - `cf23e50` (fix)

## Verification

| Task | Check | Result |
|------|-------|--------|
| 1 | client-js selftest, build, budget | 24/24; 1,841,772 B in 24 files; `OK 4096 bytes left under the cap` |
| 2 | Jest: registry test, client graph, components/photos | 16 suites, 344 passed |
| 2 | build, budget, morph tests in Chromium | 1,841,876 B (+104 B), 3,992 B left; 4 passed |
| 3 | Jest: lightbox-dialog, `openedSlug` in the component | 23 passed |
| 3 | build, budget, seven e2e groups in Chromium | 1,841,779 B, 4,089 B left; 448 passed, 0 flaky |
| 3 | lint, type check, all of Jest | exit 0; 135 suites, 2,992 passed |

All byte figures are local Windows builds. The unchanged code measured exactly CI's Linux base, but CI decides; 22-03 reads its figure.

**Mutations of the registry test, all undone:**

- Changing the file of the first table row to `HeaderSlot.tsx`: 1 row red (the table no longer matches the components).
- A second hand-built `photo-${slug}` name in `HeaderSlot.tsx`: 2 rows red, and the message names the file.
- Giving PhotoViewer's region row the state `sequence`: 1 row red (two rows that can be mounted together).

**RED before GREEN:**

- Task 2: the registry file and its test were written first, with the components unchanged. The scan failed on exactly the two hand-built names, in `PhotoViewer.tsx` and `FigureTransition.tsx`.
- Task 3: the row for a photo without a tile failed because focus stayed on the list item, which is Safari's case, and the row for `restoreFocus('missing', 'opened')` failed because the opened photo was never found. The two h1 rows passed with the old code too.
- These are assertion failures read from Jest's own output. GSD's RED classifier was not run, because it has no adapter for that format.

Task 3 kept every row of `lightbox-dialog.test.tsx`: 21 before, 23 after, two rewritten.

## Files Created/Modified

- `lib/view-transition-names.ts` - the builder per name family and the table of surfaces; no imports, and the table is not in the client chunks
- `lib/__tests__/view-transition-names.test.tsx` - source scan, table check and the rendered Zermatt sequence
- `components/photos/region/FigureTransition.tsx`, `components/photos/PhotoViewer.tsx` - the name comes from the builder
- `components/photos/LightboxDialog.tsx` - `restoreFocus` with two slugs, `markOf`, the `openedSlug` ref
- `components/photos/__tests__/lightbox-dialog.test.tsx` - the `Gallery` harness moved to module scope with a switch for the second tile
- `scripts/ci/client-js-budget.json` - the allowance line

## Decisions Made

- A row with the state `always` clashes with any other state on its page. Otherwise a second surface on the photo page could pass by calling its state something else.
- The registry test also checks one thing beyond the plan's list: the region sequence mounts no name while a photo is open. That is the reason the table may hold two rows for the region page.

## Deviations from Plan

None - plan executed as written. Tests and code of the two `tdd` tasks share one commit each, because the plan gives one commit subject per task.

## Issues Encountered

The first version of the source scan took the import path `@/lib/view-transition-names` for the CSS property. The pattern was narrowed before the commit, and the import line is now one of the allowed snippets.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 22-06 and later: a component that renders `ViewTransition` or `FigureTransition` (the contact sheet's tile) needs its row in `TRANSITION_SURFACES` in the same commit, or the registry test is red. Its row is page `region`, state `sheet`, family `photo`.
- Every exported function of `lib/view-transition-names.ts` must be a builder listed in `TRANSITION_FAMILIES`. A string constant such as `LAYOUT_SWITCH` is fine.
- The tile's link needs `data-photo-id`, or `restoreFocus` cannot find it.
- The accepted edge from the plan stands: with filters on, after a step to a hidden photo, Back, browser Forward and Back, focus goes to the h1.
- Focus on an opened tile is proven in Jest here. The browser rows, WebKit among them, are 22-08's.

---
*Phase: 22-region-page-refinements*
*Completed: 2026-12-30*

## Self-Check: PASSED

Both created files exist, the three task commits are on the branch, and the coverage block classifies without an error.
