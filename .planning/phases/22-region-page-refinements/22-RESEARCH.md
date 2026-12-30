# Phase 22: Region Page Refinements - Research

**Researched:** 2026-12-30
**Domain:** Server-rendered region pages in Next 16.5.3 / React canary: URL state, view transitions, focus restore, CSS-only highlighting, client-byte budget
**Confidence:** HIGH for everything measured in the prototype; the few untested points are in the Assumptions Log

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

"Tim" marks an answer Tim gave on 2026-12-30. "Claude" marks a default. The defaults in D-08, D-13 and D-14 were shown to Tim in the discussion and met no objection.

#### Header picture on low windows
- **D-01:** The size limit applies to every region page, not only to pages with a drone loop (Tim). Zermatt, Ortler and Saalfelden match, and a later loop needs no further change.
- **D-02:** On a low window the smaller picture is centred in the page column, and the caption row with the control has the same width as the picture (Tim). The Pause button stays at the picture's corner. There is no full-width black band and no left alignment.
- **D-03:** Only low windows change (Claude, from VIDEO-04). Below 640 px the picture stays full-bleed, and a window tall enough for the 1088 × 612 box keeps it. The box has its size before the image loads (CLS 0), and `sizes` follows the new width.
  - Estimate from the measured button position (y = 889 to 933 at 1440 px wide): the box starts about 269 px down and the row needs 52 px. That leaves about 852 × 479 at 1440 × 800 and 709 × 399 at 1440 × 720. The plan measures the real values.

#### Mini plate
- **D-04:** The mini plate sits on top of the altimeter rail, in the same sticky column, which grows from 96 px to about 160 px (Tim). It shows from 768 px up, like the rail. The photo column shrinks from 968 px to about 904 px at most, which only matters on windows tall enough for a photo to fill the column.
- **D-05:** It shows the region's contour lines and every photo's spot as a small muted dot, dashed when the position is approximate. The current spot is larger and in the accent colour. No numbers and no relief shading (Tim). It uses the contour file the page already loads.
- **D-06:** It is display only (Tim): `aria-hidden`, no pointer events, nothing focusable, like the rail. The big plate and its key list stay the way to jump to a photo.
- **D-07:** The highlight switches in place: the old spot fades to muted while the new one lights up. No marker travels across the map. Under reduced motion the switch is instant (Tim).
- **D-08:** When the window is too low for both, the mini plate gives way and the rail stays (Claude, shown to Tim).
- **D-09:** The mini plate and the rail read one signal, `data-rail-current`, so they can never disagree. No second observer and no scroll listener (Claude, from the research).

#### Contact sheet
- **D-10:** A region offers the switch from 6 photos on (Tim). Today that is Zermatt only (7); Ortler and Saalfelden have 2 each. The number is one named constant. Below it the switch is absent, and `?layout=grid` renders the normal sequence.
  - This answers the ROADMAP input "a photo threshold for the grid toggle, or none". Success criterion 3 and REGION-09 are therefore read as "a region page with at least 6 photos".
- **D-11:** The tiles form equal-width columns: three on a desktop, fewer on narrow screens (Tim). Every tile keeps its photo's own ratio and is never cropped, so Zermatt's panorama (2.14:1) is lower than its 3:2 neighbours. The order is the sequence's: altitude, lowest first.
- **D-12:** Under each tile stand the number, the title and the altitude, for example "3 · Matterhorn from the Glacier Trail · 2,585 m" (Tim). The number is the one on the big map. Camera data stays in the sequence and the lightbox.
- **D-13:** The switch has two states, "Sequence" and "Contact sheet", and sits in the heading row of the "Photographs" section (Claude, shown to Tim). Focus stays on the control after switching.
- **D-14:** In the contact sheet the rail and the mini plate are hidden, because all photos are visible at once. A tile opens the lightbox and closing it returns to the tile. The big map's badges and key rows jump to the tiles, so a tile carries the same `photo-{slug}` target as a figure (Claude, shown to Tim).
- **D-15:** The server reads `?layout=grid` from a whitelist and renders exactly one of the two layouts. Switching replaces the history entry and keeps the scroll position. The canonical URL stays the plain region path (ROADMAP, REGION-09).

#### Tag filters
- **D-16:** The rule is strict (Tim). A filter appears only if the region has at least 8 photos and at least two of that filter's values have 2 or more photos each. No live region meets it today. It is one pure function with its numbers as named constants.
- **D-17:** Only year and season can become filters (Tim). Subject tags are out. A photo without a value, such as the film scan without a season, shows only under "All" and never forms a choice.
- **D-18:** Filters appear only in the contact sheet, above the tiles (Tim). The sequence always shows the whole climb, so the rail, the mini plate and "n / N" never have gaps. A filter parameter without `layout=grid` is ignored.
- **D-19:** A lightbox opened from a filtered sheet steps through the whole region with the usual "n / N" (Tim). If a visitor steps to a photo that the filter hides and closes there, focus returns to the tile that was opened. `restoreFocus` already falls back to the opener.
- **D-20:** The filters ship hidden and tested (Tim, as part of the strict rule):
  - tests with injected data on both sides of each number (7 and 8 photos, 1 and 2 photos per value);
  - rendering, keyboard and axe tests of the filter row with injected data;
  - a test on the real data that pins which regions show the switch and the filters today, so a new photo forces a look at both;
  - no fixture route in production. VERIFICATION says that no live page shows the filters.

#### Budget, order and evidence
- **D-21:** Phase 22 may add one client-JS allowance line of at most 4,096 B to `scripts/ci/client-js-budget.json`. Tim approved the amount for each of the phases 22 to 25 on 2026-12-26 (20 D-20). It goes in with the first plan, in a commit without feature code. The aim stays close to 0 B, because the cap has 0 B of room today.
- **D-22:** The first plan adds a registry of view-transition names with a test that no two surfaces on one page can use the same name (ROADMAP scope note). Phase 24 uses it.
- **D-23:** Baselines are updated once per cause, in this order: header slot, mini plate, contact sheet. Each has its own declared PNG set, and Tim commits the PNGs. The 1440 × 800 case needs its own evidence, because today's region shots are 900 px high.
- **D-24:** Push permission for this phase (Tim: "Branches, draft PR, planned runs (Recommended)").
  - **Covered:** new `ci/22-*` branches and fixes to them; the Phase 22 branch with one draft pull request to `main` and re-runs of its CI; each screenshot-baseline or full-suite run on those branches that a plan names in advance.
  - **Excluded:** force pushes, pushes to `main`, merging, committing baseline PNGs, starting anything on `main`. An unplanned run or an unexpected picture change stops and asks.

#### Process
- **D-25 [informational]:** `/gsd-ui-phase 22` with the ui-ux-pro-max skill comes before planning, and Tim approves the UI-SPEC (ROADMAP).
- **D-26 [informational]:** The phase closes with one green full-suite run (run id and SHA) and the client-JS figure in VERIFICATION (ROADMAP "Phase close").

#### Folded Todos

