# Phase 20: Toolchain & Baselines - Context

**Gathered:** 2026-12-26
**Status:** Ready for planning
**Mode:** `/gsd-discuss-phase 20 --auto`. Claude picked the recommended option for every gray area and put no question to Tim. A decision below is Tim's only where it says "Carried forward" and names its source, or "Decided by Tim" with a date (D-13 step 2 and D-36, added after research; D-20's amount, D-27, D-31 and D-34, answered during planning). Every input the roadmap reserves for Tim stays a checkpoint, listed under "Tim's checkpoints".

<domain>
## Phase Boundary

Phase 20 brings `main`'s dependency updates and Playwright 1.66 onto the milestone line while every push still runs the full three-engine CI with visual regression. It also fixes the development-only npm advisories that have a fix, and it commits two measuring points before any CI or feature change can move them: a client-JS cap with a per-feature allowance (PERF-03) and a photo-page LCP budget (PERF-04). Three leftovers close as well: the Home and default meta description (SEO-05), the R3F `THREE.Clock` warning (CLEAN-05) and the real-Safari Tab check (CLEAN-06).

Out of this phase: any change to the CI shape, the audit gate, Dependabot or guard rules (Phase 21), any UI change, and any feature. The only pixel change allowed is the Playwright 1.66 re-baseline.

Requirements: DEPS-07, DEPS-08, DEPS-09, PERF-03, PERF-04, SEO-05, CLEAN-05, CLEAN-06.

</domain>

<decisions>
## Implementation Decisions

### Merge route and order of work
- **D-01:** `main` enters the line through a merge commit of `origin/main` into the phase branch. No rebase and no cherry-pick, because planning docs cite SHAs (Pitfall 6). At 2026-12-26 `origin/main` is `e171382`, 8 commits past the v2.1 close tip `d01bdcb`.
- **D-02:** `git log HEAD..origin/main` must be empty at three points: at phase start, right before the measuring plan (D-19, D-25) and before the pull request opens. If a Dependabot merge lands on `main` in between, merge again before measuring.
- **D-03:** Order of work:
  1. The `main` merge, then a full CI run with Visual Regression on it (zero diff expected).
  2. The Playwright bump commit and its re-baseline (D-07, D-08).
  3. The `@firefox-43967` removal (D-10).
  4. The dev-only advisories (D-12 to D-15).
  5. The `THREE.Clock` re-check (D-30).
  6. The meta description (D-27).
  7. The client-JS and LCP measurements and their committed budgets, last.

  The doc-only items (D-31, D-32) can land at any point. Why this order: every change that can move client chunks or pixels lands before the base and the LCP are measured (Pitfalls 6 and 19), and the 1.66 re-baseline sees nothing but the bump.
- **D-04:** If Visual Regression on the merge alone is not zero-diff (motion 14.14 → 15.0.3 is a major), stop and ask Tim before the Playwright bump. That diff is its own cause and needs its own declared PNG set and an exception under the zero-diff policy.
- **D-05:** Package-file conflicts in the merge are resolved by taking `main`'s resolved versions for every package `main` moved. Then reinstall with the bundled npm (`node "C:/Program Files/nodejs/node_modules/npm/bin/npm-cli.js" ...`), never the global npm 11.6.1 shim. `npm ci` and `npm run guard:parity` must pass afterwards. `main` moved `@types/three` from 0.183.1 to 0.187.0, against v2.1's exact pin, which existed because Home's terrain types need it (Phase 18 D-27). `main`'s green `CI OK` suggests the new version type-checks. If `npm run type-check` fails on the line, keep 0.183.1 and record why.

