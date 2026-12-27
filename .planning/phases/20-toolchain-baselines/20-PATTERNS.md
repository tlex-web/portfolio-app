# Phase 20: Toolchain & Baselines - Pattern Map

**Mapped:** 2026-12-26
**Files analyzed:** 20 (new or modified)
**Analogs found:** 18 / 20 (two doc-only files follow ledger or tool conventions, not code analogs)

All analog paths below are git-tracked (`git ls-files` checked for `scripts/ci/*`, `e2e/perf/*`).

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `package.json` (`:88` Playwright, `overrides` `:122-125`, new `budget:client-js` script) | config | config | itself: `overrides` `"fflate@^0.8.0": "0.8.3"`; scripts `guard:*` `:21-29` | exact |
| `package-lock.json` | config | generated | n/a (bundled `npm-cli.js` only) | n/a |
| `.github/workflows/ci.yml` (`:185`, `:241` tags; new step after `:299-304`) | config (CI) | batch | its own `build` job steps | exact |
| `.github/workflows/visual-baselines.yml` (`:32`, `:71` tags; new upload after `:85-92`) | config (CI) | file-I/O | "Upload Home performance baseline" step in same file | exact |
| `scripts/guards/version-floors.json` (optional, `1.65.0` -> `1.66.1`) | config | config | itself | exact |
| `playwright.config.ts` (`:87-97`, `:132`) | config (test) | transform | `WEBKIT_INVERT` block `:78-85` | exact |
| `e2e/audit.spec.ts`, `e2e/case-study.spec.ts`, `e2e/roadmap.spec.ts` (tag + comment removal) | test | n/a | n/a (title edit) | n/a |
| `e2e/perf/photo-baseline.spec.ts` (gate, `photoLcpFile`, `runId`) | test (perf) | request-response + file-I/O | `e2e/perf/home-baseline.spec.ts:295-324` | exact |
| `e2e/perf/photo-baseline.json` (NEW) | config (budget record) | file-I/O | `e2e/perf/home-baseline.json` | exact |
| `scripts/ci/check-client-js.mjs` (NEW) | utility (CI check) | batch / file-I/O | `scripts/ci/check-visual-run.mjs` | role-match |
| `scripts/ci/client-js-budget.json` (NEW) | config | file-I/O | `scripts/guards/test-count.baseline.json`, `version-floors.json` | role-match |
| `scripts/guards/selftest.mjs` (new client-js cases) | test | batch | its `visual-run:` pure cases `:2278-2293` + parity spawn cases `:2021-2060` | exact |
| `scripts/guards/__selftest__/client-js/{under,at-cap,over,...}/` (NEW fixtures) | test fixture | file-I/O | `scripts/guards/__selftest__/parity/{good,bad,...}` | exact |
| `lib/metadata.ts` (`:7-8` string) | utility (constant) | n/a | itself | exact |
| `lib/__tests__/metadata.test.ts` (new `it`) | test (unit) | n/a | same file `:12-25` | exact |
| `.planning/codebase/{ARCHITECTURE,CONCERNS,CONVENTIONS,STRUCTURE,TESTING}.md` (banner) | doc | n/a | header shape `# X` / `**Analysis Date:** 2026-02-16` | partial |
| `.planning/codebase/STACK.md` (version fixes) | doc | n/a | itself | exact |
| `.planning/WINDOWS.md` row 3 | doc (ledger) | n/a | gsd-tools-managed; row 5 shows a waived row | tool-only |
| `.planning/PROJECT.md` Key Decisions row (D-22) + tech debt (CLEAN-05) | doc | n/a | table at `:211-236` | exact |
| `.planning/phases/20-toolchain-baselines/20-ADVISORIES.md` (NEW) | doc | n/a | none | none |

## Pattern Assignments

### `scripts/ci/check-client-js.mjs` (utility, batch/file-I/O)

**Analog:** `scripts/ci/check-visual-run.mjs` (172 lines). Copy: shebang + header doc block with Usage and an explicit "Output and exit code" table; named pure exports for the selftest; a `main` guarded by the entry check.

**Header pattern** (lines 1-29):
```js
#!/usr/bin/env node

/**
 * CI helper: reports the result of the CI "Visual Regression" job for a commit
 * ...
 * Usage:
 *   node scripts/ci/check-visual-run.mjs [--sha <sha>] [--job "Visual Regression"]
 *     [--workflow CI] [--wait <minutes>]
 * ...
 * Output and exit code:
 *   PASS <job url>                  exit 0
 *   FAIL <conclusion> <job url>     exit 1
 *   PENDING <run url> | MISSING     exit 2 (after --wait minutes)
 *   ERROR <message>                 exit 2 (API or git failure; never a pass)
 */

import { execFileSync } from 'child_process';
import { pathToFileURL } from 'url';
```
Imports use bare node builtins (`'fs'`, `'path'`, `'url'`), no `node:` prefix.

