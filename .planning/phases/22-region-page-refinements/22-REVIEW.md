---
phase: 22-region-page-refinements
reviewed: 2026-12-30T22:34:00Z
depth: standard
files_reviewed: 15
files_reviewed_list:
  - app/(site)/photos/regions/[region]/page.tsx
  - app/globals.css
  - components/photos/ExifStrip.tsx
  - components/photos/__tests__/plate-sheet.test.tsx
  - components/photos/__tests__/strip.test.tsx
  - components/photos/region/PlateKey.tsx
  - components/photos/region/PlateSheet.tsx
  - components/photos/region/RegionSequence.tsx
  - components/photos/region/SequenceFigure.tsx
  - components/photos/region/__tests__/map-jumps.test.tsx
  - e2e/photos-region.spec.ts
  - e2e/photos-sweep.spec.ts
  - lib/__tests__/region-layout.test.ts
  - lib/photos/region-layout.ts
  - lib/regions.ts
findings:
  critical: 0
  warning: 0
  info: 1
  total: 1
  necessity: 0
status: issues_found
---

# Phase 22: Code Review Report (second pass)

**Reviewed:** 2026-12-30T22:34:00Z
**Depth:** standard
**Files Reviewed:** 15, for what 8cdc67c and 5573f8a change since `d935239` (HEAD is `c691cc0`)
**Status:** issues_found

## Summary

No blocker and no warning. Both fixes do what they claim: WR-01 and WR-02 of the first pass (`22-REVIEW.pass-1.md`) are closed. One info finding is new. It is a side effect of the WR-01 fix that no photo of today reaches (IN-03).

IN-01 and IN-02 of the first pass stay open on Tim's word (`deferred-items.md`) and are not counted here.

**WR-01, measured in a browser.** The production build already in `.next` was served on a spare port. All 11 photo pages and the three region pages were read in Chromium at every width from 320 to 380 px. No page scrolled sideways and no line of the date, EXIF or position lists started with a separator. In the lines printed at 320, 360 and 374 px, every date was whole and only `Samsung Galaxy S23 Ultra Rear Wide Camera` broke inside. At 375 px the date breaks before the last word of the place, as the first pass recorded for the markup before the phase.

**WR-02, followed in a browser.** On Zermatt's contact sheet, with the link that a hidden photo gets put on a key row, Enter and a click both landed 16 px under the nav, at 390 and 1440 px, with the script chunks loaded and blocked. The next Tab reached the photo's link, and Back returned to the filtered URL. No live region has a filter, so the link itself was injected. That the page prints it is proven in Jest only (`map-jumps.test.tsx`).

**Also run.** The seven related Jest suites pass (314 tests), `tsc --noEmit` reports nothing, and ESLint gives only the known warning in `LightboxDialog.tsx:283`.

**Not run.** The e2e specs were read, not run. Nothing was checked in Firefox or WebKit.

**Traced without a finding:** the map and the photographs get the same query, so their states cannot differ; the link of a hidden photo is built from checked values only; the functions passed as `jumpHref` stay between Server Components; `max-[375px]` and `width < 375px` switch at the same width. The necessity rubric was read; no finding of that kind could be proven.

## Info

### IN-03: After a camera name of 33 characters or more, the separator would start the next line

**Classification:** INFO, because no photo reaches it: the longest camera name today is `Canon EOS 6D Mark II` (20 characters)
**File:** `app/globals.css:265-273`, with the separator from `components/photos/ExifStrip.tsx:63-69`
**Issue:** Below 375 px each name on line 1 is an inline block. At 320 px the column holds 34 characters, so after a name of 33 or more the ` ·` no longer fits. The browser may break between a box and the text after it, so the next line starts with the `·`. The same happens after any name that breaks inside, because its box then fills the column. The comment in `ExifStrip.tsx:38-41` rules that out ("a line wraps only after a separator, never inside a value or before a '·'"; its one exception is a break inside a name wider than the column).

`Samsung Galaxy S23 Ultra Rear Wide Camera`, the only name that breaks today, is a lens. It stands last on the line and has no separator, so nothing shows. A camera name of that length, followed by a lens, would show it.

No test would notice. The new sweep row says in its title that no photo page "starts a line with a separator", but it checks only the place and date line (`e2e/photos-sweep.spec.ts:263-281`).

**Confirmed by:** executed in a blank Chromium page with a 288 px column and characters 8.4 px wide, as on the site:

| Camera name, followed by the Canon lens | Now | With the fix below |
|---|---|---|
| 20 to 32 characters | `… Mark II ·` / lens | the same |
| 33 and 34 characters (made up) | `… Mark II` / `· EF24-105mm …` | `… Mark` / `II · EF24-105mm …` |
| the S23 name, 41 characters | `… Rear Wide` / `Camera` / `· EF24-105mm …` | `… Rear Wide` / `Camera · EF24-105mm …` |

**Fix:** make only the last name of the line a box. The first name starts its line anyway, so it does not need one:

```css
@utility exif-names {
  @media (width < 375px) {
    & > div:first-child dd > span:first-child {
      white-space: normal;
    }
    & > div:first-child dd:last-child > span:first-child {
      display: inline-block;
      max-width: 100%;
    }
  }
}
```

The cost is in the second row of the table: a camera name of 33 or 34 characters fits the column by itself, but breaks before its last word to keep the `·` with it. The rule was tried in the blank page only, not on the site. If it is not worth a change now, a line in `deferred-items.md` is enough.

---

_Reviewed: 2026-12-30T22:34:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
