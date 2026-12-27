---
phase: 21-slim-ci-ci-policy
plan: 11
subsystem: infra
tags: [ci, npm-audit, security, exceptions, dependency-review, selftest, ci-06, d-28, d-29, d-30, d-31, d-32, d-39]
status: complete

requires:
  - phase: 21-slim-ci-ci-policy
    provides: "21-02: 30 days at most for an exception, moderate for the dependency review"
  - phase: 21-slim-ci-ci-policy
    provides: "21-09: gateWiringProblems and the seven-job ci.yml; 21-01: the linked-folder case"
provides:
  - "scripts/ci/audit-gate.mjs and the npm script audit:gate: exit 0 passed, 1 a finding or an invalid exception, 2 a failed production call"
  - "scripts/ci/audit-exceptions.json, empty, with entries that expire after 30 days at most"
  - "One audit step in ci.yml, watched by the selftest"
affects: [21-12, 21-13, 21-14, phase-22, phase-23, phase-24, phase-25]

actuals:
  tokens: 59000    # chars/4; the diff is counted (60,557 chars), the files read and the command output are estimated
  basis: touched
  tasks: 2
  commits: 2       # measured before this SUMMARY's own commit
plan_head_before: d02888fcb05cc1d3cd8c3610b1c0a16cd1c9b45a
plan_head_after: 324b5accff0e8f8b3c141e14b06dbe0657f2a2a7

tech-stack:
  added: []
  patterns:
    - "A gate over an outside service: main() takes a stand-in for the service, the date and the pause, so its cases need no network and no clock"
    - "Text from outside goes through one function that takes out line breaks and breaks up ##["

key-files:
  created:
    - scripts/ci/audit-gate.mjs
    - scripts/ci/audit-exceptions.json
    - scripts/guards/__selftest__/audit-gate/reports.json
  modified:
    - .github/workflows/ci.yml
    - package.json
    - scripts/guards/selftest.mjs
    - scripts/README.md

key-decisions:
  - "21-11: a severity name that npm doesn't use today counts as blocking, so a renamed level can't pass as a warning"
  - "21-11: the second call passes --include=dev, so NODE_ENV=production or an npm setting can't hide the development findings"

requirements-completed: [CI-06]

coverage:
  - id: D1
    description: "The gate gives each of the 11 outcomes of D-31 the right exit code, without a network"
    requirement: CI-06
    verification:
      - kind: unit
        ref: "scripts/guards/selftest.mjs --only audit-gate: (33 of 33, 11 of them named D-31)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Exceptions take out one advisory of one package, for 30 days at most; the list is empty"
    requirement: CI-06
    verification:
      - kind: unit
        ref: "scripts/guards/selftest.mjs --only audit-gate: (the exception cases)"
        status: pass
      - kind: other
        ref: "21-11-PLAN Task 1 verify 2: Tim: 30 days, script: 30, entries: 0"
        status: pass
    human_judgment: false
  - id: D3
    description: "The real npm and the real registry: today's lockfile passes, known holes fail, an unreachable registry fails"
    requirement: CI-06
    verification:
      - kind: other
        ref: "npm run audit:gate on 2026-12-27: exit 0"
        status: pass
      - kind: other
        ref: "scratch lockfile with ip, request, form-data and braces, npm 11.21.3: exit 1, 3 blocking, 2 warnings"
        status: pass
    human_judgment: false
  - id: D4
    description: "ci.yml has one audit step, and lint fails when it is lost, piped, ignored, conditional or outside ci-ok.needs"
    requirement: CI-06
    verification:
      - kind: other
        ref: "21-11-PLAN Task 2 verify 2: one step, npm run audit:gate, review at moderate"
        status: pass
      - kind: unit
        ref: "scripts/guards/selftest.mjs#audit-gate: a lost or weakened audit step is reported (CI-06)"
        status: pass
    human_judgment: false
  - id: D5
    description: "The Security Audit job is green on GitHub with the new step"
    requirement: CI-06
    verification: []
    human_judgment: true
    rationale: "Nothing is pushed in this plan, so the job has not run there yet. The next push of the phase shows it."

duration: 12min
completed: 2026-12-27
---

# Phase 21 Plan 11: The Audit Gate Summary

**`npm run audit:gate` reads npm's report instead of its exit code. A high or critical advisory in production, or a registry that doesn't answer in three attempts, now turns `CI OK` red, and development findings only warn. The step has not run on GitHub yet.**

Real run on 2026-12-27, 19:41 UTC, last line: `OK no high or critical advisory in production; excepted 0, below high 0, development only 0`

