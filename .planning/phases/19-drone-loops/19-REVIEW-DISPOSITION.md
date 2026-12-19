---
phase: 19
review: 19-REVIEW.md
titles: json
findings:
  - id: IN-01
    severity: info
    disposition: open
    title: "Resuming after a hidden tab depends on an event order that no test covers"
  - id: IN-02
    severity: info
    disposition: open
    title: "A film started outside the button plays under a \"Play\" button and ignores scrolling"
  - id: IN-03
    severity: info
    disposition: open
    title: "The sidecar accepts `fps` and a non-zero `posterAt` for the loop, which the recipe ignores or contradicts"
  - id: IN-04
    severity: info
    disposition: open
    title: "A test comment names an option that does not exist"
open: 4
total: 4
recorded: 2026-12-19T21:08:29.057Z
---

# Phase 19: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| IN-01 | info | open | - |
| IN-02 | info | open | - |
| IN-03 | info | open | - |
| IN-04 | info | open | - |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
