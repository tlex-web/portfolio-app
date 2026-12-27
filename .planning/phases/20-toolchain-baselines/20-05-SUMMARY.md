---
phase: 20-toolchain-baselines
plan: 05
subsystem: infra
tags: [dependencies, advisories, npm-overrides, jest, jsdom, parse5, glob, minimatch, deps-09, d-12, d-13, d-14, d-15, d-34]
status: complete

requires:
  - phase: 20-toolchain-baselines
    provides: "20-02: Tim's yes to all 21 versions, and the simulated lockfile after each step"
  - phase: 20-toolchain-baselines
    provides: "20-04: the last proven commit 706e8cc, CI run 52029448510, with the three engine totals"
provides:
  - "npm audit at 0 for all packages and for production, where it was 30 and 0"
  - "Five range-keyed overrides for glob, minimatch and parse5, each with the condition under which it can go"
  - "The finished 20-ADVISORIES.md, which Phase 21's audit gate (CI-06) starts from"
affects: [20-06, 20-08, 20-10, 21]

actuals:
  tokens: 37322    # chars/4 over the diff, the files the tasks name and the check output
  basis: touched
  tasks: 3
  commits: 3       # measured before this SUMMARY's own commit
plan_head_before: d23bdf499af0a1a81b1729178950695cee3461c2
plan_head_after: 7ba3b47043c6bc22d6bbbec38cdac1f7ee81c79c

tech-stack:
  added: []
  patterns:
    - "A security override is keyed on the version range its parent asks for, so it stops applying once the parent moves to a newer major"

key-files:
  created: []
  modified:
    - package.json
    - package-lock.json
    - .planning/phases/20-toolchain-baselines/20-ADVISORIES.md
    - .planning/STATE.md

key-decisions:
  - "20-05: all seven development-only advisories are fixed (npm audit 30 to 0, production stays 0), two by updates in range (ws, semver) and five by range-keyed overrides; none had to be dropped (CI run 52032331565 on ci/20-05)"
  - "20-05: jsdom 26 runs on parse5 8.1.1 on Node 24.24.0 in CI, with the same 2914 Jest tests and 174 covered files as before"

requirements-completed: [DEPS-09]

coverage:
  - id: D1
    description: "npm audit lists no advisory any more: ws, semver and typescript-eslint were updated in range, glob, minimatch and parse5 are held at patched versions by five range-keyed overrides"
    requirement: DEPS-09
    verification:
      - kind: other
        ref: "npm audit --json: 30 entries before, 22 after the updates, 0 after the overrides"
        status: pass
      - kind: other
        ref: "20-05-PLAN Task 2 verify 6: 21 versions compared, 0 without an install line"
        status: pass
    human_judgment: false
  - id: D2
    description: "The production tree, the tests Jest finds and the files it covers are unchanged"
    requirement: DEPS-09
    verification:
      - kind: other
        ref: "npm ls --omit=dev --all --package-lock-only: 459 equal lines; 238 production packages before and after; npm audit --omit=dev: 0"
        status: pass
      - kind: unit
        ref: "npm test -- --coverage, local on Node 26 and in CI run 52032331565 on Node 24.24.0: 2914 passed, 174 files covered"
        status: pass
      - kind: e2e
        ref: "CI run 52032331565: chromium 804, firefox 712, webkit 710 passed; check-visual-run.mjs: PASS"
        status: pass
    human_judgment: false
  - id: D3
    description: "20-ADVISORIES.md records how each advisory was fixed and that none is left open, and STATE.md points Phase 21 to it"
    requirement: DEPS-09
    verification:
      - kind: other
        ref: "20-05-PLAN Task 3 verify 1 and 2: 0 left, none unrecorded; STATE.md names the file"
        status: pass
    human_judgment: false

duration: 33min
completed: 2026-12-27
---

# Phase 20 Plan 05: Development-only advisories Summary

**`npm audit` went from 30 entries to 0: ws, semver and typescript-eslint were updated in range, and five range-keyed overrides hold glob, minimatch and parse5 at patched versions below Jest and jsdom, with production, tests and coverage unchanged.**

## Performance

- **Duration:** 33 min, 24 of them the CI run
- **Started:** 2026-12-27T00:27:53Z
- **Completed:** 2026-12-27T01:01:00Z
- **Tasks:** 3
- **Files modified:** 4

## Accomplishments

- All seven development-only advisories are fixed, and no override had to be dropped (D-12, D-13).
- The production tree, the Jest total and the covered files are the same as before (D-14).
- `20-ADVISORIES.md` is finished, and STATE.md points Phase 21's audit gate (CI-06) to it (D-15).

## Proof line

Advisories: 30 to 0 (development only), production 0, ci/20-05 run 52032331565

| State | All packages | Production |
|---|---|---|
| Before | 30 (25 moderate, 5 high) | 0 |
| After step one, updates in range | 22 (18 moderate, 4 high) | 0 |
| After step two, overrides | 0 | 0 |

