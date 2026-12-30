# Phase 22: Region Page Refinements - Pattern Map

**Mapped:** 2026-12-30, on `76b5fcf`
**Files analyzed:** 41 (14 new, 27 edited)
**Analogs found:** 41 / 41, all tracked. One is only partial: no spec renders React into a page answer today

Line numbers are from today's files. For an edited file the analog is usually the file itself, so the excerpt shows the code that changes. Design values come from `22-UI-SPEC.md`, technical choices from `22-RESEARCH.md`.

---

## Where the code differs from RESEARCH or the UI-SPEC

| # | Document says | Code says | Do |
|---|---------------|-----------|----|
| X1 | RESEARCH: `lib/photos/region-layout.ts` is "Pure, no data import", and URLs come from `regionHref(id)` | `lib/photos/routes.ts:21` imports `@/data/photos/editorial`, so importing `regionHref` pulls in editorial copy | Let the href function take the base path, `regionHref(id)`, as an argument. Then the module has no import, like `lib/route-log.ts`. Importing `regionHref` also works, but only while no client file imports the module |
| X2 | UI-SPEC Contract 4: the empty box is "in the look of `/roadmap`'s empty state: `rounded-sm`" with an `h3` and an outlined link | `app/(site)/roadmap/page.tsx:103-116` has `rounded-lg`, an `h2` and a filled accent link | The UI-SPEC wins. Copy the structure, not these three details |
| X3 | RESEARCH: `miniPlateMinRem` goes into `region-rail.ts`; +13 B for the rail | `RegionRail.tsx:4`, a client file, imports from `region-rail.ts`. In the prototype the function sat in `MiniPlate.tsx`, so this placement was not measured | Keep the placement. An unused export should be dropped; confirm with `budget:client-js` |
| X4 | The same for new constants in `image-sizes.ts` | `PhotoViewer.tsx:36` (client) imports `stageSizes` from it | Named exports only, no top-level work. Confirm with `budget:client-js` |
| X5 | RESEARCH: a saved-pages row for `?layout=grid` is new | `lib/__tests__/saved-pages.test.ts:195-197` already proves the general case with `?x=1` | Add the `?layout=grid` row beside it; do not rewrite the old one |
| X6 | UI-SPEC: a zero segment is "not a tab stop" | `/roadmap`'s zero segments are buttons that stay focusable (`RouteLogFilters.tsx:71-72`) | Take the `DISABLED` look only. Render `<a role="link" aria-disabled="true">` without `href` |
| X7 | RESEARCH Finding 9: the injection recipe is "tested" | The prototype folder holds no spec or helper with it, and RESEARCH A4 says the section-wide variant is untested | Prove the helper with one small test before writing the other filter rows. Playwright 1.66.1 does compile JSX with the React runtime (`babelBundle.js` `jsxPlugin`), and `renderToStaticMarkup` accepts `ViewTransition` in React 19.3.1; both checked |

Everything else checked in RESEARCH's file and line references is correct.

---

## File Classification

### Source

| File | New? | Role | Data flow | Closest analog | Match |
|------|------|------|-----------|----------------|-------|
| `lib/view-transition-names.ts` | new | utility | transform | `lib/photos/routes.ts:23-27`, `lib/route-log.ts` | role |
| `lib/photos/region-layout.ts` | new | utility (URL model) | transform | `lib/route-log.ts` | exact |
| `lib/photos/image-sizes.ts` | edit | utility | transform | itself, 24-118 | exact |
| `lib/photos/region-rail.ts` | edit | utility | transform | itself, 25-47 | exact |
| `lib/regions.ts` | edit | model (server) | transform | itself, 459-462 and 418-420 | exact |
| `components/photos/region/HeaderSlot.tsx` | edit | component (server) | request-response | itself, 47 and 81 | exact |
| `components/photos/region/MiniPlate.tsx` | new | component (server) | request-response | `components/photos/region/PlateSheet.tsx` | exact |
| `components/photos/region/RegionRail.tsx` | edit | component (client) | event-driven | itself, 35 and 81-93 | exact |
| `components/photos/region/LayoutSwitch.tsx` | new | component (server) | request-response | `components/roadmap/RouteLogFilters.tsx` (look), `roadmap/page.tsx:109-116` (link) | role |
| `components/photos/region/PhotoTile.tsx` | new | component (server) | request-response | `components/photos/region/SequenceFigure.tsx` | exact |
| `components/photos/region/SheetFilters.tsx` | new | component (server) | request-response | `components/roadmap/RouteLogFilters.tsx` | role |
| `components/photos/region/RegionSequence.tsx` | edit | component (server) | request-response | itself; `roadmap/page.tsx` | exact |
| `components/photos/region/FigureTransition.tsx` | edit | component (client) | event-driven | itself, 32-38 | exact |
| `components/photos/PhotoViewer.tsx` | edit (one import, one name) | component (client) | event-driven | itself, 637 | exact |
| `components/photos/LightboxDialog.tsx` | edit | component (client) | event-driven | itself, 169-190, 204-206, 239, 280 | exact |
| `app/(site)/photos/regions/[region]/page.tsx` | edit | route | request-response | `app/(site)/roadmap/page.tsx:58-65` | exact |

