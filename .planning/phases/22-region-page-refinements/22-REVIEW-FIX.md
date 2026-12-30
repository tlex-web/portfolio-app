---
phase: 22-region-page-refinements
fixed_at: 2026-12-30
review_path: .planning/phases/22-region-page-refinements/22-REVIEW.md
iteration: 1
findings_in_scope: 2
fixed: 2
skipped: 0
status: all_fixed
---

# Phase 22: Code Review Fix Report

**Source review:** 22-REVIEW.md (4 findings). Both warnings are fixed. The two info findings stay open and are recorded in `deferred-items.md`.

Asked whether to fix WR-01 as described and WR-02 with option A, each in its own commit, and to record IN-01 and IN-02, Tim answered on 2026-12-30: "yes, fix both warnings and record the info findings".

| Finding | Status | Commit | What changed |
|---------|--------|--------|--------------|
| WR-01 | fixed | `8cdc67c` | below 375 px the strip breaks after a separator, and a name breaks inside only when it is wider than the column |
| WR-02 | fixed, option A | `5573f8a` | a map link to a photo that a filter hides opens the sheet without filters at that photo |
| IN-01 | open | none | recorded in `deferred-items.md` |
| IN-02 | open | none | recorded in `deferred-items.md` |

## Fixed Issues

### WR-01: Below 375 px, dates and lens names break inside although they fit on their own line

**Commit:** 8cdc67c

The date is one unit, and its `·` stays with the place. A camera or lens name moves to the next line whole; only "Samsung Galaxy S23 Ultra Rear Wide Camera" is wider than the column and still wraps.

Two things differ from the fix the review proposed:

- The date uses no-break spaces, not two `nowrap` boxes. The boxes changed pixels of the date line in 22 of 44 comparisons with the old markup (11 photos at 375, 390, 768 and 1440 px, Chromium on Windows). With no-break spaces all 44 are identical, so no baseline picture should change. The visual jobs on Linux have not run on it yet.
- The rule for the names is a utility in `app/globals.css`, `exif-names`, so it adds nothing to the client JS.

New rows in `photos-sweep.spec.ts` check every photo page at 320 and 360 px. Against the build before the fix they named 9 and 10 broken dates. The sequence row in `photos-region.spec.ts` now measures the text and allows a break only in a value wider than the column.

### WR-02: In a filtered contact sheet, the map's badges and key rows lead nowhere for hidden photos

**Commit:** 5573f8a

`photoJumpHref` in `lib/photos/region-layout.ts` decides each link of the map: the photo's place on the page if it is shown, else the contact sheet without filters at that photo. The second is a page load, and Back returns to the filtered sheet. The map and the photographs read the same state, `regionLayoutState` in `lib/regions.ts`.

`map-jumps.test.tsx` checks every map link beside the nine made-up photos in five states, and the real region page. A row in `photos-region.spec.ts` follows such a link on Zermatt's page and lands at the tile. No live region has filters, so no page changes today.

## Verification

- Jest: every suite passes, `tsc` and ESLint are clean (ESLint's one known warning aside), and all repository guards pass.
- Chromium on a local production build: `photos-sweep`, `photos-region`, `photos-filters` (298 rows), `photos-lightbox` and `audit` (142 rows) pass.
- WebKit, in an older local build: the three line-break rows pass. The WR-02 row is tagged to skip WebKit on Windows.
- Firefox: not checked. This Playwright version's Firefox is not installed here. The closing run of 22-13 covers Firefox and Linux WebKit.
- Client JS of the local build: 3,938 B under the cap.
