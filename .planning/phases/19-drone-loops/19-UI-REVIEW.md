# Phase 19 — UI Review

**Audited:** 2026-12-19
**Baseline:** 19-UI-SPEC.md (addendum to 18-UI-SPEC)
**Screenshots:** captured with Edge (Playwright, `channel: 'msedge'`) against the production build on localhost:3019, /photos/regions/saalfelden, at 375, 768 and 1440 px, each playing and with reduced motion. Pictures and the script are in `C:/Users/tim/AppData/Local/Temp/claude/s/010216249138/scratchpad/ui19/` (375-no-preference.png, 1440-reduce.png, focus-row.png and the rest). Nothing written to `.planning/ui-reviews/`.
**Interaction captures:** off (`interaction_capture: false`). Interaction findings are code-derived (DroneLoop.tsx) plus the 19-DOM-VERIFY.md run, except where a measurement below says otherwise.

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 3/4 | Names and title meet the shape rules; title says "orbit", description says "drifts sideways and back"; 375 px orphan |
| 2. Visuals | 3/4 | Picture is the focal point, toggle correct; at 1440x900 the toggle sits 11 px inside the fold, so it is nearly off-screen |
| 3. Color | 4/4 | Toggle uses only `line-strong`, `ink`, `surface-overlay`, global focus ring; no accent |
| 4. Typography | 4/4 | One visible string, in the inherited `font-mono text-sm text-ink-muted` role |
| 5. Spacing | 3/4 | Row, box and slot hold at all widths (44 px row, scrollHeight = clientHeight); box is 365 px wide at 375 (inherited, see below) |
| 6. Experience Design | 3/4 | State model matches S0-S6 in code; reduced motion verified live; failure, Save-Data and iPhone paths not exercised by me |

**Overall: 20/24**

No BLOCKER found. All items are WARNING or observations.

---

## Top 3 Priority Fixes

1. **Title and description disagree on the camera move** (WARNING) — a sighted visitor reads "slow orbit"; a screen-reader visitor hears "drifts slowly sideways and back" for the same footage, and the loop is an out-and-back drift, not a circuit — word the title for the move the description gives (for example "...slow sideways drift"), or the description for the title. Copy-only, in the loop registry data; adds no client code if the strings stay about as long (the title is a prop, so it is server-side data). Needs Tim's word-for-word approval again (D-17).
2. **Toggle is at the fold's edge on a 1440x900 laptop** (WARNING) — in my 1440x900 shot the 16:9 box ends at y=881 and the button spans y=889-933, so only 11 px of it shows at first paint; a visitor sees a loop with no visible control until they scroll. Fix with a cap on the box height (for example `max-h-[...]` with `object-contain`, the box then pillarboxes on `gallery`) or accept it as the design. Both are CSS only, no client JS, but both change the Saalfelden baselines and the 18 contract (box is 16:9, full container width), so it is a decision for Tim, not a bug fix.
3. **375 px title wrap leaves "orbit" alone on line 2** (observation, known) — measured `titleH` 40 px inside the 44 px row, no overflow. It is inside the contract (two lines at 375), so I score it as a minor copy point only. If you change the title for fix 1 anyway, a title of about 28 characters or fewer would fit on one line at 375 (spec: about 33 characters per line). Not claiming Tim approved the wrap.

Minor: add a visible failure path only if Tim reopens P8 (known and decided, not scored).

---

## Detailed Findings

### Pillar 1: Copywriting (3/4)

- Control names `Play drone flight` / `Pause drone flight` (DroneLoop.tsx:20-21): start with the verb, same object, 17 and 18 characters, under the 24 limit. Live: name swaps with the glyph at all six captures (Pause when playing, Play under reduced motion).
- Flight title "Castle below pale peaks, slow orbit" (35 characters, longest word 6): within the 40 / 15 limit, no altitude, no place name, no final period. Names what is seen.
- Description (about 175 characters, two sentences): within 220, no "This video shows", no loop or control mention.
- Mismatch: title says "orbit", description says "The camera drifts slowly sideways and back". Spec shape requires the description to match the title's subject; "orbit" is a claim the description does not make.
- Failure line (DroneLoop.tsx:22) matches the approved draft. Visually hidden by design (P8), known.
- Observation at 375: title wraps to two lines, "orbit" alone on line 2 (375-no-preference.png). Known; inside the contract.

### Pillar 2: Visuals (3/4)

- Focal point is the picture (1440-reduce.png: the poster fills the full 1088 px box). Poster and video share the box; video is `opacity-0` until the first frame (DroneLoop.tsx:223), measured `opacity: 0` with reduced motion and `1` once playing.
- Toggle: 44 x 44 px at all three widths (measured), outlined, no fill; Pause glyph visible at 375 (375-no-preference.png). Glyph is `aria-hidden` (DroneLoop.tsx:241).
- Focus ring: focus-row.png shows the 2 px light ring around the button with the Pause glyph; it is clipped at the right edge of that element crop only because I cropped to the row, not a defect.
- Weakness: fold position at 1440x900 (fix 2). At 375 the toggle is at y=586 of 812, visible.
- Poster against first frame (A8) is an editorial check I did not do by frame comparison; the poster and the playing frame looked the same scene in my shots, nothing more.

### Pillar 3: Color (4/4)

