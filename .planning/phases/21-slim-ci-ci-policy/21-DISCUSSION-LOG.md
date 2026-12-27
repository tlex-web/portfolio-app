# Phase 21: Slim CI & CI Policy - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-27
**Phase:** 21-slim-ci-ci-policy
**Mode:** `--auto`. No question was put to Tim. Every "Selected" mark below is Claude's pick of the recommended option, logged as `[auto] ... (recommended default)`.
**Areas discussed:** Smoke suite; Job shape; Full suite; Baseline and zero-diff tools; Guard and selftest; Audit gate and dependency review; Dependabot; Budget-gate leftovers; CodeQL and limit probe; `ci/*` branches; Proof and rollout

`[--auto] Selected all gray areas: Smoke suite, Job shape, Full suite, Baseline and zero-diff tools, Guard and selftest, Audit gate and dependency review, Dependabot, Budget-gate leftovers, CodeQL and limit probe, ci/* branches, Proof and rollout.`

Todo cross-reference: one match, "Keep the drone loop's Pause button on the first screen on low windows" (score 0.9). Not folded although it is above the 0.4 auto threshold: `resolves_phase: 22`, VIDEO-04 is in Phase 22 by Tim's decision, and this phase allows no UI change.

---

## Smoke suite

[auto] Selection — Q: "How are smoke tests chosen?" → Selected: "Details tag plus a `smoke` project" (recommended default; CI-03 names the tag)

| Option | Description | Selected |
|--------|-------------|----------|
| `{ tag: '@smoke' }` and a project | Titles and ratchet keys stay; nothing moves | ✓ |
| A `smoke/` folder | Can't grow silently, but duplicates or moves tests | |

[auto] Widths and workers — Q: "How does the smoke run stay short?" → Selected: "All three widths, one worker, tests unchanged" (recommended default)

| Option | Description | Selected |
|--------|-------------|----------|
| Three widths, one worker | The 25 chosen tests took about 95 s in run 52109078791 | ✓ |
| Two widths through an `auditWidths` option | The research's idea, made without per-test times | |
| `--workers=2` | Stability unproven under `--fail-on-flaky-tests` | |

**Notes:** The research estimated the test time. The durations here come from the Chromium report of `main` run 52109078791: 804 tests, 921 s; the 11 route audits take 61 s together.

[auto] Service worker — Q: "Does smoke include the service worker?" → Selected: "Yes, the existing offline test" (recommended default). It sets its own `serviceWorkers: 'allow'`.

[auto] Minimum list — Q: "Where is the smoke list pinned?" → Selected: "In `test-count.mjs`, against a committed list" (recommended default)

| Option | Description | Selected |
|--------|-------------|----------|
| `test-count.mjs` | Already loads the full listing in the unit job | ✓ |
| A Jest test that runs `playwright test --list` | A second listing, slower | |

---

## Job shape

[auto] Jobs — Q: "Which jobs stay?" → Selected: "Lint and unit stay two jobs; build folds into `build-and-smoke`" (recommended default; roadmap scope note)

[auto] Build — Q: "How often is the app built?" → Selected: "Once, as its own step; `PW_PREBUILT` makes Playwright start it" (recommended default)

| Option | Description | Selected |
|--------|-------------|----------|
| One build step, then the budget, then smoke | A build failure is named as such; the budget runs before the tests | ✓ |
| Playwright's web server builds | The budget step would come after the tests and be skipped on a red test | |
| Build job plus artifact | Two jobs, one more install | |

[auto] Client-JS figure in the container — Q: "What if the sum differs there?" → Selected: "Stop and ask Tim" (recommended default; 20 D-21)

---

## Full suite

[auto] Shape — Q: "How is the full suite started and split?" → Selected: "Own workflow, `workflow_dispatch` only, one `part` input" (recommended default)

| Option | Description | Selected |
|--------|-------------|----------|
| One `part` input: all, e2e, visual, perf | Simple; the run name shows the part | ✓ |
| Inputs per engine and per group | More combinations than anyone needs | |
| No input | A zero-diff check would always cost the full run | |

[auto] Perf suite — Q: "Does it move or get copied?" → Selected: "It moves; `visual-baselines.yml` only makes screenshots" (recommended default; 20 D-24)

---

## Baseline and zero-diff tools

