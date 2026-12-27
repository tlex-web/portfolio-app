---
phase: 21-slim-ci-ci-policy
fixed_at: 2026-12-27
review_path: .planning/phases/21-slim-ci-ci-policy/21-REVIEW.md
iteration: 1
findings_in_scope: 7
fixed: 7
skipped: 0
status: all_fixed
---

# Phase 21: Code Review Fix Report

**Source review:** 21-REVIEW.md (9 findings). Seven were in scope and are fixed. CR-01 and IN-04 stay open.

| Finding | Status | Commit | What changed |
|---------|--------|--------|--------------|
| CR-01 | open, waits for Tim's decision | none | nothing; the table under "When a release is stuck" is unchanged too |
| WR-01 | fixed | `fa72f63` | every `npm audit` call states `--offline=false --package-lock=true`; a selftest case reads the arguments of both calls |
| WR-02 | fixed | `879aa4e` | guard rule 21 rejects `continue-on-error` anywhere in `ci.yml`; `shell` is forbidden on the budget, smoke and audit steps |
| WR-03 | fixed | `183e27d` | the command block prints the SHA of `main` and the `headSha` of each run |
| IN-01 | fixed | `ff61616` | the start command appears only for "Visual Regression" in `full-suite.yml` |
| IN-02 | fixed | `f7ea4be` | totals that count more high or critical packages than the report lists fail the gate |
| IN-03 | fixed | `19d0a38` | the comment names the file and the phase, without the folder |
| IN-04 | open, waits for Tim's decision | none | nothing; it depends on CR-01 |
| IN-05 | fixed | `c146b45` | the four named places use `npm run test:e2e -- --project=chromium` |

## Fixed Issues

### WR-01: The audit gate passes without an audit when npm is set to `offline` or `package-lock=false`

Proved by hand in temp folders with the lockfile of `ebc82bc` and the npm bundled with Node:

| Setting | Before | After |
|---------|--------|-------|
| none | FAIL, 3 | FAIL, 3 |
| `offline=true` in `.npmrc` | OK | FAIL, 3 |
| `package-lock=false` in `.npmrc` | OK | FAIL, 3 |
| `shrinkwrap=false` in `.npmrc` (npm's old name for `package-lock`; not in the review) | OK | FAIL, 3 |
| all three | OK | FAIL, 3 |
| `NPM_CONFIG_OFFLINE` and `NPM_CONFIG_PACKAGE_LOCK` in the environment | OK | FAIL, 3 |

### WR-02: Lint and unit tests can be set to ignore failures, and every guard stays green

The review's copy of `ci.yml`, with `continue-on-error: true` on `lint-and-typecheck` and `unit-tests`, now fails the guard with two lines. Nine cases cover rule 21: seven forms, a CRLF file, and the word in comments, which passes. The rule is in the guard's header and in the table of `scripts/README.md`.

Not covered: a `defaults: run: shell:` on the job or the workflow has the same effect as `shell` on a step, and the wiring cases don't look at it.

### WR-03: The stuck-release command doesn't show the SHA it says to look for

Both commands were run and print what the text says. `status` was added to the suggested fields, because the conclusion of a run that is still going is empty.

### IN-01: `check-visual-run.mjs` gives the wrong advice with `--workflow ci.yml`

The line comes from a small exported function, so a case can check it without the network.

### IN-02: The audit gate accepts a report whose counts and entries disagree

Narrower than the review suggests: a differing `total`, or a differing count of moderate or low packages, still passes. The case checks both sides.

### IN-03: The source of the 30-day rule points at a path that will move

Comment only.

### IN-05: The agent instructions still recommend the bare Playwright run

The lines with `test:e2e:ui` and `test:e2e:headed` in the same file still name no project. The finding doesn't list them.

## Verification

Run in the phase worktree on `c146b45`, the last commit before this report. Each new code case was seen failing before its fix.

| Check | Result |
|-------|--------|
| `npm run lint` | exit 0, `ci-gate: OK`, 453 of 453 selftest cases |
| `npm run type-check` | exit 0 |
| `npm run audit:gate` | exit 0, no high or critical advisory in production |
| mutation check of the CI guard | 33 failure calls, 37 mutations, control exit 0, unnoticed: none |

Not run here: the build, Jest and the browser suites. Nothing was pushed or started on GitHub.
