---
phase: 22-region-page-refinements
verified: 2026-12-30T23:29:51Z
status: human_needed
score: 9/10 must-haves verified
covered_files:
  - ".planning/phases/22-region-page-refinements/22-01-PLAN.md"
  - ".planning/phases/22-region-page-refinements/22-01-SUMMARY.md"
  - ".planning/phases/22-region-page-refinements/22-02-PLAN.md"
  - ".planning/phases/22-region-page-refinements/22-02-SUMMARY.md"
  - ".planning/phases/22-region-page-refinements/22-03-PLAN.md"
  - ".planning/phases/22-region-page-refinements/22-03-SUMMARY.md"
  - ".planning/phases/22-region-page-refinements/22-04-PLAN.md"
  - ".planning/phases/22-region-page-refinements/22-04-SUMMARY.md"
  - ".planning/phases/22-region-page-refinements/22-05-PLAN.md"
  - ".planning/phases/22-region-page-refinements/22-05-SUMMARY.md"
  - ".planning/phases/22-region-page-refinements/22-06-PLAN.md"
  - ".planning/phases/22-region-page-refinements/22-06-SUMMARY.md"
  - ".planning/phases/22-region-page-refinements/22-07-PLAN.md"
  - ".planning/phases/22-region-page-refinements/22-07-SUMMARY.md"
  - ".planning/phases/22-region-page-refinements/22-08-PLAN.md"
  - ".planning/phases/22-region-page-refinements/22-08-SUMMARY.md"
  - ".planning/phases/22-region-page-refinements/22-09-PLAN.md"
  - ".planning/phases/22-region-page-refinements/22-09-SUMMARY.md"
  - ".planning/phases/22-region-page-refinements/22-10-PLAN.md"
  - ".planning/phases/22-region-page-refinements/22-10-SUMMARY.md"
  - ".planning/phases/22-region-page-refinements/22-11-PLAN.md"
  - ".planning/phases/22-region-page-refinements/22-11-SUMMARY.md"
  - ".planning/phases/22-region-page-refinements/22-12-PLAN.md"
  - ".planning/phases/22-region-page-refinements/22-12-SUMMARY.md"
  - ".planning/phases/22-region-page-refinements/22-13-PLAN.md"
  - ".planning/phases/22-region-page-refinements/22-13-SUMMARY.md"
  - "app/(site)/photos/regions/[region]/page.tsx"
  - "app/globals.css"
  - "components/photos/ExifStrip.tsx"
  - "components/photos/LightboxDialog.tsx"
  - "components/photos/PhotoViewer.tsx"
  - "components/photos/__tests__/lightbox-dialog.test.tsx"
  - "components/photos/__tests__/plate-sheet.test.tsx"
  - "components/photos/__tests__/sequence-figure.test.tsx"
  - "components/photos/__tests__/strip.test.tsx"
  - "components/photos/region/FigureTransition.tsx"
  - "components/photos/region/HeaderSlot.tsx"
  - "components/photos/region/LayoutSwitch.tsx"
  - "components/photos/region/MiniPlate.tsx"
  - "components/photos/region/PhotoTile.tsx"
  - "components/photos/region/PlateKey.tsx"
  - "components/photos/region/PlateSheet.tsx"
  - "components/photos/region/RegionRail.tsx"
  - "components/photos/region/RegionSequence.tsx"
  - "components/photos/region/SegmentLink.tsx"
  - "components/photos/region/SequenceFigure.tsx"
  - "components/photos/region/SheetFilters.tsx"
  - "components/photos/region/__tests__/HeaderSlot.test.tsx"
  - "components/photos/region/__tests__/LayoutSwitch.test.tsx"
  - "components/photos/region/__tests__/MiniPlate.test.tsx"
  - "components/photos/region/__tests__/PhotoTile.test.tsx"
  - "components/photos/region/__tests__/SequenceFigure.test.tsx"
  - "components/photos/region/__tests__/SheetFilters.test.tsx"
  - "components/photos/region/__tests__/map-jumps.test.tsx"
  - "e2e/audit.spec.ts"
  - "e2e/helpers/region-injection.ts"
  - "e2e/photos-filters.spec.ts"
  - "e2e/photos-lightbox.spec.ts"
  - "e2e/photos-region.spec.ts"
  - "e2e/photos-sweep.spec.ts"
  - "e2e/service-worker.spec.ts"
  - "e2e/visual/README.md"
  - "e2e/visual/routes.spec.ts"
  - "lib/__tests__/client-graph.test.ts"
  - "lib/__tests__/image-sizes.test.ts"
  - "lib/__tests__/proxy.test.ts"
  - "lib/__tests__/region-layout.test.ts"
  - "lib/__tests__/region-rail.test.ts"
  - "lib/__tests__/regions.test.ts"
  - "lib/__tests__/saved-pages.test.ts"
  - "lib/__tests__/view-transition-names.test.tsx"
  - "lib/photos/image-sizes.ts"
  - "lib/photos/region-layout.ts"
  - "lib/photos/region-rail.ts"
  - "lib/regions.ts"
  - "lib/view-transition-names.ts"
  - "scripts/ci/client-js-budget.json"
  - "scripts/guards/smoke-tests.json"
  - "scripts/guards/test-count.baseline.json"
