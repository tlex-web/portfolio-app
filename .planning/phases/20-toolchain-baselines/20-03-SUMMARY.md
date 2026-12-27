---
phase: 20-toolchain-baselines
plan: 03
subsystem: testing
tags: [playwright-1.66, chromium-161, visual-regression, re-baseline, ci, deps-08, d-07, d-08, d-34]
status: complete

requires:
  - phase: 20-toolchain-baselines
    provides: "20-02: the bump commit 4d3d69e (Playwright 1.66.1, its four container tags, the version floor)"
provides:
  - "All 70 visual baselines drawn by the Playwright 1.66 container, committed by Tim as fee6069 and proven by a green CI run"
  - "The named cause of every changed picture, so a later pixel change can't be blamed on the browser upgrade"
  - "20-EXCEPTIONS.md with its first line, the PNG commit"
affects: [20-04, 20-05, 20-06, 20-08, 20-09, 20-10]

actuals:
  tokens: 28400    # chars/4 over the text diff, the files the plan names and the check output; the first run's diagnosis is not counted, so no basis line
  tasks: 2
  commits: 2       # measured before this SUMMARY's own commit
plan_head_before: cc185cf8f7a4d9c7083af24256bea76402acba99
plan_head_after: 161f169e0adc63f57489c462f9f8013ec69149f9

tech-stack:
  added: []
  patterns:
    - "A browser bump is re-baselined alone, and the cause is found by comparing browser builds before Tim is asked"

