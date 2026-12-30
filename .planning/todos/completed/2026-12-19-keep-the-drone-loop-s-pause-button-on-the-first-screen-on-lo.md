---
created: 2026-12-19T21:16:34Z
title: Keep the drone loop's Pause button on the first screen on low windows
area: ui
severity: minor
resolves_phase: 22
completed: 2026-12-31
files:
  - components/photos/region/HeaderSlot.tsx:41-73
  - components/photos/region/DroneLoop.tsx:200-243
  - lib/photos/image-sizes.ts (headerSlotSizes)
audit_acknowledged:
  milestone: v2.1
  at: 2026-12-20
---

## Problem

On the Saalfelden region page the drone loop starts by itself while the button that stops it can still be below the first screen. Measured in Edge on the production build of Phase 19 at a window width of 1440 px, where the 44 px button spans y = 889 to 933:

| Window height | Button visible at first paint |
|---|---|
| 768, 800 | 0 px |
| 900 | 11 px |
| 1000, 1080 | 44 px |

One short scroll reveals it, and reduced motion and Save-Data never autoplay, so this is an annoyance and not a blocker. Found by the Phase 19 UI review (19-UI-REVIEW, fix 2). Tim chose "Fix later (Recommended)" on 2026-12-19, so that it gets its own small plan. The severity is Claude's suggestion and is not confirmed by Tim.

## Solution

Limit the header picture's height on low windows so that the picture and its 44 px caption row fit on the first screen. To settle in the plan:

- **Where:** a width cap on the `mt-6` wrapper in HeaderSlot, derived from the window height, stays in a Server Component and adds no client JavaScript. A class on the box in DroneLoop.tsx would add client bytes.
- **Which regions:** the slot's layout comes from Phase 18 and Phase 19's D-14 kept it. Decide whether Zermatt and Ortler get the same cap, so that all region pages match.
- **Image sizes:** `headerSlotSizes` assumes the full container width, so `sizes` has to follow the new width.
- **No layout shift:** the box must have its size before the poster loads (CLS 0 today), and phones keep the full-bleed picture.
- **Evidence:** a browser row for the button's position at 1440 x 800, new region screenshots (Tim commits the PNGs), and the region LCP in the perf spec.

## Closed

2026-12-31, by plan 22-02 (VIDEO-04). The picture's box is now capped by the window height, on the server-side wrapper in `HeaderSlot.tsx`, so it costs no client JavaScript. The cap holds for all three region pages.

Measured in Chromium on the production build at a window width of 1440 px, scroll 0. The caption row holds the 44 px button.

| Window height | Picture | Caption row ends at | Button visible at first paint |
|---|---|---|---|
| 768 | 768 x 432 px | 753 px | all 44 px |
| 800 | 825 x 464 px | 785 px (933 before) | all 44 px |
| 900 | 1003 x 564 px | 885 px | all 44 px |

It fits from 552 px of window height. Below that the picture stops at 384 x 216 px, and one scroll shows it with its row (accepted by Tim in 22-UI-SPEC, answer 2). The browser rows are in `e2e/photos-region.spec.ts`, "Region header on the first screen". They passed in Chromium, Firefox and WebKit in the closing run 52855993003.

The change is on draft pull request #185 and reaches the live site with its merge.
