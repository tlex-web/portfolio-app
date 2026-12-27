---
phase: 21-slim-ci-ci-policy
reviewed: 2026-12-27T20:25:00Z
depth: standard
files_reviewed: 38
files_reviewed_list:
  - .github/workflows/ci.yml
  - .github/workflows/full-suite.yml
  - .github/workflows/visual-baselines.yml
  - .github/dependabot.yml
  - scripts/ci/ci-ok.jq
  - scripts/ci/classify-changes.mjs
  - scripts/ci/audit-gate.mjs
  - scripts/ci/audit-exceptions.json
  - scripts/ci/check-client-js.mjs
  - scripts/ci/check-snapshot-commit.mjs
  - scripts/ci/check-visual-run.mjs
  - scripts/guards/check-ci-gate.mjs
  - scripts/guards/test-count.mjs
  - scripts/guards/smoke-tests.json
  - scripts/guards/lib/workflow-shell.mjs
  - scripts/guards/selftest.mjs
  - scripts/terrain/fetch-trails.mjs
  - playwright.config.ts
  - package.json
  - e2e/audit.spec.ts
  - e2e/home-modes.spec.ts
  - e2e/not-found.spec.ts
  - e2e/photos.spec.ts
  - e2e/photos-lightbox.spec.ts
  - e2e/service-worker.spec.ts
  - e2e/helpers/client-module.ts
  - e2e/perf/photo-gate.ts
  - e2e/perf/photo-baseline.spec.ts
  - e2e/perf/home-baseline.spec.ts
  - e2e/prod/contact-form.prod.ts
  - lib/__tests__/photo-lcp-gate.test.ts
  - lib/__tests__/client-graph.test.ts
  - lib/__tests__/photos-hotspots.test.ts
  - data/__tests__/trail-profiles.test.ts
  - components/home/__tests__/summit.test.tsx
  - scripts/README.md
  - e2e/visual/README.md
  - .github/copilot-instructions.md
findings:
  critical: 1
  warning: 3
  info: 5
  total: 9
  necessity: 0
status: issues_found
---

# Phase 21: Code Review Report

**Reviewed:** 2026-12-27T20:25:00Z
**Depth:** standard
**Files Reviewed:** 38 (the list above; reviewed for what `origin/main...HEAD` adds or changes)
**Status:** issues_found

## Summary

The cut itself holds. The job ids in `ci.yml`, `ci-ok.needs`, the `IN(...)` list in `ci-ok.jq` and the selftest constants agree, and a failed, cancelled or unexpectedly skipped job turns `CI OK` red.

One path to a wrong green remains, on `main`. A docs-only merge that lands on top of a red merge commit gets a green `CI OK` without running any check, and Vercel then releases the code that failed. The classifier logic is older than this diff, but the new "When a release is stuck" section recommends the step that triggers it.

The audit gate can also report a clean audit without asking the registry, when an npm setting says so. The CI guard does not notice `continue-on-error` on the lint and unit-test jobs.

## Narrative Findings (AI reviewer)

## Critical Issues

### CR-01: A docs-only merge after a red merge commit releases the code that failed

**Classification:** BLOCKER
**File:** `.github/workflows/ci.yml:63-68`, `scripts/README.md:164-165`
**Issue:** On a push to `main` the classifier compares only with the previous tip. The comment gives the reason: "main moves only by merged PRs that CI OK gated". That is not enough, because the merge commit's own run can fail although its pull request was green:

- The ruleset has `strict_required_status_checks_policy: false` (read from the API), so two pull requests that are each green can break together on `main`.
- The new audit gate can turn red between the pull request and the merge.

The sequence that goes wrong:

1. Merge commit A holds code, and its run on `main` fails. Vercel holds A.
2. A pull request with only `.planning/` files is merged as commit B. This repo closes phases with exactly such pull requests (21-14, D-49).
3. B compares with A, so `docs_only=true`. Lint, unit tests, build, smoke and audit skip, and `ci-ok.jq` accepts the skips.
4. `CI OK` on B is green, and Vercel releases B, which contains all of A's code.

