# Phase 21: Slim CI & CI Policy - Pattern Map

**Mapped:** 2026-12-27, on `9b43735`
**Files analyzed:** 41 (9 new, 32 modified; a fixture group counts as one file)
**Analogs found:** 41 / 41, four of them only partial (see "Partial Analogs Only")

This file does not repeat what `21-RESEARCH.md` holds. "RESEARCH Code Examples", "RESEARCH Q7" and so on point there. It adds how existing code in this repo is shaped, and which existing code constrains the change. Line numbers are those of `9b43735`; they shift as soon as a plan edits the file, so match on the quoted text.

Names marked (proposed) are Claude's discretion under CONTEXT.md.

## File Classification

### New files

| New file | Role | Data flow | Closest analog | Match |
|----------|------|-----------|----------------|-------|
| `.github/workflows/full-suite.yml` | config (workflow) | event-driven, batch | `.github/workflows/visual-baselines.yml` plus the `e2e-tests` and `visual-regression` jobs of `ci.yml` | exact |
| `scripts/ci/audit-gate.mjs` | utility (CI gate) | request-response, transform | `scripts/ci/check-client-js.mjs` | role-match |
| `scripts/ci/audit-exceptions.json` (proposed) | config | file-I/O | `scripts/ci/client-js-budget.json` | role-match |
| `scripts/guards/smoke-tests.json` (proposed) | config (pinned list) | file-I/O | `scripts/guards/test-count.baseline.json` | role-match |
| `scripts/guards/__selftest__/audit-gate/*` (proposed) | test fixture | file-I/O | `scripts/guards/__selftest__/visual-run/*.json` | exact |
| new files in `scripts/guards/__selftest__/test-count/` and `visual-run/` | test fixture | file-I/O | their neighbours | exact |
| `e2e/perf/photo-gate.ts` (proposed) | utility (pure gate) | transform | `evaluate` in `scripts/ci/check-client-js.mjs`; `e2e/routes.ts` for "e2e module tested by Jest" | role-match |
| `lib/__tests__/photo-lcp-gate.test.ts` (proposed) | test | transform | `lib/__tests__/audit-routes.test.ts` | exact |
| `e2e/helpers/client-module.ts` (proposed) | utility | transform | `e2e/helpers/engine.ts` | exact |

### Modified files

| Modified file | Role | Data flow | Pattern to follow | Match |
|---------------|------|-----------|-------------------|-------|
| `.github/workflows/ci.yml` | config | event-driven | its own jobs | exact |
| `.github/workflows/visual-baselines.yml` | config | event-driven | itself, minus `suite` | exact |
| `.github/dependabot.yml` | config | batch | itself, RESEARCH Q10 | exact |
| `playwright.config.ts` | config | batch | `reuse` (`:43-51`) and the `chromium` project (`:110-115`) | exact |
| `package.json` | config | batch | `budget:client-js` (`:30`) | exact |
| `scripts/ci/ci-ok.jq`, `classify-changes.mjs` (comment only) | utility | transform | itself | exact |
| `scripts/ci/check-client-js.mjs`, `client-js-budget.json` (read only) | utility | file-I/O | `budgetProblem` (`:69-79`) | exact |
| `scripts/ci/check-visual-run.mjs` | utility | request-response | RESEARCH "Picking the run" | exact |
| `scripts/guards/check-ci-gate.mjs` | utility (guard) | transform | rules 8, 9 and 11 | exact |
| `scripts/guards/test-count.mjs`, `test-count.baseline.json` | utility (guard) | file-I/O | its own `failures` list | exact |
| `scripts/guards/selftest.mjs` | test | batch | the groups below | exact |
| `scripts/guards/lib/workflow-shell.mjs` | test helper | request-response | the compare branch of the stub | exact |
| `scripts/guards/__selftest__/visual-run/runs.json`, `runs-no-ci.json`; `test-count/list-25*.json` | test fixture | file-I/O | themselves | exact |
| `e2e/audit.spec.ts`, `home-modes.spec.ts`, `photos.spec.ts`, `photos-lightbox.spec.ts`, `service-worker.spec.ts`, `not-found.spec.ts` | test | request-response | see "Smoke tags" (no details tag exists in `e2e/` today) | partial |
| `e2e/perf/photo-baseline.spec.ts`, `home-baseline.spec.ts` (comment only) | test | request-response | itself | exact |
| `e2e/prod/contact-form.prod.ts` | test | request-response | `PHOTO-LCP:` log line in `photo-baseline.spec.ts:197-202` | role-match |
| `scripts/terrain/fetch-trails.mjs` | utility | transform | RESEARCH Q11 | exact |
| `lib/__tests__/photos-hotspots.test.ts`, `components/home/__tests__/summit.test.tsx`, `data/__tests__/trail-profiles.test.ts`, `lib/__tests__/client-graph.test.ts` | test | transform | RESEARCH Q11; helper import from `e2e/helpers/` | exact |
| `scripts/README.md`, `e2e/visual/README.md`, `.github/copilot-instructions.md`, `.planning/codebase/STACK.md`, `20-VALIDATION.md` | docs | none | their own rows | exact |

