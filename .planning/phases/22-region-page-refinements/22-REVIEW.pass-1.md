---
phase: 22-region-page-refinements
reviewed: 2026-12-30T22:02:02Z
depth: standard
files_reviewed: 46
files_reviewed_list:
  - app/(site)/photos/regions/[region]/page.tsx
  - components/photos/ExifStrip.tsx
  - components/photos/LightboxDialog.tsx
  - components/photos/PhotoViewer.tsx
  - components/photos/__tests__/lightbox-dialog.test.tsx
  - components/photos/__tests__/sequence-figure.test.tsx
  - components/photos/region/FigureTransition.tsx
  - components/photos/region/HeaderSlot.tsx
  - components/photos/region/LayoutSwitch.tsx
  - components/photos/region/MiniPlate.tsx
  - components/photos/region/PhotoTile.tsx
  - components/photos/region/RegionRail.tsx
  - components/photos/region/RegionSequence.tsx
  - components/photos/region/SegmentLink.tsx
  - components/photos/region/SequenceFigure.tsx
  - components/photos/region/SheetFilters.tsx
  - components/photos/region/__tests__/HeaderSlot.test.tsx
  - components/photos/region/__tests__/LayoutSwitch.test.tsx
  - components/photos/region/__tests__/MiniPlate.test.tsx
  - components/photos/region/__tests__/PhotoTile.test.tsx
  - components/photos/region/__tests__/SequenceFigure.test.tsx
  - components/photos/region/__tests__/SheetFilters.test.tsx
  - e2e/audit.spec.ts
  - e2e/helpers/region-injection.ts
  - e2e/photos-filters.spec.ts
  - e2e/photos-lightbox.spec.ts
  - e2e/photos-region.spec.ts
  - e2e/photos-sweep.spec.ts
  - e2e/service-worker.spec.ts
  - e2e/visual/README.md
  - e2e/visual/routes.spec.ts
  - lib/__tests__/client-graph.test.ts
  - lib/__tests__/image-sizes.test.ts
  - lib/__tests__/proxy.test.ts
  - lib/__tests__/region-layout.test.ts
  - lib/__tests__/region-rail.test.ts
  - lib/__tests__/regions.test.ts
  - lib/__tests__/saved-pages.test.ts
  - lib/__tests__/view-transition-names.test.tsx
  - lib/photos/image-sizes.ts
  - lib/photos/region-layout.ts
  - lib/photos/region-rail.ts
  - lib/regions.ts
  - lib/view-transition-names.ts
  - scripts/ci/client-js-budget.json
  - scripts/guards/smoke-tests.json
findings:
  critical: 0
  warning: 2
  info: 2
  total: 4
  necessity: 0
status: issues_found
---

# Phase 22: Code Review Report

**Reviewed:** 2026-12-30T22:02:02Z
**Depth:** standard
**Files Reviewed:** 46, for what `git diff 231d9fc HEAD` changes (HEAD is `2cd263d`)
**Status:** issues_found

## Summary

No blocker. One finding shows on real pages as soon as this phase is merged (neither commit is on `main` yet): the two fixes for the 320 px overflow (6d8cbfd, 24f206c) stop the sideways scroll, but below 375 px they also break dates and lens names that fit on a line of their own (WR-01). The other three only show once a region is large enough for the year and season filters, which no live region is. They should be settled before that happens.

**What was run.** The 27 Jest suites for the changed code pass (804 tests), and `tsc --noEmit` reports nothing. ESLint on the changed source and on the region, filter and lightbox specs gives one warning, the known one in `LightboxDialog.tsx:283` (`deferred-items.md`). The findings were checked with throwaway Jest and browser scripts outside the repository, since removed. No server was started and no build made, so the e2e specs were read, not run.

**Deferred items.** The three entries marked fixed hold for what they claim. WR-01 is a side effect of two of those fixes, not a claim that the overflow is back.

**Traced without a finding:** the query whitelist and the links built from it (nothing typed reaches a link), focus return by slug, the transition type and its `share` map, the generated mini plate stylesheet, the `sizes` strings against the CSS, the service worker and saved-pages handling of `?layout=grid`, the name registry test, the client-JS budget line and the pinned smoke test title. The necessity rubric was read; no finding of that kind could be proven.

## Warnings

### WR-01: Below 375 px, dates and lens names break inside although they fit on their own line

