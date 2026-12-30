# Phase 22: Region Page Refinements - Context

**Gathered:** 2026-12-30
**Status:** Ready for UI-SPEC, then planning

<domain>
## Phase Boundary

Four refinements of the region pages (`/photos/regions/<id>`), rendered on the server with almost no new client JS:

1. The header picture or drone loop and its 44 px control row fit on the first screen of low windows (VIDEO-04).
2. A sticky mini plate beside the sequence marks where the current photo was taken (REGION-08).
3. Visitors can switch a region with enough photos to a contact sheet and back (REGION-09).
4. Tag filters exist and are tested, but stay hidden until a region is large enough (PHOTO-09).

Not in this phase: the lightbox thumbnail index, "Ask about this photo" and the rights page (Phase 23), the overview and its morph (Phase 24), and loops inside the sequence or the lightbox (Phase 25).

</domain>

<decisions>
## Implementation Decisions

"Tim" marks an answer Tim gave on 2026-12-30. "Claude" marks a default. The defaults in D-08, D-13 and D-14 were shown to Tim in the discussion and met no objection.

### Header picture on low windows
- **D-01:** The size limit applies to every region page, not only to pages with a drone loop (Tim). Zermatt, Ortler and Saalfelden match, and a later loop needs no further change.
- **D-02:** On a low window the smaller picture is centred in the page column, and the caption row with the control has the same width as the picture (Tim). The Pause button stays at the picture's corner. There is no full-width black band and no left alignment.
- **D-03:** Only low windows change (Claude, from VIDEO-04). Below 640 px the picture stays full-bleed, and a window tall enough for the 1088 × 612 box keeps it. The box has its size before the image loads (CLS 0), and `sizes` follows the new width.
  - Estimate from the measured button position (y = 889 to 933 at 1440 px wide): the box starts about 269 px down and the row needs 52 px. That leaves about 852 × 479 at 1440 × 800 and 709 × 399 at 1440 × 720. The plan measures the real values.

### Mini plate
- **D-04:** The mini plate sits on top of the altimeter rail, in the same sticky column, which grows from 96 px to about 160 px (Tim). It shows from 768 px up, like the rail. The photo column shrinks from 968 px to about 904 px at most, which only matters on windows tall enough for a photo to fill the column.
- **D-05:** It shows the region's contour lines and every photo's spot as a small muted dot, dashed when the position is approximate. The current spot is larger and in the accent colour. No numbers and no relief shading (Tim). It uses the contour file the page already loads.
- **D-06:** It is display only (Tim): `aria-hidden`, no pointer events, nothing focusable, like the rail. The big plate and its key list stay the way to jump to a photo.
- **D-07:** The highlight switches in place: the old spot fades to muted while the new one lights up. No marker travels across the map. Under reduced motion the switch is instant (Tim).
- **D-08:** When the window is too low for both, the mini plate gives way and the rail stays (Claude, shown to Tim).
- **D-09:** The mini plate and the rail read one signal, `data-rail-current`, so they can never disagree. No second observer and no scroll listener (Claude, from the research).

### Contact sheet
- **D-10:** A region offers the switch from 6 photos on (Tim). Today that is Zermatt only (7); Ortler and Saalfelden have 2 each. The number is one named constant. Below it the switch is absent, and `?layout=grid` renders the normal sequence.
  - This answers the ROADMAP input "a photo threshold for the grid toggle, or none". Success criterion 3 and REGION-09 are therefore read as "a region page with at least 6 photos".
- **D-11:** The tiles form equal-width columns: three on a desktop, fewer on narrow screens (Tim). Every tile keeps its photo's own ratio and is never cropped, so Zermatt's panorama (2.14:1) is lower than its 3:2 neighbours. The order is the sequence's: altitude, lowest first.
- **D-12:** Under each tile stand the number, the title and the altitude, for example "3 · Matterhorn from the Glacier Trail · 2,585 m" (Tim). The number is the one on the big map. Camera data stays in the sequence and the lightbox.
- **D-13:** The switch has two states, "Sequence" and "Contact sheet", and sits in the heading row of the "Photographs" section (Claude, shown to Tim). Focus stays on the control after switching.
- **D-14:** In the contact sheet the rail and the mini plate are hidden, because all photos are visible at once. A tile opens the lightbox and closing it returns to the tile. The big map's badges and key rows jump to the tiles, so a tile carries the same `photo-{slug}` target as a figure (Claude, shown to Tim).
- **D-15:** The server reads `?layout=grid` from a whitelist and renders exactly one of the two layouts. Switching replaces the history entry and keeps the scroll position. The canonical URL stays the plain region path (ROADMAP, REGION-09).