### Playwright 1.66 (DEPS-08)
- **D-06:** Target the newest 1.66.x patch at execution (1.66.1, released 2026-12-17, is the newest today). This phase does not take a 1.67.
- **D-07:** One commit moves `package.json`, the lockfile and all four container strings: `.github/workflows/ci.yml:185` (e2e), `ci.yml:241` (visual-regression), `.github/workflows/visual-baselines.yml:32` (job container) and `visual-baselines.yml:71` (`PW_CONTAINER_TAG`). `scripts/guards/check-install-parity.mjs` check 4 must pass. If 1.66's aria-snapshot change (`[required]` on required controls, `<option>` names from `label`) or its cookie default-path change affects an assertion, the same commit updates the expectation. No test is deleted or skipped.
  - Clarified by Claude after the plan check, 2026-12-26: this covers what the local checks before the bump commit show. A 1.66 effect that only the first full CI run shows gets its own commit after the bump, because the pushed bump commit is not rewritten. That commit needs the failure traced to a named 1.66 change first, moves no pixel, and lands before the re-baseline dispatch. A flake or a real defect is not a reason to edit an expectation.
- **D-08:** The re-baseline is one declared `visual-baselines.yml` dispatch (suite `visual`, update mode `changed`) on a `ci/20-*` branch whose tip is the bump commit. It runs after the merge's CI is green and before any other change that can move pixels.
  - Zero changed PNGs: nothing to commit.
  - Any changed PNG: a per-slug exception packet (upstream cause, per-slug check) goes to Tim. He approves and commits the PNGs.
  - Carried forward (PROJECT.md Key Decisions, Phase 7): the zero-diff exception policy, baselines only from the CI container, only Tim commits PNGs.
- **D-09:** Dependabot pull request #173 (1.65.0 → 1.66.1) is left alone.
  - Dependabot closed #165 itself on 2026-12-21, superseded by #173, so the "#165 closed as superseded" line of success criterion 2 is already true. #173 inherits that line.
  - Dependabot closes #173 on its own once `main` reaches 1.66.x through this phase's merge. The phase close checks that. If #173 is still open, Tim closes it.
  - Claude neither comments on nor closes Dependabot pull requests.
- **D-10:** `@firefox-43967` comes off test by test, in its own commit after the bump.
  - The five tests: `e2e/audit.spec.ts:402` (contact error summary), `:429` (contact register signed), `e2e/case-study.spec.ts:285` (two tests, box and coin-flip) and `e2e/roadmap.spec.ts:398`.
  - A test loses its tag once Firefox passes it in a full three-engine CI run on 1.66, with no "Page crashed" and `--fail-on-flaky-tests` on. A test that still fails keeps its tag with a reason: the upstream issue link and the failing run id.
  - When no tagged test remains, `FIREFOX_ONLY_TAGS` and `FIREFOX_INVERT` go (`playwright.config.ts:90-97`), and the firefox project points back at `OTHER_ENGINE_INVERT` (`:132`). The comment "Seven tests carry it" is corrected either way.
  - Evidence: `npx playwright test --list --project=firefox` grows by the number of tests untagged. The "434 → 441" figure in the Phase 13 deferred item is stale. A local Windows Firefox run is not evidence.
- **D-11:** The HOME-08 limits in `e2e/perf/home-baseline.json` (468,770 B of JS transfer, 4,692 ms LCP) stay unchanged, and the perf dispatch on 1.66 must pass them. The file's `playwrightVersion` 1.64.0 and `containerTag` fields change only if they are made to read as the environment the limits were recorded in, or together with a real re-recording. A text-only edit that implies a 1.66 measurement is not allowed.

### Dev-only advisories (DEPS-09)
- **D-12:** Scope: every advisory that `npm audit` attributes only to development dependencies, at any severity including low. The list is read fresh after the `main` merge, because Phase 13's count (25: 3 low, 22 moderate) is stale and `main`'s development group bump has moved several packages.
- **D-13:** Fixes are tried in this order:
  1. An in-range update of the direct development dependency.
  2. A range-keyed override, the form `package.json` already uses (`"fflate@^0.8.0": "0.8.3"`, from 12-06). Decided by Tim, 2026-12-26 ("yes").
  3. A major bump of a development tool, only if lint, type-check, unit tests, the build and the three-engine E2E stay green.

  No `npm audit fix --force`, and no override keyed on a bare package name, which would hit every version in the tree.
