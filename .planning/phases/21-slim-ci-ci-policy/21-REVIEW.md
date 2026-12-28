---
phase: 21-slim-ci-ci-policy
reviewed: 2026-12-28T00:20:00Z
depth: standard
files_reviewed: 14
files_reviewed_list:
  - .github/copilot-instructions.md
  - .github/workflows/ci.yml
  - e2e/perf/photo-baseline.json
  - e2e/perf/photo-baseline.spec.ts
  - e2e/perf/photo-gate.ts
  - lib/__tests__/photo-lcp-gate.test.ts
  - package.json
  - scripts/README.md
  - scripts/ci/audit-gate.mjs
  - scripts/ci/check-visual-run.mjs
  - scripts/ci/classify-changes.mjs
  - scripts/guards/check-ci-gate.mjs
  - scripts/guards/selftest.mjs
  - scripts/guards/test-count.baseline.json
findings:
  critical: 1
  warning: 2
  info: 3
  total: 6
  necessity: 0
status: issues_found
---

# Phase 21: Code Review Report (second pass)

**Reviewed:** 2026-12-28T00:20:00Z
**Depth:** standard
**Files Reviewed:** 14, for what `git diff 5b8fcc4 HEAD` changes (HEAD is `b66ad88`)
**Status:** issues_found

The first pass is archived as `21-REVIEW.pass-1.md`. New findings continue its numbering.

## Summary

Six of the eight fixes close their finding: CR-01, WR-01, WR-03, IN-01, IN-02 and IN-03. WR-02 is closed only in part, IN-05 leaves a small rest, and IN-04 is still open.

- **CR-02 is the serious one, and it is older than this phase.** Checking the resend update showed that `lib/email.ts` ignores the error that the SDK returns. When a send fails, the visitor still reads that the message was sent, and the message is lost. The update from 6.48 to 6.50 neither causes nor changes this.
- **WR-04:** the new rule against `continue-on-error` runs only inside the lint job, so it can't stop the lint job from ignoring its own failure. `|| true` on lint, type check and unit tests passes every check.
- **WR-05:** since #180 the photo budget no longer notices a slower large picture, however slow it gets.

### Do the fixes close their findings?

| Finding | Closed? | Evidence |
|---------|---------|----------|
| CR-01 | yes | The step leaves with `docs_only=false` for `refs/heads/main` before anything else. Seen live: the docs-only merge `79cdaf0` (run 52192740161) ran all four heavy jobs |
| WR-01 | yes | Both audit calls get `--offline=false --package-lock=true`, and a selftest case reads the arguments |
| WR-02 | **in part** | See WR-04 |
| WR-03 | yes | The `gh run list` command prints `headSha` and `databaseId`; I ran it |
| IN-01 | yes | The start command appears only for "Visual Regression" in `full-suite.yml` |
| IN-02 | yes | Totals with more high or critical packages than the report lists fail the gate |
| IN-03 | yes | The comment no longer names the folder |
| IN-04 | **open** | See below |
| IN-05 | the four named places, yes | See IN-06 for the rest |

## Narrative Findings (AI reviewer)

## Critical Issues

### CR-02: A failed send is reported to the visitor as sent

**Classification:** BLOCKER (predates Phase 21; `lib/email.ts` is outside the file list and was read to judge the resend update)
**File:** `lib/email.ts:46-59`, with `app/api/feedback/route.ts:128-143`
**Issue:** `client.emails.send()` doesn't throw when a send fails. It returns `{ data: null, error }`, for an error answer from the API and for a broken network alike. `sendFeedbackEmail` discards the result and relies on `catch`. So the route logs `sent` and answers `200 { code: 'ok' }`, and the form says "Register signed".

I ran the real `lib/email.ts` in a temp folder with a replaced `fetch`, with resend 6.50.0 and 6.48.0. Both gave the same result:

```
401 invalid key -> resolved, the route answers 200 ok
429 quota       -> resolved, the route answers 200 ok
network down    -> resolved, the route answers 200 ok
```