**Classification:** WARNING
**File:** `components/photos/ExifStrip.tsx:79-80`, `components/photos/ExifStrip.tsx:150-153`; also `components/photos/region/SequenceFigure.tsx:154`, which uses `EXIF_LINES`
**Issue:** Below 375 px, `whitespace-normal` applies to the whole ` · {date}` tail and to every camera and lens value. The comment at lines 41-43 gives as the reason that these values "are wider than the column". That is true of one value only: `Samsung Galaxy S23 Ultra Rear Wide Camera` (344 px). A date is at most about 210 px and the column at 320 px is 288 px. What was too wide was the last word of the place glued to the date (`Switzerland · 6 September 2021, 10:48`).

The result on the site's real photo pages with this branch, for windows of 320 and 360 px:

| Line | Before the phase | Now |
|---|---|---|
| matterhorn-from-zermatt, 360 px | `Zermatt,` / `Switzerland · 6 September 2021, 10:48` | `Zermatt, Switzerland · 6 September` / `2021, 10:48` |
| matterhorn-glacier-trail, 360 px | `Matterhorn Glacier Trail,` / `Zermatt · 7 September 2021, 10:58` | `Matterhorn Glacier Trail, Zermatt · 7` / `September 2021, 10:58` |
| matterhorn-glacier-trail, 320 px | `Matterhorn Glacier Trail,` / `Zermatt · 7 September 2021, 10:58` | `Matterhorn Glacier Trail, Zermatt` / `· 7 September 2021, 10:58` |
| Canon lens, 360 px | `Canon EOS 6D Mark II ·` / `EF24-105mm f/4L IS II USM` | `Canon EOS 6D Mark II · EF24-105mm f/4L` / `IS II USM` |

At 360 px the date is split on 10 of the 11 photo pages (all but the film scan), and none of those date lines overflowed there before. The third row also starts a line with a separator, which the same comment rules out. 10-UI-SPEC sets the rule: a line's parts are `whitespace-nowrap` spans joined at ` · `.

No test notices. `strip.test.tsx:117-122` ("the date in one nowrap tail") only looks for the class `whitespace-nowrap`, which is still there beside the override. The sequence row in `photos-region.spec.ts` protects exposure values only.

**Confirmed by:** executed. The place and date of all 11 photos, and the three camera and lens pairs, were laid out in a blank Edge page at the column widths of 320 and 360 px windows. The font was a monospace with JetBrains Mono's advance (0.6 em, 8.4 px at 14 px), so the breaks are the same, but the page itself was not loaded.

**Fix:** let the line break at the separator and keep the date whole. This removes the overflow too, and from 375 px the outer span is `nowrap` as before, so no baseline should change:

```tsx
<span data-strip-date="" className="whitespace-nowrap max-[375px]:whitespace-normal">
  <span className="whitespace-nowrap">{' ·'}</span>{' '}
  <span className="whitespace-nowrap">{strip.placeDate.date}</span>
</span>
```

For the names, wrap only what is wider than the column. An inline block moves to the next line whole and breaks inside only when it has to:

```ts
export const EXIF_LINES =
  'font-mono text-sm text-ink tabular-nums max-[375px]:[&>div:first-child_dd>span:first-child]:inline-block max-[375px]:[&>div:first-child_dd>span:first-child]:max-w-full max-[375px]:[&>div:first-child_dd>span:first-child]:align-top max-[375px]:[&>div:first-child_dd>span:first-child]:whitespace-normal';
```

In the same blank page, at 320 and 360 px, neither form overflowed. The dates stayed whole (tried with the places Zermatt and Matterhorn Glacier Trail) and only the S23 lens broke. Two things to watch:

- The row "a camera line wraps inside the column on a narrow window" counts lines with `getClientRects()` on the span. An inline block has one rect, so the row must measure with a `Range` over the text.
- The class string costs some client bytes. A selector in `app/globals.css` would cost none.

Add a check that no date wraps at 320 and 360 px, and correct the comments at lines 41-43 and 73-78.

### WR-02: In a filtered contact sheet, the map's badges and key rows lead nowhere for hidden photos

