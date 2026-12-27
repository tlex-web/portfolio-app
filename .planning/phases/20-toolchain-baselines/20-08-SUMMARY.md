---
phase: 20-toolchain-baselines
plan: 08
subsystem: infra
tags: [client-js, budget, lcp, perf-dispatch, ci, home-08, playwright-1.66, perf-03, perf-04, d-02, d-11, d-19, d-20, d-25, d-34, d-36]
status: complete

requires:
  - phase: 20-toolchain-baselines
    provides: "20-07: the client-JS check in the CI build job (report-only) and the photo-baseline artifact of the perf dispatch"
  - phase: 20-toolchain-baselines
    provides: "20-01 to 20-06: the final toolchain and the last client code change of the phase"
provides:
  - "The client-JS base from CI, and the cap Tim set"
  - "The photo page's LCP median on Playwright 1.66 with its image file, and the budget Tim set"
  - "Proof that Home passes the unchanged HOME-08 limits on Playwright 1.66"
affects: [20-09, 20-10, phase-21-slim-ci, phase-22, phase-23, phase-24, phase-25]

actuals:
  tokens: 22823    # chars/4 over this file, the files the tasks name, the client-JS listings and the perf artifacts
  basis: touched
  tasks: 3
  commits: 0       # measured before this SUMMARY's own commit; the plan changes no repo code
plan_head_before: 19d6bb7bfa63cf8dafef9445ed33ff773642b64f
plan_head_after: 19d6bb7bfa63cf8dafef9445ed33ff773642b64f

tech-stack:
  added: []
  patterns: []

key-files:
  created: []
  modified: []

key-decisions:
  - "20-08: Tim set the client-JS base and cap to 1,841,772 B in 24 files, with no allowance line yet (\"A1 and B1\", 2026-12-27); measured by CI run 52037099794 on 19d6bb7"
  - "20-08: Tim set the photo LCP budget to 4,600 ms (\"A1 and B1\", 2026-12-27) for a measured median of 4,160 ms, perf run 52039294942 on the same commit"
  - "20-08: Home passes the unchanged HOME-08 limits on Playwright 1.66 with 3,064 ms and 449,467 B"

requirements-completed: [PERF-03, PERF-04]

coverage:
  - id: D1
    description: "The client-JS base was read from the CI build of the final Phase 20 code"
    requirement: PERF-03
    verification:
      - kind: other
        ref: "20-08-PLAN Task 1 verify 1 and 2: CI run 52037099794 green on 19d6bb7, check-visual-run PASS, client-js: 1841772 bytes in 24 files"
        status: pass
    human_judgment: false
  - id: D2
    description: "The photo page's LCP median was measured in the 1.66 container on the same commit, and Home passed HOME-08"
    requirement: PERF-04
    verification:
      - kind: e2e
        ref: "20-08-PLAN Task 2 verify 1 and 2: perf run 52039294942 green on 19d6bb7, photo-baseline.json with 5 runs, 4160 ms"
        status: pass
    human_judgment: false
  - id: D3
    description: "Tim's client-JS cap and photo LCP budget are recorded with his literal reply, as the lines 20-09 reads"
    requirement: PERF-04
    verification:
      - kind: other
        ref: "20-08-PLAN Task 3 verify: 6 of 6 lines"
        status: pass
    human_judgment: false

duration: 32min
completed: 2026-12-27
---

# Phase 20 Plan 08: Measuring the final toolchain Summary

**On the finished toolchain the build ships 1,841,772 bytes of client JS in 24 files, and the photo page's largest picture appears after 4,160 ms (median of five). Tim set the cap to exactly that size and the LCP budget to 4,600 ms.**

## Figures for 20-09

Budget reply (Tim, 2026-12-27): "A1 and B1"
Client JS base: 1841772 bytes in 24 files
Client JS cap: 1841772 bytes
Per-phase allowance: 4096 bytes
Photo LCP median: 4160 ms
Photo LCP budget: 4600 ms

Tim was asked: "May I commit 1,841,772 bytes in 24 files as the client-JS base, and which options do you choose for the cap (A1 or A2) and the LCP budget (B1, B2 or B3)?" The options he saw:

| Option | Value | Chosen |
|---|---|---|
| A1 (recommended) | Cap 1,841,772 B, same as the base | yes |
| A2 | Cap 1,842,796 B, base plus 1,024 | |
| B1 (recommended) | 4,600 ms | yes |
| B2 | 4,400 ms | |
| B3 | 4,200 ms | |

The 4,096 B are for each of the phases 22 to 25. Tim approved them on 2026-12-26 with "yes to all" (D-20).

## Performance

- **Duration:** 32 min, including the wait for Tim's answer
- **Started:** 2026-12-27T01:18:53Z
- **Completed:** 2026-12-27T01:51:50Z
- **Tasks:** 3
- **Files modified:** 0 (this SUMMARY only)

## Accomplishments

- The client-JS base comes from the CI build of the final Phase 20 code (D-19).
- The photo page's LCP was measured on Playwright 1.66 on the same commit, and Home passed the unchanged HOME-08 limits (D-11, D-25).
- Both budgets are Tim's numbers, quoted with his reply (D-20, D-25).

## Runs