## Performance

- **Duration:** 12 min
- **Started:** 2026-12-27T19:32Z
- **Completed:** 2026-12-27T19:44Z
- **Tasks:** 2 of 2
- **Files:** 7 changed, 3 of them new

## Accomplishments

- `audit-gate.mjs` asks npm for production alone and then for everything, and judges each advisory by GHSA id and package.
- Only a failed call is repeated: three attempts, 60 s each, with pauses of 5 and 10 s. A failed production call exits 2; a failed second call is a warning.
- The exception list starts empty. An expired, incomplete, doubled or longer entry fails the gate, and one that is no longer needed is a warning.
- One step replaces the two in `security-audit` that could only warn, and the selftest reports it when it is weakened. `dependency-review` stays at moderate, Tim's value from 21-02.

## Task Commits

1. **Task 1: The audit gate with its exception list and fixture cases** - `46a03a7` (feat)
2. **Task 2: One audit step in ci.yml** - `324b5ac` (ci)

## Verification Results

| Check | Result |
|-------|--------|
| Task 1, 1: cases | `audit-gate:` 31/31 (33/33 after Task 2), `scripts/ci:` 1/1 with five scripts |
| Task 1, 2: Tim's rule | `Tim: 30 days, script: 30, entries: 0` |
| Task 1, criteria | 11 case names with D-31; the only fixture is `reports.json` |
| Task 2, 1: real run | exit 0, last line as quoted above |
| Task 2, 2: wiring | `audit steps: npm run audit:gate; review at moderate, Tim: moderate` |
| Task 2, 3: `npm run lint` | exit 0 on both commits' trees; selftest 439/439, then 441/441 (408 before) |
| Task 2, criterion | the only job whose content differs is `security-audit` |
| `npm run type-check` | exit 0 on the tree of the last commit |
| `full-suite.yml`, `visual-baselines.yml`, `STATE.md`, `ROADMAP.md` | unchanged |

Extra proofs:

- **Real findings:** a scratch lockfile (written by hand, nothing installed) with `ip`, `request`, `form-data` and `braces` gave exit 1 with npm 11.21.3. Three advisories were blocking, one production moderate and one development high were warnings.
- **Unreachable registry:** with the registry set to a closed local port, the real npm failed three times and the gate exited 2 after 16 s.
- **Mutations:** 27 changes to the script, one at a time. 25 turned at least one case red. The two survivors change no verdict: a time limit of 5 s in place of the one passed in, and the wording of one error.
- **Old `ci.yml`:** both wiring cases fail on it.

## Red Before the Fix

Against a stub with the same exports and empty results, all 30 cases written at that point failed, and so did the linked-folder case. The stub was never committed. The plan words one commit for the task and every commit has to pass lint, so there is no separate `test(21-11)` commit.

## Decisions Made

- A severity name that npm doesn't use today blocks. Otherwise a renamed level would end as a warning.
- The second call passes `--include=dev`.
- `main()` is exported and takes the npm path, the date and the pause as options, so the cases can check exit codes without waiting.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] `##[` in outside text is broken up**
- **Found during:** Task 1
- **Issue:** The plan guards against commands at the start of a line. As far as I know, GitHub's runner also reads the older `##[command]` form in the middle of a line, so a fixed first word alone wouldn't stop it. I did not check this against the runner's source.
- **Fix:** Every printed line goes through one function that also turns `##[` into `## [` and drops control characters.
- **Files modified:** scripts/ci/audit-gate.mjs, scripts/guards/selftest.mjs
- **Verification:** the case for T-21-36 fails without it
- **Committed in:** `46a03a7`

**Total deviations:** 1 auto-fixed (missing critical). **Impact on plan:** none on scope.

## Issues Encountered

None.

## User Setup Required

None.

## Next Phase Readiness

- **The next push** gives the new step its first run on GitHub (21-13 at the latest). Worst case for the two calls is 6.5 minutes, inside the job's 10.
- **From now on an advisory can turn `CI OK` red without a code change**, on pull requests and on `main`. The order is in `scripts/README.md`: update, override, and only then an exception with Tim's OK.
- An empty but valid answer of the registry still looks like a clean audit. The script's header says so.
- The `parse5` override stays, as the plan says.
- `requirements-completed` copies the plan's field; `REQUIREMENTS.md` is untouched.

## Self-Check: PASSED

- The three created files exist, and `46a03a7` and `324b5ac` are ancestors of `HEAD` and delete no file.
- Known stubs: none.
