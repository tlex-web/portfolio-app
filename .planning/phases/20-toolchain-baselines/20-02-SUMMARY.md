---
phase: 20-toolchain-baselines
plan: 02
subsystem: infra
tags: [dependencies, playwright-1.66, container-tags, advisories, package-check, deps-08, deps-09, d-06, d-07, d-12]
status: complete

requires:
  - phase: 20-toolchain-baselines
    provides: "20-01: the merge 78c8a82, proven by CI run 52012990645 with Visual Regression PASS"
provides:
  - "Playwright 1.66.1 in package.json, the lockfile, all four container strings and the version floor, in the single commit 4d3d69e"
  - "20-ADVISORIES.md: seven development-only advisories, 21 versions to install and 42 that go away, listed before any fix"
  - "Tim's yes to all 21 versions, which 20-05 needs before its installs"
affects: [20-03, 20-04, 20-05, 20-08, 20-10]

actuals:
  tokens: 34562    # chars/4 over the diff, the files read for the tasks and the check output
  basis: touched
  tasks: 3
  commits: 2       # measured before this SUMMARY's own commit
plan_head_before: 3b3d70172a46df7284283641943cea1612b76bcc
plan_head_after: 4d3d69e7b162b78f6cf0f160171749a112d0d7ae

tech-stack:
  added: []
  patterns:
    - "Tim is asked once about the whole simulated lockfile difference of a phase; every real install is compared with that list"

key-files:
  created:
    - .planning/phases/20-toolchain-baselines/20-ADVISORIES.md
  modified:
    - package.json
    - package-lock.json
    - .github/workflows/ci.yml
    - .github/workflows/visual-baselines.yml
    - scripts/guards/version-floors.json

key-decisions:
  - "20-02: Tim approved all 21 versions of 20-ADVISORIES.md on 2026-12-26 (\"yes\") and refused none, so 20-05 may install its advisory fixes as listed"
  - "20-02: Playwright is 1.66.1 in one commit (4d3d69e) with its four container tags and the floor; no test expectation had to change locally"

requirements-completed: [DEPS-08, DEPS-09]

coverage:
  - id: D1
    description: "20-ADVISORIES.md lists all seven development-only advisories and every version the phase will add to or drop from the lockfile, committed before any fix"
    requirement: DEPS-09
    verification:
      - kind: other
        ref: "20-02-PLAN Task 1 verify 1 to 3: 7 advisories, none missing; 21 to install, 21 complete, 42 gone"
        status: pass
    human_judgment: false
  - id: D2
    description: "Playwright 1.66.1 moved in one commit of five files: package.json, lockfile, two workflows with four container strings, version floor"
    requirement: DEPS-08
    verification:
      - kind: other
        ref: "20-02-PLAN Task 3 verify 1 to 4: guard:parity, 5 of 5 files, 3 versions compared with the approved list, only .planning changed since ci/20-01"
        status: pass
      - kind: other
        ref: "npm ci, npm run lint, npm run type-check; playwright test --list --project=firefox: 707 tests"
        status: pass
      - kind: e2e
        ref: "PW_PROD=1 e2e/seo.spec.ts and e2e/a11y-contact.spec.ts, chromium: 23 passed"
        status: pass
    human_judgment: false

duration: 47min
completed: 2026-12-26
---

# Phase 20 Plan 02: Package check and the Playwright 1.66 bump Summary

**Playwright 1.66.1, its four container images and its version floor moved in the one commit `4d3d69e`, directly on the merge CI proved, after Tim approved all 21 package versions the phase will add.**

## Performance

- **Duration:** 47 min, the wait for Tim's answer included
- **Started:** 2026-12-26T22:09:44Z
- **Completed:** 2026-12-26T22:57:00Z
- **Tasks:** 3 (one of them the package check)
- **Files modified:** 6

## Accomplishments

- `20-ADVISORIES.md` lists all seven development-only advisories and the phase's whole lockfile difference, committed before any fix (D-12).
- Playwright 1.66.1 is in one commit of five files, and only `@playwright/test`, `playwright` and `playwright-core` moved in the lockfile (D-06, D-07).

## Package check

Package check reply (Tim, 2026-12-26): "yes"

The question was: "May I install these 21 versions exactly as listed, or are there any you don't want?"

He refused nothing, so all 21 `- install:` lines stand and there is no `- refused:` line. The table had a row for every version. Rebuilt here from the `- install:` lines, with rows of the same version and reason joined:

