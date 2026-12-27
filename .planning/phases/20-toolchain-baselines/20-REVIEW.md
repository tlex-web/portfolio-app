---
phase: 20-toolchain-baselines
reviewed: 2026-12-27T03:18:24Z
depth: standard
files_reviewed: 17
files_reviewed_list:
  - .github/workflows/ci.yml
  - .github/workflows/visual-baselines.yml
  - e2e/audit.spec.ts
  - e2e/case-study.spec.ts
  - e2e/perf/photo-baseline.json
  - e2e/perf/photo-baseline.spec.ts
  - e2e/roadmap.spec.ts
  - lib/__tests__/metadata.test.ts
  - lib/metadata.ts
  - package-lock.json
  - package.json
  - playwright.config.ts
  - scripts/README.md
  - scripts/ci/check-client-js.mjs
  - scripts/ci/client-js-budget.json
  - scripts/guards/selftest.mjs
  - scripts/guards/version-floors.json
findings:
  critical: 0
  warning: 4
  info: 4
  total: 8
  necessity: 0
status: issues_found
---

# Phase 20: Code Review Report

**Reviewed:** 2026-12-27T03:18:24Z
**Depth:** standard
**Files Reviewed:** 17 (`package-lock.json` only for damage and override reach)
**Status:** issues_found

## Summary

Scope: `git diff origin/main HEAD -- . ':!.planning' ':!*.png'` at `7bc26c5`.

The client-JS gate works in CI as shipped. Three things weaken it: nothing notices if its step is removed or gets `--report-only` (WR-02), the per-phase allowance is not enforced (WR-03), and a linked path makes it exit 0 without output (WR-04).

The photo LCP gate has one proven false pass: it passes when the photo page answers HTTP 500 (WR-01).

None of the findings has to be fixed before the pull request is merged. WR-01 and WR-02 should be fixed before or together with Phase 21's move of the two gates.

## Warnings

### WR-01: The photo LCP gate passes on an error page, a missing image or a different photo

**Classification:** WARNING
**File:** `e2e/perf/photo-baseline.spec.ts:99`, `:111`, `:130`, `:155-158`, `:205-211`
**Issue:** The gate checks only that the LCP is a finite number above 0 and at most the budget. It never checks what was measured:

- `page.goto` (`:99`) ignores the response, so a 404 or 500 page counts as a sample.
- `photoLcpFile` is recorded, but an empty value (a text element, `:111`) is accepted. If the photo does not load, the LCP falls back to text, which is faster than the image.
- `page` and `photoLcpFile` in `e2e/perf/photo-baseline.json:4-5` are never read. `photoPath` comes from the photo data (`:57`, `:130`), so if another Zermatt photo becomes the only film scan, the budget is applied to a page it was not measured on.

Proven: with a local stub that answers HTTP 500 and a heading on every photo URL, the unchanged spec (`PW_PROD=1 PW_REUSE=1 PHOTO_LCP_RUNS=1 --project=perf`) reported `photo 212 ms []` and `1 passed`, exit 0.

HOME-08 has the same unchecked `goto` (`e2e/perf/home-baseline.spec.ts:160`), but its "every sample must stay in 3d" assertion rejects an error page.

**Fix:**
```ts
// measureLcp
const response = await page.goto(url, { waitUntil: 'load', timeout: 120_000 });
expect(response?.status(), `${url} must answer 200`).toBe(200);

// at the gate, after the JSON is written
const baseline = JSON.parse(
  fs.readFileSync(path.join(configDir, 'e2e/perf/photo-baseline.json'), 'utf-8')
) as { photoLcpBudgetMs: number; photoLcpFile: string; page: string };
expect(photoPath, 'PERF-04: the budget was measured on this page').toBe(baseline.page);
// Compare the name before the content hash, so a re-encode does not fail the gate.
const stem = (file: string) => file.split('.')[0];
expect(
  samples.map((s) => stem(s.photoLcpFile)),
  'PERF-04: the LCP element must be the photo in every run'
).toEqual(samples.map(() => stem(baseline.photoLcpFile)));
```
The stem includes the width (`r004-011-1600`), so a changed `sizes` value also fails and asks for a new measurement. The status assertion throws before the JSON is written, so to keep the evidence for that case, record the status in the sample and assert it at the gate.

### WR-02: No guard notices when the client-JS step is removed or made report-only

**Classification:** WARNING
**File:** `.github/workflows/ci.yml:309-310`, `scripts/guards/check-ci-gate.mjs`, `scripts/guards/selftest.mjs:2415-2578`
**Issue:** The selftest covers the script, but nothing covers the step that runs it. Outside the script itself, `budget:client-js` occurs only in `ci.yml`, `package.json` and `scripts/README.md`.