- **Keep the drone loop's Pause button on the first screen on low windows** (2026-12-19, ui, minor). In Edge at 1440 px wide, none of the 44 px button is visible at a window height of 768 or 800, and 11 px at 900. It is VIDEO-04; D-01 to D-03 settle its open questions. The todo moves to done when the phase closes.

### Claude's Discretion

For the UI-SPEC, which Tim approves:
- The smallest header picture on very low windows (for example 200 % zoom), and how much air stays under the control row.
- The exact width of the rail column near 160 px, the dot sizes, and the window height below which the mini plate gives way.
- How the current spot stays visible where spots nearly overlap. At 160 px Saalfelden's two are about 2 px apart, and two of Zermatt's share one spot.
- Column counts and breakpoints of the contact sheet, including 375 px, and how long titles wrap.
- The final words on the switch and the filter row, and the count line in the sheet.
- Whether a value with a single photo is listed once a filter shows. Default: yes, so every photo stays reachable.

For research and the planner:
- Whether the switch is two links or two buttons, as long as it states its current choice to screen readers and costs almost no client JS.
- The filter parameter names. Default: `year` and `season`.
- Whether the chosen view carries over to the next region. Default: no.

The UI-SPEC has since settled all of these (its "Decisions Settled Here", rows 1 to 13).

### Deferred Ideas (OUT OF SCOPE)

- Subject tags (matterhorn, clouds, reflection) as filters. They need a clean-up first: "landscape" is on 10 of 11 photos and most tags occur once.
- A lightbox that steps through the filtered photos only. It needs client code and a way to pass the filter to the photo route.

**Also locked:** every contract, measurement and default P1 to P7 in `22-UI-SPEC.md`, approved by Tim on 2026-12-30. This research does not repeat them.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description (REQUIREMENTS.md) | Research support |
|----|-------------------------------|------------------|
| VIDEO-04 | "On region pages, the header picture or loop and its 44 px control row fit on the first screen at 1440 × 800 and on other low windows (from the 2026-12-19 todo), with CLS still 0, `sizes` following the new width and phones keeping the full-bleed picture" | Finding 5: one class on `HeaderSlot.tsx`'s wrapper, 0 B of client JS. 15 px of air measured at all five windows on all three regions. Full list of tests to edit |
| REGION-08 | "A sticky mini plate beside the region sequence marks where the current photo was taken, and it never covers the focus restored after the lightbox closes (REGION-F1)" | Finding 4: server children of `RegionRail` plus a generated stylesheet keyed on `data-rail-current`, +13 B. Lit spot matched the rail on all 7 Zermatt photos in Chromium and WebKit |
| REGION-09 | "Visitors can switch a region page to a grid (contact sheet) of uncropped tiles in altitude order and back; the choice lives in the URL (`?layout=grid`, never `?view=`) without adding history entries, and works by keyboard and screen reader (REGION-F2)" | Findings 1, 2, 3, 7, 8: two server-rendered `Link`s, `transitionTypes`, a type-keyed `share`, search params kept behind the lightbox, focus by slug |
| PHOTO-09 | "Tag filters appear on a region page only when a filter splits that region's photos under one fixed rule, keep their state in the URL, and are tested with injected data while no live region meets the rule (PHOTO-F3)" | Findings 2 and 9: pure model, whitelist from the region's own values, and a tested way to inject the row into the real page with no fixture route |
</phase_requirements>

## Summary

A throwaway prototype of all four features was built on a copy of `d2242b2`, compiled for production and driven in Chromium and WebKit. Every open technical question has a tested answer. The whole phase costs about **+82 B of client JS** (1,841,772 → 1,841,854 B). The unmodified copy measured exactly the CI base, 1,841,772 B in 24 files, so local byte differences can be trusted here. [VERIFIED: experiment, `check-client-js.mjs` per build]

Three results shape the plan. First, the switch does morph the photos unless prevented, and it also fades the old page for 250 ms. One line in `FigureTransition.tsx` stops both, because with no participating name React never starts a view transition. Second, the lightbox keeps `?layout=grid` underneath it through open, stepping, close, Forward and Back, so the contact sheet survives with no work. Third, focus after close is best found by two photo slugs and no stored element. That is smaller than today's code and correct in WebKit, where the recorded opener is the `li`, not `body`.

The edit list for existing tests is short and measured, not guessed: 7 of 459 Chromium e2e tests in 13 spec files failed against the prototype, all from two assertions in `e2e/photos-region.spec.ts`. In Jest, 5 test files need edits.

**Primary recommendation:** Keep everything on the server. The only client files to touch are `RegionRail.tsx`, `FigureTransition.tsx`, `PhotoViewer.tsx` (one import) and `LightboxDialog.tsx`.

## Project Constraints (from AGENTS.md)

There is no `CLAUDE.md` in the repository. `AGENTS.md` says:

- "This is NOT the Next.js you know": read the guide in `node_modules/next/dist/docs/` before writing Next code, and heed deprecation notices.
- The block in `AGENTS.md` is written by `next dev`. Do not remove it from a diff.

Working rules this phase inherits [VERIFIED: `scripts/README.md`, `20-CONTEXT.md`]: the test count only goes up (rewrite, never delete); no `.only`, `.skip` or `.fixme`; no `-win32.png`; restore `public/service-worker.js` after every local build; a raised client-JS cap never shares a commit with feature code.

## Architectural Responsibility Map

| Capability | Primary tier | Secondary tier | Rationale |
|------------|-------------|----------------|-----------|
| Header slot cap | Browser (CSS only) | Server (class string, `sizes`) | The width depends on the window height; CSS knows it before any byte of the picture |
| Mini plate markup and contours | Frontend server | - | Static per region; the pins and the contour URL must stay server-side |
| Mini plate highlight | Browser (CSS) | Client island `RegionRail` (already owns `data-rail-current`) | One signal (D-09). No second observer |
| Layout and filter state | Frontend server (`searchParams`) | Browser (`Link` navigation) | URL is the only state (D-15); pure parsing in `lib/photos/*` |
| Switch and filter controls | Frontend server (links) | - | Links need no island |
| Preventing the morph | Client island `FigureTransition` | Server (type string on the `Link`) | React reads `share` on the client at commit time |
| Focus after close | Client island `LightboxDialog` | - | DOM focus |
| Thresholds and counts | Pure modules in `lib/photos/*` | - | Repo pattern; Jest-tested, never imported by a client file |

## Standard Stack

No package is added, upgraded or removed.

| Library | Installed | Used for |
|---------|-----------|----------|
| next | 16.5.3 [VERIFIED: `node_modules/next/package.json:3`] | App Router, `Link` `transitionTypes`, `searchParams` |
| react / react-dom | 19.3.1 in `node_modules` (Jest uses this one); the App Router bundles its own `19.3.0-canary-89d7b2b4-20261123` [VERIFIED: `node_modules/react/package.json:7`, `next/dist/compiled/react-dom/cjs/react-dom-client.production.js:18736`] | `ViewTransition` |
| tailwindcss | 4.3.5 (UI-SPEC) | Classes |
| @playwright/test, @axe-core/playwright | 1.66.1, 4.14.1 [VERIFIED: package.json files] | e2e and axe |
| jest, @testing-library/react | 30.5.2 | unit and component tests |

