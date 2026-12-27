---
phase: 21-slim-ci-ci-policy
plan: 07
subsystem: infra
tags: [ci-gate, guard, selftest, mutation, triggers, concurrency, skip-marker, pull-request-title, guard-11, guard-12, ci-02, d-22, d-23, d-25, d-26, d-27]
status: complete

requires:
  - phase: 21-slim-ci-ci-policy
    provides: "21-03: the ci-gate cases on the real full-suite.yml; 21-01: selftest.mjs --only"
provides:
  - "Rule 19 of check-ci-gate.mjs: ci.yml may start on push and pull_request only"
  - "Rule 20 of check-ci-gate.mjs: no concurrency key anywhere in ci.yml"
  - "A selftest case for every failure message of check-ci-gate.mjs and for both usage errors, proven by a mutation run"
  - "The step 'No skip marker in the pull request title' in the changes job"
  - "GUARD_SELFTEST_CI_GATE, and a stub gh that answers the pull request call"
affects: [21-09, 21-13, 21-14, 21-slim-ci-ci-policy]

actuals:
  tokens: 65000    # chars/4; the diff is counted (43,720 chars), the files read and the command output are estimated
  basis: touched
  tasks: 3
  commits: 5       # measured; one of them is the first version of this SUMMARY (55469ad)
plan_head_before: 21f2e27da7273cb3a11840652341a2137914e6b3
plan_head_after: 0a298c309f417c3c5e50b613a477901f63db4b65

tech-stack:
  added: []
  patterns:
    - "GUARD_SELFTEST_CI_GATE points the ci-gate cases at a mutated copy of the guard, as GUARD_SELFTEST_WORKFLOW_DIR does for the workflows"
    - "A case that forbids printing a value compares the whole stdout and stderr with fixed text"

key-files:
  created: []
  modified:
    - scripts/guards/check-ci-gate.mjs
    - scripts/guards/selftest.mjs
    - scripts/guards/lib/workflow-shell.mjs
    - .github/workflows/ci.yml
    - scripts/README.md

key-decisions:
  - "21-07: the on: reader follows an open flow bracket and block-list items at column 0, because the researched patch still lost an event name that stands at column 0"
  - "21-07: the title step reads the title with jq -e, so an API answer without a title fails instead of passing"

requirements-completed: [GUARD-11, GUARD-12, CI-02]

coverage:
  - id: D1
    description: "Every failure message of check-ci-gate.mjs, both usage errors and both word boundaries of rule 11 have a case that goes red when the check is gone"
    requirement: GUARD-12
    verification:
      - kind: other
        ref: "21-07-PLAN Task 2 verify 2: 32 failure calls, 36 mutations, control exit 0, unnoticed: none"
        status: pass
    human_judgment: false
  - id: D2
    description: "A ci.yml with any trigger besides push and pull_request fails, in every tested on: form, and a line the guard can't read counts as a forbidden trigger"
    requirement: GUARD-11
    verification:
      - kind: unit
        ref: "scripts/guards/selftest.mjs --only 'ci-gate: rule 19'"
        status: pass
    human_judgment: false
  - id: D3
    description: "A concurrency key in ci.yml fails at workflow and job level, in block, flow and quoted form"
    requirement: GUARD-11
    verification:
      - kind: unit
        ref: "scripts/guards/selftest.mjs --only 'ci-gate: rule 20'"
        status: pass
    human_judgment: false
  - id: D4
    description: "The changes job fails a pull request whose title holds a skip marker, treats the title as data and prints no part of it"
    requirement: CI-02
    verification:
      - kind: unit
        ref: "scripts/guards/selftest.mjs --only 'workflow-shell changes:' (26 of 26, 12 of them on the title step)"
        status: pass
    human_judgment: false
  - id: D5
    description: "The title step reads the real pull request API with contents: read on GitHub"
    requirement: CI-02
    verification: []
    human_judgment: true
    rationale: "This plan pushes nothing, so the step has only run under the stub gh. The phase's own pull request is its first real run."

duration: 26min
completed: 2026-12-27
---

# Phase 21 Plan 07: The Guard Learns the New Pipeline Summary

**`ci.yml` can now start on `push` and `pull_request` only and can't hold a `concurrency` key, every message of the `CI OK` guard has a case that goes red without its check, and a pull request title with a skip marker fails the `changes` job. The title step has not run on GitHub yet.**

## Performance

- **Duration:** 26 min
- **Started:** 2026-12-27T17:42:49Z
- **Completed:** 2026-12-27T18:09:10Z
- **Tasks:** 3 of 3
- **Files:** 5 changed, none new

## Accomplishments

- 16 cases close the open rows of the research table: seven failure messages, both usage errors, both word boundaries of rule 11, a CRLF copy, and weaker readings of rules 4, 6 and 10.
- Rule 19 allows two triggers. A line that is no readable event name stays in the list as its own text, so the rule rejects it.
- Rule 20 bans the `concurrency` key on every line of `ci.yml` outside a comment, also when there is no `on:` block.
- The step "No skip marker in the pull request title" reads the current title from the API, tests it with one pattern and prints one fixed error line. The job's permissions are unchanged.
- `scripts/README.md` has both rules, the two ways a marker can still reach `main`, and the new switch.