### Tests, helpers, config

| File | New? | Role | Data flow | Closest analog | Match |
|------|------|------|-----------|----------------|-------|
| `lib/__tests__/view-transition-names.test.tsx` | new | test | batch (source scan) | `lib/__tests__/photo-routes.test.ts:183-203` | exact |
| `lib/__tests__/region-layout.test.ts` | new | test | transform | `lib/__tests__/route-log.test.ts` | exact |
| `lib/__tests__/image-sizes.test.ts` | edit | test | transform | itself | exact |
| `lib/__tests__/region-rail.test.ts` | edit | test | transform | itself, 18-38 | exact |
| `lib/__tests__/proxy.test.ts`, `saved-pages.test.ts` | edit | test | transform | 653-658; 195-197 | exact |
| `lib/__tests__/regions.test.ts` | edit | test | transform | itself | exact |
| `components/photos/region/__tests__/MiniPlate.test.tsx` | new | test | request-response | `components/photos/__tests__/plate-sheet.test.tsx` | exact |
| `components/photos/region/__tests__/PhotoTile.test.tsx` | new | test | request-response | `.../__tests__/SequenceFigure.test.tsx:82-156` | exact |
| `components/photos/region/__tests__/{LayoutSwitch,SheetFilters}.test.tsx` | new (2) | test | request-response | `SequenceFigure.test.tsx:158-184`, `RouteLogFilters.test.tsx` | role |
| `components/photos/region/__tests__/{HeaderSlot,SequenceFigure}.test.tsx` | edit (2) | test | request-response | themselves | exact |
| `components/photos/__tests__/{sequence-figure,lightbox-dialog}.test.tsx` | edit (2) | test | transform / event-driven | themselves | exact |
| `e2e/helpers/region-injection.ts` | new | utility (test) | file-I/O, transform | `e2e/service-worker.spec.ts:95-99`, `e2e/helpers/photo-fixtures.ts` | partial |
| `e2e/photos-filters.spec.ts` | new | test | request-response | `e2e/roadmap.spec.ts:385-418` | role |
| `e2e/photos-region.spec.ts`, `photos-lightbox.spec.ts`, `audit.spec.ts` | edit (3) | test | request-response | themselves | exact |
| `e2e/visual/routes.spec.ts`, `e2e/visual/README.md` | edit (2) | test, docs | batch | 337-374; README 8-13 | exact |
| `scripts/ci/client-js-budget.json` | edit | config | - | rules in `check-client-js.mjs:71-96` | exact |
| `scripts/guards/smoke-tests.json`, `test-count.baseline.json` | edit (2) | config | - | themselves | exact |

---

## Pattern Assignments: libraries

### `lib/photos/region-layout.ts` (utility, transform)

**Analog:** `lib/route-log.ts`, "Pure and import-free" (line 4).

**Whitelist parsing** (98-109). `includes` on an array, so arrays, wrong case and `__proto__` fall through:

```ts
function isProject(v: unknown): v is LogProject {
  return typeof v === 'string' && (PROJECTS as readonly string[]).includes(v);
}
/** The project a `?project=` value selects: an exact match, else All. */
export function parseProject(v: unknown): LogProject | 'all' {
  return isProject(v) ? v : 'all';
}
```

**Counts under the other group's value** (136-140):

```ts
export function countsFor(items: readonly RouteLogItem[], filter: LogFilter): LogCounts {
  const count = (project: LogFilter['project'], status: LogFilter['status']) =>
    items.filter((item) => matches(item, project, status)).length;
```

**Canonical URL from checked values only** (173-178):

```ts
export function routeLogHref(filter: LogFilter): string {
  const params: string[] = [];
  if (isProject(filter.project)) params.push(`project=${filter.project}`);
  if (isStatus(filter.status)) params.push(`status=${filter.status}`);
  return params.length === 0 ? '/roadmap' : `/roadmap?${params.join('&')}`;
}
```

**One result object for the page:** `routeLogView` (194-205) returns `{ bands, counts, shown, total }`. Do the same for tiles, counts, shown and total.