All analogs above are git-tracked (checked with `git ls-files`). There are no capability mirrors involved.

---

## Pattern Assignments

### `.github/workflows/full-suite.yml` (config, event-driven)

**Analogs:** `visual-baselines.yml` (whole file, 110 lines), `ci.yml:168-224` (E2E), `ci.yml:230-273` (visual). Skeleton with `run-name` and the `if:` conditions: RESEARCH Q5.

**Order at the top** (from `visual-baselines.yml`): `name:`, then a header comment that says what it does and what it never does, then `on:`, then top-level `permissions: contents: read`, then `jobs:`. The header here holds the pointer to `scripts/README.md` (D-19).

**Job frame every containered job repeats** (`ci.yml:184-201`):

```yaml
    # The tag must equal the lockfile @playwright/test version
    # (enforced by scripts/guards/check-install-parity.mjs).
    container:
      image: mcr.microsoft.com/playwright:v1.66.1-noble
      options: --ipc=host

    steps:
      - uses: actions/checkout@v7

      - name: Setup Node.js
        uses: actions/setup-node@v7
        with:
          node-version-file: .node-version
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Verify lockfile install
        run: npm ls --depth=0
```

**Move unchanged:**
- E2E step with `PW_PROJECT` and `HOME: /root` through `env` (`ci.yml:203-214`), its comments, `fail-fast: false`, one artifact name per leg (`:216-224`), `timeout-minutes: 60`.
- Visual step and the `visual-diff` upload (`ci.yml:259-273`), `timeout-minutes: 45`.
- Perf step with `PW_CONTAINER_TAG` and the two JSON uploads from `visual-baselines.yml`. There `if:` is `always() && inputs.suite == 'perf'`; in its own job it is just `always()`.

**Constraints from existing code:**
- The job name `Visual Regression` stays literal: `check-visual-run.mjs` looks it up.
- The parity guard also checks the tag in `PW_CONTAINER_TAG`. After the cut there are six tag strings: `ci.yml` 1, `full-suite.yml` 4 (three images and the env value), `visual-baselines.yml` 1.
- Plain block style only (D-27): a `jobs:` map in another form fails rule 5.

### `.github/workflows/ci.yml` (config, event-driven)

**`build-and-smoke`** joins the container frame above with the build step (`:299-310`) and the E2E step. Copy the heavy-job head from `lint-and-typecheck` (`:91-96`):

```yaml
    needs: [changes]
    if: needs.changes.outputs.docs_only != 'true'
    timeout-minutes: 15
```

Keep the comment above the budget step (`:306-308`, D-20 and D-21). The report upload takes `if: failure()`, as `visual-diff` does. The smoke step needs `HOME` only if Firefox ran, so it can leave `HOME: /root` out.

