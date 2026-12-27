---
phase: 21-slim-ci-ci-policy
plan: 01
subsystem: testing
tags: [ratchet, test-count, client-js, budget, photo-lcp, selftest, junction, ci-04, ci-05, d-08, d-37, d-38, d-39]
status: complete

requires:
  - phase: 20-toolchain-baselines
    provides: "check-client-js.mjs with its budget file, the photo LCP budget, and the gaps G2 to G4 of 20-VALIDATION"
provides:
  - "A test-count ratchet of 3,802 tests that lists what CI lists on every machine"
  - "The enforced per-phase allowance rule in check-client-js.mjs"
  - "Four scripts in scripts/ci that also run when started through a linked folder"
  - "selftest.mjs --only TEXT"
  - "photoGateProblems in e2e/perf/photo-gate.ts, with photoStatus and photoPage in every sample"
affects: [21-04, 21-11, 21-slim-ci-ci-policy, phase-22]

actuals:
  tokens: 46000    # chars/4; the diff is counted (32,083 chars), the files read and the command output are estimated
  basis: touched
  tasks: 3
  commits: 4       # measured before this SUMMARY's own commit
plan_head_before: 12d22a99e458fa95007561fcef9a242dd9b656ba
plan_head_after: 6d9ea6f64442d792cc81878e2f44ae3f9ca49764

tech-stack:
  added: []
  patterns:
    - "A script started directly compares the real paths of process.argv[1] and import.meta.url"
    - "A gate that runs by hand only keeps its judgement in a pure function that Jest tests, one test per fault"

key-files:
  created:
    - e2e/perf/photo-gate.ts
    - lib/__tests__/photo-lcp-gate.test.ts
    - .planning/phases/21-slim-ci-ci-policy/deferred-items.md
  modified:
    - scripts/guards/test-count.mjs
    - scripts/guards/test-count.baseline.json
    - scripts/guards/selftest.mjs
    - scripts/ci/check-client-js.mjs
    - scripts/ci/check-snapshot-commit.mjs
    - scripts/ci/check-visual-run.mjs
    - scripts/ci/classify-changes.mjs
    - e2e/perf/photo-baseline.spec.ts

key-decisions:
  - "21-01: a phase or reason that holds only spaces counts as missing, because phases are compared after trim()"
  - "21-01: the linked-folder case reads the .mjs files of scripts/ci from the folder, so a new script there is covered without an edit and has to answer --bogus with 'unknown argument --bogus' and a non-zero exit"
  - "21-01: the photo gate runs before the region checks, and both run after the JSON is written"

requirements-completed: [CI-04, CI-05]

coverage:
  - id: D1
    description: "npm run guard:tests lists 877 e2e tests with CI unset, against a baseline of 3,802"
    requirement: CI-04
    verification:
      - kind: other
        ref: "21-01-PLAN Task 1 verify: jest 2925 + e2e 877 = 3802 (baseline 3802), jest exit 0, guard exit 0"
        status: pass
    human_judgment: false
  - id: D2
    description: "An allowance line over the limit, without a phase or reason, or for a phase that already has one makes the budget invalid; exactly 4,096 B is valid"
    verification:
      - kind: unit
        ref: "scripts/guards/selftest.mjs --only client-js: (24 of 24)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The four scripts in scripts/ci run through a linked folder instead of ending in a silent exit 0"
    verification:
      - kind: unit
        ref: "scripts/guards/selftest.mjs#scripts/ci: every script runs through a linked folder (20 WR-04)"
        status: pass
    human_judgment: false
  - id: D4
    description: "selftest.mjs --only TEXT runs one group of cases and exits 1 when no case matches"
    verification:
      - kind: other
        ref: "21-01-PLAN Task 2 verify 1: client-js: 24/24, scripts/ci: 1/1, no-such-group: exits 1"
        status: pass
    human_judgment: false
  - id: D5
    description: "The photo LCP gate checks status, page, element, run count and budget, and the JSON is written first"
    requirement: CI-04
    verification:
      - kind: unit
        ref: "lib/__tests__/photo-lcp-gate.test.ts (16 of 16)"
        status: pass
      - kind: e2e
        ref: "21-01-PLAN Task 3 verify 2: the one-run gate fails with 'the budget needs 5' and the JSON holds status, page and file"
        status: pass
      - kind: e2e
        ref: "local perf run with the default five runs: 1 passed, photo median 4,172 ms"
        status: pass
    human_judgment: false

duration: 17min
completed: 2026-12-27
---

# Phase 21 Plan 01: Honest Count and Budget-Gate Leftovers Summary