**Different here:** the year whitelist is the region's own list, so it is a parameter. The seasons need their own calendar-order array, because the enum in `data/schemas/photo.ts:426` starts with winter. For the base path see X1.

### `lib/view-transition-names.ts` (utility, transform)

**Analog:** `lib/photos/routes.ts:23-24`: one-line builders with a template-literal return type.

```ts
/** The path of a photo page: /photos/<slug>. */
export const photoHref = (slug: string): `/photos/${string}` => `/photos/${slug}`;
```

No import: `FigureTransition` and `PhotoViewer` take it into the client chunk. Keep `LAYOUT_SWITCH` here, not in `region-layout.ts`, or a client file would import the filter model. The surface table is in RESEARCH Finding 7.

### `lib/photos/image-sizes.ts` (utility, transform)

**Constants** (37-38, 52-56): one JSDoc line with the CSS value, then the number.

```ts
/** The rail column beside the photos from 768 px (w-24; 18-12 fills it). */
export const RAIL_COLUMN_PX = 96;
/** The figure width floor (16rem), so a portrait stays readable on a landscape phone. */
export const FIGURE_MIN_PX = 256;
/** The photo column at full width: 1088 - 96 - 24 = 968 px. */
export const PHOTO_COLUMN_MAX_PX = CONTENT_MAX_PX - RAIL_COLUMN_PX - RAIL_GAP_PX;
```

**A height cap inside `sizes`** (77), the shape the header cap copies:

```ts
const cap = `max(${FIGURE_MIN_PX}px, calc((100vh - ${NAV_PX + FIGURE_CHROME_PX}px) * ${ratio(ar)}))`;
```

**To extend:** `headerSlotSizes` (105-118). The first three terms of the returned list get `min(<term>, cap)`; the last stays. The cap is in RESEARCH "Code Examples".

**Tile sizes:** a new constant built from `GUTTER_PX`, `WIDE_FROM_PX`, `MD_PX`, `LG_PX` and `SM_PX`, not typed into the component.

**Comments that go stale:** 9 (6rem), 37 (w-24), 55, 71-72 and 96-101.

### `lib/photos/region-rail.ts` (utility, transform)

Put `miniPlateMinRem(n)` after `RAIL_MAX_PHOTOS` (30), with the reason in its JSDoc as at 25-29. Bad input throws a `RangeError` with the count, as `railTicks` does (38-42).

### `lib/regions.ts` (model, transform)

New: `{ slug, year, season }` per photo, in view order. **Analogs:** `regionYears` (460-462) for the shape and `regionOfPhoto` (418-420) for the join by photo id. The tags are on the generated `photos`, not on `PhotoView`.

```ts
/** The capture years of a region's photos, in view order. */
export function regionYears(id: string): readonly number[] {
  return regionPhotoViews(id).map((v) => v.years);
}
```

`regionPhotoViews` throws the `RangeError` for an unknown id.

---

## Pattern Assignments: components

### `components/photos/region/HeaderSlot.tsx`

Lines 46 and 80 both hold `<div className="mt-6">`. Put the class string from UI-SPEC Contract 1 into one constant and use it twice. Precedent: `FIGURE_WIDTH` in `SequenceFigure.tsx:42-43`:

```tsx
/** The figure box (Contract 2 "Figure box"): 16rem floor, 12rem chrome; image-sizes.test.ts pins both. */
const FIGURE_WIDTH = 'w-[min(100%,max(16rem,calc((100svh-var(--nav-h)-12rem)*var(--ar))))]';
```

Leave the inner box (81) alone: `HeaderSlot.test.tsx:80` pins its class for the loop too.

### `components/photos/region/MiniPlate.tsx` (server)

**Analog:** `components/photos/region/PlateSheet.tsx`

**Imports** (1-4): `ContourField`, `plateGroups` and `type RegionPlateSheet`. Not `plateCss`.

**Sheet, stylesheet, contours, spots** (80-81, 105-107, 115-120):

```tsx
<div data-plate-sheet={sheet.id} className={SHEET} style={{ containerName: name }}>
  <style>{css}</style>
  <ContourField sheet={sheet.contours} lod="hero" className="absolute inset-0" />
  {plateGroups(sheet.pins).map((g) => (
    <div key={g.key} data-plate-pin={g.key} className="absolute size-0">
      <span data-plate-dot aria-hidden="true" className={`${DOT} ${g.approximate ? DOT_APPROX : DOT_EXACT}`} />
```

**Edge and centred mark** (16, 27):

```tsx
'relative aspect-square overflow-hidden bg-surface outline-1 -outline-offset-1 outline-line [container-type:inline-size]'
'absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface'
```