**What the `client-js:` wiring cases require** (`selftest.mjs:2089-2127`, `:2665-2707`), or they fail:
- the build is a step with exactly `run: npm run build`, before the budget step and in the same job; `env:` below it is fine;
- the budget step is one line, `run: npm run budget:client-js`, without `if:` or `continue-on-error:`;
- `ci-ok.needs` stays on **one line in flow form**, because the "job not in ci-ok.needs" mutation edits that line with `/needs:[^\n]*/`.

**Title step** in `changes`: RESEARCH Q8. `extractRunBlock` finds a step only when `- name: ...` is the first line of the step and the shell is a `run: |` block, so write it that way. The name becomes a literal in the selftest.

**`security-audit`** (`:336-362`): both audit steps become one, `run: npm run audit:gate` (proposed name). Keep it in a different commit from the cut (D-45). Go through `npm run`, because `npm_execpath` is only set there (RESEARCH Q9).

Comments to rewrite with the cut: `:18` ("six heavy jobs"), `:86-90`, `:158-167`, `:226-229`.

### `scripts/ci/audit-gate.mjs` (utility, request-response and transform)

**Analog:** `scripts/ci/check-client-js.mjs`

**Header** (`:3-39`): `CI helper (<REQ>): <one line>`, how it judges, `Usage:`, options, the file format, output lines, then `Exit code:` with one meaning per number. State there that an empty registry answer can't be told from a clean report.

**Imports** (`:41-44`): Node built-ins only, plain names without `node:`, `path` and `fs` as defaults.

**Structure to copy:** pure exported functions first, then `parseArgs`, `usage`, file reading, `main()` that **returns** the exit code. `readReport` and `advisoriesOf` from RESEARCH Code Examples take the place of `walk`; add one pure `evaluate(...)` that returns `{ verdict, ... }` for tests without a process.

**Argument parsing** (`:108-130`): the `valued` map, `unknown argument X`, `X needs a value`, usage to stderr, exit 2. Copy it as it is.

**Optional file** (`:133-142`): the budget treats a missing file as its own state. For the exception list a missing or unreadable file should be an error, since it is committed from the start (as an empty list).

**Validation** (`:69-79`), one function that returns the first problem as text or null, and names the field with its index:

```js
/** What is wrong with a parsed budget, or null. */
function budgetProblem(budget) {
  if (!Array.isArray(budget?.allowances)) return 'allowances must be a list';
  const numbers = [
    ['base.bytes', budget.base?.bytes],
    // ...
    ...budget.allowances.map((line, i) => [`allowances[${i}].bytes`, line?.bytes]),
  ];
  const bad = numbers.find(([, value]) => !Number.isSafeInteger(value) || value < 0);
  return bad ? `${bad[0]} must be a whole number of 0 or more, got ${JSON.stringify(bad[1])}` : null;
}
```

**Output:** plain `console.log` lines, the last one starting with `OK`, `FAIL` or `ERROR` (`:198-204`). CI warnings use `::warning::` (`ci.yml:71`, `:361`). Text from an advisory must not start a line.

**Retry:** `scripts/terrain/fetch-retry.mjs` already has `withRetry(label, attempt, { attempts, backoffMs, onRetry })`, `finalError` and `reasonOf`. It has no side effects, is covered by the selftest (`selftest.mjs:43`) and fits D-29: a failed call throws, a report with findings returns normally. Reuse it; don't write a second one. Give the pause a parameter, so selftest cases run with `backoffMs: 0`.

**Exception dates:** pass "today" in as an argument with a default, so expiry cases don't depend on the clock. There is no analog for this.

**Entry check:** see "Started directly" under Shared Patterns.

### `scripts/ci/audit-exceptions.json`, `scripts/guards/smoke-tests.json` (config)

