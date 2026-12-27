---
phase: 20-toolchain-baselines
plan: 10
subsystem: infra
tags: [codebase-maps, merge, pull-request, ci, dependency-review, heavy-baseline, deps-07, deps-08, d-02, d-09, d-32, d-33, d-35]
status: complete

requires:
  - phase: 20-toolchain-baselines
    provides: "20-09: both budgets enforced, newest proven code commit 9272e16"
  - phase: 20-toolchain-baselines
    provides: "20-02: 20-ADVISORIES.md with the 21 versions Tim answered for"
provides:
  - "Merge commit 411cae4: origin/main with #170 (67b5962) is on the phase branch"
  - "Known-good heavy baseline (D-35): CI run 52044682777"
  - "Draft pull request #175 to main, all 16 checks green"
  - "Five February codebase maps labelled as historical, STACK.md on the installed versions"
affects: [phase-20-verification, phase-21-slim-ci, phase-22]

actuals:
  tokens: 31383    # chars/4 over the diff, the files and ranges the tasks read, and the verification output
  basis: touched
  tasks: 3
  commits: 4       # rev-list count; one of them is main's merge commit of #170. Before this SUMMARY's own commit
plan_head_before: 6757a064e9b194097ff4390b258730fed42826e6
plan_head_after: 0dac823afc87d0eaf3d4c677123b46052b82af4a

tech-stack:
  added: []
  patterns:
    - "Before a pull request opens, GitHub's dependency graph compares the proven branch with main, so a red Dependency Review is known beforehand"

key-files:
  created: []
  modified:
    - .planning/codebase/ARCHITECTURE.md
    - .planning/codebase/CONCERNS.md
    - .planning/codebase/CONVENTIONS.md
    - .planning/codebase/STRUCTURE.md
    - .planning/codebase/TESTING.md
    - .planning/codebase/STACK.md
    - .planning/PROJECT.md
    - .planning/STATE.md

key-decisions:
  - "20-10: Tim merged #170 as 67b5962 and allowed the phase branch, its draft pull request, later commits of this phase and re-runs of flaky or runner failures (\"yes\", 2026-12-27)"
  - "20-10: draft pull request #175 is open to main with all 16 checks green; Tim merges it with a merge commit, which deploys to production"
  - "20-10: the known-good heavy baseline before the CI cut is CI run 52044682777 on 411cae4 (D-35)"

requirements-completed: [DEPS-07, DEPS-08]

coverage:
  - id: D1
    description: "The phase contains the current main, #170 included, and passes the full three-engine CI with Visual Regression"
    requirement: DEPS-07
    verification:
      - kind: e2e
        ref: "CI run 52044682777 on 411cae4: chromium 804, firefox 712, webkit 710 passed"
        status: pass
      - kind: automated_ui
        ref: "node scripts/ci/check-visual-run.mjs --sha 411cae46e502c89e5cdedddf010c827289c0d83a"
        status: pass
    human_judgment: false
  - id: D2
    description: "The Playwright 1.66 update goes to main through a draft pull request whose checks are all green, Dependency Review included"
    requirement: DEPS-08
    verification:
      - kind: other
        ref: "20-10-PLAN Task 3 verify 6: pull request 175 is a draft to main, no check open or red"
        status: pass
      - kind: other
        ref: "20-10-PLAN Task 3 verify 5 and 7: 11 packages added without an advisory at moderate or worse; 21 versions, all answered for by Tim"
        status: pass
    human_judgment: false
  - id: D3
    description: "The February codebase maps carry a historical banner and STACK.md names the installed versions"
    verification:
      - kind: other
        ref: "20-10-PLAN Task 1 verify 1 and 2: 5 of 5 banners, no missing or stale version"
        status: pass
    human_judgment: false

duration: 52min
completed: 2026-12-27
---

# Phase 20 Plan 10: Closing the phase Summary

**Phase 20 is proven on top of the current `main` and waits for Tim as draft pull request #175 with all 16 checks green. The last full run of the old CI pipeline is on record.**

