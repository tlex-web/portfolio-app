# Phase 20: Toolchain & Baselines - Research

**Researched:** 2026-12-26
**Domain:** dependency merge, Playwright upgrade and re-baseline, npm advisory remediation, CI budget gates (client JS, LCP), small copy and debt items
**Confidence:** HIGH for the merge, Playwright 1.66.1 facts, the advisory inventory and the in-repo integration points; MEDIUM for the cross-major overrides and the Firefox fix; LOW for the Linux-against-Windows client-JS equality (no same-commit pair has been measured)

<user_constraints>
## User Constraints (from CONTEXT.md)

CONTEXT.md was gathered in `--auto` mode. Every D-NN is Claude's recommended default, not Tim's reply, except items marked "Carried forward". They are the locked plan basis. Every item under "Tim's checkpoints" stays a human checkpoint.

> **Superseded copy:** this section was copied before Tim answered the planning questions on 2026-12-26. Where it differs from `20-CONTEXT.md` (D-07, D-20, D-27, D-31, D-34 and the checkpoint list), 20-CONTEXT.md is right.

### Locked Decisions (copied verbatim from 20-CONTEXT.md `<decisions>`)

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
- **D-20:** Allowance model: Phase 20 commits the base and the per-feature-phase amount Tim sets. Each feature phase (22 to 25) adds its own allowance line in its first plan, in a commit with no feature code. That way a raised cap never shares a commit with the code that uses it (Pitfall 19). The amount to recommend at the checkpoint is 4,096 B per feature phase, the v2.1 per-phase convention; Phase 23's index estimate of 1.5 to 3 KB fits inside it. Tim sets the base, the cap and the amount.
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
  - Draft for Tim: "Tim Lui is a developer and photographer. Landscape photographs from across the Alps and software projects."
  - Tim approves the words exactly at a copy checkpoint, as in 17 D-14, 18 D-20 and 19 D-17.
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
- **D-31:** Retirement is the option to recommend, but it needs Tim's literal reply and his reason. `.planning/WINDOWS.md` row 3 closes either way, with evidence or with his reason.
  - Draft reason: Linux WebKit in CI has run the Tab and Shift+Tab leg of the E5 composite (`e2e/photos-sweep.spec.ts:379-386`) on every push since the 12-23 triage (run 41565046890). Its only tag, `@no-win-webkit`, drops it from Windows WebKit alone. The row stood in for a local WebKit run that the CSP blocked at the time. After Phase 21 the leg runs in the full suite's WebKit.
  - Caveat to show Tim: macOS Safari by default skips links and buttons on Tab unless "Press Tab to highlight each item" is on. Playwright's WebKit does not model that, so only real Safari checks it.
  - If Tim runs the check instead, he follows a short written script on macOS Safari or on an iPad with a keyboard.

### Codebase maps (housekeeping, no requirement ID)
- **D-32:** The five maps last changed on 2026-02-16 get a dated "historical: read the code, do not plan from this" banner: `.planning/codebase/ARCHITECTURE.md`, `CONCERNS.md`, `CONVENTIONS.md`, `STRUCTURE.md` and `TESTING.md`. `INTEGRATIONS.md` (2026-11-06) and `STACK.md` (2026-11-26) stay; `STACK.md`'s versions are corrected to the phase's final set where they are wrong. A full `/gsd-map-codebase` refresh is offered to Tim before Phase 22, not done here (Pitfall 28).