key-files:
  created:
    - .planning/phases/20-toolchain-baselines/20-EXCEPTIONS.md
  modified:
    - e2e/visual/routes.spec.ts-snapshots (70 PNGs, Tim's commit)

key-decisions:
  - "20-03: Tim accepted all 70 changed baselines on 2026-12-27 (\"yes\") and committed them as fee6069; Chromium 161 draws letters differently, and in two pictures the altitude rail's tick marks also move one pixel"
  - "20-03: one of the three approved dispatches is used (visual, run 52024456268); the two perf dispatches are left for 20-08 and 20-09"

requirements-completed: [DEPS-08]

coverage:
  - id: D1
    description: "The three engines pass on Playwright 1.66.1 with unchanged totals and no edited, deleted or skipped test"
    requirement: DEPS-08
    verification:
      - kind: e2e
        ref: "CI runs 52021400606 and 52026537864: chromium 804, firefox 707, webkit 710 passed"
        status: pass
    human_judgment: false
  - id: D2
    description: "All 70 baselines come from the 1.66 container and pass Visual Regression there"
    requirement: DEPS-08
    verification:
      - kind: automated_ui
        ref: "check-visual-run.mjs --sha 161f169: PASS (CI run 52026537864)"
        status: pass
      - kind: other
        ref: "git blob hashes of the 70 committed PNGs against the artifact of run 52024456268: 0 differ"
        status: pass
      - kind: manual_procedural
        ref: "Tim accepted all 70 changed pictures on 2026-12-27: \"yes\""
        status: pass
    human_judgment: false

duration: 69min
completed: 2026-12-27
---

# Phase 20 Plan 03: Playwright 1.66 re-baseline Summary

**All 70 visual baselines now come from the Playwright 1.66 container: Chromium 161 draws letters differently, Tim accepted every picture, and CI proves his commit.**

## Performance

- **Duration:** 69 min, the CI runs and the wait for Tim's answer included
- **Started:** 2026-12-26T22:56:52Z
- **Completed:** 2026-12-27T00:06:09Z
- **Tasks:** 2
- **Files modified:** 71 (70 of them Tim's PNGs)

## Accomplishments

- The bump commit passes the full three-engine CI with unchanged totals. No test was edited, deleted or skipped (D-07).
- The one planned `visual` dispatch ran on the bump alone, and all 70 baselines were compared by hash. Every change has a named upstream cause (D-08).

## Proof lines

Re-baseline: run 52024456268 on 4d3d69e7b162b78f6cf0f160171749a112d0d7ae, 70 compared, 70 changed

Baseline proof: ci/20-03b run 52026537864, 161f169e0adc63f57489c462f9f8013ec69149f9, Visual Regression PASS

## CI runs

| Job | [52021400606](https://github.com/tlex-web/portfolio-app/actions/runs/52021400606), `ci/20-03`, `4d3d69e` (bump, old baselines) | [52026537864](https://github.com/tlex-web/portfolio-app/actions/runs/52026537864), `ci/20-03b`, `161f169` (new baselines) |
|---|---|---|
| Classify changes | success | success |
| Lint and Type Check | success | success |
| Unit Tests | success | success |
| Build Application | success | success |
| Security Audit | success | success |
| E2E Tests (chromium) | success, 804 passed | success, 804 passed |
| E2E Tests (firefox) | success, 707 passed | success, 707 passed |
| E2E Tests (webkit) | success, 710 passed | success, 710 passed |
| Visual Regression | failure (the old baselines) | success |
| CI OK | failure (follows from it) | success |
| Dependency Review | skipped (pull requests only) | skipped |

No test failed, was flaky or was skipped in either run. The dispatch is [run 52024456268](https://github.com/tlex-web/portfolio-app/actions/runs/52024456268) (suite `visual`, update mode `changed`), success. It is the only dispatch of this plan and one of the three Tim allowed (D-34).

## What changed and why

No picture changed its size.

- **Cause A, all 70:** Chromium draws letters differently ([change 8785484](https://chromium-review.googlesource.com/c/chromium/src/+/8785484)). It was confirmed by testing builds:
  - The change appears between Chromium 160.0.8182 and 160.0.8183.
  - The old browser reproduced 68 of the 70 old baselines byte for byte, so the difference comes from the browser and not from the page.
  - With font hinting set to medium, slight or none, both browsers draw identical text.
- **Cause B, two pictures as well:** in `region/zermatt-mid` at 1440 (188 px) and `region/zermatt-end` at 768 (31 px), the altitude rail's tick marks move one pixel ([change 8793973](https://chromium-review.googlesource.com/c/chromium/src/+/8793973)). The shift appears between 160.0.8168 and 160.0.8169. The link to that change is a fit; it could not be tested on its own.

Changed pixels / largest colour change (of 255, per channel), measured between the old and the new PNG:

| Picture | 375 | 768 | 1440 | Cause |
|---|---|---|---|---|
| box | 138223 / 193 | 140675 / 193 | 141398 / 193 | A |
| coin-flip | 108003 / 193 | 110432 / 193 | 103543 / 193 | A |
| contact | 36646 / 193 | 39071 / 193 | 39225 / 193 | A |
| home | 69800 / 187 | 82393 / 187 | 82393 / 187 | A |
| home/ascent-start | 580 / 123 | 3808 / 146 | 3808 / 146 | A |
| home/ascent-summit | 945 / 172 | 3812 / 146 | 3812 / 146 | A |
| home/ascent-waypoint-2 | 6691 / 188 | 18333 / 188 | 18390 / 188 | A |
| lightbox | 20714 / 192 | 22900 / 192 | 23285 / 192 | A |
| menu/current-focus | 15863 / 172 | - | - | A |
| not-found | 26468 / 187 | 28894 / 187 | 29045 / 187 | A |
| offline | 24972 / 187 | 27398 / 187 | 27549 / 187 | A |
| photo | 36145 / 187 | 41176 / 187 | 41600 / 187 | A |
| photos | 37209 / 193 | 47163 / 193 | 47314 / 193 | A |
| projects | 49016 / 187 | 51455 / 187 | 51606 / 187 | A |
| region/ortler-plate | 14441 / 172 | 9995 / 172 | 19119 / 172 | A |
| region/ortler-top | 12843 / 172 | 15278 / 172 | 8005 / 172 | A |
| region/saalfelden-plate | 15014 / 172 | 10147 / 172 | 27591 / 172 | A |
| region/saalfelden-top | 20597 / 186 | 19109 / 186 | 9981 / 186 | A |
| region/zermatt-end | 16316 / 194 | 18676 / 194 | 18645 / 194 | A, at 768 also B |
| region/zermatt-mid | 13598 / 194 | 15817 / 194 | 8113 / 194 | A, at 1440 also B |
| region/zermatt-plate | 15404 / 172 | 11836 / 172 | 35647 / 172 | A |
| region/zermatt-top | 19302 / 193 | 15262 / 193 | 9554 / 193 | A |
| roadmap | 73452 / 193 | 75890 / 193 | 76041 / 193 | A |
| sources | 121049 / 187 | 123471 / 187 | 123622 / 187 | A |

The table is the full list of changed paths: 23 pictures at three widths and the menu at 375. The file names add `-visual-dark-linux.png`, and most pages also `-reduced`.

Three renders in the 1.66 container are byte-identical for 68 of the 70 pictures. `home/ascent-start` and `home/ascent-summit` at 375 differ between renders by one colour level in at most 126 pixels, which is below the comparison's tolerance.

## Tim's decision

He was shown the counts, both causes with their links, four close-ups, and the folders with the old and the new pictures.

Asked on 2026-12-27: "Do you accept all 70 changed screenshots, and may I push your PNG commit to new `ci/20-*` branches once you've made it?"

His literal reply: "yes"

The one answer covers all 70 pictures; he refused none. He made the commit himself: `fee60698dcfc27476e154daca17d461943e7170c`, 70 files. Checks on it:

- `check-snapshot-commit.mjs --some` with one `--allow` for each of the 14 folders: `snapshot-commit: OK (70 changed)`.
- All 70 files have the same hash as in the artifact.
- Its line is in `20-EXCEPTIONS.md`.

## Task Commits

1. **Task 1: Prove the bump in CI, dispatch, compare** - no commit; `4d3d69e` was pushed as `ci/20-03`
2. **Task 2: Tim decides and commits the PNGs** - `fee6069` (test, by Tim) and `161f169` (docs, the exception line), pushed as `ci/20-03b`

## Files Created/Modified

- `e2e/visual/routes.spec.ts-snapshots/` - 70 PNGs, committed by Tim
- `.planning/phases/20-toolchain-baselines/20-EXCEPTIONS.md` - the PNG commit's exception line

## Decisions Made

Tim's answer above. None by Claude beyond the plan.

## Deviations from Plan

None in what was built. Two notes:

- Research assumption A5 (Chromium 161 renders all 70 baselines identically) was wrong.
- The plan speaks of the Chromium 159 to 161 change. Playwright 1.65.0 shipped Chromium 158.0.8127.18, so the jump is 158 to 161.

## Issues Encountered

Finding the cause took more than the release notes. The official Playwright images and some Chromium test builds were pulled for it, and a local server ran. All of it is removed, and nothing was installed in the project.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 20-04 can start: both lines its precondition looks for are above. The five `@firefox-43967` tests have not run in Firefox 162 yet.
- From here on, a changed pixel is not the browser upgrade.
- DEPS-08 stays open in REQUIREMENTS.md until 20-04 and the other plans that share it are done.
- Dispatches used: one `visual`. Left: two `perf`.

## Self-Check: PASSED

- `20-EXCEPTIONS.md` and this file exist; `fee6069` and `161f169` are ancestors of HEAD.
- All five verify commands of Tasks 1 and 2 exit 0 after the final CI run. The hash comparison now prints "0 changed", because the new PNGs are committed.
- `git status --short e2e/visual` prints nothing.

---
*Phase: 20-toolchain-baselines*
*Completed: 2026-12-27*
