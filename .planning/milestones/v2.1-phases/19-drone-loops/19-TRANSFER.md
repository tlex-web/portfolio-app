# Phase 19: Transfer Projection for the Saalfelden Loop

**Date:** 2026-12-19
**Decision:** D-13, as amended 2026-12-19
**Units:** decimal GB (1 GB = 1,000,000,000 bytes)

**In short:** about 14,925 plays of the loop in 30 days would bring the site to 50 GB, half of Hobby's included transfer. The view count behind the monthly projection is 0, so that projection only repeats today's transfer. The number of plays is the figure to rely on.

## Inputs

| Input | Value | Source |
|---|---|---|
| U, Fast Data Transfer, last 30 days | 0.2 GB | Tim, from the Vercel dashboard |
| V, page views of `/photos`, last 30 days | 0 | Tim, from the project's Analytics |
| B, size of the loop | 3,336,485 bytes | `data/generated/media-manifest.ts` |

- **Window:** 2026-11-20 to 2026-12-19. The checkpoint message proposed these dates for the last 30 days, and Tim named no others.
- **Stand-in:** `/photos` views stand in for Saalfelden visits, because production has no region pages yet (Tim, 2026-12-19).

Inputs (JSON): {"U_GB":0.2,"V_views":0,"clip_bytes":3336485,"projected_GB":0.2,"plays_to_50_GB":14925}

## Result

| Figure | Sum | Result |
|---|---|---|
| Projected month | U + B × V × 10 = 0.2 + 0.003336485 × 0 × 10 | **0.20 GB** of 100 GB |
| Plays that bring 30 days to 50 GB | (50 − U) / B = 49.8 / 0.003336485 | **14,925** |
| The same, per day | 14,925 / 30 | about 497 |
| Views in 30 days at which the projected month reaches 50 GB | 14,925 / 10 | 1,492 |

The line for "well inside the limit" is 50 GB. The projected month is under it.

**What V = 0 means.** With zero views the formula adds nothing for the loop, so 0.20 GB says nothing about what the loop will cost. Zero views on a live page can mean that nobody opened it. It can also mean that Analytics isn't recording those views. This document doesn't know which, and it puts no guessed count in place of the 0. The plays figure doesn't use V, so it holds either way.

## What it assumes

- **Every view is one full play.** The real number should be lower: a repeat visit can use the browser's cache, the loop doesn't load by itself under reduced motion or Save-Data, and it loads only when the header is in view.
- **The loop doesn't download again on each pass.** Chromium and Edge sent no further request while looping. Firefox is open (19-RESEARCH, "Transfer projection (D-13)"); if it does request the file again, a play there costs more than B.
- **Bots count too.** Vercel counts their traffic as Fast Data Transfer ([Manage CDN usage](https://vercel.com/docs/manage-cdn-usage)).
- **Request and response headers count too** ([Manage CDN usage](https://vercel.com/docs/manage-cdn-usage)). They are left out of B because they are tiny next to 3.3 MB.
- **The factor 10 is headroom** for a busy month. With V = 0 it has no effect.
- **The poster adds nothing.** The responsive poster replaces a larger cover photo.

## What would change it

Make a new projection when one of these happens:

1. **The region pages have been live for 30 days.** Use the Saalfelden page's own views in place of `/photos`, and the transfer of the same 30 days. First check that Analytics records a visit to that page; if it doesn't, the count can't be used.
2. **Saalfelden passes 1,492 views in 30 days.** Above that, the projected month is over 50 GB.
3. **Another region gets a loop, or this loop is encoded again at a larger size.**

If a projection goes above 50 GB, the byte budget or the autoplay rule comes back to Tim (D-09).

**Over the limit:**
- Hobby includes the first 100 GB of Fast Data Transfer ([Hobby plan](https://vercel.com/docs/plans/hobby)).
- In most cases, a feature over its limit can be used again only after 30 days have passed ([Hobby plan](https://vercel.com/docs/plans/hobby)).
- Vercel can pause a Hobby team that goes over, and a paused team doesn't resume on its own when that period ends ([Fair use guidelines](https://vercel.com/docs/limits/fair-use-guidelines)).

The three Vercel pages were read again on 2026-12-19.