**Pure, exported verdict** (line 36ff): `export function pickRun(runs, workflow)` / `export function evaluate(...)` return values, no `process.exit`. Mirror as `export function walk(dir)` and `export function evaluate(files, budget)` (skeleton in 20-RESEARCH Pattern 4).

**Entry guard** (last lines):
```js
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
```
Note the `process.argv[1] &&` guard; the RESEARCH skeleton omits it, keep it. Exit codes: 0 under cap, 1 over cap (message names overage bytes), 2 missing chunks dir / unreadable budget. Add `--report-only` (exit 0) for the measuring push (RESEARCH Open Q4). Method must reproduce `19-01-PLAN.md:120` exactly (raw `.js` byte sum under `.next/static/chunks`, recursive).

---

### `scripts/ci/client-js-budget.json` (config)

**Analog:** `e2e/perf/home-baseline.json` (record fields `commit`, `recordedAt`, `containerTag`) and `scripts/guards/version-floors.json` (flat committed JSON read by a guard). Shape per D-17:
```json
{
  "base": { "bytes": 0, "files": 0, "commit": "", "date": "", "platform": "linux (CI build job)", "runId": "", "method": "raw byte sum of every .js under .next/static/chunks after npm run build (19-01-PLAN.md:120)" },
  "allowances": [ { "phase": "22", "bytes": 4096, "reason": "", "commit": "" } ]
}
```
Values only after Tim's checkpoint (D-20).

---

### `scripts/guards/selftest.mjs` + `scripts/guards/__selftest__/client-js/` (test)