`jest-axe` is **not** installed, so axe runs in Playwright only. [VERIFIED: no `node_modules/jest-axe`]

## Package Legitimacy Audit

Not applicable: this phase installs no package.

---

## Findings by focus question

### 1. Layout switch without a photo morph

**How it works today.** `FigureTransition.tsx:32-37` wraps each figure in `<ViewTransition name={`photo-${slug}`} share="morph" default="none">` while no photo is open. `PhotoViewer.tsx:637` uses the same name on the stage. [VERIFIED: files read]

**`Link` accepts `transitionTypes`.** Typed `string[]`, added in 16.2.0, passed to `React.addTransitionType` inside the navigation transition. It works with `replace` and `scroll={false}`. [VERIFIED: `next/dist/docs/app/api-reference/components/link.md:80,508-514,1414`; `next/dist/client/components/sequential-router-queue.js:80-97`]

**How React picks the class.** For an object value, React looks up each active type and returns `"none"` at once if any match says so; otherwise it uses `default`. For a pair, the **old** (removed) boundary's `share` decides. If it is `"none"`, no pair forms, and the new boundary then falls to `enter`, which is unset here and so resolves to `default="none"`. [VERIFIED: `react-dom-client.development.js:3957-3982`, `14545-14640`]

**What happens without a fix** (prototype, Chromium, 1440 × 800): the photo in view morphs for 500 ms, the other named photos fade, **and** `::view-transition-old(root)` fades for 250 ms, so the whole page cross-fades. [VERIFIED: experiment]

**The fix, tested:**

```tsx
// FigureTransition.tsx (client)
<ViewTransition name={photoTransitionName(slug)} share={{ [LAYOUT_SWITCH]: 'none', default: 'morph' }} default="none">
// every switch and filter link (server)
<Link href={href} replace scroll={false} transitionTypes={[LAYOUT_SWITCH]} …>
```

With it, `document.startViewTransition` is **not called at all** on a switch, so there is no root fade either and no CSS rule is needed. The reason: React starts a transition only when a boundary takes part, and boundaries inside a host element do not count as entering (`subtreeFlags &= -33554433`, `react-dom-client.production.js:8603`). Our boundaries always sit inside the `<ol>`. [VERIFIED: experiment plus source]

| Case | Result with the fix |
|------|---------------------|
| Mouse and Enter, both directions | 0 view transitions, focus stays on the link, `history.length` and `scrollY` unchanged (Chromium) |
| Cold router cache (all prefetches aborted) | Same |
| Server answer delayed by 1.5 s | Old layout stays usable, then swaps; the type survives the wait |
| WebKit (local build 2388), normal, cold and slow | Same |
| Opening a tile | Still morphs `photo-{slug}` |
| Browser Back and Forward | Never animate: popstate skips view transitions [CITED: `next/dist/docs/app/guides/view-transitions.md:360`] |
| Firefox | **No observation**: the installed build cannot run scripts under Playwright 1.66.1 |

**Client-byte cost of each option**

| Option | Client modules touched | Bytes | Verdict |
|--------|------------------------|-------|---------|
| Type on the links + `share` object | `FigureTransition.tsx` | **+33** | **Use** |
| CSS only (`:active-view-transition-type()`, `animation: none`) | none | 0 | Rejected: the pairs still form, which the contract forbids |
| Different names for tile and figure | `FigureTransition.tsx` | not measured | Rejected: the tile would no longer pair with the viewer |
| A client island with `router.replace` | new island | not measured | Rejected: UI-SPEC chose links |

`LayoutSwitch`, the tile, the filters and the page stay Server Components.

**Prefetch:** in the viewport `Link` prefetches `?layout=grid`, and the click still makes its own request. [VERIFIED: request log] Set `prefetch={false}` on switch and filter links. It saves one useless server request per view, and the "cold" row above shows the switch works without it.

### 2. Search params on the server

- `searchParams` is a Promise of a plain object: `Promise<{ [key: string]: string | string[] | undefined }>`. A repeated key arrives as an array. [VERIFIED: `next/dist/docs/app/api-reference/file-conventions/page.md:67-121`]
- **The route is already dynamic.** `app/layout.tsx:53` awaits `headers()` for the CSP nonce, and the build lists `ƒ /photos/regions/[region]` before and after the change. `generateStaticParams` and `dynamicParams = false` stay as they are and did not conflict. [VERIFIED: two build logs]
- **`generateMetadata` needs no change.** It reads `params` only, so the canonical stays `https://www.tlui.de/photos/regions/zermatt` for every query tested. There is no `og:url`. [VERIFIED: curl on 8 URLs]

| Query on Zermatt | Rendered |
|------------------|----------|
| `?layout=grid`, `?layout=grid&utm_source=x` | sheet, 7 tiles |
| none, `?layout=GRID`, `?layout=grid&layout=grid`, `?layout[]=grid`, `?layout=<script>`, `?view=grid` | sequence, 7 figures |

**The lightbox keeps the page underneath, with its query.** Tested in Chromium at `?layout=grid`: open tile 2, step twice, Escape → `?layout=grid`, 7 tiles, focus on the shown photo's tile, same `scrollY`; Forward reopens it; Back closes it again. A reload on the photo followed by Back also returns to `?layout=grid`. **No work is needed.** Keep one e2e row for it. [VERIFIED: experiment]

**Year and season are not on `PhotoView`.** It has `years: number` and no season. The source is `tags` in `data/generated/photos.ts`. [VERIFIED: `data/schemas/photo.ts:424-427`]

> `tags: z.strictObject({ year: z.string().regex(/^\d{4}$/), season: z.enum(['winter', 'spring', 'summer', 'autumn']).nullable() })`

- Add a small server function in `lib/regions.ts` that returns `{ slug, year, season }` per photo. Do not add fields to `PhotoView`: those objects cross to the client viewer as props.
- The enum starts with `winter`. The filter order is Spring, Summer, Autumn, Winter, so it needs its own constant array.
- Live values: Zermatt 2021 ×5, 2019 ×1 (no season), 2024 ×1, all others autumn; Ortler 2016 summer ×2; Saalfelden 2026 autumn ×2. No region meets the filter rule. [VERIFIED: read from `data/generated/photos.ts`]

### 3. Focus after the lightbox

**Today.** `restoreFocus(slug, opener)` (`LightboxDialog.tsx:169-190`) focuses the mark for the shown slug and reveals it twice (now and in the next frame). Otherwise it focuses `opener` without a reveal. `opener` is `document.activeElement` when the dialog opens (`:239`). `body` is a connected `HTMLElement`, so it swallows the fallback and the h1 is never reached. [VERIFIED: file read]

