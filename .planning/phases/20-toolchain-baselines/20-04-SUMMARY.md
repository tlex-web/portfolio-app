---
phase: 20-toolchain-baselines
plan: 04
subsystem: testing
tags: [playwright-1.66, firefox, firefox-43967, ci, deps-08, d-10, d-34]
status: complete

requires:
  - phase: 20-toolchain-baselines
    provides: "20-03: the Playwright 1.66 baselines, proven by CI run 52026537864 on 161f169"
provides:
  - "The five tests excluded for Playwright issue 43967 run in Firefox again, 712 Firefox tests in total"
  - "A Playwright config with no Firefox-only exclusion list"
affects: [20-05, 20-06, 20-08, 20-09, 20-10]

actuals:
  tokens: 13400    # chars/4 over the diff, the files the tasks name and the check output
  basis: touched
  tasks: 2
  commits: 1       # measured before this SUMMARY's own commit
plan_head_before: 228cf1baa5758038b6937fde9522b27379abd154
plan_head_after: 706e8cc6d6d56a26474b97fc2d0ee0ef1eac4c95

tech-stack:
  added: []
  patterns: []

key-files:
  created: []
  modified:
    - e2e/audit.spec.ts
    - e2e/case-study.spec.ts
    - e2e/roadmap.spec.ts
    - playwright.config.ts

key-decisions:
  - "20-04: no test keeps the @firefox-43967 tag; all five pass in Firefox on Playwright 1.66.1 (CI run 52029448510 on ci/20-04), and FIREFOX_ONLY_TAGS and FIREFOX_INVERT are gone"

requirements-completed: [DEPS-08]

coverage:
  - id: D1
    description: "The contact error summary, the signed register, both case studies and the 1280 px roadmap are tested in Firefox again"
    requirement: DEPS-08
    verification:
      - kind: e2e
        ref: "CI run 52029448510, E2E Tests (firefox) with --fail-on-flaky-tests: 712 passed, was 707"
        status: pass
      - kind: other
        ref: "playwright test --list --project=firefox before and after: exactly these five titles are added"
        status: pass
    human_judgment: false
  - id: D2
    description: "No tag, comment or constant for issue 43967 is left, and Chromium and WebKit collect the same tests as before"
    requirement: DEPS-08
    verification:
      - kind: other
        ref: "git grep for the tag and both constants in e2e and playwright.config.ts: no match; the Chromium and WebKit title lists are identical before and after"
        status: pass
      - kind: automated_ui
        ref: "check-visual-run.mjs --sha 706e8cc: PASS"
        status: pass
    human_judgment: false

duration: 19min
completed: 2026-12-27
---

# Phase 20 Plan 04: Firefox tests restored Summary

**The five tests that crashed Firefox under Playwright 1.65 run there again: on 1.66.1 all 712 Firefox tests pass in CI, and the Firefox-only exclusion list is gone.**

## Performance

- **Duration:** 19 min, the CI run included
- **Started:** 2026-12-27T00:06:58Z
- **Completed:** 2026-12-27T00:26:26Z
- **Tasks:** 2
- **Files modified:** 4

## Accomplishments

- Firefox tests the contact error summary, the signed register, both case studies and the 1280 px roadmap again.
- No test kept its tag, so `FIREFOX_ONLY_TAGS` and `FIREFOX_INVERT` are removed and the firefox project uses `OTHER_ENGINE_INVERT` (D-10).

## Proof line

Firefox untag: ci/20-04 run 52029448510, 706e8cc6d6d56a26474b97fc2d0ee0ef1eac4c95, Firefox 707 to 712

## CI run

[Run 52029448510](https://github.com/tlex-web/portfolio-app/actions/runs/52029448510), a push of `706e8cc` to the new branch `ci/20-04`. No dispatch was used.

| Job | Result |
|---|---|
| Classify changes | success |
| Lint and Type Check | success |
| Unit Tests | success |
| Build Application | success |
| Security Audit | success |
| E2E Tests (chromium) | success, 804 passed |
| E2E Tests (firefox) | success, 712 passed |
| E2E Tests (webkit) | success, 710 passed |
| Visual Regression | success |
| CI OK | success |
| Dependency Review | skipped (pull requests only) |

The logs of the three E2E jobs report no failed, flaky or skipped test. `check-visual-run.mjs` prints `PASS` for this SHA.

## Task Commits

1. **Task 1: Take the exclusion off** - `706e8cc` (test)
2. **Task 2: Prove it in CI** - no commit; `706e8cc` was pushed as `ci/20-04`

## Files Created/Modified

- `e2e/audit.spec.ts` - two titles without the tag, three comments removed
- `e2e/case-study.spec.ts` - one template title (two tests) without the tag, its comment removed
- `e2e/roadmap.spec.ts` - one title without the tag, its comment removed
- `playwright.config.ts` - the Firefox-only block removed, `grepInvert` changed

## Decisions Made

None beyond the plan. The CI result decided that no tag stays.

## Deviations from Plan

None that change what was built. One note: with the shorter titles, Prettier puts the parameters of two tests (`contact error summary` and the 1280 px roadmap) on the title's line, so those lines changed too. No test body changed.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 20-05 can start. The newest proven commit is `706e8cc` on `ci/20-04`.
- The Firefox total to compare with is 712 from now on. Chromium stays at 804 and WebKit at 710.
- The two `perf` dispatches are still unused.
- PROJECT.md's tech debt list still says that five tests are kept off Firefox. This plan doesn't change that file.

---
*Phase: 20-toolchain-baselines*
*Completed: 2026-12-27*

## Self-Check: PASSED

- This file and the four changed files exist; `706e8cc` is an ancestor of HEAD.
- All five verify commands of Tasks 1 and 2 exit 0, and the coverage block has no error.
