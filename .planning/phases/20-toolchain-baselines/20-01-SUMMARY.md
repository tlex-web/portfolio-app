---
phase: 20-toolchain-baselines
plan: 01
subsystem: infra
tags: [dependencies, merge, motion-15, next-16.5.3, npm-ci, ci, visual-regression, deps-07, d-01, d-04]
status: complete

requires:
  - phase: 19.1-close-gap-guard-08-remove-the-skip-relay
    provides: "The full three-engine CI with one CI OK, which proves this merge"
provides:
  - "origin/main (e171382) in the phase branch through merge commit 78c8a82, with both package files equal to main's"
  - "A green full CI run on the merge alone: 52012990645 on ci/20-01, Visual Regression PASS"
  - "The engine totals later plans compare against: chromium 804, firefox 707, webkit 710"
affects: [20-02, 20-03, 20-04, 20-05, 20-08, 20-10]

actuals:
  tokens: 41132    # chars/4 over the merge diff, the files read for the tasks and the check output
  basis: touched
  tasks: 2
  commits: 9       # measured: the merge commit plus main's 8 commits
plan_head_before: 9dce303ca1594b89b027ed02bf5527ee27e52163
plan_head_after: 78c8a82972453a5ee9a8cf481e1e60ec3e2fc647

tech-stack:
  added: []
  patterns:
    - "Dependency updates from main enter through one merge commit that CI proves alone, on a new ci/ branch pushed by SHA"

key-files:
  created: []
  modified:
    - package.json
    - package-lock.json

key-decisions:
  - "20-01: origin/main e171382 merged as 78c8a82 with no conflicts; no version is held back, so @types/three is 0.187.0 and the old 0.183.1 pin is gone (D-05)"
  - "20-01: motion 15.0.3 is zero-diff under Visual Regression, so D-04 needed no decision and 20-02 can start"

requirements-completed: [DEPS-07]

coverage:
  - id: D1
    description: "The milestone line contains every commit of origin/main (e171382) through one two-parent merge commit, with both package files equal to main's"
    requirement: DEPS-07
    verification:
      - kind: other
        ref: "20-01-PLAN Task 1 verify 1 and 2: merge parent check, git rev-list --count HEAD..origin/main = 0, package files equal main's"
        status: pass
      - kind: other
        ref: "bundled npm ls --depth=0, npm run guard:parity, npm run lint, npm run type-check"
        status: pass
      - kind: unit
        ref: "npx jest (2,914 passed) and npm run guard:tests"
        status: pass
    human_judgment: false
  - id: D2
    description: "The full three-engine CI and Visual Regression are green on exactly that merge, with unchanged engine totals"
    requirement: DEPS-07
    verification:
      - kind: e2e
        ref: "CI run 52012990645: chromium 804, firefox 707, webkit 710 passed"
        status: pass
      - kind: automated_ui
        ref: "node scripts/ci/check-visual-run.mjs --sha 78c8a82972453a5ee9a8cf481e1e60ec3e2fc647"
        status: pass
    human_judgment: false

duration: 28min
completed: 2026-12-26
---

# Phase 20 Plan 01: Merge main and prove it alone Summary

**The milestone line now runs on `main`'s dependency set (motion 15.0.3, Next 16.5.3, resend 6.48.0) through merge commit `78c8a82`, and the full three-engine CI is green on it with no changed pixel.**

Merge proof: ci/20-01 run 52012990645, 78c8a82972453a5ee9a8cf481e1e60ec3e2fc647, Visual Regression PASS

## Performance

- **Duration:** 28 min, 22 of them waiting for CI
- **Started:** 2026-12-26T21:40:33Z
- **Completed:** 2026-12-26T22:08:06Z
- **Tasks:** 2 (Task 2 needed no work)
- **Files modified:** 2

## Accomplishments

- `origin/main` is fully merged with two parents and no rewritten history (D-01), and `git log HEAD..origin/main` is empty (first of the three D-02 checks).
- The full CI run on the merge alone is green, Visual Regression included, with the same engine totals as `main`'s own run 50888317817.

## The merge

- Merged tip: `e17138204162aa5feed1c5756fe93e528a187183`. `main` had not moved since the planning.
- Merge commit: `78c8a82972453a5ee9a8cf481e1e60ec3e2fc647`, parents `9dce303` and `e171382`.
- Merge conflicts: none.
- #170 at the start and at the end of the plan: open, draft, not merged. Its later merge gives `main` a new commit, so 20-10 has to merge again.