**Correction to the UI-SPEC's reason, same conclusion.** In WebKit a mouse click on a tile leaves focus on the nearest focusable ancestor, which is the tile's own `<li tabindex="-1">` (`LI#photo-gornerschlucht-waterfall`), not `body`. On the switch it is `<main>`. So a guard against `body` alone would not be enough. Finding the tile by slug covers all of these. [VERIFIED: experiment, WebKit 2388]

**Smallest correct change: two slugs, no element.**

```ts
const markOf = (slug: string | null) =>
  slug ? document.querySelector<HTMLElement>(`[data-photo-id="${cssEscape(slug)}"]`) : null;

export function restoreFocus(shown: string | null, opened: string | null): void {
  const mark = markOf(shown) ?? markOf(opened);
  if (mark) {
    mark.focus({ preventScroll: true });
    revealTrigger(mark);
    requestAnimationFrame(() => {
      if (document.activeElement === mark) revealTrigger(mark);
    });
    return;
  }
  // main h1 as today
}
// in the component, beside shownSlug (do not read one ref to fill the other during render):
// const openedSlug = useRef(slugFromPath(pathname));  // the route's slug on mount
```

| Variant | Client bytes against today |
|---------|----------------------------|
| **Slugs only; the `opener` ref is removed** | **−110** |
| Slugs, then the opener element unless it is `body` | +45 |

Use the first. Every link that can open the lightbox sits on a region page and carries `data-photo-id`: `SequenceFigure.tsx:109` is the only one today, the tile will be the second. [VERIFIED: `git grep photoHref(`]

Tested in Chromium and WebKit: tile half off-screen, mouse click, step to a photo whose tile hook was removed (as a filter would), Escape. Focus lands on the opened tile, box and ring fully in view. Same result in Chromium when `mousedown` is cancelled so the opener really is `body`. The existing LBOX-08 and stepping specs all pass with it. [VERIFIED: experiment]

**One edge, only with filters on:** step to a hidden photo, Back, browser Forward, Back. The "opened" slug is then the hidden one, so focus goes to the h1. No live page can reach it. Accept it.

**Testing it in CI needs care.** `e2e/helpers/engine.ts:6-17` records that Linux WebKit focuses a clicked button, unlike Safari. The WebKit leg in CI would then pass with the old code too. To make the row prove something in every engine, cancel `mousedown` in the test, so no element is focused by the click:

```ts
await page.evaluate(() =>
  document.addEventListener('mousedown', (e) => e.preventDefault(), true));
```

### 4. Mini plate

- `RegionRail` writes `data-rail-current={current}` on its root (`RegionRail.tsx:85`); the server HTML has `1`. Give it `children?: ReactNode` and render them first inside the `flex h-full flex-col` box. **+13 B.** The children are server output, so a new current photo re-renders none of them. [VERIFIED: build]
- **Highlight with descendant selectors, no `:has()`.** The attribute sits on an ancestor of the spots, so the WebKit problem documented in `plate-layout.ts:520-524` cannot occur. A shared spot lists its numbers and `~=` matches one of them:

```css
[data-mini-current]{opacity:0}
[data-rail-current="5"] [data-mini-spot~="5"] [data-mini-current], …{opacity:1}
[data-mini-plate]{display:none}
@media (min-height:40rem){[data-mini-plate]{display:block}}
```

- One pure function `miniPlateMinRem(n)` returns 40 or 45 and feeds that media query, so number and CSS cannot drift apart.
- **CSP: an inline `<style>` is allowed, without a nonce.** The policy is `style-src 'self' 'unsafe-inline'` (`proxy.ts:191`), and `PlateSheet.tsx:81` already does this. Do **not** add a nonce to `style-src`: browsers then ignore `'unsafe-inline'` [ASSUMED: CSP rule from memory].
- Calls: `plateGroups(regionPlateSheet(id).pins)` gives `{ key, u, v, approximate, pins }`; `<ContourField sheet={sheet.contours} lod="hero" className="absolute inset-0" />` draws the contours. Do not call `plateCss`: its layout search and its `[data-plate-pin]` selectors belong to the big plate.
- Tested in both engines: rail → lit spot `1→1 2→2 3→3 4→4 5→"5 6" 6→"5 6" 7→7`; hidden at 639 px, shown at 640 px. [VERIFIED: experiment]

### 5. Header slot cap

- The class sits on both `mt-6` wrappers in `HeaderSlot.tsx` (lines 46 and 80). `DroneLoop.tsx` is unchanged: its box is a child and takes the wrapper's width.
- Prototype at 1440 × 800, 1440 × 720, 1280 × 720, 1024 × 768 and 1440 × 552 on all three regions: 15 px of air every time, caption row and box equally wide, caption never overflows. Below 640 px nothing changes. [VERIFIED: experiment]
- **LCP.** The picture keeps `loading="eager"` and `fetchPriority="high"`. The server HTML has no `<link rel="preload" as="image">`, so there is nothing else to keep in step. [VERIFIED: curl]
- **Gates.** The photo LCP budget (4,600 ms) covers `/photos/riffelsee-reflection`; the region pages are record-only, measured as a Pixel 7, which is below 640 px and so not affected. There is no Lighthouse run in CI. [VERIFIED: `e2e/perf/photo-baseline.spec.ts:8-30`, `photo-baseline.json`, `git grep -i lighthouse`]
- `headerSlotSizes` with the new cap passed the existing `srcsetFit` rows on all regions at 375, 768 and 1440 px.

**Existing tests that must change** (found by running them against the prototype)

| File and line | Pins today | Cause |
|---------------|-----------|-------|
| `components/photos/region/__tests__/HeaderSlot.test.tsx:38` | `'<div class="mt-6">'` | header |
| `lib/__tests__/image-sizes.test.ts:112-150` | four `headerSlotSizes` strings | header |
| `lib/__tests__/image-sizes.test.ts:230-233` | extend: pin `17rem` and `24rem` to the new constants | header |
| `lib/__tests__/image-sizes.test.ts:48,57-58,66-67,75-76,88-89` | 96, 968, 168 | rail width |
| `components/photos/__tests__/sequence-figure.test.tsx:100,107` | layout model `- 96 - 24`; fixes three of the four red rows | rail width |
| `components/photos/__tests__/sequence-figure.test.tsx:423` | 3:2 and 3:4 equally high at 1440 × 900. **No longer true:** 966 px is wider than the 904 px column. Move the row to 1440 × 840 | rail width |
| `e2e/photos-region.spec.ts:743` | rail column 96 | rail width |
| `e2e/photos-region.spec.ts:705-707` | exact count text; the sr-only ending breaks it for Zermatt | sheet |
| `components/photos/region/__tests__/SequenceFigure.test.tsx:167-169` | same | sheet |
| `components/photos/__tests__/lightbox-dialog.test.tsx:432-478` | `restoreFocus` signature and the opener fallback (rewrite, never delete) | focus |

Not affected: LBOX-08 matrix, stepping, sweep, keyboard, shell, audit, SEO, service worker, offline (452 of 459 passed). `image-sizes.test.ts:221-228` reads the rem value from the class, so it follows by itself.

### 6. Client-JS budget

