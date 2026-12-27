---
phase: 20-toolchain-baselines
plan: 09
subsystem: infra
tags: [client-js, budget, lcp, perf-dispatch, ci, build-job, home-08, perf-03, perf-04, d-18, d-20, d-21, d-22, d-24, d-25, d-34, d-36]
status: complete

requires:
  - phase: 20-toolchain-baselines
    provides: "20-07: check-client-js.mjs, its CI step in report-only mode, and the photo-baseline artifact"
  - phase: 20-toolchain-baselines
    provides: "20-08: the measured figures and Tim's budgets (\"A1 and B1\")"
provides:
  - "scripts/ci/client-js-budget.json: base and cap 1,841,772 B, 4,096 B per feature phase; over the cap the CI build job fails"
  - "e2e/perf/photo-baseline.json: the photo page's 4,600 ms LCP budget, asserted by the perf suite"
  - "Both budgets with their rules as Key Decisions in PROJECT.md"
affects: [20-10, phase-21-slim-ci, phase-22, phase-23, phase-24, phase-25]

actuals:
  tokens: 23655    # chars/4 over the diff, the files and ranges the tasks read, and the verification output
  basis: touched
  tasks: 3
  commits: 2       # measured before this SUMMARY's own commit
plan_head_before: 28e6cdddf036814e82b1e9b06335df3f1e55f886
plan_head_after: 01eb5e5437004f5c84e046025ce9330ab4993c74

tech-stack:
  added: []
  patterns:
    - "A budget is a committed JSON file with the measurement behind it; the check reads it and asserts after the evidence is written"

key-files:
  created:
    - scripts/ci/client-js-budget.json
    - e2e/perf/photo-baseline.json
  modified:
    - e2e/perf/photo-baseline.spec.ts
    - .github/workflows/ci.yml
    - .planning/PROJECT.md
    - .planning/STATE.md

key-decisions:
  - "20-09: the client-JS cap (1,841,772 B) is enforced in the CI build job without --report-only; CI run 52041122086 on 9272e16 is exactly at the cap"
  - "20-09: the photo LCP budget (4,600 ms) is a gate of the on-demand perf suite; perf run 52043158294 on the same commit passed with 4,168 ms"
  - "20-09: all three approved dispatches of the phase are used (visual 52024456268, perf 52039294942 and 52043158294); a further one needs a new question to Tim"

requirements-completed: [PERF-03, PERF-04]

coverage:
  - id: D1
    description: "A build over the committed client-JS cap fails the CI build job"
    requirement: PERF-03
    verification:
      - kind: other
        ref: "20-09-PLAN Task 1 verify 1, 2 and 4: figures equal Tim's, a real build against a base of 1 exits 1, the committed step has no trial flag"
        status: pass
      - kind: other
        ref: "20-09-PLAN Task 2 verify 1 and 2: CI run 52041122086 green on 9272e16, OK 0 bytes left under the cap"
        status: pass
    human_judgment: false
  - id: D2
    description: "The perf suite fails when the photo page's median LCP is over 4,600 ms"
    requirement: PERF-04
    verification:
      - kind: e2e
        ref: "20-09-PLAN Task 1 verify 3: with the budget at 1 the spec fails with the PERF-04 message"
        status: pass
      - kind: e2e
        ref: "e2e/perf/photo-baseline.spec.ts, perf run 52043158294 on 9272e16: 4168 ms, 2 passed"
        status: pass
    human_judgment: false
  - id: D3
    description: "PROJECT.md holds both budgets with their origin and rules, and their debt entries are closed"
    verification:
      - kind: other
        ref: "20-09-PLAN Task 3 verify 1 and 2"
        status: pass
    human_judgment: false

duration: 28min
completed: 2026-12-27
---

# Phase 20 Plan 09: Enforcing both budgets Summary

**CI now fails a build with more than 1,841,772 bytes of client JS, and the on-demand perf suite fails when the photo page's median LCP is over 4,600 ms. Both gates passed on GitHub on the same commit.**

## Performance

- **Duration:** 28 min
- **Started:** 2026-12-27T01:52:53Z
- **Completed:** 2026-12-27T02:21:17Z
- **Tasks:** 3
- **Files modified:** 6

## Accomplishments

- A build over the committed client-JS cap fails the CI build job, and with it `CI OK` (D-18, D-20, D-36).
- The perf suite fails when the photo page's median LCP is over Tim's budget. The two region pages stay record-only (D-24).
- PROJECT.md holds both budgets with their origin and the rules for changing them, and their debt entries are closed (D-21, D-22).

## Runs

Both ran on `ci/20-09` at `9272e16a1ccf65127213529563e9372896c85d8a`.