**Fade:** the marker's timing in `RegionRail.tsx:131`, with `transition-opacity` in place of `transition-transform`: `duration-(--duration-panel) ease-erosion motion-reduce:transition-none motion-reduce:duration-0`.

**Do not copy:**
- `overflow-hidden`: `SequenceFigure.test.tsx:180` fails on that class anywhere in the band.
- any `data-plate-*` hook. Use `data-mini-*`.
- `DOT_APPROX`'s `border-dashed`: the UI-SPEC draws the dashes as SVG.

Group position is an inline `style` with `left` and `top` in per cent; `RegionRail.tsx:106` does this for ticks. Export the stylesheet function, so Jest can read it.

### `components/photos/region/RegionRail.tsx` (client)

Signature (35) and box (81-93):

```tsx
export default function RegionRail({ ticks, head }: { ticks: readonly RailTick[]; head: string }) {
...
    <div
      ref={rootRef}
      data-region-rail=""
      data-rail-current={current}
      aria-hidden="true"
      className="pointer-events-none sticky top-[calc(var(--nav-h)+24px)] hidden h-[calc(100svh-var(--nav-h)-48px)] md:block"
    >
      <div className="flex h-full flex-col">
        {/* The head label wraps at its space: ... wider than the 96 px column on one line. */}
        <p data-rail-head="" className="text-right font-mono text-sm text-ink-muted">
```

Add `children?: ReactNode` and render it as the first child of the `flex` box. Nothing else changes; the comment at line 90 is then wrong and goes. Precedent for server children in an island: `HeaderSlot.tsx:47-70`, where `DroneLoop` takes the poster.

### `components/photos/region/LayoutSwitch.tsx` (server)

**Look:** `components/roadmap/RouteLogFilters.tsx:16-24`

```tsx
const SEGMENT =
  'relative inline-flex min-h-11 touch-manipulation items-center justify-center gap-2 rounded-sm px-4 text-base font-semibold transition-colors duration-(--duration-fast) ease-erosion';
const UNSELECTED = 'cursor-pointer text-ink-muted hover:bg-surface-overlay hover:text-ink';
const SELECTED =
  'cursor-pointer bg-surface-overlay text-ink after:absolute after:inset-x-2 after:bottom-1 after:h-0.5 after:bg-accent';
```

These constants are not exported and sit in a client file. Do not import from it. Define them once for both new components.

**Link:** `app/(site)/roadmap/page.tsx:109-112`: `<Link href="/roadmap" replace scroll={false} …>`. Add `prefetch={false}`, `transitionTypes={[LAYOUT_SWITCH]}` and `aria-current={current ? 'true' : undefined}`. No file uses `transitionTypes` yet.

### `components/photos/region/PhotoTile.tsx` (server)

**Analog:** `components/photos/region/SequenceFigure.tsx:92, 99-134`

```tsx
<li id={`photo-${slug}`} tabIndex={-1} data-sequence-item={slug} className="group">
...
  <div
    data-neatline=""
    className="relative ring-1 ring-line-strong transition-shadow duration-(--duration-fast) ease-erosion hover:ring-ink-muted group-target:ring-ink"
  >
    <Link
      href={photoHref(slug)}
      scroll={false}
      data-photo-id={slug}
      aria-label={`${alt}, open in the photo viewer`}
      className="relative block cursor-zoom-in"
    >
      <FigureTransition slug={slug}>
        <div data-figure-box="" className="aspect-[var(--ar)] w-full bg-surface-overlay">
          <picture className="block h-full w-full">
            <source type="image/avif" srcSet={stage.srcSetAvif} sizes={figureSizes(ar)} />
```

| Change | To |
|--------|----|
| `data-sequence-item` | `data-sheet-tile`. The rail and several specs find `li[data-sequence-item]` |
| `stage` | `tile`, a `PhotoImage` (`view-model.ts:40-46`, `108`) |
| `sizes={figureSizes(ar)}` | the tile sizes constant |
| ticks (103-107), collar, EXIF | left out |

`--ar` is set with `style={{ '--ar': ar } as CSSProperties}` (93). A second use of `tile` derivatives is `components/photos/overview/RegionList.tsx:89-104`.

**Caption:** the nearest line is `components/photos/region/PlateKey.tsx:56-60`:

```tsx
<span className="text-sm font-semibold text-ink">{p.title}</span>
{' · '}
<span className="font-mono text-sm whitespace-nowrap text-ink-muted">{p.altitudeLabel}</span>
```

The number comes in as a plain prop from the whole region's order, never from the filtered index.

### `components/photos/region/SheetFilters.tsx` (server)