### Tag filters
- **D-16:** The rule is strict (Tim). A filter appears only if the region has at least 8 photos and at least two of that filter's values have 2 or more photos each. No live region meets it today. It is one pure function with its numbers as named constants.
- **D-17:** Only year and season can become filters (Tim). Subject tags are out. A photo without a value, such as the film scan without a season, shows only under "All" and never forms a choice.
- **D-18:** Filters appear only in the contact sheet, above the tiles (Tim). The sequence always shows the whole climb, so the rail, the mini plate and "n / N" never have gaps. A filter parameter without `layout=grid` is ignored.
- **D-19:** A lightbox opened from a filtered sheet steps through the whole region with the usual "n / N" (Tim). If a visitor steps to a photo that the filter hides and closes there, focus returns to the tile that was opened. `restoreFocus` already falls back to the opener.
- **D-20:** The filters ship hidden and tested (Tim, as part of the strict rule):
  - tests with injected data on both sides of each number (7 and 8 photos, 1 and 2 photos per value);
  - rendering, keyboard and axe tests of the filter row with injected data;
  - a test on the real data that pins which regions show the switch and the filters today, so a new photo forces a look at both;
  - no fixture route in production. VERIFICATION says that no live page shows the filters.

### Budget, order and evidence
- **D-21:** Phase 22 may add one client-JS allowance line of at most 4,096 B to `scripts/ci/client-js-budget.json`. Tim approved the amount for each of the phases 22 to 25 on 2026-12-26 (20 D-20). It goes in with the first plan, in a commit without feature code. The aim stays close to 0 B, because the cap has 0 B of room today.
- **D-22:** The first plan adds a registry of view-transition names with a test that no two surfaces on one page can use the same name (ROADMAP scope note). Phase 24 uses it.
- **D-23:** Baselines are updated once per cause, in this order: header slot, mini plate, contact sheet. Each has its own declared PNG set, and Tim commits the PNGs. The 1440 × 800 case needs its own evidence, because today's region shots are 900 px high.
- **D-24:** Push permission for this phase (Tim: "Branches, draft PR, planned runs (Recommended)").
  - **Covered:** new `ci/22-*` branches and fixes to them; the Phase 22 branch with one draft pull request to `main` and re-runs of its CI; each screenshot-baseline or full-suite run on those branches that a plan names in advance.
  - **Excluded:** force pushes, pushes to `main`, merging, committing baseline PNGs, starting anything on `main`. An unplanned run or an unexpected picture change stops and asks.

### Process
- **D-25 [informational]:** `/gsd-ui-phase 22` with the ui-ux-pro-max skill comes before planning, and Tim approves the UI-SPEC (ROADMAP).
- **D-26 [informational]:** The phase closes with one green full-suite run (run id and SHA) and the client-JS figure in VERIFICATION (ROADMAP "Phase close").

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

### Folded Todos
- **Keep the drone loop's Pause button on the first screen on low windows** (2026-12-19, ui, minor). In Edge at 1440 px wide, none of the 44 px button is visible at a window height of 768 or 800, and 11 px at 900. It is VIDEO-04; D-01 to D-03 settle its open questions. The todo moves to done when the phase closes.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Scope and requirements
- `.planning/ROADMAP.md` "Phase 22: Region Page Refinements": goal, success criteria, scope notes, baselines, phase close.
- `.planning/REQUIREMENTS.md`: VIDEO-04, REGION-08, REGION-09, PHOTO-09 and the "Out of Scope" table.
- `.planning/todos/pending/2026-12-19-keep-the-drone-loop-s-pause-button-on-the-first-screen-on-lo.md`: the measurements behind VIDEO-04.

### The design this phase changes
- `.planning/milestones/v2.1-phases/18-immersive-survey-layout/18-UI-SPEC.md`: Contract 2 ("Header slot", "Facts and plate", "Sequence", "Figure = map collar", "Altimeter rail").
- `.planning/milestones/v2.1-phases/18-immersive-survey-layout/18-CONTEXT.md`: D-05 to D-08 (header slot, fixed nav, rail from 768 px, pins scroll to the figure) and D-21 (region screenshots).
- `.planning/milestones/v2.1-phases/19-drone-loops/19-UI-SPEC.md` and `19-CONTEXT.md` in the same folder: the loop, its control and the caption row (D-06 to D-08, D-14, D-15).
- `.planning/milestones/v2.1-phases/19-drone-loops/19-UI-REVIEW.md`: fix 2, the source of VIDEO-04.

### Research
- `.planning/research/ARCHITECTURE.md`: Patterns 3 and 4, and the sections on REGION-F1, REGION-F2 and PHOTO-F3.
- `.planning/research/PITFALLS.md`: Pitfalls 10 (transition names), 11 (sticky element hides focus), 12 (`?view=grid`) and 13 (features no real data reaches).
- `.planning/research/FEATURES.md`: sections B, C, H and K. Its advice against URL state and for tying playback to the control was not taken (`SUMMARY.md` disagreements 7 and 11).
- `.planning/research/SUMMARY.md`: the table of disagreements.

