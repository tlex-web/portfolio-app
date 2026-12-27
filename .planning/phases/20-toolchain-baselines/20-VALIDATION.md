---
phase: "20"
slug: "toolchain-baselines"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-26"
validated: "2026-12-27"
---

# Phase 20 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution. Seeded from `20-RESEARCH.md` § "Validation Architecture"; the per-task map uses the task ids of plans 20-01 to 20-10 (one plan per wave).

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Jest 30.5.x (jsdom via next/jest), Playwright 1.66.1 (chromium, firefox, webkit, visual-dark, visual-light, perf), guard selftest (`node scripts/guards/selftest.mjs`) |
| **Config file** | `jest.config.js`, `playwright.config.ts`, `scripts/guards/selftest.mjs` |
| **Quick run command** | `npm run lint && npm run type-check` (lint runs guard:parity, guard:ci, guard:selftest and guard:tests:scan) |
| **Full suite command** | A push to a `ci/20-*` branch: CI runs the three-engine E2E with `--fail-on-flaky-tests`, Visual Regression, build, unit tests and the ratchet. Tim allowed new `ci/20-*` branches and three dispatches on 2026-12-26 ("yes to all") |
| **Estimated runtime** | Quick run about 120 s locally; full CI about 21 minutes wall time |

---

## Sampling Rate

