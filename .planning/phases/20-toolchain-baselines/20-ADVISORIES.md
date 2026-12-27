# Phase 20: Development-only npm advisories (DEPS-09)

Every advisory `npm audit` reports for this project sits below development tools. The production tree has none.

## Before

- Date: 2026-12-26
- Commit: `3b3d701` (its package files equal the merge commit `78c8a82` that CI proved)
- Tool: the bundled npm 11.21.3, `audit --json` and `audit --omit=dev --json`
- All packages: 30 entries (25 moderate, 5 high, 0 low, 0 critical)
- Production only: 0 entries
- Jest tests before: 2914
- Coverage files before: 174

The 30 entries come from seven advisories in five packages. The other 25 entries (jest and its parts, test-exclude, babel-plugin-istanbul, jsdom, `@types/jsdom`, typescript-eslint and its parts) only carry one of these seven.

| Advisory | Package | Severity | Dependency path | Installed | Patched in |
|---|---|---|---|---|---|
| GHSA-37g9-w4hg-h9qr | ws | high | jest-environment-jsdom > jsdom 26.1.0 > ws | 8.22.1 | 8.23.0 |
| GHSA-wp8c-jm64-5g84 | parse5 | high | jest-environment-jsdom > jsdom 26.1.0 > parse5; jest-environment-jsdom > @types/jsdom 21.1.7 > parse5 | 7.3.0 | 8.1.1 |
| GHSA-rfgr-cjwv-66j6 | semver | moderate | eslint-config-next > eslint-plugin-react-hooks > @babel/core > semver; eslint-config-next > eslint-plugin-import > semver; eslint-config-next > eslint-plugin-react > semver; eslint-config-next > eslint-import-resolver-node > resolve > node-exports-info > semver | 6.3.1 | 6.3.2 |
| GHSA-g3hv-75wg-m249 | minimatch | moderate | eslint-config-next > typescript-eslint 8.58.0 > @typescript-eslint/typescript-estree > minimatch | 10.2.5 | 11.0.1 |
| | | | jest > @jest/reporters, jest-config, jest-runtime > glob 13.0.6 > minimatch | 10.2.6 | 11.0.1 |
| | | | jest > babel-plugin-istanbul > test-exclude > minimatch | 10.2.6 | 11.0.1 |
| | | | jest > babel-plugin-istanbul > test-exclude > glob 10.5.0 > minimatch | 9.0.9 | 11.0.1 |
| GHSA-c859-jr93-m5j4 | minimatch | moderate | the same four paths as GHSA-g3hv-75wg-m249 | 10.2.5, 10.2.6, 9.0.9 | 11.0.8 |
| GHSA-3g3m-2fjr-6pw4 | glob | moderate | jest > @jest/reporters, jest-config, jest-runtime > glob | 13.0.6 | 13.0.7 |
| | | | jest > babel-plugin-istanbul > test-exclude > glob | 10.5.0 | 13.0.7 |
| GHSA-qxr8-q827-836c | glob | moderate | jest > @jest/reporters, jest-config, jest-runtime > glob | 13.0.6 | 14.0.6 |

`npm audit` also lists the copy of glob 10.5.0 under GHSA-qxr8-q827-836c, although its version lies outside the advisory's range (13.0.5 to 14.0.5), because it reports paths per package and not per advisory.

## Planned fixes

Simulated on copies of the package files outside the repository, with `--package-lock-only --ignore-scripts`. Nothing of this is installed before Tim answers the package check in 20-02 Task 2.

| Step | Command | Entries left | Production tree |
|---|---|---|---|
| 0 | `install --save-dev @playwright/test@1.66.1` | 30 | 459 lines |
| 1 | `update typescript-eslint ws semver --before=2026-12-19T21:00:00.000Z` | 22 | 459 lines, equal to step 0 |
| 2 | five overrides, then `install --before=2026-12-19T21:00:00.000Z` | 0 | 459 lines, equal to step 0 |

The five overrides: `"glob@^13.0.6": "14.0.9"`, `"glob@^10.4.1": "14.0.9"`, `"minimatch@^10.2.2": "11.0.19"`, `"parse5@^7.2.1": "8.1.1"`, `"parse5@^7.0.0": "8.1.1"`.

Step 0 changes three lines of the production listing: Next names `@playwright/test` as an optional peer, so `ls --omit=dev` shows it with playwright and playwright-core. The site imports none of them. The advisory fixes (steps 1 and 2) change no line of it.