Known-good heavy baseline (D-35): CI run 52044682777 on 411cae46e502c89e5cdedddf010c827289c0d83a, chromium 804, firefox 712, webkit 710, Visual Regression PASS, 21 minutes

## Performance

- **Duration:** 52 min, about 42 of them waiting for the two CI runs
- **Started:** 2026-12-27T02:22:04Z
- **Completed:** 2026-12-27T03:14:06Z
- **Tasks:** 3
- **Files modified:** 8, all under `.planning`

## Accomplishments

- `origin/main` with the v2.1 close (#170) is merged, and the full CI is green on the result (DEPS-07).
- Draft pull request #175 brings the phase to `main` with every check green (DEPS-08).
- The five February codebase maps say that they are historical, and STACK.md names the installed versions (D-32).

## Tim's reply

He was shown a phase summary, the merge steps for #170, the options "Push now (recommended)" and "Push later", the note on #173 and the offer to refresh the codebase maps before Phase 22. The question was: "Have you merged #170, and may I push `gsd/phase-20-toolchain-baselines`, open a draft pull request to `main`, push this phase's later commits to it and re-run checks that fail on a runner problem or a flaky test?"

Close reply (Tim, 2026-12-27): "yes"

- #170 was still open when he replied. He merged it afterwards, at 2026-12-27T02:29:19Z, as `67b596288d9f6072c7182113258f76038f55e2fe`.
- The later commits he was asked about are the summary, the verification, and a fix if a check fails.
- He did not answer the offer of a map refresh (`/gsd-map-codebase`). It stays open, and nothing was refreshed.

## The merge

- Merge commit `411cae46e502c89e5cdedddf010c827289c0d83a`, parents `3c17fb4` and `67b5962`.
- It brought one commit, the merge of #170, and no content change: the tree equals `3c17fb4`. No package version moved, so the photo LCP figures of 20-08 and 20-09 still describe this code.
- `git log HEAD..origin/main` was empty right before the push and the pull request (last of the three D-02 checks), and again after the checks.
- `main`'s own CI on `67b5962` finished green (run 52044556375).

## Runs

| Run | What | Commit | Result |
|---|---|---|---|
| [52044682777](https://github.com/tlex-web/portfolio-app/actions/runs/52044682777) | Full CI on `ci/20-10` | `411cae4` | success |
| [52046943621](https://github.com/tlex-web/portfolio-app/actions/runs/52046943621) | CI on pull request #175 | `0dac823` | success |

Both runs passed 804 Chromium, 712 Firefox and 710 WebKit tests, 140 Visual Regression tests and 2,915 Jest tests, and both ended with 0 bytes left under the client-JS cap. No test was flaky and nothing was re-run.

## The pull request

[#175](https://github.com/tlex-web/portfolio-app/pull/175), "Phase 20: Toolchain and baselines", draft, from `gsd/phase-20-toolchain-baselines` to `main`. On `0dac823` GitHub reads it as mergeable.

| Check | Result |
|---|---|
| CI OK | pass |
| Dependency Review | pass |
| Classify changes, Lint and Type Check, Unit Tests, Build Application, Security Audit | pass |
| E2E Tests (chromium), (firefox), (webkit) | pass |
| Visual Regression | pass |
| CodeQL, Analyze (actions), Analyze (javascript-typescript) | pass |
| Vercel, Vercel Preview Comments | pass |

No check was red, so nothing had to be done about one. The packages were also compared with `main` before the pull request opened: 11 added, none with an advisory at moderate or worse.

Against `main`, the only change to the site's own code is the description text in `lib/metadata.ts`, and no production package is new. Merging still deploys to production.

## Dependabot pull requests

- #165: closed on 2026-12-21, superseded by #173.
- #173: open and blocked. Dependabot should close it once `main` has Playwright 1.66.1. The check after the merge is in STATE.md; if it is still open a day later, Tim closes it (D-09).
- Nothing was written to either.

## Exceptions of the phase

`20-EXCEPTIONS.md` as committed holds one line:

- exception: PNG commit fee60698dcfc27476e154daca17d461943e7170c | Tim, 2026-12-27: "yes"

## Task Commits

1. **Task 1: label the maps, correct STACK.md, close the open entries** - `3c17fb4` (docs)
2. **Task 2: Tim merges #170 and decides about the pull request** - no commit, his reply is above
3. **Task 3: last merge, last full CI run, draft pull request** - `411cae4` (merge) and `0dac823` (docs)

## Files Created/Modified

- `.planning/codebase/ARCHITECTURE.md`, `CONCERNS.md`, `CONVENTIONS.md`, `STRUCTURE.md`, `TESTING.md` - the banner
- `.planning/codebase/STACK.md` - versions from the lockfile, wrong statements corrected
- `.planning/PROJECT.md` - Playwright 1.66, closed debt entries removed, #170 as merged, 3 Dependabot alerts instead of 4
- `.planning/STATE.md` - the #165 and #170 entries removed, the #173 check and the limiter outage added

## Verification

| Check | Result |
|---|---|
| Task 1, banners | 5 of 5 |
| Task 1, STACK.md against the lockfile | nothing missing, nothing stale |
| Task 1, #173 line there and old #165 entry gone | pass |
| Task 1, no tagged Firefox test and no debt entry for one | pass |
| Task 2, #170 merged and on `origin/main` | pass |
| Task 3, `main` contained, `ci/20-10` green, code unchanged since | pass |
| Task 3, lint, type check, Jest, count guard | exit 0; jest 2915 + e2e 866 = 3781 |
| Task 3, PNG commits | 1, with Tim's line |
| Task 3, dispatches | 3 planned, 0 extra |
| Task 3, dependency graph | 11 added, no advisory at moderate or worse |
| Task 3, pull request | draft to `main`, every check green |
| Task 3, lockfile against `main` | 21 versions, all on Tim's list |

No commit message since `main` carries an attribution line or a CI skip marker.

## Decisions Made

None beyond Tim's reply.

## Deviations from Plan

- **The map refresh has no answer.** The plan expected a wish for later or a no. Tim answered only the main question, so the offer is recorded as open.
- **#170 was not a planning-only change.** The plan said so, but it also changed one path in `data/__tests__/overview.test.ts` and one path in a comment in `scripts/media/lib/clip-args.mjs`. Both were already on this branch.
- **The plan told Tim that merging deploys dependency updates.** In fact `main` already had every production package. He was told the corrected version, and the pull request says the same.
- **One more commit than planned** (`0dac823`): it removes the #170 entries, corrects the Dependabot alert count and records the outage below. It touches only `.planning`.

No auto-fix was needed.

## Issues Encountered

**The contact form is probably down in production. This has nothing to do with Phase 20.** The daily "Upstash keep-alive" run has failed since 2026-12-24; its last success was on 2026-12-23. The newest log (run 51943189647) shows that the limiter's host name does not resolve (curl exit 6). The production limiter refuses when it can't reach its database (GUARD-09), so every send very likely gets a 503. No send was tested. Tim has to look at the database in the Upstash console. The entry is in STATE.md.

## User Setup Required

None for this phase.

## Next Phase Readiness

- The phase can go to verification. The verifier copies the `Known-good heavy baseline (D-35):` line above into `20-VERIFICATION.md`.
- This summary and the commits after `0dac823` are local. They touch only `.planning` and go to the pull request with the verification in one push, which Tim's reply covers. That push starts a full CI run of about 21 minutes.
- Then Tim marks #175 ready and merges it with a merge commit, and #173 is checked.
- Phase 21 starts after that merge.

## Self-Check: PASSED

The three commits are ancestors of HEAD, all modified files exist, and the coverage block classifies without errors.

---
*Phase: 20-toolchain-baselines*
*Completed: 2026-12-27*
