---
phase: 21-slim-ci-ci-policy
plan: 06
subsystem: testing
tags: [ratchet, test-count, smoke, playwright, orphan, selftest, ci-03, ci-04, d-06, d-07]
status: complete

requires:
  - phase: 21-slim-ci-ci-policy
    provides: "21-05: the smoke project with 25 tests, and every-test behind PW_LIST_ALL"
  - phase: 21-slim-ci-ci-policy
    provides: "21-01: test-count.mjs lists with CI=1, and selftest.mjs --only"
provides:
  - "scripts/guards/smoke-tests.json: the pinned minimum of the smoke suite, 25 keys"
  - "guard:tests fails when a pinned test no longer runs in the smoke project"
  - "guard:tests fails when a listed test runs in no full-suite project, or when the listing has no every-test project"
affects: [21-slim-ci-ci-policy, phase-22, phase-23, phase-24, phase-25]

actuals:
  tokens: 54000    # chars/4; the diff is counted (103,132 chars), the files read and the command output are estimated
  basis: touched
  tasks: 1
  commits: 1       # measured before this SUMMARY's own commit
plan_head_before: fe5041a8a8eb30269885a34f986e52449d6e5b78
plan_head_after: a9a39535fafda1cc2f26845d7115be19790bcb3c

tech-stack:
  added: []
  patterns:
    - "One walk over the Playwright listing returns a Map from test key to its projects; the count, the smoke check and the orphan check read it"
    - "smokeCase(...) in selftest.mjs expects one text per FAIL line and an exact number of FAIL lines"

key-files:
  created:
    - scripts/guards/smoke-tests.json
    - scripts/guards/__selftest__/test-count/list-orphan.json
    - scripts/guards/__selftest__/test-count/list-no-every-test.json
    - scripts/guards/__selftest__/test-count/smoke-good.json
  modified:
    - scripts/guards/test-count.mjs
    - scripts/guards/selftest.mjs
    - scripts/guards/__selftest__/test-count/list-25.json
    - scripts/guards/__selftest__/test-count/list-25-two-projects.json
    - scripts/README.md

key-decisions:
  - "21-06: the smoke list is a minimum, so a new smoke test may join it but doesn't have to; a renamed pinned test needs its new key"

requirements-completed: [CI-03, CI-04]

coverage:
  - id: D1
    description: "smoke-tests.json pins the 25 smoke tests, and guard:tests fails and names a pinned test that no longer runs in the smoke project"
    requirement: CI-03
    verification:
      - kind: unit
        ref: "scripts/guards/selftest.mjs --only test-count: (27 of 27)"
        status: pass
      - kind: other
        ref: "21-06-PLAN Task 1 verify 2: jest 0, guard 0, guard with an unknown key 1, naming audit.spec.ts::gone"
        status: pass
    human_judgment: false
  - id: D2
    description: "guard:tests fails when a listed test runs in none of the six full-suite projects, or when the listing has no every-test project"
    requirement: CI-04
    verification:
      - kind: unit
        ref: "scripts/guards/selftest.mjs#test-count: a test that only every-test or only every-test and smoke list is an orphan (CI-04)"
        status: pass
      - kind: unit
        ref: "scripts/guards/selftest.mjs#test-count: a listing without the every-test project fails (CI-04)"
        status: pass
    human_judgment: false
  - id: D3
    description: "--update writes no baseline while one of the new checks fails"
    verification:
      - kind: unit
        ref: "scripts/guards/selftest.mjs, the three 'test-count: --update writes no baseline while ...' cases"
        status: pass
    human_judgment: false

duration: 9min
completed: 2026-12-27
---

# Phase 21 Plan 06: The Pinned Smoke List Summary

**The test-count ratchet now pins the 25 smoke tests by key and fails when one leaves the smoke project, and it fails when a test still counts but no full-suite project runs it.**

## Performance

- **Duration:** 9 min
- **Started:** 2026-12-27T17:08:08Z
- **Completed:** 2026-12-27T17:16:49Z
- **Tasks:** 1 of 1
- **Files:** 9 changed, 4 of them new

## Accomplishments

- `scripts/guards/smoke-tests.json` holds the 25 keys, sorted. A script wrote them from the real listing (877 tests, 25 in `smoke`, 0 load errors); none was typed or removed by hand.
- `test-count.mjs` compares each key in full with the `smoke` project and names every missing one. An empty, unreadable, missing or malformed list fails too. `--smoke FILE` points it at another list, and `--scan-only` rejects that option.
- `test-count.mjs` sets `PW_LIST_ALL` and fails for each test that runs in none of `chromium`, `firefox`, `webkit`, `visual-dark`, `visual-light` and `perf`. A listing without `every-test` fails as well.
- `--update` refuses to write a baseline while one of these checks fails.
- `scripts/README.md` says how to change the list, and that a bare `npx playwright test` runs the smoke tests twice.