### Budgets, CI and baselines
- `scripts/ci/client-js-budget.json` and `scripts/ci/check-client-js.mjs`: the cap and the allowance line (D-21).
- `.planning/phases/20-toolchain-baselines/20-CONTEXT.md` D-19 to D-22: how an allowance is added and measured.
- `scripts/README.md`: when to run the full suite, and the pipeline's rules.
- `e2e/visual/README.md`: how baselines are made and compared.
- `scripts/guards/smoke-tests.json`: the pinned smoke tests; renaming one needs an edit here in the same commit.

### Next.js (this version differs from training data, see `AGENTS.md`)
- `node_modules/next/dist/docs/app/guides/view-transitions.md`
- `node_modules/next/dist/docs/app/api-reference/components/link.md`

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `components/photos/region/HeaderSlot.tsx` (server): both header kinds sit in a `mt-6` wrapper. The limit belongs on that wrapper; a class in `DroneLoop.tsx`, a client island, would cost client bytes.
- `lib/photos/image-sizes.ts`: `headerSlotSizes`, `figureSizes` and `RAIL_COLUMN_PX = 96` hold the layout numbers. `lib/__tests__/image-sizes.test.ts` pins them to the CSS, so D-03 and D-04 change both sides together.
- `components/photos/region/RegionRail.tsx` (client): writes `data-rail-current` on its root. It can take the mini plate as server-rendered children, a change of a few bytes.
- `lib/regions.ts` `regionPlateSheet(id)`: pins with sheet positions, precision and the contour URL. `components/terrain/ContourField.tsx` draws the contours.
- `lib/photos/plate-layout.ts`: `plateGroups` (pins that share a spot) and `plateCss`, the pattern for a generated stylesheet that highlights by attribute.
- `components/photos/region/SequenceFigure.tsx`, and `PhotoView.tile` (640, 1024 and 1600 px) in `lib/photos/view-model.ts` for the tiles.
- `app/(site)/roadmap/page.tsx`, `components/roadmap/RouteLogFilters.tsx` and `lib/route-log.ts`: filters in the URL with whitelists, counts and disabled empty combinations. `RouteLogFilters` is a client island; a link-based version avoids its bytes.
- `e2e/helpers/photo-fixtures.ts`: injected photo data for tests.

### Established Patterns
- Region pages render per request because of the CSP nonce, so reading `searchParams` on the server costs nothing extra.
- Rules live as pure functions in `lib/photos/*` with Jest tests, and islands hold none of their own (`region-rail.ts`, `stepping.ts`).
- Exactly one element per page may carry `photo-{slug}` as a transition name (`FigureTransition.tsx`). Rendering one layout at a time keeps that true.
- No ancestor of the rail column may clip overflow, or the sticky column stops working (18-RESEARCH Pitfall 10).
- `RAIL_MAX_PHOTOS = 16` assumes the rail has the column to itself at 640 px height, which D-08 has to respect.

### Integration Points
- `app/(site)/photos/regions/[region]/page.tsx` gains `searchParams`; `RegionSequence.tsx` gains the layout, the switch and the filters.
- `LightboxDialog.tsx` `restoreFocus` finds its target by `data-photo-id`, so tiles need it too. The mini plate sits beside the photos and not under the nav, so it should never cover a restored target. The LBOX-08 matrix in `e2e/photos-lightbox.spec.ts` still needs a row with the mini plate visible and rows for the sheet.
- `proxy.ts` `legacyViewRedirect` answers `/photos?view=grid` with a 308. A test should show that `?layout=grid` never triggers it.
- `public/service-worker.js` and `lib/saved-pages.ts`: check how a region URL with a query is stored for offline use.
- `e2e/visual/routes.spec.ts`: 24 region shots, all 900 px high. By the estimate in D-03 the picture shrinks a little at 1440 × 900 as well (to about 1029 px), so the top shots at 1440 change, and D-04 changes shots that show the rail.

</code_context>

<specifics>
## Specific Ideas

- The Pause button should stay at the corner of the film, which is why the row shrinks with the picture.
- The mini plate and the rail should read as one instrument: where, and how high.
- The contact sheet should feel calm and orderly, like a real contact sheet with numbered frames that match the map.

</specifics>

<deferred>
## Deferred Ideas

- Subject tags (matterhorn, clouds, reflection) as filters. They need a clean-up first: "landscape" is on 10 of 11 photos and most tags occur once.
- A lightbox that steps through the filtered photos only. It needs client code and a way to pass the filter to the photo route.

</deferred>

---

*Phase: 22-Region Page Refinements*
*Context gathered: 2026-12-30*