Proven on a copy of the repo: `check-ci-gate.mjs --root <copy>` prints `ci-gate: OK` with the step intact, with ` -- --report-only` added, and with the step deleted.

So PERF-03 can disappear with `CI OK` still green. Phase 21 rewrites this job, and GUARD-11 as written in `.planning/REQUIREMENTS.md:23` covers triggers, concurrency and who reports `CI OK`, not this step.

**Fix:** Add a rule to `check-ci-gate.mjs`. A job listed in `ci-ok.needs` must have a step whose `run` is exactly `npm run budget:client-js`, after the step that runs `npm run build`, with neither `continue-on-error` nor `if:`. Also require `package.json` `scripts["budget:client-js"]` to equal `node scripts/ci/check-client-js.mjs`. Add selftest cases for the step being missing, report-only, and before the build. An exact match also rejects a pipe such as `| tee`, which would hide the exit code (see the Phase 21 notes).

### WR-03: `perPhaseAllowanceBytes` is checked for type but never enforced

**Classification:** WARNING
**File:** `scripts/ci/check-client-js.mjs:69-79`, `:104`; `scripts/ci/client-js-budget.json:11`
**Issue:** The script requires a valid `perPhaseAllowanceBytes` and then never uses it. The cap is the base plus whatever the allowance lines say. `.planning/PROJECT.md:313` records the rule as one line of 4,096 B per feature phase.

Proven: a budget with `perPhaseAllowanceBytes: 4096` and two lines for phase 22, one of 999,999 bytes and one of 5 bytes without a `reason`, exits 0. It prints `allowance: phase 22, 5 bytes, undefined` and `OK 995005 bytes left under the cap`.

A typing slip (40,960 for 4,096) or a second line for the same phase therefore raises the cap unnoticed, while the field suggests that it is limited.

**Fix:** Extend `budgetProblem`:
```js
const seen = new Set();
for (const [i, line] of budget.allowances.entries()) {
  if (line.bytes > budget.perPhaseAllowanceBytes) {
    return `allowances[${i}].bytes is ${line.bytes}, over perPhaseAllowanceBytes ${budget.perPhaseAllowanceBytes}`;
  }
  if (typeof line.phase !== 'string' || !line.phase || typeof line.reason !== 'string' || !line.reason) {
    return `allowances[${i}] needs a phase and a reason`;
  }
  if (seen.has(line.phase)) return `phase ${line.phase} has two allowance lines`;
  seen.add(line.phase);
}
```
Run it after the number check, and add a selftest case for each branch. If a larger line should stay possible, delete the field and say so in the header instead.

### WR-04: The client-JS check exits 0 without output when started through a linked path

**Classification:** WARNING (low likelihood: CI does not use a linked path today)
**File:** `scripts/ci/check-client-js.mjs:207`
**Issue:** `import.meta.url` holds the real path, while `process.argv[1]` keeps the path as typed. If any folder in it is a symlink or a Windows junction, the two differ, `main()` never runs and Node exits 0.

Proven: through a junction to `scripts/ci`, a budget that is 4,999 bytes too small gives no output and exit 0. The direct path gives `FAIL 4999 bytes over the cap` and exit 1.

This contradicts the header's "never a pass" (`:37-38`). The same line in `scripts/ci/check-visual-run.mjs` predates the phase and has the same gap.

**Fix:**
```js
if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  process.exitCode = main();
}
```

## Info

### IN-01: The `parse5@^7.2.1` override is redundant

**File:** `package.json:129-130`
**Issue:** npm applies an override when the requested range overlaps the key (`semver.intersects` in `@npmcli/arborist/lib/override-set.js:112`). jsdom's `^7.2.1` overlaps `^7.0.0`, so `parse5@^7.0.0` already covers both consumers. Two lines now have to be kept in step.
**Fix:** Keep only `"parse5@^7.0.0": "8.1.1"`, confirm the lockfile does not change, and update `20-ADVISORIES.md:123`.

### IN-02: Three comments still justify workarounds with the Firefox 159 crash

**File:** `e2e/photos-region.spec.ts:905`, `:980`, `:1067` (not in the diff)
**Issue:** They say in the present tense that a role lookup by name crashes Firefox 159. The phase removed the `@firefox-43967` tag because that crash is gone under Playwright 1.66.1, so the stated reason has lapsed. The locators themselves still work.
**Fix:** Put the comments in the past tense ("crashed Firefox 159 under Playwright 1.65, fixed in 1.66.1"), or switch the locators back to roles.

### IN-03: Comments and a step name still describe the perf suite as Home only