**Analogs:** `client-js-budget.json`, `test-count.baseline.json`. Two-space JSON, trailing newline, no comments; the format is explained in the header of the script that reads it (`check-client-js.mjs:23-26`).

The keys of the smoke list are the ones `uniquePlaywrightTests` builds (`test-count.mjs:118-127`): `<spec.file>::<title path joined with " > ">`, with the file name twice (example in RESEARCH Q1). Write the list from the listing, not by hand. The `not-found.spec.ts` titles replace the random token with `<token>` (`:81`), so they are stable.

### `scripts/ci/check-client-js.mjs` (D-38, D-39)

The loop of 20-REVIEW WR-03 goes into `budgetProblem` after the number check. Keep the message style `allowances[1].reason ...`, because the existing case checks that the problem names the field (`selftest.mjs:2612`).

### `scripts/ci/check-visual-run.mjs` (D-20, D-39)

Code: RESEARCH "Picking the run". Also change:
- `parseArgs` default (`:72`), the header (`:3-29`, "ci/07-NN", "CI") and the usage line (`:89`, `<name>` becomes a file name);
- `check` (`:119-125`), which today loads runs and jobs and calls `pickRun` twice; the new `evaluate` is async and takes `jobsOf`;
- the `MISSING` message (`:163`), which prints the workflow.

`pickRun` is imported in `selftest.mjs:35`. If it goes, change that import in the same commit.

### `scripts/guards/check-ci-gate.mjs` (GUARD-11)

**Rule shape:** a constant with a one-line JSDoc `/** Rule N: ... */` near `:95-106`, a numbered comment at the check, `fail(CI_FILE, message)`, and an entry in the header list (`:16-56`). Compare rule 9:

```js
/** Rule 9: a `paths:` or `paths-ignore:` key anywhere in the `on:` block. */
const PATHS_FILTER = /(^|[\s{,])['"]?(paths|paths-ignore)['"]?\s*:/;
// ...
    for (const { line, index } of on) {
      const m = PATHS_FILTER.exec(line);
      if (m) fail(CI_FILE, `workflow-level paths filter in ${CI_FILE} (line ${index + 1} declares ${m[2]}:)`);
    }
```

Code for rules 19 and 20 and the `readTriggers` fix: RESEARCH Code Examples. Rule 19 belongs in the `else` branch at `:484-493`; rule 20 only needs `ciLines`, so it works without an `on:` block. The header's list says "retired numbers 12 to 15 and 17" (`:58`), so 19 and 20 are free.

### `scripts/guards/test-count.mjs` (D-06 to D-08)

**Failures are collected, never thrown** (`:179`, `:202-222`): `failures.push(text)`, one `test-count: FAIL ...` line each on stderr, `baseline NOT updated` under `--update`, exit 1. The smoke and orphan checks push into the same list before `:218`, so `--update` refuses as well.

**A new valued option** is one entry in `valued` (`:66`), one default in `args` (`:57-64`), and a line in `usage` and the header. `--scan-only` must reject it as it rejects `--baseline`: that takes a "given" flag, since the option has a default (`baselineGiven`, `:65`, `:77`, `:84`).

**An unreadable file** goes through `readJson(file, label)` (`:91-98`), which exits 1 with `cannot read <label> <file>`.

**Environment for the listing** (`:103`): add `env: { ...process.env, CI: '1', PW_LIST_ALL: '1' }` to the `execSync` options.

**Walking the listing:** `uniquePlaywrightTests` returns only a size. Let the walk return a `Map` from key to its set of `projectName`s; the size, the smoke check and the orphan check all read it. A spec listed twice, as in `list-25-two-projects.json` (`a.spec.ts` appears as two suites), must merge into one entry.

### `playwright.config.ts` (D-01, D-11, C2)

**Env switch** next to `reuse` (`:43-51`): one constant with a JSDoc that says who sets it and when it is ignored. **Project** next to `chromium` (`:110-115`), with the same fields in the same order. Code for both: RESEARCH Q3 and Code Examples.