`check-client-js.mjs` sums the raw bytes of every `.js` under `.next/static/chunks`. The cap is the base plus the allowance lines. CI's Linux build decides. **Room today: 0 B.** [VERIFIED: file read, local run]

The line for the first plan, in a commit without feature code. `phase` and `reason` must be non-empty strings, one line per phase, at most 4,096 B [VERIFIED: `check-client-js.mjs:71-96`]:

```json
"allowances": [{ "phase": "22", "bytes": 4096, "reason": "region page refinements: mini plate slot, layout-switch type, focus by photo (22 D-21)" }]
```

| Change | Measured |
|--------|----------|
| Page, switch, tiles, mini plate, header | 0 B (server) |
| Filter row and empty result | not in the measured build; server components, so 0 B expected |
| `RegionRail` takes children | +13 B |
| `share` object in `FigureTransition` | +33 B |
| Name registry imported by `FigureTransition` and `PhotoViewer` | +146 B |
| Focus by slugs, opener removed | −110 B |
| **Total** | **+82 B** |

**Must stay on the server:** `lib/regions.ts`, `lib/photos/plate-layout.ts`, the new layout and filter module, and any import of `regions.json` (once measured at +2,200 B, `lib/photos/routes.ts:14-18`). `lib/__tests__/client-graph.test.ts` guards the registry; add the new filter module to `SERVER_ONLY_MODULES` only if it imports data.

### 7. View-transition name registry (D-22)

**Names today** [VERIFIED: `git grep` for `viewTransitionName`, `view-transition-name`, `<ViewTransition`]

| Name | Set in | Mounted when |
|------|--------|--------------|
| `photo-{slug}` | `FigureTransition.tsx:35` | region page, no photo open |
| `photo-{slug}` | `PhotoViewer.tsx:637` | lightbox, or photo page once named |

No CSS file sets a name. `globals.css:431` styles the class `.morph`, not a name.

**Design:** `lib/view-transition-names.ts`, without imports.

```ts
/** Marks a layout or filter navigation, which must not animate. */
export const LAYOUT_SWITCH = 'layout-switch';
export const photoTransitionName = (slug: string): `photo-${string}` => `photo-${slug}`;

/** Every surface that mounts a name. Two rows with one page and one family need different states. */
export const TRANSITION_SURFACES = [
  { file: 'components/photos/region/SequenceFigure.tsx', page: 'region', state: 'sequence', family: 'photo' },
  { file: 'components/photos/region/PhotoTile.tsx',      page: 'region', state: 'sheet',    family: 'photo' },
  { file: 'components/photos/PhotoViewer.tsx',           page: 'region', state: 'photo open', family: 'photo' },
  { file: 'components/photos/PhotoViewer.tsx',           page: 'photo',  state: 'always',   family: 'photo' },
] as const;
```

The table is dropped from the client chunks when no client file reads it. [VERIFIED: searched the built chunks]

**The test, three parts:**

1. **Source scan** over `app/`, `components/`, `lib/` and `globals.css`: every `<ViewTransition name=` value is a call to a registry function, and there is no `viewTransitionName` or `view-transition-name` anywhere else. A new surface without a row turns it red.
2. **Table and data:** no two rows share page, state and family; and all names built from every slug and every region id are distinct across families. Phase 24 adds a family such as `region-{id}` and is covered at once.
3. **Render:** both layouts of a region with `ViewTransition` mocked. Tried and works:

```tsx
jest.mock('react', () => {
  const actual = jest.requireActual('react');
  return { ...actual, ViewTransition: ({ name, children }) => <div data-vt-name={name}>{children}</div> };
});
// expect names toEqual views.map((v) => photoTransitionName(v.slug)), all unique
```

The existing e2e row "no duplicate view-transition-name across open, three steps and close" (`photos-lightbox.spec.ts:1694`) stays; add the same check starting from the sheet.

### 8. Service worker, saved pages, proxy

| Question | Today | Change |
|----------|-------|--------|
| Pressing the switch | An RSC request (`_rsc`), which the worker never answers or stores (`service-worker.js:89-91,184`) | none |
| Loading or reloading `?layout=grid` | Stored under its full URL; offline that exact URL opens (`:63-84`) | none |
| Saved-pages list | A URL with a query makes no row (`saved-pages.ts:92`), so the list shows the region only if its plain URL is stored | none |
| Pressing offline | The RSC request fails and the browser loads the link's own URL, still as a replace. That gives the stored page or `/offline`, as the UI-SPEC's E3 row expects | none; one test |
| `legacyViewRedirect` | Fires only for the path `/photos` with one `view` parameter (`proxy.ts:242-247`). `?layout=grid` returned 200 on `/photos` and on a region | none; one Jest row |

The failed-request case was tested by aborting the RSC call: one document request to `?layout=grid`, `history.length` unchanged, 7 tiles, scroll back at the top. [VERIFIED: experiment]

Do not "fix" the cache with `ignoreSearch`: a filtered page could then answer for another one.

### 9. Testing

**`e2e/helpers/photo-fixtures.ts` injects nothing.** It is a named lookup of real slugs (`SLUGS`, `viewBySlug`). CONTEXT calls it "injected photo data for tests"; that is not what it does. Injection has to be built. [VERIFIED: file read]

**Make injection possible by props.** Split `RegionSequence({ id })` into a thin wrapper that reads the registry and a presentational component that takes `views`, tags, parsed state and names. Jest and Playwright then feed nine made-up photos without touching data.

| Test | Where | How |
|------|-------|-----|
| Rule on both sides (7 and 8 photos, 1 and 2 per value), parsing, counts, hrefs | Jest | pure functions |
| Rendering of the row, the empty result, singular "photograph" | Jest | `render` with injected props, as in `SequenceFigure.test.tsx` |
| Real data today: Zermatt has the switch, no region has filters | Jest | `regionPhotoViews`, `regionIds` |
| Keyboard, axe, wrapping at 375 px, exactly one current segment | Playwright | recipe below |

**Playwright recipe, tested, no fixture route:** the spec renders the component in Node, puts the HTML into the real page's answer, and blocks the script chunks so React does not undo it. Production CSS applies, axe can run, and Enter on a link makes a real navigation that the same route answers with the next state.

```ts
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

await page.route('**/_next/static/chunks/**/*.js', (r) => r.abort());
await page.route(/\/photos\/regions\/zermatt\?layout=grid/, async (route) => {
  const response = await route.fetch();
  const html = renderToStaticMarkup(createElement(RegionPhotographs, injected(route.request().url())));
  const body = (await response.text()).replace(SECTION, () => html);  // SECTION: the data-region-sequence section
  await route.fulfill({ response, body });
});
```

`javaScriptEnabled: false` does not work for the axe row: axe fails with "Frame cannot run scripts". [VERIFIED: experiment] Specs must stay `.ts` with `createElement`, because `tsconfig.e2e.json` includes `e2e/**/*.ts` only.

