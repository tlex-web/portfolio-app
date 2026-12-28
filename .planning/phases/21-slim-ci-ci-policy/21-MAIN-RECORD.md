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

Branch deletion (Tim, 2026-12-28 his time): "yes, push the two tags and delete all 36 branches", his whole reply to "May I push the tags `archive/ci/21-full-suite` and `archive/ci/21-red-smoke`, and then delete all 36 `ci/*` branches on GitHub?"

Branches deleted: 36, tags: archive/ci/21-full-suite and archive/ci/21-red-smoke, kept: none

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

## Two Merges One Minute Apart

Tim merged #181 (`79cdaf01385a6d24fd5e5292550ce49a84595907`) at 00:08:52Z and #179 (`b66ad88c32eef72187940c67647d3bf9387fd1c5`) at 00:09:52Z on 2026-12-28. Their CI runs overlapped from 00:09:54Z to 00:12:09Z. Neither cancelled the other, and each release waited for its own `CI OK`:

| | #181, planning files only | #179, resend 6.48.0 to 6.50.0 |
|---|---|---|
| CI run | 52192740161, attempt 1, success | 52192856972, attempt 1, success |
| Start to the end of `CI OK` | 194 s | 211 s |
| Vercel waiting since | 00:09:36Z | 00:10:38Z |
| `CI OK` ended | 00:12:09Z | 00:13:25Z |
| Released | 00:12:11Z | 00:13:27Z |
| Production deployment | 8891019664 | 8891036615 |

**A docs-only push to `main` runs everything.** #181 changed five files, all under `.planning/`. Its pull request took the fast path (above), and its push to `main` got `docs_only=false` and ran all four heavy jobs, as Tim decided for CR-01. This is the first time it happened on `main`.

Both runs passed 25 smoke tests and measured 1,841,772 B of client JS in 24 files, so the resend update changed nothing there.

## The ci/* Branches

The 36 branches Tim was asked about, read from origin at 2026-12-27T23:53:50Z and again at 23:57:49Z with the same tips. None has an open pull request. "On main" means that the tip is an ancestor of `origin/main` at `8fa447ee8d1417e43114cf4fc8daefa14cce90e4`.

A branch can be made again from its SHA: `git push origin SHA:refs/heads/ci/NAME`.

| Branch | Full SHA | On main | Tag |
|--------|----------|---------|-----|
| ci/13-pw165 | cffcf99a9ba6928ddfba4ab3c0bd29e9120344be | yes | none |
| ci/14-08 | 55160a4049d8ce3c2f193d199546746bb1b96c85 | yes | none |
| ci/15-16 | 0b0660879ed760d14e40db9fde05a751b293f665 | yes | none |
| ci/16-18 | e96f26675448e276e91ebbbbb643ba0121a5aea9 | yes | none |
| ci/16-review-fixes | 285b6d5ac2918d49f496a5ca713d4ff148339136 | yes | none |
| ci/17-15 | 038a4cbe0de01f2a257f5cbfc4cb1eef2eb655d9 | yes | none |
| ci/17-review-fixes | 4d79f22e0654aa1963fdcbadf9b690ba566e6b28 | yes | none |
| ci/18-01 | f93a8889e3a53f205c54ff73aa6b548cc0352ee9 | yes | none |
| ci/18-04 | 48963a968e16bf242f15306b790665449fe8193d | yes | none |
| ci/18-05 | c24568d4c7ff5df51c46bbab1b50bf8503987ef4 | yes | none |
| ci/18-14 | 894435985ff4dc496ba12708f0cc6c9ceb4265be | yes | none |
| ci/18-20 | e0c8e3ade7d2446125b1f95e78b873d2addf6a17 | yes | none |
| ci/18-28 | fc16583135b56e440b3f16e8ed9af8ecf731a43c | yes | none |
| ci/18-29 | b6939ea8ecd2f095f82f703a893b80bd0150e4af | yes | none |
| ci/18-review-fixes | 3ffd31cf12965fc1b143032a9b1223f64c9ca9ec | yes | none |
| ci/19-01 | 879571eef0506d1bf15af7e48cc42091413089c6 | yes | none |
| ci/19-07 | db0804b67d0874f5398fb692f61e9acdd6cb2893 | yes | none |
| ci/19-08 | dd5e6eb77268f7c6e52f3da08bbacc4b627b81e2 | yes | none |
| ci/19-review-fixes | 5351b6e0c1a1a9cf185f8322efe583a381328be0 | yes | none |
| ci/19.1-01 | 8d94a3ae60390a0d75ecf4a6c7d559e216f625cd | yes | none |
| ci/19.1-03 | abead83d11759494d99a1b0679a208ad78449eda | yes | none |
| ci/20-01 | 78c8a82972453a5ee9a8cf481e1e60ec3e2fc647 | yes | none |
| ci/20-03 | 4d3d69e7b162b78f6cf0f160171749a112d0d7ae | yes | none |
| ci/20-03b | 161f169e0adc63f57489c462f9f8013ec69149f9 | yes | none |
| ci/20-04 | 706e8cc6d6d56a26474b97fc2d0ee0ef1eac4c95 | yes | none |
| ci/20-05 | 7ba3b47043c6bc22d6bbbec38cdac1f7ee81c79c | yes | none |
| ci/20-08 | 19d6bb7bfa63cf8dafef9445ed33ff773642b64f | yes | none |
| ci/20-09 | 9272e16a1ccf65127213529563e9372896c85d8a | yes | none |
| ci/20-10 | 411cae46e502c89e5cdedddf010c827289c0d83a | yes | none |
| ci/20-validate | 9d46370b2b6bb977980e2beb193aaa63787be8ca | yes | none |
| ci/21-final | a75601311f65cff9f9a49134751b1169db88c86f | yes | none |
| ci/21-final-b | 3f5fce3d0f4b802d17588e92cd177dbc21aa3fd0 | yes | none |
| ci/21-full-suite | aca667f11b588b3c04e2846128d6522146528855 | no | archive/ci/21-full-suite |
| ci/21-precut | 1118af75406c9beb7eb4e26a343946113f19f442 | yes | none |
| ci/21-red-smoke | 0dd05c8c9408baecf74760ef1fc8f26a739dcd47 | no | archive/ci/21-red-smoke |
| ci/21-slim | ab60e235d8b8127c9e6da2e2e1fe334c25f90f71 | yes | none |

The two tips that are not on `main` hold one throwaway commit each: `aca667f` started the full suite and the baseline workflow by push (21-04), and `0dd05c8` made one smoke test fail on purpose (21-10).

**The deletion.** Both tags were pushed by SHA and read back from origin first. Then the branches went one after the other, each after its tip was read again; none had moved. The last one was gone at 23:59:53Z, and no `ci/*` branch is left on origin. The `ci/**` trigger in `ci.yml` stays.

The other six branches had the same tips before and after: `main`, `gsd/phase-21-slim-ci-ci-policy` and four `dependabot/*`.

## Left for Tim

Nothing here was written to:

- #173 (Playwright 1.65.0 to 1.66.1) was still open then and is closed since. Its branch `dependabot/npm_and_yarn/playwright/test-1.66.1` is still there.
- Two branches without an open pull request: `dependabot/npm_and_yarn/production-dependencies-8bc86981af` and `dependabot/npm_and_yarn/sharp-0.35.0`.

## Not Observed

- The first monthly Dependabot pull requests: they come on the first of a month.