**The test-count ratchet now counts 3,802 tests the way CI does on every machine, and the client-JS and photo LCP gates fail on the faults that passed them in Phase 20.**

## Performance

- **Duration:** 17 min
- **Started:** 2026-12-27T16:25:00Z
- **Completed:** 2026-12-27T16:41:18Z
- **Tasks:** 3 of 3
- **Files:** 10 changed in code (2 of them new), plus `deferred-items.md`

## Accomplishments

- `test-count.mjs` sets `CI=1` for its own listing, and the baseline rose from 3,656 to 3,802 (2,925 Jest and 877 e2e, the figures of CI run 52109078791).
- `check-client-js.mjs` rejects an allowance line that is too large, has no phase or reason, or repeats a phase (20 WR-03, G2).
- All four scripts in `scripts/ci` compare real paths, so a start through a junction no longer ends in a silent exit 0 (20 WR-04, G3).
- `selftest.mjs --only TEXT` runs a single group of cases.
- The photo LCP gate checks status, page, element and run count besides the budget (20 WR-01, G4), after the evidence is written.

## Task Commits

1. **Task 1: One count, the same here and in CI** - `6eb7cd9` (fix) and `16403ce` (chore, the baseline alone)
2. **Task 2: Allowance rule, links and the selftest filter** - `379119d` (fix)
3. **Task 3: The photo gate judges what it measured** - `6d9ea6f` (fix)

## Verification Results

| Check | Result |
|-------|--------|
| Task 1 | jest exit 0, guard exit 0, `jest 2925 + e2e 877 = 3802 (baseline 3802)` with `CI` and `PW_PROD` unset |
| Task 2, filter | `client-js:` 24/24, `scripts/ci:` 1/1, `no-such-group:` exits 1 |
| Task 2, committed budget | `npm run budget:client-js` exits OK: 1,841,772 B in 24 files, 0 B left, 0 allowance lines (on the build already in the folder) |
| Task 3, Jest | 16/16 |
| Task 3, one run | Playwright exit 1 with `the median comes from 1 run(s), the budget needs 5`; the sample holds status 200, `/photos/riffelsee-reflection`, `r004-011-1600.02d567de4f.avif`, 4,180 ms |
| Extra: five runs, local | 1 passed, photo median 4,172 ms |
| `npm run lint` | exit 0 before every commit; selftest 310/310 at the end (304 before) |
| `npm run type-check` | exit 0 on the last commit's tree |
| Count after the plan | `jest 2941 + e2e 877 = 3818 (baseline 3802)` |

## Red Before the Fix

**Task 2.** Five of the six new cases were red against the unchanged scripts:

- a line one byte over `perPhaseAllowanceBytes`: exit 0 instead of 2
- a line without a phase, a line without a reason, a second line for the same phase: verdict `ok` instead of `invalid`
- `scripts/ci: every script runs through a linked folder`: all four scripts printed nothing and exited 0

The sixth, a line of exactly 4,096 B, was green from the start and guards the boundary.

**Task 3.** Against a stub that always returns an empty list, all 13 fault tests failed on their assertions. The three passing cases (committed baseline, median equal to the budget, new content hash) were green. The stub was never committed.

The plan words one `fix` commit per task, so there is no separate `test(21-01)` commit.

## Decisions Made

- A phase or reason of spaces only counts as missing.
- The linked-folder case takes its list from the folder and also requires the four known names. It starts each script directly, through the link, and through the link with `--preserve-symlinks-main`.
- The photo gate reports every problem at once. The region checks follow it and stay record-only.

## Deviations from Plan

None - plan executed as written. The five-run local perf run was extra; it shows that the stricter gate still passes on the real page.

## Issues Encountered

- The selftest leaves four temp folders behind per run, before this plan as well. Recorded in `deferred-items.md`, not fixed.

## User Setup Required

None.

## Next Phase Readiness

- The photo gate has no container proof yet. That is the full-suite run of 21-04.
- `audit-gate.mjs` (21-11) falls under the linked-folder case as soon as it exists: it has to answer `--bogus` with `unknown argument --bogus` and a non-zero exit.
- The baseline stays at 3,802. The 16 new Jest tests are above it, so 16 tests could vanish unnoticed until the next `--update`.
- `requirements-completed` copies the plan's field. CI-04 and CI-05 are not finished by this plan alone, and REQUIREMENTS.md is untouched.

## Self-Check: PASSED

- The three created files exist, and the four commits are ancestors of `HEAD`.
- `e2e/perf/photo-baseline.json` has no commit of this plan.
- `STATE.md` and `ROADMAP.md` are unchanged.
