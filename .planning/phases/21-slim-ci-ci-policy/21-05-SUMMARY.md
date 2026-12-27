---
phase: 21-slim-ci-ci-policy
plan: 05
subsystem: testing
tags: [playwright, smoke, chromium, tags, prebuilt, test-listing, ci-03, d-01, d-02, d-03, d-04, d-07, d-11]
status: complete

requires:
  - phase: 21-slim-ci-ci-policy
    provides: "21-03: full-suite.yml, which runs the same tests in three engines, and the comments of playwright.config.ts that name it"
provides:
  - "The Playwright project smoke: 25 existing tests in Desktop Chrome, picked by the details tag @smoke"
  - "PW_PREBUILT=1: under CI the web server starts the app that is already built"
  - "PW_LIST_ALL: a listing with the unfiltered project every-test"
affects: [21-06, 21-slim-ci-ci-policy, phase-22, phase-23]

actuals:
  tokens: 35000    # chars/4; the diff is counted (11,765 chars), the files read and the command output are estimated
  basis: touched
  tasks: 2
  commits: 2       # measured before this SUMMARY's own commit
plan_head_before: e91953ecff9c931265e3d534bacf8dc81c16d324
plan_head_after: 17b0840f74a6de3802af86cc001f318f19e72cc7

tech-stack:
  added: []
  patterns:
    - "A test joins the smoke suite through { tag: '@smoke' } as the second argument; its title stays as it is"
    - "One row of a test matrix joins through an optional field of the row type and a tag array that is empty for the others"

key-files:
  created: []
  modified:
    - playwright.config.ts
    - e2e/audit.spec.ts
    - e2e/home-modes.spec.ts
    - e2e/photos.spec.ts
    - e2e/photos-lightbox.spec.ts
    - e2e/service-worker.spec.ts
    - e2e/not-found.spec.ts

key-decisions:
  - "21-05: PW_PREBUILT counts only as the exact value 1; any other value builds as before"
  - "21-05: the test bodies were not re-indented, so audit.spec.ts, photos.spec.ts, photos-lightbox.spec.ts, service-worker.spec.ts and not-found.spec.ts now differ from Prettier's layout"

requirements-completed: [CI-03]

coverage:
  - id: D1
    description: "The smoke project runs the 25 tests of D-02 in Desktop Chrome with one worker, all green, none flaky"
    requirement: CI-03
    verification:
      - kind: e2e
        ref: "21-05-PLAN Task 2 verify 2: 25 passed, build exit 0, smoke exit 0 (77 s wall); second run 25 expected, 0 flaky, 75.3 s"
        status: pass
    human_judgment: false
  - id: D2
    description: "No test key changed: 877 tests, key hash ac44aaf78ad43bcc"
    requirement: CI-03
    verification:
      - kind: other
        ref: "21-05-PLAN Task 2 verify 1: 877 tests, every-test 877, smoke 25, keys ac44aaf78ad43bcc"
        status: pass
    human_judgment: false
  - id: D3
    description: "With CI and PW_PREBUILT=1 the web server starts the existing build; without CI the switch is ignored"
    verification:
      - kind: e2e
        ref: "21-05-PLAN Task 1 verify 2: build exit 0, smoke exit 0, 1 passed"
        status: pass
      - kind: other
        ref: "webServer.command read from the loaded config for seven combinations of CI, PW_PROD, PW_PREBUILT and PW_LIST_ALL"
        status: pass
    human_judgment: false
  - id: D4
    description: "The project every-test exists only with PW_LIST_ALL and lists all 877 tests"
    verification:
      - kind: other
        ref: "CI=1 PW_LIST_ALL=1 npx playwright test --list --project=every-test: 877 tests; without the switch: project not found"
        status: pass
    human_judgment: false

duration: 8min
completed: 2026-12-27
---

# Phase 21 Plan 05: The Smoke Suite Summary

**25 existing tests now also run as a Chromium smoke suite against an app that was built once, in about 76 seconds on this machine. No title, file or test key changed. No CI job runs the project yet, because `ci.yml` stays as it is in this plan.**

## Performance

- **Duration:** 8 min
- **Started:** 2026-12-27T16:57:07Z
- **Completed:** 2026-12-27T17:05:06Z
- **Tasks:** 2 of 2
- **Files:** 7 changed, none new

## Accomplishments

- The project `smoke` runs the tests tagged `{ tag: '@smoke' }` in Desktop Chrome, with the same filters as `chromium`. It changes no width, timeout or threshold.
- `PW_PREBUILT=1` makes the web server run `npm run start` alone. It counts only while `CI` is set.
- `PW_LIST_ALL` adds the project `every-test` without any filter, so 21-06 can find a test that every other project leaves out.

## The Smoke Set (D-02)

The times are test durations from the second full run (Windows, one worker, prebuilt app).