- **D-14:** The production tree does not change. `npm audit --omit=dev` stays at 0, and `npm ls --omit=dev --all` is identical before and after. An override that would also move a production package is out, and is recorded as such.
- **D-15:** Every advisory left is recorded in one phase file (name at Claude's discretion, e.g. `20-ADVISORIES.md`) with its id, package, dependency path, severity, the reason no fix applies and a re-check trigger. A STATE.md line points to the file, so Phase 21's audit gate (CI-06) starts from it.

### Client-JS check (PERF-03)
- **D-16:** The measure stays the one behind every v2.1 figure: the raw byte sum of every `.js` file under `.next/static/chunks` after `npm run build`, plus the file count. Phase 19 went from 1,827,921 B to 1,832,008 B in 21 files, using the inline command in `19-01-PLAN.md:120`. The script also prints a breakdown that shows a new or grown chunk, such as the largest files and the file count against the base. It may print compressed sizes as information only.
- **D-17:** A committed script under `scripts/` reads a committed JSON budget file, which holds:
  - the base in bytes and its file count;
  - the commit, date and platform of the measurement, and the method;
  - an allowance list.

  The cap is the base plus the sum of the allowance lines. Over the cap, the script exits non-zero and its message names the overage in bytes. Paths and names are Claude's discretion.
- **D-18:** The check is a step in the existing `build` job of `ci.yml`, after the build. Going over the cap fails `CI OK` with no new job id, so `ci-ok.jq`, `check-ci-gate.mjs` and the selftest constants stay unchanged. Phase 21 moves the step into the build-and-smoke job. An npm script runs the same check locally.
- **D-19:** The Linux CI build is the authority. The base comes from the CI log of the final Phase 20 code (after D-03 steps 1 to 6). A local Windows figure is information only. If the two differ, both and the difference are recorded (the research gap "Linux CI vs local Windows").
- **D-36:** The client-JS script has a `--report-only` flag that prints everything and exits 0. It is used once, on the measuring push to a `ci/20-*` branch, because no base exists yet. The CI step the phase ships runs without it, so going over the cap fails `CI OK`. Decided by Tim, 2026-12-26 ("yes").
- **D-20:** Allowance model: Phase 20 commits the base and the per-feature-phase amount Tim sets. Each feature phase (22 to 25) adds its own allowance line in its first plan, in a commit with no feature code. That way a raised cap never shares a commit with the code that uses it (Pitfall 19). The amount to recommend at the checkpoint is 4,096 B per feature phase, the v2.1 per-phase convention; Phase 23's index estimate of 1.5 to 3 KB fits inside it. Tim sets the base and the cap once they are measured. The amount is decided by Tim, 2026-12-26: asked "is 4,096 B per feature phase right?", he replied "yes to all".
- **D-21:** If a dependency update pushes client JS over the cap (for example a monthly Dependabot batch), the fix is a base-reset commit that changes only the budget file. The commit records the bytes, the cause and the triggering commit, and never carries feature code. A base reset needs Tim's OK.
- **D-22:** The base (bytes, commit, method) goes into the PROJECT.md Key Decisions table (Pitfall 19).

### Photo-page LCP budget (PERF-04)
- **D-23:** The budget covers the page `e2e/perf/photo-baseline.spec.ts` already measures: the one Zermatt film-scan photo, `/photos/<slug>`, the page behind the 4,128 ms figure. The profile stays as it is: Pixel 7, 4× CPU, 150 ms latency, 200,000 B/s down, a fresh context per run, median of `PHOTO_LCP_RUNS` (default 5).
- **D-24:** The photo sample in that spec becomes a gate: median ≤ budget. The budget is read from a committed JSON, as HOME-08 reads `home-baseline.json`, which records the budget, the measured median, the container tag, the run id and the LCP element's file. The two region samples stay record-only.
  - In this phase the gate runs in the on-demand perf profile (`visual-baselines.yml`, suite `perf`). Phase 21 moves it into `full-suite.yml`.
  - Never per pull request (Pitfall 25).
- **D-25:** The budget is measured on the final toolchain (after D-03 steps 1 to 6), in the container, median of 5, in one declared perf dispatch.
  - Recommended to show Tim: the median plus 10 %, rounded up to the next 100 ms.
  - Alternatives at the same checkpoint: plus 5 %, or the median rounded up to 100 ms.
  - Tim sets the budget. A second declared perf dispatch proves the gate passes with the committed value.
- **D-26:** The perf dispatch also uploads `test-results/photo-baseline.json` as an artifact. Today only `home-baseline.json` is uploaded, and the photo results are only attached to the test report.

### Meta description (SEO-05)
- **D-27:** `SITE_DESCRIPTION` in `lib/metadata.ts` stays the single source for the root default (`app/layout.tsx:38`) and Home (`app/(site)/page.tsx:7`). The new text says "across the Alps" without listing regions, so it doesn't age as regions are added, and keeps today's two-part shape.
  - Approved text: "Tim Lui is a developer and photographer. Landscape photographs from across the Alps and software projects."
  - Decided by Tim, 2026-12-26: asked whether this text is "right as written?", he replied "yes to all". No further copy checkpoint, unless the wording has to change.
  - Next copies the description into `og:description` and `twitter:description` (comment in `lib/metadata.ts:18-20`), so nothing else needs editing.
- **D-28:** A Jest test pins the approved string word for word, so a later wording change shows up in a test diff. `e2e/seo.spec.ts:121-122` keeps its two checks: `/` equals the constant, and every other route differs from it.
- **D-29:** The OG image `alt` (`app/opengraph-image.tsx:16`, mentions the Matterhorn) changes only if it describes the site rather than the picture. If it describes what the image shows, it stays. If it changes, it joins the same copy checkpoint.

### `THREE.Clock` (CLEAN-05)
- **D-30:** The warning is re-checked after D-03 steps 1 and 2:
  1. Capture console warnings on Home's 3D path in a production build. `e2e/helpers/audit.ts` collects errors only, so this is a separate capture.
  2. Read R3F's releases and issues. The installed versions are three 0.187.0 and `@react-three/fiber` 9.8.2.

  Outcomes:
  - If the warning is gone, record the version that removed it.
  - If it is still there, take an R3F release that drops it, inside the React 19.3 support range, only if lint, type-check, unit tests and E2E are green, Visual Regression is zero-diff and HOME-08 passes. Otherwise keep the warning, recorded with the upstream link and a re-check trigger.
  - Never silence `console.warn`, and never patch R3F.

  The outcome goes into PROJECT.md's tech debt list and the plan SUMMARY.

### Real-Safari Tab check (CLEAN-06)
- **D-31:** Retired. Decided by Tim, 2026-12-26: asked "should I retire it, and what reason should I record?", he replied "yes to all", which gave no reason. Shown the text below and asked "May I record that as your reason for retiring the Safari Tab check?", he replied "yes". `.planning/WINDOWS.md` row 3 is waived with exactly this text:

  > Linux WebKit in CI already runs the Tab and Shift+Tab steps on every push. The row only stood in for a local WebKit run that was blocked at the time. I accept that macOS Safari's default of skipping links and buttons on Tab stays untested.

  - Supporting evidence, not part of his reason: Linux WebKit in CI has run the Tab and Shift+Tab leg of the E5 composite (`e2e/photos-sweep.spec.ts:379-386`) on every push since the 12-23 triage (run 41565046890). Its only tag, `@no-win-webkit`, drops it from Windows WebKit alone. The row stood in for a local WebKit run that the CSP blocked at the time. After Phase 21 the leg runs in the full suite's WebKit.
  - Caveat, which his reason accepts: macOS Safari by default skips links and buttons on Tab unless "Press Tab to highlight each item" is on. Playwright's WebKit does not model that, so only real Safari checks it.

### Codebase maps (housekeeping, no requirement ID)
- **D-32:** The five maps last changed on 2026-02-16 get a dated "historical: read the code, do not plan from this" banner: `.planning/codebase/ARCHITECTURE.md`, `CONCERNS.md`, `CONVENTIONS.md`, `STRUCTURE.md` and `TESTING.md`. `INTEGRATIONS.md` (2026-11-06) and `STACK.md` (2026-11-26) stay; `STACK.md`'s versions are corrected to the phase's final set where they are wrong. A full `/gsd-map-codebase` refresh is offered to Tim before Phase 22, not done here (Pitfall 28).

### Process
- **D-33:** Branch `gsd/phase-20-toolchain-baselines` (the config's `phase_branch_template`) is cut locally in this worktree from the milestone tip that holds this CONTEXT, with no upstream, as for Phase 19.1, whose background session could work only in a linked worktree. The phase ships as its own pull request to `main` once Tim has merged #170 (still a draft on 2026-12-26). Tim merges it with a merge commit.
- **D-34:** CI evidence needs pushes of `ci/20-*` branches and the declared dispatches: the re-baseline (D-08) and the perf measurement and gate proof (D-25). Decided by Tim, 2026-12-26. He was asked: "may I push new `ci/20-*` branches and run the three planned dispatches (one visual, two perf)? That excludes force pushes, pushes to the phase branch or `main`, and PNG commits." He replied "yes to all".
  - Covered: plain pushes of new `ci/20-*` branches, reading their runs, and exactly three dispatches (one `visual`, two `perf`), with download and compare.
  - Not covered: force pushes, pushing the phase branch or `main`, PNG commits, a fourth dispatch or a repeat of a failed one, and fast-forward pushes to an existing `ci/20-*` branch, which the question did not name. A CI fix therefore goes to a new branch name.
- **D-35 [informational]:** At phase close, the last full CI run of the old pipeline (run id and SHA) is recorded in VERIFICATION as the known-good heavy baseline (ROADMAP "Phase close").

### Tim's checkpoints (inputs the roadmap reserves for him)
Answered on 2026-12-26 and no longer open: the `ci/20-*` pushes and three dispatches (D-34), the meta description (D-27), the Safari retirement and its reason (D-31), the per-feature amount (D-20). Still open:
- Merge #170 into `main` before this phase's pull request.
- If the `main` merge is not zero-diff: the exception and its PNG set (D-04).
- Any Playwright 1.66 re-baseline exception, and the PNG commits (D-08).
- The client-JS base and cap (D-20); later, any base reset (D-21).
- The photo-page LCP budget (D-25).
- Close #173 if Dependabot has not closed it by phase close (D-09).

### Carried forward (decided earlier, not re-asked)
- Tim, 2026-12-26 (ROADMAP v2.2 rules): "Upgrade first": DEPS-07, DEPS-08, DEPS-09, PERF-03 and PERF-04 land under today's full three-engine CI, before the CI cut. The full suite is "Manual only". No new npm dependencies for v2.2 features (an update or override of an existing package is not one). No `concurrency` block that can cancel a run on `main`, and no manual start in `ci.yml`.
- Zero-diff exception policy; baselines only from the CI baseline container; only Tim commits PNGs (PROJECT.md Key Decisions, Phase 7).
- Merge commits only into `main`; Tim merges; planning docs cite SHAs (`main` ruleset, 13 D-01 to D-05).
- HOME-08's "total-keep" metric and its limits (Tim, 09-13).
- Per-platform test tags with reason comments, never `test.skip` or `.fixme` (12-23; GUARD-03).
- Install with the bundled npm, not the global 11.6.1 shim in `%APPDATA%\npm`, which rewrites unrelated lockfile metadata.

### Claude's Discretion
- Script, budget-file and npm-script names and paths (D-17, D-18, D-24); the breakdown format (D-16).
- How D-11's version fields are labelled.
- Whether a test asserts that `THREE.Clock` stays gone, if it is gone (D-30).
- The advisory file's name (D-15).
- The plan split and waves, within D-03's order.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase scope and requirements
- `.planning/ROADMAP.md` § "Phase 20: Toolchain & Baselines" and the v2.2 rules above "Phase Details": goal, five success criteria, inputs from Tim, scope notes, phase close
- `.planning/REQUIREMENTS.md`: DEPS-07, DEPS-08, DEPS-09, PERF-03, PERF-04, SEO-05, CLEAN-05, CLEAN-06
- `.planning/STATE.md` § "Blockers/Concerns": #170 first, the 9 B client-JS margin, #165/#173

### Research (v2.2)
- `.planning/research/SUMMARY.md` § "Phase 20", "Where the Researchers Disagree" #1, "Gaps to Address" (Chromium 160 vs 161, Linux vs Windows client-JS sum)
- `.planning/research/PITFALLS.md` Pitfalls 6, 9, 19, 25 and 28
- `.planning/research/STACK.md` § "Version Compatibility" (Playwright 1.66 browsers and breaking changes) and § "Installation" (bundled npm)

### Earlier decisions and procedures
- `.planning/PROJECT.md` § "Key Decisions": the zero-diff exception policy, baselines from the CI container, HOME-08 "total-keep", 12-06 package hygiene (fflate scoped override; `THREE.Clock` deferred), the `@types/three` exact pin (Phase 18 D-27); § "Context": the v2.1 tech-debt list
- `.planning/milestones/v2.1-phases/13-repo-safety-test-debt/deferred-items.md`: the `@firefox-43967` mechanism and the dev-only advisory item
- `.planning/milestones/v2.1-phases/19-drone-loops/19-01-PLAN.md` (D-23 client-JS method, line 120) and `19-01-SUMMARY.md` (the perf dispatch procedure, run 50501247882)
- `.planning/milestones/v2.1-phases/19-drone-loops/19-CONTEXT.md` D-05 and its amendments (the LCP rules for region pages)
- `.planning/milestones/v2.1-MILESTONE-AUDIT.md`: the v2.1 tech-debt source
- `.planning/WINDOWS.md` row 3: the real-Safari item
- `e2e/visual/README.md`: the zero-diff and baseline procedure
- `scripts/README.md`: the guard and CI script notes

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `e2e/perf/home-baseline.spec.ts` with `home-baseline.json`: the gate pattern for D-24 (median of N, limits read from a committed JSON, `toBeLessThanOrEqual` at `:312` and `:316`).
- `e2e/perf/photo-baseline.spec.ts`: already measures the film-scan photo page (`:54-55`, `:125`), records the LCP element's file and the Playwright version, and takes `PHOTO_LCP_RUNS` and `PHOTO_LCP_OUT`. Today all three samples are record-only (`:140-153`).
- The `19-01-PLAN.md:120` inline node walker: the chunk-sum method for D-16.
- `scripts/guards/check-install-parity.mjs` check 4 (`:18`, `:212-216`), with fixtures in `scripts/guards/__selftest__/parity/`: keeps every container string equal to the lockfile version.
- `scripts/ci/check-visual-run.mjs`: polls the Visual Regression result for a SHA (exit 0 pass, 1 fail, 2 pending, missing or error).
- `.github/workflows/visual-baselines.yml`: suite `visual` or `perf`, update mode `changed` or `all`. The perf step runs `npx playwright test --project=perf` with `PW_CONTAINER_TAG`.
- `lib/metadata.ts`: `SITE_DESCRIPTION` and `pageMetadata` (never sets openGraph or twitter).

### Established Patterns
- `ci.yml` jobs: `changes`, `lint-and-typecheck`, `unit-tests`, `e2e-tests` (chromium/firefox/webkit, `--fail-on-flaky-tests`), `visual-regression`, `build`, `dependency-review` (pull requests only), `security-audit`, `ci-ok`. A new job id touches `ci-ok.jq`, `check-ci-gate.mjs` and the selftest; a new step does not (D-18).
- `security-audit` (`ci.yml:330-356`) only warns and has no `--omit=dev`. Phase 20 leaves it as it is; CI-06 in Phase 21 rewrites it.
- The `perf` Playwright project (`playwright.config.ts:10-15`, `:163-168`) is excluded from the engine projects and runs only on the perf dispatch.
- `e2e/helpers/audit.ts:39` `ALLOWED_CONSOLE` collects console errors only, so a deprecation warning is never seen by the test suite.
- `@playwright/test` uses a caret range in `package.json:88`; the lockfile holds the exact 1.65.0.

### Integration Points
- `ci.yml` `build` job: the client-JS step (D-18).
- `visual-baselines.yml` perf step: the `photo-baseline.json` artifact (D-26).
- `playwright.config.ts:90-97` and `:132`: the Firefox invert (D-10).
- `e2e/seo.spec.ts:4` and `:121-122`; `app/layout.tsx:38`; `app/(site)/page.tsx:7`; `app/opengraph-image.tsx:16` (D-27 to D-29).
- `package.json:69` (`@react-three/fiber` ^9.8.2), `:82` (three ^0.187.0), `:88` (`@playwright/test`).

</code_context>

<specifics>
## Specific Ideas

- `main` since `d01bdcb` (8 commits, tip `e171382`):
  - motion 14.14.0 → 15.0.3 (major)
  - next and eslint-config-next 16.5.1 → 16.5.3
  - resend 6.43.2 → 6.48.0
  - `@types/react` 19.3.3 → 19.3.4
  - `@types/three` 0.183.1 → 0.187.0
  - `@typescript-eslint/eslint-plugin` 8.75 → 8.76
  - postcss 8.5.34 → 8.5.35
  - prettier 3.10.2 → 3.10.3
  - proj4 2.22.0 → 2.23.0
  - also PRs #167 and #169
- Figures to start from:
  - Phase 19 client-JS base 1,827,921 B in 21 files, cap 1,832,017 B, final 1,832,008 B (local Windows builds).
  - Photo page LCP 4,128 ms, record-only.
  - HOME-08 limits 468,770 B and 4,692 ms.
- The Phase 19 region-page LCP rules (Zermatt ≤ 1,300 ms; Saalfelden poster no slower than its cover, 19 D-05 as amended) are not committed assertions in `photo-baseline.spec.ts` at `a0a4c5e`. PERF-04 covers the photo page only. See Deferred.
- Pull request #173 (Dependabot, Playwright 1.66.1) is red on Lint and Type Check (parity) and on every E2E and Visual Regression leg, as the container tags were not moved.

</specifics>

<deferred>
## Deferred Ideas

- Committed LCP gates for the region pages (Zermatt ≤ 1,300 ms; Saalfelden poster ≤ cover). PERF-04 names only the photo page. Phase 22 re-measures region LCP and could add them.
- A full `/gsd-map-codebase` refresh before Phase 22 (D-32), if Tim wants it.
- The audit gate that fails `CI OK` on production high or critical advisories and on call errors: Phase 21 (CI-06). Phase 20 only fixes and records the dev-only advisories.

### Reviewed Todos (not folded)
- "Keep the drone loop's Pause button on the first screen on low windows" (`.planning/todos/pending/2026-12-19-keep-the-drone-loop-s-pause-button-on-the-first-screen-on-lo.md`). The matcher scored it 0.9, above auto mode's 0.4 fold threshold, but it is not folded: its frontmatter says `resolves_phase: 22`, the roadmap puts VIDEO-04 in Phase 22 by Tim's decision ("the Pause fix goes with the region-page work in Phase 22"), and Phase 20 allows no UI change.

</deferred>

---

*Phase: 20-toolchain-baselines*
*Context gathered: 2026-12-26*
