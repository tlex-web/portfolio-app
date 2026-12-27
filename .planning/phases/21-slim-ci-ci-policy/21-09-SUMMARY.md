---
phase: 21-slim-ci-ci-policy
plan: 09
subsystem: infra
tags: [github-actions, ci, smoke, ci-ok, selftest, client-js, release, ci-01, ci-02, ci-03, d-05, d-09, d-10, d-11, d-12, d-14, d-15, d-45, d-50]
status: complete

requires:
  - phase: 21-slim-ci-ci-policy
    provides: "21-04: the green full suite and baseline workflow, which the cut requires"
  - phase: 21-slim-ci-ci-policy
    provides: "21-05 and 21-06: the smoke project, PW_PREBUILT and the 25 pinned smoke tests"
  - phase: 21-slim-ci-ci-policy
    provides: "21-07: the guard rules for triggers and concurrency; 21-08: the changed 404 test"
provides:
  - "ci.yml with seven jobs: changes, lint-and-typecheck, unit-tests, build-and-smoke, dependency-review, security-audit, ci-ok"
  - "ci-ok.jq over the new job set, with no new accepted skip"
  - "gateWiringProblems and two smoke-step cases: lint fails when the smoke step no longer counts"
  - "Run id and SHA of the last green run of the old pipeline"
  - "The README part 'When a release is stuck'"
affects: [21-10, 21-11, 21-12, 21-13, 21-14, phase-22, phase-23, phase-24, phase-25]

actuals:
  tokens: 56000    # chars/4; the diff is counted (44,910 chars), the files read and the command output are estimated
  basis: touched
  tasks: 3
  commits: 2       # measured before this SUMMARY's own commit
plan_head_before: 1118af75406c9beb7eb4e26a343946113f19f442
plan_head_after: 8712cdcd8c7d01906ba2b0861a6ef92271bac80a

tech-stack:
  added: []
  patterns:
    - "A gate object (step name, exact run line, afterBuild, npm script) describes a ci.yml step that must count; both gates share one list of weakened copies"

key-files:
  created: []
  modified:
    - .github/workflows/ci.yml
    - scripts/ci/ci-ok.jq
    - scripts/ci/classify-changes.mjs
    - scripts/guards/selftest.mjs
    - scripts/README.md
    - .github/copilot-instructions.md
    - .planning/codebase/STACK.md
    - .planning/WINDOWS.md

key-decisions: []

requirements-completed: [CI-01, CI-02, CI-03]

coverage:
  - id: D1
    description: "The old pipeline ran green on the code right before the cut: 804, 712 and 710 tests and Visual Regression"
    requirement: CI-03
    verification:
      - kind: e2e
        ref: "21-09-PLAN Task 1 verify: run 52154761687 on 1118af7, exit 0"
        status: pass
    human_judgment: false
  - id: D2
    description: "ci.yml has the seven jobs of D-09, and build-and-smoke installs, builds, checks the client JS and runs the smoke suite in this order"
    requirement: CI-01
    verification:
      - kind: other
        ref: "21-09-PLAN Task 2 verify 1: pipeline shape OK"
        status: pass
      - kind: e2e
        ref: "21-09-PLAN Task 2 verify 4, local rehearsal: build 0, budget 0, smoke 0, 25 passed"
        status: pass
    human_judgment: false
  - id: D3
    description: "The slim pipeline runs green on GitHub, in the container, within the time limits of CI-01"
    requirement: CI-01
    verification: []
    human_judgment: true
    rationale: "The new ci.yml has not run on GitHub yet. 21-10 is its first run."
  - id: D4
    description: "ci-ok.jq names the four heavy jobs and accepts no skip it did not accept before, in any job order"
    requirement: CI-01
    verification:
      - kind: unit
        ref: "scripts/guards/selftest.mjs --only ci-ok.jq: (14 of 14)"
        status: pass
      - kind: other
        ref: "old and new verdict compared over 24,576 combinations of event, results and docs_only: 0 differences"
        status: pass
    human_judgment: false
  - id: D5
    description: "Lint fails when the smoke step is lost, skipped, ignored, piped, without its flaky flag, before the build or outside ci-ok.needs"
    requirement: CI-03
    verification:
      - kind: unit
        ref: "scripts/guards/selftest.mjs#smoke-step: a lost or weakened smoke step is reported (CI-03)"
        status: pass
      - kind: other
        ref: "21-09-PLAN Task 2 verify 3: weakenings nobody noticed: none"
        status: pass
    human_judgment: false
  - id: D6
    description: "The three documents describe the new pipeline, and the README says how to free a stuck release and who may do it"
    requirement: CI-02
    verification:
      - kind: other
        ref: "21-09-PLAN Task 3 verify 1: docs OK"
        status: pass
    human_judgment: false

duration: 31min
completed: 2026-12-27
---

# Phase 21 Plan 09: The Cut Summary

**`ci.yml` now runs lint, type-check, unit tests, the security audit and one build with the client-JS check and the 25 Chromium smoke tests. The old pipeline was green on the code right before that. The new pipeline has only run as a local rehearsal so far; 21-10 is its first run on GitHub.**

Last green run of the old pipeline: run 52154761687, 1118af75406c9beb7eb4e26a343946113f19f442

## Performance