| Package | Version | Published | Needed for | New to the project |
|---|---|---|---|---|
| @playwright/test, playwright, playwright-core | 1.66.1 | 2026-12-17 | DEPS-08 | new |
| typescript-eslint | 8.76.0 | 2026-12-14 | minimatch advisories | new |
| @typescript-eslint/project-service, scope-manager, tsconfig-utils, types, typescript-estree, utils, visitor-keys | 8.76.0 | 2026-12-14 | come with typescript-eslint | already on `main` |
| ws | 8.23.4 | 2026-12-18 | ws advisory (high) | new |
| semver | 6.3.2 | 2026-11-02 | semver advisory | already on `main` |
| glob | 14.0.9 | 2026-12-08 | glob advisories | new |
| minimatch | 11.0.19 | 2026-12-19 | minimatch advisories | new |
| path-scurry | 3.0.3 | 2026-11-29 | comes with glob | new |
| lru-cache | 11.6.3 | 2026-12-19 | comes with path-scurry | new |
| brace-expansion | 5.1.6 | 2026-12-17 | comes with minimatch | already on `main` |
| balanced-match | 4.0.4 | 2026-02-22 | comes with brace-expansion | already on `main` |
| parse5 | 8.1.1 | 2026-11-07 | parse5 advisory (high) | new |
| entities | 9.0.0 | 2026-10-29 | comes with parse5 | new |

He was also told:

- 42 old versions disappear, no version runs an install script, and all are development tools.
- minimatch and lru-cache are one week old.
- ws, parse5 and balanced-match were published by a person without a provenance attestation, and parse5 8.1.1 by a different listed maintainer than the versions before it.
- Jest with parse5 8 and glob 14 is not tested yet. 20-05 drops and records any fix that breaks it.

## Advisories before any fix

The audit at `3b3d701` gave 30 entries (25 moderate, 5 high) from seven advisories, and 0 for production. The simulation left 30 entries after the bump, 22 after the in-range updates and 0 after the five overrides. After the real bump the audit still gives 30 and 0, from the same seven advisories.

## The bump

- Version taken: 1.66.1, the newest 1.66.x on 2026-12-26. The image tag `v1.66.1-noble` is listed on MCR.
- Browsers in `node_modules/playwright-core/browsers.json`: Chromium 161.0.8219.4 (revision 1260), Firefox 162.0.1 (1589), WebKit 27.2 (2413).
- Container strings: `ci.yml` lines 185 and 241, `visual-baselines.yml` lines 32 and 71.
- The floor in `version-floors.json` went from 1.65.0 to 1.66.1.
- The real lockfile equals the simulated one after step 0.
- No assertion depended on 1.66's `[required]` or cookie path change in the local smoke test, so no spec changed.
- `e2e/perf/home-baseline.json` is untouched (D-11). The Firefox tag is left for 20-04 (D-10).

| Check | Result |
|-------|--------|
| `npm ci` with the bundled npm | exit 0 |
| `guard:parity`, four strings with `v1.66.1-noble` | `parity: OK` |
| Files of the bump commit | 5 of 5, others: none |
| Lockfile against the approved list | 3 versions compared, 0 without an install line |
| Outside `.planning` since `ci/20-01` | nothing changed before the bump |
| `--list --project=firefox` | 707 tests, unchanged |
| `lint`, `type-check` | exit 0 |
| `seo.spec.ts` and `a11y-contact.spec.ts`, Chromium, production build | 23 passed, none flaky |

## Task Commits

1. **Task 1: Read the advisories fresh and write the list** - `1b0eba4` (docs)
2. **Task 2: Package check** - no commit, answered by Tim
3. **Task 3: The Playwright 1.66 bump** - `4d3d69e` (build)

Nothing was pushed or dispatched.

## Files Created/Modified

- `.planning/phases/20-toolchain-baselines/20-ADVISORIES.md` - the advisory list and the planned lockfile difference
- `package.json`, `package-lock.json` - Playwright 1.66.1
- `.github/workflows/ci.yml`, `.github/workflows/visual-baselines.yml` - the four container strings
- `scripts/guards/version-floors.json` - the floor

## Decisions Made

None beyond the plan. Tim's answer is above.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 20-03 can start. The bump commit is `4d3d69e7b162b78f6cf0f160171749a112d0d7ae`; the commits after it touch `.planning` only. The three engines have not run on 1.66 in CI yet, and locally only 23 Chromium tests have.
- For 20-05: Next names `@playwright/test` as an optional peer, so the bump changes three version lines of the production listing. Compare against the state after the bump. The listing has 459 lines with `ls --omit=dev --all --package-lock-only`, but 445 without that flag on this Windows machine, because the installed tree leaves out the other platforms' optional packages.
- DEPS-08 and DEPS-09 stay open in REQUIREMENTS.md until the later plans that share them are done.

## Self-Check: PASSED

- `20-ADVISORIES.md` and this file exist; `1b0eba4` and `4d3d69e` are ancestors of HEAD.
- All verify commands of Tasks 1 and 3 exit 0.

---
*Phase: 20-toolchain-baselines*
*Completed: 2026-12-26*