| Run | What | Result |
|---|---|---|
| [52041122086](https://github.com/tlex-web/portfolio-app/actions/runs/52041122086) | Full CI | success |
| [52043158294](https://github.com/tlex-web/portfolio-app/actions/runs/52043158294) | `visual-baselines.yml`, suite `perf` | success |

Client JS on ci/20-09: 1841772 bytes, cap 1841772 bytes, run 52041122086

The CI run passed 804 Chromium, 712 Firefox and 710 WebKit tests, 140 Visual Regression tests and 2,915 Jest tests, the same totals as `ci/20-08`. The client-JS sum equals the base to the byte.

All three approved dispatches are now used: `visual` 52024456268 (20-03), `perf` 52039294942 (20-08) and `perf` 52043158294 (this plan). There was no failed or extra run, so there is no new exception line.

## The two perf runs

| | First (20-08) | Second (this plan) | Limit |
|---|---|---|---|
| Run | 52039294942 | 52043158294 | |
| Commit | `19d6bb7` | `9272e16` | |
| Photo LCP, median | 4,160 ms | 4,168 ms | 4,600 ms |
| Photo LCP, samples | 4160, 4164, 4160, 4160, 4164 | 4184, 4168, 4168, 4164, 4172 | |
| Photo LCP file | `r004-011-1600.02d567de4f.avif` | `r004-011-1600.02d567de4f.avif` | |
| Zermatt region | 1,240 ms | 1,240 ms | record only |
| Saalfelden region | 2,056 ms | 2,060 ms | record only |
| Home LCP (HOME-08) | 3,064 ms | 3,080 ms | 4,692 ms |
| Home JS transfer (HOME-08) | 449,467 B | 449,467 B | 468,770 B |

## Proof that the gates can fail

- **Client JS:** a real build checked against a base of 1 byte printed `FAIL 1841771 bytes over the cap` and exited 1.
- **Photo LCP:** with the budget set to 1 in the working copy, the spec failed with `Error: PERF-04: median photo LCP 4184 ms must be <= the budget of 1 ms`. The file was restored afterwards.

Both were local proofs. No run on GitHub has failed on either gate.

## Task Commits

1. **Task 1: both budgets, the LCP gate, the CI step without its trial flag** - `9272e16` (ci)
2. **Task 2: full CI and the second perf dispatch** - no commit; the evidence is the two runs above
3. **Task 3: PROJECT.md and STATE.md** - `01eb5e5` (docs)

## Files Created/Modified

- `scripts/ci/client-js-budget.json` - base, per-phase amount and an empty allowance list
- `e2e/perf/photo-baseline.json` - the LCP budget and the measurement behind it
- `e2e/perf/photo-baseline.spec.ts` - the PERF-04 gate at the end of the test, a new title and header comment
- `.github/workflows/ci.yml` - the client-JS step without `--report-only`, with the rules for raising the cap
- `.planning/PROJECT.md` - two Key Decisions rows; two closed debt entries removed
- `.planning/STATE.md` - the closed client-JS bullet removed

## Verification

| Check | Result |
|---|---|
| Task 1, both files against 20-08's figure lines | 7 of 7 true |
| Task 1, a real build over the cap | exit 1 |
| Task 1, photo spec with a budget of 1 | exit 1 with the PERF-04 message |
| Task 1, committed step without the trial flag | pass |
| Task 1, 2 perf tests listed, lint, type-check | pass |
| Task 2, CI success on the pushed SHA, `check-visual-run.mjs` | pass |
| Task 2, client-JS lines in the CI log | `OK 0 bytes left under the cap` |
| Task 2, one dispatch, success on the same SHA | pass |
| Task 3, table rows with both numbers | pass |
| Task 3, closed entries gone | pass |

Before the dispatch, both perf tests also passed locally with one sample each and the committed budgets: photo 4,184 ms, Home 2,912 ms and 449,467 B.

`git log HEAD..origin/main` was empty before the push and before the dispatch.

## Decisions Made

None beyond Tim's figures from 20-08, which were committed unchanged.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 20-10 can close the phase. The newest proven code commit is `9272e16` on `ci/20-09`; later commits touch only `.planning`.
- No approved dispatch is left. Another one needs a new question to Tim (D-34).
- There is no room under the client-JS cap: one more byte fails CI. A Dependabot merge that grows the bundle needs a base reset with Tim's OK (D-21), and a feature phase commits its allowance line first (D-20).
- Phase 21 moves the client-JS step into the slim build job and the photo gate into the full suite.

## Self-Check: PASSED

Both budget files and both commits exist, and the coverage block classifies without errors.

---
*Phase: 20-toolchain-baselines*
*Completed: 2026-12-27*