- **After every task commit:** Run `npm run lint && npm run type-check`, plus `npx jest <touched test>` where a test file changed
- **After every plan wave:** A `ci/20-*` push, then the `CI OK` conclusion and `node scripts/ci/check-visual-run.mjs --sha <sha>`
- **Before `/gsd-verify-work`:** Full CI green on the final SHA (recorded per D-35), both declared perf dispatches green, the re-baseline resolved
- **Max feedback latency:** 120 seconds locally; CI feedback is per wave

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 20-01-T1 | 01 | 1 | DEPS-07 | T-20-01 | N/A | git | `git rev-list --count HEAD..origin/main` is 0; the newest first-parent merge has `origin/main` as a parent; package files equal main's, or every version that differs has an exception line | ✅ | ✅ green |
| 20-01-T1 | 01 | 1 | DEPS-07 | T-20-01, T-20-SC | Lockfile-exact install; pins hold | guard | bundled `npm ci`, `npm ls --depth=0`, `npm run guard:parity`, lint, type check, Jest with the count guard | ✅ | ✅ green |
| 20-01-T1 | 01 | 1 | DEPS-07 | T-20-02 | New ci/20-01* branches only | CI | finished CI run on the pushed SHA; not green: nothing, or only Visual Regression with the CI OK that follows; totals 804/707/710 | ✅ | ✅ green |
| 20-01-T2 | 01 | 1 | DEPS-07 | T-20-02, T-20-03 | Diff artifact read as data; Tim decides on a difference (D-04) | conditional stop (precondition), CI | the newest `ci/20-01*` run concludes success with HEAD's code, `check-visual-run.mjs --sha` prints PASS; the `Merge proof:` line is written; stops for Tim only when Visual Regression is not PASS | ✅ | ✅ green |
| 20-02-T1 | 02 | 2 | DEPS-09 | T-20-04 | Versions fixed by a release-date cut-off | audit | every GHSA id of a fresh `npm audit --json` is in 20-ADVISORIES.md; every `- install:` line of the simulated lockfile difference has a date, a script flag and a reason | ✅ | ✅ green |
| 20-02-T2 | 02 | 2 | DEPS-08, DEPS-09 | T-20-SC | No install before Tim's package check, packages that come along included | checkpoint | Manual: Tim's literal reply in 20-02-SUMMARY.md | — | ✅ green |
| 20-02-T3 | 02 | 2 | DEPS-08 | T-20-05 | Container tag equals lockfile version | guard | `npm run guard:parity`; the lockfile version appears in exactly 4 image strings under .github/workflows | ✅ | ✅ green |
| 20-02-T3 | 02 | 2 | DEPS-08 | T-20-06 | N/A | git | the bump commit holds package.json, package-lock.json, ci.yml, visual-baselines.yml and version-floors.json, and beside them at most an e2e spec with its 1.66 link (D-07); nothing outside .planning changed since the proven merge; the Firefox list still has 707 tests | ✅ | ✅ green |
| 20-02-T3 | 02 | 2 | DEPS-08 | T-20-04 | Only versions Tim answered for | node | every version the bump adds to the lockfile has an `- install:` or exception line | ✅ | ✅ green |
| 20-03-T1 | 03 | 3 | DEPS-08 | T-20-07, T-20-09, T-20-32 | Downloaded artifacts read as data only; one planned dispatch; no expectation edited without a named 1.66 cause | CI, dispatch (declared, visual) | CI on `ci/20-03*` green apart from Visual Regression, then `gh workflow run visual-baselines.yml --ref ci/20-03 -f suite=visual -f update_mode=changed` on the tip of that branch, then blob-hash compare of 70 PNGs | ✅ | ✅ green |
| 20-03-T2 | 03 | 3 | DEPS-08 | T-20-08 | Only Tim commits PNGs | conditional stop (precondition), CI | the newest `ci/20-03*` run concludes success with HEAD's code and PNGs, `check-visual-run.mjs --sha` prints PASS; true for no change, approved PNGs and refused PNGs; asked only when some changed | ✅ | ✅ green |
| 20-04-T1 | 04 | 4 | DEPS-08 | T-20-10 | N/A | e2e list | no exclusion for issue 43967 left in e2e and playwright.config.ts; `PW_PROD=1 npx playwright test --list --project=firefox` prints 712 | ✅ | ✅ green |
| 20-04-T2 | 04 | 4 | DEPS-08 | T-20-10, T-20-11 | N/A | CI | CI on `ci/20-04*` green; Firefox total 712 minus the tests still tagged, none failed, flaky or skipped; every kept tag has its link and run id | ✅ | ✅ green |
| 20-05-T1 | 05 | 5 | DEPS-09 | T-20-13, T-20-15, T-20-SC | Only versions Tim answered for | audit, node | lockfile-only commit, or none if Tim refused all three packages; every version since the merge has an `- install:` or exception line; ws, semver and typescript-eslint are out of `npm audit --json` unless they have a `- refused:` line | ✅ | ✅ green |
| 20-05-T2 | 05 | 5 | DEPS-09 | T-20-12, T-20-15 | No production package moves; only versions Tim answered for | npm, node | non-dev lockfile packages identical before and after; `npm audit --omit=dev` total 0; every version since the merge has an `- install:` or exception line | ✅ | ✅ green |
| 20-05-T2 | 05 | 5 | DEPS-09 | T-20-14 | N/A | unit | `npm test -- --coverage --json`: Jest total and covered-file count equal the figures taken before; a second install changes nothing | ✅ | ✅ green |
| 20-05-T3 | 05 | 5 | DEPS-09 | T-20-13 | Leftovers are on record | audit, CI, API | every advisory still reported is under "Left open" in 20-ADVISORIES.md; `ci/20-05*` green; the dependency comparison with `main` names no advisory at moderate or worse without an exception line | ✅ | ✅ green |
| 20-06-T1 | 06 | 6 | CLEAN-05 | T-20-18 | Warning recorded, never silenced | capture, git | Scratch capture with canvas count 1 (three attempts, then the installed sources); PROJECT.md holds the upstream link while R3F creates a Clock | ✅ | ✅ green |
| 20-06-T2 | 06 | 6 | SEO-05 | T-20-17 | N/A | unit | `npx jest lib/__tests__/metadata.test.ts` | ✅ | ✅ green |
| 20-06-T2 | 06 | 6 | SEO-05 | T-20-17 | N/A | e2e | `PW_PROD=1 npx playwright test e2e/seo.spec.ts --project=chromium` | ✅ | ✅ green |
| 20-06-T3 | 06 | 6 | CLEAN-06 | T-20-16 | Ledger closes only with Tim's words | ledger | WINDOWS.md: 7 rows, 0 open, row 3 waived with the approved reason | ✅ | ✅ green |
| 20-07-T1 | 07 | 7 | PERF-03 | T-20-19 | A check that measured nothing fails | selftest | `npm run guard:selftest` with at least 10 client-js cases: under, exactly at cap, 1 B over, two allowance lines, missing and empty folder, invalid budget, `--report-only` over the cap (D-36) | ✅ | ✅ green |
| 20-07-T2 | 07 | 7 | PERF-03, PERF-04 | T-20-20, T-20-21 | No expression in a run block | guard, e2e | `npm run guard:ci`; the step sits between build and upload; one-sample local run records photoLcpFile and runId | ✅ | ✅ green |
| 20-08-T1 | 08 | 8 | PERF-03 | T-20-22 | N/A | CI | Build log on `ci/20-08` prints `client-js: N bytes in M files`; CI green | ✅ | ✅ green |
| 20-08-T2 | 08 | 8 | PERF-04 | T-20-22, T-20-24 | One planned dispatch; another only with Tim's quoted reply | dispatch (declared, perf 1 of 2) | `gh workflow run visual-baselines.yml --ref ci/20-08 -f suite=perf`; the newest dispatch on `ci/20-08*` succeeds on the branch's SHA; the `photo-baseline` artifact has 5 runs, file and run id | ✅ | ✅ green |
| 20-08-T3 | 08 | 8 | PERF-03, PERF-04 | T-20-23 | Budgets are Tim's numbers | checkpoint | the six figure lines in 20-08-SUMMARY.md | — | ✅ green |
| 20-09-T1 | 09 | 9 | PERF-03, PERF-04 | T-20-25 | Committed numbers equal Tim's | node, build, e2e | both JSON files equal the figure lines; a real build against a 1-byte base exits 1; the photo spec with a budget of 1 ms fails with the PERF-04 message; ci.yml has no `--report-only` | ✅ | ✅ green |
| 20-09-T2 | 09 | 9 | PERF-03, PERF-04 | T-20-26, T-20-27 | One planned dispatch; another only with Tim's quoted reply | CI, dispatch (declared, perf 2 of 2) | Build log prints `OK N bytes left under the cap`; the newest dispatch on `ci/20-09*` succeeds on the branch's SHA with the committed budget | ✅ | ✅ green |
| 20-09-T3 | 09 | 9 | PERF-03, PERF-04 | T-20-25 | N/A | git | PROJECT.md has a table row with the base and one with the LCP budget | ✅ | ✅ green |
| 20-10-T1 | 10 | 10 | — (D-32) | T-20-29 | N/A | git, node | 5 of 5 banners; STACK.md versions equal the lockfile, no stale version; PROJECT.md keeps a Firefox debt entry only while a test is tagged | ✅ | ✅ green |
| 20-10-T2 | 10 | 10 | DEPS-07 | T-20-28 | No phase-branch push before Tim's reply | checkpoint | `gh pr view 170` reports MERGED; Tim's literal reply in the SUMMARY | — | ✅ green |
| 20-10-T3 | 10 | 10 | DEPS-07, DEPS-08 | T-20-28 to T-20-31, T-20-34 | No PNG without Tim's line; draft PR only | CI, git | `ci/20-10*` green on top of `origin/main`; every PNG commit has an exception line; 3 dispatches named in a SUMMARY, any other with an exception line; draft pull request to `main`, or Tim's line that he pushes later | ✅ | ✅ green |
| 20-10-T3 | 10 | 10 | DEPS-07, DEPS-08 | T-20-33 | Dependency Review passes; no version Tim or `main` has not seen; an exception counts only with Tim's quoted words | API, node | the dependency comparison with `main` names no advisory at moderate or worse without an exception line; `CI OK` and `Dependency Review` pass on the pull request, every other check passes or has an exception line; every version `main` lacks has an `- install:` or exception line | ✅ | ✅ green |
| audit-G1 | — | — | PERF-03 | T-20-25 | The budget step cannot vanish or be weakened unnoticed | selftest | `node scripts/guards/selftest.mjs`, cases "ci.yml runs the budget check after the build" and "a lost or weakened budget step is reported" | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

