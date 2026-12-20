# Roadmap: Portfolio App

## Milestones

- ✅ **v1.0 Stabilization & Visual Identity** — Phases 1-6 (shipped 2026-03-12)
- ✅ **v2.0 Topographic Identity** — Phases 7-12 (shipped 2026-11-05)
- 🚧 **v2.1 Survey Expansion** — Phases 13-19 (in progress)

## Phases

<details>
<summary>✅ v1.0 Stabilization & Visual Identity (Phases 1-6) — SHIPPED 2026-03-12</summary>

- [x] Phase 1: Dependency Resolution & Code Quality (3/3 plans) — completed 2026-02-16
- [x] Phase 2: Security & Reliability Hardening (6/6 plans) — completed 2026-02-17
- [x] Phase 3: Design Foundation (3/3 plans) — completed 2026-02-17
- [x] Phase 4: Design Components (6/6 plans) — completed 2026-02-17
- [x] Phase 5: Performance & Accessibility Polish (5/5 plans) — completed 2026-03-11
- [x] Phase 6: Integration Wiring Fixes (1/1 plan) — completed 2026-03-12

</details>

<details>
<summary>✅ v2.0 Topographic Identity (Phases 7-12) — SHIPPED 2026-11-05</summary>

- [x] Phase 7: Foundation & Guardrails (27/27 plans) — completed 2026-10-24
- [x] Phase 8: Data & Terrain Pipeline (13/13 plans) — completed 2026-10-24
- [x] Phase 9: Home Ascent (22/22 plans) — completed 2026-10-25
- [x] Phase 10: Photography (13/13 plans) — completed 2026-10-26
- [x] Phase 11: Engineering & Roadmap (19/19 plans) — completed 2026-11-02
- [x] Phase 12: Contact, Edge Pages, Cleanup & Verification (34/34 plans) — completed 2026-11-05

Full details: [milestones/v2.0-ROADMAP.md](milestones/v2.0-ROADMAP.md)

</details>

### 🚧 v2.1 Survey Expansion (In Progress)

**Milestone Goal:** Grow the topographic survey from one mountain to photo series from regions across the Alps, shown immersively without losing the survey identity, and close the v2.0 debt.

**Rules for every v2.1 phase:**
- **Design process:** All UI/UX work (UI-SPECs, components, styling, layout, interaction, accessibility) uses the `ui-ux-pro-max` skill (PROJECT.md constraint). A phase marked `UI-SPEC: Required` runs `/gsd-ui-phase` (with ui-ux-pro-max) before `/gsd-plan-phase`.
- **Visual baselines:** Each pixel-changing phase declares its PNG set per cause in its plans, and each cause is re-baselined once. Baselines come only from the CI `workflow_dispatch` container, and only Tim commits PNGs. Phase 15 changes no pixels at all.
- **Tests:** Tests are rewritten, never deleted (GUARD-03 ratchet). The palette, contrast, identity and served-image guards apply to all new code.
- **Settings:** Rulesets, Vercel settings and environment variables are applied by Tim, never by an agent. Criteria that depend on them say "verified".
- **Fixed decisions (2026-11-12):** Home stays the Matterhorn ascent with its four waypoints. Photo URLs stay `/photos/<slug>` with no redirects; region pages get their own non-colliding path. Launch regions sit inside the swissALTIRegio footprint (no second elevation source; proj4 only if the measured `lib/geo.ts` error requires it), and Copernicus GLO-90 feeds only the Alps overview. JSON-LD carries no `license`.

**Execution order:** 13 → 14 → 15 → 16 → 17 → 18 → 19, one at a time. Phase 13 goes first because the refactors after it must land behind required checks, and Playwright 1.65 must be re-baselined before any intended pixel change. Phase 14 depends only on Phase 13; it runs before Phase 15 so the pixel-neutral gate is measured against the post-fix baselines, and before Phase 18 so the LBOX-08 regression test exists before the lightbox is rewritten. Phases 15 to 19 are a strict chain: the neutral refactor before new content, content before routes, routes before layout, and the region page before its video.

- [x] **Phase 13: Repo Safety & Test Debt** - Required checks on `main`, a verified fail-closed rate limiter, Playwright 1.65 re-baselined alone, a wider audit gate, the G5/G6 tests, ledger triage and dead-code removal (completed 2026-11-14)
- [x] **Phase 14: UI Fixes & Terminal Controls** - The carried v2.0 bugs in the mobile menu, Home at 375 px, the rail labels and lightbox focus fixed, plus terminal step buttons and a transcript (completed 2026-11-14)
- [x] **Phase 15: Region & Plate Data Model** - An explicit Home waypoint list, a region and country on every photo, an N-plate terrain build, a telemetry ban and one photo URL helper, with no visible change (completed 2026-11-15)
- [x] **Phase 16: New Regions & Alps Overview Data** - Coarse-location overrides, new Zermatt photos, Ortler and Saalfelden (BEV) with their plates, and a Copernicus GLO-90 overview map (completed 2026-11-23)
- [x] **Phase 17: Region Routes, SEO & Structured Data** - Region pages on their own path, the photo URL contract held, region metadata, JSON-LD and the saved-pages catalog (completed 2026-11-24)
- [x] **Phase 18: Immersive Survey Layout** - The Alps overview on `/photos`, immersive region pages with map collar and altimeter rail, a region-scoped lightbox, Share, LV95 and data credits (completed 2026-11-26)
- [x] **Phase 19: Drone Loops** - One silent, same-origin drone loop near a region page header, within a measured byte budget (completed 2026-12-19)
- [x] **Phase 19.1: Close gap: GUARD-08 — remove the skip relay** (completed 2026-12-20)

## Phase Details

### Phase 13: Repo Safety & Test Debt

