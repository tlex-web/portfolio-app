---
phase: 21-slim-ci-ci-policy
plan: 13
subsystem: infra
tags: [github-actions, ci, pull-request, timing, codeql, test-count, ci-01, ci-02, ci-04, d-08, d-42, d-47, d-49]
status: complete

requires:
  - phase: 21-slim-ci-ci-policy
    provides: "21-02: Tim's permission for ci/21 branches, the phase branch with its pull request, and re-runs"
  - phase: 21-slim-ci-ci-policy
    provides: "21-10 to 21-12: the proven slim ci.yml, the audit gate and the monthly Dependabot file"
provides:
  - "Draft pull request #178 to main with every check green"
  - "Three timed runs of the slim pipeline on the pull request, all inside 420 s and 720 job-seconds"
  - "The test-count baseline at 3,818, the figure CI counts"
affects: [21-14, phase-22, phase-23, phase-24, phase-25]

actuals:
  tokens: 42000    # chars/4, estimated: the files the tasks read and the command output; the diff is three lines
  basis: touched
  tasks: 3
  commits: 1       # measured before this SUMMARY's own commit
plan_head_before: ad2072081e1bccd733efc3d5560b9c53f90a0d84
plan_head_after: a75601311f65cff9f9a49134751b1169db88c86f

tech-stack:
  added: []
  patterns: []

key-files:
  created: []
  modified:
    - scripts/guards/test-count.baseline.json

key-decisions: []

requirements-completed: [CI-01, CI-02, CI-04]

coverage:
  - id: D1
    description: "The committed test-count baseline is 3,818, and CI's own count line shows the same total"
    requirement: CI-04
    verification:
      - kind: other
        ref: "21-13-PLAN Task 1 verify 3: Unit Tests log of run 52162978979, exit 0"
        status: pass
    human_judgment: false
  - id: D2
    description: "The finished code on top of the current main ran green by push before the pull request opened"
    requirement: CI-02
    verification:
      - kind: e2e
        ref: "21-13-PLAN Task 1 verify 1: run 52162978979 on a756013, exit 0"
        status: pass
    human_judgment: false
  - id: D3
    description: "One draft pull request to main with all seven CI jobs, CodeQL and the Vercel preview green"
    requirement: CI-02
    verification:
      - kind: other
        ref: "21-13-PLAN Task 2 verify 1 to 3 on #178, exit 0 each"
        status: pass
    human_judgment: false
  - id: D4
    description: "Three runs of the pull request's CI, each inside 420 s and 720 job-seconds"
    requirement: CI-01
    verification:
      - kind: e2e
        ref: "21-13-PLAN Task 3 verify: run 52163442162, attempts 1 to 3, exit 0"
        status: pass
    human_judgment: false

duration: 18min
completed: 2026-12-27
---

# Phase 21 Plan 13: The Pull Request and Its Timed Runs Summary

**The finished phase waits in draft pull request #178 with every check green. Its CI reached `CI OK` in 202, 203 and 210 seconds, where the old pipeline took 1,214.**

Pull request: #178 (draft, to `main`, head `a75601311f65cff9f9a49134751b1169db88c86f`)

CodeQL on the pull request: 0 open (none), not judged: none

Timed runs: run 52163442162, 1: 202 s and 418 job-seconds, 2: 203 s and 409 job-seconds, 3: 210 s and 396 job-seconds

## Performance

- **Duration:** 18 min, most of it waiting for CI
- **Started:** 2026-12-27T19:52:47Z
- **Completed:** 2026-12-27T20:10:54Z
- **Tasks:** 3 of 3
- **Files modified:** 1

## Accomplishments

- The test-count baseline rose from 3,802 to 3,818 (2,941 Jest and 877 e2e). The 16 Jest tests this phase added can no longer vanish unnoticed.
- The final code ran green by push on `ci/21-final`, with `main` at no commit that this branch lacks.
- Draft pull request #178 is open. Dependency Review and the title step passed on their first run on GitHub.
- All three timed runs are inside both limits, so the smoke run keeps its three widths (D-03).

## The Timed Runs

These are all attempts of the pull request's CI that ran, one after the other on the same commit. None was red or flaky, so none was replaced.

| Attempt | Start (UTC) | Wall time to the end of `CI OK` | Job-seconds | Slowest job |
|---------|-------------|---------------------------------|-------------|-------------|
| 1 | 19:59:24 | 202 s | 418 | Lint and Type Check, 164 s |
| 2 | 20:03:16 | 203 s | 409 | Build and Smoke, 171 s |
| 3 | 20:06:52 | 210 s | 396 | Build and Smoke, 176 s |
| Limit | | 420 s | 720 | |
| Old pipeline, run 52109078791 | | 1,214 s | 3,560 | |

