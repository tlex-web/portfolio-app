---
created: 2026-12-19T21:16:34Z
title: Keep the drone loop's Pause button on the first screen on low windows
area: ui
severity: minor
resolves_phase: 22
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
