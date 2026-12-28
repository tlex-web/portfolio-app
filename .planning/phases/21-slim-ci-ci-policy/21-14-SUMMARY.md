---
phase: 21-slim-ci-ci-policy
plan: 14
subsystem: infra
tags: [github-actions, ci, vercel, codeql, dependabot, full-suite, branches, ci-01, ci-02, ci-04, ci-07, ci-08, clean-02, d-37, d-42, d-44, d-49, d-50]
status: complete

requires:
  - phase: 21-slim-ci-ci-policy
    provides: "21-13: pull request #178 with every check green and its three timed runs"
  - phase: 21-slim-ci-ci-policy
    provides: "21-04: the Full suite workflow and its proof run"
provides:
  - "21-MAIN-RECORD.md: everything of Phase 21 that could only be seen on main"
  - "The first green Full suite record on main: run 52188086895 on 8fa447ee8d1417e43114cf4fc8daefa14cce90e4"
  - "A photo budget gate that accepts the photo's own preview (#180)"
  - "No ci/* branch left on origin, two archive tags, and all 36 SHAs in the record"
affects: [21-VERIFICATION, phase-22, phase-23, phase-24, phase-25]

actuals:
  tokens: 71000    # chars/4, estimated: the files the tasks name counted in full, the record's diff and the command output; #180 is not in it
  basis: touched
  tasks: 3
  commits: 11      # measured before this SUMMARY's own commit; 7 are this plan's, 4 are the orchestrator's
plan_head_before: 3f5fce3d0f4b802d17588e92cd177dbc21aa3fd0
plan_head_after: 2ac0a682d7a2bb55caa409f4aabe1f649c45b2d5

tech-stack:
  added: []
  patterns:
    - "Before a branch is deleted, its full SHA is committed to the record; a tip that is not on main gets the tag archive/ci/NAME first"

key-files:
  created:
    - .planning/phases/21-slim-ci-ci-policy/21-MAIN-RECORD.md
  modified: []

key-decisions:
  - "Tim, 2026-12-28: the photo budget gate accepts the photo's own preview as LCP element (#180)"
  - "Tim, 2026-12-28: both archive tags pushed and all 36 ci/* branches deleted"

requirements-completed: [CI-01, CI-02, CI-04, CI-07, CI-08, CLEAN-02]

coverage:
  - id: D1
    description: "Production waited for CI OK on the merge commit of #178 and was released after it"
    requirement: CI-02
    verification:
      - kind: other
        ref: "21-14-PLAN Task 1 verify 1: statuses, check run and deployment of 1089c3d, exit 0"
        status: pass
    human_judgment: false
  - id: D2
    description: "CI OK is the only required check on main, and no CodeQL alert is open"
    requirement: CLEAN-02
    verification:
      - kind: other
        ref: "21-14-PLAN Task 1 verify 2: branch rules and open alerts, exit 0"
        status: pass
    human_judgment: false
  - id: D3
    description: "The new release serves its service worker, and the record holds all six lines about the merge"
    requirement: CI-02
    verification:
      - kind: e2e
        ref: "21-14-PLAN Task 1 verify 3: npm run test:prod-form -- service-worker.prod, 1 passed, exit 0"
        status: pass
    human_judgment: false
  - id: D4
    description: "GitHub accepts the new dependabot.yml, and both entries stand on the Dependabot page as monthly without an error"
    requirement: CI-07
    verification:
      - kind: other
        ref: "Check .github/dependabot.yml on 1089c3d, and update jobs 52180968366 (npm) and 52180969137 (GitHub Actions)"
        status: pass
    human_judgment: true
    rationale: "The API shows that the file is valid and that both jobs ran. Only the Dependabot page shows the monthly schedule, and Tim has not reported a look at it"
  - id: D5
    description: "The first green Full suite on main, with all five jobs"
    requirement: CI-04
    verification:
      - kind: e2e
        ref: "21-14-PLAN Task 2 verify 1: run 52188086895 on 8fa447e, exit 0"
        status: pass
    human_judgment: false
  - id: D6
    description: "The closing pull request #181 got its CI OK over the docs-only fast path"
    requirement: CI-01
    verification:
      - kind: other
        ref: "21-14-PLAN Task 2 verify 2 on #181, exit 0"
        status: pass
    human_judgment: false
  - id: D7
    description: "No ci/* branch is left on origin, every tip is on main or tagged, and the ci/** trigger stays"
    requirement: CI-08
    verification:
      - kind: other
        ref: "21-14-PLAN Task 3 verify 1 and 2, exit 0 each"
        status: pass
    human_judgment: false

duration: 97min
completed: 2026-12-28
---

# Phase 21 Plan 14: What Happened on `main` Summary