**Analog:** `components/roadmap/RouteLogFilters.tsx:133-161`

```tsx
<div key={g.name}>
  <p id={g.labelId} className={GROUP_LABEL}>{g.name}</p>
  <div role="group" aria-labelledby={g.labelId} className={TRACK}>
    {g.segments.map((s) => {
      const disabled = !s.pressed && (s.count === 0 || s.stale);
      ...
          {s.label} <span className="font-mono text-sm">{s.count}</span>
          <span className="sr-only"> entries</span>
```

`GROUP_LABEL` is `'text-sm font-semibold text-ink-muted'` (37). `DISABLED` (30-31): `'cursor-not-allowed text-ink-muted opacity-50 hover:bg-transparent hover:text-ink-muted'`.

**Left out:** `'use client'`, `useOptimistic`, `stale`, `onClick`, `aria-pressed` and `useId` (fixed ids do). **Track:** the switch's plus `flex-wrap`, not the 2 × 2 grid at 34-35. **Zero:** see X6.

### `components/photos/region/RegionSequence.tsx` (server)

**What to split** (39-42): the wrapper keeps the registry reads and the `RangeError`; a presentational component takes `views`, tags, parsed state and names.

```tsx
export default function RegionSequence({ id }: { id: string }) {
  const region = regionById(id);
  if (!region) throw new RangeError(`RegionSequence: ${id} is not a registry region`);
  const views = regionPhotoViews(id);
```

**Kept exactly when there is no switch** (51-64):

```tsx
<div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
  <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
    <h2 id="region-photos">Photographs</h2>
    <p data-sequence-count="" className="font-mono text-sm text-ink-muted">
```

**Column** (65-76): `md:grid-cols-[minmax(0,1fr)_6rem]` becomes `_10rem]`. Keep `md:gap-6"` last in the string; `image-sizes.test.ts:227` matches ` md:gap-6"`. The mini plate goes in as `<RegionRail …><MiniPlate sheet={regionPlateSheet(id)} /></RegionRail>`.

**Status line:** `roadmap/page.tsx:82`: `<p role="status" aria-atomic="true" className="font-mono text-sm text-ink-muted">`. Give the visible text its own hook, so tests can read it without the sr-only ending.

**Count text:** build "3 of 9 …" on `sequenceCountLabel` (35-37) and `countLabel`. `SequenceFigure.test.tsx:70-78` pins `sequenceCountLabel`; extend it, do not change its result.

**Empty result:** `roadmap/page.tsx:98-118`, a ternary on `view.shown > 0`. The sentence joins labels, never the raw parameter (33-38, 106). For the outlined link, `components/photos/StagePhoto.tsx:177` has the gallery hover rule: `inline-flex min-h-11 cursor-pointer touch-manipulation items-center gap-2 rounded-sm border border-line-strong px-4 text-base font-semibold text-ink hover:border-ink-muted`. See X2.

### `app/(site)/photos/regions/[region]/page.tsx` (route)

**Analog:** `app/(site)/roadmap/page.tsx:58-65`

```tsx
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const filter: LogFilter = { project: parseProject(sp.project), status: parseStatus(sp.status) };
```

Today: `type PageProps = { params: Promise<{ region: string }> }` (81), `await params` (113), `<RegionSequence id={region.id} />` (164). `generateMetadata` (89-92) stays as it is.

### `components/photos/region/FigureTransition.tsx` (client)

```tsx
<ViewTransition name={`photo-${slug}`} share="morph" default="none">
```

Line 35 becomes the `share` map of RESEARCH Finding 1, with `photoTransitionName(slug)`. Keep `default="none"`: lines 12-13 record why. Extend that comment with the switch type.

### `components/photos/PhotoViewer.tsx` (client)

Line 637: only the `name` value changes to `photoTransitionName(current.slug)`; `share="morph"` stays. The import sits with the other `@/lib` imports (34-40).

### `components/photos/LightboxDialog.tsx` (client)

| Line | Today | Change |
|------|-------|--------|
| 169 | `restoreFocus(slug: string, opener: Element \| null)` | two slugs, shown then opened |
| 173-180 | focus, reveal now and in the next frame | unchanged; now also serves the opened tile |
| 181-184 | opener fallback without a reveal | removed |
| 185-189 | `main h1` fallback | unchanged |
| 204 | `const opener = useRef<Element \| null>(null);` | `openedSlug` ref |
| 206 | `useRef<string \| null>(slugFromPath(pathname))` | the pattern for `openedSlug` |
| 239 | `if (opener.current === null) opener.current = document.activeElement;` | removed, with its comment (238) |
| 280 | `restoreFocus(shownSlug.current ?? '', opener.current)` | both refs |