**Projects** [VERIFIED: `playwright.config.ts`]: `chromium`, `firefox`, `webkit` run every spec outside `visual/` and `perf/`; `smoke` runs `@smoke` in Chromium; `visual-dark` and `visual-light` run `visual/`; `perf` runs `perf/`. `@prod-only` drops a test from dev-server runs, `@chromium-only` from the other engines, `@no-win-webkit` from Windows WebKit. A test that asserts "focus stays on the pressed link" after a **mouse** click fails in Safari-like WebKit; press Enter there.

**Smoke list:** 25 keys in `smoke-tests.json`. No title has to change in this phase. Recommended addition, since three engines run only by hand: one `@smoke` row that switches to the sheet, opens a tile, closes it and checks the focus. Its key may join the list.

**Ratchet:** baseline 3,833 (2,956 Jest, 877 e2e). Raise it with `npm run guard:tests -- --update` once, in the last plan.

| Trigger | Runs |
|---------|------|
| Push to a new `ci/22-*` branch | `ci.yml` in full: Lint and Type Check, Unit Tests with the ratchet, Build and Smoke with the client-JS check, Security Audit, CI OK. No other engine, no pictures |
| Draft pull request to `main` | The same plus Dependency Review. A push to `gsd/…` alone starts nothing |
| `full-suite.yml`, by hand | `all`, `e2e`, `visual` or `perf`. Only a green `all` is the phase record |

### 10. Visual baselines

Per cause, in the order of D-23 [VERIFIED: `e2e/visual/README.md`, both workflow files]:

1. Commit the change with the reason and the expected list. Push: `git push origin HEAD:refs/heads/ci/22-NN`.
2. Claude starts it (D-24, named in the plan): `gh workflow run visual-baselines.yml --ref ci/22-NN -f update_mode=changed`. Always with `--ref`. `changed` also writes missing PNGs, so new shots need no other mode [VERIFIED: `playwright/lib/matchers/expect.js:12515`].
3. `gh run download <id> -n visual-baselines -D …` and compare with the declared list. Anything else stops and asks.
4. **Tim** reviews and commits the PNGs. Nobody else does.
5. Push to `ci/22-NNb`, then `gh workflow run full-suite.yml --ref ci/22-NNb -f part=visual`, then `node scripts/ci/check-visual-run.mjs --sha SHA --wait 30`.
6. `node scripts/ci/check-snapshot-commit.mjs --sha SHA --some --allow region`.

**New entries in `e2e/visual/routes.spec.ts`**

| Shots | How |
|-------|-----|
| `region/{zermatt,ortler,saalfelden}-top-1440x800` | A loop of its own at 1440 × 800. Reuse the settle steps and the wait for the loop button on Saalfelden |
| `region/zermatt-sheet-{375,768,1440}` | A loop of its own on `?layout=grid`. **Do not add it to `REGION_SHOTS`:** that loop waits for `[data-region-rail]` from 768 px, which the sheet does not have |

Put "photograph band at the nav's lower edge" into a selector-based scroll. Update the README's list and its count (76 tests per scheme becomes 82).

Causes 2 and 3 both may touch `zermatt-mid` and `zermatt-end`, so cause 3 starts only after cause 2's PNGs are committed.

---

## Architecture Patterns

### System Architecture Diagram

```
 GET /photos/regions/<id>?layout=&year=&season=
        |
   proxy.ts ── unknown id ──> neutral 404        (/photos?view=grid only: 308)
        |  CSP nonce
        v
   page.tsx (server)  await searchParams
        |
        v
   parse in lib/photos/*  ── n < 6, unknown, repeated ──> sequence, no filter
        |                                   |
     sequence                             sheet
        |                                   |
  figures + RegionRail(island)        filters (n >= 8 and rule) ─> tiles or empty result
        |   └ mini plate (server child)     |
        |     CSS reads data-rail-current   |
        └──────────────┬────────────────────┘
                       |  each photo: FigureTransition(island), data-photo-id
          click photo  |                       click switch/filter
                       v                              v
        @modal lightbox over the page       Link replace, type 'layout-switch'
        (query stays underneath)            share → none → no view transition
                       |
                 close = Back
                       v
        restoreFocus(shown slug → opened slug → h1)
```

### Recommended structure

| File | New? | Responsibility |
|------|------|----------------|
| `lib/view-transition-names.ts` | new | names, switch type, surface table |
| `lib/photos/region-layout.ts` | new | thresholds, `parseLayout`, filter rule, parsing, counts, hrefs. Pure, no data import |
| `lib/photos/image-sizes.ts` | edit | `RAIL_COLUMN_PX`, header constants, tile sizes |
| `lib/photos/region-rail.ts` | edit | `miniPlateMinRem(n)` beside `RAIL_MAX_PHOTOS` |
| `components/photos/region/MiniPlate.tsx` | new, server | contours, spots, stylesheet |
| `components/photos/region/LayoutSwitch.tsx` | new, server | two links |
| `components/photos/region/PhotoTile.tsx` | new, server | one tile, plain props (Phase 23 reuses it) |
| `components/photos/region/SheetFilters.tsx` | new, server | filter row |
| `components/photos/region/RegionSequence.tsx` | edit | wrapper plus presentational part |
| `app/(site)/photos/regions/[region]/page.tsx` | edit | `searchParams` |

Build region URLs from `regionHref(id)`: `lib/__tests__/photo-routes.test.ts` fails on a hand-written path.

### Suggested order

1. Allowance line (its own commit). Then the name registry with its test, no visible change.
2. Header slot, its `sizes` and tests → baseline set 1.
3. Rail column 160 px, mini plate → baseline set 2.
4. Layout model, switch, sheet, `share` object, focus by slug, LBOX rows → baseline set 3.
5. Filters with injected data.
6. Ratchet, draft pull request, full suite `all`, VERIFICATION, todo moved to done.

The focus change can go in step 1 or 4; it stands alone and passes today's specs.

**Runs to name in the plans (D-24):** three `visual-baselines` runs, three `full-suite part=visual` runs, one `full-suite part=e2e` after step 4 or 5 (the first look at Firefox and Linux WebKit), and one `full-suite part=all` at the close.

### Anti-patterns to avoid

- **`share="none"` without a type:** kills the lightbox morph as well.
- **`default` left out next to an object `share`:** the pair keeps working, but every unrelated transition animates the photos. Keep `default="none"`.
- **`useSearchParams` in a client file:** costs bytes and duplicates the server's state.
- **`data-sequence-item` or `data-plate-*` on tiles and spots:** the rail and the big plate's CSS would pick them up.
- **An overflow class on any ancestor of the rail column:** breaks the sticky box; `SequenceFigure.test.tsx` checks it.

## Don't Hand-Roll