**Production waited 150 s for `CI OK` on the phase's own merge and was released 1 s after it. The full suite is green on `main` at its second start, after a fix to the photo gate, and all 36 `ci/*` branches are gone.**

## Performance

- **Duration:** 97 min from the merge of #178 to this SUMMARY, most of it waiting for CI and for Tim's answers
- **Started:** 2026-12-27T22:26Z
- **Completed:** 2026-12-28T00:03Z
- **Tasks:** 3
- **Files modified:** 1 (`21-MAIN-RECORD.md`)

## Accomplishments

- **The hold works.** On #178 production waited from 22:26:40Z, `CI OK` ended at 22:29:09Z, and the release came at 22:29:10Z. On #180 it held again, for 160 s.
- **`main` is clean.** `CI OK` is the only required check, and no CodeQL alert is open.
- **Dependabot accepts its new file.** The config check passed, and one job each for npm and GitHub Actions ran after the merge.
- **The full suite is green on `main`:** run 52188086895 on `8fa447e`, chromium 804, firefox 712, webkit 710, Visual Regression 140, photo page 4,156 ms, Home 3,080 ms.
- **The docs-only fast path works:** `CI OK` after 39 s on #181, with the four heavy jobs skipped.
- **The old branches are gone.** 34 of the 36 tips are on `main`; the other two have the tags `archive/ci/21-full-suite` and `archive/ci/21-red-smoke`. The other six branches on origin are unchanged.

## Task Commits

1. **Task 1: what the merge did** - `aefa88a` (docs)
2. **Task 2: the first full suite and the closing pull request** - `f3d4b5f`, `9cde6eb`, `5660074`, `eb46b79` (docs)
3. **Task 3: delete the ci/* branches** - `259248c` (his answer and all SHAs, before the deletion), `2ac0a68` (docs)

The fix from Task 2 came through its own pull request #180: `d5ea5d5` (fix) and `dc48d01` (test), merge commit `8fa447e`.

## Files Created/Modified

- `.planning/phases/21-slim-ci-ci-policy/21-MAIN-RECORD.md` - times, run ids, SHAs, Tim's replies in his own words, and the branch table

## Decisions Made

Both are Tim's, and the record quotes them in full:

- The photo budget gate accepts the photo's own preview as LCP element.
- Both archive tags were pushed, and all 36 branches were deleted.

## Deviations from Plan

**1. The first full suite was red, and its fix went into a separate pull request**
- **Found during:** Task 2, run 52182001518
- **Issue:** Performance Budgets failed with the time inside its budget. The page paints a small WebP preview and the large AVIF of the same photo at the same size, and the gate accepted only the AVIF. Which one counts as LCP element depends on which paints first.
- **Fix:** the plan stopped for Tim. After his yes the gate accepts this photo's own preview too, and the test-count baseline rose to 3,827 (#180).
- **Verification:** the second full run is green. That run doesn't prove the fix itself, see below.

**2. Task 3 has two commits instead of one.** His answer and the full table were committed before the first deletion, so that every SHA was on record.

## Not Observed

- **The first monthly Dependabot pull requests.** They come on the first of a month. This part of success criterion 5 stays open.
- **The Dependabot page.** Tim's look at Insights, Dependency graph, Dependabot is still open. Only that page shows the monthly schedule.
- **Two merges close together.** #178 and #180 came 58 minutes apart. Each got its own run and its own `CI OK`, but the runs didn't overlap, so nothing shows that neither would cancel the other.
- **The new gate accepting a preview in a real run.** The large picture was the LCP element in all five samples of the green run, so it would have passed without #180 too. Only the unit tests in `lib/__tests__/photo-lcp-gate.test.ts` prove the new case.

## Issues Encountered

None in Task 3: no tip had moved, and no branch had an open pull request.

## User Setup Required

One look, no change: on GitHub open Insights, Dependency graph, Dependabot. npm and GitHub Actions should both be listed as monthly, without an error.

## Next Phase Readiness

- 21-VERIFICATION.md can take its evidence for success criteria 3 to 5 from `21-MAIN-RECORD.md`.
- Later phases can use `ci/` branches as before: the `ci/**` trigger is still in `ci.yml`.
- #181 is a draft and takes the remaining planning commits. Tim merges it once the phase is verified.
- Still Tim's to decide: #173, #179, and the two `dependabot/*` branches without a pull request (`production-dependencies-8bc86981af`, `sharp-0.35.0`).

---
*Phase: 21-slim-ci-ci-policy*
*Completed: 2026-12-28*

## Self-Check: PASSED

The record exists, all seven commits are on the branch, #180 is on `main`, and the coverage block has no errors. Every verify command of the three tasks ran again after the deletion with exit 0.
