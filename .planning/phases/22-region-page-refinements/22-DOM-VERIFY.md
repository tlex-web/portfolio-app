---
schema_version: 1
wave: 13
outcome: verified
reason: ok
checked: 30
passed: 21
failed: 0
needs_review: 9
---

# Phase 22 live-DOM verification

Target: `http://localhost:3222`. Browser: claude-in-chrome. The viewport was **2560 x 1324 CSS px** (DPR 1.5) for every observation. Window resizing had no effect, and the site refused to be framed, so no other size was tested.

How observed: for the mini plate readings, running CSS transitions were finished from script, because they did not advance between captures. For the switch, `document.startViewTransition` was wrapped in the page to record pseudo-elements.

One probe result was blocked by the extension ("Cookie/query string data"). A retry that re-encoded the output was denied by the auto mode classifier and was not repeated. Later probes did not return link targets or raw HTML; URLs below are the ones the tab itself reported.

## Passed

1. Header first screen at this window (Zermatt, Saalfelden, Ortler): passed. Caption row and control slot end at y=933 of 1324.
2. Header caption row has the box's width and edges: passed. 1088 px at x=731 on all three (on Saalfelden compared with the video box, 1088 x 612).
3. Tall window keeps the 1088 x 612 box: passed, on all three.
4. Control slot: passed. 44 x 44 on all three; Saalfelden holds a button named `Pause drone flight`; Ortler's is empty.
5. No filter row on any live region: passed. Zermatt, Saalfelden and Ortler have no filter group (Zermatt's only group is `Photograph layout`).
6. Unshown filter parameter counts as All (`?layout=grid&year=2021`): passed. 7 tiles, `7 photographs, lowest first`, no filter group.
7. Switch only from 6 photos: passed. Present on Zermatt, absent on Saalfelden and Ortler (2 each), and Saalfelden `?layout=grid` renders the sequence.
8. Switch semantics and labels: passed. Group `Photograph layout`, two links `Sequence` and `Contact sheet`, `aria-current="true"` on the current one, each 44 px tall.
9. Choice in the URL without a history entry: passed. Tab URL went to `?layout=grid` and back; `history.length` stayed equal for both clicks (2 to 2, 3 to 3) and for Enter on the keyboard (10 to 10).
10. Focus stays on the pressed link; heading row does not move: passed. h2, switch and row boxes and scroll position were identical after switching to the sheet.
11. No photo view transition on a switch, while tile to lightbox still morphs: passed. Nothing recorded on either switch; opening a tile recorded `::view-transition-group(photo-matterhorn-wrapped-in-cloud)`.
12. Count line: passed. `role="status"`, `aria-atomic="true"`, `7 photographs, lowest first, shown as a sequence` / `shown as a contact sheet`.
13. Sheet at this width: passed. List `Zermatt photographs, lowest first`, 3 columns of 347 px, gaps 24/48, 32 px top margin, top-aligned rows, seventh tile alone at the left, rail not rendered.
14. Tiles: passed. 7 in altitude order, own ratios (image ratio matches its width/height attributes), panorama 162 px high against 231, `li` with `id` and `tabindex="-1"`, no `data-sequence-item`, lazy and async, `sizes` string as specified, link wraps the image only.
15. Tile caption: passed. `{n} · {title} · {altitude}`; number JetBrains Mono 600, title Inter 600, altitude nowrap; no overflow.
16. Map target on a tile: passed. After following a `#photo-` link the tile sat 80 px from the top (64 px nav + 16), its 1 px neatline changed to the ink colour, and the next Tab reached its link with a 2 px ring at 2 px offset.
17. Focus after closing the lightbox: passed. Sheet: opened tile 7, stepped to photo 1, closed; focus on tile 1, fully in view (515 to 746 px). Sequence: photo 5 opened and closed; focus on its figure link, clear of the rail column (right edge 1635, column from 1659).
18. Mini plate place and size: passed. First child of the sticky box (`top` 88 px), 160 x 160, 24 px below it, no radius; box is `aria-hidden`, `pointer-events: none`, no focusable element, no `id`, no `data-plate-*`.
19. Lit spot holds the photo in `data-rail-current`: passed for all 7 Zermatt photos; photos 5 and 6 share one lit spot.
20. Spots inside the plate by at least 8 px: passed. Smallest margins: Zermatt 28, Saalfelden 57, Ortler 24.
21. Marks and timing: passed. 6 px resting and 12 px current discs; the approximate spot (4) uses SVG circles with `pathLength="8"` and `stroke-dasharray="1 1"`; transition 0.25 s.

## Needs review (not observable here)

22. Header fit and widths at 1440 x 800, 1440 x 720, 1280 x 720, 1024 x 768 and 1440 x 552 (success criterion 1): needs_review. Window size could not be set.
23. Floor of 384 x 216 below 552 px (720 x 450, 844 x 390) and the caption at that width: needs_review. Window size.
24. Full-bleed picture below 640 px: needs_review. Window size.
25. `sizes` equals the drawn width at other windows: needs_review. The Zermatt `sizes` string carries the capped formula; drawn widths were seen at one size only.
26. CLS 0: needs_review. Performance measurement is out of scope.
27. Mini plate height limits (640 px, 720 px for 14 to 16 photos): needs_review. Window height, and no live region has that many photos.
28. Sheet at 1024, 768, 640, 375 and 320 px (columns, wrapping, no sideways scroll, heading row layout): needs_review. Window size.
29. Reduced motion, no-JavaScript, screen reader announcement and WebKit mouse focus: needs_review. These modes could not be set here.
30. Filter row behaviour with injected data, including the empty result: needs_review. No live page shows filters, which is intended.