| Problem | Don't build | Use instead | Why |
|---------|-------------|-------------|-----|
| Knowing the current photo | A second observer or scroll listener | `data-rail-current` | D-09; already handles gaps and jumps |
| Grouping photos at one spot | New distance rule | `plateGroups` | Mini plate and big plate must agree |
| Contour drawing | An `<img>` or inline SVG | `ContourField` | Token colour, same file as the big plate |
| Turning animation off for one navigation | `flushSync`, `skipTransition()`, timers | `transitionTypes` + `share` map | React's own mechanism; tested cold and slow |
| Focus reveal | `scrollIntoView` | `revealTrigger` | Ring clearance, nav height, restoration race |
| Selector escaping | `CSS.escape` | `cssEscape` | Works where the native one is missing |
| Whitelisting parameters | Regex cleaning | exact match, as `lib/route-log.ts` | Repeated values arrive as arrays |

## Common Pitfalls

### Pitfall 1: The page fades although the photos do not
**What goes wrong:** Only the photo pairs are fixed and the page still cross-fades. **Why:** any single participating boundary starts a transition, and the root then takes part. **How to avoid:** assert that `startViewTransition` is not called during a switch, not only that no `photo-*` pseudo-element exists. `recordViewTransitions` in `e2e/helpers/view-transitions.ts` counts the calls. **Warning sign:** a later feature (Phase 24) adds a boundary outside a host element on this page.

### Pitfall 2: The rail check blocks the sheet's screenshots
See Finding 10.

### Pitfall 3: `vh` and `svh`
`sizes` uses `vh`, the CSS uses `svh`. That is on purpose: `sizes` must be an upper bound. Do not align them.

### Pitfall 4: Local build side effects
`npm run build` rewrites `public/service-worker.js`, and old chunks inflate the byte count. Before: `rm -rf .next/static`. After: `git restore public/service-worker.js`. The existing `.next` is from 2026-12-28 01:45, after the last source change (01:37), so it matches today's code but not this phase's.

### Pitfall 5: Media queries in rem
`min-height: 40rem` follows the browser's font-size setting, not the page's. At 200 % text size the plate gives way at 1280 px. That is wanted, but tests at 639 and 640 px assume 16 px.

### Pitfall 6: Screen-reader ending in the count line
`toHaveText` includes sr-only text. Give the visible part its own hook, or expect the full string for regions with a switch.

### Pitfall 7: Seasons in the wrong order
The enum begins with winter. Map over an own calendar-order array, never over the enum or `Set` insertion order.

## Code Examples

### `headerSlotSizes` with the cap (prototype, passed the existing fit rows)

```ts
export const HEADER_SLOT_RESERVE_PX = 272; // 17rem
export const HEADER_SLOT_MIN_PX = 384; // 24rem

const cap = `max(${Math.ceil(HEADER_SLOT_MIN_PX * factor)}px, calc((100vh - ${
  NAV_PX + HEADER_SLOT_RESERVE_PX
}px) * ${ratio(Math.min(ar, SLOT_RATIO))}))`;
// each tier but the last: min(<today's term>, cap)
```

### Filter rule (sketch, not run)

```ts
export const FILTER_MIN_PHOTOS = 8;
export const FILTER_MIN_VALUES = 2;
export const FILTER_MIN_PER_VALUE = 2;

/** Whether one filter splits the whole region: enough photos, and two values with two or more each. */
export function filterShows(values: readonly (string | null)[]): boolean {
  if (values.length < FILTER_MIN_PHOTOS) return false;
  const counts = new Map<string, number>();
  for (const v of values) if (v !== null) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts.values()].filter((n) => n >= FILTER_MIN_PER_VALUE).length >= FILTER_MIN_VALUES;
}

/** The chosen value, or null for All: an exact match with one of the region's own values. */
export const parseFilter = (raw: unknown, values: readonly string[]): string | null =>
  typeof raw === 'string' && values.includes(raw) ? raw : null;
```

Links carry the value from the region's list, never the raw parameter.

### e2e: a switch starts no view transition

```ts
await recordViewTransitions(page);
await page.goto('/photos/regions/zermatt');
const before = (await waitForViewTransitionsSettled(page)).count;
await page.getByRole('link', { name: 'Contact sheet', exact: true }).press('Enter');
await expect(page).toHaveURL(/\?layout=grid$/);
await expect(page.locator('li[data-sheet-tile]')).toHaveCount(7);
expect((await waitForViewTransitionsSettled(page)).count).toBe(before);
```

## State of the Art

| Old approach | Current approach | Since | Impact |
|--------------|------------------|-------|--------|
| `router.replace` in an island to tag a navigation | `Link` `transitionTypes` | Next 16.2.0 | The switch needs no client file |
| Focus return through `document.activeElement` | Focus by data key | this phase | Works where a click does not focus a link |

## Assumptions Log

| # | Claim | Section | Risk if wrong |
|---|-------|---------|---------------|
| A1 | Firefox behaves like Chromium and WebKit on a switch (no transition, focus kept) | 1 | A fix after the `part=e2e` run; no plan change |
| A2 | Linux WebKit focuses a clicked **link** as it does a button (the helper documents buttons only) | 3 | None if the row cancels `mousedown` as recommended |
| A3 | The CI Linux build gives the same byte differences as this Windows build (the unmodified build is byte-equal) | 6 | A few bytes, far inside 4,096 B |
| A5 | A nonce in `style-src` switches off `'unsafe-inline'` | 4 | None while the CSP stays unchanged, which is the advice |
| A4 | The filter sketch and the injected section (instead of the injected row alone) work as described | 9, Code Examples | Small test-code changes |

## Open Questions

None for Tim. The settled documents answer every product choice, and the technical questions were answered by experiment.

## Environment Availability

| Dependency | Required by | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node | everything | yes | 26.15.1 locally; the project names 24.x | CI uses `.node-version` |
| Chromium for Playwright 1.66.1 | local e2e | yes | build 1260 | - |
| WebKit for Playwright 1.66.1 | focus rows | no (needs 2413) | 2388 installed; it ran every script here through `executablePath` | Linux WebKit in `full-suite part=e2e` |
| Firefox for Playwright 1.66.1 | cross-engine | no (needs 1589) | 1572 cannot run scripts here | `full-suite part=e2e` |
| Linux Playwright container | baselines | CI only | v1.66.1-noble | none; never make baselines locally |
| GitHub CLI | pushes, runs | yes | 2.108.0 | - |

**Missing with no fallback:** none.

## Validation Architecture

### Test framework

| Property | Value |
|----------|-------|
| Framework | Jest 30.5.2 (jsdom) and Playwright 1.66.1 |
| Config files | `jest.config.js`, `playwright.config.ts` |
| Quick run | `npx jest lib/__tests__/image-sizes.test.ts lib/__tests__/region-rail.test.ts components/photos` |
| Full Jest | `npm test` (2,956 tests, about 21 s here) |
| Local e2e | `npm run build && npm run start`, then `PW_PROD=1 PW_REUSE=1 npx playwright test --project=chromium photos-region photos-lightbox` (the 13 related spec files, 459 tests, took 87 s) |
| Full suite | `gh workflow run full-suite.yml --ref BRANCH -f part=all` |

### Sampling rate

