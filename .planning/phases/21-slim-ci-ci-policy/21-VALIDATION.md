---
phase: "21"
slug: "slim-ci-ci-policy"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-27"
validated: "2026-12-28"
---

# Phase 21 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution. Seeded from `21-RESEARCH.md` § "Validation Architecture". Validated on 2026-12-28 on `b66ad88`.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Jest 30.5.x (jsdom via next/jest), Playwright 1.66.1, guard selftest (`node scripts/guards/selftest.mjs`, 304 cases before the phase, 456 after it) |
| **Config file** | `jest.config.js`, `playwright.config.ts`, `scripts/guards/selftest.mjs` |
| **Quick run command** | `npm run guard:ci && npm run guard:parity && node scripts/guards/selftest.mjs --only GROUP` for the touched group (from 21-01 on), otherwise `npm run guard:selftest` |
| **Full suite command** | `npm run lint && npm run type-check && npm test` locally; the proof is a `CI` run on a `ci/21-*` push and the push-triggered "Full suite" proof (D-46), both only with Tim's OK |
| **Estimated runtime** | One selftest group about 10 s, the whole selftest about 65 s (measured 2026-12-27); full local run about 4 minutes |

---

## Sampling Rate

- **After every task commit:** the quick run, plus the touched Jest file or spec
- **After every plan wave:** the full local run, plus a `ci/21-*` push where the plan asks for one
- **Before `/gsd-verify-work`:** three timed green runs on the pull request, the full-suite proof run, then the observations on `main`
- **Max feedback latency:** 90 seconds locally; CI feedback is per wave

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 21-01-T1 | 01 | 1 | CI-04 | T-21-01 | The listing never depends on the caller's environment | guard, unit | Jest JSON, then `env -u CI npm run guard:tests` prints `e2e 877` and `baseline 3802` | ✅ | ✅ green |
| 21-01-T2 | 01 | 1 | CI-05 | T-21-02, T-21-03 | No script passes without running | selftest | `node scripts/guards/selftest.mjs --only client-js:` and `--only scripts/ci:`; lint and type check | ✅ | ✅ green |
| 21-01-T3 | 01 | 1 | CI-04 | T-21-04 | An error page can't meet the budget | unit, e2e | `npx jest lib/__tests__/photo-lcp-gate.test.ts`; one local perf run that writes its JSON and fails on the run count | ✅ | ✅ green |
| 21-02-T1 | 02 | 1 | CI-06, CI-07 | T-21-05, T-21-06 | No policy or permission without Tim's words | checkpoint (blocking-human) | six lines in 21-02-SUMMARY.md, his literal reply among them | — | ✅ green |
| 21-03-T1 | 03 | 2 | CI-04 | T-21-07, T-21-08, T-21-10 | Read-only token, no secret, no input in a shell | node, guard, selftest | shape check of full-suite.yml and visual-baselines.yml against ci.yml; `guard:ci`, `guard:parity`, `--only ci-gate:` | ✅ | ✅ green |
| 21-03-T2 | 03 | 2 | CI-05 | T-21-09 | A partial run never decides | selftest, live read | `--only visual-run:`; the real run 52109078791 is found by its path | ✅ | ✅ green |
| 21-03-T3 | 03 | 2 | CI-04, CI-05 | T-21-09 | N/A | node, lint | every item of D-19 in scripts/README.md, no step of the old flow in e2e/visual/README.md | ✅ | ✅ green |
| 21-04-T1 | 04 | 3 | CI-04, CI-05 | T-21-11, T-21-12, T-21-13, T-21-45 | Only new ci/21-* branches; the triggers stay out of the phase branch; no PNG enters the repo | CI | five jobs of "Full suite (all)" green on `ci/21-full-suite*`; 804, 712 and 710 passed; photo artifact with 5 runs and status 200; the baseline workflow on the same commit gives the 70 committed pictures | ✅ | ✅ green |
| 21-04-T2 | 04 | 3 | CI-04 | T-21-13 | N/A | node | 20-VALIDATION.md: G2 to G4 with evidence, PERF-03 and PERF-04 COVERED, `nyquist_compliant: true` | ✅ | ✅ green |
| 21-05-T1 | 05 | 3 | CI-03 | T-21-16 | N/A | e2e list, e2e | `--project=smoke` lists 16 tests; one smoke test passes with `PW_PREBUILT=1` after one build | ✅ | ✅ green |
| 21-05-T2 | 05 | 3 | CI-03 | — | N/A | e2e list, e2e | 877 keys with the hash of 2026-12-27, 25 in smoke; `25 passed` against the prebuilt app | ✅ | ✅ green |
| 21-06-T1 | 06 | 4 | CI-03, CI-04 | T-21-14, T-21-15 | A dropped or homeless test turns the unit job red | selftest, guard | `--only test-count:`; `npm run guard:tests` passes, and fails with one unknown key | ✅ | ✅ green |
| 21-07-T1 | 07 | 5 | GUARD-12 | T-21-21 | N/A | selftest | `--only ci-gate:` with a case for each of the 7 messages and 2 usage errors | ✅ | ✅ green |
| 21-07-T2 | 07 | 5 | GUARD-11, GUARD-12 | T-21-17, T-21-18, T-21-21 | No manual start, no concurrency, nothing dropped unread | selftest, mutation run | `--only ci-gate:`; the mutation run ends with `unnoticed: none` | ✅ | ✅ green |
| 21-07-T3 | 07 | 5 | CI-02 | T-21-19, T-21-20 | The title is data and is never printed | selftest, node | `--only "workflow-shell changes:"`, also against a weakened copy that must fail | ✅ | ✅ green |
| 21-08-T1 | 08 | 6 | CLEAN-02 | T-21-22, T-21-24 | N/A | unit, node | the four Jest files; old and new detector agree on every source file, attack strings under 200 ms | ✅ | ✅ green |
| 21-08-T2 | 08 | 6 | CLEAN-02 | T-21-23, T-21-24 | Values reach the child as data | selftest, e2e | `npm run guard:selftest`; the 404 test in three engines; no value in the child's code string | ✅ | ✅ green |
| 21-08-T3 | 08 | 6 | CLEAN-03 | T-21-25 | No request to production | stub server | the `LIMIT-PROBE:` line and the default level's message against two local stubs | ✅ | ✅ green |
| 21-09-T1 | 09 | 7 | CI-01, CI-03 | T-21-27 | Only new ci/21-* branches | CI | old CI green on `ci/21-precut*` with 804, 712, 710 and Visual Regression PASS | ✅ | ✅ green |
| 21-09-T2 | 09 | 7 | CI-01, CI-02, CI-03 | T-21-26, T-21-29, T-21-46 | No variable of the job reaches a client chunk; the smoke step can't be weakened unnoticed | node, lint, selftest, build, e2e | shape check of ci.yml; `npm run lint`; `--only smoke-step:` against five weakened copies that must fail; build, budget and 25 smoke tests in the job's order; one commit with four files | ✅ | ✅ green |
| 21-09-T3 | 09 | 7 | CI-01, CI-02 | T-21-28 | N/A | node, lint | recovery part and new job names in the three documents | ✅ | ✅ green |
| 21-10-T1 | 10 | 8 | CI-01, CI-02 | T-21-32 | A new base is never set by Claude | CI | green push run on `ci/21-slim*`; `1841772 bytes in 24 files`; `25 passed` | ✅ | ✅ green |
| 21-10-T2 | 10 | 8 | CI-02, CI-03 | T-21-30, T-21-31 | The failing commit is on no other branch | CI | `ci/21-red-smoke*`: Build and Smoke and CI OK failure, all others success | ✅ | ✅ green |
| 21-11-T1 | 11 | 8 | CI-06 | T-21-34, T-21-35, T-21-36 | Advisory text is data; exceptions expire | selftest, node | `--only audit-gate:` with at least 20 cases; the maximum days equal Tim's number | ✅ | ✅ green |
| 21-11-T2 | 11 | 8 | CI-06 | T-21-33 | The audit step can't be weakened unnoticed | live run, node, lint | `npm run audit:gate` ends with OK; one audit step; severity equals Tim's | ✅ | ✅ green |
| 21-12-T1 | 12 | 8 | CI-07 | T-21-37 | Security updates are never delayed | node, lint | shape check of dependabot.yml with Tim's two values; his reply quoted in PROJECT.md; CI-07 and criterion 5 fit the cadence he chose | ✅ | ✅ green |
| 21-13-T1 | 13 | 9 | CI-01, CI-04 | T-21-40 | N/A | CI, unit, guard | green push run on `ci/21-final*` on top of `origin/main`; Jest with `guard:tests`; CI's count line equals the raised baseline | ✅ | ✅ green |
| 21-13-T2 | 13 | 9 | CI-02 | T-21-38 | Draft only; Tim merges | CI | seven named checks pass, none is red or pending; no open CodeQL alert in the changed lines of the pull request, or no analysis is recorded | ✅ | ✅ green |
| 21-13-T3 | 13 | 9 | CI-01 | T-21-39 | Every attempt is on record | API | three attempts within 420 s and 720 job-seconds | ✅ | ✅ green |
| 21-14-T1 | 14 | 10 | CI-02, CI-07, CLEAN-02 | T-21-43, T-21-47 | Nothing on main is re-run or promoted without Tim's words | API, e2e on production, human check | release and production deployment exist and come after the merge commit's CI OK; only CI OK required; no open alert; live service worker | ✅ | ✅ green |
| 21-14-T2 | 14 | 10 | CI-01, CI-04 | T-21-41, T-21-44 | One start, with Tim's words | checkpoint (blocking-human), API | five jobs of "Full suite (all)" green on main; closing pull request with four skipped heavy jobs | ✅ | ✅ green |
| 21-14-T3 | 14 | 10 | CI-08 | T-21-41, T-21-42 | Nothing deleted without his words or with work that is nowhere else | checkpoint (blocking-human), git | no `ci/*` branch left without his word; every tip on main or tagged; the trigger stays | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