**Goal**: A red pull request can no longer reach `main` or production, the contact form's rate limiter is proven live, and the test nets cover every page and the photo build scripts before the v2.1 refactors land.
**Depends on**: Nothing (first v2.1 phase; builds on the shipped v2.0 codebase)
**Requirements**: GUARD-07, GUARD-08, GUARD-09, DEPS-06, VERIFY-05, VERIFY-06, VERIFY-07, CLEAN-01
**Success Criteria** (what must be TRUE):
  1. A deliberately red test PR cannot merge into `main`: one aggregate required check depends on every CI job, and the `main` ruleset that requires it is verified with `gh api` after Tim applies it. A PR whose head commit says `[ci skip]`, or that touches only path-filtered files, still gets a final result on that check instead of staying pending, and no unchecked commit reaches production.
  2. Tim has confirmed the expected Upstash variables in Vercel production, the sixth rapid honeypot submission to the live form gets a 429, and in production an unconfigured or unreachable limiter refuses submissions instead of allowing every request (unit-tested).
  3. Playwright 1.65 and its container image tag land in one commit that is re-baselined on its own, before any intended visual change, and Dependabot PR #140 is closed by it.
  4. The production audit gate runs `/projects/coin-flip` and every photo slug (each page template in all three engines, each slug at least once in Chromium) and takes its routes from the site's data, so a new photo or region page cannot ship outside it. A wrong capture-time offset fails the photo data build (G5), and an invalid source leaves existing derivatives in place with exit code 1 (G6).
  5. Every open review-ledger row from Phases 7, 9, 10 and 12 is fixed, accepted with a recorded reason, or turned into a requirement, and `TILT_CONFIG`, the test-only `cssDuration` and `cssEase`, the unused `next.config` images block, the service-worker `/_next/image` branch, the commented CI steps and the vercel.com `dns-prefetch` are gone with no visual diff.
**Plans**: 22/22 plans complete in 12 waves

Plans:
**Wave 1**
- [x] 13-01-PLAN.md — `CI OK` aggregate job, `scripts/ci/ci-ok.jq` and the `check-ci-gate` guard (phase tracer, GUARD-07)
- [x] 13-02-PLAN.md — Rate limiter fails closed in production; both Upstash name pairs; route 503 (GUARD-09)
- [x] 13-03-PLAN.md — Audit gate routes from the sitemap; coin-flip and every photo slug; template coverage test (VERIFY-05)
- [x] 13-04-PLAN.md — CLEAN-01 removals in app, config, service worker and motion helpers
- [x] 13-05-PLAN.md — Tim's production facts (Upstash names, VERCEL_ENV, Deployment Checks) and the daily Upstash keep-alive
- [x] 13-06-PLAN.md — Ledger triage of the 44 open rows and Tim's single approval (VERIFY-07)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 13-07-PLAN.md — Docs-only fast path inside `CI OK`, `workflow_dispatch`, path-filter ban; commented CI steps removed
- [x] 13-08-PLAN.md — Ledger fixes: Phase 7 and 9 docs, naming and test rows
- [x] 13-09-PLAN.md — Ledger fixes: Phase 10 photo-component rows

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 13-10-PLAN.md — `[ci skip]` relay mirror on `pull_request_target` (D-06 option A) with guard rules (GUARD-08)
- [x] 13-11-PLAN.md — Ledger fixes: contact and service-worker rows, Tim's owner calls

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 13-12-PLAN.md — G5/G6 photo-script characterization tests via `--root` (VERIFY-06)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 13-13-PLAN.md — Ledger fixes: contrast and palette guard rows

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 13-14-PLAN.md — Ledger fixes: same-classnames, snapshot-commit and parity guard rows; catch-all for rows Tim moves into fix-now

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 13-15-PLAN.md — Mid-phase PR to `main` (D-05) with green `CI OK` and zero-pixel-diff proof

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 13-16-PLAN.md — Tim merges; Tim applies the `main` ruleset, deletes 10401314, sets Deployment Checks; API verification

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 13-17-PLAN.md — Limiter live: production deployment, first keep-alive run, the 429 probe (GUARD-09)
- [x] 13-18-PLAN.md — Playwright 1.65 and container tag in one commit after Tim's package check (DEPS-06)
- [x] 13-19-PLAN.md — D-10 live proofs (red, docs-only, `[ci skip]`) and the relay decision

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 13-20-PLAN.md — Playwright 1.65 three-engine CI and the re-baseline alone; Tim commits PNGs; #140

**Wave 11** *(blocked on Wave 10 completion)*
- [x] 13-21-PLAN.md — D-06 fallback B or C if 13-19 chose it (otherwise a recorded no-op)

**Wave 12** *(blocked on Wave 11 completion)*
- [x] 13-22-PLAN.md — Ledger write-back (D-19), hand-overs to later phases, PROJECT.md Key Decisions
**Research**: Not needed (known GitHub ruleset and aggregate-check pattern). Before Tim applies anything, confirm each identifier in its UI or CLI: Vercel Deployment Checks on Hobby, the GitHub Actions integration id, the admin role id, and the production Upstash variable names (`vercel env ls production`; the Marketplace may inject `KV_*` instead of `UPSTASH_*`).
**UI hint**: no
**UI-SPEC**: Not needed. No UI change; the only pixel change is the Playwright 1.65 re-baseline.
**Inputs from Tim**: Review and apply the `main` ruleset and any Vercel setting (the agent prepares the JSON, Tim applies it); decide whether the inert `automated-actions` ruleset is removed or replaced; confirm the production Upstash variables; run or approve the live 429 probe (it locks the probing IP out for up to an hour); commit the Playwright 1.65 PNGs; decide the ledger rows that need an owner call.
**Scope notes**:
  - Already done after the v2.0 close and not part of this phase: the axe 4.14 upgrade with the `label-content-name-mismatch` fixes (`0b1a467`, `42f4bb4`), and the hanging browser install (E2E runs in the Playwright image since quick task 261106-mzc).
  - VERIFY-06 must land before Phase 15 refactors the photo scripts.
  - Ledger rows that turn into UI fixes are scheduled into Phase 14. Any other new requirement gets an ID in REQUIREMENTS.md and a phase.

### Phase 14: UI Fixes & Terminal Controls

**Goal**: The UI bugs carried from v2.0 are gone for keyboard, touch and narrow-screen visitors, and the terminal demo can be stepped through and read without motion.
**Depends on**: Phase 13 (the Playwright 1.65 re-baseline lands first, and the fixes merge through the required check)
**Requirements**: SHELL-07, SHELL-08, HOME-09, HOME-10, LBOX-08, ENG-06
**Success Criteria** (what must be TRUE):
  1. On a phone, tapping the current page's link in the mobile menu closes the menu, and every focus ring in the menu is fully visible at 375 px.
  2. Home has no horizontal overflow at 375 px, fixed at the element that overflowed rather than by hiding overflow on `body` or `main`.
  3. Every altimeter rail tick label keeps at least 4.5:1 contrast over the live canvas and over the poster at every breakpoint, and the rail scrim covers the full label run.
  4. After stepping in the lightbox and closing it with Escape, focus returns to the current photo's visible trigger and never lands off-screen, and a regression test holds this before Phase 18 rewrites the lightbox.
  5. The terminal demo has previous and next step buttons and a static transcript in a disclosure that is open by default under reduced motion.