Build and Smoke ran in every attempt, with 25 smoke tests passed and 1,841,772 B of client JS in 24 files.

| Job | 1 | 2 | 3 |
|-----|---|---|---|
| Classify changes | 9 s | 6 s | 7 s |
| Dependency Review | 10 s | 10 s | 7 s |
| Lint and Type Check | 164 s | 115 s | 128 s |
| Unit Tests | 70 s | 90 s | 64 s |
| Build and Smoke | 153 s | 171 s | 176 s |
| Security Audit | 8 s | 13 s | 11 s |
| CI OK | 4 s | 4 s | 3 s |

## The Push Proof

Run 52162978979 on `ci/21-final`, SHA `a75601311f65cff9f9a49134751b1169db88c86f`: six jobs `success`, Dependency Review skipped as on every push, 191 s to `CI OK`, 372 job-seconds.

It was the first run of the audit gate on GitHub. Its last line: `OK no high or critical advisory in production; excepted 0, below high 0, development only 0`

## The Checks on #178

| Check | Result |
|-------|--------|
| The seven jobs of `ci.yml` | pass, in all three attempts |
| CodeQL, Analyze (actions), Analyze (javascript-typescript) | pass, "No new alerts in code changed by this pull request" |
| Vercel (preview) and Vercel Preview Comments | pass |
| Dependency Review of the push run | skipped, because it only runs on pull requests |

**CodeQL:** GitHub analysed the last commit and reported 0 results. The pull request changes the line of each of the 11 alerts open on `main`, so none is left without a judgement. Whether they close is still decided on `main` (21-14).

## Task Commits

1. **Task 1: The finished phase on top of main, proven once more by a push** - `a756013` (test)
2. **Task 2: One draft pull request with every check green** - no commit; no check needed a fix
3. **Task 3: Three timed runs** - no commit; no run was over a limit

## Verification Results

| Check | Result |
|-------|--------|
| Task 1, 1: push run | `ci/21-final 52162978979 success a756013...`, exit 0 |
| Task 1, 2: Jest and guard | `jest 2941 + e2e 877 = 3818 (baseline 3818)`, `jest exit 0, count guard exit 0` |
| Task 1, 3: CI's count line | `CI: test-count: jest 2941 + e2e 877 = 3818 (baseline 3818) \| committed baseline: 3818`, exit 0 |
| Task 1: total before the raise | 3,818 in the log of run 52159091823 on `ci/21-slim`, the same as here |
| Task 1: `npm run lint`, `npm run type-check` on the final tip | exit 0 each, selftest 441/441 |
| Task 2, 1: checks | `178 true Phase 21: Slim CI and CI policy`, 18 pass, 1 skipping, exit 0 |
| Task 2, 2: CodeQL | `open in the changed lines: none`, exit 0 |
| Task 2, 3: same code on origin | exit 0 |
| Task 2: attribution lines or skip markers in `origin/main..HEAD` | none |
| Task 3: timed runs | `3 attempts inside both limits`, exit 0 |
| `e2e/audit.spec.ts`, `full-suite.yml`, `visual-baselines.yml`, `STATE.md`, `ROADMAP.md` | unchanged by this plan |

## Decisions Made

None - followed the plan as specified.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None.

## Next Phase Readiness

- **Two runs report on one commit.** `ci/21-final` and the pull request have the same SHA, so #178 lists each job twice, and `CI OK` from the push run was green before the pull request's own run had finished. If a fix is proven on `ci/21-final-b`, read the run with the event `pull_request` as well.
- **21-14:** `ci/21-final` belongs on the deletion list. Its tip is a commit of the phase branch, so the merge puts it on `main`.
- **Not proven until the merge:** Vercel's hold, the 11 CodeQL alerts closing on `main`, GitHub's reading of `dependabot.yml`, and a full-suite run started by hand on `main`. The pull request says so.
- This SUMMARY was written after the timed runs, so it is not part of the measured commit. It has to be pushed to the phase branch before the merge.
- `requirements-completed` copies the plan's field. CI-02 still needs the Vercel hold and CI-04 the first full run on `main`. `REQUIREMENTS.md` is untouched.

## Next Steps for Tim

1. **First the code review of the pull request's diff**, which has not run yet: `/gsd-code-review 21`. It has to come before the merge, because a merge releases to production.
2. **Then, once its findings are fixed and the checks are green again, please merge #178 with a merge commit:** Ready for review, then Create a merge commit. Merge nothing else until the phase is closed.

## Self-Check: PASSED

- `a756013` is an ancestor of `HEAD`, changes only the baseline file and deletes nothing.
- #178 is a draft, open, without auto-merge.
- Known stubs: none.
