# Stack Research

**Domain:** v2.2 Survey Refinements: slim CI, CI policy, site-only photo features and tech debt for the live Next.js portfolio (www.tlui.de)
**Researched:** 2026-12-26
**Confidence:** HIGH for CI, Dependabot and npm audit (official docs, plus measurements on this repo and CI run 50888317817). MEDIUM-HIGH for the borders dataset: Natural Earth terms verified and the extract measured; the EuroGlobalMap licence text is unverified.

**Bottom line:** v2.2 needs **no new runtime dependency and no new devDependency**. Every capability uses actions already pinned in `ci.yml`, config keys GitHub already supports, or deps already in `package.json`. The one new data input is a **public-domain Natural Earth borders extract**, committed and sha256-pinned like the GLO-90 grid. Everything below is a config or code change on the existing stack.

---

## Recommended Stack

### Core Technologies (CI building blocks: all already in use, versions verified 2026-12-26)

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| `actions/checkout` | **v7** (v7.0.1, 2026-07-20) | Checkout in every job | Already pinned. v7 also blocks checking out fork PR heads under `pull_request_target` and `workflow_run`, which matches the Phase 19.1 ban. No change. HIGH |
| `actions/setup-node` | **v7** (v7.2.0, 2026-12-02) | Node from `.node-version` (24, which resolves to 24.24.0 with npm 11.21.3 on the runner), with the npm download cache | Already pinned. Keep `cache: 'npm'`. The run log shows `package-manager-cache: true` and a 13.9 MB cache hit, so `npm ci` already reads packages from the cache. The parity guard requires `node-version-file` on every use. HIGH |
| `actions/upload-artifact` | **v7** (v7.0.2) | Playwright reports on failure | Already pinned. In slim CI, upload the smoke report only on failure (`if: failure()`), which saves about 5 s per run. HIGH |
| `actions/dependency-review-action` | **v5** (v5.0.1, 2026-11-17) | PR-only check for vulnerable or licence-violating new deps | Already pinned. Its default `fail-on-scopes: runtime` already ignores dev deps, which matches the new audit policy. See "Stack Patterns". HIGH |
| `codecov/codecov-action` | v7 (v7.2.0, 2026-12-23) | Coverage upload | Already pinned. Keep it, since it costs about 3 s. It is the only third-party action, so pinning it to a commit SHA is an optional hardening step for the CodeQL `actions` queries (CodeQL default setup scans the `actions` language on this repo). MEDIUM |
| Playwright container `mcr.microsoft.com/playwright:v1.66.1-noble` | **v1.66.1** (npm `@playwright/test` 1.66.1, 2026-12-17; the tag exists on MCR) | Runs the Chromium smoke job in CI and the heavy suite on demand | **Keep the container** for the smoke job; the cost comparison follows. Move from 1.65.0 to 1.66.1 in one commit across `package.json`/lockfile, `ci.yml`, the new heavy workflow and `visual-baselines.yml`, because the parity guard requires every tag to match the lockfile. HIGH |
| `@axe-core/playwright` | 4.14.1 (already the latest, 2026-11-24) | axe on key pages in the smoke suite | Already a devDependency and used by `e2e/audit.spec.ts`. No change. HIGH |

**Not needed: `actions/cache` (latest v6.1.0).** It is current but not worth adding (see "What NOT to Use"). The Next build takes about 13 s cold, Playwright browsers come from the container, and caching `node_modules` would break the `npm ci` parity contract.

#### Smoke-job browser provisioning: container vs `playwright install`