**File:** `.github/workflows/visual-baselines.yml:67`, `playwright.config.ts:10-14`, `:151-153`
**Issue:** The step is called "Record Home performance baseline", and both config comments mention only HOME-08. The suite now also holds the PERF-04 gate. Someone moving "the Home baseline" in Phase 21 could overlook the photo gate.
**Fix:** Name PERF-04 and `e2e/perf/photo-baseline.json` in all three places, for example "Run the performance budgets (HOME-08, PERF-04)".

### IN-04: The `nextjs-build` artifact is never uploaded (older than this phase)

**File:** `.github/workflows/ci.yml:312-317`
**Issue:** `actions/upload-artifact` skips hidden paths by default, and `.next/` is one. Runs 52037099794, 52044682777 and 52046943621 all log "No files were found with the provided path: .next/. No artifacts will be uploaded." The step stays green because a missing path is only a warning.
**Fix:** Delete the step if nothing needs the artifact. Otherwise set `include-hidden-files: true` and `if-no-files-found: error`, and exclude `.next/cache`.

## What Phase 21 could break when it moves the gates

These are not defects today.

**Silent (green although nothing is checked):**

- **Client JS, pipe:** without `shell: bash`, a GitHub Actions `run` step does not set `pipefail`. `npm run budget:client-js | tee report.txt` would pass over the cap.
- **Client JS, step lost or weakened:** see WR-02.
- **Client JS, changed output folder:** the check has only an upper limit. If a Next.js upgrade moves part of the JS out of `.next/static/chunks`, the sum drops and the check passes with a large "bytes left". The printed file count against the base is the only hint.
- **Photo gate, wrong project:** `chromium`, `firefox` and `webkit` all ignore `perf/` (`playwright.config.ts:112`, `:119`, `:129`). A full suite built only from those three never runs the gate and stays green. Keep `--project=perf`, and keep the artifact step with `if-no-files-found: error` (`visual-baselines.yml:95-102`), which fails when the spec did not run.
- **Photo gate, retries:** the `perf` project sets `retries: 0`, but a `--retries` flag on the command line overrides it (`node_modules/playwright/lib/common/index.js:636`). A retry gives the median a second chance and overwrites the JSON of the failed attempt.
- **Photo gate, fewer runs:** `PHOTO_LCP_RUNS=1` in the workflow would apply the budget to a single sample. The spec does not compare `RUNS` with `runs` in the baseline.
- **Photo gate, container tag:** the parity guard checks every Playwright tag in every workflow file, but not that `PW_CONTAINER_TAG` is set. Without it the JSON records `local`.

**Loud (fails, so only a nuisance):**

- The budget step before the build, or in a job without `.next`, exits 2.
- With `CI` set, Playwright's `webServer` always runs its own `npm run build` (`playwright.config.ts:167-169`). If the smoke job relies on that build, the budget step has to come after the tests, and then it is skipped when a smoke test fails.

## Checked and found sound

- **Budget file:** a missing, empty, truncated, `null`, `[]` or `NaN` file exits 2. Negative, fractional, quoted and missing numbers are invalid. CRLF line endings parse.
- **Chunks folder:** missing, or without a `.js` file, exits 2, also with `--report-only`.
- **Exit code:** 1 comes through `npm run`. The CI step has no `--report-only`, no `continue-on-error` and no pipe.
- **CI figures:** 1,841,772 bytes in 24 files in all three runs named in IN-04. The two later ones, with the committed budget, log `OK 0 bytes left under the cap`.
- **Photo budget value:** a missing, `null`, quoted, negative or `NaN` budget makes the assertion fail, and so does a `NaN` median. Median and budget are both milliseconds. The median is correct for odd and even counts, and `PHOTO_LCP_RUNS` of 0 or empty is rejected.
- **Evidence:** the JSON is written and attached before the budget is read, and the upload step runs with `always()`.
- **Docs-only fast path:** neither budget file is on the docs-only list, so changing one runs the full CI.
- **Overrides:** in the lockfile they reach only `@jest/reporters`, `jest-config`, `jest-runtime`, `test-exclude`, `jsdom` and `@types/jsdom`, all development packages. The `minimatch ^3` consumers are untouched. A Jest run with `--coverage` works with the overridden packages.
- **Lockfile:** no unexpected registry address or missing hash beyond the bundled `@tailwindcss/oxide-wasm32-wasi` entries.
- **Firefox untag:** no `@firefox-43967`, `FIREFOX_INVERT` or `1.65.0` is left outside `.planning`.
- **CRLF checkout:** the selftest builds its chunk files as bytes at run time, so line endings cannot change their size.

---

_Reviewed: 2026-12-27T03:18:24Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