Comments that name the old homes: `:10-13`, `:46-49`, `:94-96`, `:124-126`, `:151-153`.

### Smoke tags in the six specs (D-01, D-02)

No test in `e2e/` uses the details object yet; tags are part of titles (`@chromium-only`). The object is the second argument:

```ts
// e2e/audit.spec.ts:129, one edit inside the loop covers every path
test(`${path}: axe, CLS, links, images, CSP, console`, { tag: '@smoke' }, async ({
```

Titles stay byte-equal, or the ratchet keys change. For the `ROWS` entry in `photos-lightbox.spec.ts` add an optional field to `type Row` (next to `tags: string`) and set it on `{ surface: 'Zermatt', width: 1366, height: 650, setup: 'a', close: 'Escape', tags: CHROMIUM }`; the call is in RESEARCH Q1.

### `e2e/perf/photo-gate.ts`, `photo-baseline.spec.ts` and the Jest test (D-37)

**The spec today** (`photo-baseline.spec.ts`): `measureLcp` ignores the response of `page.goto` (`:99`), the finite checks run before the file is written (`:146-159`), and the gate reads only the budget (`:204-211`).

**Keep:** record first, then judge. The header promises "all before the gate, so a failing run keeps its evidence" (`:31-32`). The existing finite checks break that today, so move them behind the write together with the new ones.

**Pure function:** follow `evaluate` in `check-client-js.mjs`: takes the result and the parsed `photo-baseline.json`, returns a list of problems, no Playwright import. The spec asserts that the list is empty, the style `expectClean` uses in `e2e/audit.spec.ts`:

```ts
expect(findings, `\n${findings.join('\n')}\n`).toEqual([]);
```

**Data:** `e2e/perf/photo-baseline.json` has `photoLcpBudgetMs`, `photoLcpFile` (`r004-011-1600.02d567de4f.avif`), `page` (`/photos/riffelsee-reflection`) and `runs` (5). The hash is 10 hex digits before the extension. `result.photoLcpFile` joins different names with `+`, so compare per sample, not on the joined text.

**File name:** not `*.spec.ts` or `*.test.ts`, otherwise the `perf` project runs it. **Test location:** Jest ignores `/e2e/` (`jest.config.js`, `testPathIgnorePatterns`), so the test lives in `lib/__tests__/` and imports by relative path, with the node environment (`audit-routes.test.ts:1-22`):

```ts
/**
 * @jest-environment node
 */
/** What the test proves, with requirement ids. */
import { AUDIT_SWEEP, ROUTES, SITEMAP_PATHS } from '../../e2e/routes';
```

One test per fault: status, page, file, run count, budget, NaN, and the committed baseline as the passing case.

### `e2e/helpers/client-module.ts` and the four CodeQL Jest files (D-41, C7)

**Analog:** `e2e/helpers/engine.ts`: a header comment, small exported functions with one-line JSDoc, no import from a test. Import path from Jest: `'../../e2e/helpers/...'`, as `lib/__tests__/photos-hotspots.test.ts:14` does.

The two copies to replace are `data/__tests__/trail-profiles.test.ts:117-119` and `lib/__tests__/client-graph.test.ts:118-120`. Both keep their detector tests (`trail-profiles.test.ts:129-133`, `client-graph.test.ts:210-212`), since no test may be deleted. Nothing imports the `export` of `client-graph.test.ts`, so it can go.

Regular expressions and the equality evidence for all alerts: RESEARCH Q11.

### `e2e/not-found.spec.ts` (D-41, #19 and #20)

`withoutScripts` (`:41`) has one caller, `a known photo slug passes through the proxy with HTTP 200` (`:152-159`), which gets the `page` fixture. Keep the JSDoc's warning that it is never used for the token. This file also gets smoke tags (`:84`), so the two edits belong to different commits.

### `e2e/prod/contact-form.prod.ts` (D-43)

