---
phase: 22
review: 22-REVIEW.md
titles: json
findings:
  - id: IN-03
    severity: info
    disposition: open
    title: "After a camera name of 33 characters or more, the separator would start the next line"
  - id: WR-01
    severity: warning
    disposition: fixed
    title: "Below 375 px, dates and lens names break inside although they fit on their own line"
  - id: WR-02
    severity: warning
    disposition: fixed
    title: "In a filtered contact sheet, the map's badges and key rows lead nowhere for hidden photos"
  - id: IN-01
    severity: info
    disposition: deferred
    title: "\"Show all photographs\" drops the keyboard focus to the body"
  - id: IN-02
    severity: info
    disposition: deferred
    title: "A filter change that leaves the same number of photos is not announced"
open: 1
total: 5
recorded: 2026-12-30T23:13:58.106Z
---

# Phase 22: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| IN-03 | info | open | - |
| WR-01 | warning | fixed | 22-REVIEW-FIX.md, `8cdc67c` (first pass, not in the current review) |
| WR-02 | warning | fixed | 22-REVIEW-FIX.md, `5573f8a` (first pass, not in the current review) |
| IN-01 | info | deferred | Tim, 2026-12-30: "yes, fix both warnings and record the info findings"; in deferred-items.md for the first region with filters |
| IN-02 | info | deferred | as IN-01 |

The review has two passes: the first read the phase's code at `d935239` (46 files), the second what the two fixes changed (15 files, commit `717172e`). After the second pass only the numbers in `scripts/guards/test-count.baseline.json` changed outside `.planning` (`dec7c41`), which CI compares with its own count, so there was no third pass.

IN-03 is in deferred-items.md too. Tim has not been asked about it yet.

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