- **Per task commit:** quick run, plus `npm run type-check` when a signature changes.
- **Per plan:** `npm run lint`, `npm test`, the related specs in Chromium against a production build, and `npm run budget:client-js`.
- **Per visual cause:** one baseline run and one `part=visual` run.
- **Phase gate:** `full-suite part=all` green, run id and SHA in VERIFICATION, with the client-JS figure (D-26).

### Requirement → test map

| Req | Behaviour | Type | Command or file | Exists? |
|-----|-----------|------|-----------------|---------|
| VIDEO-04 | Row ≥ 4 px inside the window, equal edges, at 5 windows × 3 regions; button and ring on Saalfelden | e2e | `playwright test --project=chromium photos-region -g "first screen"` | Wave 0 |
| VIDEO-04 | Floor 384 × 216, box and row fit after one scroll at 720 × 450 and 844 × 390; caption in two lines | e2e | same file | Wave 0 |
| VIDEO-04 | `sizes` strings and rem pins | unit | `jest lib/__tests__/image-sizes.test.ts` | edit |
| VIDEO-04 | CLS and axe on the region template | e2e, smoke | `audit.spec.ts` | yes |
| REGION-08 | Lit spot equals `data-rail-current` for every photo of every region | e2e | `photos-region -g "mini plate"` | Wave 0 |
| REGION-08 | Height function at 13, 14, 16; every spot ≥ 8 px inside; stylesheet; `aria-hidden` | unit | `jest region-rail`, new `MiniPlate.test.tsx` | Wave 0 |
| REGION-08 | Focus in view with the plate shown, 1440 × 800 and 1024 × 768 | e2e | LBOX-08 matrix rows | Wave 0 rows |
| REGION-09 | Parsing at 5 and 6 photos, wrong case, repeated value | unit | `jest region-layout` | Wave 0 |
| REGION-09 | Switch by mouse and Enter: URL, history length, scroll, focus, no view transition | e2e | `photos-region -g "contact sheet"` | Wave 0 |
| REGION-09 | Tiles: order, columns at 375/768/1440, ratio, caption equals the map's number | e2e, unit | same, `PhotoTile.test.tsx` | Wave 0 |
| REGION-09 | Tile opens with the morph; the sheet stays after stepping and closing | e2e | `photos-lightbox` | Wave 0 rows |
| REGION-09 | Status line text, `aria-current`, axe on the sheet at 3 widths | e2e | `audit.spec.ts` `PHOTO_STATES` row | Wave 0 row |
| REGION-09 | `?layout=grid` is never redirected; no saved-pages row | unit | `jest proxy saved-pages` | Wave 0 rows |
| REGION-09 | No two surfaces share a name | unit | `jest view-transition-names` | Wave 0 |
| PHOTO-09 | Rule at 7/8 photos and 1/2 per value; year and season judged apart | unit | `jest region-layout` | Wave 0 |
| PHOTO-09 | Real data: which regions show switch and filters | unit | `jest region-layout` | Wave 0 |
| PHOTO-09 | Row, counts, disabled zero, empty result | component | `SheetFilters.test.tsx` | Wave 0 |
| PHOTO-09 | Keyboard, axe, wrapping at 375 px, one current segment | e2e, injected | new `e2e/photos-filters.spec.ts` | Wave 0 |
| PHOTO-09 | Shown photo hidden by a filter → focus on the opened tile, ring in view | e2e, unit | hook removed from one tile, `mousedown` cancelled; `lightbox-dialog.test.tsx` | Wave 0 row |

### Wave 0 gaps

- [ ] `lib/__tests__/view-transition-names.test.tsx`
- [ ] `lib/__tests__/region-layout.test.ts`
- [ ] `components/photos/region/__tests__/{MiniPlate,LayoutSwitch,PhotoTile,SheetFilters}.test.tsx`
- [ ] `e2e/helpers/region-injection.ts`: nine injected photos and the route recipe, shared with Jest
- [ ] `e2e/photos-filters.spec.ts`
- [ ] New rows in `photos-region`, `photos-lightbox`, `audit`, `visual/routes`, `proxy.test.ts`, `saved-pages.test.ts`

No framework install is needed.

## Security Domain

`security_enforcement` is not set in `config.json`, so it counts as enabled. The untrusted input is the query string. ASVS level 1.

| ASVS category | Applies | Control |
|---------------|---------|---------|
| V2 Authentication, V3 Sessions, V4 Access control | no | Public, read-only pages |
| V5 Input validation | **yes** | Exact match against `grid`, the region's own years and the four seasons; arrays and unknown values count as absent |
| V6 Cryptography | no | The CSP nonce is unchanged |
| V14 Configuration | yes | CSP unchanged. No new source, no `style-src` nonce |

| Threat | STRIDE | Mitigation |
|--------|--------|------------|
| Markup through `?layout=` or `?year=` (reflected XSS) | Tampering | The raw value is never rendered. The empty-result sentence prints the segment labels. React escapes text. Next writes the query into its flight data URL-encoded (`%3Cscript%3E`) [VERIFIED: curl] |
| A link built from the query (open redirect, `javascript:`) | Tampering | Hrefs come from `regionHref(id)` plus whitelisted values |
| CSS injection through the generated stylesheet | Tampering | It holds only integers 1 to 16 and fixed selectors. No slug and nothing from the request |
| Prototype keys such as `?layout=__proto__` | Tampering | Look values up with `includes` on arrays, never as object keys |
| Many query variants for one page | DoS, SEO | Bounded work: at most 16 photos, no I/O. Responses are `no-store`; the canonical is always the plain path |
| Cached variant served for another URL | Spoofing | The worker matches the full URL; do not add `ignoreSearch` |
| Injected test data reaching production | Info disclosure | It lives under `e2e/` and `__tests__/` only; no route is added |

Tests to require: the parsing table of Finding 2 as Jest rows, plus one e2e row that loads `?layout=<script>…` and `?layout=grid&year=<img…>` and finds the plain page.

## Sources

### Primary (HIGH confidence)

- **Prototype** on a copy of `d2242b2` with six production builds, Chromium 1260 and WebKit 2388. Logs and the patched sources are in `C:/Users/tim/.claude/jobs/3b1200d1/tmp/research/` (temporary; `node_modules` removed).
- Bundled Next docs: `api-reference/components/link.md`, `api-reference/file-conventions/page.md`, `api-reference/functions/use-router.md`, `guides/view-transitions.md`, `guides/content-security-policy.md`.
- Installed code: `next/dist/client/app-dir/link.js`, `sequential-router-queue.js`, compiled `react-dom-client`, `playwright/lib/matchers/expect.js`.
- Repository files named with their lines above; both workflow files, `scripts/README.md`, `e2e/visual/README.md`.

### Secondary, tertiary

None. No web search was needed.

## Metadata

**Confidence breakdown**

- Stack: HIGH, nothing changes.
- Architecture: HIGH, prototyped in full except the filter model.
- Pitfalls: HIGH, each one seen in a run or read in code.
- Firefox: no local evidence.

**Research date:** 2026-12-30
**Valid until:** 2027-01-29, or the next Next or React upgrade (then repeat the switch test)