Extend `postFeedback` (`:78-81`) and `expectNotRateLimited` (`:83-89`). The three `expectNotRateLimited` callers are at `:120`, `:134` and `:157`; the last is the browser send, which has to be counted by hand. `LIMIT_PROBES` and the assertions at `:182-187` stay. For the output follow the one-line form of `photo-baseline.spec.ts:197-202`: a capital prefix with a colon, then the figures. Update the cost table in the header if the text of a level changes.

### `.github/dependabot.yml` (CI-07)

Keep the comment that explains each group (`:23-29`, `:42-45`) and the `ignore` block with its reasons. Group syntax for security updates: RESEARCH Q10. `production-dependencies` (`:47-54`) does not exclude `@playwright/test` today; D-34 says every group does.

### Documentation

- `scripts/README.md:123-138`: one table row per guard rule, `| short name | Fails on (reason in brackets) |`. Two new rows: trigger allow list, `concurrency`.
- `scripts/README.md:151-155`: one bullet per script, `` `file` (`npm script`, CI job): ``, what it measures, then its exit codes. `audit-gate.mjs` gets one in this style; `check-client-js.mjs` changes "CI build job"; `test-count.mjs` gains the smoke list and the orphan check.
- `scripts/README.md:117`, `:119`, `:121`, `:147`: "six heavy jobs", the marker paragraph (now checked by a step), the selftest description.
- `e2e/visual/README.md:94-156`: numbered steps with the command in the step; keep the `gh` block with an explicit `--ref`.
- `.github/copilot-instructions.md:42`, `:47`, `:158-168`: job list, also "Weekly dependency updates on Mondays".
- `20-VALIDATION.md`: resolve rows G2 to G4 in "Gaps" as G1 is written (what proves it now), then the "Coverage by Requirement" rows PERF-03 and PERF-04, and `nyquist_compliant` in the front matter.

---

## Shared Patterns

### Selftest cases (`scripts/guards/selftest.mjs`)

**Two shapes** (`:11-17`): a spawn case `{ name, guard, args, setup?, expectExit, expectOutput?, check? }`, or `{ name, fn }`, where `fn` returns null or an error text and may be async. The name is `<group>: <what is given> <what happens>`, with the requirement or review id in brackets where one exists.

| Group | Location | Helper | Add new cases |
|-------|----------|--------|---------------|
| `ci-gate:` fixtures | `:3466-3577` | `cig(name)`, `tempCiGateRoot(edit)` | only for full-file fixtures |
| `ci-gate:` parser cases | `CI_GATE_PARSER_CASES`, `:579-800` | `ciGateCase`, `tempOnForm`, `tempCiEdit`, `tempExtraWorkflow`, `tempCrlfRoot` | **here for GUARD-11 and GUARD-12** |
| `ci-ok.jq:` | `:3317-3372` | `needsOf`, `allHeavy`, `ciOkCase` | rewrite the four with old ids |
| `workflow-shell changes:` | `WORKFLOW_SHELL_CASES`, `:303-388` | `changesCase`, `runStep`, `withTail` | title step |
| `test-count:` | `:2200-2294` | `tc(...)`, `tempBaseline` | smoke and orphan cases |
| `visual-run:` | `:2392-2415` | `vr(name)`, `expectEqual` | `path`, skipped job |
| `client-js:` | `:2492-2707` | `clientJsBudget`, `clientJsArgs`, `linesInOrder` | allowance rules, junction |

**A ci-gate case** (`:590-593`). Name the message **and** the number of failures, so a second, unwanted failure turns the case red:

```js
  ciGateCase('ci.yml on: in flow-list form without pull_request fails rule 8', () => tempOnForm('on: [push]\n\n'), 1, [
    'ci.yml has no pull_request trigger',
    'ci-gate: 1 failure(s)',
  ]),
```