*Where the green comes from: each row's result is in the `coverage` block of its plan's SUMMARY and was checked again by `20-VERIFICATION.md` (12/12). CI run 52092231696 on `a4c5e8b`, the merged tip of pull request #175, is green in every job with Visual Regression PASS. The audit of 2026-12-27 re-ran the quick checks; see "Coverage by Requirement".*

*Exception line: `- exception: WHAT | Tim, YYYY-MM-DD: "HIS LITERAL WORDS"` in `20-EXCEPTIONS.md`, for one version, advisory, dispatch, PNG commit or pull request check. The file exists only once something is held back or accepted. D-05 alone has a form without his words, for three named versions (20-01-T1).*

---

## Coverage by Requirement

Audited on 2026-12-27 on the merged code (`main` = `96a22b7`, same tree as `a4c5e8b`).

| Requirement | Standing automated check | Coverage |
|-------------|--------------------------|----------|
| DEPS-07 | `npm run guard:parity` and the full CI on every push. The merge itself is a fact in git: nothing of `origin/main` is missing | COVERED |
| DEPS-08 | `npm run guard:parity` (4 container tags equal the lockfile's 1.66.1), Visual Regression over 70 baselines, 712 Firefox tests in the list and no exclusion for issue 43967 left | COVERED |
| DEPS-09 | `npm audit` 0 with and without development packages. The CI audit step only warns today; CI-06 (Phase 21) makes it fail | COVERED |
| PERF-03 | 24 `client-js:` selftest cases: the script, the allowance rule (G2), and the strict step in the CI `build` job, which can't be lost or weakened (G1). The case `scripts/ci: every script runs through a linked folder` covers a start through a link (G3) | COVERED |
| PERF-04 | `lib/__tests__/photo-lcp-gate.test.ts` (16 tests) proves in every CI run on code that the gate fails on each fault. The gate itself, `e2e/perf/photo-baseline.spec.ts`, runs in the "Performance Budgets" job of `full-suite.yml`, which is started by hand (G4) | COVERED |
| SEO-05 | `lib/__tests__/metadata.test.ts` pins the text; `e2e/seo.spec.ts` reads it from the served Home page | COVERED |
| CLEAN-05 | None; the outcome is a record in PROJECT.md | MANUAL |
| CLEAN-06 | None; the outcome is a waived row in WINDOWS.md (0 open) | MANUAL |

### Gaps

| Gap | Requirement | What was not tested | Outcome |
|-----|-------------|---------------------|---------|
| G1 (WR-02) | PERF-03 | Nothing noticed when the CI step was deleted or made report-only | Resolved by this audit: two `client-js:` cases read the real `ci.yml` and `package.json` (304/304). Both fail on a copy with the step deleted and on one with `--report-only` |
| G2 (WR-03) | PERF-03 | `perPhaseAllowanceBytes` is not enforced: one allowance line of 999,999 bytes passes | Resolved in 21-01 (`379119d`): the `client-js:` cases for a line one byte over the allowance, a line without a phase, a line without a reason and a second line for one phase each expect an invalid budget. All four were red against the old script; a line of exactly 4,096 B stays valid. `node scripts/guards/selftest.mjs --only client-js:` gives 24/24 |
| G3 (WR-04) | PERF-03 | The script exits 0 without output when it is started through a linked folder | Resolved in 21-01 (`379119d`): the case `scripts/ci: every script runs through a linked folder` starts each script there through a link and fails when one ends without output. All four scripts did so before the fix. `node scripts/guards/selftest.mjs --only scripts/ci:` gives 1/1 |
| G4 (WR-01) | PERF-04 | The gate passes on an error page, a missing image or another photo | Resolved in 21-01 (`6d9ea6f`): `lib/__tests__/photo-lcp-gate.test.ts` (16/16) has one test per fault: a status of 500, no response, another page, another photo, a text as LCP element, a missing run. 21-04 proved the gate in the container: run 52144189157, five runs, each with status 200, median 4,164 ms of 4,600 ms |

Tim chose "G1 now, rest in Phase 21" on 2026-12-27. `nyquist_compliant` was set to `true` on 2026-12-27, when G2 and G3 were closed by 21-01 and G4 by 21-01 with the container run of 21-04. The PERF-03 and PERF-04 rows above describe the checks as of that day.

---

## Wave 0 Requirements

- [x] `scripts/ci/check-client-js.mjs` and the npm script `budget:client-js` (20-07-T1); `scripts/ci/client-js-budget.json` after Tim's numbers (20-09-T1)
- [x] Cases named `client-js:` in `scripts/guards/selftest.mjs`, with chunk folders built in temporary roots (20-07-T1). No committed `.js` fixtures, because a Windows checkout would change their size
- [x] `e2e/perf/photo-baseline.json` (after Tim sets the budget) and the gate block in `e2e/perf/photo-baseline.spec.ts` (20-09-T1)
- [x] `.planning/phases/20-toolchain-baselines/20-ADVISORIES.md` with its `- install:` and `- gone:` lines (20-02-T1, finished in 20-05-T3)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions | Outcome |
|----------|-------------|------------|-------------------|---------|
| `THREE.Clock` warning present or gone, recorded with the upstream link | CLEAN-05 | The outcome is a record, not a gate; the suite collects console errors only | Scratch Playwright capture of console warnings on Home's 3D path in a production build; paste the output and R3F status into the SUMMARY | Kept, with the upstream link and a re-check trigger (20-06) |
| Real-Safari Tab check retired | CLEAN-06 | Tim's decision and reason (requirement wording) | Settled on 2026-12-26: Tim approved the reason ("yes"). 20-06-T3 records it with `gsd-tools windows waive 3 "<reason>"` | Waived in WINDOWS.md row 3 (20-06) |
| Package versions before the installs | DEPS-08, DEPS-09 | A person checks new packages before they run | 20-02-T2: Tim's reply to the table of the whole lockfile difference, packages that come along included | Tim approved all 21 versions, "yes" (20-02) |
| Re-baseline exceptions, PNG commits | DEPS-08 | Only Tim approves exceptions and commits PNGs | Per-slug exception packet; Tim's reply, and his commit with its exception line, or a change that keeps the old pixels | Tim accepted all 70, "yes", and committed `fee6069` (20-03) |
| Client-JS base and cap; LCP budget | PERF-03, PERF-04 | The values are Tim's | 20-08-T3 with the measured figures and the recommended defaults from 20-CONTEXT. The 4,096 B per feature phase and the description's wording were approved on 2026-12-26 | "A1 and B1" (20-08) |
| #170 merged, phase branch pushed, pull request opened | DEPS-07 | Only Tim merges into `main` and allows the push | 20-10-T2 | #170 merged as `67b5962`; #175 merged as `96a22b7` (20-10) |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [ ] Feedback latency < 120s (measured 2026-12-27: 86 s with lint and type check split into parallel parts, about 145 s one after another; the guard selftest alone takes 86 s)
- [x] `nyquist_compliant: true` set in frontmatter (2026-12-27, after 21-01 and 21-04 closed G2 to G4)

**Approval:** validated 2026-12-27, partial. Tim: "G1 now, rest in Phase 21"

## Validation Audit 2026-12-27

| Metric | Count |
|---|---|
| Gaps found | 4 |
| Resolved | 1 |
| Escalated | 3 |

## Validation Audit 2026-12-27, after 21-01 and 21-04

The three gaps the audit above left to Phase 21.

| Metric | Count |
|---|---|
| Gaps found | 3 |
| Resolved | 3 |
| Escalated | 0 |
