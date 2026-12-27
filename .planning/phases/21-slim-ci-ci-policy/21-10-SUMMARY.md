---
phase: 21-slim-ci-ci-policy
plan: 10
subsystem: infra
tags: [github-actions, ci, smoke, ci-ok, client-js, timing, ci-01, ci-02, ci-03, d-13, d-47, d-48]
status: complete

requires:
  - phase: 21-slim-ci-ci-policy
    provides: "21-09: ci.yml with build-and-smoke, and ci-ok.jq over the new job set"
  - phase: 21-slim-ci-ci-policy
    provides: "21-02: Tim's permission to push new ci/21-* branches"
provides:
  - "Run id and SHA of the first green run of the slim pipeline, by push"
  - "Run id and SHA of a red run whose only cause is one failing smoke test"
  - "The client-JS figure from the Playwright container: 1,841,772 B in 24 files"
  - "The first timing of the slim pipeline"
affects: [21-13, 21-14]

actuals:
  tokens: 14000    # chars/4, estimated: the files the tasks read and the command output; the plan changed no repo code
  basis: touched
  tasks: 2
  commits: 0       # measured before this SUMMARY's own commit; the plan changes no repo code
plan_head_before: ab60e235d8b8127c9e6da2e2e1fe334c25f90f71
plan_head_after: ab60e235d8b8127c9e6da2e2e1fe334c25f90f71

tech-stack:
  added: []
  patterns: []

key-files:
  created: []
  modified: []

key-decisions: []

requirements-completed: [CI-01, CI-02, CI-03]

coverage:
  - id: D1
    description: "The push path of the slim ci.yml ran green on GitHub with the seven expected job results"
    requirement: CI-01
    verification:
      - kind: e2e
        ref: "21-10-PLAN Task 1 verify 1: run 52159091823 on ab60e23, exit 0"
        status: pass
    human_judgment: false
  - id: D2
    description: "The build in the Playwright container has 1,841,772 B of client JS in 24 files, and 25 smoke tests passed, none flaky"
    requirement: CI-03
    verification:
      - kind: e2e
        ref: "21-10-PLAN Task 1 verify 2: Build and Smoke log of run 52159091823, exit 0"
        status: pass
    human_judgment: false
  - id: D3
    description: "One failing smoke test turned Build and Smoke and CI OK red while every other job was green"
    requirement: CI-02
    verification:
      - kind: e2e
        ref: "21-10-PLAN Task 2 verify 1: run 52159603986 on 0dd05c8, exit 0"
        status: pass
    human_judgment: false
  - id: D4
    description: "The failing commit changes only e2e/photos.spec.ts, is not part of the phase branch and has no pull request"
    verification:
      - kind: other
        ref: "21-10-PLAN Task 2 verify 2: exit 0"
        status: pass
    human_judgment: false

duration: 9min
completed: 2026-12-27
---

# Phase 21 Plan 10: The Slim Pipeline, Green and Red Summary

**The slim `ci.yml` ran green on its first push to GitHub, with the same client JS from the container as from the bare runner. One deliberately failing smoke test then turned `CI OK` red, and nothing else failed.**

Slim push proof: run 52159091823, ab60e235d8b8127c9e6da2e2e1fe334c25f90f71, 1,841,772 bytes in 24 files, 25 smoke tests, 224 s to CI OK, 453 job-seconds

Red smoke proof: run 52159603986, 0dd05c8c9408baecf74760ef1fc8f26a739dcd47, Build and Smoke failure, CI OK failure, others success

In both runs Dependency Review was skipped, because it only runs on pull requests.

## Performance

- **Duration:** 9 min, most of it waiting for the two runs
- **Started:** 2026-12-27T19:22:26Z
- **Completed:** 2026-12-27T19:31Z
- **Tasks:** 2 of 2
- **Files modified:** 0

## Accomplishments

- The path the merge commit will take is green on GitHub, on the first attempt.
- The container builds 1,841,772 B in 24 files, exactly at the cap, so D-13 needs no question to Tim. The budget file has no commit in this phase.
- `CI OK` turns red on one failing smoke test (success criterion 2).
- The failing commit exists only on `ci/21-red-smoke`.

## First Timing of the Slim Pipeline

**224 s to the end of `CI OK` and 453 job-seconds. Neither is over its limit of 420 s and 720 job-seconds**, so 21-13 can start with all three widths in the smoke run (D-03). This is one run by push, not one of the three timed runs of D-49.

| Job | Green run | Red run |
|-----|-----------|---------|
| Classify changes | 6 s | 6 s |
| Lint and Type Check | 156 s | 119 s |
| Unit Tests | 96 s | 62 s |
| **Build and Smoke** | **174 s** | 158 s, failure |
| Security Audit | 14 s | 14 s |
| CI OK | 7 s | 5 s, failure |

Build and Smoke in the green run: container 21 s, `npm ci` 16 s, build 19 s, client-JS check under 1 s, smoke step 102 s. A pull request run also has the dependency review, which took 8 to 9 s before the cut.

## The Red Proof

- `0dd05c8` was built with a temporary index on top of `ab60e23`, the SHA Task 1 proved, and pushed after that run was green. It adds one line to `e2e/photos.spec.ts`, at the start of "a region row opens its region page".
- That test failed in all three attempts with `deliberate failure for the CI proof (21 D-48)`. The other 24 smoke tests passed.
- The client-JS step of the same job passed with the same figure, and the `playwright-report` artifact was uploaded.
- `CI OK` printed `"build-and-smoke":"failure"` with every other needed job `success` or `skipped`, and its verdict was `false`.

## Task Commits

1. **Task 1: The slim pipeline on a push** - no commit; no fix was needed
2. **Task 2: A failing smoke test turns the required check red** - no commit on the phase branch; `0dd05c8` exists only on `ci/21-red-smoke`

## Verification Results

| Check | Result |
|-------|--------|
| Task 1, 1: run and jobs | `ci/21-slim 52159091823 success ab60e23...`, six jobs `success`, Dependency Review `skipped`, exit 0 |
| Task 1, 2: client JS and smoke total | `client-js: 1841772 bytes in 24 files; 25 passed`, exit 0 |
| Task 1, 3: timing | `224 s to CI OK, 453 job-seconds`, exit 0 |
| Task 1: budget file | newest commit is `9272e16` of Phase 20, none of this phase |
| Task 2, 1: run and jobs | `Build and Smoke=failure,CI OK=failure`, four jobs `success`, Dependency Review `skipped`, exit 0 |
| Task 2, 2: the commit | `e2e/photos.spec.ts` only, not an ancestor of `HEAD`, no pull request from a `ci/21-` branch, exit 0 |
| Working tree | only the two files that are never staged |

## Decisions Made

None - followed the plan as specified.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None.

## Next Phase Readiness

- **21-13** can start its three timed runs without dropping a width.
- **21-14:** `ci/21-slim` and `ci/21-red-smoke` belong on the deletion list. The tip of `ci/21-slim` is a commit of the phase branch. The tip of `ci/21-red-smoke` will never be on `main`, so D-44 asks for the tag `archive/ci/21-red-smoke` before it is deleted.
- If 21-11 or 21-12 changes `ci.yml`, this proof covers the version before that change. The pull request's own runs cover the later one.
- `requirements-completed` copies the plan's field. CI-01 still needs its three timed runs and CI-02 the Vercel hold after the merge. `REQUIREMENTS.md` is untouched.

## Self-Check: PASSED

- Both branches are on origin with the SHAs above, and the five verify commands exited 0.
- No repo code, `STATE.md` or `ROADMAP.md` changed.
- Known stubs: none.