Versions that appear at a path where they were not before. `new no` means that `main` already has the version at another path.

- install: @playwright/test@1.66.1 | published 2026-12-17 | install script no | new yes | places 1 | needed for DEPS-08, the test runner
- install: playwright@1.66.1 | published 2026-12-17 | install script no | new yes | places 1 | needed for DEPS-08, @playwright/test brings it along
- install: playwright-core@1.66.1 | published 2026-12-17 | install script no | new yes | places 1 | needed for DEPS-08, playwright brings it along
- install: typescript-eslint@8.76.0 | published 2026-12-14 | install script no | new yes | places 1 | needed for GHSA-g3hv-75wg-m249 and GHSA-c859-jr93-m5j4 (minimatch below eslint-config-next)
- install: @typescript-eslint/project-service@8.76.0 | published 2026-12-14 | install script no | new no | places 1 | needed for typescript-eslint 8.76.0, which brings it along
- install: @typescript-eslint/scope-manager@8.76.0 | published 2026-12-14 | install script no | new no | places 1 | needed for typescript-eslint 8.76.0, which brings it along
- install: @typescript-eslint/tsconfig-utils@8.76.0 | published 2026-12-14 | install script no | new no | places 1 | needed for typescript-eslint 8.76.0, which brings it along
- install: @typescript-eslint/types@8.76.0 | published 2026-12-14 | install script no | new no | places 1 | needed for typescript-eslint 8.76.0, which brings it along
- install: @typescript-eslint/typescript-estree@8.76.0 | published 2026-12-14 | install script no | new no | places 1 | needed for typescript-eslint 8.76.0, which brings it along
- install: @typescript-eslint/utils@8.76.0 | published 2026-12-14 | install script no | new no | places 1 | needed for typescript-eslint 8.76.0, which brings it along
- install: @typescript-eslint/visitor-keys@8.76.0 | published 2026-12-14 | install script no | new no | places 1 | needed for typescript-eslint 8.76.0, which brings it along
- install: ws@8.23.4 | published 2026-12-18 | install script no | new yes | places 1 | needed for GHSA-37g9-w4hg-h9qr (high)
- install: semver@6.3.2 | published 2026-11-02 | install script no | new no | places 4 | needed for GHSA-rfgr-cjwv-66j6
- install: glob@14.0.9 | published 2026-12-08 | install script no | new yes | places 4 | needed for GHSA-3g3m-2fjr-6pw4 and GHSA-qxr8-q827-836c
- install: minimatch@11.0.19 | published 2026-12-19 | install script no | new yes | places 5 | needed for GHSA-g3hv-75wg-m249 and GHSA-c859-jr93-m5j4
- install: path-scurry@3.0.3 | published 2026-11-29 | install script no | new yes | places 4 | needed for glob 14.0.9, which brings it along
- install: lru-cache@11.6.3 | published 2026-12-19 | install script no | new yes | places 4 | needed for path-scurry 3.0.3, which brings it along
- install: brace-expansion@5.1.6 | published 2026-12-17 | install script no | new no | places 4 | needed for minimatch 11.0.19, which brings it along
- install: balanced-match@4.0.4 | published 2026-02-22 | install script no | new no | places 3 | needed for brace-expansion 5.1.6, which brings it along
- install: parse5@8.1.1 | published 2026-11-07 | install script no | new yes | places 1 | needed for GHSA-wp8c-jm64-5g84 (high)
- install: entities@9.0.0 | published 2026-10-29 | install script no | new yes | places 1 | needed for parse5 8.1.1, which brings it along

Versions that are nowhere in the tree any more (42). string-width-cjs, strip-ansi-cjs and wrap-ansi-cjs are second names for string-width 4.2.3, strip-ansi 6.0.1 and wrap-ansi 7.0.0, and those three stay installed under their own names.