Both ran on `ci/20-08` at `19d6bb7bfa63cf8dafef9445ed33ff773642b64f`.

| Run | What | Result |
|---|---|---|
| [52037099794](https://github.com/tlex-web/portfolio-app/actions/runs/52037099794) | Full CI | success |
| [52039294942](https://github.com/tlex-web/portfolio-app/actions/runs/52039294942) | `visual-baselines.yml`, suite `perf` | success |

The CI run passed 804 Chromium, 712 Firefox and 710 WebKit tests, 140 Visual Regression tests and 2,915 Jest tests. The engine totals equal those of `ci/20-04`.

Two of the three approved dispatches are now used: `visual` 52024456268 (20-03) and `perf` 52039294942. One `perf` is left for 20-09. There is no extra run and no new exception line. The push was the one use of `--report-only` in CI (D-36).

## Client JS

Client JS base candidate: 1841772 bytes in 24 files, CI run 52037099794, commit 19d6bb7bfa63cf8dafef9445ed33ff773642b64f, linux

| Build | Bytes | Files |
|---|---|---|
| CI, Build Application job 160898012193 | 1,841,772 | 24 |
| Local Windows (information only) | 1,841,772 | 24 |
| End of v2.1 | 1,832,008 | 21 |

The job ran on image `ubuntu-26.04`, version 20261214.36.1, with Node v24.24.0. The local build has the same file names and sizes, so the difference is 0 bytes. Against v2.1 the build grew by 9,764 bytes and 3 files.

## Photo LCP and HOME-08

| Page | This run, Playwright 1.66.1 | Run 50537751831, Playwright 1.65.0 |
|---|---|---|
| `/photos/riffelsee-reflection` | 4,160 ms | 4,128 ms |
| Zermatt region (record only) | 1,240 ms | 1,280 ms |
| Saalfelden region (record only) | 2,056 ms | 2,088 ms |
| Home LCP (limit 4,692 ms) | 3,064 ms | 3,112 ms |
| Home JS transfer (limit 468,770 B) | 449,467 B | 437,947 B |
| Commit | `19d6bb7` | `dd5e6eb` |

From `photo-baseline.json`, for 20-09:

| Field | Value |
|---|---|
| photoLcpMs | 4160 |
| samples | 4160, 4164, 4160, 4160, 4164 |
| photoLcpFile | `r004-011-1600.02d567de4f.avif` |
| pages.photo | `/photos/riffelsee-reflection` |
| runs | 5 |
| runId | 52039294942 |
| commit | `19d6bb7bfa63cf8dafef9445ed33ff773642b64f` |
| playwrightVersion | 1.66.1 |
| browserVersion | 161.0.8219.4 |
| containerTag | `mcr.microsoft.com/playwright:v1.66.1-noble` |
| recordedAt | 2026-12-27T01:43:27.072Z |

The five photo samples lie within 4 ms of each other.

## Task Commits

The plan changes no repo code, so tasks 1 and 2 have no commit. Their evidence is the two runs above. Task 3 is this SUMMARY.

## Files Created/Modified

None besides this SUMMARY.

## Verification

| Check | Result |
|---|---|
| Task 1, `origin/main` contained, CI success on the pushed SHA, `check-visual-run.mjs` | pass |
| Task 1, client-JS line in the CI log | `client-js: 1841772 bytes in 24 files` |
| Task 1, local build and report-only check | build done during Task 1; the check was repeated on that build at the end, exit 0 |
| Task 2, one dispatch, success on the same SHA | pass |
| Task 2, photo-baseline artifact | 5 runs, run 52039294942, container 1.66.1 |
| Task 2, `home-baseline.json` unchanged against `origin/main` | pass |
| Task 3, figure lines | 6 of 6 |
| Task 3, cap at least the base, budget at least the median | 1,841,772 = 1,841,772; 4,600 > 4,160 |

`git log HEAD..origin/main` was empty before the push, after CI and again at the end, so there was no merge and no install (D-02).

## Decisions Made

- Client JS: the cap equals the base, with no allowance line yet (Tim, A1).
- Photo page: the LCP budget is 4,600 ms (Tim, B1).

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- **Home ships more JS than in v2.1.** The transfer rose by 11,520 B to 449,467 B, which leaves 19,303 B under the HOME-08 limit; it was 30,823 B. By file, the scripts loaded at the start grew by 9,904 B and the later ones by 1,616 B. Which package caused it was not analysed.
- **The LCP file differs from 20-07's local sample.** That one named `r004-011-1024.9536d78790.webp`, CI named `r004-011-1600.02d567de4f.avif` in all five samples. The cause was not examined. The CI file is the one to commit.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 20-09 can commit both budgets from the lines above, with `allowances` as an empty list (A1), and prove them with the last approved `perf` dispatch.
- With A1, a dependency update that adds one byte of client JS fails CI, and a base reset needs Tim's OK (D-21).
- The feature phases share Home's 19,303 B of room. HOME-08 counts transferred bytes, while the 4,096 B allowance counts raw file bytes, so the two can't be subtracted from each other.

## Self-Check: PASSED

Both runs exist on the pushed commit, that commit is in the branch history, and the coverage block classifies without errors.

---
*Phase: 20-toolchain-baselines*
*Completed: 2026-12-27*
