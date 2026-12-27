---
phase: 21-slim-ci-ci-policy
fixed_at: 2026-12-27
review_path: .planning/phases/21-slim-ci-ci-policy/21-REVIEW.md
iteration: 1
findings_in_scope: 8
fixed: 8
skipped: 0
status: all_fixed
---

# Phase 21: Code Review Fix Report

**Source review:** 21-REVIEW.md (9 findings). Eight are fixed: seven in the first round, and CR-01 after Tim's decision. IN-04 stays open.

| Finding | Status | Commit | What changed |
|---------|--------|--------|--------------|
| CR-01 | fixed as Tim decided | `b599f39` | every push to `main` runs all checks; the docs-only fast path stays for pull requests, `ci/` branches and `develop` |
| WR-01 | fixed | `fa72f63` | every `npm audit` call states `--offline=false --package-lock=true`; a selftest case reads the arguments of both calls |
| WR-02 | fixed | `879aa4e` | guard rule 21 rejects `continue-on-error` anywhere in `ci.yml`; `shell` is forbidden on the budget, smoke and audit steps; `b91b363` adds the default shell of the job and the workflow |
| WR-03 | fixed | `183e27d` | the command block prints the SHA of `main` and the `headSha` of each run |
| IN-01 | fixed | `ff61616` | the start command appears only for "Visual Regression" in `full-suite.yml` |
| IN-02 | fixed | `f7ea4be` | totals that count more high or critical packages than the report lists fail the gate |
| IN-03 | fixed | `19d0a38` | the comment names the file and the phase, without the folder |
| IN-04 | open | none | nothing; see below and `deferred-items.md` |
| IN-05 | fixed | `c146b45` | the four named places use `npm run test:e2e -- --project=chromium` |

## Fixed Issues

### CR-01: A docs-only merge after a red merge commit releases the code that failed

On 2026-12-27 Tim was asked to choose between three options:

- A: every push to `main` runs all checks, and the docs-only fast path stays for docs-only pull requests
- B: the fast path stays on `main` only on top of a green commit
- C: only a warning in the README

His whole reply: "yes, run all checks on every push to main, A".

The step "Classify the diff" now gives `docs_only=false` for `refs/heads/main` before it does anything else, so it makes no compare call and needs no wider permission. `scripts/README.md` and `.github/copilot-instructions.md` say the same.

Two selftest cases were red against the old step: a docs-only push to `main`, and a push to `main` with code or without a base commit. Two more guard the other direction, that a docs-only pull request and a docs-only push to a `ci/` branch keep the fast path. They pass with the old step too, and fail when the new condition matches every ref.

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

A `defaults: run: shell:` on the job or the workflow has the same effect as `shell` on a step. The first round left that open; since `b91b363` the wiring cases report it for the budget, smoke and audit steps, in block and in flow notation. As with `shell` on a step, the lint and unit-test steps are not watched.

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

## Open

### IN-04: A unit test reads a `.planning/` file, which the fast path calls docs-only

A docs-only pull request that moves `16-OVERVIEW-SPIKE.md` or changes its two licence sentences still skips the unit tests and can merge green. Since CR-01 its push to `main` runs them, so `main` turns red and the release waits. Before, nobody would have noticed until the next code change. The fix is still to copy the two licence sentences to a fixture outside `.planning/`.

## Verification

First round, run in the phase worktree on `c146b45`. Each new code case was seen failing before its fix.

| Check | Result |
|-------|--------|
| `npm run lint` | exit 0, `ci-gate: OK`, 453 of 453 selftest cases |
| `npm run type-check` | exit 0 |
| `npm run audit:gate` | exit 0, no high or critical advisory in production |
| mutation check of the CI guard | 33 failure calls, 37 mutations, control exit 0, unnoticed: none |

Second round, run in the phase worktree on the code of `b91b363`:

| Check | Result |
|-------|--------|
| `npm run lint` | exit 0, `ci-gate: OK`, 456 of 456 selftest cases |
| `npm run type-check` | exit 0 |
| mutation check of the CI guard | 33 failure calls, 37 mutations, control exit 0, unnoticed: none |

Not run here: the build, Jest and the browser suites. Nothing was pushed or started on GitHub.
