# Phase 22 — UI Review

**Audited:** 2026-12-31
**Baseline:** 22-UI-SPEC.md (approved, defaults P1 to P7), with ui-ux-pro-max where the spec is silent
**Screenshots:** captured (Playwright Chromium against the production server on :3222; 1440x900, 1440x800, 1024x768, 768x1024, 375x667, 320x568; kept outside the repository in `C:/Users/tim/.claude/jobs/3b1200d1/tmp/ui-review`)
**Interaction captures:** off. Separately from that feature, scripted Playwright probes checked the switch by keyboard, tile hover and focus, lightbox open, step and close, low windows and browser text size.

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 4/4 | Every live string matches the contract |
| 2. Visuals | 3/4 | The resting approximate mark on the mini plate is barely visible (opinion) |
| 3. Color | 4/4 | No new colour; accent only on the current spot, the rail marker and the selected bar |
| 4. Typography | 3/4 | Tile captions often end a line on a bare "·" (opinion; the spec asks for this break) |
| 5. Spacing | 3/4 | With a larger browser text size the header reserve no longer holds (`--nav-h` is px, the nav is rem) |
| 6. Experience Design | 4/4 | Switch, focus, scroll position and lightbox return behave as specified |

**Overall: 21/24**

No BLOCKER. Three WARNINGs.

---

## Top 3 Priority Fixes

1. **`--nav-h: 64px` while the header is `h-16` (4rem)** — visitors with a larger browser text size get the caption row and Pause button partly or wholly below the fold — set `--nav-h: 4rem` in `app/globals.css:53`. At 16px nothing changes. Computed, not tried: at 24px and 1440x900 the row would end near y = 877 instead of 909. The token also drives the scroll margin, the sticky rail and the menu height, so run the existing rows after the change.
2. **Resting approximate spot is very faint** — on Zermatt, photo 4's place is easy to miss unless it is lit — thicken the ring (1px to 1.5px) or add a small centre dot (`MiniPlate.tsx:88-101`). This changes the approved "Marks" table, so it needs Tim's yes and new baselines.
3. **Trailing "·" in wrapped tile captions** — reads as a broken line — when the altitude drops to its own line, let the separator disappear with it, or always put the altitude on a second line (`PhotoTile.tsx:104-106`). This also changes approved Contract 3, so it needs Tim's yes.

---

## Detailed Findings

### Pillar 1: Copywriting (4/4)

- `Sequence`, `Contact sheet`, group name `Photograph layout`: `LayoutSwitch.tsx`, as specified.
- Count line: `7 photographs, lowest first, shown as a contact sheet` (read from the live grid page); sr-only ending set in `RegionSequence.tsx` `CountLine`.
- Empty state (code only, hidden live): `No photographs match`, the sentence and `Show all photographs` match Contract 4 (`SheetFilters.tsx`, `EmptySheet`).
- Tile captions match the big map's numbers and titles on all seven photos (seen at 1440).
- `?layout=grid&year=2019&season=summer` shows no filter row and the full count, as specified.
- No generic label found. No finding against the spec.

### Pillar 2: Visuals (3/4)

- **WARNING, opinion beyond the spec.** Zermatt mini plate, 1440x800 and 768x1024: the resting approximate mark (7px ring, 1px line, four dashes) nearly disappears among the contours next to the solid 6px discs. It follows the spec's "Marks" table exactly.
- Minor, opinion: the contour lines on the 160px plate are very faint, most of all on Saalfelden, where one lit mark floats on a near-black square. The spec asks for quiet lines.
- Meets the spec: the current spot is found at once (12px accent, exact and approximate); Zermatt's spots 1 and 2 stay apart; the sheet reads as one calm group; the panorama hangs at the row's top; the seventh tile starts at the left.
- Meets the spec: the header box is centred and the same width as its caption row at every size measured. Ortler's portrait cover is narrow inside a wide black box at 1440x800, which Contract 1 accepts.

### Pillar 3: Color (4/4)