*"File Exists": ✅ the command's tool or file exists, — no command. The full commands with their failure signals are in each plan's `<verify>`.*

### How the Rows Were Checked

| Checked by | Rows |
|------------|------|
| The suite on `b66ad88`, 2026-12-28: `npm run lint` (selftest 456 of 456), `npm run type-check`, Jest (2,950 tests), `guard:tests` (3,827, baseline 3,827), `audit:gate` | 21-01, 21-03-T2, 21-06, 21-07, 21-08-T1 and T2, 21-09-T2, 21-11 |
| The plans' own static, API and stub checks, run again on 2026-12-28, all exit 0 | 21-02, 21-03, 21-04-T2, 21-05-T2 (listing), 21-07-T2 and T3, 21-08, 21-09-T2 and T3, 21-11, 21-12, 21-14 |
| GitHub's runs on `main`: CI 52192856972 on `b66ad88` (build, 25 smoke tests, 1,841,772 B) and the full suite 52188086895 on `8fa447e` (804, 712, 710, Visual Regression, both budgets) | 21-01-T3, 21-05, 21-08-T2 (Firefox and WebKit), 21-09-T2 |
| The recorded run only, because the check reads a `ci/21-*` branch that is deleted or a pull request that is closed. The runs are in the SUMMARYs | 21-04-T1, 21-09-T1, 21-10, 21-13 |