## Packages that moved

Tim approved every version in 20-02 and refused none. Both lockfiles are identical to the ones simulated there.

| Step | Package | Old | New |
|---|---|---|---|
| Update | ws | 8.22.1 | 8.23.4 |
| Update | semver, four nested copies | 6.3.1 | 6.3.2 |
| Update | typescript-eslint | 8.58.0 | 8.76.0 |
| Update | @typescript-eslint/project-service, scope-manager, tsconfig-utils, types, typescript-estree, utils, visitor-keys | 8.58.0 | 8.76.0 |
| Update | minimatch below typescript-estree | 10.2.5 | 11.0.19 |
| Update | brace-expansion below typescript-estree | 5.0.12 | 5.1.6 |
| Override | glob below jest-config, jest-runtime, @jest/reporters | 13.0.6 | 14.0.9 |
| Override | glob below test-exclude | 10.5.0 | 14.0.9 |
| Override | minimatch below test-exclude | 10.2.6 | 11.0.19 |
| Override | parse5 | 7.3.0 | 8.1.1 |
| With glob | path-scurry | 2.0.2, 1.11.1 | 3.0.3 |
| With glob | lru-cache below path-scurry | 11.5.3, 10.4.3 | 11.6.3 |
| With glob | minimatch below glob | 10.2.6, 9.0.9 | 11.0.19 |
| With minimatch | brace-expansion | 5.0.12, 2.1.7 | 5.1.6 |
| With minimatch | balanced-match below brace-expansion | 4.0.4, 1.0.2 | 4.0.4 |
| With parse5 | entities | 6.0.1 | 9.0.0 |

## Tests and coverage

| | Before | After, local (Node 26.15.1) | After, CI (Node 24.24.0) |
|---|---|---|---|
| Jest tests | 2914 | 2914 | 2914 |
| Files in the coverage report | 174 | 174 | same table as in the `ci/20-04` run |

Locally the test names and the covered file names were compared too, and both lists are equal. The CI result settles research assumptions A2 (jsdom 26 on parse5 8) and A3 (glob 14 and minimatch 11).

## CI run

[Run 52032331565](https://github.com/tlex-web/portfolio-app/actions/runs/52032331565), a push of `7ba3b47` to the new branch `ci/20-05`. No dispatch was used.

| Job | Result |
|---|---|
| Classify changes | success |
| Lint and Type Check | success |
| Unit Tests | success, 2914 passed |
| Build Application | success |
| Security Audit | success, 0 vulnerabilities |
| E2E Tests (chromium) | success, 804 passed |
| E2E Tests (firefox) | success, 712 passed |
| E2E Tests (webkit) | success, 710 passed |
| Visual Regression | success |
| CI OK | success |
| Dependency Review | skipped (pull requests only) |

The three engine totals equal those of `ci/20-04`. `check-visual-run.mjs` prints `PASS` for this SHA.

The dependency comparison with `main`, which looks ahead at the Dependency Review of the pull request, prints:

> 11 added, moderate or worse:  | not accepted by Tim: none

## Task Commits

1. **Task 1: In-range updates** - `cc11f92` (build)
2. **Task 2: Range-keyed overrides** - `1f0c61d` (build)
3. **Task 3: Advisory record, STATE.md pointer, CI proof** - `7ba3b47` (docs), pushed as `ci/20-05`

## Files Created/Modified

- `package.json` - five entries in `overrides`
- `package-lock.json` - both steps
- `.planning/phases/20-toolchain-baselines/20-ADVISORIES.md` - the figures before, "Fixed" and "Left open"
- `.planning/STATE.md` - one line under Blockers/Concerns

## Decisions Made

None beyond the plan. No fallback was needed, and neither was a major bump of a development tool (D-13 step 3).

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

The first Jest run, before any package changed, failed in one suite (`SiteChrome.test.tsx`): Jest could not open a file in its transform cache (`EPERM`, a Windows file lock while the cache was being filled). Its eight tests were missing from the total, which read 2906. The run was repeated unchanged and gave 131 passing suites and 2914 tests, the figure from 20-01. Only the second run's figures are recorded.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 20-06 can start. The newest proven commit is `7ba3b47` on `ci/20-05`.
- The five overrides name exact versions. An advisory published later against glob 14.0.9, minimatch 11.0.19 or parse5 8.1.1 needs the line in `package.json` changed by hand. The conditions for removing each are in `20-ADVISORIES.md`.
- The two `perf` dispatches are still unused.

---
*Phase: 20-toolchain-baselines*
*Completed: 2026-12-27*

## Self-Check: PASSED

- This file and the four changed files exist; `cc11f92`, `1f0c61d` and `7ba3b47` are ancestors of HEAD.
- All verify commands of Tasks 1 to 3 exit 0, and the coverage block has no error.