covered_digest: "v5:sha256:1fedc8e56c51d5b9fff966596589a79ae2c0b3a01ddcbed5e9c4be0055cd945e"
behavior_unverified: 1
overrides_applied: 0
behavior_unverified_items:
  - truth: "A visitor can switch to the contact sheet and back with a screen reader, and hears the switch once, from the count line (success criterion 3, screen-reader clause; 22-07)"
    test: "On Zermatt's region page, with a screen reader on (NVDA or VoiceOver), press Enter on \"Contact sheet\" and then on \"Sequence\""
    expected: "Each press is announced once, from the count line: \"7 photographs, lowest first, shown as a contact sheet\", then \"shown as a sequence\". Nothing else is read twice"
    why_human: "Automated checks prove the live region and its text, not the speech"
coincidental_reliance_items:
  - truth: "The header picture and its control row are on the first screen of a low window (success criterion 1)"
    reason: undeclared-precondition
    harden: "The reserve assumes the nav is as high as --nav-h (64px), which is true at a 16px default text size only, because the nav is h-16 (rem). Declare --nav-h as 4rem (app/globals.css:53) and run the browser rows again"
human_verification:
  - test: "On Zermatt's region page, with a screen reader on (NVDA or VoiceOver), press Enter on \"Contact sheet\" and then on \"Sequence\""
    expected: "Each press is announced once, from the count line: \"7 photographs, lowest first, shown as a contact sheet\", then \"shown as a sequence\". Nothing else is read twice"
    why_human: "Automated checks prove the live region and its text, not the speech"
---

# Phase 22: Region Page Refinements Verification Report

**Phase Goal:** On every region page the header picture or loop and its Pause control fit on the first screen, a mini plate shows where the current photo was taken, and visitors can switch to a contact sheet and, where a region is large enough, filter by tag. All of it renders on the server with almost no new client JS.
**Verified:** 2026-12-30T23:29:51Z
**Status:** human_needed
**Re-verification:** No, initial verification

No gap was found. One item is left for a person: nobody has listened to the layout switch with a screen reader yet.

## Goal Achievement

