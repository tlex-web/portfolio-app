# Roadmap: Portfolio App

## Milestones

- ✅ **v1.0 Stabilization & Visual Identity** — Phases 1-6 (shipped 2026-03-12)
- ✅ **v2.0 Topographic Identity** — Phases 7-12 (shipped 2026-11-05)
- ✅ **v2.1 Survey Expansion** — Phases 13-19.1 (shipped 2026-12-20)
- 🚧 **v2.2 Survey Refinements** — Phases 20-25 (in progress)

## Phases

<details>
<summary>✅ v1.0 Stabilization & Visual Identity (Phases 1-6) — SHIPPED 2026-03-12</summary>

- [x] Phase 1: Dependency Resolution & Code Quality (3/3 plans) — completed 2026-02-16
- [x] Phase 2: Security & Reliability Hardening (6/6 plans) — completed 2026-02-17
- [x] Phase 3: Design Foundation (3/3 plans) — completed 2026-02-17
- [x] Phase 4: Design Components (6/6 plans) — completed 2026-02-17
- [x] Phase 5: Performance & Accessibility Polish (5/5 plans) — completed 2026-03-11
- [x] Phase 6: Integration Wiring Fixes (1/1 plan) — completed 2026-03-12

Full details: [milestones/v1.0-ROADMAP.md](milestones/v1.0-ROADMAP.md)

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

<details>
<summary>✅ v2.1 Survey Expansion (Phases 13-19.1) — SHIPPED 2026-12-20</summary>

- [x] Phase 13: Repo Safety & Test Debt (22/22 plans) — completed 2026-11-14
- [x] Phase 14: UI Fixes & Terminal Controls (8/8 plans) — completed 2026-11-14
- [x] Phase 15: Region & Plate Data Model (16/16 plans) — completed 2026-11-15
- [x] Phase 16: New Regions & Alps Overview Data (18/18 plans) — completed 2026-11-23
- [x] Phase 17: Region Routes, SEO & Structured Data (16/16 plans) — completed 2026-11-24
- [x] Phase 18: Immersive Survey Layout (29/29 plans) — completed 2026-11-26
- [x] Phase 19: Drone Loops (8/8 plans) — completed 2026-12-19
- [x] Phase 19.1: Close gap: GUARD-08 — remove the skip relay (INSERTED) (2/2 plans) — completed 2026-12-20

Full details: [milestones/v2.1-ROADMAP.md](milestones/v2.1-ROADMAP.md)

</details>

### 🚧 v2.2 Survey Refinements (In Progress)

**Milestone Goal:** Cut the CI pipeline down to what a portfolio site needs, close every item left open by v2.1, and ship the photo features the site can deliver without new content.

**Rules for every v2.2 phase:**
- **Shipping:** Each phase ships through its own pull request into `main`, which Tim merges with a merge commit. There is no single milestone PR. Before the first v2.2 pull request, Tim merges the v2.1 close PR #170 (draft) into `main`; the milestone line `gsd/v2.2-survey-refinements` was cut from its tip `d01bdcb`.
- **CI before features:** Phase 21 merges into `main` on its own, and no feature phase (22 to 25) starts before that merge. A `workflow_dispatch` workflow, such as the new full-suite workflow, can only be started once its file is on the default branch.
- **Full-suite record:** Every feature phase (22 to 25) closes with one green full-suite run in Chromium, Firefox and WebKit, recorded in its VERIFICATION with run id and SHA (CI-04). Phase 20 records its last full CI run the same way, as the known-good baseline of the old pipeline. The full suite also runs before upgrades and Dependabot majors.
- **Client JS:** Phase 20 sets the PERF-03 base and cap before any phase adds client code. Each feature phase stays inside its per-feature allowance, and going over the cap fails CI.
- **Design process:** All UI/UX work uses the `ui-ux-pro-max` skill (PROJECT.md constraint). A phase marked `UI-SPEC: Required` runs `/gsd-ui-phase` with that skill before `/gsd-plan-phase`.
- **Visual baselines:** Each pixel-changing phase declares its PNG set per cause, and each cause is re-baselined once. Baselines come only from the CI baseline workflow container (after Phase 21, against the full-suite workflow, CI-05), and only Tim commits PNGs. Playwright 1.66 is re-baselined on its own before any intended visual change.
- **Tests:** Tests are rewritten, never deleted, and the test-count ratchet counts every test, in the smoke suite or not. The palette, contrast, identity, served-asset and `CI OK` guards apply to all new code.
- **Settings and approvals:** Rulesets, Vercel settings, environment variables and branch deletion are Tim's to apply; criteria that depend on them say "verified". Copy that speaks for Tim (the meta description, the image-rights terms) needs his approval word for word.
- **Fixed decisions (Tim, 2026-12-26):** "Upgrade first": DEPS-07, DEPS-08, PERF-03 and PERF-04 (and DEPS-09, see Phase 20) land under today's full three-engine CI, before the cut. The full suite is "Manual only", with no schedule and no path trigger. VIDEO-F2 is "Keep, last phase", and Phase 25 does not start before 2027-01-19. The Pause fix (VIDEO-04) is a live defect and ships with the region-page work in Phase 22. Also fixed: no new npm dependencies for v2.2 features, no `concurrency` block that can cancel a run on `main`, and no manual start in `ci.yml`.