Measured on CI run 50888317817 (merge of PR #174, 2026-12-21):

| Step | Container `v1.65.0-noble` (measured) | `npx playwright install --with-deps chromium` on bare `ubuntu-latest` (estimated) |
|------|------|------|
| Browser provisioning | **22–27 s** "Initialize containers" (pull + start, all three engines in the image) | apt system deps about 20–90 s, plus Chromium and headless-shell download of roughly 250 MB at about 15–30 s. `--only-shell` skips the full Chromium build but not apt |
| `npm ci` | 50–58 s | 50–71 s, the same |
| Variance | Low: no Ubuntu mirror involved | **High:** this repo once spent 55 of 60 minutes in `--with-deps` waiting on Ubuntu mirrors (run 42223932292, the comment in `ci.yml`) |
| Parity with heavy suite and baselines | Same image as the visual baselines and the full suite | A different OS image from the baselines and the heavy suite |
| Guard impact | None: the parity guard already pins the tag | Allowed (the guard permits `npx playwright install`), but it adds a second provisioning path |

**Verdict: keep the container.** It is at least as fast as installing on the runner, it is deterministic, and it keeps the smoke job, heavy suite and baselines on the same image. The official Playwright CI docs also say browser caching is "not recommended" because restoring takes about as long as downloading and OS deps can't be cached. HIGH

#### Projected slim CI cost

Projected from the measured steps:

| Job | Contents | Est. minutes |
|-----|----------|------|
| `changes` | unchanged classifier | 0.2 |
| `checks` (merge `lint-and-typecheck` + `unit-tests`) | `npm ci`, `npm ls`, lint + guards, type-check, Jest + ratchet, codecov | about 3.7 (npm ci 1.0 + ESLint and guards 1.5 + tsc 0.3 + Jest 1.0) |
| `smoke` (container, Chromium) | `npm ci`, `npm run build`, smoke specs (`--workers=2`, `--fail-on-flaky-tests`) | about 3–4 (init 0.4 + npm ci 1.0 + build 0.25 + tests about 1.5–2) |
| `security-audit` | prod gate + dev warning, no install | about 1.0–1.2 (the audit call alone measured 55 s) |
| `dependency-review` | PRs only | about 0.1 |
| `ci-ok` | unchanged verdict | 0.1 |
| **Total** | | **about 8.5–9.5 job-minutes; about 4–4.5 min wall** (changes, then max(checks, smoke), then ci-ok) |

Splitting `checks` back into two parallel jobs costs about 1 more job-minute (a second `npm ci`) and saves about 1 min of wall time. Both choices meet the targets; this is Tim's call. Fold the standalone `build` job into `smoke`, because the smoke job must build anyway: its `webServer` runs `npm run build && npm run start` whenever `CI` is set. Run `npm run build` as its own step so a build failure is named clearly, then start Playwright against that build. The config needs a small change for this: today `reuse` is forced off under `CI`, so add a switch such as `PW_PREBUILT=1` that makes `webServer.command` run `npm run start` only. Nothing reads the `nextjs-build` artifact, so drop the upload.

### Supporting Libraries (feature work: all existing, nothing to install)

| Library / API | Version | Purpose | When to Use |
|---------------|---------|---------|-------------|
| `simplify-js` (existing devDep, scripts only) | 1.2.4 | Simplify the border lines in the overview build | REGION-F5: same use as the contour simplification in `build-terrain.mjs` |
| Existing `overviewUv()` in `scripts/terrain/build-terrain.mjs` | n/a | Project WGS84 lon/lat to overview UV (equirectangular over 5–17° E, 43–49° N) | REGION-F5: borders use the same transform as the plate outlines and summits, so they line up by construction. **No proj4, d3-geo or topojson needed** |
| `schema-dts` (existing exact devDep, type-only) | 2.1.0 | Types for `license` and `acquireLicensePage` | SEO-F1: both properties exist on `CreativeWork` in the installed `schema.d.ts` (line 2201), so `ImageObject` and `ImageGallery` get them type-checked |
| React `<ViewTransition>` (React 19.3, existing) | 19.3 | Overview pin to local plate morph | REGION-F4: same pattern as `components/photos/region/FigureTransition.tsx` (`name` + `share="morph"` + `default="none"`), keyed per region. Also usable for the grid toggle crossfade (REGION-F2) |
| IntersectionObserver (existing in `RegionRail.tsx` / `lib/photos/region-rail.ts`) | platform | Which photo is current | REGION-F1: the sticky mini plate reads the rail's current photo instead of a second observer |
| CSS `position: sticky` + Tailwind v4 tokens | platform | Sticky mini plate, grid layout | REGION-F1, REGION-F2. No layout library |
| Native `<video muted loop playsinline>` (existing `DroneLoop.tsx` + `clip:derive` pipeline) | platform | Drone loops in the region sequence and clips in the lightbox | VIDEO-F2: CSP `default-src 'self'` already covers same-origin media, so no CSP change. The per-clip byte caps stay in the served-asset guard |
| `zod` (existing) | 4.6.7 | Check the `?photo=` slug on `/contact` against the photo registry | PHOTO-F1: prefill only from a known slug. Never echo free text from the URL, matching the no-echo policy behind the 404 handling |
| Next `searchParams` page prop (Promise in Next 16) / `router.replace` | 16.5 | URL state for grid toggle, tag filters and the contact prefill | REGION-F2, PHOTO-F3, PHOTO-F1. Follow the `/roadmap` filter pattern: state in the URL, `replace` so no history entries, empty combinations disabled |

### Development Tools (CI policy: config only)

| Tool | Purpose | Notes |
|------|---------|-------|
| Dependabot `cooldown` | Wait N days before proposing a new version | `default-days` plus per-semver days for npm; **`default-days` only** for github-actions. Version updates only; **security updates are never delayed**. Even unset, GitHub applies a 3-day default. HIGH |
| Dependabot `groups.applies-to` | `version-updates` (the default when absent) or `security-updates` | Lets security fixes be grouped separately from the monthly groups. HIGH |
| Dependabot `schedule.interval: monthly` | Runs on the **first day of each month** | `quarterly` and longer intervals are GHES-only, so `monthly` is the right setting on github.com. `cron` + `cronjob` also exists if a specific weekday is wanted. HIGH |
| `npm audit --omit=dev --audit-level=high --json` | Production-only gate | `--omit=dev` drops dev packages from the submitted payload, and `--audit-level` changes only the exit threshold, not the report. **Exit code 1 means both "findings at or above the level" and "the call failed"**, so parse the JSON instead of trusting the exit code. See the snippet below. HIGH, verified locally with npm 11.21.3 |

---

## Installation

```bash
# Nothing to install for v2.2.
# The one dependency change is the Playwright minor bump (tech debt), done in a
# single PR together with every container tag (parity guard):
node "C:/Program Files/nodejs/node_modules/npm/bin/npm-cli.js" install -D @playwright/test@^1.66.1   # bundled npm, not the global 11.6.1 shim
# then edit mcr.microsoft.com/playwright:v1.65.0-noble -> v1.66.1-noble in
# .github/workflows/ci.yml, the new full-suite workflow and visual-baselines.yml
```

Data input for REGION-F5 (fetched by a new `scripts/terrain/fetch-borders.mjs`, committed, sha256-pinned; not an npm dependency):

```
https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_10m_admin_0_boundary_lines_land.geojson
(2,284,669 B worldwide; pin the tag v5.1.2, not master)
```

---

## Concrete config patterns

### 1. `ci.yml`: concurrency, which must not break Deployment Checks

```yaml
concurrency:
  group: ci-${{ github.event.pull_request.number || github.ref }}
  # Cancel superseded runs on PRs and ci/** pushes, never on main: each merge
  # commit's own CI OK is what Vercel Deployment Checks wait for.
  cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}
```

Why this shape:
- `cancel-in-progress` accepts an expression over `github`, `inputs` and `vars` (workflow-syntax docs).
- `ci-ok` keeps `if: always()`, which guard rule 2 requires. `always()` jobs still run "even when canceled", so a superseded run reports a **red** `CI OK` on the old SHA and never a green one. That is harmless on a PR, because the head has moved. On `main` it would leave a merge commit undeployable, so main never cancels.
- Do **not** use `queue: max`: GitHub rejects it in combination with `cancel-in-progress: true`, and it is not needed here.
- No guard rule covers `concurrency`, so `check-ci-gate.mjs` needs no change for this block. Do add a selftest case asserting main is never cancelled.

### 2. `security-audit` job: tell "advisories found" apart from "audit call failed"

Measured locally with npm 11.21.3 (the runner's bundled npm):

| Situation | Exit code | `--json` body |
|-----------|-----------|---------------|
| Prod tree clean (today) | 0 | `.metadata.vulnerabilities` = all zero (164 prod deps) |
| Full tree with `--audit-level=high` (today: 5 high, 25 moderate, all dev) | **1** | `.metadata.vulnerabilities.high == 5` |
| Registry unreachable | **1** | `{"message": "request to …/advisories/bulk failed …", "error": {…}}` with **no `.metadata`** |

```bash
set -uo pipefail
audit() { npm audit --package-lock-only --json "$@" > "$RUNNER_TEMP/audit.json"; }
# Prod gate: one retry for a transient registry error, then a failed call fails CI OK.
audit --omit=dev || true
if ! jq -e '.metadata.vulnerabilities | type == "object"' "$RUNNER_TEMP/audit.json" >/dev/null; then
  sleep 20; audit --omit=dev || true
fi
if ! jq -e '.metadata.vulnerabilities | type == "object"' "$RUNNER_TEMP/audit.json" >/dev/null; then
  echo "::error::npm audit call failed: $(jq -r '.message // "no JSON report"' "$RUNNER_TEMP/audit.json" 2>/dev/null)"
  exit 1
fi
n=$(jq '.metadata.vulnerabilities | .high + .critical' "$RUNNER_TEMP/audit.json")
if [ "$n" -gt 0 ]; then echo "::error::$n high/critical advisories in production dependencies"; exit 1; fi
# Dev findings: warn only (a failed call here is also only a warning).
audit || true
d=$(jq '.metadata.vulnerabilities // {} | (.moderate // 0) + (.high // 0) + (.critical // 0)' "$RUNNER_TEMP/audit.json" 2>/dev/null || echo "?")
[ "$d" = "0" ] || echo "::warning::$d moderate+ advisories in dev dependencies (or the dev audit call failed)"
```

Today's step `[ $(npm audit --json | jq '…moderate + …high + …critical') -gt 0 ]` evaluates `null + null + null` when the call fails, and `[` fails inside the `if`, so the step stays green. That is the v2.1 debt item. The job needs no `npm ci`: audit reads `package-lock.json`, and `--package-lock-only` makes that explicit.

### 3. Heavy suite: a new dispatch-only workflow

Create `.github/workflows/full-suite.yml` (name it, for example, "Full suite"):

```yaml
name: Full suite
on:
  workflow_dispatch:
    inputs:
      engines:
        type: choice
        options: [all, chromium, firefox, webkit]
        default: all
      visual:
        type: boolean
        default: true
permissions:
  contents: read
concurrency:
  group: full-suite-${{ github.ref }}
  cancel-in-progress: false        # manual runs are deliberate; never cancel
jobs:
  e2e:
    name: E2E Tests                  # literal name (guard rule 18); never "CI OK" (rule 5)
    runs-on: ubuntu-latest
    timeout-minutes: 60
    strategy:
      fail-fast: false
      matrix:
        project: ${{ fromJSON(inputs.engines == 'all' && '["chromium","firefox","webkit"]' || format('["{0}"]', inputs.engines)) }}
    container: { image: mcr.microsoft.com/playwright:v1.66.1-noble, options: --ipc=host }
    # steps: the current e2e-tests steps, moved unchanged
  visual-regression:
    name: Visual Regression          # scripts/ci/check-visual-run.mjs looks up this job name
    if: inputs.visual
    # the current visual-regression job, moved unchanged
```

Integration points:
- **workflow_dispatch works only once the file exists on the default branch.** The Actions UI button and `gh workflow run` stay unavailable until `full-suite.yml` is merged to `main`. After that, `gh workflow run full-suite.yml --ref <branch>` runs it against any branch. Plan the slim-CI phase so that the PR adding `full-suite.yml` lands before the heavy jobs leave `ci.yml`, or in the same PR, with a heavy run proven on the PR branch through the `ci/**` push before the merge.
- `scripts/ci/check-visual-run.mjs` defaults `--workflow CI`. Change the default to the new workflow name and update `e2e/visual/README.md` and the ci-push memory notes that cite it.
- `visual-baselines.yml` stays as it is: it is already dispatch-only and is the only producer of PNGs.
- `check-ci-gate.mjs`: rule 10 and `ci-ok.jq`'s `IN(...)` list must shrink to the jobs that remain, and rule 3 (`needs` equals all job ids) follows automatically. Rules 5, 6, 7, 11 and 18 already scan every workflow, so `full-suite.yml` must have top-level `permissions`, literal names and no `CI OK`. The guard's "timeout on every job" rule targets `ci.yml` only; keep timeouts on the heavy jobs anyway.
- The heavy run reports check runs on the dispatched SHA but never `CI OK`, so it can never satisfy or block the ruleset. That matches "on demand".

### 4. `.github/dependabot.yml`: monthly, grouped, security immediate

```yaml
version: 2
updates:
  - package-ecosystem: npm
    directory: /
    schedule: { interval: monthly, time: "06:00", timezone: Europe/Zurich }
    cooldown:
      default-days: 7
      semver-major-days: 30
      semver-minor-days: 7
      semver-patch-days: 3
    open-pull-requests-limit: 5        # version updates only; security has its own fixed limit of 10
    versioning-strategy: increase
    commit-message: { prefix: "chore(deps)", prefix-development: "chore(deps-dev)", include: scope }
    labels: [dependencies, automated]
    assignees: [tlex-web]              # `reviewers` was removed by GitHub (Aug 2025): drop it; use CODEOWNERS if wanted
    groups:
      tailwind:                        # unchanged: both packages move together
        patterns: ["tailwindcss", "@tailwindcss/postcss"]
      development-dependencies:
        dependency-type: development
        update-types: [minor, patch]
        exclude-patterns: ["tailwindcss", "@tailwindcss/postcss", "@playwright/test"]
      production-dependencies:
        dependency-type: production
        update-types: [minor, patch]
        exclude-patterns: ["tailwindcss", "@tailwindcss/postcss"]
      production-security:             # immediate, as soon as an advisory lands
        applies-to: security-updates
        dependency-type: production
        patterns: ["*"]
      development-security:
        applies-to: security-updates
        dependency-type: development
        patterns: ["*"]
    ignore: # unchanged (next/react/react-dom/eslint/@eslint/js/typescript majors)
  - package-ecosystem: github-actions
    directory: /
    schedule: { interval: monthly, time: "06:00", timezone: Europe/Zurich }
    cooldown: { default-days: 7 }      # github-actions supports default-days only
    commit-message: { prefix: ci, include: scope }
    labels: [github-actions, automated]
    groups:
      actions:
        patterns: ["*"]
```

Why:
- Security fixes are split into production and development groups so a dev-only fix that breaks a test can never hold up the production fix that clears a red audit.
- **Do not use `multi-ecosystem-groups`.** It is GA since 2025-07, but it would fold npm and actions into one PR, and a broken action bump would then block every npm update. Two separate monthly PR streams are easier to bisect.
- Dependabot never updates `container: image:` tags in workflow files: the github-actions ecosystem handles `uses:` only, and the docker ecosystem doesn't scan workflows. A Playwright Dependabot PR therefore stays red until someone pushes a commit that moves the tags. Keep `@playwright/test` outside the groups, and expect to add that commit to Dependabot's branch by hand. Dependabot stops rebasing a branch once someone else commits to it, which is acceptable here.
- `cooldown` also lowers the supply-chain risk of compromised releases that get pulled within days. It never delays security PRs.

---

## REGION-F5 borders dataset

### Comparison

| Dataset | Licence | Attribution | Resolution in the Alps window (5–17° E, 43–49° N) | Fit |
|---------|---------|-------------|------|-----|
| **Natural Earth 1:10m `admin_0_boundary_lines_land` v5.1.2** | **Public domain** ("No permission is needed … crediting the authors is unnecessary") | Optional; suggested "Made with Natural Earth." | **Measured:** 27 line features, 2,979 vertices, median vertex spacing **1.43 km** (p90 3.75 km). The overview renders about 0.77 km per px at its 1200 px grid, so vertices are about 2 px apart | **Recommended.** Line geometry only, so no coastlines to remove. One consistent, edge-matched source for all 23 border pairs in the window (CH/IT/FR/AT/DE/SI/LI plus neighbours) |
| Eurostat GISCO countries (EuroGeographics), 1:1M–1:60M | **Non-commercial use only**; commercial use needs a EuroGeographics licence | "© EuroGeographics for the administrative boundaries" in the map legend **and** on the publication's introductory page | Better (1:1M) | **Reject.** A portfolio that invites licensing enquiries (SEO-F1 `acquireLicensePage`, PHOTO-F1) is arguably commercial, and the two-place notice clashes with the short sheet-margin credit model |
| EuroGeographics EuroGlobalMap 1:1M (Open Maps for Europe) | EuroGeographics open-data licence, described as "compatible with CC BY"; commercial use reported allowed | "© EuroGeographics" plus a link to the licence (short form allowed) | Better (1:1M, from national mapping agencies) | Fallback only, if the 1:10m lines look too coarse next to the contours. The licence text could not be fetched (mapsforeurope.org terms page empty, 2025 PDF 404): **verify before use**. MEDIUM-LOW |
| geoBoundaries gbOpen ADM0 | "Compatible with CC BY 4.0 or ODbL", **varies per country** and must be checked per record | "geoBoundaries" + link, prominently on the page | Varies by country source | Reject: mixed per-country licences, and per-country files aren't edge-matched, so borders would double or gap at seams |
| OSM-derived (e.g. OSM boundary extracts) | **ODbL**: a committed, clipped GeoJSON in a public repo is a derivative database, so share-alike applies | "© OpenStreetMap contributors" | Very high (far beyond what the overview can show) | Reject: share-alike obligations for the committed extract, and its precision is wasted at 0.77 km/px |
| swisstopo swissBOUNDARIES3D | Open (swisstopo terms, attribution) | swisstopo credit already exists | Survey-grade | Reject: covers only Swiss borders. The IT–AT, IT–FR, AT–DE, AT–SI and IT–SI lines would need a second source, with visible seams |

### Build-time processing (no new tooling)

1. `terrain:fetch:borders` (new `scripts/terrain/fetch-borders.mjs`, same shape as `fetch-overview.mjs`) downloads the pinned v5.1.2 GeoJSON. It keeps the features that touch the window plus a margin and writes `data/terrain/borders/source.json`, with URL, tag, sha256 and the licence statement, plus a small clipped GeoJSON. Commit both.
2. `build-terrain.mjs` reads the extract and **clips each segment to the window**. Use a proper segment clip, such as Liang–Barsky in about 30 lines, or keep one vertex beyond the edge and let the SVG viewBox clip it. Dropping outside vertices instead leaves lines that stop short of the frame. It then projects with the existing `overviewUv()`, simplifies with `simplify-js`, and writes the borders as a separate `<path>` group in the overview SVG. `terrain:build --check` re-derives it byte for byte, like every other output.
3. **Size, measured:** at 1 px tolerance and 1-decimal coordinates the border paths come to 1,254 points, 15,212 B raw and **4,425 B brotli**. The overview contours are 14,302 B brotli against `OVERVIEW_BUDGET.contoursBrotliMax` 30,000, so together they come to about 18.7 KB: inside budget with no budget change.
4. Design decision for the UI phase: the window includes the Monaco and San Marino microstate outlines and the Croatia, Hungary, Czechia and Slovakia lines near the edges. Filter them by `ADM0_A3_L`/`ADM0_A3_R`, or keep them. That is a ui-ux-pro-max and Tim decision, not a stack one.
5. Credit: optional under public domain, but follow the project convention. Add a short "Borders: Natural Earth" in the overview sheet margin and the full statement on `/sources`.

---

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| Playwright container for smoke | `npx playwright install --with-deps --only-shell chromium` on bare runner | Only if the container pull ever became slow (it measures 22–27 s). The `--only-shell` download is small, but the apt deps are the risky part |
| One `checks` job (lint + types + unit) | Keep two parallel jobs | When wall time matters more than about 1 job-minute: about 3 min instead of 4 |
| Fold `build` into `smoke` | Keep a separate `build` job | Never needed: `npm run build` takes about 13 s and smoke must build anyway |
| Separate `full-suite.yml` | `workflow_dispatch` inside `ci.yml` with `if: github.event_name == 'workflow_dispatch'` on heavy jobs | Rejected: Phase 19.1 D-02 removed manual starts from `ci.yml`, and dispatch-conditional jobs would need new `ci-ok.jq` skip rules |
| Natural Earth 1:10m | EuroGlobalMap 1:1M | If Tim judges the 10m line too coarse against the ridges at full overview size, and after checking the licence text |
| In-script clip + `overviewUv` + `simplify-js` | `mapshaper` 0.8.32 (MPL-2.0) as a one-off `npx` step | When source data arrives as Shapefile or needs topology (shared-arc) cleanup. Not the case with NE GeoJSON lines |
| Dependabot `cooldown` 7 days | No cooldown block (3-day default) | If monthly batches feel stale. Cooldown never affects security PRs |

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| `actions/cache` for `.next/cache` | Measured cold build: compile 4.0 s + TypeScript 5.7 s, about 13 s in total. A restore and save costs about the same, and on PRs it adds a cache-poisoning surface for little gain. Next 16.3+ writes a Turbopack build cache by default; if it is never restored, optionally set `experimental.turbopackFileSystemCacheForBuild: false` to skip the write | Nothing. Ignore the "No build cache found" warning |
| Caching Playwright browsers (`~/.cache/ms-playwright`) | Playwright docs: restore time is about the same as download, and OS deps can't be cached. The container already has them | Container image |
| Caching `node_modules` / skipping `npm ci` | Breaks the GUARD-01 parity contract (`npm ci` everywhere), and the gain is under 1 min | `setup-node` `cache: 'npm'` (already in use) |
| `cancel-in-progress: true` unconditionally | Cancels a `main` merge commit's run: `CI OK` turns red through `always()`, and that commit never passes Deployment Checks | Expression: never cancel on `refs/heads/main` |
| `npm audit` exit code alone | Exit 1 means both "findings" and "registry failed" (measured) | Parse `--json`: `.metadata` missing means the call failed |
| `audit-ci`, `better-npm-audit`, `npm-audit-resolver` | New devDeps for something 15 lines of `jq` already do | The inline script above |
| Dependabot `reviewers` key | Removed by GitHub (changelog 2025-08-08) | `assignees` (kept) or a `CODEOWNERS` file |
| `multi-ecosystem-groups` | One combined PR, so one breaking action bump blocks npm updates | Per-ecosystem groups |
| `topojson-server`/`topojson-client` (last release 2019), `world-atlas` (2019), `d3-geo` | Not needed: the projection is a two-line equirectangular map that already exists (`overviewUv`), and simplification is already a devDep | Existing build code |
| GISCO / EuroGeographics GISCO countries | Non-commercial only, with a two-place notice | Natural Earth |
| OSM boundary extracts | ODbL share-alike on the committed derivative | Natural Earth |
| IPTC/XMP rights metadata embedded in image files (Web Statement of Rights) | Derivatives are deliberately metadata-free (served-image guard, privacy). Google uses JSON-LD when both exist | JSON-LD `license` + `acquireLicensePage` only |
| Carousel or lightbox libraries (Embla, Swiper, PhotoSwipe, yet-another-react-lightbox) for the thumbnail index or grid | Bundle cost against a client-JS cap that is 9 B from the limit, and they duplicate the in-house lightbox, focus trap and replaceState stepping | Buttons + `scrollIntoView({ block: 'nearest', inline: 'center' })`, existing derivatives at the smallest width, `loading="lazy"` |
| Filter or state libraries (nuqs, zustand) for tag filters and the grid toggle | The `/roadmap` URL-filter pattern already exists and is tested | `searchParams` + `router.replace` |
| Reusing `?view=` as the grid-toggle param | `/photos?view=grid` is a live 308 to Zermatt (proxy, D-03), so reusing the word for a different meaning confuses tests and links | A distinct key, e.g. `?layout=grid` on region pages |

## Stack Patterns by Variant

**If a Dependabot PR bumps `@playwright/test`:**
- Push one commit to its branch moving all `mcr.microsoft.com/playwright:vX.Y.Z-noble` tags, then dispatch the full suite on that branch before merging.
- Reason: slim CI exercises only Chromium. Firefox and WebKit regressions surface only in the heavy suite, and the upgrade policy already says to run it "before upgrades".

**If the prod audit fails on a fresh advisory with no fix available:**
- Don't weaken the gate globally. Add a documented, time-boxed `overrides` pin, or accept the risk with Tim's explicit OK in a ledger row.
- Reason: Tim chose "fail CI OK on prod high/critical". Production currently has 0 advisories across 164 prod deps.

**If `dependency-review` should mirror the audit policy:**
- Set `fail-on-severity: high` and make `fail-on-scopes: runtime` explicit. Today it is `moderate` with the default runtime scope.
- Reason: one severity threshold for "new runtime dep on a PR" and "existing prod dep on every run". This is Tim's call, since keeping `moderate` on newly introduced deps is also defensible.

**If smoke runtime creeps past about 3 min:**
- Pass `--workers=2` on the CLI (public-repo `ubuntu-latest` runners have 4 vCPU), and keep the smoke spec list explicit in its own project (`testMatch: /smoke\/.*\.spec\.ts$/`) rather than `--grep @smoke` across all specs.
- Reason: an explicit project can't grow silently when someone tags a slow test.

## Version Compatibility

| Package A | Compatible With | Notes |
|-----------|-----------------|-------|
| `@playwright/test@1.66.1` | `mcr.microsoft.com/playwright:v1.66.1-noble` (exists) | Ships Chromium 160, **Firefox 162** (Firefox 159 hit the crash behind `@firefox-43967`; the issue was closed 2026-11-09 with "fixed in the next FF roll". After the bump, remove the tag and the `FIREFOX_ONLY_TAGS` entry, verified by a full-suite run) and WebKit 27.2. **Breaking:** aria snapshots now include `[required]` for required controls, and `<option>` names use `label`. Check the contact form and any `toMatchAriaSnapshot` before merging. Cookie default path changed (`/api/login` gives path `/api`) |
| `@axe-core/playwright@4.14.1` | `@playwright/test` 1.65 and 1.66 | No change needed |
| `actions/setup-node@v7` | Node 24.24.0 / npm 11.21.3 on runners | Local machines must use the bundled npm-cli.js (the global npm 11.6.1 shadow rewrites lockfile metadata) |
| `actions/checkout@v7`, `actions/upload-artifact@v7` | Container jobs (Playwright noble image) | Already proven in `ci.yml` |
| Natural Earth v5.1.2 (2022-05, last release) | `overviewUv` (WGS84 lon/lat) | NE is WGS84, so no datum work. The 2022 release date doesn't matter for these borders |
| `schema-dts@2.1.0` | `license` / `acquireLicensePage` on `ImageObject` | Present. Existing tests and comments that assert "no license" (`lib/json-ld/content.ts`, `lib/json-ld/site.ts`, `lib/__tests__/json-ld.test.ts`) must be **rewritten, not deleted** (test-count ratchet) |
| Google image metadata | `license` (page describing terms) + `acquireLicensePage` (how to license) | The licensable badge requires `license`. Google's examples use different URLs for the two. Recommended: `license` points to the new image-rights page, and `acquireLicensePage` points to `/contact` (with the photo prefill from PHOTO-F1) or an anchor on the rights page |

## Sources

- GitHub releases API, queried 2026-12-26: actions/checkout v7.0.1, setup-node v7.2.0, cache v6.1.0, upload-artifact v7.0.2, download-artifact v8.0.2, dependency-review-action v5.0.1, codecov-action v7.2.0. HIGH
- https://github.com/actions/checkout/releases, https://github.com/actions/setup-node/releases, https://github.com/actions/cache/releases: v7/v7/v6 change notes. HIGH
- https://playwright.dev/docs/ci: container image `v1.66.0-noble` example, "Caching browser binaries is not recommended". HIGH
- https://playwright.dev/docs/browsers: `--only-shell`, `--no-shell`, `install --with-deps chromium`. HIGH
- https://github.com/microsoft/playwright/releases/tag/v1.66.0: browser versions, breaking changes. HIGH
- https://github.com/microsoft/playwright/issues/43967: closed 2026-11-09, "Should be fixed in the next FF roll". MEDIUM (fix not confirmed by release notes)
- npm registry, queried 2026-12-26: @playwright/test 1.66.1 (2026-12-17), @axe-core/playwright 4.14.1, mapshaper 0.8.32 (MPL-2.0), topojson-* 2019, d3-geo 3.1.2, schema-dts 2.1.0. MCR tag list: `v1.66.1-noble` present. Node dist index: v24.24.0 bundles npm 11.21.3. HIGH
- https://docs.github.com/en/code-security/dependabot/working-with-dependabot/dependabot-options-reference: cooldown (version updates only, 3-day default, github-actions `default-days` only), `applies-to`, monthly on the first day, security PR limit fixed at 10, `target-branch` not applied to security updates. HIGH
- https://github.blog/changelog/2025-08-08-dependabot-reviewers-configuration-option-is-replaced-by-code-owners: `reviewers` removed. HIGH
- https://github.blog/changelog/2025-07-01-single-pull-request-for-dependabot-multi-ecosystem-support/: multi-ecosystem groups GA. HIGH
- https://docs.github.com/en/code-security/dependabot/dependabot-security-updates/customizing-dependabot-security-prs: `groups` with `applies-to: security-updates`. HIGH
- Dependabot ecosystem docs (keeping-your-actions-up-to-date; supported ecosystems): no `container:` image updates in workflows. MEDIUM (absence of support, not an explicit statement)
- https://docs.npmjs.com/cli/v11/commands/npm-audit: exit codes, `--audit-level` threshold only, `--omit` payload filtering, bulk to quick fallback. Exit codes and JSON shapes **verified locally** (npm 11.21.3, unreachable registry: exit 1, `{message, error}`, no `metadata`). HIGH
- https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax: `concurrency` (expression in `cancel-in-progress`, `queue` single/max, incompatible with cancel), dispatch input types (max 25). HIGH
- https://docs.github.com/en/actions/reference/workflows-and-actions/expressions: `always()` "even when canceled". HIGH
- https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows: workflow_dispatch needs the file on the default branch; Dependabot PRs get a read-only token and no secrets. HIGH
- https://github.com/actions/dependency-review-action: v5 options, `fail-on-scopes` default `runtime`. HIGH
- `node_modules/next/dist/docs/app/guides/ci-build-caching.md` and `.../turbopackFileSystemCache.md` (Next 16.5.1 local docs): `.next/cache`, build FS cache default-on since 16.3. HIGH
- CI run 50888317817 step timings via `gh api` (container init 22–27 s, npm ci 50–71 s, npm audit 55 s, build 13 s cold with "No build cache found"). HIGH
- https://www.naturalearthdata.com/about/terms-of-use/: public domain, credit optional. HIGH. Extract measured from `ne_10m_admin_0_boundary_lines_land.geojson` (27 features, 2,979 vertices, 4,425 B brotli after simplification). HIGH
- https://ec.europa.eu/eurostat/web/gisco/geodata/administrative-units: GISCO non-commercial only, "© EuroGeographics for the administrative boundaries". HIGH
- https://www.geoboundaries.org/: gbOpen licences per country, "compatible with CC-BY 4.0 or ODbL". HIGH
- EuroGlobalMap open-data licence: secondary sources only (EEA catalogue record, 2014 OSM-talk announcement, EuroGeographics deliverable listing); primary licence text not retrievable. LOW-MEDIUM
- https://developers.google.com/search/docs/appearance/structured-data/image-license-metadata: `license` / `acquireLicensePage` semantics, licensable badge needs `license`. HIGH

---
*Stack research for: v2.2 Survey Refinements (slim CI, CI policy, site-only photo features, tech debt)*
*Researched: 2026-12-26*