**Analog (pure-fn cases):** lines 35, 177-184, 2278-2293:
```js
import { evaluate, pickRun } from '../ci/check-visual-run.mjs';
...
const expectEqual = (label, actual, expected) =>
  actual === expected ? null : `${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`;
...
  {
    name: 'visual-run: a successful Visual Regression job is pass',
    fn: () => expectEqual('outcome', evaluate(runs, vr('jobs-pass.json').jobs, VISUAL_JOB), 'pass'),
  },
```
Case shape doc (lines 11-17): `{ name, guard, args, expectExit, expectOutput?, setup?, check? }` or `{ name, fn }`.

**Analog (spawn cases):** parity, lines 2021-2037:
```js
    name: 'parity: good fixture passes',
    ...
    setup: () => { parityGoodRoot = tempParityRoot('good'); return ['--root', parityGoodRoot]; },
    expectOutput: ['parity: OK'],
```
Add a constant beside `PARITY`/`CI_GATE` (lines 47-58): `const CLIENT_JS = path.join(repoRoot, 'scripts', 'ci', 'check-client-js.mjs');` and a helper `const cj = (name) => path.join(fixtures, 'client-js', name);`. Cases: under, exactly at cap (exit 0), 1 B over (exit 1, output names `1 bytes over`), missing dir (exit 2), allowance raises cap. Fixture dirs must NOT be named `.next` (`.gitignore:21` ignores `/.next/`); pass `--chunks <fixture>/chunks --budget <fixture>/budget.json`. Fixture `.js` files: commit with exact byte sizes; beware CRLF checkout (`core.autocrlf=true`) changing sizes on Windows; prefer pure `fn` cases over `evaluate()` with synthetic `{name, bytes}` arrays for exact byte math, and keep spawn cases to exit-code/threshold checks with generous margins, or mark fixtures `-text` in `.gitattributes`.

---

### `.github/workflows/ci.yml` (CI config)

**Analog:** its own `build` job, lines 298-311:
```yaml
      - name: Build Next.js application
        run: npm run build
        env:
          RESEND_API_KEY: dummy_key_for_build
          ...
      - name: Upload build artifacts
        uses: actions/upload-artifact@v7
```
Insert between them:
```yaml
      - name: Check client JS budget (PERF-03)
        run: npm run budget:client-js
```
No `${{ }}` in `run:`; no new job id (so `ci-ok.jq`, `check-ci-gate.mjs`, selftest constants untouched). Tags `:185`, `:241`: `image: mcr.microsoft.com/playwright:v1.65.0-noble` -> `v1.66.1-noble`.

---

### `.github/workflows/visual-baselines.yml` (CI config, file-I/O)

**Analog:** same file, lines 86-92:
```yaml
      - name: Upload Home performance baseline
        uses: actions/upload-artifact@v7
        if: always() && inputs.suite == 'perf'
        with:
          name: home-baseline
          path: test-results/home-baseline.json
          if-no-files-found: error
          retention-days: 14
```
Duplicate as `Upload photo LCP baseline` / `name: photo-baseline` / `path: test-results/photo-baseline.json`. Update the perf step comment (`:63-65`, "HOME-08 ... writes test-results/home-baseline.json") to mention PERF-04. Tag at `:71` `PW_CONTAINER_TAG:` and `:32` job image -> `v1.66.1-noble`.

---

### `e2e/perf/photo-baseline.spec.ts` (perf test, gate)

**Analog:** `e2e/perf/home-baseline.spec.ts:295-324`:
```ts
  // HOME-08 gate (Tim's 09-13 decision "total-keep (Recommended)"). Asserted after
  // the JSON is written so the artifact exists for diagnosis when the gate fails.
  const phase7 = JSON.parse(
    fs.readFileSync(path.join(configDir, 'e2e/perf/home-baseline.json'), 'utf-8'),
  ) as { lcpMs: number; jsTransferBytes: number };
  ...
  expect(
    result.lcpMs,
    `HOME-08: median LCP ${result.lcpMs} ms must be <= Phase 7 baseline ${maxLcpMs} ms`,
  ).toBeLessThanOrEqual(maxLcpMs);
```
Insertion point in the target: after the `console.log('PHOTO-LCP: ...')` at the end of the test (after `fs.writeFileSync` + `testInfo.attach`). `configDir` already exists in the target. Other edits:
- `samples.push({...})` (~`:132-137`): add `photoLcpFile: photo.file`; add to `Sample` type.
- `result` (~`:160-177`): add `photoLcpFile: [...new Set(samples.map((s) => s.photoLcpFile))].join('+'),` (copy the `loopRegionLcpFile` line) and `runId: process.env.GITHUB_RUN_ID ?? 'local',` beside `commit`.
- Rewrite the header doc block (`:6-9`, "record-only ... a gate can follow") and the test title; extend the `PHOTO-LCP:` log with `[${result.photoLcpFile}]` and the budget.
- Style note: this file uses no trailing commas in multi-line calls (`'utf-8')`), home-baseline uses trailing commas; match the target file.

---

### `e2e/perf/photo-baseline.json` (budget record, NEW)

**Analog:** `e2e/perf/home-baseline.json` (top-level limit fields + `commit`, `playwrightVersion`, `browserVersion`, `containerTag`, `recordedAt`). Recommended shape (D-24):
```json
{
  "photoLcpBudgetMs": 0,
  "measuredMedianMs": 0,
  "photoLcpFile": "",
  "page": "/photos/riffelsee-reflection",
  "runs": 5,
  "runId": "",
  "commit": "",
  "playwrightVersion": "1.66.1",
  "containerTag": "mcr.microsoft.com/playwright:v1.66.1-noble",
  "recordedAt": ""
}
```
Do not edit `home-baseline.json` limits (D-11).

---

### `playwright.config.ts` (test config)

**Analog/target:** lines 87-97 and 132:
```ts
const FIREFOX_ONLY_TAGS = ['@firefox-43967'];
const FIREFOX_INVERT = new RegExp([OTHER_ENGINE_INVERT.source, ...FIREFOX_ONLY_TAGS].join('|'));
...
      grepInvert: FIREFOX_INVERT,
```
End state if all five untag: delete the doc block + both consts, set `grepInvert: OTHER_ENGINE_INVERT,`. If any stay: keep, fix "Seven tests carry it" to the real count, add the run id. Tag-comment style to keep for residual tags: see `WEBKIT_PLATFORM_TAGS` doc lines ~70-77 (one bullet per tag with reason).

---

### `e2e/audit.spec.ts`, `e2e/case-study.spec.ts`, `e2e/roadmap.spec.ts`
Remove ` @firefox-43967` from titles at `audit:402`, `:429`, `case-study:285`, `roadmap:398`, and the explaining comments at `audit:367`, `:401`, `:428`, `case-study:282`, `roadmap:395`. Never `test.skip`/`.fixme` (GUARD-03).

---

### `lib/metadata.ts` + `lib/__tests__/metadata.test.ts`

**Target constant** (`lib/metadata.ts:7-8`):
```ts
export const SITE_DESCRIPTION =
  'Tim Lui is a developer and photographer. Landscape photographs from the Matterhorn region and software projects.';
```
**Test analog** (`lib/__tests__/metadata.test.ts:1-19`): imports `{ pageMetadata } from '@/lib/metadata'`, JSDoc block citing the requirement, `describe('pageMetadata (SEO-01)', ...)`. Add `SITE_DESCRIPTION` to the import and a new describe:
```ts
describe('SITE_DESCRIPTION (SEO-05)', () => {
  it('is the approved text word for word', () => {
    expect(SITE_DESCRIPTION).toBe('<Tim-approved string>');
  });
});
```
Jest count +1 (ratchet only rises). OG alt `app/opengraph-image.tsx:16` stays (D-29).

---

### `package.json`
- Scripts: add beside `guard:*` (`:21-29`): `"budget:client-js": "node scripts/ci/check-client-js.mjs",`. Do not add it to `lint` (needs a build).
- Overrides, range-keyed like `:122-125`:
```json
  "overrides": {
    "fflate@^0.8.0": "0.8.3",
    "wkt-parser@^1.5.5": "1.5.6"
  }
```
Add `"glob@^13.0.6"`, `"glob@^10.4.1"`, `"minimatch@^10.2.2"`, `"parse5@^7.2.1"`, `"parse5@^7.0.0"` per RESEARCH table (the range-keyed form is D-13 step 2 as decided on 2026-12-26).

---

### Docs
- **Codebase banners:** each of the five files starts `# <Name>` then `**Analysis Date:** 2026-02-16`. Insert a blockquote directly under the H1, e.g. `> **Historical (2026-12-26):** describes the 2026-02-16 codebase (Next.js 14). Read the code; do not plan from this.`
- **WINDOWS.md row 3:** do not hand-edit; use `gsd-tools windows waive 3 "<Tim's reason>"` or `windows fixed 3` (`WINDOWS.md:13-14`).
- **PROJECT.md Key Decisions** (`:211`ff): 3-column row `| Decision | Rationale | Outcome |`, outcome style `✓ Good — <evidence, SHA>`. Add the PERF-03 base row (bytes, files, commit, run id, method) and, if set, the photo LCP budget row.
- **20-ADVISORIES.md:** no analog; columns from D-15 (GHSA id, package, lockfile path, severity, why no fix, re-check trigger); generate rows with the RESEARCH "Advisory inventory as rows" node one-liner.

## Shared Patterns

### Exit-code contract for CI scripts
**Source:** `scripts/ci/check-visual-run.mjs:24-28`. 0 pass, 1 fail, 2 error/missing (never a pass). Apply to `check-client-js.mjs`.

### Pure exports + selftest
**Source:** `scripts/guards/selftest.mjs:35`, `:2278-2293`. Every new script exports its verdict function and gets `{ name, fn }` cases plus at least one spawn case proving it can fail.

### Write-then-assert for perf gates
**Source:** `e2e/perf/home-baseline.spec.ts:295-296`. JSON artifact written and attached before `expect`, limits read from a committed JSON under `e2e/perf/`.

### Container-tag parity
**Source:** `scripts/guards/check-install-parity.mjs:181,212-218` regex `mcr\.microsoft\.com\/playwright:v(\d+\.\d+\.\d+)-noble` vs lockfile. All four strings + lockfile in one commit; `npm run guard:parity` proves it.

### Workflow step hygiene
No `${{ }}` inside `run:`; artifacts via `actions/upload-artifact@v7` with `if-no-files-found: error`, `retention-days: 14`; no new job ids in `ci.yml`; no `concurrency`/`workflow_dispatch` in `ci.yml`.

## No Analog Found

| File | Role | Data Flow | Reason |
|---|---|---|---|
| `.planning/phases/20-toolchain-baselines/20-ADVISORIES.md` | doc | n/a | First advisory ledger; use D-15 columns |
| `.planning/WINDOWS.md` row 3 | ledger | n/a | Tool-managed (`gsd-tools windows`), not hand-edited |

## Metadata

**Analog search scope:** `scripts/ci/`, `scripts/guards/` (+ `__selftest__/`), `e2e/perf/`, `lib/`, `lib/__tests__/`, `.github/workflows/`, `playwright.config.ts`, `package.json`, `.planning/{codebase,PROJECT.md,WINDOWS.md}`
**Files scanned:** 16
**Pattern extraction date:** 2026-12-26