I ran the real "Classify the diff" block under the repo's own stub (`EVENT=push`, `REF=refs/heads/main`, a compare answer with one `.planning/` file):

```
Compared aaaaaaa1...bbbbbbb2: 1 file(s).
docs_only=true
reason=all 1 changed paths are docs-only; skipping the heavy jobs
```

The step makes one API call, the compare. It never asks how the previous tip's run ended.

The new README section leads into this. For "no run at all" it says "Or merge a further pull request, whose merge commit starts a run". If that pull request is docs-only, its run checks nothing and still releases the merge that never had a run. The row "failed for a real reason" doesn't warn either.

The classifier logic predates the diff, and D-15 keeps the fast path unchanged. But `CI OK` on `main` is what holds production, so this needs either a fix or Tim's explicit acceptance. I did not observe the Vercel release itself; that step follows from the README's description.

**Fix:** At minimum, correct the README in this phase:

```markdown
| failed for a real reason | fix it in a new pull request ... Until that is merged, merge no docs-only pull request: its run skips the checks, turns green and releases the broken code with it |
| no run at all ... | ... Or merge a further pull request that changes code. A docs-only one skips the checks and would release the unchecked merge |
```

The code fix is to allow the fast path on `main` only on top of a green tip, in the classify step before the compare call:

```bash
if [ "$EVENT" = push ] && [ "$REF" = refs/heads/main ]; then
  if ! gh api "repos/$REPO/commits/$BASE/check-runs?check_name=CI%20OK" > "$RUNNER_TEMP/tip.json" \
    || ! jq -e '[.check_runs[].conclusion] | length > 0 and all(. == "success")' "$RUNNER_TEMP/tip.json" > /dev/null; then
    echo "The previous tip has no green CI OK; running the full CI."
    echo "docs_only=false" >> "$GITHUB_OUTPUT"
    exit 0
  fi
fi
```

The job then probably needs `checks: read` (guard rule 6 bans only `write`), and the stub `gh` in `workflow-shell.mjs` must answer that path. Add cases for a red, a pending and a missing tip.

## Warnings

### WR-01: The audit gate passes without an audit when npm is set to `offline` or `package-lock=false`

**Classification:** WARNING
**File:** `scripts/ci/audit-gate.mjs:231`, `:295`, `:301`
**Issue:** With `offline=true`, npm sends no request and returns a valid report with zero findings. With `package-lock=false`, npm audits a freshly resolved tree instead of the committed lockfile. The gate accepts both.

I ran it in a temp folder on this repo's own `package-lock.json` from commit `ebc82bc`, which has a critical `cross-spawn` advisory in production. The bundled npm and the global 11.6.1 gave the same results:

| `.npmrc` | Result of the gate |
|----------|--------------------|
| none | `FAIL high or critical advisories in production: 3` (correct) |
| `offline=true` | `OK no high or critical advisory in production` |
| `package-lock=false` | `OK no high or critical advisory in production; ... development only 5` |
| `audit=false`, `omit[]=optional`, `omit[]=peer`, `audit-level=none` | `FAIL ... 3` (correct) |

The same happens through an environment variable such as `NPM_CONFIG_OFFLINE`. The repo tracks an `.npmrc`, empty today, so one line there would switch off the only production audit without a red run. The header lists only one thing "no script can see", a registry that answers with an empty report. This case is not that one, and it can be prevented. The script already overrides npm settings for the development call (`--include=dev`, line 300), but not here.

**Fix:** State both settings on the command line, where they win over `.npmrc` and the environment. I checked that they do: with both bad settings present, the flags bring the critical advisory back.

```js
[npm, 'audit', '--json', '--offline=false', '--package-lock=true', ...args]
```

Add a selftest case that the stub receives both flags.

### WR-02: Lint and unit tests can be set to ignore failures, and every guard stays green