- No hex or `rgb()` value in `components/photos/region/*.tsx` (`git grep`).
- Accent: `MiniPlate.tsx:70,107,109`, `RegionRail.tsx:149`, `SegmentLink.tsx:40`. All on the reserved list.
- Observation, not scored: the selected segment's fill differs only slightly from the track (`surface-overlay` on `surface-raised`); the accent bar and ink text carry the state, as specified.
- A light colour scheme renders the same dark page. This matches "Theme: Dark only". The contrast guard was not re-run.

### Pillar 4: Typography (3/4)

- Measured on every captured page: sizes 14, 16, 24, 40px and weights 400, 600 only. Matches the contract.
- No truncation; no caption overflows its tile at any captured width (`scrollWidth` against `clientWidth`).
- **WARNING, opinion beyond the spec.** The first caption line ends on "·" with the altitude below: at 1024x768 tiles 2, 3 and 4; at 768x1024 tiles 1, 4 and 5; also several at 375 and 320. At 1440 all captions take one line. The spec's no-break space prevents a leading dot, and this is its other side (`PhotoTile.tsx:104-106`).

### Pillar 5: Spacing (3/4)

- Grid gaps and tile widths match the contract: 131, 159, 221, 301 and 347px at 320, 375, 768, 1024 and 1440. Mini plate 160x160. Switch track 264x54. No sideways scrolling at any captured size.
- At 16px text the caption row ends 15px inside the window at 1440x900, 1440x800 and 1024x768 (y = 885, 785, 753) on all three regions. At 552px of height and below, the 384x216 floor applies (row bottom 537), as specified.
- **WARNING, against the spec.** Spacing Scale says the 17rem reserve and 24rem floor "grow with the visitor's text size, as the band above does". The reserve does, but `--nav-h` stays 64px (`app/globals.css:53`) while the header is `h-16` (`SiteNav.tsx:187`). Measured with the browser's default font size changed, same result on all three regions:

| Default text | Nav height | Row bottom at 1440x900 | at 1440x800 | at 1024x768 |
|---|---|---|---|---|
| 16px | 64 | 885 | 785 | 753 |
| 20px | 80 | 897 (3px air, under the 4px ring) | 797 (3px) | 765 (3px) |
| 24px | 96 | **909 (9px below)** | **809 (9px below)** | **805 (37px below)** |
| 32px | 128 | **1073** | **1073** | **1331** |

  The `--nav-h` mismatch explains the shortfall at 20px and the 9px at 24px in the tall cases. The 1024x768 case at 24px and all cases at 32px also come from the rem floor or the breakpoints moving, which a `--nav-h` fix alone would not cure. No browser row covers a changed text size.

### Pillar 6: Experience Design (4/4)

Observed in Chromium:

- Enter on `Contact sheet` keeps focus on the link and the scroll position (1324 before and after).
- Tile hover turns the neatline `ink-muted` over 150ms; the focus ring is clearly visible on tiles and segments.
- Opening tile 2, pressing right and then Escape returns to `?layout=grid` with focus on photo 3's tile, fully in view (y 549 to 780 at 900 high).
- `/ortler?layout=grid` has no switch and no tiles.
- No console errors beyond the two Vercel insights scripts, which return 404 on a local server.

From code only (hidden on live pages): filter states, zero segments, empty result.

Known and accepted limits, named and not scored (`deferred-items.md`): "Show all photographs" drops focus (IN-01); a filter change with the same count is not announced (IN-02); Next's announcer may read the region name after a switch; Saalfelden's altitude labels would not fit a phone tile; the separator case after a very long camera name (IN-03).

Not checked here: Firefox, WebKit, a screen reader, reduced-motion timing of the mini plate, offline behaviour.

Registry audit: skipped, shadcn is not initialised.

---

## Files Audited

- `components/photos/region/`: `HeaderSlot.tsx`, `MiniPlate.tsx`, `RegionSequence.tsx`, `PhotoTile.tsx`, `SegmentLink.tsx`, `LayoutSwitch.tsx`, `SheetFilters.tsx`
- `app/globals.css`, `components/site/SiteNav.tsx` (the nav height only)
- `components/photos/region/RegionRail.tsx` (accent use only)
- Phase documents: 22-UI-SPEC.md, 22-CONTEXT.md, the 13 summaries, the named plans (their actions), deferred-items.md
