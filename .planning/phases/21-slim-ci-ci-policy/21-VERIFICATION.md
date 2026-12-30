---
phase: 21-slim-ci-ci-policy
verified: 2026-12-28T00:27:40Z
status: passed
score: 10/12 must-haves verified
covered_files: [".github/copilot-instructions.md",".github/dependabot.yml",".github/workflows/ci.yml",".github/workflows/full-suite.yml",".github/workflows/visual-baselines.yml",".planning/phases/20-toolchain-baselines/20-VALIDATION.md",".planning/phases/21-slim-ci-ci-policy/21-01-PLAN.md",".planning/phases/21-slim-ci-ci-policy/21-01-SUMMARY.md",".planning/phases/21-slim-ci-ci-policy/21-02-PLAN.md",".planning/phases/21-slim-ci-ci-policy/21-02-SUMMARY.md",".planning/phases/21-slim-ci-ci-policy/21-03-PLAN.md",".planning/phases/21-slim-ci-ci-policy/21-03-SUMMARY.md",".planning/phases/21-slim-ci-ci-policy/21-04-PLAN.md",".planning/phases/21-slim-ci-ci-policy/21-04-SUMMARY.md",".planning/phases/21-slim-ci-ci-policy/21-05-PLAN.md",".planning/phases/21-slim-ci-ci-policy/21-05-SUMMARY.md",".planning/phases/21-slim-ci-ci-policy/21-06-PLAN.md",".planning/phases/21-slim-ci-ci-policy/21-06-SUMMARY.md",".planning/phases/21-slim-ci-ci-policy/21-07-PLAN.md",".planning/phases/21-slim-ci-ci-policy/21-07-SUMMARY.md",".planning/phases/21-slim-ci-ci-policy/21-08-PLAN.md",".planning/phases/21-slim-ci-ci-policy/21-08-SUMMARY.md",".planning/phases/21-slim-ci-ci-policy/21-09-PLAN.md",".planning/phases/21-slim-ci-ci-policy/21-09-SUMMARY.md",".planning/phases/21-slim-ci-ci-policy/21-10-PLAN.md",".planning/phases/21-slim-ci-ci-policy/21-10-SUMMARY.md",".planning/phases/21-slim-ci-ci-policy/21-11-PLAN.md",".planning/phases/21-slim-ci-ci-policy/21-11-SUMMARY.md",".planning/phases/21-slim-ci-ci-policy/21-12-PLAN.md",".planning/phases/21-slim-ci-ci-policy/21-12-SUMMARY.md",".planning/phases/21-slim-ci-ci-policy/21-13-PLAN.md",".planning/phases/21-slim-ci-ci-policy/21-13-SUMMARY.md",".planning/phases/21-slim-ci-ci-policy/21-14-PLAN.md",".planning/phases/21-slim-ci-ci-policy/21-14-SUMMARY.md",".planning/phases/21-slim-ci-ci-policy/21-MAIN-RECORD.md","components/home/__tests__/summit.test.tsx","data/__tests__/trail-profiles.test.ts","e2e/audit.spec.ts","e2e/helpers/client-module.ts","e2e/home-modes.spec.ts","e2e/not-found.spec.ts","e2e/perf/home-baseline.spec.ts","e2e/perf/photo-baseline.json","e2e/perf/photo-baseline.spec.ts","e2e/perf/photo-gate.ts","e2e/photos-lightbox.spec.ts","e2e/photos.spec.ts","e2e/prod/contact-form.prod.ts","e2e/service-worker.spec.ts","e2e/visual/README.md","lib/__tests__/client-graph.test.ts","lib/__tests__/photo-lcp-gate.test.ts","lib/__tests__/photos-hotspots.test.ts","package-lock.json","package.json","playwright.config.ts","scripts/README.md","scripts/ci/audit-exceptions.json","scripts/ci/audit-gate.mjs","scripts/ci/check-client-js.mjs","scripts/ci/check-snapshot-commit.mjs","scripts/ci/check-visual-run.mjs","scripts/ci/ci-ok.jq","scripts/ci/classify-changes.mjs","scripts/guards/__selftest__/audit-gate/reports.json","scripts/guards/__selftest__/test-count/list-25-two-projects.json","scripts/guards/__selftest__/test-count/list-25.json","scripts/guards/__selftest__/test-count/list-no-every-test.json","scripts/guards/__selftest__/test-count/list-orphan.json","scripts/guards/__selftest__/test-count/smoke-good.json","scripts/guards/__selftest__/visual-run/jobs-skipped.json","scripts/guards/__selftest__/visual-run/runs-no-ci.json","scripts/guards/__selftest__/visual-run/runs-partial.json","scripts/guards/__selftest__/visual-run/runs.json","scripts/guards/check-ci-gate.mjs","scripts/guards/lib/workflow-shell.mjs","scripts/guards/selftest.mjs","scripts/guards/smoke-tests.json","scripts/guards/test-count.baseline.json","scripts/guards/test-count.mjs","scripts/terrain/fetch-trails.mjs"]
covered_digest: "v5:sha256:910f7a95c1669263986f4b9a1d697537146b30db5f71a46e36ad428748c16dfc"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "On GitHub open Insights, Dependency graph, Dependabot"
    expected: "npm and GitHub Actions are both listed as monthly and show no configuration error"
    why_human: "Only this page shows the schedule GitHub read. The config check and both update jobs passed, but their logs don't show the schedule (21-14-PLAN human-check)"
  - test: "From 2027-01-01 look at the monthly Dependabot pull requests, and again after the next monthly run. Or accept this now as GitHub's own behaviour"
    expected: "One pull request per group as in dependabot.yml, Playwright alone. A second monthly run updates an open group pull request and opens no second one (21-12, backstop truth)"
    why_human: "insufficient_spec: GitHub does this on a schedule, and no run of it exists yet. A file in the repository can't prove it"
  - test: "When a security update arrives while a monthly group pull request is open, look at what Dependabot opens. Or accept this now as GitHub's own behaviour"
    expected: "The security update gets its own pull request at once (21-12, backstop truth)"
    why_human: "insufficient_spec: it needs a real advisory. Security updates are enabled and no alert is open, so nothing has happened yet"
  - test: "Confirm what rests on your own action: your replies quoted in 21-02-SUMMARY and 21-MAIN-RECORD, that you merged #178, #180, #181 and #179, and that nothing was re-run, started or deleted on main without your yes. Then accept the 28 plan prohibitions under 'Judgment-tier prohibitions' (all judged held)"
    expected: "Reply 'pass', or name the line that is wrong"
    why_human: "All 28 prohibitions are verification: judgment, so my verdicts are non-authoritative (unverified-prohibition, human review recommended). Git and GitHub show one identity for you and for Claude"