- **Duration:** 31 min, 24 of them the old CI run, during which the cut was prepared
- **Started:** 2026-12-27T18:46:42Z
- **Completed:** 2026-12-27T19:17Z
- **Tasks:** 3 of 3
- **Files:** 7 changed, none new, plus the ledger row in `.planning/WINDOWS.md`

## Accomplishments

- The old CI judged everything of this phase once more, in three engines and against the baselines, and was green on the first attempt.
- `build-and-smoke` replaces `build`, `e2e-tests` and `visual-regression`. It needs only `changes`, builds the app once and uploads the Playwright report only when it fails.
- `ci-ok.jq` lists four heavy jobs instead of six. Its clauses are the same.
- The selftest watches the smoke step like the client-JS step, and `needsOf` throws on a job id it doesn't know.
- `scripts/README.md` has the part "When a release is stuck", with who may re-run on `main` or use Force Promote.

## The Last Run of the Old Pipeline

One plain push of `1118af7` to the new branch `ci/21-precut` started run 52154761687 (attempt 1, 18:47:02Z to 19:10:59Z).

| Job | Result | Details |
|-----|--------|---------|
| Classify changes | success | |
| Lint and Type Check | success | selftest 406/406 |
| Unit Tests | success | Jest 2,941; ratchet 3,818 against 3,802 |
| E2E Tests (chromium) | success | 804 passed, 15.6 min |
| E2E Tests (firefox) | success | 712 passed, 15.7 min |
| E2E Tests (webkit) | success | 710 passed, 22.4 min |
| Visual Regression | success | `PASS .../runs/52154761687/job/161273881858` |
| Build Application | success | client JS 1,841,772 B in 24 files, 0 B left |
| Security Audit | success | |
| Dependency Review | skipped | runs on pull requests only |
| CI OK | success | |

None failed, flaked or was skipped in the three E2E legs. The changed 404 test of 21-08 is in all three listings, so this was its first green run in Firefox and in the current WebKit. Row 8 of `.planning/WINDOWS.md` is closed.

## Task Commits

1. **Task 1: The old pipeline one last time** - no commit; it needed no fix
2. **Task 2: The cut, in one commit** - `1a48f38` (ci)
3. **Task 3: The documentation** - `8712cdc` (docs)

## Verification Results

| Check | Result |
|-------|--------|
| Task 1 | `chromium 804 passed;firefox 712 passed;webkit 710 passed;`, PASS, exit 0; the last line is PASS again after the cut's commit |
| Task 2, 1: shape | `pipeline shape OK` |
| Task 2, 2: `npm run lint` | exit 0 on the tree of the commit, selftest 408/408 (406 before) |
| Task 2, 3: five weakenings | `weakenings nobody noticed: none`, 2/2 cases pass on the real file |
| Task 2, 4: local rehearsal, run alone | `client-js: 1841772 bytes in 24 files`, `OK 0 bytes left under the cap`, `25 passed (1.5m)`, `build 0, budget 0, smoke 0`; 106 s in all |
| Task 2, 5: one commit | exactly the four files |
| Task 3, 1: docs | `docs OK` |
| Task 3, 2: `npm run lint` | exit 0, selftest 408/408, once before the commit and once after it |
| Task 3, search for old jobs | no hit in the three files |
| `npm run type-check` (extra) | exit 0 |
| `full-suite.yml`, `visual-baselines.yml`, `client-js-budget.json`, `STATE.md`, `ROADMAP.md`, `REQUIREMENTS.md` | unchanged |

Extra proofs for the cut:

- **Verdict:** old and new `ci-ok.jq` agree on all 24,576 combinations of event, job results and `docs_only`, where the old file saw the result of `build-and-smoke` in each of its three old jobs. Reversing the job order changes nothing.
- **The smoke-step cases** both fail on the old `ci.yml`. With one check of `gateWiringProblems` taken out at a time (five in all), the second case fails each time and names the copy that got through.
- **`needsOf`** throws `no ci.yml job with the id e2e-tests` when a case still uses an old id.

## Decisions Made

None beyond the plan.

## Deviations from Plan

None - plan executed exactly as written. Task 3's text was written while Task 1's run was still going, and it was committed after the cut.

## Issues Encountered

None.

## User Setup Required

None.

## Next Phase Readiness

- **21-10** gives the new job its first run on GitHub. Still open until then: whether the container build has the same 1,841,772 B in 24 files (D-13), and the times. The job budget comment in `ci.yml` says that only the parts of `build-and-smoke` were known.
- **21-11** changes the audit steps of `security-audit`. They are as they were.
- **21-12** rewrites the Dependabot part of `.github/copilot-instructions.md`, which is unchanged and still says "Weekly".
- **21-14:** `ci/21-precut` stays on origin and belongs on the deletion list. Its tip is a commit of the phase branch, so it gets on `main` with the merge.
- The proof of 21-04 stays valid, because neither manual workflow changed.
- The PERF-03 row of `20-VALIDATION.md` still names the CI job `build`. That file says its rows describe the checks as of 2026-12-27, so it was left alone; the wiring cases now find the step in `build-and-smoke`.
- `requirements-completed` copies the plan's field. CI-01 to CI-03 are finished only with the timed runs, the red smoke proof and the Vercel hold of the later plans. `REQUIREMENTS.md` is untouched.

## Self-Check: PASSED

- `1a48f38` and `8712cdc` are ancestors of `HEAD` and delete no file.
- `public/service-worker.js` is restored, no PNG was staged, and nothing listens on port 3000.
- Known stubs: none.