Update the comments at 17-19, 35-38 and 151-154; they name the opener.

---

## Pattern Assignments: Jest

### `lib/__tests__/region-layout.test.ts`

**Analog:** `lib/__tests__/route-log.test.ts:26-52`: a small factory, hand-written items and a table of bad input.

```ts
const BAD_INPUTS: readonly [string, unknown][] = [
  ['undefined', undefined],
  ['a wrong case', 'BOX'],
  ['a repeated parameter', ['box']],
  ['a padded value', 'box '],
```

Add `'__proto__'` and `'<script>'`. The real-data row reads `regionIds` and `regionPhotoViews`, like `region-rail.test.ts:30-38`.

### `lib/__tests__/view-transition-names.test.tsx`

**Analog:** `lib/__tests__/photo-routes.test.ts`: `walk` (187-193) skips `__tests__`, `SOURCES` (196-201) makes repo-relative posix paths, and a self-test with `BAD` and `GOOD` snippets (205-215) proves the pattern catches something.

```ts
function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === '__tests__' ? [] : walk(full);
    return /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}
```

Strip comments before matching: `client-graph.test.ts:90` has the replace call. Many files name `ViewTransition` or a transition name in prose. The mock for the render part is in RESEARCH Finding 7.

### `MiniPlate.test.tsx`, `PhotoTile.test.tsx`, `LayoutSwitch.test.tsx`, `SheetFilters.test.tsx`

- **Plate:** `plate-sheet.test.tsx:42-57` renders from `regionPlateSheet(id)`; `describe.each(regionIds)` runs every region. A synthetic case changes only the plain props.
- **Tile:** `SequenceFigure.test.tsx:82-131`: `it.each(ALL)` over all real views, rendered inside an `<ol>`. No mock is needed for `Link` or `FigureTransition`.
- **Controls:** `render(...)`, then `within(band).getByRole('link', { name })` with `toHaveAttribute` (`SequenceFigure.test.tsx:170-173`). The router harness in `RouteLogFilters.test.tsx:21-53` is **not** needed for links.

### Existing Jest rows to edit

| File:line | Today | Becomes |
|-----------|-------|---------|
| `HeaderSlot.test.tsx:38` | `'<div class="mt-6">'` | the new class. Escape nothing: it has no `&`, `<`, `>` or quotes |
| `image-sizes.test.ts:48`, `57-58` | `96`; `968` | `160`; `904` |
| `image-sizes.test.ts:66-67`, `75-76`, `88-89` | `968px`, `168px` | `904px`, `232px` |
| `image-sizes.test.ts:113-150` | five rows on `headerSlotSizes` | the capped strings |
| `image-sizes.test.ts:230-233` | `sizes={headerSlotSizes(ar)}` only | also pin `17rem` and `24rem`, by the regex pattern at 211-217 |
| `sequence-figure.test.tsx:100`, `107` | `container - 96 - 24` | `container - 160 - 24` |
| `sequence-figure.test.tsx:423-431` | 1440 × 900, 644 px | 1440 × 840, 584 px, title included |
| `SequenceFigure.test.tsx:167-169` | full `textContent` of the count | the visible hook, or the full string where a switch exists |
| `lightbox-dialog.test.tsx:432-476` | `restoreFocus('shown', null)`, opener elements | two slugs. Rewrite the rows at 458 and 467, never delete them |

The parity pattern for the two rem values (`image-sizes.test.ts:211-217`):

```ts
const width =
  /w-\[min\(100%,max\((\d+)rem,calc\(\(100svh-var\(--nav-h\)-(\d+)rem\)\*var\(--ar\)\)\)\)\]/.exec(src);
expect(width).not.toBeNull();
expect(Number(width![1])).toBe(FIGURE_MIN_PX / REM);
```

`lightbox-dialog.test.tsx:73-122` covers the "Back right after a step" path and keeps working. Copy its `Gallery` harness for the hidden-tile row: leave out the second tile and expect the first to have focus.

**`proxy.test.ts`:** beside 653-658, one row for `?layout=grid` on `/photos` and on a region: `expect(legacyViewRedirect(new URL(...))).toBeNull()`.
**`saved-pages.test.ts`:** beside 195-197, one row with `` url(`${regionPath}?layout=grid`) ``.

---

## Pattern Assignments: Playwright

### `e2e/helpers/region-injection.ts` (partial match)

**Response rewrite:** `e2e/service-worker.spec.ts:95-99`

