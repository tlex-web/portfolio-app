# Phase 21: What Happened on `main`

Everything here was read from GitHub's API, the run logs and the live site on 2026-12-27. All times are UTC. Nothing on `main` was re-run or promoted for it. One workflow was started there: "Full suite", twice, once on each merge commit and each time after Tim's own OK.

Merge commit: #178, `1089c3d02b87786d474b2ba73a2e735d087f110e`, merged 2026-12-27T22:25:48Z, a merge commit with the parents `d5ce656` and `3f5fce3`

CI OK on main: success, run 52180966798 (push, attempt 1), ended 2026-12-27T22:29:09Z; 196 s from the run's start to the end of `CI OK`, 419 job-seconds; client JS 1,841,772 B in 24 files; smoke 25 passed

Vercel hold: waiting for checks since 2026-12-27T22:26:40Z, `CI OK` ended 2026-12-27T22:29:09Z, released 2026-12-27T22:29:10Z; production waited 150 s, and the GitHub deployment 8889633304 (Production) was created at 2026-12-27T22:29:11Z

Required checks: `CI OK` and no other, bound to GitHub Actions (integration 15368), ruleset 27216079

Open CodeQL alerts: none; the eleven (#8, #11 to #20) read `fixed` since 2026-12-27T22:27:43Z, and none was dismissed

Dependabot: config check "All changes look good" on the merge commit; one update job each for npm (run 52180968366) and GitHub Actions (run 52180969137) after the merge, both success; the npm job opened #179; the look at the Dependabot page is open and Tim's; first monthly pull requests: not observed yet

Full suite start (Tim, 2026-12-27): "Yes", his whole reply to "May I start the "Full suite" workflow with all parts once on `main` now?"

First full suite on main: red, run 52182001518 on 1089c3d02b87786d474b2ba73a2e735d087f110e, attempt 1; four of five jobs green, Performance Budgets failed. It is no phase-close record, so success criterion 4 stays open until a full run is green

Photo budget gate (Tim, 2026-12-28): "yes, accept the preview too and open the draft pull request", his whole reply to "Should I use option A, and may I push the fix to a new branch and open a separate draft pull request to `main` for it?"; option A was "The check also accepts this photo's own preview". Draft pull request: #180

Second merge: #180, `8fa447ee8d1417e43114cf4fc8daefa14cce90e4`, merged 2026-12-27T23:23:57Z, a merge commit with the parents `1089c3d` and `dc48d01`; its CI is green (run 52187691428, attempt 1); production waited from 23:24:39Z, `CI OK` ended 23:27:17Z, released 23:27:19Z

Second full suite start (Tim, 2026-12-28 his time): "merged #180, and yes to the full suite", his whole reply to "After your merge, may I start the "Full suite" workflow with all parts once on `main`?"

Full suite record: run 52188086895 on 8fa447ee8d1417e43114cf4fc8daefa14cce90e4, chromium 804, firefox 712, webkit 710, Visual Regression PASS, photo 4156 ms, Home 3080 ms, 23 minutes

Docs-only fast path: pull request #181, run 52190807892, 39 s to CI OK; Classify changes, Dependency Review and CI OK ran, and the four heavy jobs were skipped

## The Merge Commit's CI

| Job | Result | Duration |
|-----|--------|----------|
| Classify changes | success | 7 s |
| Lint and Type Check | success, selftest 456/456 | 161 s |
| Unit Tests | success, `jest 2941 + e2e 877 = 3818 (baseline 3818)` | 67 s |
| Build and Smoke | success | 159 s |
| Security Audit | success, no high or critical advisory in production | 19 s |
| Dependency Review | skipped, as on every push | |
| CI OK | success | 6 s |

## The Hold

The statuses with the context `Vercel` on the merge commit, oldest first:

| Time (UTC) | State | Text |
|------------|-------|------|
| 22:25:53 | pending | Vercel is deploying your app |
| 22:26:40 | pending | Waiting for checks to complete |
| 22:29:10 | success | Deployment has completed |

The live service worker shows the same from outside, because every build gets a new hash:

| Read at (UTC) | Build hash on www.tlui.de |
|---------------|---------------------------|
| 22:26:57, 17 s into the wait | `472e4f1e91e31a68`, the old release |
| 22:29:15, 5 s after the release | `2ac251d4a21f828e`, the new one |

`npm run test:prod-form -- service-worker.prod` passed against the new release (1 passed).

**What the API doesn't show:** the status says that Vercel waits for checks, not for which ones. That `CI OK` was the one follows from the times (the release came 1 s after it ended) and from the setting PROJECT.md names. The Vercel setting itself was not read.

## Dependabot

- **The file is accepted.** The plan expected no API for this, but the Dependabot app reports a check named `.github/dependabot.yml` on the merge commit: "Dependabot config file validation", success, "All changes look good", 0 annotations.
- **The jobs read the new file.** The npm job lists the groups `tailwind`, `development-dependencies` and `production-dependencies`, the Actions job lists `github-actions`, and both have a cooldown of 7 days. The npm job held back versions because of the cooldown.
- **Not visible in the logs:** the monthly schedule, and the two security groups, because these were version-update jobs. The page Insights, Dependency graph, Dependabot shows the schedule.
- **GitHub Actions:** nothing to update.
- **#179** came from the changed file at 22:27:22Z, not from the monthly schedule, so it doesn't count as a first monthly pull request. It moves resend from 6.48.0 to 6.50.0 in the group `production-dependencies`. Its title has the scope once, no reviewer is requested, and its `CI OK` is green (run 52181141580). It is open and was not touched.

## The First Full Suite

Run 52182001518, "Full suite (all)", started by hand at 22:34:51Z and finished at 22:55:05Z, 20 minutes. It was not re-run. On the same commit only `ci.yml` reported `CI OK` (run 52180966798).

| Job | Result | Details |
|-----|--------|---------|
| E2E Tests (chromium) | success | 804 passed |
| E2E Tests (firefox) | success | 712 passed |
| E2E Tests (webkit) | success | 710 passed |
| Visual Regression | success | 140 passed |
| Performance Budgets | **failure** (job 161361444077) | Home passed: 3,080 ms and 449,467 B. The photo page test failed |

**What failed.** The time is inside the budget: a median of 4,164 ms, with 4,600 ms allowed. The gate's check of the measured element failed (D-37, new in 21-01):

```
run 3: the LCP element is r004-011-1024.9536d78790.webp, the budget is for r004-011-1600.02d567de4f.avif
run 5: the LCP element is r004-011-1024.9536d78790.webp, the budget is for r004-011-1600.02d567de4f.avif
```

| Run | 1 | 2 | 3 | 4 | 5 |
|-----|---|---|---|---|---|
| Photo LCP | 4,164 ms | 4,168 ms | 4,128 ms | 4,172 ms | 4,128 ms |
| LCP element | AVIF 1600 | AVIF 1600 | WebP 1024 | AVIF 1600 | WebP 1024 |

**Why.** Both files are the same photo, `r004-011`. `components/photos/StagePhoto.tsx` stacks a 1024 WebP preview (163 KB) under the large AVIF (175 KB) in one box. Both load at the same time and arrive almost together. They paint at the same size, and a later picture replaces the LCP element only if it is larger, so the one that paints first wins.

Checked on this computer with the same profile and seven cold loads of the existing local build: both layers have the LCP size 115,772, the preview won six times and the large picture once, at 4,064 to 4,128 ms.

**What it is.** A flaw in the gate: it compares the photo and the width, and the width depends on that race. The site is not slower, and it isn't a runner fault. The ten samples of the two earlier runs in the container (52039294942, 52144189157) all named the AVIF, so the proof run in 21-04 passed. Phase 20's one local sample (20-07) had named the WebP, and the cause was not examined then (20-08-SUMMARY).

A repeat without a fix can pass or fail by chance. The fix needs its own pull request, then a new full run on `main` with a new OK.

## The Second Merge

`CI OK` held production again. The statuses with the context `Vercel` on the merge commit of #180:

| Time (UTC) | State | Text |
|------------|-------|------|
| 23:23:59 | pending | Vercel is deploying your app |
| 23:24:39 | pending | Waiting for checks to complete |
| 23:27:19 | success | Deployment has completed |

Production waited 160 s, and the release came 2 s after `CI OK` ended. The GitHub deployment 8890442321 (Production) was created at 23:27:19Z. The live service worker still had the old hash `2ac251d4a21f828e` at 23:24:46Z and the new one, `1c830c780e450bda`, at 23:27:20Z; `service-worker.prod` passed against the new release.

Its CI took 198 s to the end of `CI OK`, with 440 job-seconds: `jest 2950 + e2e 877 = 3827 (baseline 3827)`, selftest 456/456, client JS 1,841,772 B in 24 files, smoke 25 passed.

## The Green Full Suite

Run 52188086895, "Full suite (all)", started by hand at 23:27:34Z and finished at 23:50:49Z, attempt 1. On the same commit only `ci.yml` reported `CI OK` (run 52187691428). This run is the phase's record for success criterion 4.

| Job | Result | Details |
|-----|--------|---------|
| E2E Tests (chromium) | success | 804 passed |
| E2E Tests (firefox) | success | 712 passed |
| E2E Tests (webkit) | success | 710 passed |
| Visual Regression | success | 140 passed |
| Performance Budgets | success | Home 3,080 ms and 449,467 B; photo page 4,156 ms, 4,600 ms allowed |

| Run | 1 | 2 | 3 | 4 | 5 |
|-----|---|---|---|---|---|
| Photo LCP | 4,156 ms | 4,156 ms | 4,152 ms | 4,156 ms | 4,156 ms |
| LCP element | AVIF 1600 | AVIF 1600 | AVIF 1600 | AVIF 1600 | AVIF 1600 |

**What this doesn't show.** The large AVIF (`r004-011-1600.02d567de4f.avif`) won all five times, so the gate would have passed here without #180 as well. That it accepts the WebP preview is proven by the unit tests in `lib/__tests__/photo-lcp-gate.test.ts`, not by this run.

## Left for Tim

Nothing here was written to:

- #173 (Playwright 1.65.0 to 1.66.1) is still open. The npm job says "No update needed for @playwright/test 1.66.1", because `main` has that version, and it didn't close the pull request.
- Two branches without an open pull request: `dependabot/npm_and_yarn/production-dependencies-8bc86981af` and `dependabot/npm_and_yarn/sharp-0.35.0`.

## Not Observed

- Two merges shortly after one another: #178 and #180 came 58 minutes apart. Each got its own CI run and its own `CI OK`, but the runs didn't overlap, so nothing shows that neither would cancel the other.
- The first monthly Dependabot pull requests: they come on the first of a month.