- gone: @isaacs/cliui@8.0.2
- gone: @pkgjs/parseargs@0.11.0
- gone: @playwright/test@1.65.0
- gone: @typescript-eslint/eslint-plugin@8.58.0
- gone: @typescript-eslint/parser@8.58.0
- gone: @typescript-eslint/project-service@8.58.0
- gone: @typescript-eslint/scope-manager@8.58.0
- gone: @typescript-eslint/tsconfig-utils@8.58.0
- gone: @typescript-eslint/type-utils@8.58.0
- gone: @typescript-eslint/types@8.58.0
- gone: @typescript-eslint/typescript-estree@8.58.0
- gone: @typescript-eslint/utils@8.58.0
- gone: @typescript-eslint/visitor-keys@8.58.0
- gone: ansi-regex@6.5.0
- gone: ansi-styles@6.2.3
- gone: brace-expansion@2.1.7
- gone: eastasianwidth@0.2.0
- gone: entities@6.0.1
- gone: foreground-child@3.3.1
- gone: glob@10.5.0
- gone: glob@13.0.6
- gone: jackspeak@3.4.3
- gone: lru-cache@11.5.3
- gone: minimatch@10.2.5
- gone: minimatch@10.2.6
- gone: minimatch@11.0.18
- gone: minimatch@9.0.9
- gone: package-json-from-dist@1.0.1
- gone: parse5@7.3.0
- gone: path-scurry@1.11.1
- gone: path-scurry@2.0.2
- gone: playwright-core@1.65.0
- gone: playwright@1.65.0
- gone: semver@6.3.1
- gone: string-width-cjs@4.2.3
- gone: string-width@5.1.2
- gone: strip-ansi-cjs@6.0.1
- gone: strip-ansi@7.2.0
- gone: typescript-eslint@8.58.0
- gone: wrap-ansi-cjs@7.0.0
- gone: wrap-ansi@8.1.0
- gone: ws@8.22.1

## Fixed

On 2026-12-27, in two commits: `cc11f92` (updates in range, lockfile only) and `1f0c61d` (five range-keyed overrides). No override had to be dropped.

| Advisory | Package | Dependency path | Severity | Fixed by | The override can go when |
|---|---|---|---|---|---|
| GHSA-37g9-w4hg-h9qr | ws | jest-environment-jsdom > jsdom 26.1.0 > ws | high | update to 8.23.4 | no override |
| GHSA-wp8c-jm64-5g84 | parse5 | jest-environment-jsdom > jsdom 26.1.0 > parse5; jest-environment-jsdom > @types/jsdom 21.1.7 > parse5 | high | overrides `parse5@^7.2.1` and `parse5@^7.0.0`, to 8.1.1 | jest-environment-jsdom moves to jsdom 27 or later |
| GHSA-rfgr-cjwv-66j6 | semver | eslint-config-next > the four paths listed under "Before" | moderate | update to 6.3.2 | no override |
| GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4 | minimatch | eslint-config-next > typescript-eslint > @typescript-eslint/typescript-estree > minimatch | moderate | update of typescript-eslint to 8.76.0, which brings 11.0.19 | no override |
| GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4 | minimatch | jest > babel-plugin-istanbul > test-exclude > minimatch | moderate | override `minimatch@^10.2.2`, to 11.0.19 | test-exclude asks for minimatch 11.0.8 or later itself |
| GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4 | minimatch | jest > @jest/reporters, jest-config, jest-runtime > glob > minimatch; jest > babel-plugin-istanbul > test-exclude > glob > minimatch | moderate | the two glob overrides, whose glob 14.0.9 brings 11.0.19 | with the glob overrides |
| GHSA-3g3m-2fjr-6pw4, GHSA-qxr8-q827-836c | glob | jest > @jest/reporters, jest-config, jest-runtime > glob | moderate | override `glob@^13.0.6`, to 14.0.9 | jest asks for glob 14.0.6 or later itself |
| GHSA-3g3m-2fjr-6pw4 | glob | jest > babel-plugin-istanbul > test-exclude > glob | moderate | override `glob@^10.4.1`, to 14.0.9 | test-exclude asks for glob 14.0.6 or later itself |

An override applies while the range the parent asks for overlaps the range in its key. Once the parent moves to a newer major, it no longer applies and the line can be deleted. Until then it holds the package at exactly the version named, so a later advisory against that version needs the line changed by hand.

| State | All packages | Production only |
|---|---|---|
| Before | 30 entries (25 moderate, 5 high) | 0 |
| After the updates | 22 entries (18 moderate, 4 high) | 0 |
| After the overrides | 0 entries | 0 |

The production tree is the same before and after: 459 lines with `ls --omit=dev --all --package-lock-only`, compared with the state after the Playwright bump. Jest runs the same 2914 tests and covers the same 174 files.

## Left open

None on 2026-12-27 at `1f0c61d`.