The code was checked at HEAD `b6ca3d5`. `git diff dec7c41 HEAD` shows no difference outside `.planning`, so the closing run judged the same code. The browser probes of this report ran against the production build on `localhost:3222` in Edge (Playwright, scripts in `C:/Users/tim/.claude/jobs/3b1200d1/tmp/verify22`).

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | SC1 (VIDEO-04): at 1440 x 800 and other low windows the header picture or loop and its 44 px row are on the first screen; CLS 0; `sizes` follows; phones stay full-bleed | VERIFIED (coincidental-reliance) | Own probe, all three regions: row and Pause button end at least 4 px inside the window at 1440x800, 1440x720, 1280x720, 1024x768, 1440x552, 1366x641, 1536x730, 1920x960; box and row have equal edges; CLS 0; resolved `sizes` is the drawn width or at most 10 px (scrollbar gutter) above it; 375 and 390 wide are full-bleed. Read "other low windows" as the approved UI-SPEC does, see "Limits of criterion 1" |
| 2 | SC2 (REGION-08): a sticky mini plate marks the current photo, and it never covers the focus restored after the lightbox closes | VERIFIED | Own probe: the lit spot holds the photo at the window's centre on all 11 photos at 1440x800, 1024x768 and 768x640, also after a soft switch to the sheet and back and after two "next region" navigations. 40 lightbox closes (Escape, Back, button; five windows; both layouts) left focus on the shown photo, unobscured, below the nav and clear of the plate |
| 3 | SC3 (REGION-09): switch to a contact sheet of uncropped tiles in altitude order and back, by mouse, keyboard or screen reader; `?layout=grid`, no history entry | PRESENT_BEHAVIOR_UNVERIFIED (screen-reader clause only) | Verified for mouse and keyboard: history length stays 3, scroll position and focus stay, the four heading-row boxes do not move, 7 tiles in altitude order at their own ratios, canonical is the plain path, and it works without JavaScript. Group, links, `aria-current` and the `role="status"` count line are present. No screen reader has read them |
| 4 | SC4 (PHOTO-09): filters only when one fixed rule says they split the photos, state in the URL, injected-data tests on both sides, no live region meets the rule | VERIFIED | `filterShows` (8 photos, 2 values with 2 each) in `lib/photos/region-layout.ts`; `SheetFilters.tsx` wired through `RegionPhotographs`; boundary rows in Jest pass; `?layout=grid&year=2021&season=autumn` on live Zermatt shows 7 tiles and no filter row. See "Filters" below |
| 5 | Goal: all of it renders on the server with almost no new client JS (D-21) | VERIFIED | No new `'use client'` file in the diff; MiniPlate, PhotoTile, LayoutSwitch, SegmentLink and SheetFilters are Server Components. CI figure 1,841,930 B: the Build and Smoke log of run 52854740960 says 3,938 B are left under the cap of 1,845,868 B |
| 6 | D-22: a second carrier of a view-transition name turns a test red | VERIFIED | `lib/view-transition-names.ts` is the builder both halves of the morph use; its test passes. 22-01 records the mutations |
| 7 | Contact sheet from 6 photos on; number, title and altitude under each tile; no rail on the sheet; map badges and key rows reach the tiles (D-10, D-12, D-14) | VERIFIED | Own probe: switch on Zermatt only, `?layout=grid` on Ortler and Saalfelden gives the sequence; captions read "1 · Matterhorn from Zermatt · 1,617 m" and so on; no rail or mini plate on the sheet; all 14 map links resolve to a tile |
| 8 | Opening a photo still morphs; a layout switch starts no view transition | VERIFIED | Own probe: 0 `startViewTransition` calls over four switches, 1 on opening a tile. The switch rows require the API and pass in three engines in the closing run |
| 9 | `?layout=grid` only for the exact value, plain canonical, never redirected, offline as saved (D-15, 22-08) | VERIFIED | Own probe: `GRID`, a repeated parameter and `?view=grid` give the sequence, each with the plain canonical. proxy and saved-pages Jest rows pass; the offline row passed in the closing run (Chromium only) |
| 10 | D-23, D-24, D-26: baselines per cause, one draft pull request with green checks, one green full suite on its code | VERIFIED | Run 52855993003 read from GitHub (five jobs green). PR #185 is open, draft, mergeable, head `dec7c41`, all checks pass. The hand-started runs on `ci/22-*` are exactly the eight planned ones, each on its first attempt. 30 region PNGs are committed, the three 1440x800 and three sheet shots among them |