```ts
await context.route('**/roadmap', async (route) => {
  const response = await route.fetch();
  const body = (await response.text()).split(ROADMAP_TITLE).join(`DEPLOY-2 ${ROADMAP_TITLE}`);
  await route.fulfill({ response, body });
});
```

**Shape:** a JSDoc that says why it exists, named exports, and a throw on a missing piece, as in `e2e/helpers/photo-fixtures.ts:25-29`:

```ts
export function viewBySlug(slug: string): PhotoView {
  const view = photoBySlug(slug);
  if (!view) throw new Error(`unknown photo slug ${slug}`);
  return view;
}
```

**Rules**
- The file stays `.ts` with `createElement`: `tsconfig.e2e.json` includes only `e2e/**/*.ts`.
- Throw when the section pattern matches nothing or more than once. Otherwise the test checks the real page and passes for nothing.
- Return the HTML from a replace **function**, so `$` in the markup is not special.
- Put the nine photos into plain functions without a Playwright import, so Jest can use them. Build them from real views with new slugs, years and seasons, as `withAspect` does (`sequence-figure.test.tsx:113-116`).
- Prove it with one small test first (X7).

### `e2e/photos-filters.spec.ts`

**Analog:** `e2e/roadmap.spec.ts`

**Axe** (410-416):

```ts
await page.goto(url);
await page.evaluate(() => document.fonts.ready);
const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
```

**No sideways scrolling** (388-392): compare `scrollWidth` with `clientWidth`. **Group by label** (400): `page.getByRole('group', { name })`.

**Tab rows:** guard with `tabReachesLinks(browserName)` from `e2e/helpers/engine.ts:27`; Tab never reaches a link in Windows WebKit. For "focus stays on the pressed link" use `press('Enter')`. `pressButton` is for buttons.

### `e2e/photos-region.spec.ts` (edit)

| Need | Copy from |
|------|-----------|
| New rail width, 160 | 743: `expect((await rail.boundingBox())?.width).toBe(96)` |
| Count text | 705-707, exact `toHaveText`; read the visible hook |
| Region × window loop | 837-843, with its own window list. Do not extend `WIDTHS` (600-604): three describes use it |
| Caption at the 384 px floor | `captionFit` and `expectCaptionFits` (671-689) |
| Wait for the loop button | `'[data-header-control] button'` (906) |
| Lit spot per photo | `centreFigure(page, n)`, then `data-rail-current` (1970-1971) |
| Fade timing | 2183-2199: `transitionDuration` `0.25s`, then `0s` under reduced motion |
| Tile derivative fits its width | `srcsetFit` and `expectFit` (611-668) |
| Wait before pressing a link | `waitForHydration` (224-230) |
| No view transition on a switch | RESEARCH "Code Examples"; helpers in `e2e/helpers/view-transitions.ts` |

A new describe also gets its paragraph in the file's header comment (27-170), as every earlier one did.

### `e2e/photos-lightbox.spec.ts` (edit)

**LBOX-08 matrix** (1386-1408, 1412-1432). A row is data:

```ts
{ surface: 'Zermatt', width: 1280, height: 560, setup: 'a', close: 'Escape', tags: CHROMIUM },
```

- **Mini plate visible:** two plain rows, 1440 × 800 and 1024 × 768.
- **Sheet:** a new `Surface` with its own `SURFACE_URL` entry. `path` ends in `?layout=grid` and `url` is `/\/photos\/regions\/zermatt\?layout=grid$/`. The current pattern ends in `zermatt$` and would fail.
- `expectTriggerOffscreen` (1542-1548) requires the last trigger to start off-screen. The sheet is about 830 px high at 1440, so choose the setup per window.
- Titles are built from the row (1604). One of them is a smoke key ("Zermatt at 1366x650"), so do not change the template.

**Morph from a tile:** copy 1643-1657 with `morphPseudos` (1635-1639). **Duplicate names:** copy 1694-1714 and start from the sheet.

### `e2e/audit.spec.ts` (edit)

One more `PHOTO_STATES` entry (344-364) covers axe, CLS, links and images at three widths:

```ts
{
  label: 'Zermatt sequence',
  path: '/photos/regions/zermatt',
  open: centreMiddleFigure,
  shown: (page) =>
    page.getByRole('list', { name: 'Zermatt photographs, lowest first', exact: true }),
},
```

For the sheet: path with `?layout=grid`, no `open` (`centreMiddleFigure` waits for the rail), and `shown` on a tile. The list has the same name in both layouts, so the name alone does not prove the sheet is showing.

### `e2e/visual/routes.spec.ts` (edit)

**Analog:** the region loop, 337-374. Order: `emulateMedia` reduce, `setViewportSize`, `goto(regionHref(id))`, `settle(page)`, scroll, waits, `nextFrames(page)`, then the shot.