### Process
- **D-33:** Branch `gsd/phase-20-toolchain-baselines` (the config's `phase_branch_template`) is cut locally in this worktree from the milestone tip that holds this CONTEXT, with no upstream, as for Phase 19.1, whose background session could work only in a linked worktree. The phase ships as its own pull request to `main` once Tim has merged #170 (still a draft on 2026-12-26). Tim merges it with a merge commit.
- **D-34:** CI evidence needs pushes of `ci/20-*` branches and the declared dispatches: the re-baseline (D-08) and the perf measurement and gate proof (D-25). **No approval exists yet.** Before the first push, ask Tim. The option to offer as recommended is "ci/20-* plus declared dispatches", the shape Tim gave `ci/18-*` and `ci/19-*`:
  - covered: plain pushes of new `ci/20-*` branches, fast-forward fix pushes, reading their runs, and each dispatch a plan declares, with download and compare;
  - excluded: force pushes, pushing the phase branch or `main`, PNG commits, and any undeclared dispatch.

  Until Tim replies, no executor pushes.
- **D-35 [informational]:** At phase close, the last full CI run of the old pipeline (run id and SHA) is recorded in VERIFICATION as the known-good heavy baseline (ROADMAP "Phase close").

### Tim's checkpoints (inputs the roadmap reserves for him)
- Merge #170 into `main` before this phase's pull request.
- Approve the `ci/20-*` pushes and declared dispatches (D-34).
- If the `main` merge is not zero-diff: the exception and its PNG set (D-04).
- Any Playwright 1.66 re-baseline exception, and the PNG commits (D-08).
- The client-JS base, cap and per-feature amount (D-20); later, any base reset (D-21).
- The photo-page LCP budget (D-25).
- The meta description wording, and the OG alt if it changes (D-27, D-29).
- Run or retire the real-Safari check, with his reason (D-31).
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

### Deferred Ideas (OUT OF SCOPE, copied verbatim)

- Committed LCP gates for the region pages (Zermatt ≤ 1,300 ms; Saalfelden poster ≤ cover). PERF-04 names only the photo page. Phase 22 re-measures region LCP and could add them.
- A full `/gsd-map-codebase` refresh before Phase 22 (D-32), if Tim wants it.
- The audit gate that fails `CI OK` on production high or critical advisories and on call errors: Phase 21 (CI-06). Phase 20 only fixes and records the dev-only advisories.

### Reviewed Todos (not folded)
- "Keep the drone loop's Pause button on the first screen on low windows" (`.planning/todos/pending/2026-12-19-keep-the-drone-loop-s-pause-button-on-the-first-screen-on-lo.md`). The matcher scored it 0.9, above auto mode's 0.4 fold threshold, but it is not folded: its frontmatter says `resolves_phase: 22`, the roadmap puts VIDEO-04 in Phase 22 by Tim's decision ("the Pause fix goes with the region-page work in Phase 22"), and Phase 20 allows no UI change.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| DEPS-07 | The milestone line includes `main`'s Dependabot updates since the v2.1 close tip, with the full three-engine CI and visual regression green on it | The merge is conflict-free, and it brings exactly `main`'s `package.json` and `package-lock.json` and nothing else. `main`'s own CI on `e171382` (run 50888317817) is green in every job, Visual Regression and all three E2E legs included. See "Merge findings" |
| DEPS-08 | Playwright 1.66.x and every container tag in one commit, re-baselined alone; `@firefox-43967` removed or kept with a reason | 1.66.1 browser set read from the package; container `v1.66.1-noble` exists; the breaking changes hit no assertion here; the Firefox crash is reported fixed from Firefox r1575 (1.66.1 ships r1589); the expected Firefox count goes from 707 to 712 |
| DEPS-09 | Dev-only advisories fixed where an update or override exists; the rest recorded | A fresh audit inventory: 30 advisories (25 moderate, 5 high), production 0, the same after the merge. In-range updates bring it to 22, and three range-keyed overrides bring it to 0 in a lockfile simulation, with the production tree unchanged |
| PERF-03 | Committed client-JS script, base and cap with a per-feature allowance; over the cap fails CI | The build is Turbopack. The build artifact never uploads, so the base must be printed in the build log. The integration point is a step after `ci.yml:299-304`. Determinism evidence and the stale-chunk pitfall are below. A script skeleton is included |
| PERF-04 | Photo page LCP budget (median of 5, on-demand perf profile), enforced | The gate pattern is copied from `home-baseline.spec.ts:299-324`. The photo spec does not record the photo's LCP file yet. Two workflow edits are needed: the artifact upload, and recording the run id |
| SEO-05 | Home and default meta descriptions describe the Alps-wide album | `SITE_DESCRIPTION` is the single source, and no client file imports it. The OG alt describes the picture (the Matterhorn contour), so it stays under D-29 |
| CLEAN-05 | `THREE.Clock` warning gone after an upgrade or kept with a reason | three deprecated Clock in r183. R3F 9.8.2 is the latest stable release and still constructs `THREE.Clock`. It is removed only in R3F v10, which is still in beta (pmndrs/react-three-fiber#3741). The expected outcome is "kept with reason" |
| CLEAN-06 | Real-Safari Tab check run or retired with Tim's reason | Verified that the E5 composite with its Tab and Shift+Tab leg ran and passed in Linux WebKit on `main`'s run 50888317817. The WINDOWS.md row is closed through `gsd-tools windows waive|fixed 3` |
</phase_requirements>

## Project Constraints (from AGENTS.md / CLAUDE.md)

- `AGENTS.md`: "This is NOT the Next.js you know". Read `node_modules/next/dist/docs/` before writing Next code and heed deprecation notices. (Phase 20 writes no app code beyond the `SITE_DESCRIPTION` string.) `next dev` re-adds the AGENTS.md block, so committing it with the work keeps the tree clean. [VERIFIED: AGENTS.md]
- No repo `CLAUDE.md` and no `.claude/skills`. User-global directives: verify before modifying working code, flag regression risks, and present options in comparison tables. [VERIFIED: ~/.claude/CLAUDE.md]
- Memory rules that bind execution: install with the bundled `npm-cli.js`, not the global 11.6.1 shim; only Tim commits PNGs; never tell a subagent "Tim approved X" without his literal reply; search with `git grep`, because `.env.local` exists; a background session works only in a linked worktree; stop `next start` before `npm ci`; kill orphan `next start` after local Playwright scripts. [CITED: user memory index]

## Summary

**The merge is the easy part.** `git merge-tree --write-tree HEAD origin/main` exits 0 with no conflicts. The merged tree's `package.json` and `package-lock.json` are blob-identical to `origin/main`'s (`3d51d72…`, `2831c2f…`), and the merged code differs from `main`'s only by two test-data and comment-path edits of the v2.1 close. `main`'s own push run on `e171382` (run 50888317817) passed every job, including Visual Regression and the three E2E legs, with motion 15.0.3, Next 16.5.3 and `@types/three` 0.187.0. So D-04's stop (a non-zero diff on the merge) is unlikely, and D-05's conflict rule will not trigger. [VERIFIED: git merge-tree, git rev-parse, gh api runs/50888317817/jobs]

**Playwright 1.66.1 is low-risk for this suite.** Its `browsers.json` pins Chromium 161.0.8219.4 (r1260), Firefox 162.0.1 (r1589) and WebKit 27.2 (r2413). 1.66.0 had Chromium 160.0.8195.19, which explains the disagreement between the two research files: both were right, for different patches. None of 1.66's breaking changes reaches an assertion: the repo has no aria snapshots, no `<select>` or `<option>`, no cookie API calls, and only `page.waitForFunction` (the change is to `locator.waitForFunction`). The Firefox crash behind `@firefox-43967` is reported fixed from Firefox r1575 on, so the five tagged tests should pass on 1.66.1, and Firefox's count on `main` should go from 707 to 712. The visual re-baseline (Chromium 158 → 161) is the one genuinely unknown outcome. The 1.64 → 1.65 jump (Chromium 156 → 158) changed zero PNGs. [VERIFIED: npm pack playwright-core@1.66.1/1.66.0, gh release view, git grep, MCR tags list]

**The advisories and the budgets need care.** `npm audit` reports 30 dev-only advisories (25 moderate, 5 high), and production is 0, before and after the merge. They come from 7 GHSAs in 5 packages. `npm update typescript-eslint ws semver` (in-range) clears the semver, ws and typescript-eslint chains and leaves 22. The remaining glob, minimatch and parse5 advisories have no fix inside their current majors, so only cross-major range-keyed overrides clear them. In a lockfile-only simulation, those overrides reach 0 with `npm ls --omit=dev --all` unchanged, but Jest has to prove they work. For PERF-03: the build is Turbopack. The existing `nextjs-build` upload never uploads anything (`include-hidden-files: false` drops `.next/`), so the CI base must be printed into the build log. A local Windows build in this worktree has no CR bytes and no absolute paths in any chunk, which is evidence (not proof) that Linux and Windows sums match. `THREE.Clock` cannot be fixed inside R3F 9 (it is removed only in R3F 10, which is in beta), so CLEAN-05 resolves as "kept with reason".

**Primary recommendation:** Run D-03 in order. Expect a zero-diff merge, a green 1.66.1 bump with all five Firefox tags removable, and an advisory fix in two commits (in-range update, then overrides behind a Jest-with-coverage gate). Record CLEAN-05 as "kept: pmndrs/react-three-fiber#3741, re-check when R3F 10 is stable". Measure client JS and photo LCP last, from CI logs and the perf dispatch.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Dependency merge and install (DEPS-07) | Repo / lockfile | CI (`npm ci`, `npm ls --depth=0`) | The lockfile is the contract; CI proves it installs and builds |
| Playwright version and container parity (DEPS-08) | CI workflows (`ci.yml`, `visual-baselines.yml`) | Lint guard (`check-install-parity.mjs` check 4) | The container tag must equal the lockfile version; the guard enforces it at lint time |
| Firefox tag exclusion | Test config (`playwright.config.ts` grepInvert) | Spec titles | Per-project grepInvert drops tagged titles; no skip or fixme (GUARD-03) |
| Advisory remediation (DEPS-09) | Repo (`package.json` overrides, lockfile) | CI Security Audit (warn-only today) | Dev tree only; production tree must stay identical |
| Client-JS budget (PERF-03) | CI `build` job step | Repo script + JSON budget | The authority is the Linux build; the script must run after `npm run build` in the same job |
| Photo LCP budget (PERF-04) | On-demand perf workflow (`visual-baselines.yml` suite `perf`) | Spec + committed JSON | Lab measurement in the pinned container; never per PR |
| Meta description (SEO-05) | Frontend server (metadata, RSC) | — | `SITE_DESCRIPTION` is read by server modules only; no client chunk |
| THREE.Clock warning (CLEAN-05) | Browser (R3F store in a client chunk) | — | `new THREE.Clock()` runs on Canvas mount in the client |
| Real-Safari check (CLEAN-06) | Process (ledger, Tim) | CI WebKit evidence | A ledger row closed by `gsd-tools windows` |

## Merge findings (DEPS-07)

| Fact | Evidence |
|------|----------|
| `origin/main` = `e17138204162aa5feed1c5756fe93e528a187183`, 8 commits not on HEAD | `git log HEAD..origin/main` [VERIFIED] |
| Merge base is `7af0b72` (19.1 tip), not `d01bdcb`; `d01bdcb` is an ancestor of HEAD but not of `origin/main` | `git merge-base`, `--is-ancestor` [VERIFIED] |
| No conflicts: `git merge-tree --write-tree --name-only HEAD origin/main` printed tree `5c9c6f7…` and exit 0 | [VERIFIED] |
| Merged `package.json` and `package-lock.json` are blob-identical to `origin/main`'s; `git diff --stat HEAD <merged tree>` lists only those two files | [VERIFIED] |
| HEAD side changed only `.planning/**`, `data/__tests__/overview.test.ts` (a `.planning` path string) and `scripts/media/lib/clip-args.mjs` (a comment path) since `7af0b72` | `git diff 7af0b72 HEAD` [VERIFIED] |
| `main` run 50888317817 (push, `e171382`, 2026-12-21): Lint and Type Check, Unit Tests, E2E chromium, firefox and webkit, Visual Regression, Build, Security Audit and CI OK all `success` | `gh api …/runs/50888317817/jobs` [VERIFIED] |
| Engine totals on that run: chromium 804, firefox 707, webkit 710, all expected, 0 flaky, 0 skipped | HTML report `report.json` stats from the run's artifacts [VERIFIED] |
| #170 (draft, head `d01bdcb`, base `main`) is an ancestor of HEAD | `gh pr view 170`, `git merge-base --is-ancestor` [VERIFIED] |

**Consequence for D-02:** when Tim merges #170, `main` gets a new merge commit (parents `e171382`-or-later and `d01bdcb`) that the phase branch lacks. `git log HEAD..origin/main` is then non-empty, so a second clean merge is needed before the PR opens. If #170 lands before Phase 20's first merge, one merge covers both. [VERIFIED: git topology above; the second merge's cleanliness is ASSUMED but follows from both parents already being in HEAD]

## Standard Stack

### Core (versions moved in this phase)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `@playwright/test` | 1.66.1 (published 2026-12-17) | E2E, visual, perf runner | D-06; newest 1.66 patch [VERIFIED: npm registry time] |
| `mcr.microsoft.com/playwright` | `v1.66.1-noble` | CI container for e2e, visual and perf | Tag exists on MCR [VERIFIED: mcr.microsoft.com/v2/playwright/tags/list] |
| `typescript-eslint` (transitive via `eslint-config-next` `^8.56.0`) | 8.58.0 → 8.77.0 in range | Removes the `@typescript-eslint/typescript-estree` 8.58 → `minimatch` 10.2.5 chain | In-range update [VERIFIED: lockfile simulation] |
| `ws` (transitive via `jsdom` `^8.18.0`) | 8.22.1 → 8.23.x | GHSA-37g9-w4hg-h9qr (high) patched in 8.23.0 | In-range [VERIFIED: gh api advisories] |
| `semver` 6.x (nested under `@babel/core`, `eslint-plugin-import`, `eslint-plugin-react`, `node-exports-info`) | 6.3.1 → 6.3.2 | GHSA-rfgr-cjwv-66j6 patched in 6.3.2 | In-range [VERIFIED] |

### Overrides needed for the rest (cross-major, D-13 step 2/3 territory)

| Override (range-keyed, the existing `fflate@^0.8.0` form) | Target | Clears | Risk |
|---|---|---|---|
| `"glob@^13.0.6"` (jest-config, jest-runtime, @jest/reporters) | `14.0.9` (2026-12-08) | GHSA-3g3m-2fjr-6pw4, GHSA-qxr8-q827-836c (13.x has no patch for qxr8: vulnerable `>=13.0.5 <=14.0.5`) | glob 14 changes `ignore` semantics for `/`-leading patterns and switches to minimatch 11 [CITED: github.com/isaacs/node-glob changelog.md "## 14"] |
| `"glob@^10.4.1"` (test-exclude 7.0.2) | `14.0.9` | same | test-exclude calls `glob.sync(...)` and `await glob(...)` with `{cwd,nodir,dot,posix,ignore}` (both exist in glob 14) [VERIFIED: test-exclude-7.0.2/index.js:4,114-128; glob-14.0.9 dist/commonjs/index.d.ts:70-75] |
| `"minimatch@^10.2.2"` (test-exclude; glob 13 copies vanish with the glob override) | an 11.x ≥ 11.0.8 | GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4 (10.x tops out at 10.2.6, no patch) | minimatch 11 is a major [VERIFIED: npm view minimatch@10 version] |
| `"parse5@^7.2.1"` (jsdom 26.1.0) and `"parse5@^7.0.0"` (`@types/jsdom` 21.1.7) | `8.1.1` | GHSA-wp8c-jm64-5g84 (high; only patched in 8.1.1) | parse5 8 is ESM-only (`"type": "module"`); jsdom 26 is CJS and needs `require(esm)` (Node 24 has it). jsdom 27.x itself depends on `parse5 ^8.0.0`, so the API fits [VERIFIED: npm view parse5@8.1.1 type; jsdom@27 dependencies.parse5]. Whether jsdom 26 runs on it is [ASSUMED] until Jest runs |

Lockfile simulation (temp copy outside the repo, bundled npm 11.21.3, `--package-lock-only`): in-range update 30 → 22, plus the overrides above → **0**, and `npm ls --omit=dev --all --package-lock-only` identical before and after. [VERIFIED: /tmp simulation this session]

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Range-keyed overrides (`"glob@^13.0.6": "14.0.9"`) | Parent-nested (`"test-exclude": { "glob": "14.0.9" }`) | CONTEXT D-13 first said "nested under its parent" and was changed to range-keyed on 2026-12-26 (Tim), because the 12-06 precedent in `package.json:122-125` is range-keyed (`"fflate@^0.8.0": "0.8.3"`, `"wkt-parser@^1.5.5": "1.5.6"`). Range-keyed also scopes to the matching copies only. Both meet D-14 if the production tree diff is empty. Recommend range-keyed, the form the repo already uses, and note the wording gap in the plan |
| Overriding glob/minimatch/parse5 | Recording them as "no fix in range" (D-15) | Lower risk, but leaves 2 high (parse5) and 20 moderate. DEPS-09 says "fixed where an update **or override** exists", and overrides do exist, so recording them without trying contradicts the requirement unless Jest fails |
| Overriding jsdom 26 → 27.x under jest-environment-jsdom | parse5-only override | A larger jump (jsdom major); try only if the parse5-only override breaks Jest |
| `npm audit fix` | — | Suggests *downgrading* jest to 30.4.2 and jest-environment-jsdom to 30.4.1 (`isSemVerMajor: true`) because the advisory ranges are attributed to every jest 30.5 package. Misleading; D-13 already forbids `--force` [VERIFIED: audit.json fixAvailable] |

**Installation (executor, after the merge):**
```bash
NPM='node "C:/Program Files/nodejs/node_modules/npm/bin/npm-cli.js"'
# Playwright bump (one commit with the four container strings):
eval $NPM install --save-dev @playwright/test@1.66.1
# Advisories step 1 (in range, lockfile only changes):
eval $NPM update typescript-eslint ws semver
# Advisories step 2: add the overrides to package.json, then:
eval $NPM install
eval $NPM ci && eval $NPM audit && eval $NPM audit --omit=dev
```
Note: `npm update typescript-eslint ws semver` also moved the direct `@typescript-eslint/eslint-plugin` and `@typescript-eslint/parser` from 8.76.0 to 8.77.0 in the lockfile (still inside `^8.75.0` and `^8.59.0`), and `package.json` was unchanged. [VERIFIED: simulation diff]

## Package Legitimacy Audit

No new package enters the tree. Every row is an existing package moving version.

| Package | Registry | Age (version used) | Downloads/wk | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| @playwright/test | npm | 1.66.1: 9 days | 129.7M | github.com/microsoft/playwright | SUS (`too-new` only) | Flagged: planner adds checkpoint:human-verify before install (13-18 precedent "after Tim checks the package") |
| glob | npm | 14.0.9: 18 days (latest 15.0.15 is the "too-new" one) | 498.8M | github.com/isaacs/node-glob | SUS (`too-new`, on latest) | Flagged: use 14.0.9, not latest |
| minimatch | npm | 11.0.8+: 45 days; latest 11.0.27 published today | 972.6M | github.com/isaacs/minimatch | SUS (`too-new`) | Flagged: 20 releases in 6 weeks. Prefer an 11.x already in the lockfile (11.0.18) or one ≥ 7 days old |
| parse5 | npm | 8.1.1: 49 days | 250.0M | github.com/inikulin/parse5 | OK | Approved (cross-major risk noted) |
| ws | npm | 8.23.4: 8 days | 421.3M | github.com/websockets/ws | SUS (`too-new`) | Flagged; any 8.23.x clears the advisory |
| semver | npm | 6.3.2 | 1.18B | github.com/npm/node-semver | OK | Approved |
| typescript-eslint | npm | 8.77.0: 5 days | 123.0M | github.com/typescript-eslint/typescript-eslint | SUS (`too-new`) | Flagged; in-range, pulled by `npm update` |

`npm view <pkg>@<ver> scripts.postinstall` is empty for all seven. [VERIFIED: gsd-tools package-legitimacy check, npm view]

**Packages removed due to [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** @playwright/test, glob, minimatch, ws, typescript-eslint. Every flag is `too-new`, with no other signal. The planner inserts one checkpoint:human-verify covering the bump and one covering the advisory set.

## Architecture Patterns

### System Architecture Diagram

```
 origin/main (e171382) ──merge commit──► phase branch ──push──► ci/20-* ──► CI (ci.yml)
                                             │                          ├─ lint+typecheck (guard:parity check 4: container == lockfile)
                                             │                          ├─ unit tests (+ test-count ratchet)
                                             │                          ├─ e2e chromium | firefox | webkit (container v1.66.1-noble)
                                             │                          ├─ visual regression (container) ── zero diff? ──┐
                                             │                          ├─ build ─► [NEW] client-JS check ─► over cap? ─► fail
                                             │                          └─ security audit (warn only)                    │
                                             │                                         all ─► CI OK                     │
                                             │                                                                           ▼
                                             └──declared dispatch──► visual-baselines.yml ──suite visual──► PNG artifact ─► compare ─► Tim commits (if any)
                                                                                         └──suite perf────► home-baseline.json + [NEW] photo-baseline.json
                                                                                                             HOME-08 gate + [NEW] photo LCP gate
```

### Recommended file layout (Claude's discretion; names are suggestions)

```
scripts/ci/check-client-js.mjs        # walks the chunks dir, reads the budget, prints breakdown, exit 0/1/2
scripts/ci/client-js-budget.json      # { base: {bytes, files, commit, date, platform, runId, method}, allowances: [] }
scripts/guards/__selftest__/client-js/{under,over,missing}/...  # fixture chunk dirs (NOT named .next: /.next/ is gitignored, .gitignore:21)
e2e/perf/photo-baseline.json          # committed budget record, as e2e/perf/home-baseline.json
.planning/phases/20-toolchain-baselines/20-ADVISORIES.md
```
`package.json` gets an npm script such as `"budget:client-js": "node scripts/ci/check-client-js.mjs"`.

### Pattern 1: Playwright bump commit (DEPS-08, D-07)

Five strings plus the lockfile, in one commit. The guard regex that must match is `mcr\.microsoft\.com\/playwright:v(\d+\.\d+\.\d+)-noble` against `lock.packages['node_modules/@playwright/test'].version`. [VERIFIED: scripts/guards/check-install-parity.mjs:181,212-218]

| File:line | Today (verbatim) |
|---|---|
| `package.json:88` | `"@playwright/test": "^1.65.0",` |
| `.github/workflows/ci.yml:185` | `image: mcr.microsoft.com/playwright:v1.65.0-noble` |
| `.github/workflows/ci.yml:241` | `image: mcr.microsoft.com/playwright:v1.65.0-noble` |
| `.github/workflows/visual-baselines.yml:32` | `image: mcr.microsoft.com/playwright:v1.65.0-noble` |
| `.github/workflows/visual-baselines.yml:71` | `PW_CONTAINER_TAG: mcr.microsoft.com/playwright:v1.65.0-noble` |

[VERIFIED: read this session]

Optional, in the same commit: `scripts/guards/version-floors.json` has `"@playwright/test": "1.65.0"`. Raising it to `1.66.1` stops a silent downgrade. It is not required by D-07, so treat it as the planner's call. [VERIFIED: version-floors.json read]

1.66 breaking changes against this repo:

| 1.66 change | Repo exposure | Evidence |
|---|---|---|
| Aria snapshots include `[required]`; `<option>`/`<optgroup>` names use `label` | None: no `toMatchAriaSnapshot`/`ariaSnapshot` in `e2e/`, no `<option>`/`<optgroup>` in `app/ components/ lib/`, no `'option'` role or `selectOption` in `e2e/` | `git grep` (empty) [VERIFIED] |
| `locator.waitForFunction()` awaits returned promises | None: all 13 uses are `page.waitForFunction` (a11y-contact, not-found, perf/home-baseline, shell, visual/routes) | `git grep -n waitForFunction -- e2e` [VERIFIED] |
| Cookies added with `url` use the RFC 6265 default path | None: no `addCookies`, `.cookies(`, `storageState` in `e2e/` | `git grep` (empty) [VERIFIED] |
| AI-mode aria snapshot link shortening | None | — |

[CITED: github.com/microsoft/playwright/releases/tag/v1.66.0 "Breaking Changes"]

Browser versions [VERIFIED: playwright-core tarballs' browsers.json]:

| Playwright | Chromium | Firefox | WebKit |
|---|---|---|---|
| 1.65.0 (today) | 158.0.8127.18 (r1254) | 159.0 (r1572) | 27.2 (r2388) |
| 1.66.0 | 160.0.8195.19 (r1259) | 162.0 (r1586) | 27.2 (r2405) |
| **1.66.1** | **161.0.8219.4 (r1260)** | **162.0.1 (r1589)** | **27.2 (r2413)** |

`.planning/research/STACK.md:331` says 1.66.1 "Ships Chromium 160". That is 1.66.0's version, so it should be corrected when STACK files are touched.

### Pattern 2: Re-baseline as its own declared set (D-08)

This is the 13-20 precedent: run 43500162579, `update_mode=changed`, 48 PNGs downloaded and all compared by git blob hash, 0 changed, Tim replied "none". [VERIFIED: .planning/milestones/v2.1-phases/13-repo-safety-test-debt/13-20-SUMMARY.md frontmatter]
1. Push the bump commit to a new `ci/20-*` branch (plain push; D-34 approval first).
2. `node scripts/ci/check-visual-run.mjs --sha <bump sha> --wait 45` → `PASS` means CI Visual Regression already matched the committed baselines on 1.66.1.
3. Dispatch `gh workflow run visual-baselines.yml --ref ci/20-<name> -f suite=visual -f update_mode=changed`, download the `visual-baselines` artifact, and compare every PNG by blob hash against HEAD (70 tracked `-linux.png` files today [VERIFIED: git ls-files | grep -c .png → 70]).
4. Zero changed → `check-snapshot-commit.mjs --sha <sha> --none`. Any changed → a per-slug exception packet to Tim.

If step 2 is PASS, the dispatch will most likely return 0 changed, as in 13-20, where Visual Regression on 1.65 was green before the dispatch.

### Pattern 3: Firefox untag (D-10)

The expected outcome is all five tags removed in one commit:
- Upstream: #43967 was closed 2026-11-09 ("Should be fixed in the next FF roll"). On #44804 (closed 2026-12-16), Playwright's triage bot wrote "Already fixed in Playwright 1.66.0 … the same Firefox defect as #43967, fixed by the Firefox r1575 update in #43982". On #44135 it wrote "The same cases pass with Firefox build 1575". 1.66.1 ships r1589. [CITED: github.com/microsoft/playwright/issues/44804, /44135; MEDIUM: bot comments, not a maintainer statement]
- Mozilla bug 2090055 is marked FIXED with `target_milestone` "163 Branch" and `cf_status_firefox162` "---". Playwright's Firefox build carries its own patch set, so the Bugzilla flags do not by themselves mean 162.0.1 lacks the fix. The CI run decides. [VERIFIED: bugzilla REST API]
- Tagged tests today [VERIFIED: git grep firefox-43967]: `e2e/audit.spec.ts:402`, `:429`; `e2e/case-study.spec.ts:285` (a loop over two projects, so two tests); `e2e/roadmap.spec.ts:398`. That makes 5 tests, and `playwright.config.ts:90-97` still says "Seven tests carry it".
- Tag comments to update or delete with the tags: `e2e/audit.spec.ts:367` ("No photo state carries @firefox-43967 since 18-22…"), `:401`, `:428`, `e2e/case-study.spec.ts:282`, `e2e/roadmap.spec.ts:395`.
- Config end state when all five go: delete `FIREFOX_ONLY_TAGS` and `FIREFOX_INVERT` (`playwright.config.ts:87-97`), and set the firefox project to `grepInvert: OTHER_ENGINE_INVERT` (`:132`, today `grepInvert: FIREFOX_INVERT,`).
- Evidence numbers: CI Firefox total 707 on `main` today, expected 712 after the untag. Locally, `npx playwright test --list --project=firefox` should grow by exactly 5. (The list count needs no browser, but it runs the config under the local platform; that is fine, because the Firefox invert is platform-independent.)

A different sequencing is possible: let the bump commit's CI run prove the five tests while they are still tagged. They are excluded on Firefox, so it cannot. So the order is: bump commit → CI green (tags still on) → untag commit → a second full CI run with `--fail-on-flaky-tests`, where Firefox must pass all five. D-10 already implies this.

### Pattern 4: Client-JS check script (PERF-03)

The method it must reproduce, verbatim from `19-01-PLAN.md:120` [VERIFIED: read this session]:
```
node -e "const fs=require('fs'),p=require('path');let t=0,n=0;(function w(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const f=p.join(d,e.name);if(e.isDirectory())w(f);else if(f.endsWith('.js')){t+=fs.statSync(f).size;n++}}})('.next/static/chunks');console.log(t+' bytes in '+n+' files')"
```
Skeleton (the file names and the JSON shape are discretion, [ASSUMED]):
```js
#!/usr/bin/env node
// scripts/ci/check-client-js.mjs: PERF-03 client-JS cap (raw .js bytes under .next/static/chunks)
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { pathToFileURL } from 'url';

export function walk(dir) {
  const out = [];
  (function w(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const f = path.join(d, e.name);
      if (e.isDirectory()) w(f);
      else if (f.endsWith('.js')) out.push({ name: path.relative(dir, f).split(path.sep).join('/'), bytes: fs.statSync(f).size, file: f });
    }
  })(dir);
  return out.sort((a, b) => b.bytes - a.bytes);
}

/** Pure verdict, selftest-able: { ok, total, files, cap, over } */
export function evaluate(files, budget) {
  const total = files.reduce((s, f) => s + f.bytes, 0);
  const allowance = (budget.allowances ?? []).reduce((s, a) => s + a.bytes, 0);
  const cap = budget.base.bytes + allowance;
  return { ok: total <= cap, total, files: files.length, cap, over: total - cap };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
  const chunks = opt('--chunks', '.next/static/chunks');
  const budgetPath = opt('--budget', 'scripts/ci/client-js-budget.json');
  if (!fs.existsSync(chunks)) { console.error(`client-js: ERROR ${chunks} missing; run npm run build first`); process.exit(2); }
  const budget = JSON.parse(fs.readFileSync(budgetPath, 'utf8'));
  const files = walk(chunks);
  const v = evaluate(files, budget);
  console.log(`client-js: ${v.total} bytes in ${v.files} files (base ${budget.base.bytes} B in ${budget.base.files} files, cap ${v.cap} B)`);
  for (const f of files.slice(0, 8)) console.log(`  ${String(f.bytes).padStart(9)}  ${zlib.gzipSync(fs.readFileSync(f.file)).length} gz  ${f.name}`);
  if (v.files !== budget.base.files) console.log(`client-js: file count ${v.files} differs from the base's ${budget.base.files}`);
  if (!v.ok) { console.error(`client-js: FAIL ${v.over} bytes over the cap of ${v.cap} B`); process.exit(1); }
  console.log(`client-js: OK, ${-v.over} bytes under the cap`);
}
```
CI step, placed between `ci.yml:299-304` ("Build Next.js application") and `:306` ("Upload build artifacts"):
```yaml
      - name: Check client JS budget (PERF-03)
        run: npm run budget:client-js
```
A failing step fails `build`, `build` is in `ci-ok.needs` (`ci.yml:370`), and no guard rule constrains steps, so `check-ci-gate.mjs` rules 2-18 stay satisfied. [VERIFIED: ci.yml and check-ci-gate.mjs header read]

The measurement plan (D-19): push the final code (after D-03 steps 1-6) to `ci/20-*` with a budget file whose base is a placeholder. The first run then prints the figure, and the step may fail on purpose or run with a temporary high base. Alternatively, run the script once with a `--report-only` flag that exits 0. Either way, the base comes from the log line `client-js: <bytes> bytes in <n> files`, and Tim sets the base and cap at a checkpoint. Then commit the budget and re-run CI to prove the step passes. Recommend `--report-only`, so no red run is needed to read the number.

### Pattern 5: Photo LCP gate (PERF-04)

Copy HOME-08's shape (`e2e/perf/home-baseline.spec.ts:299-324` [VERIFIED]): write the JSON first, then read the committed limits, then assert. The home spec's comment says why: "Asserted after the JSON is written so the artifact exists for diagnosis when the gate fails."

Changes in `e2e/perf/photo-baseline.spec.ts`:
1. Record the photo's LCP file. Today `measureLcp` returns `{ms, file}`, but only `loopRegion.file` is stored (`:132-137`), and D-24 wants the photo element's file. Add `photoLcpFile` to `Sample` and to the result, joined like `loopRegionLcpFile`.
2. Record `runId: process.env.GITHUB_RUN_ID ?? 'local'` beside `commit` and `containerTag` (`:172-175`), so the committed JSON can cite the run.
3. After `fs.writeFileSync` and `testInfo.attach` (`:184-188`) and the `PHOTO-LCP:` log line, read `e2e/perf/photo-baseline.json`, then `expect(result.photoLcpMs, 'PERF-04: …').toBeLessThanOrEqual(budget.photoLcpBudgetMs)`.
4. Rename the test from `'region and photo page mobile LCP (record-only)'`. The test-count ratchet counts totals, not titles (`scripts/guards/test-count.baseline.json` holds only counts), so a rename is safe. [VERIFIED: baseline file read]

Sequencing: the first declared perf dispatch measures, so the spec must not gate yet (or the budget file must be absent and the spec record-only). Tim sets the budget. Commit the budget JSON and the assertion. The second declared perf dispatch proves the gate. The photo-file recording (item 1), the run id (item 2) and the artifact upload (below) can land before the first dispatch. They move no client chunk or pixel.

`visual-baselines.yml` addition (D-26), after `:85-92`:
```yaml
      - name: Upload photo LCP baseline
        uses: actions/upload-artifact@v7
        if: always() && inputs.suite == 'perf'
        with:
          name: photo-baseline
          path: test-results/photo-baseline.json
          if-no-files-found: error
          retention-days: 14
```
A separate artifact name keeps the existing `home-baseline` download procedure (19-01) unchanged. `test-results/` is not a dot-path, so `include-hidden-files` does not matter here.

Reference numbers: the latest perf dispatch, run 50537751831 on `dd5e6eb` (2026-12-19), logged `PHOTO-LCP: region 1280 ms, saalfelden 2088 ms [saalfelden-loop-poster-1088.e9fbd0be34.avif], photo 4128 ms (… /photos/riffelsee-reflection)` and `HOME-08: LCP 3112 ms, JS 437947 B transferred … total 437947 B … modes 3d,3d,3d,3d,3d`. HOME-08's limits are 468,770 B and 4,692 ms, so Home has 30,823 B and 1,580 ms of headroom. Photo LCP has read 4128 and 4132 ms in earlier records. Budget options at D-25's checkpoint, if the median stays ≈4,128 ms: +10 % → 4,541 → **4,600 ms**; +5 % → 4,335 → 4,400 ms; median rounded up → 4,200 ms. [VERIFIED: gh run view 50537751831 --log; e2e/perf/home-baseline.json]

### Pattern 6: SEO-05

- `lib/metadata.ts:7-8` today: `'Tim Lui is a developer and photographer. Landscape photographs from the Matterhorn region and software projects.'` [VERIFIED]
- Consumers: `app/layout.tsx:38` (`description: SITE_DESCRIPTION,`), `app/(site)/page.tsx:3,7`, `e2e/seo.spec.ts:4,121-122`. No file whose first statement is `'use client'` imports `@/lib/metadata` or `@/lib/regions` (which imports `pageMetadata`). [VERIFIED: git grep loop over client files]. Changing the string does not change client JS (D-03 orders it before the measurement anyway).
- `/photos` already uses "from across the Alps": `app/(site)/photos/page.tsx:22` `'Landscape photographs from across the Alps, each placed on the terrain where Tim took it.'` The draft still differs from it, so `seo.spec.ts:122` (`not.toBe(SITE_DESCRIPTION)`) keeps passing. [VERIFIED]
- `lib/__tests__/metadata.test.ts` tests only `pageMetadata` today. The D-28 pin is a new `it(...)` there (Jest count +1; the ratchet only rises).
- OG alt, `app/opengraph-image.tsx:16`: `'Tim Lui, developer and photographer, over a contour map of the Matterhorn'`. The card draws `contourDataUrl()`, whose default source is `terrain.assets.contours.hero` (`lib/og/template.tsx:572`), the Matterhorn hero contour. The alt describes what the image shows, so under D-29 it **stays**. [VERIFIED]

### Pattern 7: CLEAN-05 capture and outcome

- Source of the warning: `node_modules/three/src/core/Clock.js:61`, `warn( 'Clock: This module has been deprecated. Please use THREE.Timer instead.' ); // @deprecated, r183`, emitted through `utils.js` `warn()` as `THREE.Clock: …` via `console.warn` unless a console function is set. [VERIFIED]
- Emitter: `node_modules/@react-three/fiber/dist/events-e51d7528.esm.js:1207`, `clock: new THREE.Clock(),` (the store, once per Canvas mount). The local client chunk `.next/static/chunks/2ars1zeqrxmqz.js` contains the deprecation string. [VERIFIED]
- Upstream: pmndrs/react-three-fiber#3741 "`THREE.Clock` is deprecated warning since r183" was closed 2026-06-29 with "Clock is removed in v10". A maintainer proposed deprecating `state.clock` in 9.x in favour of `state.timer` in v10. npm dist-tags: `latest` 9.8.2 (2026-10-14), `beta` 10.0.0-beta.1 (2026-12-05, peers `react >=19.0 <19.4`, `three >=0.185.0`). [VERIFIED: gh issue view, npm view]
- So no stable R3F release drops it. A v10 beta fails D-30's spirit (a beta major for a console warning; HOME-08, visual and E2E all at risk). Outcome: **keep**, recorded with the #3741 link and the re-check trigger "R3F 10.0.0 stable with a React 19.3 peer range". The `main` merge changes neither three nor R3F, so the capture after D-03 steps 1-2 will still show it.
- Capture method: Home's canvas mounts only after the first scroll arms it (`e2e/home-canvas.spec.ts:311-316`: `canvas` count 0 → `scrollOnce(page)` → `stage(page).locator('canvas')` count 1). A scratch Playwright script against a local production build (`PW_PROD=1`, or `npm run build && npm run start`): `page.on('console', m => m.type() === 'warning' && /THREE\./.test(m.text()) && warnings.push(m.text()))`, `goto('/')`, one wheel scroll, wait for the canvas, print the warnings. Afterwards: `git restore public/service-worker.js` and stop `next start`.

### Pattern 8: CLEAN-06 evidence and closing the ledger row

- `playwright.config.ts:78-85`: `linux: ['@no-linux-webkit']`, so on Linux `WEBKIT_INVERT` does not contain `@no-win-webkit`, and the E5 test `'the lightbox path end to end (UI-SPEC E5) @no-win-webkit'` (`e2e/photos-sweep.spec.ts:341`, Tab and Shift+Tab loop at `:379-386`) runs in CI WebKit. [VERIFIED]
- Proof from a recent run: `main` run 50888317817's `playwright-report-webkit` lists `photos-sweep.spec.ts | webkit | the lightbox path end to end (UI-SPEC E5) @no-win-webkit | expected` (webkit stats: 710 total, 710 expected). Cite this run (2026-12-21) in the retirement reason beside 41565046890. [VERIFIED: report.json from the artifact]
- `.planning/WINDOWS.md` row 3 is `unrun-verify`, status `open`, managed by gsd-tools: "Waive with `gsd-tools windows waive <id> "<reason>"` … Mark fixed with `gsd-tools windows fixed <id>`" (`WINDOWS.md:13-14`). Retire → `windows waive 3 "<Tim's reason>"`; run → `windows fixed 3` plus the evidence in the SUMMARY. [VERIFIED]

### Anti-Patterns to Avoid
- **Measuring the client-JS base locally and committing it as the authority.** D-19 makes CI the authority, and a local `.next/static` keeps stale chunks (see Pitfall 1).
- **Asserting the photo budget before writing the JSON.** The artifact would then be missing exactly when the gate fails.
- **A `concurrency` block or `workflow_dispatch` in `ci.yml`.** Both are forbidden (v2.2 rules; GUARD-11 later).
- **Touching the HOME-08 limits or relabelling `playwrightVersion` to 1.66** without a re-recording (D-11).
- **`npm audit fix` / `--force`**, which proposes jest downgrades.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Container-tag parity | A second checker | `check-install-parity.mjs` check 4 (already scans every workflow file) | The guard already covers all four strings |
| Visual result polling | Ad-hoc `gh` loops | `scripts/ci/check-visual-run.mjs --sha … --wait N` | Handles pending/missing/error exit codes |
| "No PNG changed" proof | Manual `git diff` | `scripts/ci/check-snapshot-commit.mjs --sha … --none` | Also checks merge commits against the first parent |
| Advisory path finding | Reading `npm ls` by eye | `npm audit --json` `.vulnerabilities[*].nodes` + `npm explain <pkg>` | Gives exact lockfile node paths for 20-ADVISORIES.md |
| Report counting | Parsing the job log | The HTML report's embedded zip `report.json` `stats` (13-20 pattern) | The `html` reporter prints no per-test lines |
| Ledger closing | Hand-editing WINDOWS.md | `gsd-tools windows waive|fixed 3` | It keeps the frontmatter counts and the JSON block in sync |

## Runtime State Inventory

Not a rename or refactor phase, but D-11 and the Playwright bump touch recorded environment fields.

| Category | Items Found | Action Required |
|----------|-------------|------------------|
| Stored data | `e2e/perf/home-baseline.json`: `"playwrightVersion": "1.64.0"`, `"containerTag": "mcr.microsoft.com/playwright:v1.64.0-noble"`, `"browserVersion": "156.0.8078.4"` | None, or a label clarifying "recorded under", per D-11; never a text edit implying a 1.66 measurement |
| Live service config | Dependabot PR #173 (open, red: Lint and Type Check, E2E ×3, Visual Regression); #165 closed 2026-12-21 | Phase close: check that #173 auto-closed; else Tim closes it (D-09) |
| OS-registered state | Local Playwright browsers: `%LOCALAPPDATA%\ms-playwright` has chromium-1254, firefox-1572, webkit-2388 (1.65); 1.66.1 needs chromium-1260, firefox-1589, webkit-2413 | `npx playwright install chromium firefox webkit` after the bump (local runs only) |
| Secrets/env vars | None. Workflows use dummy keys; `PW_CONTAINER_TAG` is a literal checked by the guard | None |
| Build artifacts | `nextjs-build` artifact: never uploaded (see Pitfall 2). Local `.next/` holds a 2026-12-20 build | Nothing to migrate; do not rely on artifacts for the base |

## Common Pitfalls

### Pitfall 1: Stale chunks inflate a local client-JS sum
**What goes wrong:** a local `npm run build` does not empty `.next/static/chunks`, so old chunks stay in the sum.
**Evidence:** 19-VALIDATION's procedure starts with `rm -rf .next/static && npm run build` and ends with `git restore public/service-worker.js`. This worktree's local build (BUILD_ID dated 2026-12-20 10:34 +0100, commit unknown) has 24 `.js` files summing to 1,840,653 B, all referenced from the build's manifests. That is 8,645 B and 3 files more than Phase 19's 1,832,008 B in 21 files, and it matches the dependency moves between `dd5e6eb` and `7af0b72` (motion 14.10 → 14.14, next 16.4.5 → 16.5.1). [VERIFIED: local scan; git diff dd5e6eb 7af0b72 -- package.json]
**How to avoid:** the script is the authority only in CI (fresh checkout). The local npm script docs say "`rm -rf .next/static` first". The Phase 19 figure must not be reused as the base: the base is already ~8.6 KB higher, before motion 15.

### Pitfall 2: The build artifact upload silently uploads nothing
**What goes wrong:** `ci.yml:306-311` uploads `path: .next/`, but `actions/upload-artifact@v7` defaults to `include-hidden-files: false`. The log says `##[warning]No files were found with the provided path: .next/. No artifacts will be uploaded.` (`main` run 50888317817, Build job 157079941334), and `gh api …/actions/artifacts?name=nextjs-build` returns `total_count` 0.
**How to avoid:** the PERF-03 base must come from the step's log line (D-19 already says "CI log"). Don't plan a "download the build and measure" step. Fixing the upload is out of scope (Phase 21 reshapes the job). [VERIFIED]

### Pitfall 3: The postbuild hook rewrites a tracked file locally
**What goes wrong:** `postbuild` runs `scripts/inject-build-hash.mjs`, which replaces the placeholders in `public/service-worker.js`. A second local build then fails ("A missing precache token means the file was already injected… restore it with `git checkout -- public/service-worker.js`").
**How to avoid:** every local build, including the CLEAN-05 capture and a local client-JS figure, is followed by `git restore public/service-worker.js`. [VERIFIED: inject-build-hash.mjs:21-23]

### Pitfall 4: Cross-major overrides pass `npm ci` but break coverage
**What goes wrong:** glob 14 and minimatch 11 change matching edge cases. `test-exclude` is used by `babel-plugin-istanbul` when CI runs `npm test -- --coverage` (`ci.yml:144`).
**How to avoid:** before and after the override commit, compare `npm test -- --coverage --json --outputFile=…`: the same `numTotalTests`, and the same number of files in `coverage/coverage-final.json`. Run `npm run lint` as well, since eslint uses minimatch 3 (unaffected) and typescript-estree uses 11. If parse5 8 breaks jsdom 26 (a `require` error at environment setup would fail every jsdom suite at once), drop that override and record parse5 under D-15 with the trigger "jest-environment-jsdom moves to jsdom ≥ 27".

### Pitfall 5: The second `main` merge after #170
See "Merge findings". Plan the D-02 check right before the PR as an explicit task, with a "merge again if non-empty" branch.

### Pitfall 6: The global npm shim
`npm --version` on PATH is 11.6.1, and the bundled one is 11.21.3. Every install and update command in the plans must use `node "C:/Program Files/nodejs/node_modules/npm/bin/npm-cli.js"`. [VERIFIED: both version probes]

### Pitfall 7: Firefox untag evidence from the wrong place
A local Windows Firefox pass is not evidence (D-10). Only a full three-engine CI run with `--fail-on-flaky-tests` counts. Per-engine totals come from the `playwright-report-firefox` artifact's embedded `report.json` (707 today → 712).

### Pitfall 8: Assuming the visual run will be zero-diff because 1.65 was
Chromium jumps 3 majors (158 → 161), so font rasterisation or AVIF decode changes are possible. There is no evidence either way. Keep D-08's exception path ready, and plan a Tim checkpoint that may resolve as "none" (the 13-20 precedent).

### Pitfall 9: Home's Clock warning is invisible to the suite
`e2e/helpers/audit.ts:127` returns early unless `message.type() === 'error'`. A capture must listen for `'warning'`. Don't add a permanent test asserting the warning's *presence*, since it would fail the day R3F 10 lands. Under the discretion item, a "stays gone" test only makes sense once it is gone.

## Code Examples

### Reading per-engine totals from a CI report artifact (verified procedure this session)
```bash
gh run download <run-id> -n playwright-report-firefox -D /tmp/rep/dl
# the HTML embeds "data:application/zip;base64,<...>"; decode it, then:
python -I -c "import zipfile,sys,json; z=zipfile.ZipFile(sys.argv[1]); print(json.loads(z.read('report.json'))['stats'])" report.zip
# -> {'total': 707, 'expected': 707, 'unexpected': 0, 'flaky': 0, 'skipped': 0, 'ok': True}
```
(`unzip` is not installed; Python's `zipfile` works. Treat the artifact as untrusted data: parse it, never execute it.)

### Advisory inventory as rows for 20-ADVISORIES.md
```bash
node "C:/Program Files/nodejs/node_modules/npm/bin/npm-cli.js" audit --json > /tmp/audit.json
node -e "const j=require(process.argv[1]);for(const [n,v] of Object.entries(j.vulnerabilities)){for(const s of v.via.filter(x=>typeof x!=='string'))console.log([s.url.split('/').pop(),n,v.severity,s.range,v.nodes.join(' ')].join(' | '))}" /tmp/audit.json
```

## Advisory inventory (fresh, 2026-12-26; identical on HEAD and on `main`)

`npm audit`: `{"low":0,"moderate":25,"high":5,"critical":0,"total":30}`; `npm audit --omit=dev`: total 0. [VERIFIED: bundled npm 11.21.3, `--package-lock-only` on copies of both lockfiles]

| GHSA | Pkg | Sev | Vulnerable / patched | Lockfile nodes | Class |
|---|---|---|---|---|---|
| GHSA-37g9-w4hg-h9qr | ws | high | `>=8.0.0 <8.23.0` / 8.23.0 | `node_modules/ws` 8.22.1 (via jsdom `^8.18.0`) | In-range update |
| GHSA-rfgr-cjwv-66j6 | semver | moderate | `>=6.0.0 <6.3.2` / 6.3.2 | nested 6.3.1 under `@babel/core`, `eslint-plugin-import`, `eslint-plugin-react`, `node-exports-info` | In-range update |
| GHSA-c859-jr93-m5j4, GHSA-g3hv-75wg-m249 | minimatch (via typescript-estree 8.58) | moderate | `<=11.0.7` / 11.0.8 | `@typescript-eslint/typescript-estree/node_modules/minimatch` 10.2.5 | In-range update of `typescript-eslint` 8.58 → 8.77 |
| same two | minimatch | moderate | same | `glob/node_modules/minimatch` 10.2.6; `test-exclude/node_modules/minimatch` 10.2.6; `test-exclude/node_modules/glob/node_modules/minimatch` 9.0.9 | Override (cross-major) |
| GHSA-3g3m-2fjr-6pw4, GHSA-qxr8-q827-836c | glob | moderate | `>=9 <13.0.7`; `>=13.0.5 <=14.0.5` / 14.0.6 | `node_modules/glob` 13.0.6 (jest `^13.0.6`); `test-exclude/node_modules/glob` 10.5.0 | Override (cross-major) |
| GHSA-wp8c-jm64-5g84 | parse5 | high | `>=7.0.0 <8.1.1` / 8.1.1 | `node_modules/parse5` 7.3.0 (jsdom 26.1.0 `^7.2.1`, `@types/jsdom` `^7.0.0`) | Override (cross-major), else no fix |

The other 23 audit entries (every jest-* package, babel-jest, `@jest/*`, test-exclude, babel-plugin-istanbul, jsdom, `@types/jsdom`, jest-environment-jsdom, the `@typescript-eslint/*` chain and typescript-eslint) are carriers of these 7 GHSAs, not separate advisories. 20-ADVISORIES.md should list GHSAs × paths and note the carriers. Phase 13's "25: 3 low, 22 moderate" is stale: 5 highs exist now (parse5 and ws, published 2026-11-19 and 2026-12-01). [VERIFIED: gh api advisories/<id>]

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `THREE.Clock` | `THREE.Timer` (core since r179; Clock deprecated r183) | three r183 | R3F 9 still uses Clock; v10 removes it |
| webpack `next build` | Turbopack default for `next build` (`--webpack` opt-out) | Next 16.0.0 | The CI log line `▲ Next.js 16.5.3 (Turbopack)`; `turbopackModuleIds` default `'deterministic'` in build [CITED: node_modules/next/dist/docs/app/api-reference/turbopack.md:39,480,531] |
| `upload-artifact` uploading dot-dirs | `include-hidden-files: false` default | upload-artifact v4.4 [ASSUMED date] | `.next/` never uploads |

## Linux vs Windows client-JS determinism (focus question 4)

- **Bundler:** `package.json:8` `"build": "next build"`, with no `--webpack` flag (only `dev` uses `--webpack`). CI logs `▲ Next.js 16.5.3 (Turbopack)`. `next.config.ts:5-7` sets `turbopack: { root: import.meta.dirname }`. [VERIFIED]
- **Line endings:** this worktree checks out CRLF (`core.autocrlf=true` from `C:/Program Files/Git/etc/gitconfig`; `git ls-files --eol`: 1,361 files `w/crlf`), while CI is LF. In the local build's 24 chunks there are **0 CR bytes**. The client source has almost no multi-line template literals (`git grep`: `lib/photos/overview-layout.ts:491` and `lib/terrain/heightmap.ts:41`, both error strings), and `node_modules` is installed with LF on both platforms. [VERIFIED: chunk scan]
- **Absolute paths:** no chunk contains `Users\tim`, `portfolio_app` or `C:\`/`C:/`. Turbopack's build uses deterministic module ids. [VERIFIED: chunk scan; CITED docs]
- **Conclusion:** byte equality is plausible but **unproven**, because no Linux and Windows builds of the same commit have been compared, and the only CI build artifact path is broken. Keep D-19 as written. In the measuring plan, run the script locally on the same commit after `rm -rf .next/static`, and record both figures and their difference. A per-file name+bytes list printed by the script in CI and locally makes any difference diagnosable (Turbopack content-hashes file names, so identical names mean identical content). [ASSUMED: equality]

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The Linux CI and local Windows client-JS sums are equal for the same commit | Determinism | Low: D-19 already makes CI the authority; record both |
| A2 | jsdom 26 runs on parse5 8.1.1 via Node 24 `require(esm)` | Advisories | Medium: Jest fails at environment setup, so drop the parse5 override and record it under D-15 |
| A3 | glob 14 / minimatch 11 under test-exclude and jest keep coverage and test discovery unchanged | Advisories | Medium: coverage file set changes; drop that override and record it |
| A4 | The Firefox r1589 in 1.66.1 contains the #43967 fix (bot comments say r1575+) | Pattern 3 | Medium: the tests keep their tags with the failing run id (D-10 path) |
| A5 | Chromium 161 renders the 70 baselines identically | Pattern 2 | Medium: an exception packet to Tim, PNG commit by Tim |
| A6 | Dependabot auto-closes #173 when `main` has 1.66.1 | Runtime state | Low: Tim closes it (D-09) |
| A7 | The second merge after #170 is clean | Merge findings | Low: both parents are already in HEAD |
| A8 | Photo LCP on 1.66.1 / Next 16.5.3 / motion 15 stays near 4,128 ms | Pattern 5 | Low: the budget is set from the new measurement anyway |
| A9 | The client-JS file names, budget JSON shape and npm script name in the skeleton | Pattern 4 | None: discretion items |

## Open Questions

1. **Does the client-JS base land above the HOME-08 transfer headroom?** No: HOME-08 measures *transferred gzip* bytes of Home's scripts, and PERF-03 measures raw bytes of all chunks. They are independent gates. The first is at 437,947 / 468,770 B. Nothing to resolve. Note it only so the planner does not conflate them.
2. **Merge order relative to #170.** What we know: #170 is still a draft. What's unclear: whether Tim merges it before Phase 20 executes. Recommendation: make the first plan's merge task check `gh pr view 170 --json state` and merge `origin/main` whatever it is at that point. D-02's checks catch the rest.
3. **Override form wording (D-13 "nested under its parent").** Recommendation: use the range-keyed form the repo already uses, and say so in the plan, so the plan-checker doesn't flag a deviation. **Answered by D-13** (Tim, 2026-12-26): range-keyed.
4. **Report-only mode for the first client-JS measurement.** Recommendation: a `--report-only` flag (exit 0, print everything), used once on the measuring push. The committed CI step never uses it. **Answered by D-36** (Tim, 2026-12-26): yes.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node (local) | local builds, scripts | ✓ (mismatch) | v26.15.1 locally; `.node-version` 24, `engines` 24.x; CI uses 24 via setup-node | CI is the authority; local npm warns EBADENGINE only |
| Bundled npm | all installs | ✓ | 11.21.3 (`C:/Program Files/nodejs/node_modules/npm/bin/npm-cli.js`) | — (global 11.6.1 must not be used) |
| gh CLI (authenticated) | CI reads, artifacts, dispatches | ✓ | 2.108.0 | — |
| git | merge | ✓ | 2.56.1.windows.2 | — |
| jq | selftest jq cases, ad-hoc | ✓ | 1.8.2 | — |
| Python | unzipping report artifacts | ✓ | (on PATH) | node + zlib |
| unzip | — | ✗ | — | Python `zipfile` |
| Playwright 1.66.1 browsers (local) | local `--list`, CLEAN-05 capture | ✗ (1.65 builds only) | chromium-1254, firefox-1572, webkit-2388 present | `npx playwright install chromium firefox webkit` after the bump |
| MCR image `v1.66.1-noble` | CI | ✓ | listed | — |

**Missing dependencies with no fallback:** none.
**Missing dependencies with fallback:** local 1.66.1 browsers (install step), unzip (Python).

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Jest 30.5.x (jsdom env via next/jest) + Playwright 1.66.1 (chromium, firefox, webkit, visual-dark/light, perf projects) + guard selftest (`node scripts/guards/selftest.mjs`) |
| Config file | `jest.config.js`, `playwright.config.ts`, `scripts/guards/selftest.mjs` |
| Quick run command | `npm run lint && npm run type-check` (lint includes guard:parity, guard:ci, guard:selftest, guard:tests:scan) |
| Full suite command | Push to `ci/20-*` → CI (three-engine E2E with `--fail-on-flaky-tests`, Visual Regression, build, unit + ratchet) |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| DEPS-07 | Merge present, no drift | git | `git merge-base --is-ancestor origin/main HEAD && test -z "$(git log HEAD..origin/main --oneline)"` | ✅ |
| DEPS-07 | Installs and pins hold | guard | `npm ci && npm ls --depth=0 && npm run guard:parity` | ✅ |
| DEPS-07 | Full CI + Visual green on the merge | CI | `node scripts/ci/check-visual-run.mjs --sha <merge sha> --wait 45` and `gh run view <id> --json conclusion` (CI OK success) | ✅ |
| DEPS-08 | Lockfile and 4 container strings = 1.66.x | guard | `npm run guard:parity` (check 4) + `git grep -c "playwright:v1.66.1-noble" -- .github/workflows` = 4 | ✅ |
| DEPS-08 | Bump commit is the only non-docs change in its re-baseline range | git | `git diff --stat <merge sha>..<bump sha> -- . ':!.planning'` lists only package.json, package-lock.json, ci.yml, visual-baselines.yml (+ optional version-floors.json) | ✅ |
| DEPS-08 | Re-baseline: zero changed PNGs or an approved set | dispatch (declared) | `gh workflow run visual-baselines.yml --ref ci/20-… -f suite=visual -f update_mode=changed` → blob-hash compare; `node scripts/ci/check-snapshot-commit.mjs --sha <sha> --none` | ✅ |
| DEPS-08 | Firefox untag | e2e list + CI | `npx playwright test --list --project=firefox` grows by 5; `git grep -c firefox-43967 -- e2e playwright.config.ts` = 0; CI firefox report stats total 712, unexpected 0, flaky 0 | ✅ |
| DEPS-09 | No dev advisory with a fix left | audit | `npm audit --json` total 0 (or each remaining id listed in 20-ADVISORIES.md); `npm audit --omit=dev` total 0 | ❌ Wave 0: 20-ADVISORIES.md |
| DEPS-09 | Production tree unchanged | npm | `npm ls --omit=dev --all > after.txt; diff before.txt after.txt` empty | ✅ |
| DEPS-09 | Overrides don't break tests or coverage | unit | `npm test -- --coverage --json --outputFile=jest-results.json && npm run guard:tests` + coverage file count unchanged | ✅ |
| PERF-03 | Script computes the 19-01 method and fails over cap | selftest | `npm run guard:selftest` with new client-js cases (under, exactly at cap, 1 B over, missing dir → exit 2) | ❌ Wave 0: script, fixtures, selftest cases |
| PERF-03 | CI fails over cap | CI | step in `build`; proven by the selftest's over case. Optional one-time red push only if Tim wants live proof | ❌ Wave 0 |
| PERF-03 | Base recorded | doc | `node scripts/ci/check-client-js.mjs` on CI log; PROJECT.md Key Decisions row (D-22) | ❌ |
| PERF-04 | Photo gate in perf profile | dispatch (declared, ×2) | `gh workflow run visual-baselines.yml --ref ci/20-… -f suite=perf` → log `PHOTO-LCP:` line + `photo-baseline` artifact; second run success with the committed budget | ❌ Wave 0: e2e/perf/photo-baseline.json, spec gate |
| PERF-04 | Spec lists and compiles | e2e list | `npx playwright test --project=perf --list` shows both perf specs; `npm run type-check` (tsconfig.e2e) | ✅ |
| SEO-05 | Exact string pinned | unit | `npx jest lib/__tests__/metadata.test.ts` | ✅ (new `it`) |
| SEO-05 | `/` = constant, others differ | e2e | `npx playwright test e2e/seo.spec.ts --project=chromium` (runs in CI anyway) | ✅ |
| CLEAN-05 | Warning presence or absence recorded | manual script | scratch Playwright capture (Pattern 7), output pasted into SUMMARY | manual-only (the outcome is a record, not a gate) |
| CLEAN-06 | Row 3 closed | ledger | `gsd-tools windows waive 3 "<reason>"` or `windows fixed 3`; WINDOWS.md frontmatter `open_count: 0` | checkpoint (Tim's reply) |

### Sampling Rate
- **Per task commit:** `npm run lint && npm run type-check` (+ `npx jest <touched test>` where relevant)
- **Per wave merge:** a `ci/20-*` push, then the CI OK conclusion + `check-visual-run.mjs`
- **Phase gate:** the full CI green on the final SHA (D-35 records it), both perf dispatches green, re-baseline resolved

### Wave 0 Gaps
- [ ] `scripts/ci/check-client-js.mjs` + budget JSON + `package.json` npm script
- [ ] `scripts/guards/__selftest__/client-js/*` fixtures + cases in `scripts/guards/selftest.mjs`
- [ ] `e2e/perf/photo-baseline.json` (after Tim sets the budget) and the gate block in `photo-baseline.spec.ts`
- [ ] `.planning/phases/20-toolchain-baselines/20-ADVISORIES.md`

## Security Domain

`security_enforcement` is absent from `.planning/config.json`, so it is enabled.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | — |
| V3 Session Management | no | — |
| V4 Access Control | no (CI token scopes unchanged: `permissions: contents: read`) | check-ci-gate rules 6-7 |
| V5 Input Validation | no new input (workflow inputs already pass through env only) | existing pattern in visual-baselines.yml |
| V6 Cryptography | no | — |
| V14 Configuration / dependencies (supply chain) | **yes** | lockfile-exact `npm ci`, parity guard, scoped overrides, production tree diff = empty, SUS checkpoints |

### Known Threat Patterns for this phase

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Compromised or too-new package version | Tampering | checkpoint:human-verify on the SUS rows; prefer versions ≥ 7 days old; `postinstall` checked empty |
| Override accidentally moving a production package | Tampering | `npm ls --omit=dev --all` diff empty (D-14); `npm audit --omit=dev` = 0 |
| Untrusted artifact content (reports, PNGs) executed locally | Elevation | Download into a fresh dir, parse with `python -I`/node reading JSON only, never run scripts from it |
| Script injection via workflow inputs | Tampering | New steps take no `${{ }}` in `run:` (the existing convention) |

## Sources

### Primary (HIGH confidence)
- `playwright-core@1.65.0`, `@1.66.0` and `@1.66.1` tarballs: `browsers.json` (npm pack)
- github.com/microsoft/playwright/releases/tag/v1.66.0 and v1.66.1 (gh release view): breaking changes, browser versions, Firefox rolls r1587-r1589
- MCR tag list: `v1.66.1-noble` present
- GitHub advisories API: GHSA-wp8c-jm64-5g84, -3g3m-2fjr-6pw4, -qxr8-q827-836c, -g3hv-75wg-m249, -c859-jr93-m5j4, -rfgr-cjwv-66j6, -37g9-w4hg-h9qr
- `npm audit --json` (bundled npm 11.21.3) on HEAD and `origin/main` lockfiles; lockfile-only update and override simulation in temp dirs
- Repo files read this session: package.json, next.config.ts, ci.yml, visual-baselines.yml, playwright.config.ts, check-install-parity.mjs, version-floors.json, check-ci-gate.mjs header, selftest.mjs header, test-count.mjs + baseline, photo-baseline.spec.ts, home-baseline.spec.ts + .json, lib/metadata.ts, app/layout.tsx, app/(site)/page.tsx, app/opengraph-image.tsx, photos-sweep.spec.ts, WINDOWS.md, inject-build-hash.mjs, e2e/visual/README.md, 13-20-SUMMARY.md, 19-01-PLAN.md:110-130
- CI: run 50888317817 (jobs, Build log, HTML report stats ×3), run 50537751831 (perf log lines), `actions/artifacts?name=nextjs-build`
- `node_modules/three/src/core/Clock.js:61`, `node_modules/@react-three/fiber/dist/events-e51d7528.esm.js:1207`, `node_modules/next/dist/docs/app/api-reference/{turbopack.md,cli/next.md}`

### Secondary (MEDIUM confidence)
- microsoft/playwright issues #43967, #44804, #44135 (triage bot statements on the r1575 fix)
- pmndrs/react-three-fiber#3741 (Clock removed in v10)
- bugzilla.mozilla.org bug 2090055 REST fields
- isaacs/node-glob changelog.md (glob 14 and 15 changes); parse5 v8.1.1 release notes

### Tertiary (LOW confidence)
- Linux and Windows client-JS byte equality (inferred from the chunk scan, not measured)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH. Versions, dates and browser sets read from the registry and the tarballs.
- Architecture and integration points: HIGH. Every file:line was read this session.
- Advisory fixes: MEDIUM. The lockfile simulation is verified, but the runtime compatibility of the cross-major overrides is unproven.
- Pitfalls: HIGH. Each one is backed by a log line, a file or a scan.
- Determinism: LOW. No same-commit pair has been measured.

**Research date:** 2026-12-26
**Valid until:** 2027-01-02 for the advisory list and the "newest patch" facts (both fast-moving; re-read `npm audit` after the merge per D-12); 30 days for the rest.