**Score:** 9/10 truths verified (1 present, behavior-unverified)

### Limits of criterion 1

Both limits are in the approved UI-SPEC, and no override is recorded for them.

- **Below 552 px of window height the row is not on the first screen.** The box stops at 384 x 216 px and the row ends at y = 537 (measured at 720x450 and 844x390). UI-SPEC "Tim's answers" 2 records his reply: "Yes, 552 px (Recommended)".
- **Zermatt at 640 to 644 px of window width is over the fold.** Measured here: 45 px over at 552 px of height, 8 to 11 px at 700 px. 645 px and up fits. The Share button wraps and the header band grows. UI-SPEC Contract 1 names this case and accepts it because Zermatt has no Pause button. The 22-02 truth "at every window from 640 px wide and 552 px high" is therefore not literally true for these widths.
- Below 640 px only the phone layout applies (D-03). A short window narrower than that can leave the row below the fold (639x552: 123 px over).

A larger browser text size is a third case, under "Anti-Patterns Found". It is not in the UI-SPEC, and nobody has accepted it.

### Filters

No live page shows the filters. The filter rows are proven on injected data only: the injected page is static markup in a rewritten page answer and runs no scripts. "A filter change starts no view transition" is proven in Jest only (the transition type of the filter links). The focus staying on the pressed segment is also proven in Jest only for filters; the live layout switch, which uses the same link component, shows it in a browser.

### Record of the phase (D-20, D-26)

Copied word for word from 22-13-SUMMARY.md:

Full suite record: run 52855993003 on dec7c41938eaf3beb7ec6d04d14965e3f0299aa0, Full suite (all), chromium 934, firefox 834, webkit 832, Visual Regression PASS, Performance Budgets PASS

Client JS: 1,841,930 B in 24 files, 158 B more than the base of 1,841,772 B, inside the 4,096 B of Phase 22 (CI run 52854740960)

Filters: no live page shows them; e2e/photos-filters.spec.ts "Live region pages show no filter" proves it for every region in three engines. Not observed in a browser: that a filter change starts no view transition (UI-SPEC Contract 3), because the page with injected photos runs no scripts; Jest checks the transition type of the filter links, and e2e/photos-region.spec.ts watches the layout switch, which uses the same link

How they were checked:

- **Full suite:** run id, SHA, branch `ci/22-13`, title and the five job conclusions from `gh run view`; the totals 934, 834 and 832 passed, and 152 visual tests, from the job logs.
- **Client JS:** cap minus the logged headroom gives 1,841,930 B, 158 B over the base; the base has 24 files and the log reports a file-count change of 0.
- **Filters:** the quoted rows exist in `e2e/photos-filters.spec.ts:368-383`, loop over every region id and carry no engine tag; `SegmentLink.tsx` and `EmptySheet` set the transition type.

### Rows that run in Chromium only

Eight rows of this phase (22-12-SUMMARY; 22-VALIDATION "What Runs in Chromium Only"):

1. The morph from a contact-sheet tile into the lightbox.
2. Restored focus beside the mini plate at 1440 x 800.
3. Restored focus beside the mini plate at 1024 x 768.
4. Restored focus on the sheet at 1440 x 800.
5. Restored focus on the sheet at 720 x 450.
6. Restored focus on the sheet at 375 x 667.
7. The layout-shift check of Saalfelden's first screen (only Chromium reports layout shifts).
8. The offline press on "Contact sheet".