Commits that came in:

| Commit | Message |
|--------|---------|
| `e171382` | Merge pull request #174 (motion 15.0.3) |
| `06399d6` | Bump motion from 14.14.0 to 15.0.3 |
| `6342ad7` | Merge pull request #171 (development dependencies) |
| `8ccce5c` | Merge pull request #172 (production dependencies) |
| `49896c3` | Bump the production-dependencies group with 2 updates |
| `2c8da0a` | Bump the development-dependencies group with 8 updates |
| `68b535f` | Merge pull request #169 (Phase 19.1, Task 2) |
| `1fd69a8` | Merge pull request #167 (Phase 19.1) |

They change `package.json` and `package-lock.json` and nothing else on this line. They bring no application code and no new tests, so the expected totals stay 804, 707 and 710.

Installed versions match the plan's list: motion, framer-motion and motion-dom 15.0.3, motion-utils 15.0.0, next and eslint-config-next 16.5.3, resend 6.48.0, @types/react 19.3.4, @types/three 0.187.0, @typescript-eslint/eslint-plugin 8.76.0, postcss 8.5.35, prettier 3.10.3, proj4 2.23.0. Unchanged: three 0.187.0, @react-three/fiber 9.8.2, @playwright/test 1.65.0. The lockfile gained no package and lost one, `@webgpu/types` 0.1.69; meshoptimizer went from 1.0.1 to 1.1.1.

## Proof

- CI on ci/20-01: run 52012990645, 78c8a82972453a5ee9a8cf481e1e60ec3e2fc647, Visual Regression PASS
- Run: https://github.com/tlex-web/portfolio-app/actions/runs/52012990645 (2026-12-26, 21:43 to 22:05 UTC)
- `check-visual-run.mjs`: `PASS https://github.com/tlex-web/portfolio-app/actions/runs/52012990645/job/160819553283`
- Engine totals: chromium 804 passed, firefox 707 passed, webkit 710 passed; none failed, flaky or skipped
- Success: Classify changes, Lint and Type Check, Unit Tests, E2E Tests (chromium, firefox, webkit), Visual Regression, Build Application, Security Audit, CI OK. Skipped: Dependency Review, which runs on pull requests only.

Task 2: not needed, zero diff

Local checks on `78c8a82`:

| Check | Result |
|-------|--------|
| `npm ci` with the bundled npm 11.21.3, `ls --depth=0` | exit 0, nothing invalid or missing |
| `guard:parity` | `parity: OK` |
| `lint` | exit 0 |
| `type-check` with @types/three 0.187.0 | exit 0 |
| Jest | 2,914 passed in 131 suites, 0 failed, 0 pending |
| `guard:tests` | jest 2914 + e2e 866 = 3780 (floor 3656), OK |
| `check-snapshot-commit.mjs --none` on the merge | OK (0 changed) |
| Attribution lines in the plan's commits | none |

## Task Commits

1. **Task 1: Merge origin/main and prove it end to end** - `78c8a82` (merge)
2. **Task 2: Tim decides if the merge is not zero-diff** - no commit, not needed

The only push was the new branch `ci/20-01`. No dispatch was used, so all three approved ones are left.

## Files Created/Modified

- `package.json`, `package-lock.json` - identical to `origin/main`'s

No `20-EXCEPTIONS.md` was created, because no version is held back.

## Decisions Made

- `@types/three` stays at `main`'s 0.187.0: the type check passes with it, so D-05's fallback to 0.183.1 was not used.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- This machine runs Node 26.15.1, while `.node-version` and `engines` ask for 24. `npm ci` printed an `EBADENGINE` warning and still succeeded. CI installs with Node 24, so the proof above does not depend on it.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 20-02 can start: the `Merge proof:` line is above.
- For 20-02 and 20-05: right after the merge the bundled npm reports 30 advisories (25 moderate, 5 high) for the full tree and 0 with `--omit=dev`. The research and Phase 13 figures are older, so 20-02's fresh read counts.
- For 20-08: a local build runs on Node 26 unless Node 24 is used. The Linux CI figure is the authority anyway (D-19).
- Tim still has to merge #170 before the phase's pull request.

## Self-Check: PASSED

- `20-01-SUMMARY.md` exists, and merge commit `78c8a82` is an ancestor of HEAD.
- All seven verify commands of the plan exit 0.

---
*Phase: 20-toolchain-baselines*
*Completed: 2026-12-26*