```ts
if (regionLoop(id)) {
  // The control slot is empty until hydration: without this wait a shot
  // could hold the moment before the button.
  await expect(page.locator('[data-header-control] button')).toBeVisible();
}
await nextFrames(page);
await expect(page).toHaveScreenshot(['region', `${id}-${pos}-${w}.png`], { stylePath });
```

- **`region/<id>-top-1440x800`:** own loop with height 800. `HEIGHT` (62) stays 900.
- **`region/zermatt-sheet-<w>`:** own loop. No `data-rail-current` wait (359-364). `settle` scrolls the page once, so lazy tiles are loaded.
- `settle` waits for the big plate's contour URL (207-218). The mini plate uses the same file, so it needs no extra wait.
- Extend the comment at 76-111 and `e2e/visual/README.md:8-13`: 24 region PNGs become 30, and 76 tests per scheme become 82.

---

## Pattern Assignments: config

### `scripts/ci/client-js-budget.json`

Today `"allowances": []`. The line is in RESEARCH Finding 6. `check-client-js.mjs` wants `phase` and `reason` as non-empty strings, one line per phase and at most 4,096 B. It gets its own commit without feature code (D-21).

### `scripts/guards/smoke-tests.json`

25 keys. Format: `file::file > describe > title`, equal in full. The file name comes twice and the tag is not part of it:

```json
"photos-lightbox.spec.ts::photos-lightbox.spec.ts > Focus and Escape (LBOX-03) > Escape closes through the router and focus returns to the photo figure link @no-win-webkit",
```

`@no-win-webkit` stays because it is in the title; `{ tag: '@smoke' }` is not in it. Tag pattern: `photos-lightbox.spec.ts:990`, `test('…', { tag: '@smoke' }, async (…) => {`. A new smoke test may join the list but need not.

### `scripts/guards/test-count.baseline.json`

`jest` 2956, `e2e` 877, `total` 3833. Never edit by hand. `--update` writes it, once, in the last plan, and only when every check passes. It needs `jest-results.json` first: `npx jest --json --outputFile=jest-results.json`.

---

## Shared Patterns

### URL state
**Source:** `lib/route-log.ts`, `app/(site)/roadmap/page.tsx:63-65`. **Apply to:** the page, `region-layout.ts`, switch, filters, empty result.
Parse once on the server with exact matches, pass parsed values down, build links from checked values, print labels and never the raw parameter.

### One number in CSS and TypeScript
**Source:** `lib/__tests__/image-sizes.test.ts:205-228`. **Apply to:** 17rem, 24rem, 10rem and the tile columns.
A named constant, a class string that spells it, and a source scan that compares the two. The mini plate's height needs no scan, because its CSS is built from the function.

### Server and client border
**Source:** `lib/__tests__/client-graph.test.ts:68-73, 214-219`. **Apply to:** all new files.
New components have no `'use client'`. Client files may import `view-transition-names.ts`, but never `region-layout.ts`, `plate-layout.ts` or `lib/regions.ts`.

### Hooks and ids

| Hook | Owner | On new elements |
|------|-------|-----------------|
| `id="photo-{slug}"` with `tabIndex={-1}` | figure `li`; map badges and key rows jump to it | the tile's `li` too, because only one layout renders |
| `data-photo-id` | the photo link; `restoreFocus` | the tile's link too |
| `data-sequence-item` | the rail | never |
| `data-plate-*` | the big plate's CSS and tests | never |

### Errors
**Source:** `lib/regions.ts:209-213`, `lib/photos/region-rail.ts:38-42`. A bad id or an impossible count throws a `RangeError` with the function name and the value. A bad query value never throws; it counts as absent.

### Comments
Every component and test file opens with a JSDoc that names the requirement and decision ids and says why. An edit updates that text in the same commit.

---

## No Analog Found

| File or part | Reason | Use |
|--------------|--------|-----|
| Rendering React in a spec and putting it into the page (`e2e/helpers/region-injection.ts`) | No spec imports a component's JSX today. The only component import is `route-curve.ts`, which is plain TypeScript | RESEARCH Finding 9, with X7 |

`transitionTypes` on `Link`, and a `share` object on `ViewTransition`, are also new to this code base: RESEARCH Finding 1.

---

## Metadata

**Search scope:** `app/`, `components/{photos,roadmap,terrain}`, `lib/`, `e2e/`, `scripts/{ci,guards}`, with `git grep` and `git ls-files` only
**Not measured here:** client bytes, and any browser behaviour. Those figures are RESEARCH's
**Pattern extraction date:** 2026-12-30