- DroneLoop.tsx:239 uses `border-line-strong text-ink hover:bg-surface-overlay`; title `text-ink-muted` (line 230); box `bg-gallery` (line 200). No accent, no hex or `rgb(` in the two files I read.
- I did not run the contrast script; I rely on the spec's measured table (47 pairs) and did not re-measure.
- Not checked: hover state in a browser (code only).

### Pillar 4: Typography (4/4)

- Only visible text added: the title, `font-mono text-sm text-ink-muted` (DroneLoop.tsx:230), the same classes as the cover title row. Measured title height 20 px (one line) at 768 and 1440, 40 px (two lines) at 375, both inside the 44 px row.
- No new size or weight.

### Pillar 5: Spacing (3/4)

- Row `mt-2 flex h-11 items-center justify-between gap-4` unchanged (DroneLoop.tsx:229); `mt-6` wrapper in HeaderSlot.tsx:46. Measured row height 44 px, scrollHeight = clientHeight = 44 at 375, 768, 1440. No horizontal scroll at any width.
- Measured the box at 375: width 365 px, left 0, right 365, so a 10 px strip of page ground shows at the right edge of the picture (375-no-preference.png). The same 365 px shows on Zermatt (cover header, no loop), so it comes from the Phase 18 layout, not this phase. The spec says "full-bleed below 640 px". I did not find the cause. I report it here because the loop makes the strip more visible than a 3:2 cover did; I did not compare against the committed 18 baselines.
- No arbitrary spacing values in the two files.

### Pillar 6: Experience Design (3/4)

- One persistent button element (DroneLoop.tsx:234-243), rendered only after the gate is known: no dead button, no Pause flash for reduced motion. Confirmed live: reduce captures show the `Play drone flight` name, `paused: true`, `currentTime: 0` at all three widths; normal captures show playing, `currentTime` 3.0-3.4 s after about 3.5 s, name `Pause drone flight`.
- 19-DOM-VERIFY.md (Chrome): pause, resume, in-view gating, Enter and Space keyboard, one MP4 request, no console errors. Not repeated by me.
- Code reads: `AbortError` ignored (line 167), `NotAllowedError` gates the page view (168-170), stale results dropped by the `command` counter, status region present and empty (246-254). Matches the spec table.
- Not checked by me, and not shown by anyone in the evidence: a real failed download and the press-to-retry (DOM-VERIFY lists it as needs review; only the e2e row covers it), Save-Data, iPhone Low Power Mode, any Safari, the footage rules A1-A10 (no frame-by-frame review), screen-reader output.
- Known and decided, not scored: no visible failure message (P8), no loading indicator (P1), instant poster-to-video cut (P2), empty slot before hydration (P3), inert picture (P6).
- Why not 4: client JavaScript has 9 bytes left under the cap, so any future fix to this file that adds client code breaks the phase gate. Treat that as a risk to later changes, not a defect now.

---

## Client-code note for each fix

| Fix | Adds client code? |
|-----|-------------------|
| 1. Align title and description | No. Strings come from the registry on the server (HeaderSlot passes them as props). Only a title of different length changes the prop payload, not the bundle |
| 2. Fold position | No if done with CSS classes on the box (className string change in DroneLoop.tsx line 200 adds a few bytes to the client bundle, so measure against the 9-byte margin) |
| 3. Shorter title | No (same as 1) |

Correction on fix 2: the box's classes live in the client file (DroneLoop.tsx:200), so adding a utility class adds bytes there. Check the cap before committing.

---

## Files Audited

- components/photos/region/HeaderSlot.tsx
- components/photos/region/DroneLoop.tsx
- .planning/phases/19-drone-loops/19-UI-SPEC.md, 19-DOM-VERIFY.md
- Screenshots and measurements from the Edge script (scratchpad ui19/)
- Not read in full: 19-CONTEXT.md, the PLAN and SUMMARY files, 18-UI-REVIEW.md, components/icons/inline-phosphor.tsx, the committed reference screenshots (listed, not opened)

---

## Orchestrator notes (2026-12-19)

Checked against the code and measured in Edge on the same production build. The scores above are the auditor's and are unchanged.

1. **The 10 px strip at 375 px is the scrollbar's reserved space, not a layout defect.** `app/globals.css:230` sets `scrollbar-gutter: stable`, so a desktop browser keeps room for its scrollbar and the box ends at 365 px. With phone emulation (overlay scrollbars) the box runs from 0 to 375 px on Saalfelden and on Zermatt, so it is full-bleed as the contract says. The committed screenshots are taken in a desktop browser and show the same strip. No action.
2. **The button's place on a laptop screen is confirmed, and it is worse on lower windows.** At 1440 px width the button spans y = 889 to 933. Visible at first paint: 0 px at a height of 768 or 800, 11 px at 900, all 44 px at 1000 and 1080. The film starts by itself there, so a visitor sees motion before they see the control that stops it. The control is one short scroll away, and reduced motion and Save-Data are honoured. The slot's layout is Phase 18's and D-14 keeps it, so a change is Tim's decision. Open.
3. **"Slow orbit" against "drifts slowly sideways and back".** Both texts are in the set Tim approved in 19-03. "Orbit" names the flight, the description tells what the picture does. Rewording is optional and needs a new word-for-word approval (D-17). Open, together with the two-line title at 375 px.
4. **Evidence the auditor did not read:** Low Power Mode on an iPhone is check A5 in 19-07-SUMMARY (passed). The failed download, the retry and Save-Data have browser rows in `e2e/photos-region.spec.ts`, green in CI run 50535772682 in all three engines.