Many forms of one rule go into a list and are spread in, as `TARGET_ON_FORMS` with `targetCase` does (`:524-541`, `:770`). Use that for the forms in the table of RESEARCH Q7.

**An edit that changes nothing must fail.** `tempCiGateRoot` throws `the edit changed nothing` (`:479`), and the wiring case returns `the mutation changed nothing` (`:2695`). The new helper for `ci-ok.jq` does the same:

```js
function tempCiGateRoot(edit) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-selftest-'));
  const root = path.join(dir, 'root');
  fs.cpSync(cig('good'), root, { recursive: true });
  // read, edit, throw when unchanged, write
```

**Regexes on fixtures allow CRLF:** `(\r?\n)` captured and written back, `(?=\r?$)` before a line end (`:493`, `:543`, `:3493`). A Windows checkout may hold CRLF.

**Cleanup:** temp roots sit one level below the `mkdtemp` folder and go into a list (`ciGateTempRoots`, `clientJsTempRoots`) that the loop at `:4602-4604` spreads. A new group with temp folders adds its own list there. The loop removes recursively; for the junction case of D-39 link to a copy inside the temp folder or remove the link first, never leave a junction into the repo for the loop (RESEARCH Pitfall 7).

**Real workflow files:** `CI_YML` comes from `WORKFLOW_DIR`, which `GUARD_SELFTEST_WORKFLOW_DIR` can redirect to a mutated copy (`:262-265`). Read `full-suite.yml` through `WORKFLOW_DIR` too. For D-24, `tempExtraWorkflow('full-suite.yml', <real text with one fault>)` puts it beside the good `ci.yml`; that helper does not check for an unchanged edit, so the case has to.

**Traps:**
- `rule 11: pull_request_target beside push and pull_request in ci.yml` (`:773-778`) expects `1 failure(s)`; rule 19 makes it 2 (C5).
- "unreadable workflow file": `tempExtraWorkflow` writes a file, so the folder named `broken.yml` needs an own few lines.
- `needsOf` ignores an override for an unknown id (`:158-165`), which would leave a `build` or `e2e-tests` case with "all success". Let it throw.
- Existing `test-count:` cases without `--scan-only` (7) use listings with only `chromium` in them. All of them need `every-test` in the listing and `--smoke <file>`, or they fail on the new checks.
- `VISUAL_JOB` (`:181`) and `runsCompleted` (`:183`, run id 102) are shared by all five `visual-run:` cases.

### Fixtures

- `visual-run/*.json`: trimmed API answers with only the fields the script reads; ids 101 to 103, `example/repo` URLs, `created_at` deliberately not in list order. Add `path` to every run. Add a newer run whose jobs file has `"conclusion": "skipped"` for Visual Regression.
- `test-count/`: file names carry the figures (`jest-66.json`, `list-25.json`, `baseline-91.json`), and the output text is checked against them. New files should say what is special: `list-orphan.json`, `smoke-empty.json` (proposed).
- Audit fixtures: one JSON file per captured shape from RESEARCH Q9. Don't name anything `package.json` or `package-lock.json`: GitHub's dependency graph scans every manifest in the repo, which is why the parity fixtures are stored as `package.fixture.json` (`selftest.mjs:448-456`). Everything under `__selftest__/` counts as code for the docs-only path.
- Nothing whose byte size matters is committed; it is built at run time (`:2021-2022`).

### Stub `gh` (`scripts/guards/lib/workflow-shell.mjs`)

Add the pull request call the way the compare call is built:
1. a `repos/*/pulls/*)` branch in `STUBS` (`:113-122`) with a `STUB_PULL_FAIL` switch and `cat "$STUB_PULL_FILE"`;
2. a `pull` option in `runStep` that writes the JSON file and sets `STUB_PULL_FILE` (copy `:176-180`), so a title with shell characters goes in as data;
3. `'PR'` in the list of cleared variables (`:163`);
4. the header (`:11-12`) and the JSDoc (`:103-110`, `:135-144`), which say that only the compare call is answered.