**Classification:** WARNING
**File:** `scripts/guards/check-ci-gate.mjs:4-6`, `scripts/guards/selftest.mjs:2673-2675`, `:2732`; affected jobs at `.github/workflows/ci.yml:121` and `:149`
**Issue:** The guard's header promises that "no ci.yml job can escape the CI OK aggregate". `continue-on-error: true` on a job is such an escape: the job's failure no longer counts, and `needs.<id>.result` reads `success`. The selftest treats it as a fault, but only for the jobs that hold the client-JS, smoke and audit steps.

I added `continue-on-error: true` to `lint-and-typecheck` and `unit-tests` in a temp copy of `ci.yml`:

```
node scripts/guards/check-ci-gate.mjs --root <copy>          -> ci-gate: OK (exit 0)
GUARD_SELFTEST_WORKFLOW_DIR=<copy> node .../selftest.mjs     -> selftest: 441/441 cases passed
```

Those two jobs are most of what is left after the cut. They also run the guards and the test-count ratchet, so the protection would switch itself off. The limits in the header don't mention this. The old `ci.yml` had a step-level `continue-on-error: true` on its audit step, so it is a realistic edit here.

The three watched steps have a smaller hole of the same kind. A `shell: bash -c "bash {0} || true"` on the smoke and audit steps also passes all `smoke-step:` and `audit-gate:` cases, although the comment at `ci.yml:237` says lint fails when the step is "allowed to fail".

**Fix:** Add a line rule to the guard, like rule 20 for `concurrency`. `ci.yml` has no such key today, so it can be banned completely:

```js
/** Rule 21: a failure that is ignored never reaches CI OK. */
const CONTINUE_ON_ERROR = /(^|[\s{,])['"]?continue-on-error['"]?\s*:/;
ciLines.forEach((line, i) => {
  if (CONTINUE_ON_ERROR.test(line)) fail(CI_FILE, `line ${i + 1} sets continue-on-error; the failure would not reach CI OK`);
});
```

Add `shell` to the forbidden keys at `selftest.mjs:2732`, and give the rule its selftest cases (GUARD-12).

### WR-03: The stuck-release command doesn't show the SHA it says to look for

**Classification:** WARNING
**File:** `scripts/README.md:156`
**Issue:** The first step reads `gh run list --workflow ci.yml --branch main --limit 5   # find the SHA of the merge commit`. The output has no SHA. The real output has status, title, workflow, branch, event, run id, elapsed time and date:

```
completed  success  Merge pull request #177 from ...  CI  main  push  52109078791  20m14s  2026-12-27T12:32:51Z
```

This matters most in the last row, "no run at all". There the list still shows five runs, all of older merges, and nothing tells the reader that the newest one belongs to another commit. The next command then takes a `RUN_ID`, so somebody under pressure reads or re-runs the wrong run.

**Fix:** Print both SHAs, so the comparison is explicit:

```bash
git ls-remote origin refs/heads/main                    # the SHA of the merge commit
gh run list --workflow ci.yml --branch main --limit 5 --json databaseId,headSha,conclusion,displayTitle
                                                        # its run is the one with this headSha; none means no run
gh run view RUN_ID --log-failed                         # why it failed
```

## Info

### IN-01: `check-visual-run.mjs` gives the wrong advice with `--workflow ci.yml`

**File:** `scripts/ci/check-visual-run.mjs:200`
**Issue:** The `MISSING` line always says to start `full-suite.yml` with `part=visual`. The header sends commits from before Phase 21 to `--workflow ci.yml`, and those commits don't contain `full-suite.yml`, so the suggested command can't work for them. With another `--job` it names the wrong part.
**Fix:** Print the hint only when `args.workflow === 'full-suite.yml'` and the job is "Visual Regression".

### IN-02: The audit gate accepts a report whose counts and entries disagree

**File:** `scripts/ci/audit-gate.mjs:88-102`
**Issue:** `readReport` only checks that `metadata.vulnerabilities.total` is a number. A report with `{ high: 3, total: 3 }` and an empty `vulnerabilities` object passes with 0 blocking and 0 problems (run locally). The script has a "report was misread" check (`unexplained`), but it only looks at entries that exist. Today's npm doesn't write such a report, so this is a cheap extra safeguard.
**Fix:** Treat a `total` that differs from `Object.keys(report.vulnerabilities).length` as a problem.

### IN-03: The source of the 30-day rule points at a path that will move

**File:** `scripts/ci/audit-gate.mjs:61-66`
**Issue:** The comment names `.planning/phases/21-slim-ci-ci-policy/21-02-SUMMARY.md` as the record of Tim's rule. Phase folders move to `.planning/milestones/<version>-phases/` when a milestone closes, so the pointer breaks then.
**Fix:** Name the phase and the line ("21-02-SUMMARY, 'Advisory exceptions'") without the folder.

### IN-04: A unit test reads a `.planning/` file, which the fast path calls docs-only

**File:** `data/__tests__/overview.test.ts:122-128`, `scripts/ci/classify-changes.mjs:30`
**Issue:** The test reads `.planning/milestones/v2.1-phases/16-new-regions-alps-overview-data/16-OVERVIEW-SPIKE.md`. A pull request that moves or edits that file skips the unit tests and merges green. The next code change then fails for a reason that isn't its own, on its pull request or on `main`, where it holds the release. This predates the diff.
**Fix:** Copy the two licence sentences to a fixture outside `.planning/`.

### IN-05: The agent instructions still recommend the bare Playwright run

**File:** `.github/copilot-instructions.md:23`, `:41`, `:56`, `:180`
**Issue:** `scripts/README.md` now says to name a project, because a bare run executes every project and runs the smoke tests twice. This file still gives `npm run test:e2e` as the way to run the tests, four times. That bare run also includes the visual and perf projects.
**Fix:** Use `npm run test:e2e -- --project=chromium` there.

## Checked and found sound

- **Verdict:** `ci-ok.jq` fails on an empty or malformed input, on a failed or missing `changes`, and on `cancelled`. The step's exit code is jq's, because jq is last in the pipe.
- **Smoke step:** `PW_PREBUILT` counts only under `CI`, `reuseExistingServer` is false there, and a missing build or a second build fails. The `smoke` project lists 25 tests, the same ones as `smoke-tests.json`.
- **Audit parsing:** on six historical lockfiles of this repo the gate and npm agree each time on whether high or critical advisories exist. There was no false "misread" problem. HEAD is clean.
- **Exception dates:** UTC throughout, valid through the last day, 30 days pass and 31 fail, impossible dates are refused.
- **Untrusted text:** the pull request title is never printed and reaches the shell as data. Advisory titles always follow a prefix, and `##[` and control characters are neutralised. File names go to the classifier on stdin.
- **Guard and selftest:** `ci-gate: OK` on HEAD, and 441 of 441 selftest cases pass.
- **`check-visual-run.mjs`:** partial, running, cancelled and re-run cases behave as the header says.
- **Rewritten tests:** the photo LCP gate, the shared `isClientModule` expression, `withoutScripts`, the Wikipedia host check, the gradient expression and `stripTags` keep their strength.
- **Dependabot:** the groups, exclusions and comments fit together. Only GitHub can validate the file itself.

## Not verified

- **Two `CI OK` runs on one commit.** `a756013` has one from the push to `ci/21-final` and one from the pull request. The push run doesn't include the dependency review or the title check. If GitHub accepts the push run's green `CI OK` while the pull request's own run is still going, a merge is possible before those two checks finish. I could not test this without starting something on GitHub. Until it is known, wait for the pull request's own run before merging.
- **Vercel's behaviour** (hold, release after a re-run, Force Promote) was not observed.
- **The browser suites** were not run locally; the smoke suite's result comes from the green CI runs of this branch.

---

_Reviewed: 2026-12-27T20:25:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