**Execution order:** 20 → 21 → 22 → 23 → 24 → 25, one at a time. Phase 20 upgrades the toolchain and fixes the measuring points while every push still runs the full three-engine CI with visual regression. Phase 21 cuts CI and merges alone. It closes only after two observations on `main`: Vercel holding production on its merge commit until that commit's own `CI OK`, and the first hand-started full-suite run. Phase 22 adds the view-transition name registry and the thumbnail grid that Phases 23 and 24 reuse. Phase 24 needs only Phase 22 and could run before Phase 23 if Tim prefers. Phase 25 is last and waits for 2027-01-19, when 30 days of traffic exist for the transfer re-projection. If Phase 24 closes earlier, Phase 25 waits and nothing else is blocked.

- [x] **Phase 20: Toolchain & Baselines** - `main`'s Dependabot updates and Playwright 1.66 proven under the full three-engine CI, dev-only advisories fixed, a committed client-JS cap and a photo-page LCP budget, plus the meta description, `THREE.Clock` and real-Safari leftovers (completed 2026-12-27)
- [x] **Phase 21: Slim CI & CI Policy** - Basics plus a Chromium smoke suite on every pull request and `main` push in about 5 minutes, the full suite on demand, a stricter `CI OK` guard and audit gate, monthly grouped Dependabot, and the CodeQL, limit-probe and `ci/*` branch leftovers (completed 2026-12-28)
- [x] **Phase 22: Region Page Refinements** - The Pause control on the first screen, a sticky mini plate, a contact-sheet grid toggle and tag filters that appear only when useful, all server-first (completed 2026-12-31)
- [ ] **Phase 23: Lightbox, Enquiry & Rights** - "Ask about this photo", an image-rights page with `license` in every photo's JSON-LD, and a lightbox thumbnail index for large regions
- [ ] **Phase 24: Overview Borders & Morph** - Data-driven plate placement, country borders on the overview, and a View Transition from an overview marker into the region page
- [ ] **Phase 25: Drone Loops in Sequence & Lightbox** - A transfer re-projection from real traffic, then drone loops inline in a region's sequence and in the lightbox (not before 2027-01-19)

## Phase Details

### Phase 20: Toolchain & Baselines

**Goal**: The milestone line runs on `main`'s current dependencies and Playwright 1.66 with the full three-engine CI and visual regression green, the development-only advisories are fixed where a fix exists, and client JS and the photo page's LCP have committed budgets before any CI or feature change moves them.
**Depends on**: Nothing
**Requirements**: DEPS-07, DEPS-08, DEPS-09, PERF-03, PERF-04, SEO-05, CLEAN-05, CLEAN-06
**Success Criteria** (what must be TRUE):
  1. The milestone line contains every update on `main` since the v2.1 close tip (motion 15.0.3, Next 16.5.3 and the rest) through a merge commit, and the full three-engine CI with visual regression is green on it.
  2. Playwright 1.66.x and every container tag move in one commit that is re-baselined on its own before any intended visual change (zero diff, or exceptions Tim approves under the zero-diff policy). Dependabot PR #165 is closed as superseded, and the five `@firefox-43967` tests run in Firefox again or keep their tag with a recorded reason.
  3. `npm audit` lists no development-only advisory that has an update or override available, and each one left is recorded with a reason.
  4. A committed script measures client JS against a new base and cap with a per-feature allowance, and a build over the cap fails CI. The photo page has an LCP budget (median of five runs on the on-demand perf profile) that the full suite enforces.
  5. The Home and default meta descriptions describe the Alps-wide album, not only "the Matterhorn region". The R3F `THREE.Clock` warning is gone after the upgrades or kept with a recorded reason, and the real-Safari Tab check in `WINDOWS.md` is run, or retired with Tim's recorded reason.
