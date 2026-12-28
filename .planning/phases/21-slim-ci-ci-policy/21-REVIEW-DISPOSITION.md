---
phase: 21
review: 21-REVIEW.md
titles: json
findings:
  - id: CR-02
    severity: critical
    disposition: deferred
    title: "A failed send is reported to the visitor as sent"
  - id: WR-04
    severity: warning
    disposition: deferred
    title: "The lint and unit-test jobs can still ignore their failures (rest of WR-02)"
  - id: WR-05
    severity: warning
    disposition: deferred
    title: "The photo budget no longer notices a slower large picture"
  - id: IN-04
    severity: info
    disposition: deferred
    title: "A unit test reads a `.planning/` file, which the fast path calls docs-only"
  - id: IN-06
    severity: info
    disposition: open
    title: "Two commands in the agent instructions still start every project"
  - id: IN-07
    severity: info
    disposition: open
    title: "The new preview tests hold fixed file names, although the header says they come from the baseline"
  - id: CR-01
    severity: critical
    disposition: fixed
    title: "A docs-only merge after a red merge commit releases the code that failed"
  - id: WR-01
    severity: warning
    disposition: fixed
    title: "The audit gate passes without an audit when npm is set to `offline` or `package-lock=false`"
  - id: WR-02
    severity: warning
    disposition: fixed
    title: "Lint and unit tests can be set to ignore failures, and every guard stays green"
  - id: WR-03
    severity: warning
    disposition: fixed
    title: "The stuck-release command doesn't show the SHA it says to look for"
  - id: IN-01
    severity: info
    disposition: fixed
    title: "`check-visual-run.mjs` gives the wrong advice with `--workflow ci.yml`"
  - id: IN-02
    severity: info
    disposition: fixed
    title: "The audit gate accepts a report whose counts and entries disagree"
  - id: IN-03
    severity: info
    disposition: fixed
    title: "The source of the 30-day rule points at a path that will move"
  - id: IN-05
    severity: info
    disposition: fixed
    title: "The agent instructions still recommend the bare Playwright run"
open: 2
total: 14
recorded: 2026-12-28T00:50:40.650Z
---

# Phase 21: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| CR-02 | critical | deferred | fixed in draft #182, waits for Tim's merge |
| WR-04 | warning | deferred | fixed in draft #183, waits for Tim's merge |
| WR-05 | warning | deferred | draft #183 logs the large picture's time without a limit; a limit follows once there are numbers |
| IN-04 | info | deferred | left open before the merge of #178, see deferred-items.md |
| IN-06 | info | open | - |
| IN-07 | info | open | - |
| CR-01 | critical | fixed | 21-REVIEW-FIX.md (not in the current review) |
| WR-01 | warning | fixed | 21-REVIEW-FIX.md (not in the current review) |
| WR-02 | warning | fixed | 21-REVIEW-FIX.md (not in the current review) |
| WR-03 | warning | fixed | 21-REVIEW-FIX.md (not in the current review) |
| IN-01 | info | fixed | 21-REVIEW-FIX.md (not in the current review) |
| IN-02 | info | fixed | 21-REVIEW-FIX.md (not in the current review) |
| IN-03 | info | fixed | 21-REVIEW-FIX.md (not in the current review) |
| IN-05 | info | fixed | 21-REVIEW-FIX.md (not in the current review) |

**Tim's decision, 2026-12-28:** "yes, open all three draft pull requests", his whole reply to "Do the four checks pass? And may I push three branches and open a draft pull request to `main` for each: the contact form fix (A), the CI fixes (B and C), and the Phase 21 planning files?" It is read as a yes to the pull requests only. The four checks of `21-UAT.md` stay open.

**A correction to WR-05:** the review and the verification found no sign that Tim was told about its side effect. The description of #180 does name it: "In a run where the preview paints first, a slower large picture doesn't show in the time." What it doesn't say is that the preview then wins every run.

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