One check needed a different input: 21-03-T1 compares `full-suite.yml` with the heavy jobs of `ci.yml`, and 21-09 removed those. Against the `ci.yml` of `1118af7`, the last one with them, it still passes.

---

## Wave 0 Requirements

- [x] `scripts/guards/selftest.mjs`: `--only TEXT` (21-01-T2), and a helper that edits the fixture's `ci-ok.jq` (GUARD-12, 21-07-T1)
- [x] `scripts/guards/lib/workflow-shell.mjs`: the stub `gh` answers the pull request call, and the variables it clears include `PR` (D-25, 21-07-T3)
- [x] `scripts/guards/__selftest__/test-count/`: listings with `every-test` and `smoke`, an orphan test, and smoke lists that are good, empty and unreadable (D-06, D-07, 21-06-T1)
- [x] `scripts/guards/__selftest__/visual-run/`: runs with `path`, and a run whose visual job was skipped (D-20, 21-03-T2)
- [x] `scripts/guards/selftest.mjs`: `gateWiringProblems` and the two `smoke-step:` cases (21-09-T2)
- [x] Audit fixtures from the captured npm shapes, and an npm stub that fails once (D-31, 21-11-T1)
- [x] A pure gate function for the photo LCP with its Jest test (D-37, 21-01-T3)

No framework install is needed.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions | Result |
|----------|-------------|------------|-------------------|--------|
| Tim's policy values and push permissions | CI-06, CI-07 | They are his to give | 21-02-T1: his literal reply and the six lines | ✅ 21-02-SUMMARY |
| Vercel holds production until the merge commit's own `CI OK`, then promotes it | CI-02 | Happens once, on the merge into `main` | 21-14-T1 reads the times afterwards from the merge commit's `Vercel` statuses, its production deployment and its `CI OK` | ✅ four merges: #178, #180, #181 and #179 (21-MAIN-RECORD) |
| First hand-started "Full suite (all)" run on `main` is green | CI-04 | `workflow_dispatch` needs the file on the default branch | Start it after the merge; record run id and SHA | ✅ run 52188086895 on `8fa447e`; the first try, 52182001518, was red in the photo gate and led to #180 |
| `dependabot.yml` is accepted by GitHub | CI-07 | There is no local validator | After the merge: repository Insights, Dependency graph, Dependabot; no error is shown for either ecosystem | ✅ GitHub's config check and both update jobs. Tim's look at the page is open: only it shows the monthly schedule |
| The first monthly Dependabot pull requests, grouped and one per group | CI-07 | They come on the first of the month after the merge, so after the phase closes | On that day: the open pull requests of `dependabot[bot]` match the groups of `dependabot.yml`. 21-14-T1 records them as not observed yet, and VERIFICATION keeps them as an open observation | ⬜ open, expected on 2027-01-01 |
| No CodeQL alert is open | CLEAN-02 | Alerts close only on `main` | `gh api 'repos/{owner}/{repo}/code-scanning/alerts?state=open'` returns an empty list after the merge | ✅ none open, read again on 2026-12-28 |
| `ci/*` branches are deleted | CI-08 | Needs Tim's OK at that time | The checks of D-44, then the deletion | ✅ all 36, after Tim's reply |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 90s (one selftest group; the whole lint run takes longer)
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-28. No gap was found. Two observations stay manual: the Dependabot page and the first monthly pull requests

## Validation Audit 2026-12-28

| Metric | Count |
|---|---|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |
