---
phase: 21-slim-ci-ci-policy
plan: 04
subsystem: infra
tags: [github-actions, full-suite, visual-regression, perf-budget, photo-lcp, validation, ci-04, ci-05, d-37, d-40, d-45, d-46]
status: complete

requires:
  - phase: 21-slim-ci-ci-policy
    provides: "21-03: full-suite.yml and the changed visual-baselines.yml"
  - phase: 21-slim-ci-ci-policy
    provides: "21-01: the photo gate that judges what it measured, the allowance rule and the start through links"
  - phase: 21-slim-ci-ci-policy
    provides: "21-02: Tim's permission to push new ci/21-* branches"
provides:
  - "Run id and SHA of a complete, green full suite, which the cut in 21-09 requires"
  - "Proof that the changed baseline workflow returns the 70 committed pictures"
  - "20-VALIDATION.md without open gaps, nyquist_compliant true"
affects: [21-09, 21-14, 21-slim-ci-ci-policy]

actuals:
  tokens: 32000    # chars/4; the diff (8,289 chars) and the project files read are counted, the command output is estimated
  basis: touched
  tasks: 2
  commits: 1       # measured before this SUMMARY's own commit
plan_head_before: 5eefc1da4ab269d578b330a36c244615831b2b7e
plan_head_after: 6180352c4b39a3495efe26ea9e463c034aec6469

tech-stack:
  added: []
  patterns:
    - "A proof commit for a manual workflow is built with git plumbing and a temporary index, so its push trigger never exists on a local branch"

key-files:
  created: []
  modified:
    - .planning/phases/20-toolchain-baselines/20-VALIDATION.md
    - .planning/STATE.md

key-decisions: []

requirements-completed: [CI-04, CI-05]

coverage:
  - id: D1
    description: "full-suite.yml ran complete and green on GitHub with 804, 712 and 710 tests, Visual Regression and both budgets"
    requirement: CI-04
    verification:
      - kind: e2e
        ref: "21-04-PLAN Task 1 verify 1 and 2: run 52144189157 on aca667f, five jobs success"
        status: pass
    human_judgment: false
  - id: D2
    description: "The photo gate passed in the container with five runs, status 200 in each, median 4,164 ms"
    requirement: CI-04
    verification:
      - kind: e2e
        ref: "21-04-PLAN Task 1 verify 3: photo-baseline artifact of run 52144189157"
        status: pass
    human_judgment: false
  - id: D3
    description: "The changed baseline workflow ran without an input and its artifact equals the 70 committed pictures byte for byte"
    requirement: CI-05
    verification:
      - kind: other
        ref: "21-04-PLAN Task 1 verify 5: run 52144188989, 70 committed, 70 in the artifact, 0 changed"
        status: pass
    human_judgment: false
  - id: D4
    description: "The temporary push triggers exist only in the proof commit and not on the phase branch"
    verification:
      - kind: other
        ref: "21-04-PLAN Task 1 verify 4: exit 0"
        status: pass
    human_judgment: false
  - id: D5
    description: "G2, G3 and G4 of 20-VALIDATION.md are closed with evidence, PERF-03 and PERF-04 read COVERED, nyquist_compliant is true"
    verification:
      - kind: other
        ref: "21-04-PLAN Task 2 verify: Phase 20 validation closed"
        status: pass
    human_judgment: false

duration: 22min
completed: 2026-12-27
---

# Phase 21 Plan 04: The Full-Suite Proof Summary

**The manual full suite and the changed baseline workflow both ran green on GitHub on the first attempt, on the same commit as a green run of the old CI, and Phase 20 has no open validation gap left.**

Full suite proof: run 52144189157, aca667f11b588b3c04e2846128d6522146528855, chromium 804, firefox 712, webkit 710, Visual Regression PASS, photo 4164 ms, Home 3072 ms

Baseline workflow proof: run 52144188989, aca667f11b588b3c04e2846128d6522146528855, 70 pictures, 0 changed

Old CI on the same SHA: run 52144189046, success, `CI OK` success

## Performance

- **Duration:** 22 min, most of it waiting for the runs
- **Started:** 2026-12-27T17:20:19Z
- **Completed:** 2026-12-27T17:42Z
- **Tasks:** 2 of 2
- **Files modified:** 2