**Plans**: 10/10 plans complete in 10 waves (serial: one worktree, one lockfile, and D-03's fixed order)

Plans:
**Wave 1**
- [x] 20-01-PLAN.md — Merge `origin/main` and prove it alone: guards, Jest, full three-engine CI and Visual Regression on `ci/20-01`; Tim decides only if a pixel moves

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 20-02-PLAN.md — Read the development-only advisories fresh, one package check with Tim over the whole lockfile difference, then the Playwright 1.66 bump in one commit

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 20-03-PLAN.md — The bump's own CI run, then the one `visual` dispatch, 70 baselines compared by hash; Tim decides and commits PNGs only if any changed

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 20-04-PLAN.md — The five `@firefox-43967` tests back in Firefox, proven in CI (707 to 712)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 20-05-PLAN.md — Advisories: in-range updates, then range-keyed overrides, production tree unchanged, the rest recorded in `20-ADVISORIES.md`

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 20-06-PLAN.md — `THREE.Clock` captured and recorded, the approved meta description with its test, the real-Safari row retired with Tim's reason

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 20-07-PLAN.md — The client-JS check with its selftest cases, report-only in CI, and a photo LCP recording with its artifact

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 20-08-PLAN.md — Measure on the final toolchain (`ci/20-08`, first `perf` dispatch); Tim sets the client-JS base and cap and the LCP budget

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 20-09-PLAN.md — Commit both budgets as gates, prove them in CI and with the second `perf` dispatch, record them in PROJECT.md

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 20-10-PLAN.md — Label the February codebase maps, take in `main` after #170, record the last full CI run, open the draft pull request and see its checks through
**UI-SPEC**: Not needed. No UI change; the only possible pixel change is the Playwright 1.66 re-baseline.
**Research**: Not needed (known upgrade and measurement procedures). Read at execution: the browser versions Playwright 1.66 actually installs (the research disagrees: Chromium 160 or 161), its aria-snapshot change for `[required]` and `<option>` names, and whether a Linux CI build and a local Windows build give the same client-JS sum.
**Baselines**: Only the Playwright 1.66 re-baseline, as its own declared set; Tim commits the PNGs.
**Inputs from Tim**: Merge the v2.1 close PR #170 into `main` before this phase's pull request; approve any Playwright 1.66 re-baseline exception and commit the PNGs; set the client-JS cap, the per-feature allowance and the photo-page LCP budget from the measurements; run or retire the real-Safari Tab check; approve the new meta description.
**Scope notes**:
  - DEPS-09 moves here from the research's Phase 21. Fixing advisories changes dependencies, and Tim's "Upgrade first" puts dependency changes under the full CI. Phase 21's audit gate then starts from what is left.
  - Today the client-JS cap exists only in planning documents; PERF-03 makes it a committed check. Phase 21 carries that check into the slim build job, so going over the cap still fails `CI OK`, and moves the PERF-04 budget into the full suite with the other budget specs.
  - Housekeeping with no requirement ID (from the research): refresh or label the stale `.planning/codebase/` maps.
**Phase close**: The last full CI run (run id and SHA) is recorded as the known-good baseline of the old pipeline.

### Phase 21: Slim CI & CI Policy

**Goal**: Every pull request and push to `main` gets its `CI OK` in about 5 minutes from the basics plus a Chromium smoke suite, the full three-engine suite runs only when started by hand, and the guard, audit, Dependabot and branch policies fit a portfolio site, while `CI OK` stays the only required check and the production gate.
**Depends on**: Phase 20
**Requirements**: CI-01, CI-02, CI-03, CI-04, CI-05, CI-06, CI-07, CI-08, GUARD-11, GUARD-12, CLEAN-02, CLEAN-03
**Success Criteria** (what must be TRUE):
  1. In each of three timed runs, a code pull request gets its `CI OK` within 7 minutes and with at most 12 job-minutes (62 job-minutes and about 21 minutes before), from lint, type-check, unit tests, one build with the Chromium smoke suite, the security audit and the dependency review. A docs-only pull request still takes its fast path.
  2. A deliberately failing `@smoke` test turns `CI OK` red. The smoke suite covers every route including the 404 (no console errors, CSP violations or failed requests), axe on the key pages, the overview-to-region and region-to-lightbox journeys (a step, then Escape returning focus), the contact error summary and the Home poster under reduced motion, and a test fails if the minimum smoke list shrinks.
  3. On this phase's own merge into `main`, Vercel holds production until the merge commit's own `CI OK` turns green and then promotes it. The hold and the release are observed and recorded, and `CI OK` is still the only required check.
  4. The full suite (every Playwright test in three engines, the visual regression and the budget specs) runs green from its own hand-started workflow on `main` and never reports `CI OK`. The guard enforces that shape: it rejects a `ci.yml` with any trigger besides `push` and `pull_request`, a `concurrency` setting that can cancel a run on `main`, and any other workflow reporting `CI OK`, and every failure message of `check-ci-gate.mjs` has a selftest case. The baseline workflow and the zero-diff tooling work against the full suite, a written list says when to run it, no test was deleted, and the ratchet still counts every test.
  5. The audit gate fails `CI OK` on a high or critical advisory in production dependencies and on a failed audit call (after retrying call errors only), and only warns on development findings; a fixture selftest proves each case. Dependabot opens grouped monthly pull requests for npm and GitHub Actions, with security updates still immediate, Playwright on its own and no `reviewers` key. The 11 CodeQL alerts are fixed or dismissed with a reason, the limit probe prints which request got the 429 and its `Retry-After`, and the leftover `ci/*` branches are deleted after Tim's OK at that point, with the `ci/**` trigger kept.
**Plans**: 14/14 plans complete in 10 waves (one plan at a time in one worktree; 21-02 asks Tim once, and 21-01, 21-03, 21-05, 21-06, 21-07 and 21-08 don't need his answers)

Plans:
**Wave 1**
- [x] 21-01-PLAN.md — The ratchet counts what CI counts and starts from 3,802 tests; the Phase 20 budget gates enforce the allowance, run through links and check what they measured
- [x] 21-02-PLAN.md — Tim settles the rule for an advisory without a fix, the dependency-review severity, the Dependabot cooldown and Actions cadence, and what this phase may push

**Wave 2** *(blocked on Wave 1 completion; needs only 21-01)*
- [x] 21-03-PLAN.md — `full-suite.yml` started by hand, a baseline workflow for screenshots only, a run checker that skips partial runs, and the list of when to run the suite

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 21-04-PLAN.md — The full suite and the changed baseline workflow proven on GitHub through a throwaway push trigger, and the open rows of 20-VALIDATION closed
- [x] 21-05-PLAN.md — The 25 `@smoke` tests, the `smoke` project and the prebuilt switch

**Wave 4** *(needs only 21-05)*
- [x] 21-06-PLAN.md — The pinned minimum smoke list and the check for a test that runs nowhere

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 21-07-PLAN.md — Guard rules for triggers and `concurrency`, a selftest case per message proven by a mutation run, and the title check for skip markers

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 21-08-PLAN.md — The code behind the 11 CodeQL alerts rewritten, and a limit probe that names the refused request

**Wave 7** *(blocked on Wave 6 completion and on 21-04)*
- [x] 21-09-PLAN.md — A last green run of the old pipeline, then the cut of `ci.yml` in one commit with a watch on the smoke step, and the documentation with the steps for a stuck release

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 21-10-PLAN.md — The slim pipeline proven by a green push and by a deliberately red smoke test; the client-JS figure from the container
- [x] 21-11-PLAN.md — The audit gate with its expiring exception list, and the dependency-review severity
- [x] 21-12-PLAN.md — Monthly grouped Dependabot updates, and Tim's rules on record

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 21-13-PLAN.md — One draft pull request with every check green, and three timed runs

**Wave 10** *(blocked on Wave 9 completion and on Tim's merge)*
- [x] 21-14-PLAN.md — On `main`: the Vercel hold, the alert list, Dependabot, the first full suite with Tim's OK, the closing pull request, and the `ci/*` branches deleted after his OK
**UI hint**: no
**UI-SPEC**: Not needed. No UI change.
**Research**: Needed during planning: smoke membership, widths and runtime, and whether `--workers=2` is stable in the container; a service-worker smoke check needs its own override, because the smoke project blocks service workers; the guard rule design (triggers, skip markers, `concurrency`) and the `ci-ok.jq` and selftest constants that change with the job set; how to prove the push path on a `ci/21-*` branch before the merge.
**Inputs from Tim**: The rule for an advisory with no fix (research leaning: an expiring exception list, 30 days or less, with a guard); the dependency-review severity (keep `moderate`, or match the audit at `high`); the Dependabot cooldown (7 days or the 3-day default) and the GitHub Actions cadence; an explicit OK at the time to delete the `ci/*` branches; any CodeQL dismissal; merging this phase's pull request on its own, then watching the Vercel hold.
**Scope notes**:
  - `ci.yml` keeps its `changes` → jobs → `ci-ok` shape with fewer jobs, and the heavy jobs move to a dispatch-only `full-suite.yml`. Lint and unit tests stay two jobs, the build folds into the smoke job, and smoke tests are chosen by tag, not by folder (research disagreements 2 and 3).
  - The PERF-03 client-JS check from Phase 20 runs in the build-and-smoke job, so it still fails `CI OK`.
  - The audit gate is a script (`audit-gate.mjs`) that parses `npm audit --omit=dev --json` and never judges by exit code, which is 1 both for findings and for a failed registry call.
  - Dependabot follows the research's corrected shape: no `include: scope`, and `@playwright/test` in the `exclude-patterns` of the development security group.
  - Unmerged `ci/*` tips are tagged before deletion.
  - The phase closes after its merge. The Vercel hold and the first full-suite run can only be observed on `main`, because the workflow file must be on the default branch first.
**Phase close**: The three timed runs, the Vercel hold timestamps and the first hand-started full-suite run on `main` (run id and SHA) are recorded in VERIFICATION.

### Phase 22: Region Page Refinements

**Goal**: On every region page the header picture or loop and its Pause control fit on the first screen, a mini plate shows where the current photo was taken, and visitors can switch to a contact sheet and, where a region is large enough, filter by tag. All of it renders on the server with almost no new client JS.
**Depends on**: Phase 21
**Requirements**: VIDEO-04, REGION-08, REGION-09, PHOTO-09
**Success Criteria** (what must be TRUE):
  1. At 1440 × 800 and on other low windows, a region page's header picture or drone loop and its 44 px control row with the Pause button sit fully on the first screen. CLS stays 0, `sizes` follows the new width, and phones keep the full-bleed picture.
  2. While a visitor scrolls a region's sequence, a sticky mini plate beside it marks where the current photo was taken, and after the lightbox closes the restored focus is never covered by it.
  3. A visitor can switch a region page to a contact sheet of uncropped tiles in altitude order and back, with mouse, keyboard or screen reader. The choice lives in the URL as `?layout=grid` (never `?view=`) without adding a history entry.
  4. Tag filters appear on a region page only when a filter splits that region's photos under one fixed rule, and they keep their state in the URL. Injected-data tests show both sides of the rule while no live region meets it.
**Plans**: 13/13 plans complete in 13 waves

Plans:
**Wave 1**
- [x] 22-01-PLAN.md — The allowance line for Phase 22 in a commit of its own, the registry of view-transition names with its test, and focus that returns by photo

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 22-02-PLAN.md — The header picture and its control row fit the first screen on low windows

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 22-03-PLAN.md — Baseline set 1, the header slot: one declared run, Tim's commit of the PNGs, and a green Visual Regression. Needs one commit from Tim

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 22-04-PLAN.md — A sticky mini plate above the rail lights the current photo, on a rail column of 160 px

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 22-05-PLAN.md — Baseline set 2, the mini plate, in the same three steps. Needs one commit from Tim

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 22-06-PLAN.md — The contact sheet of uncropped, numbered tiles at `?layout=grid`, from six photos on

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 22-07-PLAN.md — Two links switch between sequence and contact sheet, at once and without a history entry

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 22-08-PLAN.md — The lightbox, the focus, the offline cache and the audits on the contact sheet

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 22-09-PLAN.md — Baseline set 3, the contact sheet, in the same three steps. Needs one commit from Tim

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 22-10-PLAN.md — Year and season filters with Tim's rule, tested on both sides of every number and shown on no page

**Wave 11** *(blocked on Wave 10 completion)*
- [x] 22-11-PLAN.md — The filter row in a real browser, on made-up photos and without a fixture route

**Wave 12** *(blocked on Wave 11 completion)*
- [x] 22-12-PLAN.md — The phase's rows in Chromium, Firefox and Linux WebKit, in one named run

**Wave 13** *(blocked on Wave 12 completion)*
- [x] 22-13-PLAN.md — The count baseline, one draft pull request with green checks, and the closing full suite with its record

**Cross-cutting constraints:** <!-- gsd:generated -->
- D-23: every changed or new PNG is on the declared list of this plan, and Tim committed the set after seeing it
- Visual Regression passes on the committed set, dark and light

**UI hint**: yes
**UI-SPEC**: Required. Run `/gsd-ui-phase` with the ui-ux-pro-max skill before planning. It covers the header slot's width cap from the window height, the mini plate and its marker, the grid toggle and the contact sheet, the tag filter row, and how all of them behave at 375 px and under reduced motion.
**Research**: Not needed (the `/roadmap` URL-filter pattern and the existing islands).
**Baselines**: One declared PNG set per cause (header slot, mini plate, contact sheet; the filters stay hidden on live data); Tim commits the PNGs.
**Inputs from Tim**: UI-SPEC approval; whether the header cap applies to every region page or only Saalfelden (research leaning: all); the tag-filter rule (strict, so nothing shows today, or loose, so Zermatt shows); a photo threshold for the grid toggle, or none; whether the lightbox steps the full region or the filtered set while a filter is on (research leaning: the full region, with filters only in grid view); shipping hidden with tests if no live page crosses a threshold.
**Scope notes**:
  - The first plan adds a view-transition name registry, so a new name can't silently break the lightbox morph. Phase 24 uses it.
  - The Pause fix is a CSS width cap from the window height in the header slot (research disagreement 7). It puts the control on the first screen, which pausing off-screen would not, and needs no client JS.
  - `?view=grid` on `/photos` is a live 308 to Zermatt, which is why the toggle uses `?layout=grid`. Region pages render per request, so reading `searchParams` on the server costs nothing extra.
  - The mini plate renders as server children of the rail, and thresholds and parsing are pure logic in `lib/photos/*`.
  - The contact-sheet tiles become the thumbnail grid that Phase 23's lightbox index reuses.
**Phase close**: One green full-suite run (run id and SHA) and the client-JS figure against the Phase 20 allowance are recorded in VERIFICATION.

### Phase 23: Lightbox, Enquiry & Rights

**Goal**: A visitor can ask about a specific photo in one step, read the image-rights terms on their own page, and move through a large region from a thumbnail index, and search engines see a licence on every photo.
**Depends on**: Phase 22
**Requirements**: LBOX-10, PHOTO-10, SEO-06, SEO-07, CLEAN-04
**Success Criteria** (what must be TRUE):
  1. "Ask about this photo" on the photo page and in the lightbox opens Contact with that photo named in its own field, taken from a validated slug only. A link with an unknown slug or extra text puts nothing in the form, no free text travels in the URL, and the contact API rejects an invalid slug.
  2. `/image-rights` states the all-rights-reserved terms and how to ask for a licence, in wording Tim approved. It is linked from the site and appears in the sitemap and the offline catalog.
  3. Every photo's JSON-LD, on its photo page and in its region gallery, carries `license` pointing at `/image-rights` and, if Tim agrees, `acquireLicensePage` pointing at the prefilled contact URL. The tests that pinned the absence of `license` are rewritten, not deleted.
  4. In a region past the threshold (one constant, about 12 photos), the lightbox offers a thumbnail index of that region; below it, no index shows. Injected-data tests cover both sides, and `e2e/photos-lightbox.spec.ts` is Prettier-clean.
**Plans**: TBD
**UI hint**: yes
**UI-SPEC**: Required. Run `/gsd-ui-phase` with the ui-ux-pro-max skill before planning. It covers the "Ask about this photo" control on the photo page and in the lightbox, the contact form's photo field and how to remove it, the image-rights page and where it is linked, and the lightbox thumbnail index (layout, focus order, keyboard).
**Research**: Not needed (the existing contact form, JSON-LD and lightbox islands).
**Baselines**: One declared PNG set per cause (the photo page and lightbox control, Contact with a named photo, the new `/image-rights` page captured as missing; the index stays hidden on live data); Tim commits the PNGs.
**Inputs from Tim**: UI-SPEC approval; the image-rights text word for word (map data excluded); yes or no to `acquireLicensePage` and its target (research leaning: `/contact?photo=<slug>`); the index threshold (about 12, one constant).
**Scope notes**:
  - PHOTO-10 and SEO-06/07 ship together, so `acquireLicensePage` can point at the URL that PHOTO-10 creates. The photo field is separate from the message, which stays empty, so a prefilled message can never meet the minimum length by itself.
  - `/image-rights` sits at the top level, never under `/photos/<x>`, which the proxy answers with a 404 and the modal route intercepts.
  - The index reuses Phase 22's thumbnail grid and is the milestone's only real client-JS increase (estimated at 1.5-3 KB), inside the Phase 20 allowance.
**Phase close**: One green full-suite run (run id and SHA) and the client-JS figure are recorded in VERIFICATION.

### Phase 24: Overview Borders & Morph

**Goal**: The overview reads as a map of the Alpine countries and leads into each region with a morph, and a region's place on it comes from its data, so a further region needs no hand-written row.
**Depends on**: Phase 22
**Requirements**: DATA-16, REGION-10, REGION-11
**Success Criteria** (what must be TRUE):
  1. Each region's plate placement on the overview comes from its data. The overview looks the same as before for the three live regions, and a fixture region with another orientation is placed correctly with no row like today's `DIAGONAL_REGION_PLATES`.
  2. The overview shows country borders from a public-domain or suitably licensed dataset, within the overview size budget, drawn as Tim decided for lakes and disputed areas, with a credit where the licence asks for one.
  3. Choosing a region on the overview morphs its marker or plate outline into the region page's plate with a View Transition where the browser supports it. Under reduced motion and in other browsers it is a plain navigation, and the lightbox's own transition still works.
**Plans**: TBD
**UI hint**: yes
**UI-SPEC**: Required. Run `/gsd-ui-phase` with the ui-ux-pro-max skill before planning. It covers the border line next to the contours (weight, dash, colour token), lakes, disputed areas, neighbouring and microstate lines, any country labels, the credit, and the morph's start, target and timing.
**Research**: Needed during planning: the morph target, because the plate is below the first screen at 1440 × 800 and the morph could fly out of view (the header locator, Phase 22's mini plate, only where the plate is visible, or no morph, decided after a spike); how browsers capture SVG elements in a View Transition; prefetching the region page; border fidelity next to the contours.
**Baselines**: One declared PNG set per cause (the placement refactor at zero diff, then the borders); Tim commits the PNGs.
**Inputs from Tim**: UI-SPEC approval; how the borders are drawn at Lake Constance and on disputed summits such as Mont Blanc (research leaning: no line through the lake and no country on disputed summits), and whether neighbouring and microstate lines or country labels show; the morph target after the spike.
**Scope notes**:
  - Order: generalise the placement, then add the borders, then the morph. REGION-F4 and REGION-F5 both change the overview sheet.
  - The research measured Natural Earth 1:10m boundary lines v5.1.2 (public domain) at 4,425 B brotli after simplification, against the 30,000 B overview budget with 14,302 B used. The extract is committed and sha256-pinned like the GLO-90 grid, built inside `buildOverview` in the terrain build (a separate script's output would be swept), and kept in its own file so it can be styled apart from the contours (research disagreement 14). No new npm dependency.
**Phase close**: One green full-suite run (run id and SHA) is recorded in VERIFICATION.

### Phase 25: Drone Loops in Sequence & Lightbox

**Goal**: Drone loops can join a region's sequence at their altitude and open in the lightbox, placed only after real traffic shows that the Vercel Hobby transfer budget allows it.
**Depends on**: Phase 23, Phase 24
**Requirements**: VIDEO-05, VIDEO-06, VIDEO-07
**Success Criteria** (what must be TRUE):
  1. Before any new loop placement ships, a written projection from 30 days of real traffic after 2027-01-19 states the expected monthly transfer against the Vercel Hobby limit and whether Vercel Analytics records region-page visits.
  2. A drone loop can sit inline in its region's sequence at its altitude position, and each clip shows in one place only, never in the header and inline at once.
  3. A visitor can open a drone clip in the lightbox, with the stepping, URL and transfer behaviour settled in the phase discussion, and a clip still never starts by itself under reduced motion or Save-Data.
**Plans**: TBD
**UI hint**: yes
**UI-SPEC**: Required. Run `/gsd-ui-phase` with the ui-ux-pro-max skill once the discussion has settled the clip URL model. It covers the inline loop in the sequence (collar, rail marker, control row) and the clip in the lightbox (controls, stepping, counter).
**Research**: Needed during planning: the clip URL model (none, or its own slug with an Open Graph card, a sitemap entry and `VideoObject`), transfer per placement, and whether Firefox requests the film again on each pass.
**Baselines**: One declared PNG set per cause (the inline loop poster, the lightbox clip); Tim commits the PNGs.
**Inputs from Tim**: Each clip's place (keep it in the header, which keeps Saalfelden's LCP win of 2,088 ms against 3,860 ms, or move it inline) and its position and altitude data; clip URLs (research leaning: none); whether VIDEO-06 and VIDEO-07 still ship if the projection leaves too little headroom.
**Scope notes**:
  - Not before 2027-01-19. VIDEO-05 is the first plan, and no placement plan executes before its projection is written.
  - The data model (clip position and altitude) comes before the UI. The lightbox work extends the region-scoped stepping that Phase 23's index also uses.
  - If the projection leaves too little headroom, Tim decides whether VIDEO-06 and VIDEO-07 ship smaller, wait, or move to a later milestone.
**Phase close**: One green full-suite run (run id and SHA) and the client-JS figure are recorded in VERIFICATION.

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
| 13. Repo Safety & Test Debt | v2.1 | 22/22 | Complete | 2026-11-14 |
| 14. UI Fixes & Terminal Controls | v2.1 | 8/8 | Complete | 2026-11-14 |
| 15. Region & Plate Data Model | v2.1 | 16/16 | Complete | 2026-11-15 |
| 16. New Regions & Alps Overview Data | v2.1 | 18/18 | Complete | 2026-11-23 |
| 17. Region Routes, SEO & Structured Data | v2.1 | 16/16 | Complete | 2026-11-24 |
| 18. Immersive Survey Layout | v2.1 | 29/29 | Complete | 2026-11-26 |
| 19. Drone Loops | v2.1 | 8/8 | Complete | 2026-12-19 |
| 19.1. Close gap: GUARD-08 — remove the skip relay | v2.1 | 2/2 | Complete | 2026-12-20 |
| 20. Toolchain & Baselines | v2.2 | 10/10 | Complete    | 2026-12-27 |
| 21. Slim CI & CI Policy | v2.2 | 14/14 | Complete    | 2026-12-28 |
| 22. Region Page Refinements | v2.2 | 13/13 | Complete    | 2026-12-31 |
| 23. Lightbox, Enquiry & Rights | v2.2 | 0/TBD | Not started | - |
| 24. Overview Borders & Morph | v2.2 | 0/TBD | Not started | - |
| 25. Drone Loops in Sequence & Lightbox | v2.2 | 0/TBD | Not started | - |