**Classification:** WARNING
**File:** `components/photos/region/RegionSequence.tsx:174-187`, `app/(site)/photos/regions/[region]/page.tsx:127-134`, `app/(site)/photos/regions/[region]/page.tsx:168-171`
**Issue:** Not reachable on a live page today, because no region has filters. A filter leaves tiles out, and with them their `id="photo-{slug}"`. The page passes every pin to `PlateSheet` and `PlateKey` whatever the query says, so the links `#photo-{slug}` of the hidden photos stay without a target. A press changes the hash and nothing else: no scroll and no focus move. The key rows are the keyboard and screen-reader way to a photo, so this affects those visitors most.

It contradicts D-14 ("The big map's badges and key rows jump to the tiles"), and neither the UI-SPEC nor `deferred-items.md` mentions the case.

State and result, with the nine made-up photos of `region-injection.ts`:

| Query | Key rows | Without a target |
|---|---|---|
| `?layout=grid` | 9 | 0 |
| `?layout=grid&year=2021` | 9 | 5 |
| `?layout=grid&year=2019&season=summer` | 9 | 9 |

The tests cannot show it. `serveInjectedRegion` replaces only the photograph section, so the map beside the made-up tiles is Zermatt's real one, and no row follows a badge or key row there.

**Confirmed by:** executed for the key rows (`PlateKey` with all pins beside `RegionPhotographs` in Jest, counting anchors without an element of that id). The badges are traced: `PlateSheet.tsx:125` builds the same link from the same pins.

**Fix:** work out the state once in the page and give a hidden photo a link that clears the filter first. A shown photo keeps its plain anchor:

```tsx
// page.tsx: one state for the map and the photographs
const state = regionLayoutView({
  base: regionHref(region.id),
  photos: regionPhotoTags(region.id),
  params: await searchParams,
});
const jumpHref = (slug: string) =>
  state.shown.includes(slug)
    ? `#photo-${slug}`
    : `${regionLayoutHref(state.sequenceHref, { layout: 'grid' })}#photo-${slug}`;
```

`PlateKey` and `PlateSheet` then take the href per pin. Marking those rows as unavailable would work as well. That is a design choice for Tim, so if the fix waits, record it in `deferred-items.md` with the other conditions for the first live filter.

## Info

### IN-01: "Show all photographs" drops the keyboard focus to the body

**Classification:** INFO, because no live page reaches it and 22-10-SUMMARY names it as an untested limit
**File:** `components/photos/region/SheetFilters.tsx:77-86`
**Issue:** The link sits in the box that its own press removes. At `?layout=grid&year=2019&season=summer`, with the focus on the link, the next state unmounts `EmptySheet` and `document.activeElement` becomes `body`. A keyboard visitor starts again at the top of the page. 22-10-SUMMARY says the focus cannot stay and that where it goes was not tested; this is the answer. The e2e row for the link does not see it, because scripts are blocked there and the press is a full page load.

Confirmed by executing: Jest, focus on the link, re-render with the next state. The soft navigation itself was not run in a browser.

**Fix:** keep an element mounted that can take the focus. Without client code, the `All` segments can already do this job, so the box could drop its link and point to the filter row. Otherwise a small client handler moves the focus to the `h2`. Record the choice in `deferred-items.md`, because the SUMMARY is easy to miss when the first region gets filters.

### IN-02: A filter change that leaves the same number of photos is not announced

**Classification:** INFO, because no live page reaches it and the pressed link still states its new `aria-current`
**File:** `components/photos/region/RegionSequence.tsx:91-111`
**Issue:** The count line is the only thing that announces a choice, and its text holds the number but not the filter. With the made-up photos, going from `year=2019&season=autumn` to `year=2021&season=autumn` shows two other photos, while the line reads `2 of 9 photographs, lowest first, shown as a contact sheet` before and after. The status element gets no change at all, so a live region has nothing to say. 22-UI-SPEC Contract 4 says that after a choice "the count line announces the new number".

Confirmed by executing: Jest with a `MutationObserver` on the status element counted 0 mutations. No screen reader was used.

**Fix:** put the chosen labels, which `state.chosen` already holds, into the part for screen readers:

```tsx
<span className="sr-only">
  {state.layout === 'grid' ? ', shown as a contact sheet' : ', shown as a sequence'}
  {state.chosen.length > 0 && `, ${state.chosen.join(' and ')}`}
</span>
```

This adds words to approved copy, so it needs Tim's yes.

---

_Reviewed: 2026-12-30T22:02:02Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