[auto] `check-visual-run.mjs` — Q: "What changes?" → Selected: "Default workflow Full suite, and ignore runs whose visual job was skipped" (recommended default)

**Notes:** Found while reading the script: it takes the newest run of a commit and treats a skipped job as a failure.

---

## Guard and selftest

[auto] Triggers — Q: "Allow list or ban list?" → Selected: "Allow only `push` and `pull_request`" (recommended default)

[auto] `concurrency` — Q: "Ban the key or judge it?" → Selected: "Ban it in `ci.yml`" (recommended default)

| Option | Description | Selected |
|--------|-------------|----------|
| Ban the key | Simple for a line-by-line reader; nothing to save, about 37 runs in 30 days | ✓ |
| Allow it when `main` is keyed by SHA | Needs expression parsing | |

[auto] Skip marker in a pull request title — Q: "Document or check?" → Selected: "Check in the `changes` job" (recommended default)

| Option | Description | Selected |
|--------|-------------|----------|
| Step in the `changes` job, title read from the API | Runs on docs-only pull requests too; a re-run sees the corrected title | ✓ |
| README note only | Today's state; a marker leaves production waiting with no run to repeat | |

---

## Audit gate and dependency review

[auto] Advisory without a fix — Q: "What happens?" → Selected: "Committed exception list, 30 days at most, Tim's OK per entry" (recommended default; **Tim confirms**)

| Option | Description | Selected |
|--------|-------------|----------|
| Expiring exception list | A way out that closes by itself | ✓ |
| `overrides` pin or a ledger row | Doesn't help when no fixed version exists | |
| None, Force Promote in Vercel | Blocks every pull request until upstream ships a fix | |

[auto] Failed call for development findings — Q: "Fail or warn?" → Selected: "Warn" (recommended default). The production call decides the gate.

[auto] Dependency review — Q: "`moderate` or `high`?" → Selected: "Keep `moderate`" (recommended default; **Tim confirms**)

---

## Dependabot

[auto] Cooldown and cadence — Q: "7 days or the 3-day default, and Actions monthly too?" → Selected: "7 days, both ecosystems monthly" (recommended default; **Tim confirms**)

[auto] Security groups — Q: "Single pull requests or groups?" → Selected: "Two groups, production and development, without Playwright" (recommended default; roadmap scope note)

---

## Budget-gate leftovers

[auto] 20-VALIDATION G2 to G4 — Q: "Fixed when?" → Selected: "First, before the gates move" (recommended default; Tim chose "G1 now, rest in Phase 21" on 2026-12-27)

---

## CodeQL and limit probe

[auto] Alerts — Q: "Fix or dismiss?" → Selected: "Fix all 11; a dismissal needs Tim" (recommended default)

[auto] Probe proof — Q: "How is the new output proven?" → Selected: "Local stub; a production run is Tim's call" (recommended default). A production run blocks his IP for up to an hour.

---

## `ci/*` branches

[auto] Deletion — Q: "When and which?" → Selected: "Last step after the merge, fresh list, Tim's OK then" (recommended default)

**Notes:** 30 branches on origin on 2026-12-27, up from 21 in the research. All 30 tips are ancestors of `origin/main` (`d5ce656`).

---

## Proof and rollout

[auto] Proving `full-suite.yml` before the merge — Q: "How, when dispatch needs the file on `main`?" → Selected: "Temporary `push` trigger on a throwaway branch" (recommended default)

| Option | Description | Selected |
|--------|-------------|----------|
| Temporary trigger on a `ci/21-*` branch | Real run of the real jobs; never merged | ✓ |
| First run after the merge only | A broken file would show once the old jobs are gone | |
| A small pull request with the file first | One more merge to `main` | |

[auto] Red smoke proof — Q: "Where?" → Selected: "Throwaway `ci/21-*` branch" (recommended default)

[auto] Timed runs — Q: "Which three?" → Selected: "The phase's own pull request, re-runs included" (recommended default)

---

## Claude's Discretion

- File, script and fixture names; rule numbers and messages; timeouts; the place of the shared test helper.
- The info findings IN-01 to IN-03 of `20-REVIEW.md`.
- The plan split and waves within the order of D-45.

## Deferred Ideas

- Scheduled or path-triggered full runs (Tim chose manual only).
- Pinning `codecov/codecov-action` to a SHA.