## Task Commits

1. **Task 1: Pin the minimum list, and catch a test that runs nowhere** - `a9a3953` (feat)

## Verification Results

| Check | Result |
|-------|--------|
| Verify 1, `selftest.mjs --only test-count:` | exit 0, 27/27 (11 existing, 16 new) |
| Verify 2, real run | `jest 2941 + e2e 877 = 3818 (baseline 3802)`, OK, no orphans on Windows |
| Verify 2, one unknown key | exit 1, `"audit.spec.ts::gone" does not run in the smoke project` |
| Verify 2, last line | `jest 0, guard 0, guard with an unknown key 1` |
| Verify 3, `npm run lint && npm run type-check` | exit 0 on the committed content; selftest 341/341 (325 before) |
| `require('./scripts/guards/smoke-tests.json').length` | 25 |
| Fixtures named `package.json` or `package-lock.json` in `test-count/` | none |
| Extra: the real service-worker test without its smoke tag | exit 1, names the key |
| Extra: a real test in `photos.spec.ts` tagged `@chromium-only @not-chromium` | exit 1, named as a missing smoke test and as an orphan |
| Extra: the real listing without `PW_LIST_ALL` | exit 1, `the listing has no every-test project` |
| `ci.yml`, `STATE.md`, `ROADMAP.md`, `test-count.baseline.json` | unchanged |

Both spec files were restored after the extra runs.

## Red Before the Checks

The cases ran first against a script that only accepted `--smoke` and checked nothing. 14 of the 16 new cases were red, each because the guard exited 0; `gsd-tools check tdd-red-evidence` answered `RED_EVIDENCE_OK` for that run.

| New check | Case that was red |
|-----------|-------------------|
| Pinned key missing from `smoke` | `a pinned test that lost its smoke tag fails and is named` |
| Key equal in full | `a pinned key that is only the start of a title counts as missing` |
| Empty list | `an empty smoke list fails` |
| No array | `a smoke list that is no array fails` |
| Entry that is no text | `a smoke list with an entry that is no text fails` |
| Unreadable list | `a smoke list that is no JSON fails`, `a missing smoke list fails` |
| No `smoke` project | `a listing without the smoke project fails for every pinned test` |
| Orphan | `a test that only every-test or only every-test and smoke list is an orphan` |
| No `every-test` project | `a listing without the every-test project fails` |
| `--update` refuses | `--update writes no baseline while ...` (three cases: missing smoke test, orphan, no `every-test`) |
| `--scan-only` rejects `--smoke` | `--scan-only rejects --smoke` |

The other two new cases describe runs that pass, so they were green from the start: more smoke tests than pinned, and the list in another order. After the checks were in, 12 deliberate faults in the script each turned at least one case red. One of them made the order count, and it turned the order case red. Another dropped the projects of a spec that is listed twice, which turned the existing two-projects case red.

The plan words one `feat` commit, so there is no separate `test(21-06)` commit.

## Decisions Made

- The list is a minimum, as D-06 says. Adding a key for a new smoke test is optional, and a renamed pinned test needs its new key.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None.

## Next Phase Readiness

- **Every later plan that renames or removes one of the 25 tests** has to change `smoke-tests.json` in the same commit, or the unit job turns red. CLEAN-04's re-indenting (Phase 23) doesn't touch keys.
- **A new Playwright project** that belongs to the full suite has to join `FULL_SUITE_PROJECTS` in `test-count.mjs`. Otherwise tests that run only there are reported as orphans.
- The orphan check needs `every-test` to stay without filters. If somebody adds a filter to it, the project still exists, so the guard doesn't notice.
- The checks run in the existing "Test-count ratchet" step of the unit job, so `ci.yml` needs no change for them. No CI run has executed them yet; nothing was pushed.
- The smoke project itself still runs in no CI job. That comes with the cut of `ci.yml`.
- `requirements-completed` copies the plan's field. CI-03 and CI-04 are not finished by this plan alone, and `REQUIREMENTS.md` is untouched.

## Self-Check: PASSED

- The four created files exist, and `a9a3953` is an ancestor of `HEAD`. The commit deletes no file.
- Known stubs: none.