## Task Commits

1. **Task 1: A case for every message that has none** - `ec9dbd5` (test)
2. **Task 2: Only push and pull_request, no concurrency** - `92638e3` (feat)
3. **Task 3: The pull request title check** - `8fc1327` (ci)

After the first version of this SUMMARY, `0a298c3` (test) corrected one case of Task 2; see "Issues Encountered".

## Verification Results

| Check | Result |
|-------|--------|
| Task 1, `--only ci-gate:` | exit 0, 82/82 (66 before) |
| Task 1, extra: mutation run on the unchanged guard | `30 failure calls, 34 mutations, control exit 0, unnoticed: none` |
| Task 2 verify 1 | exit 0, `ci-gate:` 119/119, `ci-gate: OK` on the real workflows |
| Task 2 verify 2, the mutation run | `32 failure calls, 36 mutations, control exit 0, unnoticed: none` |
| Task 3 verify 1 | exit 0, `workflow-shell changes:` 26/26 (14 before), `ci-gate: OK`, `1 step, env GH_TOKEN,REPO,PR, if github.event_name == 'pull_request'` |
| Task 3 verify 2, one marker taken out of the pattern | exit 0, two FAIL lines: the case of that marker and the shell-code case |
| Task 3 verify 3, `npm run lint` | exit 0; full selftest 406/406 (341 before the plan) |
| `npm run lint` before the other two commits | exit 0, 357/357 and 394/394 |
| Mutation run repeated on Task 3's tree | the same line, nothing unnoticed |
| `full-suite.yml`, `visual-baselines.yml`, `STATE.md`, `ROADMAP.md` | unchanged since `21f2e27` |

## Red Before the Change

**Task 2.** The first run had 31 of 117 cases red, and `check tdd-red-evidence` answered `RED_EVIDENCE_OK`. Against the final 119 cases the old guard has 32 red. In 25 of them the guard had accepted a forbidden trigger or a `concurrency` key with exit 0, which includes the 13 forms of the research. One more case was red because a valid list closed at column 0 was rejected. The remaining six failed already but did not name the new rule.

**Task 3.** All 12 title cases were red because the step did not exist (`RED_EVIDENCE_OK`). That proves little about each case, so 14 single faults were put into copies of the finished step afterwards: each marker removed, no space in the trailer, letter case, the brackets, a printed title, `eval`, no `-e` for jq, an expression in the shell text and a swallowed API failure. Each one turned at least one case red.

The plan words one commit per task and every commit has to pass lint, which runs the selftest, so there are no separate `test(21-07)` commits for the red state of Tasks 2 and 3.

## Decisions Made

- An API answer without a title fails the step (`jq -e`).
- `? concurrency` as an explicit key gets past rule 20. It is written down under "Limits" in the guard's header.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] The researched reader patch still lost event names at column 0**
- **Found during:** Task 2
- **Issue:** The patch pushes the last name when the closing bracket is outside the block. `on: [push, pull_request,` with `workflow_dispatch]` on the next line at column 0, and a `workflow_dispatch:` below a `branches: [main` list that closes at column 0, would still have passed. js-yaml reads the event in both forms.
- **Fix:** `readOnBlock` goes on while a flow bracket is open, and over block-list items at column 0, so the reader sees the real names. The planned extra push after the loop has no case left to cover and was not added.
- **Files modified:** scripts/guards/check-ci-gate.mjs, scripts/guards/selftest.mjs
- **Verification:** both forms have a case; without the new condition the cases go red
- **Committed in:** `92638e3`

---

**Total deviations:** 1 auto-fixed (missing critical).
**Impact on plan:** Rule 19 is stricter than the tested patch. No existing rule was weakened or renumbered. Only the planned case changed: the banned event in `ci.yml` now reports two failures.

## Issues Encountered

- The case for an event below a `branches` list was first written with `pull_request` after the list. The old guard failed that form through rule 8, so the case did not show the gap. With `pull_request` above the list the old guard exits 0, and the case now has that form.
- The temporary red-evidence folder `.gsd/` was deleted after use without a look at whether it held records of earlier plans. Git never tracked it, and the SUMMARY files are the lasting record.

## User Setup Required

None.

## Next Phase Readiness

- **21-09:** the title step stands in the `changes` job after "Classify the diff"; keep its name, because the selftest finds it by name. The new `ci.yml` needs `on:` as a block map.
- The first real run of the title step is the phase's own pull request. Its title must hold no marker.
- Nothing was pushed or started on GitHub. The proof run of 21-04 stays valid, because neither manual workflow changed.
- `requirements-completed` copies the plan's field. CI-02 is not finished by this plan alone, and `REQUIREMENTS.md` is untouched.

## Self-Check: PASSED

- The commits are ancestors of `HEAD` and delete no file.
- Known stubs: none.
