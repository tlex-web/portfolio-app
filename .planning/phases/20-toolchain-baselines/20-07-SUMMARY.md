---
phase: 20-toolchain-baselines
plan: 07
subsystem: infra
tags: [client-js, budget, ci, build-job, lcp, perf-dispatch, selftest, perf-03, perf-04, d-16, d-17, d-18, d-23, d-26, d-36]
status: complete

requires:
  - phase: 20-toolchain-baselines
    provides: "20-06: the last client code change of the phase, so the final state can be measured"
provides:
  - "scripts/ci/check-client-js.mjs and npm run budget:client-js: the raw .js byte sum of a build, checked against a base plus allowance lines"
  - "The step Check client JS budget (PERF-03) in the CI build job, report-only until 20-09"
  - "The artifact photo-baseline of the perf dispatch, with the photo page's LCP file and the run id"
affects: [20-08, 20-09, 20-10, phase-21-slim-ci]

actuals:
  tokens: 45736    # chars/4 over the diff, the files and ranges the tasks read, and the selftest and lint output
  basis: touched
  tasks: 2
  commits: 2       # measured before this SUMMARY's own commit
plan_head_before: 5c035a0d27dcf1952e508a569b287ec654698ec8
plan_head_after: 3cd8139dad36772444c1f34870a01e60ffcc7e05

tech-stack:
  added: []
  patterns:
    - "Chunk folders for selftest cases are built in temporary roots, because committed .js fixtures change size with the checkout's line endings"

key-files:
  created:
    - scripts/ci/check-client-js.mjs
  modified:
    - scripts/guards/selftest.mjs
    - scripts/README.md
    - package.json
    - .github/workflows/ci.yml
    - .github/workflows/visual-baselines.yml
    - e2e/perf/photo-baseline.spec.ts

key-decisions:
  - "20-07: client JS is measured by scripts/ci/check-client-js.mjs (npm run budget:client-js), the 19-01 raw byte sum; the CI build job runs it with --report-only until 20-09 commits the budget (D-36)"
  - "20-07: --report-only excuses only an overage or a budget file that does not exist; a missing or empty chunks folder and an invalid budget exit 2 with it too"

requirements-completed: [PERF-03, PERF-04]

coverage:
  - id: D1
    description: "npm run budget:client-js measures a build with the 19-01 method and fails over the cap, naming the overage in bytes"
    requirement: PERF-03
    verification:
      - kind: unit
        ref: "scripts/guards/selftest.mjs, 17 cases named client-js: (302 of 302 selftest cases pass)"
        status: pass
      - kind: other
        ref: "20-07-PLAN Task 1 verify 2 and 3: the first line equals the 19-01 command's figure on a fresh build; missing input exits 2"
        status: pass
    human_judgment: false
  - id: D2
    description: "The CI build job runs the check in report-only mode between the build and the artifact upload"
    requirement: PERF-03
    verification:
      - kind: other
        ref: "20-07-PLAN Task 2 verify 1 and 2: guard:ci, guard:parity, lint and type-check pass; the step is in its place"
        status: pass
    human_judgment: false
  - id: D3
    description: "The perf dispatch uploads photo-baseline.json, which names the photo page's LCP file and the run"
    requirement: PERF-04
    verification:
      - kind: e2e
        ref: "e2e/perf/photo-baseline.spec.ts, project perf, one local sample: photoLcpFile r004-011-1024.9536d78790.webp, runId local"
        status: pass
      - kind: other
        ref: "20-07-PLAN Task 2 verify 3: the upload step and its path are in the committed workflow"
        status: pass
    human_judgment: false

duration: 9min
completed: 2026-12-27
---

# Phase 20 Plan 07: Measuring tools for client JS and photo LCP Summary

**A tested script now measures client JS with the method behind the v2.1 figures and can fail a build over a cap. CI's build job runs it in report-only mode, and the perf dispatch delivers the photo page's LCP with its image file and run id.**

## Performance

- **Duration:** 9 min
- **Started:** 2026-12-27T01:09:11Z
- **Completed:** 2026-12-27T01:18:00Z
- **Tasks:** 2
- **Files modified:** 7

## Accomplishments

- `npm run budget:client-js` measures a build with the 19-01 method and fails over the cap, naming the overage in bytes (D-16, D-17).
- The CI build job runs the check in report-only mode between the build and the artifact upload (D-18, D-36).
- The perf dispatch uploads `photo-baseline.json`, which names the photo page's LCP file and the run (D-26).

No budget file is committed. The base, the cap and the LCP budget wait for Tim's answer in 20-08 (D-20, D-25).

## What the check prints

On a fresh Windows build at 20-07's code (information only, D-19):

```
client-js: 1841772 bytes in 24 files
files, largest first (gzip is information only):
    977973 bytes   263425 gzip  2ars1zeqrxmqz.js
    ... 23 more
no budget applies yet: scripts/ci/client-js-budget.json does not exist (--report-only)
```

With a budget, the last part is the base with its commit and the change in file count, one line per allowance, the cap, and then `OK N bytes left under the cap` or `FAIL N bytes over the cap`. These lines and `ERROR` go to stdout; only the usage text for a wrong argument goes to stderr.

| Exit | When |
|---|---|
| 0 | Within the cap; with `--report-only` also over the cap or without a budget file |
| 1 | Over the cap |
| 2 | Missing or empty chunks folder, or an invalid budget (both also with `--report-only`); no budget file; wrong argument |

## Task Commits

1. **Task 1: check-client-js.mjs with its selftest cases and npm script** - `f754fbb` (feat)
2. **Task 2: the CI step in report-only mode, and the photo LCP recording** - `3cd8139` (ci)

## Files Created/Modified

- `scripts/ci/check-client-js.mjs` - the measurement and the cap check, with the pure exports `walk` and `evaluate`
- `scripts/guards/selftest.mjs` - 17 cases named `client-js:`
- `scripts/README.md` - an entry under "Other guards"
- `package.json` - the script `budget:client-js`; `lint` is unchanged
- `.github/workflows/ci.yml` - the step `Check client JS budget (PERF-03)`
- `.github/workflows/visual-baselines.yml` - the step "Upload photo LCP baseline"
- `e2e/perf/photo-baseline.spec.ts` - `photoLcpFile` and `runId`; page, profile, number of runs and assertions unchanged

## Verification

| Check | Result |
|---|---|
| Task 1, selftest | 302 of 302 cases, 17 of them `client-js:` |
| Task 1, fresh build against the 19-01 command | equal: 1,841,772 bytes in 24 files |
| Task 1, missing folder and missing budget | exit 2 and 2 |
| Task 1, ESLint and tracked file | pass |
| Task 2, guard:ci, guard:parity, lint, type-check | pass |
| Task 2, step order in the build job | 555, 1006, 1066, 1109: ascending |
| Task 2, upload step in the commit | found |
| Task 2, photo spec with one local sample | `/photos/riffelsee-reflection`, `r004-011-1024.9536d78790.webp`, run local |

Before the script existed the selftest stopped at the missing import. To see each case fail on its own, it also ran once against an empty stub, which was not committed: all 17 failed and the 285 older cases passed.

The CI step and the new artifact have not run on GitHub yet. This plan pushes nothing; 20-08 runs both for the first time.

## Decisions Made

- `--report-only` excuses only two states: over the cap, and no budget file. An invalid budget exits 2 with it as well, because the plan's behaviour list gives no exception for it.
- `evaluate` also returns the sorted listing, so the order is tested without a file system.
- The check validates `base.files` and `perPhaseAllowanceBytes` as well as the byte counts it adds up.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 20-08 can push and measure. The base is the line `client-js: N bytes in M files` in the Build Application log, and the perf artifact is `photo-baseline`.
- The local figure is 9,764 bytes and 3 files above Phase 19's 1,832,008 bytes in 21 files. The dependency updates since then are the likely cause: 20-RESEARCH (Pitfall 1) had already found 8,645 bytes of it, in the same 24 files, before the `main` merge.
- For 20-09: the budget file needs whole numbers in `base.bytes`, `base.files`, `perPhaseAllowanceBytes` and every `allowances[].bytes`, and `allowances` must be a list, empty if there are no lines.

## Self-Check: PASSED

The created file and both commits exist, and the coverage block classifies without errors.

---
*Phase: 20-toolchain-baselines*
*Completed: 2026-12-27*
