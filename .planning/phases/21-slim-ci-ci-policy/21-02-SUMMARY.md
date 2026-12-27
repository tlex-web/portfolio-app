---
phase: 21-slim-ci-ci-policy
plan: 02
subsystem: ci-policy
status: complete
tags: [ci, policy, approval, dependabot, audit]

requires: []
provides:
  - "The policy values 21-11 and 21-12 read: exception days, dependency-review severity, Dependabot cooldown, Actions cadence"
  - "The push permission 21-04, 21-10, 21-13 and 21-14 read"
affects: [21-04, 21-09, 21-10, 21-11, 21-12, 21-13, 21-14]

tech-stack:
  added: []
  patterns: []

key-files:
  created: []
  modified: []

key-decisions:
  - "Tim answered all five questions on 2026-12-27 with \"yes, all recommended\": 1A, 2A, 3A, 4A and 5A"

requirements-completed: [CI-06, CI-07]

coverage:
  - id: D1
    description: "Tim's literal reply and the five lines derived from it"
    verification:
      - kind: other
        ref: "the plan's verify command: 6 of 6 lines"
        status: pass
    human_judgment: false

duration: checkpoint only, no execution time measured
completed: 2026-12-27
---

# Phase 21 Plan 02: Tim's Policy Values and Push Permission Summary

**Tim settled all five points with one reply. The values below are his, and later plans read them from here.**

Answers (Tim, 2026-12-27): "yes, all recommended"

Advisory exceptions: 30 days at most

Dependency review severity: moderate

Dependabot cooldown: 7 days

Actions cadence: monthly

Pushes: ci/21 branches yes; phase branch and pull requests yes; re-runs yes

## What He Was Asked

The five questions were put to him in chat with a table each and the recommendation marked. Two later messages repeated the open question and listed the recommendations as 1A, 2A, 3A, 4A and 5A. The last one closed with: "May I push new `ci/21-*` branches, push the phase branch and open its pull requests, and re-run that pull request's CI, and what are your answers to questions 1 to 4?" His whole reply is the quote above.

| Question | Recommended option he took |
|----------|----------------------------|
| 1. Advisory in a production package without a fix | 1A: an exception list in the repo, each entry for at most 30 days, with a reason and his OK; it expires by itself. An override is always tried first |
| 2. Severity of the dependency review | 2A: keep moderate |
| 3. Dependabot cooldown | 3A: 7 days; security updates are never delayed |
| 4. Cadence of the GitHub Actions updates | 4A: monthly, in one group, on the same day as npm |
| 5. Pushes | 5A: all three groups a, b and c |

CI-07 and success criterion 5 already say monthly, so neither has to be reworded to weekly.

## What the Permission Covers

- **a. New `ci/21-*` branches:** plain pushes. One throwaway branch also starts "Full suite" and "Update visual baselines" once each, a second one holds a smoke test that fails on purpose. A retry or a fix goes to a new branch with the next letter and starts the same runs again.
- **b. The phase branch and its pull requests:** push `gsd/phase-21-slim-ci-ci-policy`, open its draft pull request, push later commits of this phase to it, and after his merge open one closing pull request with `.planning/` files only.
- **c. Re-runs of that pull request's CI:** two for the three timed runs, one more after each runner fault or flake, and two more if a fix has to be timed again.

**Not covered, as the question said:** force pushes, pushes to `main`, PNG commits, merging, re-running anything on `main`, starting the full suite on `main`, deleting branches. Dismissing an alert, a new budget base and each entry of the exception list were not part of the question either. Each needs its own answer.

## Task Commits

The plan has one task, a decision checkpoint. It changes no file besides this one and started nothing.

## Deviations from Plan

The orchestrator wrote this file itself instead of handing the reply to an executor, because the plan says that an agent's message is never Tim's reply. The plans that don't need his answers (21-01, 21-03, 21-05 and 21-06) ran or started in the meantime, as the plan allows.

## Next Phase Readiness

- 21-04 may push. 21-09 to 21-14 have their values and wait only for their predecessors.
- 21-14 still stops for a re-run on `main`, for starting the full suite there and for deleting the `ci/*` branches.

## Self-Check: PASSED