| Test | Covers | Tests | Measured |
|------|--------|-------|----------|
| `audit.spec.ts:132`, the 10 `ROUTES` and the 404 | axe, CLS, links, images, CSP, console on every template at 375, 768 and 1440 | 11 | 48.4 s |
| `audit.spec.ts:186`, the sitemap sweep | every other sitemap page | 1 | 11.6 s |
| `audit.spec.ts:242`, lightbox with hotspots on | axe on the open lightbox | 1 | 2.9 s |
| `audit.spec.ts:398`, contact error summary | the error journey and axe | 1 | 1.0 s |
| `audit.spec.ts:460` and `home-modes.spec.ts:327` | the Home poster under reduced motion | 2 | 7.2 s |
| `photos.spec.ts:190` and `:197` | overview to region, overview to region to lightbox | 2 | 0.6 s |
| `photos-lightbox.spec.ts:990`, `:1297` and the row "Zermatt at 1366x650, Escape" (`:1604`) | Escape, steps, focus back on the figure; the row does all three in one test | 3 | 1.2 s |
| `service-worker.spec.ts:114` | the offline page through the real worker | 1 | 0.4 s |
| `not-found.spec.ts:84` | a 404 from the server without echoing the slug | 3 | under 0.1 s |
| **Total** | | **25** | **73.5 s of tests, 75.3 s for the run** |

The verify run before it took 77 s of wall time. The research measured 78.5 s. No test was swapped. The time in the CI container isn't measured yet; D-02 took about 95 s from the Chromium leg of run 52109078791.

## Task Commits

1. **Task 1: The smoke and listing projects, the prebuilt switch, and the first 16 tests** - `80dd763` (test)
2. **Task 2: The journeys, the offline page and the 404s** - `17b0840` (test)

## Verification Results

| Check | Result |
|-------|--------|
| Task 1, listing | `Total: 16 tests in 2 files`, exit 0 |
| Task 1, prebuilt run | `1 passed (2.9s)`, build exit 0, smoke exit 0 |
| Task 1, `npm run type-check` | exit 0 |
| Task 1, `chromium` listing | 804 tests |
| Task 1, `every-test` without `PW_LIST_ALL` | `Project(s) "every-test" not found` |
| Task 2, keys | `877 tests, every-test 877, smoke 25, keys ac44aaf78ad43bcc`, exit 0 |
| Task 2, smoke run | `25 passed (1.3m)`, build exit 0, smoke exit 0 |
| Second full smoke run (extra) | 25 expected, 0 flaky, 0 skipped, 1 worker, 75.3 s |
| Other projects after Task 2, `CI=1` on Windows | chromium 804, firefox 712, webkit 669, visual-dark 70, visual-light 70, perf 2, the figures of the research |
| Web server command (extra) | `npm run start` only with `CI=1 PW_PREBUILT=1`; `npm run dev` with `PW_PREBUILT=1` alone; build and start with `PW_PREBUILT=true` under `CI` |
| `npm run type-check`, last commit's tree | exit 0 |
| `npm run lint` before each commit | exit 0; selftest 325/325 |
| Jest and the ratchet (extra) | jest exit 0; `jest 2941 + e2e 877 = 3818 (baseline 3802)`, OK |
| `ci.yml`, `STATE.md`, `ROADMAP.md` | unchanged |

`npm run guard:tests` on its own stops here, because `jest-results.json` doesn't exist in the checkout. The ratchet figure comes from the same script with a fresh Jest result file outside the repo.

## Decisions Made

- `PW_PREBUILT` has to be exactly `1`, as in the research. Any other value builds as before.
- The comment on `reuse` said that CI always builds fresh. It now says that a CI run never tests a server it did not start itself, because the smoke job will build in an earlier step.

## Deviations from Plan

None in behaviour. One side effect of an acceptance criterion: Task 1 asks that only the arguments between a title and its callback change. Prettier would put these calls on several lines and re-indent their bodies. Following the criterion, `audit.spec.ts`, `photos.spec.ts`, `photos-lightbox.spec.ts`, `service-worker.spec.ts` and `not-found.spec.ts` no longer match Prettier's layout. Before this plan they did, apart from line endings in the last four. `home-modes.spec.ts` didn't match before either. No check in `npm run lint` runs Prettier.

## Issues Encountered

None.

## User Setup Required

None.

## Next Phase Readiness

- **21-06** can read `smoke` and `every-test` from one listing with `CI=1 PW_LIST_ALL=1`. The key format is unchanged.
- The smoke job has to set `PW_PREBUILT: '1'` on the smoke step only, after `npm run build` in the same checkout, with the three dummy mail variables of the E2E job.
- `npx playwright test` without `--project` now runs the 25 smoke tests a second time. 21-06 puts that into the README.
- **CLEAN-04 (Phase 23):** `npm run format` will re-indent the bodies of the tagged tests in the five specs above. The titles and keys don't change by that.
- Without `CI`, the smoke project lists 24 tests, because the service-worker test is `@prod-only`.
- `requirements-completed` copies the plan's field. CI-03 is finished only when `ci.yml` runs the smoke project; `REQUIREMENTS.md` is untouched.

## Self-Check: PASSED

- Both commits are ancestors of `HEAD`, and no file was deleted.
- `public/service-worker.js` is restored, and no PNG changed.
- Known stubs: none.