## Accomplishments

- "Full suite (all)" ran with all five jobs green and lost no test: 804, 712 and 710 passed, as in run 52044682777. None failed, flaked or was skipped.
- The photo gate passed in the container: five runs, status 200 in each, median 4,164 ms of 4,600 ms.
- "Update visual baselines" ran without an input in the mode `changed`, and its 70 pictures equal the committed ones byte for byte.
- The two push triggers exist only in commit `aca667f` on `ci/21-full-suite`.
- G2, G3 and G4 of `20-VALIDATION.md` are closed, and `nyquist_compliant` is `true`.

## The Runs

One plain push of `aca667f` to the new branch `ci/21-full-suite` started all three at 17:20:43Z. Its parent is `5eefc1d`, the phase branch's tip at that time. Each run is attempt 1; nothing was re-run or dispatched.

| Run | Result | Finished | Details |
|-----|--------|----------|---------|
| Full suite (all), 52144189157 | success | 17:39:02Z | E2E chromium 15.5 min, firefox 12.2 min, webkit 17.1 min; Visual Regression 140 passed; Performance Budgets 2 passed |
| Update visual baselines, 52144188989 | success | 17:23:34Z | 70 passed |
| CI (old shape), 52144189046 | success | 17:39:19Z | the same E2E totals; Jest 2,941; ratchet 3,818 against 3,802; selftest 341/341; client JS 1,841,772 B in 24 files |

In the old CI, Dependency Review was skipped, because it only runs on pull requests.

From the perf job:

- `HOME-08: LCP 3072 ms, JS 449467 B transferred`, canvas mode 3d in all five runs
- `PHOTO-LCP: region 1236 ms, saalfelden 2056 ms, photo 4164 ms [r004-011-1600.02d567de4f.avif] (median of 5)`

## Task Commits

1. **Task 1: One run each of the full suite and the baseline workflow** - no commit on the phase branch; the proof commit `aca667f` exists only on `ci/21-full-suite`
2. **Task 2: Close the open rows of the Phase 20 validation** - `6180352` (docs)

## Verification Results

| Check | Result |
|-------|--------|
| Task 1, 1: run and jobs | `52144189157 success Full suite (all)`, five jobs `success`, exit 0 |
| Task 1, 2: totals and run checker | `chromium 804 passed;firefox 712 passed;webkit 710 passed;` and `PASS .../runs/52144189157/job/161239845581`, exit 0 |
| Task 1, 3: photo artifact | `4164 ms`, 5 runs, status 200 five times, own run id, `playwright:v1.66.1-noble`, exit 0 |
| Task 1, 4: proof commit | the two workflow files and nothing else; not an ancestor of `HEAD`; exit 0, also after Task 2's commit |
| Task 1, 5: pictures | `70 committed, 70 in the artifact, 0 changed`, exit 0 |
| Task 2 | `Phase 20 validation closed`, exit 0 |
| Local re-run of the cited proofs | `client-js:` 24/24, `scripts/ci:` 1/1, `photo-lcp-gate.test.ts` 16/16 |

This was the first real run that `check-visual-run.mjs` found by the workflow's file path.

## Decisions Made

None - followed the plan as specified.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None.

## Next Phase Readiness

- **21-09** has the proof the cut requires. It goes stale as soon as `full-suite.yml` or `visual-baselines.yml` changes on the phase branch, which verify command 4 of this plan shows. A new proof then needs the branch `ci/21-full-suite-b`.
- The client-JS figure above comes from the bare runner. Whether the container gives the same bytes (D-13) shows with the first push after the cut.
- The PERF-03 row of `20-VALIDATION.md` names the CI job `build`. 21-09 replaces that job with `build-and-smoke`.
- `ci/21-full-suite` stays on origin and belongs on the deletion list of 21-14. Its tip will never be on `main`, so D-44 wants the tag `archive/ci/21-full-suite` before it is deleted.
- `requirements-completed` copies the plan's field. CI-04 and CI-05 are not finished by this plan alone, and `REQUIREMENTS.md` is untouched.

## Self-Check: PASSED

- `6180352` is an ancestor of `HEAD` and lists exactly the two files. `ROADMAP.md` is unchanged.
- No PNG was staged, and the working tree holds only the two files that are never staged.
- Known stubs: none.