---

# Phase 21: Slim CI & CI Policy Verification Report

**Phase Goal:** Every pull request and push to `main` gets its `CI OK` in about 5 minutes from the basics plus a Chromium smoke suite, the full three-engine suite runs only when started by hand, and the guard, audit, Dependabot and branch policies fit a portfolio site, while `CI OK` stays the only required check and the production gate.
**Verified:** 2026-12-28
**Status:** passed. The report was written as human_needed (no gap; two things only Dependabot can show, one page only Tim can open, and 28 flagged judgment prohibitions); Tim answered its human items with "pass, all four checks hold" on 2026-12-28 (`21-UAT.md`)
**Re-verification:** No, initial verification

## Goal Achievement

All five success criteria hold in the code, in git and on GitHub. I found no gap. Four items are open for you: one look at the Dependabot page, two Dependabot behaviours that can't have happened yet, and your confirmation.

Code at `HEAD` (`7cc1df5`) equals `origin/main` (`b66ad88`) outside `.planning/`.

### Phase Close Record

**Three timed runs** (run 52163442162 on `a756013`, pull request #178; read again from the API):

| Attempt | Start (UTC) | To the end of `CI OK` | Job-seconds |
|---|---|---|---|
| 1 | 19:59:24 | 202 s | 418 |
| 2 | 20:03:16 | 203 s | 409 |
| 3 | 20:06:52 | 210 s | 396 |
| Limit | | 420 s | 720 |

**Vercel holds on `main`** (statuses, check runs and deployments, read again from the API; UTC):

| Merge commit | Waiting for checks | `CI OK` ended | Released | CI run |
|---|---|---|---|---|
| `1089c3d` (#178, the phase's own merge) | 2026-12-27 22:26:40 | 22:29:09 | 22:29:10 | 52180966798 |
| `8fa447e` (#180) | 2026-12-27 23:24:39 | 23:27:17 | 23:27:19 | 52187691428 |
| `79cdaf0` (#181) | 2026-12-28 00:09:36 | 00:12:09 | 00:12:11 | 52192740161 |
| `b66ad88` (#179) | 2026-12-28 00:10:38 | 00:13:25 | 00:13:27 | 52192856972 |

**First green full suite on `main`:** run 52188086895 on `8fa447ee8d1417e43114cf4fc8daefa14cce90e4`, "Full suite (all)", attempt 1. From the job logs: chromium 804, firefox 712, webkit 710, Visual Regression 140, Performance Budgets 2 passed (photo page 4,156 ms of 4,600, Home 3,080 ms).

The first start (run 52182001518 on `1089c3d`) was red in the photo budget gate. #180 fixed the gate.

### Observable Truths

| # | Truth | Status | Evidence |
|---|---|---|---|
| 1 | SC1: a code pull request gets `CI OK` within 7 minutes and 12 job-minutes in three runs, from the basics only; a docs-only pull request keeps the fast path | VERIFIED | The three runs above. `ci.yml` holds lint and type-check, unit tests, Build and Smoke, audit, dependency review, `changes` and `ci-ok`. Docs-only: run 52190807892 on #181, 39 s, the four heavy jobs skipped. Pushes to `main` took 194 to 211 s |
| 2 | SC2: a failing `@smoke` test turns `CI OK` red; the smoke suite covers what CI-03 names; a test fails if the minimum list shrinks | VERIFIED | Run 52159603986: one deliberate failure, Build and Smoke and `CI OK` failed, the rest passed. 25 pinned tests cover all 10 route templates and the 404 (app routes compared), axe, both journeys (step, Escape, focus on the figure), the contact error summary and the Home poster. My spot-check: a pinned test without its tag makes `guard:tests` exit 1 |
| 3 | SC3: Vercel holds production until the merge commit's own `CI OK`, then promotes; `CI OK` stays the only required check | VERIFIED | Table above. Ruleset 27216079 requires `CI OK` alone (integration 15368). No classic branch protection |
| 4 | SC4: the full suite runs green by hand and never reports `CI OK`; the guard enforces that shape; baseline and zero-diff tools work; written list; no test deleted | VERIFIED | Run 52188086895 above. `full-suite.yml` has `workflow_dispatch` only and no job named `CI OK`. My spot-checks and mutation run below. `check-visual-run.mjs` prints PASS for `8fa447e`. Baseline workflow run 52144188989. List in `scripts/README.md`, "Full suite (manual)". Count 3,802 to 3,827, never down; removed test lines came back with a tag |
| 5 | SC5: audit gate; Dependabot grouped and monthly; 11 CodeQL alerts; limit probe; `ci/*` branches | VERIFIED (see "Dependabot" below) | Gate spot-checked. `dependabot.yml` is monthly for both, grouped, no `reviewers`, Playwright in no group; security updates enabled. Alerts #8 and #11 to #20 read `fixed`, none dismissed, 0 open. Probe run against a local stub. No `ci/*` branch on origin; 34 of 36 tips on `main`, the other two tagged |
| 6 | 21-01: the ratchet counts what CI counts; the photo gate judges what it measured; the allowance is enforced; no silent exit through a link | VERIFIED | Real listing: 877 e2e tests. `photo-gate.ts` checks status, page, element and run count. 456/456 selftest and 2,950 Jest tests in CI on `b66ad88` |
| 7 | 21-07 (D-25): a pull request title with a skip marker fails `changes`, and so `CI OK` | VERIFIED | Step "No skip marker in the pull request title"; the selftest runs that block under a stub `gh`; it passed on #178 |
| 8 | 21-02: your five values are recorded and built | VERIFIED | 30 days (`MAX_EXCEPTION_DAYS`), `moderate`, cooldown 7 days, Actions monthly. The list is empty |
| 9 | 21-04 (D-40): the open gaps of Phase 20 are closed, and the full suite enforces the photo LCP budget (deferred by 20-VERIFICATION) | VERIFIED | `20-VALIDATION.md`: G2 to G4 resolved, `nyquist_compliant: true`. The budget passed in the Performance Budgets job on `main` |
| 10 | 21-14 (backstop): two merges close together each get their own run and `CI OK`, and neither cancels the other | VERIFIED | Observed: runs 52192740161 and 52192856972 overlapped on `main`, both attempt 1 and success, each release after its own `CI OK` |
| 11 | 21-12 (backstop): a second monthly run updates the open group pull request | UNCERTAIN (insufficient_spec) | No second monthly run yet. See Human Verification |
| 12 | 21-12 (backstop): a security update gets its own pull request while a group pull request is open | UNCERTAIN (insufficient_spec) | No security update yet. See Human Verification |

**Score:** 10/12 truths verified (0 present, behavior-unverified). The two others are not failures. They are GitHub behaviour that no run has shown.

### Dependabot: how the open observations weigh

CI-07 and SC5 ask for a configuration and its effect. The configuration is in place and GitHub accepted it: the check `.github/dependabot.yml` passed on `1089c3d`, both update jobs (52180968366, 52180969137) succeeded, and #179 came out as a group with the scope once and `CI OK` green. #179 came from the changed file, not from the schedule.

So I don't count this as a gap. No work in this phase can bring 2027-01-01 forward. It is an observation to make, not code to write.

### Required Artifacts and Key Links

`verify.artifacts` and `verify.key-links` over all 14 plans: 32 of 32 links are wired. 26 of 27 artifacts pass. The one miss is expected: 21-01 wants `3802` in the baseline file, and later plans raised it to 3,827. Data-flow trace: not applicable, the phase renders no data.

### Behavioral Spot-Checks

All on temporary copies or a local stub. The working tree did not change.

| Behavior | How | Result | Status |
|---|---|---|---|
| Guard accepts the real workflows | `check-ci-gate.mjs` on a copy | `ci-gate: OK` | PASS |
| Guard rejects `workflow_dispatch`, `schedule`, `concurrency`, a second `CI OK`, a missing need | Five changed copies | Each exit 1 with one matching line | PASS |
| GUARD-12: every failure call has a case | Each of the 33 `fail(` calls disabled in turn, `selftest --only ci-gate:` | Control 128/128; 33 caught, none unnoticed | PASS |
| Ratchet and smoke pin | `test-count.mjs` with the real listing, then with one extra pinned key | 3,827 = baseline, OK; then exit 1 naming the test | PASS |
| Audit gate | `evaluate` on the fixtures | Clean OK; production high and critical FAIL; moderate and development only warn | PASS |
| Failed audit call | `main` with a stub npm that prints an error page | Two retries, exit 2 | PASS |
| Limit probe (CLEAN-03) | Playwright against a local stub, 429 from request 1 and from 5 | `LIMIT-PROBE: 429 on request 1` and `5`, `Retry-After 3540 s` | PASS |
| Zero-diff tool (CI-05) | `check-visual-run.mjs --sha` | PASS for `8fa447e` and `1089c3d`; MISSING for `b66ad88`, which had no full run | PASS |

No request went to the live site. Jest, the browser suites and the whole selftest were not run again here; CI ran them on `b66ad88`. No probe scripts exist (`scripts/**/probe-*.sh`).

### Requirements Coverage

| Requirement | Source Plans | Status | Evidence |
|---|---|---|---|
| CI-01 | 09, 10, 13, 14 | SATISFIED | Truth 1. Pushes to `main` run all checks and no dependency review, as asked |
| CI-02 | 07, 09, 10, 13, 14 | SATISFIED | Truths 3, 10 |
| CI-03 | 05, 06, 09, 10 | SATISFIED | Truth 2 |
| CI-04 | 01, 03, 04, 06, 13, 14 | SATISFIED | Truth 4 |
| CI-05 | 01, 03, 04 | SATISFIED | Truth 4 |
| CI-06 | 02, 11 | SATISFIED | Truths 5, 8 |
| CI-07 | 02, 12, 14 | SATISFIED as configured; the schedule's effect is open | Truths 5, 11, 12 |
| CI-08 | 14 | SATISFIED | Truth 5 |
| GUARD-11 | 07 | SATISFIED | Truth 4, spot-checks |
| GUARD-12 | 07 | SATISFIED | Mutation run |
| CLEAN-02 | 08, 14 | SATISFIED | Truth 5 |
| CLEAN-03 | 08 | SATISFIED | Stub run |

No orphaned requirement: REQUIREMENTS.md maps exactly these 12 to Phase 21.

### Review findings weighed against the criteria

**WR-04, lint and unit tests can still ignore their failures.** No criterion is unmet. Today's `ci.yml` has no `|| true`, and GUARD-11 names triggers, `concurrency` and other workflows, which all hold. It is still a real hole: on a copy I changed the step to `npm run guard:tests || true`, and the guard said `ci-gate: OK`. That edit would also switch off the smoke pin and the test-count ratchet without a red run. Warning.

**WR-05, a slower large picture never fails the photo budget.** No criterion is unmet. The budget specs run green, and the LCP budget is still enforced on what the browser reports as LCP. But the budget no longer bounds the large picture's load time. Your quoted yes accepts the preview; the record does not show that you were told this effect. Warning, and yours to decide.

**CR-02, a failed send is shown as sent.** Not part of this phase: `lib/email.ts` is unchanged since `d5ce656`. I read it, and it does drop the result of `client.emails.send()`. It can lose real messages. Fix it soon in its own pull request.

### Points of judgement

- **Smoke list (SC2):** the check fails when a pinned test stops running as smoke. Removing the tag and the key in one commit passes; that shows as a diff, as D-06 intends.
- **"Failed requests" (SC2):** the audit has no `requestfailed` listener. It catches them through Chromium's console errors, image statuses and a check of every same-origin link. A request that is only aborted would not show.
- **D-15:** you changed it on 2026-12-27. Pushes to `main` run everything; the fast path holds for pull requests, `ci/` branches and `develop`.
- **Vercel setting:** the status says that Vercel waits for checks, not for which. The times show it was `CI OK`. The setting itself was not read.

### Judgment-tier prohibitions (non-authoritative; unverified-prohibition, human review recommended)

| # | Plan: prohibition | Judgment and basis |
|---|---|---|
| 1 | 01: no lowered or hand-edited test baseline | Held. 3656, 3802, 3818, 3827 |
| 2 | 01: no budget number changed | Held. `client-js-budget.json` unchanged; the photo baseline gained only the preview file name |
| 3 | 02: no approval written without your reply | Held by the record only |
| 4 | 02: a yes to pushes is no yes to more | Held by the record only |
| 5 | 03: no partial run shown as the full record | Held. Run name, README and checker |
| 6 | 03: no automatic start of the full suite | Held. `workflow_dispatch` only |
| 7 | 04: no repeated proof run, no relaxed budget | Held. One proof run (52144189157), 4,600 ms unchanged |
| 8 | 04: no Phase 20 gap closed on local evidence alone | Held. G4 cites the container run |
| 9 | 05: no test weakened or split for smoke | Held. The diffs add tags and one row flag |
| 10 | 05: no title changed, no spec moved | Held. 877 before and after |
| 11 | 06: smoke list does not shrink unnoticed | Held. 25 keys |
| 12 | 06: list from the real listing | Held by the record; all 25 keys run in smoke |
| 13 | 07: title never printed | Held. No line prints it |
| 14 | 07: no rule weakened, no case dropped | Held. The removed case names are rewrites for the new job set and CR-01 |
| 15 | 08: no CodeQL dismissal | Held. `dismissed_at` null on all 11 |
| 16 | 08: no probe run on production without your word | Held by the record only |
| 17 | 09: no check lost from `CI OK` without a new home | Held. E2E and visual are in `full-suite.yml`; the two audit steps are one gate |
| 18 | 09: client-JS base, cap and step unchanged | Held. 1,841,772 B in CI |
| 19 | 10: no pull request or merge of the red branch | Held. `0dd05c8` is not on `main` |
| 20 | 10: no base reset | Held |
| 21 | 11: no exception, longer limit or lower severity | Held. Empty list, 30, `moderate` |
| 22 | 11: an unreachable registry is never clean | Held. Spot-check; the one blind case is in the header |
| 23 | 12: no delayed security update | Held. Cooldown and schedule apply to version updates |
| 24 | 12: ignore block unchanged | Held. Compared |
| 25 | 13: no slow or red timed run left out | Held. All three attempts listed |
| 26 | 13: no merge or ready mark by Claude | Held by the record only |
| 27 | 14: nothing re-run, started or deleted before your reply | Held by the record only |
| 28 | 14: no hold claimed without the times | Held. API times equal the record |

### Test Quality Audit

No disabled, skipped or focused test in the changed files. No circular proof found: the smoke list and the budgets are pins taken from the system itself, which is their purpose. The new gates have value-level or behavior-level cases.

### Anti-Patterns Found

| File | Pattern | Severity | Impact |
|---|---|---|---|
| `scripts/guards/check-ci-gate.mjs` | `\|\| true` and a default shell on lint and unit jobs pass | Warning | WR-04 |
| `e2e/perf/photo-gate.ts` | The preview winning hides a slow large picture | Warning | WR-05 |
| `data/__tests__/overview.test.ts` | Reads a `.planning/` file | Info | IN-04 |
| `.github/copilot-instructions.md` | Two commands still start every project | Info | IN-06 |
| `lib/__tests__/photo-lcp-gate.test.ts` | Fixed file names in the new cases | Info | IN-07 |

No `TBD`, `FIXME` or `XXX` in the phase's changed files.

### Decision Coverage

All trackable CONTEXT.md decisions are honored by shipped artifacts (49/49).

### Human Verification Required

Four items, detailed in the frontmatter:

1. **Dependabot page:** both ecosystems monthly, no error.
2. **Monthly pull requests:** grouped, and updated in place by the next run. You can accept this as GitHub's behaviour instead of waiting.
3. **Security update beside a group pull request:** its own pull request. You can accept this too.
4. **Confirm** your own actions and the 28 prohibition verdicts.

### Open items that are not phase gaps

- **CR-02**, the contact form. The most urgent item in this list.
- **WR-04, WR-05, IN-04, IN-06, IN-07** are `open` in `21-REVIEW-DISPOSITION.md`.
- #181 is already merged and the phase branch is gone from origin. The commits after `b66ad88` (review, security, validation and this report) are local and need a new pull request. STATE.md still says that #181 waits.
- Three `dependabot/*` branches are left on origin.
- The selftest leaves temporary folders behind (`deferred-items.md`).
- `main` moved to resend 6.50.0 after the green full run. That minor update is not on the list that calls for a new run.

### Gaps Summary

No gap. The status is `human_needed` because of one look that only the Dependabot page offers, two backstop truths that no run has shown, and prohibitions that may not pass silently.

### Not checked

- The Dependabot page, and the Vercel project settings.
- Who merged, started or deleted anything, and your replies beyond their quotes.
- The red proofs of the rewritten CodeQL tests, and the comparison of the 70 baseline pictures.
- A real email send.
