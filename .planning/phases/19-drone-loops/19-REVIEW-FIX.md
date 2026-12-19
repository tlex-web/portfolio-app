---
phase: 19-drone-loops
fixed_at: 2026-12-19T21:15:47Z
review_path: .planning/phases/19-drone-loops/19-REVIEW.md
iteration: 1
findings_in_scope: 4
fixed: 3
skipped: 1
status: partial
---

# Phase 19: Code Review Fix Report

**Fixed at:** 2026-12-19T21:15:47Z
**Source review:** .planning/phases/19-drone-loops/19-REVIEW.md
**Iteration:** 1
**Scope:** Tim's answer, 2026-12-19: "Fix 1, 3, 4 (Recommended)". The option said that note 2 (IN-02) is accepted.

**Summary:**
- Findings in scope: 4 (all info)
- Fixed: 3
- Skipped: 1 (accepted)
- Commits: 06096b1, 58ae474 and 0a57eec on gsd/phase-19-drone-loops, made by the orchestrator in the main checkout. No attribution lines, no PNG; `check-snapshot-commit --none` exits 0 on each.

**Gate after the fixes:** lint, type-check and the count guard exit 0; Jest 2,914 tests in 131 suites (2,911 before); guard selftest 307/307; `clip:derive -- --check` OK; build exit 0. All 21 client chunks are byte-identical to the build before the fixes (sha256 per file), so client JS stays at 1,832,008 B, and the CI, visual and perf results at `dd5e6eb` still describe what a visitor loads.

## Fixed Issues

### IN-01: Resuming after a hidden tab depends on an event order that no test covers

**Files modified:** `components/photos/region/__tests__/DroneLoop.test.tsx`, `components/photos/region/DroneLoop.tsx` (comment only)
**Commit:** 06096b1
**Applied fix:** the review's zero-byte option. A new row hides the tab, sends the browser's own `pause` event and shows the tab again: the name stays Pause and the film plays again without a new load. The comment in `onPause` names the case. The row passed at once, because the behaviour was right; with `running` taken out of the condition it fails, so it does guard it. The wrong event order itself was never produced (0 of 29 runs) and is not modelled.

### IN-03: The sidecar accepts `fps` and a non-zero `posterAt` for the loop, which the recipe ignores or contradicts

**Files modified:** `data/schemas/media-manifest.ts`, `data/__tests__/media-manifest.test.ts`
**Commit:** 58ae474
**Applied fix:** tests first. Two rows expected the loop with `posterAt: 3` and with `fps: 60` to be refused, and both failed. `ClipSource` now has a refinement for clips with the out-and-back recipe. The coin-flip clip may still have both, and the committed sidecar parses unchanged.

### IN-04: A test comment names an option that does not exist

**Files modified:** `e2e/photos-region.spec.ts` (comment only)
**Commit:** 0a57eec
**Applied fix:** the comment now reads "How often the loop asked to play, counted by stubPlay."

## Skipped Issues

### IN-02: A film started outside the button plays under a "Play" button and ignores scrolling

**File:** `components/photos/region/DroneLoop.tsx:202-224`
**Reason:** accepted. A visitor would have to start the film on purpose by another route, for example a browser's own video menu, and a fix adds more client bytes than the 9 left under the phase cap.
**Original issue:** after the visitor has paused the loop, a start from outside the component leaves the button on Play while the film runs, also out of view, until the button is pressed twice.

---

_Fixed: 2026-12-19T21:15:47Z_
_Fixer: Claude (orchestrator, inline)_
_Iteration: 1_