This breaks the contract in `lib/contact/api-contract.ts:18` ("A send that fails is `send-failed`, never `ok`", D-02). Sending works today, so nothing looks wrong. An expired key, a used-up quota or a sender domain that is no longer verified would lose every message without a trace in the logs.

Three things hide it:

- `app/api/__tests__/feedback.test.ts:15` mocks `@/lib/email` whole, so no test runs `sendFeedbackEmail` itself.
- `e2e/contact-form.spec.ts:11-12` states that the dummy key in CI makes the route answer `send-failed`. The code does not do that.
- `e2e/prod/contact-form.prod.ts:183-187` takes a 200 as proof of a send.

**Fix:** Read the returned error, and keep `catch` for anything that does throw:

```ts
  let failure: string | null = null;
  try {
    const { error } = await client.emails.send({ /* unchanged */ });
    if (error) failure = error.name;
  } catch (error) {
    failure = error instanceof Error ? error.name : 'unknown';
  }
  if (failure !== null) {
    // Only the error name: the Resend error can echo the payload (D-04)
    console.error('Failed to send email via Resend:', failure);
    throw new Error('Failed to send feedback email');
  }
```

Add a unit test for `lib/email.ts` that mocks `resend` with `{ data: null, error: { name: 'validation_error' } }` and expects a rejection. `app/` and `lib/` are product code, so this belongs in its own pull request, as #176 and #177 did.

## Warnings

### WR-04: The lint and unit-test jobs can still ignore their failures (rest of WR-02)

**Classification:** WARNING
**File:** `scripts/guards/check-ci-gate.mjs:67-70`, `:517-519`; `.github/workflows/ci.yml:149-153`, `:179-183`; `scripts/guards/selftest.mjs:2785-2791`
**Issue:** Two ways are left.

**1. Rule 21 can't stop the case it was written for.** In CI the guard runs only in `npm run lint`, so only in the "Run ESLint" step of `lint-and-typecheck`. With `continue-on-error: true` on that step or job, the guard does fail, but GitHub ignores exactly that failure. `CI OK` then sees a success. The same holds for all other guards, the selftest included. Rule 21 works for the other jobs, and for a lint run on your own machine.

**2. Other ways to ignore a failure pass everything.** The wiring cases watch only the budget, smoke and audit steps. I changed temp copies of `ci.yml` and ran the real guard and the selftest's own `gateWiringProblems` on them:

| Change | Guard | Wiring check |
|--------|-------|--------------|
| `\|\| true` after lint, type check, Jest and the test-count ratchet | `ci-gate: OK` | 0 problems |
| `defaults: { run: { shell: 'bash -c "bash {0} \|\| true"' } }` on both jobs | `ci-gate: OK` | 0 problems |
| `continue-on-error: true` on the lint step | fails, but inside that step | 0 problems |

`21-REVIEW-FIX.md` mentions the `shell` gap. The header of the guard and its list of limits don't, and still promise that "no ci.yml job can escape the CI OK aggregate". I didn't try this on GitHub; the first point follows from where the guard runs.

**Fix:** Run the guard in the job that gives the verdict as well. It needs only Node's own modules, so no install:

```yaml
  ci-ok:
    steps:
      - uses: actions/checkout@v7
        with:
          sparse-checkout: |
            scripts/ci
            scripts/guards
            .github/workflows

      - name: The CI guard, outside the job it protects
        run: node scripts/guards/check-ci-gate.mjs
```

The guard accepts a `ci.yml` with this change (checked on a temp copy). Then add two line rules next to rule 21, each with its selftest cases: no `shell` key and no `|| true` in `ci.yml`. The file has neither today.

### WR-05: The photo budget no longer notices a slower large picture

**Classification:** WARNING
**File:** `e2e/perf/photo-gate.ts:7-12`, `:51-56`; `lib/__tests__/photo-lcp-gate.test.ts:145-148`
**Issue:** Accepting the preview is right, because either file can be the LCP element. But the two files race, and the one that paints first wins. So once the large picture gets clearly slower, the preview wins every run, and the gate measures only the preview.