**Plans**: 8/8 plans complete in 8 waves (serial: every plan runs the production e2e server on port 3000)

Plans:
**Wave 1**
- [x] 14-01-PLAN.md — Mobile menu: current-page tap closes the panel (D-16, D-23) and the inset focus ring, with the new menu baseline test (SHELL-07, SHELL-08)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 14-02-PLAN.md — Rail scrim stops deepened at the same width, B8 matrix and geometric gate; Home 375 px guard in four modes at every stop (HOME-10, HOME-09)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 14-03-PLAN.md — Lightbox focus on close: `revealTrigger` after the history restoration, and the D-11 regression matrix (LBOX-08)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 14-04-PLAN.md — Hidden-callout Escape: hiding labels collapses the callout, and a hidden callout never takes Escape (D-12, D-22; ledger 10 IN-01)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 14-05-PLAN.md — Terminal Previous and Next, sticky Pause on step and dot, end stops (ENG-06)

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 14-06-PLAN.md — Terminal transcript disclosure, open after hydration under reduced motion, Pause on open; box baseline wait (ENG-06)

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 14-07-PLAN.md — Ledger write-back (rows #6 and #30) and the full local gate with the declared PNG list

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 14-08-PLAN.md — With Tim's approval: CI on ci/14-08 (WebKit contingency), one visual re-baseline, Tim commits the PNGs
**UI hint**: yes
**UI-SPEC**: Required, short: the terminal step buttons and transcript disclosure, the rail scrim and the menu focus-ring treatment.
**Research**: Not needed (small, well-understood fixes). Diagnose the Escape-focus root cause before fixing it; it was not diagnosed at 12-UAT.
**Baselines**: One declared PNG set per cause (mobile menu, Home at 375 px, rail scrim, case-study terminal); Tim commits the PNGs.
**Inputs from Tim**: UI-SPEC approval, the keyboard-focus check he made at 12-UAT test 3, and the PNG commits.
**Scope notes** (hand-overs from the Phase 13 ledger triage, 13-LEDGER-TRIAGE.md):
  - 07 WR-06 (choosing the current page in the mobile menu leaves the panel open) is SHELL-07 itself: `components/site/SiteNav.tsx` closes the panel only on a pathname change, and the panel links have no `onClick` (13-LEDGER-TRIAGE.md #6).
  - 10 IN-01 (a hidden callout silently takes the first Escape when labels are hidden on the gutter tier): decide the Escape order with the LBOX-08 Escape-focus work; `PhotoViewer.tsx` keeps `expandedId` set when labels hide (13-LEDGER-TRIAGE.md #30).
  - Fallback for the Deployment Checks live proof (13-16): if the Phase 13 close merge did not show its production deployment held until `CI OK` concluded, the first Phase 14 merge to `main` records that proof (see `deferred-items.md` in the Phase 13 folder).

### Phase 15: Region & Plate Data Model

**Goal**: The data, the terrain build and the photo links are ready for many regions while the site looks and builds exactly as before: Home reads its own waypoint list, every photo has a region and a country, the terrain build handles many plates, and drone telemetry can be neither committed nor served.
**Depends on**: Phase 13 (the G5/G6 tests guard the photo scripts before they change); runs after Phase 14
**Requirements**: DATA-09, DATA-10, DATA-11, DATA-15, GUARD-10
**Success Criteria** (what must be TRUE):
  1. Home reads an explicit list of its four Matterhorn waypoints: a test that adds a photo outside that list, or in another region, leaves the ascent, the 1,617 m rail start and the footer ticks unchanged.
  2. Every photo record names its region (Zermatt for every current photo) and its country in typed, committed data, and CI fails when that data is missing or stale.
  3. The terrain build reads a plate registry and builds every listed plate in one run. With only the Matterhorn plate it reproduces today's hashed files byte for byte, `terrain:build --check` stays green, and a fixture second plate gets its own prefixed files without touching the Matterhorn ones.
  4. The served-asset guard fails on `.SRT`, `.LRF`, GPX and KML files and on MP4s carrying GPS or telemetry tracks anywhere in the repo or the site, proven by selftest fixtures.
  5. The phase lands with zero visual-baseline changes, and a test shows that every link to a photo comes from one URL helper (still `/photos/<slug>`).
  6. `npm run type-check` also type-checks the Jest tests, e2e specs and Playwright configs, with zero errors (GUARD-10; the 13-06 measurement found 5482 errors in 103 files as-is and 69 in 21 files with the Jest globals declared), using `@types/jest` only after Tim vets it, or `@jest/globals` imports.
**Plans**: 16/16 plans complete in 16 waves (serial: one checkout, a shared `selftest.mjs` and `package.json`, and the production e2e server on port 3000)

Plans:
**Wave 1**
- [x] 15-01-PLAN.md — GUARD-10 part 1: phase-base client JS total, `@jest/globals` globals d.ts with a canary, `tsconfig.jest.json` and `tsconfig.e2e.json`, e2e in `type-check`, first 50 Jest-scope errors fixed

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 15-02-PLAN.md — GUARD-10 part 2: spy, matchMedia, it.each and mock-arity errors fixed (40 more; 9 left)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 15-03-PLAN.md — GUARD-10 part 3 and D-27: `test-count.mjs --scan-only` in `lint`, the last 9 errors fixed, three-config `type-check` at zero

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 15-04-PLAN.md — DATA-11 part 1: plate registry, plate-looping builder with `--root`, `plates.ts`, D-15 pin, `plates.test.ts`

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 15-05-PLAN.md — DATA-11 part 2: prefix-aware union sweep, anchored lookups, per-plate budget, synthetic fixture plate in selftest

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 15-06-PLAN.md — DATA-10 part 1: `photo-map.json` and `regions.json`, region and country in the generated photos, per-plate sampling, G5 cases

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 15-07-PLAN.md — DATA-10 part 2: map-driven `photos:exif` with `--root` and selftest cases

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 15-08-PLAN.md — DATA-09 part 1: explicit Home waypoint list, rail start over it, footer ticks (client-light `homePhotos`) and trail sign on it, success-criterion-1 and strict-list tests

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 15-09-PLAN.md — DATA-09 part 2: generated rail start removed, Home-surface tests on the Home list, Home e2e in two engines

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 15-10-PLAN.md — One photo URL helper (`photoHref`), slim proxy slug list, every call site switched, source-scan test

**Wave 11** *(blocked on Wave 10 completion)*
- [x] 15-11-PLAN.md — `ContourField(plate, lod)`, `SheetBand`/`SheetLegend` extracted with zero diff, light table as the Zermatt series, client JS checked against the phase base

**Wave 12** *(blocked on Wave 11 completion)*
- [x] 15-12-PLAN.md — DATA-15: telemetry rule, repo scan over untracked files and all of `public/`, `.gitignore` block, synthetic MP4 track fixtures, README 47 pairs

**Wave 13** *(blocked on Wave 12 completion)*
- [x] 15-13-PLAN.md — Phase 13 IN-01..03: ci-gate rules 17 and 18 with selftest cases, honest SafeCanvas comment

**Wave 14** *(blocked on Wave 13 completion)*
- [x] 15-14-PLAN.md — Phase 14 IN-01..03, IN-05, IN-06: unit-independent reveal, `closeOnCurrentLink`, derived terminal waits, Firefox Back row

**Wave 15** *(blocked on Wave 14 completion)*
- [x] 15-15-PLAN.md — Named photo fixtures (`viewBySlug`) for every identity lookup in the photo tests

**Wave 16** *(blocked on Wave 15 completion)*
- [x] 15-16-PLAN.md — D-29 write-backs, full local gate with per-commit snapshot checks and the client JS budget, `ci/15-16` push under D-31 with Visual Regression unchanged
**Research**: Not needed; the work follows in-repo patterns. Plan with explicit acceptance gates: every visual baseline unchanged, `data:check` green, and the Matterhorn terrain hashes equal to today's.
**UI hint**: no
**UI-SPEC**: Not needed. Nothing visible changes; extracting the footer's sheet margin into a shared component must be zero-diff.
**Scope notes**:
  - Groundwork for later phases: `photoHref` and `regionHref` in place of the hand-built photo URLs; a slim route list the proxy can import instead of the view-model; a view-model split into Home waypoints, region series and photo views; region and plate registries as JSON so the `.mjs` generators can read them; `SheetMargin` extracted from `SiteFooter`; `ContourField(plate)`; named test fixtures instead of index lookups; a closed sidecar schema and an explicit photo id map.
  - One builder run owns every plate (a per-plate run would delete the others' files), and asset names stay flat and prefixed, so the existing regexes, cache rules and service-worker precache keep working.
  - From here on the v2.0 light table shows the Zermatt series only, so Phase 16's new regions never land on the Matterhorn map.
  - 07 IN-08 (tests and e2e specs excluded from `type-check`) is GUARD-10 (13-LEDGER-TRIAGE.md #14). The `@types/jest` package is not approved: Tim vets it first, or the plan uses `@jest/globals` imports (13-06).
  - Suggestion from 13-20, Tim's call: `npm run lint` does not run GUARD-03 (`guard:tests`), so a `.fixme(`/`.skip(`/`.only(` under `e2e/` passes every local gate and fails only in CI. While GUARD-10 reworks `type-check`, consider a `guard:tests:local` script, a pre-push step, or running the guard's focus/skip scan inside `lint`, without weakening GUARD-03.
  - When the served-asset guard rules are documented in `scripts/README.md`, correct its contrast paragraph (line 78 at 13-22): it says 36 pairs, but `check-contrast.mjs` measures 47 (Phase 11 added the `ink-inverse`/`ink` pair and 10 trail pairs; found by 13-13).
  - Deferred here from the Phase 13 code review (Tim, 2026-11-13; 13-REVIEW.md, recorded `deferred` in 13-REVIEW-DISPOSITION.md): IN-01, `components/SafeCanvas.tsx`'s `[SafeCanvas]` log duplicates Next's own caught-error log, and the no-WebGL fallback is not silent (reword the comment or drop the extra log); IN-02, `check-ci-gate.mjs` rules 11 and 12 inspect only `run:` blocks, so also fail on `${{` in a `with:` value of any non-checkout `uses:` step in the relay; IN-03, rule 5 finds a second `CI OK` only by literal substring, so also flag a job `name:` outside `ci.yml` that holds `${{` and is not the relay shape.

### Phase 16: New Regions & Alps Overview Data

**Goal**: Tim's new photographs and regions, and an Alps-wide overview map, become committed, privacy-safe, build-time data, with every region plate and the overview built from their sources.
**Depends on**: Phase 15
**Requirements**: DATA-12, DATA-13, DATA-14
**Success Criteria** (what must be TRUE):
  1. Before any new original is ingested, a photo or clip can carry a coarser location than the 4-decimal default (for example near a home or a drone take-off point), and every place that shows a position marks it as coarse or approximate.
  2. More Zermatt photos and two new regions, Ortler (Italy, inside the swissALTIRegio footprint) and Saalfelden (Austria, outside it), are in the committed photo data with EXIF facts, DEM heights and metadata-free hashed derivatives from the existing pipeline. The served-image guard and `data:check` pass, and each region's footprint check is recorded (amended 2026-11-15, 16-CONTEXT D-06 to D-09).
  3. Each new region has its own local plate (contours and hillshade) from exactly one source: swissALTIRegio for Ortler (and for a Zermatt region plate if one is needed), BEV ALS DTM for Saalfelden. `terrain:build --check` stays deterministic, and the Matterhorn plate's hashed files and Home stay unchanged.
  4. A build-time Alps overview is generated from Copernicus GLO-90 contours, with each region's plate extent drawn as a rectangle and 3-5 labelled reference summits, within a size budget that a spike measured before it was fixed.
**Plans**: 18/18 plans complete in 12 waves

Plans:
**Wave 1**
- [x] 16-01-PLAN.md — Location privacy rules: required precision and kind, extraction-time rounding, true-spot ground height, aerial and DJI rules; phase-base client JS; originals staged (phase tracer, DATA-14)
- [x] 16-02-PLAN.md — Overview spike: GLO-90 contour variants measured and previewed, summits looked up, Tim fixes projection, variant, hillshade and budget (DATA-12)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 16-03-PLAN.md — D-15 light-table pin: lightTableIds for the light table, photo pages, sitemap, proxy and catalog
- [x] 16-04-PLAN.md — Carried findings 15 IN-03, IN-04, IN-07, IN-08
- [x] 16-05-PLAN.md — Footer client chunk: Home-only photo module and the client-graph test

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 16-06-PLAN.md — Coarse and aerial display: coordinates at their own precision, ground-height label (DATA-14)
- [x] 16-07-PLAN.md — Footer client chunk: home-plate module and sheet-prop terrain components
- [x] 16-08-PLAN.md — General photo id slug; Tim's per-photo precision, kind, id, region and country and the copy approval (checkpoint)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 16-09-PLAN.md — proj4 2.22.0 behind a legitimacy checkpoint; EPSG:3035 in the photo CRS dispatch

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 16-10-PLAN.md — BEV / EPSG:3035 source and sheet unions in the plate model and builder; IN-01, IN-05, IN-06

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 16-11-PLAN.md — Fetchers: terrain:fetch --plate and terrain:fetch:bev; Tim's BEV credit (checkpoint)

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 16-12-PLAN.md — Saalfelden plate from BEV ALS DTM
- [x] 16-13-PLAN.md — Overview source: GLO-90 fetcher, committed grid with the verbatim notice, overview.json (DATA-12)

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 16-14-PLAN.md — Ingest three Zermatt photos and the Saalfelden region with two aerial DJI stills (DATA-13)

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 16-15-PLAN.md — Alps overview build: contours, region outlines, summits, optional hillshade, server-only module (DATA-12)

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 16-16-PLAN.md — Ortler intake (Tim copies GPS-tagged exports) and the Ortler plate from swissALTIRegio

**Wave 11** *(blocked on Wave 10 completion)*
- [x] 16-17-PLAN.md — Ortler photos and region: dry run, Tim's choices and copy (checkpoint), ingest, third overview outline

**Wave 12** *(blocked on Wave 11 completion)*
- [x] 16-18-PLAN.md — README (IN-02), write-backs, A-15-12 accepted, full local gate, coordinate scan, ci/16-18 with Visual Regression PASS
**Research**: Needed during planning:
  - The footprint check of the chosen photos against their plates: Ortler against swissALTIRegio (about 4.5-12.0° E), Saalfelden against BEV ALS DTM tiles, and whether any new Zermatt photo needs a Zermatt region plate (the Monte Rosa side). Record inside/outside per photo id, never a position (16-CONTEXT D-12).
  - The BEV path for Saalfelden: COG range reads, an EPSG:3035 plate type with its height system and edition, proj4 (scripts only) and the BEV credit wording confirmed on data.bev.gv.at.
  - The `lib/geo.ts` error at the far LV95 pins (measured 2-3 m at Seceda and Innsbruck against 0.15 m at Zermatt). proj4 arrives for BEV anyway; use it for LV95 plates only if the measured error requires it.
  - An overview spike: projection (plate carrée scaled by cos 46.5° or LAEA), contour interval, smoothing and ring filtering, and the size budget (unsmoothed 1,000 m contours measured 43 KB brotli).
  - The Copernicus GLO-90 notice, copied verbatim for Phase 18's sources page.
  - Privacy rules for new material: per-photo precision, aerial photos without altitude or labelled as ground height, and an explicit id map for DJI and second-camera filenames. Location data in git history cannot be recalled (D-12), so these rules land before the first new original.
**UI hint**: no
**UI-SPEC**: Not needed. The coarse flag reuses the existing approximate-pin treatment; any new treatment goes into Phase 18's UI-SPEC.
**Baselines**: New photos must not churn the baselines twice. Either new Zermatt photos join the v2.0 light table now with one declared content re-baseline, or they stay off it until Phase 18 replaces it. Home and the footer never change (DATA-09).
**Inputs from Tim**: The launch regions (decided 2026-11-15: Ortler and Saalfelden), the new originals (in `assets/photos-original/` before planning), the coarse-location choice per photo, editorial copy (titles, stories, region facts) and the 3-5 reference summits.

### Phase 17: Region Routes, SEO & Structured Data

**Goal**: Every region and every photo has its final, crawlable URL before the layout is designed: region pages live on their own path, old photo links and cards keep working, and search engines and the offline page know the new pages.
**Depends on**: Phase 16 (regions and new photos in the data; coarse locations for JSON-LD), with the Phase 15 URL helper
**Requirements**: PHOTO-05, REGION-07, SEO-04, EDGE-03
**Success Criteria** (what must be TRUE):
  1. Every existing `/photos/<slug>` URL and its Open Graph card answer exactly as before, with no redirects, and every new photo gets the same deep-linkable page.
  2. Each region has a page on its own path, fixed after the static-sibling intercept spike, that never collides with a photo slug. An unknown region answers the designed 404 the way an unknown photo slug does, and every region page passes the production audit gate.
  3. Each region page has its own title, description, canonical URL, Open Graph card and sitemap entry, and the sitemap lists exactly the canonical URLs.
  4. Pages carry JSON-LD that parses: Person and WebSite site-wide, ImageObject on photo pages, an image gallery on region pages and the projects on their case studies, each with creator, copyright notice and credit text, no `license` property and no coordinates finer than the page shows.
  5. The offline page's saved-pages list includes the region pages and new photo pages a visitor has opened.
**Plans**: 16/16 plans complete in 7 waves

Plans:
**Wave 1**
- [x] 17-01-PLAN.md — Tracer: `/photos/regions/<id>` end to end (regionHref, proxy-only id list, server-only region model, stand-in page, null `@modal` slot page, proxy branch, D-01 e2e); Tim's D-14 copy checkpoint; approved copy pinned, the D-06 hand-built path scan and the region 404 rows
- [x] 17-02-PLAN.md — E2E Tests as an engine matrix (D-25) and the audit sweep timeout scaled by its route list
- [x] 17-03-PLAN.md — schema-dts 2.1.0 behind Tim's package checkpoint (D-21); the escaping serializer and site-wide Person + WebSite JSON-LD
- [x] 17-04-PLAN.md — Per-country capture time zones with Swiss outputs byte-identical (D-26); 16 IN-04

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 17-05-PLAN.md — Every photo published at `/photos/<slug>` (D-07, PHOTO-05) with the v2.0 four measured identical to the phase base
- [x] 17-08-PLAN.md — 16 IN-02, IN-08, IN-09 in the terrain fetchers (D-23)
- [x] 17-16-PLAN.md — Region guards split from 17-01: the D-03 collision test, the registry kept out of client chunks (D-06) and the tracer's client JS measured

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 17-06-PLAN.md — New photo pages: no stepping, back link and Escape to the region (D-08, D-09)
- [x] 17-07-PLAN.md — Tim's cover checkpoint (D-13) and the region Open Graph card on its own plate (D-12)
- [x] 17-09-PLAN.md — 16 IN-03, IN-05, IN-06, IN-07 (D-23)
- [x] 17-11-PLAN.md — Saved-pages catalog with region and photo pages (D-22, EDGE-03)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 17-10-PLAN.md — Regions and every photo in the sitemap; sitemap = canonicals; the grown audit sweep (D-15)
- [x] 17-12-PLAN.md — One photo-path parser and one isEditable (D-24, 13 IN-03)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 17-13-PLAN.md — 16 IN-01 as the D-19 rounding source; ImageObject JSON-LD on photo pages

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 17-14-PLAN.md — ImageGallery on region pages, project JSON-LD on case studies, the rendered @type contract

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 17-15-PLAN.md — Phase close: local gate, v2.0 identity, client JS, 16 IN write-back, `ci/17-15` push with per-leg E2E durations (D-27, D-25)

**Cross-cutting constraints:** <!-- gsd:generated -->
- Client JS after the plan is at most 1,855,781 B

**Research**: Needed: spike the region path next to the `/photos/<slug>` intercepting route (the static-sibling case, for example `/photos/regions/<region>`) under webpack (dev) and Turbopack (build) in Next 16.4.5; how the proxy's two-segment 404 regex and `dynamicParams` treat the new path; region cards on the shared OG template; JSON-LD typing (schema-dts as a type-only devDependency) with a parse, `<`-escaping and precision test.
**UI-SPEC**: Not needed. The region page here is a plain server-rendered page in the existing shell (heading, facts, links to its photos) whose job is to fix the route, the metadata and the structured data; Phase 18 designs it. If phases merge to `main` one at a time, region pages stay unlinked from navigation until Phase 18.
**UI hint**: no
**Inputs from Tim**: The region path, chosen after the spike.
**Scope notes** (hand-overs from Phase 13):
  - 10 IN-03 (duplicated photo-path parsing and `isEditable`, with different behaviour): `LightboxDialog.tsx` keeps its own `PHOTO_PATH`/`slugOf` beside `lib/photos/stepping.ts` `slugFromPath`, and `isEditable` lives in both `PhotoViewer.tsx` and `ZoomStage.tsx`; unify them when the region routes change the parsing (13-LEDGER-TRIAGE.md #32).
  - E2E duration: the E2E Tests job ran 28m31s, 37m40s, 38m43s and 37m24s across Phase 13 (13-15, 13-20), against the roughly 45-minute line (13-CONTEXT discretion; sharding or a matrix is allowed). Region pages join the audit gate here, so measure the job on this phase's PR and plan a shard before it would cross 45 minutes; Phase 18 adds more routes.

### Phase 18: Immersive Survey Layout

**Goal**: Visitors browse the Alps survey: `/photos` opens on an overview of the regions, each region page shows its photographs large, uncropped and in sequence inside map collars along an altimeter rail, and every map credits its data.
**Depends on**: Phase 17 (final routes) and Phase 16 (overview data, plates and content), with the Phase 14 LBOX-08 regression test in place
**Requirements**: REGION-01, REGION-02, REGION-03, REGION-04, REGION-05, REGION-06, PHOTO-06, PHOTO-07, PHOTO-08, LBOX-09
**Success Criteria** (what must be TRUE):
  1. `/photos` opens on the Alps overview with one pin per region and a synced region list that is the keyboard, screen-reader and narrow-screen path, with numbered pins on phones. The Map/Grid/Carousel switch is gone, old `?view=` URLs land on the matching new page, and the view tests are rewritten, not deleted.
  2. A region page shows a header, region facts and its local plate with photo pins, then its photos as an uncropped, full-width sequence on gallery-black in ascending-altitude order with always-visible data captions (place, altitude, date, camera facts), and ends with a next-region block.
  3. Each photo in the sequence sits in a map collar whose neatline and coordinate ticks are drawn outside the image, never over it, and an altimeter rail reads the sequence as an ascent and marks the current photo.
  4. The lightbox steps only through the current photo's region and ends on an end-of-series card that links to the next region. A visitor can share a photo or a region with the Web Share API where it exists, or copy its link elsewhere, and the button's label says which. Swiss photos show LV95 rounded to 10 m next to WGS84, and other photos show WGS84 only.
  5. The overview and every local plate show their extent, "last surveyed" date and short source credit in their own sheet margin, and the footer links to a sources page with the full credit and licence text of every data source.
**Plans**: 29/29 plans complete
Plans:
**Wave 1**
- [x] 18-01-PLAN.md — Wave 0: bisect the inherited og pin failure, Tim's og and UI-SPEC P1-P7 decisions, green ci/18-01 with the WebKit B8 row classified
- [x] 18-02-PLAN.md — /sources page and server-only verbatim credits, regionsWestToEast, sitemap, catalog and audit wiring

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 18-03-PLAN.md — Footer Source row (short credit + /sources link), Tim's D-20 copy checkpoint, approved copy applied
- [x] 18-06-PLAN.md — Region header band, breadcrumb + BreadcrumbList, next-region chain on a shared trail sign
- [x] 18-13-PLAN.md — Overview label layout, sweep first, with backtracking (conditional Tim decision)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 18-04-PLAN.md — Re-baseline round 1: footer (36 full-page shots), Tim commits
- [x] 18-07-PLAN.md — Share / Copy link island on the region header (PHOTO-07)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 18-05-PLAN.md — Re-baseline round 2: /sources (3 new shots) and the film-scan selector (Pitfall 8)
- [x] 18-08-PLAN.md — Header slot and the uncropped sequence in map collars, figure and slot sizes (13 #34)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 18-09-PLAN.md — Region plate: sweep-tested badge layout and the server sheet with pins

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 18-10-PLAN.md — Plate key list, anchor jumps (D-08, P2) and list-plate sync

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 18-11-PLAN.md — Sheet margins for every plate and the overview model, Saalfelden WGS84 extent at build

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 18-12-PLAN.md — Altimeter rail island with data-rail-current (REGION-05)

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 18-14-PLAN.md — Re-baseline round 3: 15 region viewport shots (D-21, D-22), Tim commits

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 18-15-PLAN.md — Region-scoped stepping (LBOX-09), every test of the old sets rewritten, LBOX-08 matrix on the region pages

**Wave 11** *(blocked on Wave 10 completion)*
- [x] 18-16-PLAN.md — The end-of-series card (LBOX-09, D-12), carousel spec rewritten as the stepping spec

**Wave 12** *(blocked on Wave 11 completion)*
- [x] 18-17-PLAN.md — Photo page back link to the region and breadcrumb with BreadcrumbList (D-09, D-10)

**Wave 13** *(blocked on Wave 12 completion)*
- [x] 18-18-PLAN.md — LV95 line from the shown WGS84 (PHOTO-08) and Share in the viewer strip

**Wave 14** *(blocked on Wave 13 completion)*
- [x] 18-19-PLAN.md — Stage sizes and preload format (13 #33/#34), remaining lightbox tests off the grid, LCP record spec

**Wave 15** *(blocked on Wave 14 completion)*
- [x] 18-20-PLAN.md — Re-baseline round 4: photo page and lightbox, Tim commits

**Wave 16** *(blocked on Wave 15 completion)*
- [x] 18-21-PLAN.md — Successors first: grid, carousel and grid-lightbox tests rewritten onto the region pages (PHOTO-06)

**Wave 17** *(blocked on Wave 16 completion)*
- [x] 18-22-PLAN.md — Overview tracer: region list, ?view= 308 redirect, Map/switcher/?view= tests rewritten, every affected spec run (PHOTO-06)

**Wave 18** *(blocked on Wave 17 completion)*
- [x] 18-23-PLAN.md — Overview sheet: rectangles, summits, numbered markers, sync and margin (REGION-01)

**Wave 19** *(blocked on Wave 18 completion)*
- [x] 18-24-PLAN.md — Retire the switch, header, view param and grid code with tests rewritten (13 #37)

**Wave 20** *(blocked on Wave 19 completion)*
- [x] 18-25-PLAN.md — Retire the carousel family (14 IN-04) and enforce the client-JS cap

**Wave 21** *(blocked on Wave 20 completion)*
- [x] 18-26-PLAN.md — Light table part 1: photoBySlug on published views, explicit Jest fixtures (D-27, Pitfall 8)

**Wave 22** *(blocked on Wave 21 completion)*
- [x] 18-27-PLAN.md — Light table part 2: MapSheet retired, last e2e fixtures, light table removed (D-27)

**Wave 23** *(blocked on Wave 22 completion)*
- [x] 18-28-PLAN.md — Re-baseline round 5: overview, retired view baselines deleted, Tim commits

**Wave 24** *(blocked on Wave 23 completion)*
- [x] 18-29-PLAN.md — Phase close: full gate, client JS, og pin, D-25 write-backs, green ci/18-29, HOME-08 perf dispatch
**UI hint**: yes
**UI-SPEC**: Required. Run `/gsd-ui-phase` with the ui-ux-pro-max skill before planning. It covers the overview (sheet-index rectangles, reference summits, label placement at 375 px, HTML pin overlays), the region page and its sequence (images contained, never cropped, under the 2,560 px cap), the map collar, the altimeter rail, the end-of-series card, the Share button states, the LV95 line, the coarse-location flag if it needs a new treatment, the sheet margins and the sources page, and it reserves the header slot Phase 19 fills (poster aspect ratio, pause control).
**Research**: Needed: overview label collision at 375 px; per-breakpoint `sizes` and the photo-page LCP (no photo-page LCP gate exists yet); the JS-budget margin (HOME-08 has about 6.2%); Web Share support and the copy fallback; region order (west to east or by date) and whether the nav hides on scroll.
**Baselines**: One deliberate re-baseline per cause with declared PNG sets (overview, region pages, photo page and lightbox, the footer's sources link on every route, the sources page), content last; new routes captured with `update_mode=missing`; Tim commits the PNGs. Re-run the HOME-08 budget, since shared chunks may grow.
**Inputs from Tim**: UI-SPEC approval, region order, the sources-page wording (verbatim licence texts) and the PNG commits.
**Scope notes** (hand-overs from the Phase 13 ledger triage, 13-LEDGER-TRIAGE.md):
  - 10 IN-04 (the neighbour preload asks for the AVIF set only, `PhotoViewer.tsx` `img.srcset = view.stage.srcSetAvif`): fix during the LBOX-09 stepping rework (13-LEDGER-TRIAGE.md #33).
  - 10 IN-05 (`STAGE_SIZES` ignores the gutter tier's height condition and the key tier's height-limited box): the immersive layout resizes the stage, so derive `sizes` from the new layout (13-LEDGER-TRIAGE.md #34).
  - 10 IN-08 (the row-height drift guard does not tie each value to its breakpoint, `GalleryGrid.test.tsx`): PHOTO-06 rewrites the view tests; tie each value to its breakpoint there, or retire the guard with the grid (13-LEDGER-TRIAGE.md #37).
  - 10 IN-09, remainder: 13-09 (`86b34dc`) gave the three surviving lightbox tests a positive settle signal; the 600 ms `waitForTimeout` after `switchTo` in `e2e/photos-sweep.spec.ts` stays, because PHOTO-06 retires the view switch. Its rewritten test must wait on a positive signal, not a fixed sleep (13-LEDGER-TRIAGE.md #38, 13-09-SUMMARY).
  - 14 IN-04 (the `STEP` class string in `DemoTerminal.tsx` copies `CarouselControls.tsx`'s `STEP_BUTTON`): resolves when PHOTO-06 retires the Carousel; if any copy survives, move it to one shared module then (14-REVIEW-DISPOSITION.md, D-29 of Phase 15).

### Phase 19: Drone Loops

**Goal**: A region page can open with a short, silent drone flight that leaks no location, never plays against a visitor's motion or data preferences, and stays well inside the hosting budget.
**Depends on**: Phase 18 (the region page and its header slot), with the Phase 15 telemetry guard and the Phase 16 coarse take-off locations
**Requirements**: VIDEO-01, VIDEO-02, VIDEO-03
**Success Criteria** (what must be TRUE):
  1. At least one region page shows one silent drone loop in a fixed slot near its header: the poster shows first, a visible pause control stops it, and it does not play under reduced motion or Save-Data.
  2. Each loop has a text alternative that describes what the flight shows.
  3. Loops are served same-origin through the clip pipeline with no location or telemetry metadata (the served-asset guard checks the shipped file), each within a per-clip byte budget fixed after encoding one real clip, and a written transfer projection shows the site stays well inside the Vercel Hobby limit.
**Plans**: 8/8 plans complete
Plans:
**Wave 1**
- [x] 19-01-PLAN.md — Before the loop: Saalfelden's cover LCP in the container (perf dispatch on ci/19-01), the client-JS base, today's header markup pinned (VIDEO-01)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 19-02-PLAN.md — The pipeline learns the out-and-back recipe and limits per clip id; guard cap, DJI-shaped selftest (VIDEO-02)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 19-03-PLAN.md — The loop and its posters committed once, ExifTool check, Tim's copy and dashboard numbers in one checkpoint, the transfer projection (VIDEO-02, VIDEO-03)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 19-04-PLAN.md — Saalfelden's header shows the poster, flight title and description from the server, other regions unchanged (VIDEO-01, VIDEO-03)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 19-05-PLAN.md — The client island: in-view playback, the 44 px toggle, the motion and data gates, the whole state table under unit test (VIDEO-01)

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 19-06-PLAN.md — The gates, the failure and a missing poster in real browsers; client JS within base + 4,096 B; the poster stays the LCP element (VIDEO-01)

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 19-07-PLAN.md — Re-baseline Saalfelden's shots (visual dispatch on ci/19-07); Tim checks his iPhone and commits the PNGs (VIDEO-01)

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 19-08-PLAN.md — Phase close: full gate, green ci/19-08, second perf dispatch, poster against cover, HOME-08 (VIDEO-01, VIDEO-02, VIDEO-03)
**UI hint**: yes
**UI-SPEC**: Short addendum only if Phase 18's UI-SPEC did not settle the header slot, the poster and the pause control.
**Research**: Needed: encode one of Tim's real clips and record its bytes before fixing any budget; H.264 only or an AV1 rendition first (the installed ffmpeg lacks SVT-AV1); DJI metadata in the output (`djmd` track, `uuid` box), verified with ExifTool 13.05 or later, plus a DJI-shaped selftest fixture; per-kind clip budgets instead of a raised global `MAX_CLIP_BYTES`. Same-origin progressive MP4 needs no CSP change.
**Baselines**: The region page with its loop poster as one declared PNG set.
**Inputs from Tim**: A graded SDR Rec.709 master of the clip, the region it belongs to, and approval of the text alternative.

### Phase 19.1: Close gap: GUARD-08 — remove the skip relay (INSERTED)

**Goal:** The repository no longer carries a workflow that GitHub refuses to start. GitHub has blocked `pull_request_target` on public repositories by default since 2026-12-02, so the `[ci skip]` relay and its guard rules go, and GUARD-08 says what the gate really does: a pull request whose head carries a skip marker stays blocked until a commit without it is pushed.
**Requirements**: GUARD-08
**Depends on:** Phase 19
**Success Criteria** (what must be TRUE):
  1. GUARD-08 in REQUIREMENTS.md matches the real behaviour: a docs-only or path-filtered PR still gets a final `CI OK`, a PR head with a skip marker cannot merge until a commit without it is pushed, and nothing unchecked reaches production. The pending check on a marked head is recorded as an accepted risk with its reason.
  2. `ci-skip-relay.yml` is gone, together with its rules in `check-ci-gate.mjs`, its selftest cases and fixtures, and its rows in `scripts/README.md`. No comment in `ci.yml` or the guards still describes the relay as live.
  3. `npm run guard:ci` protects `CI OK` at least as strictly as before: any job outside `ci.yml` that could report `CI OK` fails with no exception, and the remaining rules and the guard selftest pass.
  4. Once the removal is on `main`, a new PR shows no `CI skip relay` run, and a proof PR whose head says `[ci skip]` gets no `CI OK` and is blocked from merging. The proof PR is closed unmerged.
**Plans:** 2/2 plans complete

Plans:
**Wave 1**
- [x] 19.1-01-PLAN.md — Remove the relay with its rules, cases and fixtures, ban `pull_request_target`, drop `ci.yml`'s manual start, reopen GUARD-08 with its real text, green CI on `ci/19.1-01`

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 19.1-02-PLAN.md — Waits until the removal is on `main`, then the live proof on a draft pull request: a marked head is blocked, a commit without the marker frees it; closed unmerged, then GUARD-08 closes

## Progress

| Phase | Milestone | Plans Complete | Status | Completed |
|-------|-----------|----------------|--------|-----------|
| 1. Dependency Resolution & Code Quality | v1.0 | 3/3 | Complete | 2026-02-16 |
| 2. Security & Reliability Hardening | v1.0 | 6/6 | Complete | 2026-02-17 |
| 3. Design Foundation | v1.0 | 3/3 | Complete | 2026-02-17 |
| 4. Design Components | v1.0 | 6/6 | Complete | 2026-02-17 |
| 5. Performance & Accessibility Polish | v1.0 | 5/5 | Complete | 2026-03-11 |
| 6. Integration Wiring Fixes | v1.0 | 1/1 | Complete | 2026-03-12 |
| 7. Foundation & Guardrails | v2.0 | 27/27 | Complete | 2026-10-24 |
| 8. Data & Terrain Pipeline | v2.0 | 13/13 | Complete | 2026-10-24 |
| 9. Home Ascent | v2.0 | 22/22 | Complete | 2026-10-25 |
| 10. Photography | v2.0 | 13/13 | Complete | 2026-10-26 |
| 11. Engineering & Roadmap | v2.0 | 19/19 | Complete | 2026-11-02 |
| 12. Contact, Edge Pages, Cleanup & Verification | v2.0 | 34/34 | Complete | 2026-11-05 |
| 13. Repo Safety & Test Debt | v2.1 | 22/22 | Complete    | 2026-11-14 |
| 14. UI Fixes & Terminal Controls | v2.1 | 8/8 | Complete    | 2026-11-14 |
| 15. Region & Plate Data Model | v2.1 | 16/16 | Complete    | 2026-11-15 |
| 16. New Regions & Alps Overview Data | v2.1 | 18/18 | Complete    | 2026-11-23 |
| 17. Region Routes, SEO & Structured Data | v2.1 | 16/16 | Complete    | 2026-11-24 |
| 18. Immersive Survey Layout | v2.1 | 29/29 | Complete    | 2026-11-26 |
| 19. Drone Loops | v2.1 | 8/8 | Complete    | 2026-12-19 |
| 19.1. Close gap: GUARD-08 — remove the skip relay | v2.1 | 2/2 | Complete    | 2026-12-20 |