Any other call still returns 97. A case for the title step checks exit status, that the title is not in `stdout` or `stderr`, and `calls`.

### Started directly (D-39)

**Today** (`check-client-js.mjs:207`, `check-visual-run.mjs:170`):

```js
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main();
}
```

Replace the condition with the one in RESEARCH "Started directly" and drop the `pathToFileURL` import where it is no longer used. Prefer `process.exitCode = main()` over `process.exit()` for new code.

`check-snapshot-commit.mjs:165` has the same condition, and `classify-changes.mjs:75` compares `path.resolve` with the module path, so both can also end silently through a link. D-39 doesn't name them. The planner should either include them or note them; in `classify-changes.mjs` a silent exit would fail the `changes` job (no `docs_only=` line for `grep`), so it does not let anything pass.

### npm scripts

`<area>:<what>` with a plain `node scripts/...` call and no flags (`package.json:21-30`). `BUDGET_SCRIPT` (`selftest.mjs:2059`) pins the exact text of `budget:client-js`; the audit gate could get the same protection. A script that needs the network or a build does not go into `lint`.

### Workflow rules for every edited YAML file

- Values reach the shell through `env`, never as `${{ }}` in `run:`.
- Every `ci.yml` job has `timeout-minutes`; every `npm ci` is followed by `npm ls --depth=0`; every `setup-node` uses `node-version-file: .node-version`.
- Comments name the requirement and the reason, not the history.

### Commit granularity

| Example | What went together |
|---------|--------------------|
| `f754fbb` `feat(20-07): client-JS budget check with selftest cases (PERF-03)` | script, npm script and its cases |
| `9272e16` `ci(20-09): enforce the client-JS cap ...` | committed numbers, the gate and the CI step that uses them |
| `f97f272` `fix(19.1-01): drop the manual start of ci.yml with its rule, cases and fixtures (D-02)` | workflow, rule, cases and fixtures |
| `a7c3487` `fix(19.1): close the cheap gaps in the CI OK guard ...` | guard, cases, README |

Subject: `type(21-NN): what (REQ or D-id)`, with `ci`, `feat`, `fix`, `test`, `docs` or `chore` as type; a short bullet list as body where needed; no attribution lines. Each commit passes `npm run lint`. For D-10 that forces `ci.yml`, `ci-ok.jq`, `CI_JOBS` and the four jq cases into one commit. Rules 19 and 20 also pass on today's `ci.yml`, so they could land separately; D-45 puts them with the cut. The baseline raise is its own commit, as `98ec000` `chore(18-01): raise the test-count ratchet to the Phase 18 start (GUARD-03)` was.

---

## Partial Analogs Only

| File or part | What is missing in the repo | Use instead |
|--------------|-----------------------------|-------------|
| `audit-gate.mjs`: calling npm with a time limit and judging its JSON | no script starts npm | RESEARCH Q9 (`npm_execpath`, `spawnSync` with `timeout`), `withRetry` for the retry |
| exception list with an expiry date | no committed list expires | D-30 and RESEARCH Q9; inject the date |
| `{ tag: '@smoke' }` | all tags are in titles | RESEARCH Q1 |
| stub HTTP server for the limit probe | the terrain and prod checks have none | RESEARCH "Limit probe"; keep it outside the repo or in the plan's verify step |

## Metadata

**Analog search scope:** `.github/`, `scripts/ci/`, `scripts/guards/` with fixtures, `scripts/terrain/` (retry, `fetch-trails.mjs`), `e2e/`, `lib/__tests__/`, `data/__tests__/`, `components/home/__tests__/`, configs, git history of Phases 18 to 20
**Files read:** about 40; `selftest.mjs` only in the named ranges
**Project rules:** `AGENTS.md` (read the Next docs before writing Next code; this phase writes none). No `CLAUDE.md`, no project skills
**Pattern extraction date:** 2026-12-27