All pictures (Visual Regression) are Chromium only as well. 22-VALIDATION counts 18 of the 20 focus-after-close rows as Chromium only, older rows included. The sheet's open, step and close rows and the hidden-photo row are not Chromium only.

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `components/photos/region/HeaderSlot.tsx` | width cap for both header kinds | VERIFIED | used by the region page |
| `components/photos/region/MiniPlate.tsx` | mini plate and its stylesheet | VERIFIED | child of `RegionRail`, lit by `data-rail-current` |
| `components/photos/region/PhotoTile.tsx`, `LayoutSwitch.tsx`, `SegmentLink.tsx` | sheet tile and switch | VERIFIED | rendered by `RegionPhotographs` |
| `components/photos/region/SheetFilters.tsx` | filter row and empty result | VERIFIED | wired; renders on no live page by design |
| `lib/photos/region-layout.ts`, `region-rail.ts`, `image-sizes.ts` | pure rules | VERIFIED | read by the page and components |
| `lib/view-transition-names.ts` | name registry | VERIFIED | both morph halves import it |
| All `must_haves.artifacts` of the 13 plans | | VERIFIED | `verify.artifacts` passes on every plan |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| region page | `RegionSequence` | awaited `searchParams` | WIRED | the map reads the same state (`regionLayoutState`, `photoJumpHref`) |
| `MiniPlate` | `RegionRail` | CSS on `data-rail-current` | WIRED | observed in the browser |
| `SegmentLink` | `FigureTransition` | `LAYOUT_SWITCH` mapped to `none` | WIRED | observed in the browser |
| `LightboxDialog` | tiles and figures | `data-photo-id` | WIRED | 40 closes observed |
| `e2e/visual/routes.spec.ts` | `HeaderSlot.tsx` | the 1440x800 shots | WIRED (manual) | `verify.key-links` misses it (22-03): the name is built from `${width}x${height}`, so the text "1440x800" is not in the source. The loop and the three PNGs exist |
| all other `key_links` | | | WIRED | `verify.key-links` passes |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| MiniPlate | `sheet.pins`, `sheet.contours` | `regionPlateSheet(id)`, generated photo data | Yes | FLOWING |
| Contact sheet | `views`, `state.shown` | `regionPhotoViews(id)`, `regionLayoutState` | Yes, 7 real tiles | FLOWING |
| SheetFilters | `state.filters` | `regionPhotoTags(id)` | Real tags; empty on every live region by the rule | FLOWING |
| HeaderSlot | cover or loop | `regionCover`, `regionLoop` | Yes | FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Phase's Jest files | `npx jest` on the rule, registry, sizes, rail, proxy, saved-pages and `components/photos` | 27 suites, 815 passed | PASS |
| Header on the first screen, CLS, `sizes` | `p1.cjs`, `p2.cjs`, `p6.cjs` | as in truth 1 and "Limits" | PASS |
| Mini plate follows the photo | `p3.cjs` | every photo matched, no console error | PASS |
| Focus after the lightbox | `p4.cjs` | 40 of 40 | PASS |
| Switch, odd parameters, no JavaScript | `p5.cjs` | as in truths 3, 7, 8, 9 | PASS |

The Playwright specs were not run again here; their evidence is run 52855993003 on the same code.

### Probe Execution

Not applicable. The phase declares no `probe-*.sh`.

### Requirements Coverage

The union of the `requirements` fields of the 13 plans is VIDEO-04, REGION-08, REGION-09, PHOTO-09. REQUIREMENTS.md maps exactly these four to Phase 22. None is orphaned.

| Requirement | Source Plans | Description | Status | Evidence |
|-------------|--------------|-------------|--------|----------|
| VIDEO-04 | 02, 03, 13 | header and control row on the first screen | SATISFIED | truth 1, with the limits above |
| REGION-08 | 01, 04, 05, 08, 12, 13 | sticky mini plate, restored focus never covered | SATISFIED | truth 2 |
| REGION-09 | 01, 06, 07, 08, 09, 12, 13 | contact sheet, `?layout=grid`, keyboard and screen reader | NEEDS HUMAN | truth 3: screen reader not yet heard |
| PHOTO-09 | 01, 08, 10, 11, 12, 13 | filters only when useful, in the URL, injected data | SATISFIED | truth 4 |

REQUIREMENTS.md already marks all four Complete. For REGION-09 the screen-reader part rests on markup only until the check below is done.

### Test Quality Audit

| Test File | Linked Req | Skipped | Circular | Assertion Level | Verdict |
|-----------|-----------|---------|----------|-----------------|---------|
| `e2e/photos-region.spec.ts` | VIDEO-04, REGION-08, REGION-09 | 0 | No | Value and behavioral | OK |
| `e2e/photos-lightbox.spec.ts` | REGION-08, REGION-09 | 0 (engine tags above) | No | Behavioral | OK |
| `e2e/photos-filters.spec.ts` | PHOTO-09 | 0 | Partly: expected choices come from `regionLayoutView`; literal rows anchor them | Behavioral | OK |
| `lib/__tests__/region-layout.test.ts`, `SheetFilters.test.tsx` | PHOTO-09, REGION-09 | 0 | No | Value | OK |

Two security assertions have no test (22-VALIDATION "Gaps of the Validation": the slug escape in `markOf`, and no production import of the made-up photos). Both hold in the code today.

### Anti-Patterns Found

No `TBD`, `FIXME`, `XXX`, `TODO` stub, skipped test or new `console.` call in the changed files.

| File | Line | Finding | Severity | Impact |
|------|------|---------|----------|--------|
| `app/globals.css` | 53 | `--nav-h` is `64px`, the nav is rem. Confirmed here on Saalfelden: with a 24px default text size the Pause button ends 9 px below a 1440x800 window and 37 px below 1024x768; at 20px it is 3 px inside | Warning | Outside the criterion as measured (16px). Recorded in `deferred-items.md`; 22-UI-REVIEW says Tim has not been asked |
| `components/photos/region/PhotoTile.tsx` | caption | Saalfelden's "ground ... approx." labels need 168 px, wider than a phone tile | Warning | No page shows it: Saalfelden has no sheet |
| `SheetFilters.tsx`, `RegionSequence.tsx` | | IN-01: "Show all photographs" drops focus. IN-02: a filter change with an equal count is not announced | Warning | No live page has filters; to fix before the first one |
| `app/globals.css` | exif-names | IN-03: separator can start a line after a very long camera name | Info | No photo reaches it |
| `components/photos/LightboxDialog.tsx` | | lint warning on `openedSlug.current` | Info | none |
| (mini plate) | | With the last photo centred, the upper part of the plate slides under the nav (top at 13 to 29 px) because the sticky column ends with the last figure | Info | The lit spot stayed visible in every case probed (four windows, three regions) |

### Decision Coverage

All trackable CONTEXT.md decisions are honored by shipped artifacts. (24 of 24; non-blocking check.)

### Human Verification Required

### 1. Layout switch with a screen reader

**Test:** On Zermatt's region page, with a screen reader on (NVDA or VoiceOver), press Enter on "Contact sheet" and then on "Sequence".
**Expected:** Each press is announced once, from the count line: "7 photographs, lowest first, shown as a contact sheet", then "shown as a sequence". Nothing else is read twice.
**Why human:** Automated checks prove the live region and its text, not the speech.

When judging it: Next's route announcer may also read the region's name ("Zermatt, Switzerland"). `deferred-items.md` records that Tim accepted this as a known limit on 2026-12-30 ("yes accept the announcement"), so that alone is no failure. 22-13-SUMMARY also suggests opening a photo from the sheet in the same sitting.

### Not part of this verification

Merging pull request #185 is Tim's step. It releases to production and is no check of the phase goal. The pull request's head is `dec7c41`; the planning commits after it are not on that branch yet.

### Gaps Summary

No gap. The four success criteria are built, wired and observed in a browser, apart from what a screen reader actually says on the layout switch. Criterion 1 holds within the limits of the approved UI-SPEC and at the default text size.

---

_Verified: 2026-12-30T23:29:51Z_
_Verifier: Claude (gsd-verifier)_