With samples as they would look if the large picture took 20 s (preview at 4,128 ms in all five runs):

```
before #180: 5 problems; now: 0
```

Before #180 such a run failed, though with a message about the file. The header names a limit "in a run where the preview wins", which reads like a rare case. It is the normal case after any slowdown of the large picture. In the seven local loads in `21-MAIN-RECORD.md` the preview already won six times. That record shows Tim's yes to accepting the preview, but not that he was told about this side effect.

**Fix:** Measure the large picture itself, next to the LCP. In `measureLcp`, after the settle time:

```ts
const largeMs = await page.evaluate(() => {
  const img = document.querySelector<HTMLImageElement>('[data-stage-layer="large"] img');
  const entry = img && performance.getEntriesByName(img.currentSrc, 'resource')[0];
  return entry ? (entry as PerformanceResourceTiming).responseEnd : Number.NaN;
});
```

Record it per sample. Then either hold its median to a limit too, or log it only; that number is Tim's to set. At least change the header to: "a slower large picture never fails this gate, because the preview then wins".

## Info

### IN-04: A unit test reads a `.planning/` file, which the fast path calls docs-only

**Status:** still open, carried over from the first pass
**File:** `data/__tests__/overview.test.ts:122-128`, `scripts/ci/classify-changes.mjs:31`
**Issue:** The test reads `16-OVERVIEW-SPIKE.md` below `.planning/milestones/`. A docs-only pull request that moves the file or edits its two licence sentences skips the unit tests and merges green. Since the CR-01 fix its push to `main` runs them, so `main` turns red and the release waits. It is the only test that reads a file under `.planning/`; the other matches are comments or a URL.
**Fix:** Copy the two licence sentences to a fixture outside `.planning/`.

### IN-06: Two commands in the agent instructions still start every project

**File:** `.github/copilot-instructions.md:24`, `:157`
**Issue:** `npm run test:e2e:headed` runs all projects, visual and perf included, each in a visible browser. `npm run test:e2e:ui` names no project either. This is the rest of IN-05, and the fix report mentions it.
**Fix:** Add `-- --project=chromium` to both.

### IN-07: The new preview tests hold fixed file names, although the header says they come from the baseline

**File:** `lib/__tests__/photo-lcp-gate.test.ts:6-8`, `:157-159`, `:161-166`
**Issue:** The header says that page, files and run count come from `photo-baseline.json`, "so a changed baseline is tested as well". The new cases use `r004-011-1024...` and `r004-011-1600...` as fixed text. If the budget moves to another photo, the hash case and the case with the five real samples fail although the gate is right.
**Fix:** Derive the hash case from `preview`, as the older cases do with `replace()`. Give the case with the five real samples its own fixed baseline object.

## Checked and found sound

- **Resend update (#179):** I compared both published packages. For a string key the send path is unchanged; the new parts are an API key function and options for automations. The integrity hash in the lockfile matches the package, and the dependencies are the same. CI on `b66ad88` is green.
- **Classify step:** `develop`, `ci/` branches and pull requests keep their old comparison. The comments and `scripts/README.md` match the code.
- **Audit settings:** the two flags stand before the variable arguments and are stated in both calls.
- **Preview match:** photo, width and file type must all match, so the large picture's own 1024 AVIF and other photos are refused. Without the new field in the baseline, only the large picture passes.
- **Test-count baseline:** nine new cases, 2,941 to 2,950, and the recorded commit is on `main`.

## Not verified

- Jest, Playwright, the build and the whole selftest were not run, because another job was using this worktree. The statements about them come from reading the code, from single functions run in a temp folder and from the CI runs.
- The WR-01 fix was not run again against the npm registry. `21-REVIEW-FIX.md` has the results.
- No real email was sent.

---

_Reviewed: 2026-12-28T00:20:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
