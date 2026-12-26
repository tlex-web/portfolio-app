# Project Research Summary

**Project:** Portfolio App (www.tlui.de), milestone v2.2 "Survey Refinements"
**Domain:** Live Next.js 16.5 / React 19.3 photography and engineering portfolio: CI slimming, site-only photo features, tech debt
**Researched:** 2026-12-26
**Confidence:** HIGH for CI mechanics and repo touch points; MEDIUM for feature design and cross-browser behaviour

## Executive Summary

v2.2 adds no new product and needs no new runtime or development dependency (STACK). It is a refinement of a mature static-content site: move the heavy test net out of the per-PR path, add map and viewer features that need no new content, and close the v2.1 debt. The one new data input is a public-domain Natural Earth borders extract, committed and sha256-pinned like the GLO-90 grid.

The recommended order is: merge `main` into the milestone line and upgrade Playwright while the full three-engine CI still runs on every push; then cut CI and merge that to `main` on its own; then ship features server-first (URL state, server components, CSS), because client JS was 9 B under its cap at the v2.1 close. Drone loops in the sequence and lightbox (VIDEO-F2) go last: they reach the lightbox URL model, the slug namespace and the Vercel transfer budget, and should start after the 2027-01-19 transfer re-projection.

The main risks sit in the gate, not the features. A heavy suite placed inside `ci.yml` could forge a green `CI OK`; a `CI OK` that never arrives on a merge commit holds Vercel production indefinitely; and after the cut, cross-engine and visual regressions surface only when someone runs the full suite. Mitigate with a separate `full-suite.yml`, no `concurrency` block, guard rules with selftest cases, and a recorded full-suite run at every feature-phase close.

## Key Findings

### Recommended Stack

Detail in `STACK.md`. Everything is config or code on the existing stack.

**Core technologies:**
- GitHub Actions already pinned (`checkout@v7`, `setup-node@v7`, `upload-artifact@v7`, `dependency-review-action@v5`): no new actions; no `actions/cache` (cold build about 13 s).
- Playwright 1.66.1 with `mcr.microsoft.com/playwright:v1.66.1-noble`: keep the container for smoke (22-27 s start, same image as baselines). All tags move in one commit (parity guard). It has a breaking aria-snapshot change for `[required]` and `<option>` names; check before merging.
- `npm audit --omit=dev --json`, parsed, never judged by exit code: exit 1 means both "findings" and "registry failed" (verified locally).
- Natural Earth 1:10m boundary lines v5.1.2 (public domain): measured at 4,425 B brotli after simplification, against a 30,000 B overview budget with 14,302 B used.
- Existing `overviewUv()` and `simplify-js`, `schema-dts`, React `<ViewTransition>`, `zod`: no proj4, d3-geo, lightbox or state libraries.

**Projected slim CI cost:** about 8.5-11 job-minutes and 4-5.5 min wall (today 62 and 21). These are estimates from run 50888317817, not measurements of the new shape.

### Expected Features

Detail in `FEATURES.md`.

**Must have (core of the milestone):**
- Smoke suite on every PR and `main` push; manual full suite with a written "when to run" list.
- Audit failing `CI OK` on production high/critical and on call errors.
- Drone-loop Pause button on the first screen at 1440x800.
- SEO-F1 image-rights page with `license` on every image instance.
- PHOTO-F1: carries a validated slug only, removable, no free text or PII in the URL.
- REGION-F1 sticky mini plate (decorative), REGION-F2 contact sheet with uncropped tiles in altitude order.

**Should have (after the core):**
- REGION-F5 borders, REGION-F4 morph (spike first).
- REGION-F3 index and PHOTO-F3 filters. These may be invisible on live data (7/2/2 photos), so they need boundary tests with injected data.
- VIDEO-F2 (highest complexity, gated on Tim's data and URL decisions).

**Anti-features:** a persistent filmstrip, square-cropped thumbnails, prefilled message text from the URL, the same loop in header and inline, a reduced visual job in the PR path, a border line through Lake Constance.

**Defer (future):** DATA-F1, VIDEO-F1, PLAT-F3, PLAT-F4; a text-and-data-mining opt-out.

### Architecture Approach

Detail in `ARCHITECTURE.md`. `ci.yml` keeps the `changes` -> jobs -> `ci-ok` shape with a smaller job set; heavy jobs move to a dispatch-only `full-suite.yml`. Features are server-first: the root layout awaits `headers()`, so every route renders per request and server-read `searchParams` costs nothing extra (checked: `ARCHITECTURE.md` and `PITFALLS.md` agree; `FEATURES.md` assumes prerendered pages, and its arguments resting on that should not be used).

**Major components:**
1. `ci.yml` + `ci-ok.jq` + `selftest.mjs`: edited together; `check-ci-gate.mjs` rules 3 and 10 catch drift.
2. `full-suite.yml`, `audit-gate.mjs`, `client-js.mjs` plus baseline JSON: new.
3. Region page (`?layout=grid`, `?tag=`), `MiniPlate` as server children of `RegionRail`, pure logic in `lib/photos/*` for thresholds and parsing.
4. `/image-rights` at top level (never under `/photos/<x>`, which the proxy 404s and the modal intercepts).
5. Borders built inside `buildOverview` in `build-terrain.mjs` (a separate script's output would be swept).

### Critical Pitfalls

Detail in `PITFALLS.md` (31 items).

1. **Heavy suite inside `ci.yml`.** A manual run can post green `CI OK` without the dependency review. Use a separate workflow and add a guard rule that `ci.yml` triggers only on `push` and `pull_request` (D-02 is unenforced today).
2. **Production held forever.** A skip marker in a merge message, a push-only failure or a cancelled run leaves no green `CI OK`. Prove the push path on a `ci/20-*`/`ci/21-*` branch and watch the Vercel hold release after the merge. Add no `concurrency` block.
3. **Heavy coverage rots.** Record a full-suite run id and SHA in every feature VERIFICATION; run it before upgrades and Dependabot merges. `workflow_dispatch` works only once the file is on `main`.
4. **Ratchet blind spot.** A test excluded from every project still counts. Keep one config, select smoke by tag, and assert that the full-suite projects cover the whole listing.
5. **View-transition name collisions and sticky focus.** Duplicate names silently break the existing lightbox morph; a sticky plate can cover the LBOX-08 restored focus (WCAG 2.4.11).

Also: an audit gate with no escape path blocks every deploy when an advisory has no fix; the client-JS base must be reset before features, not after; `?view=grid` on `/photos` is a live 308.

## Where the Researchers Disagree

| # | Question | Position A | Position B | Recommendation |
|---|----------|-----------|-----------|----------------|
| 1 | Playwright 1.66 before or after the CI cut | ARCHITECTURE: CI cut first (Phase 20), upgrade second; every later phase pays about 5 min, not 21 | PITFALLS: upgrade first, so the full 3-engine and visual CI validates it on every push with the existing flow | **Before.** The upgrade phase is short, public-repo minutes are free, and the last old-pipeline run becomes a known-good heavy baseline |
| 2 | Lint and unit: one `checks` job or two | STACK: merge; saves about 1 job-minute, costs about 1 min wall | ARCHITECTURE: keep the two jobs | **Keep two.** Wall time is the stated target and fewer ids change in the guards. Fold `build` into the smoke job either way (all agree) |
| 3 | Smoke selection | ARCHITECTURE, FEATURES, PITFALLS: `@smoke` tag plus project | STACK: explicit `smoke/` folder if runtime creeps, so the set cannot grow silently | **Tags.** No renamed keys, no duplicated checks. Pin a minimum smoke list in a test. A service-worker smoke check needs its own override, because the proposed project blocks service workers |
| 4 | `concurrency` | STACK: cancel superseded runs, never cancel on `main`, group by PR or ref | PITFALLS: none, or key `main` by SHA | **None.** STACK's snippet groups `main` by ref, and GitHub still cancels a *pending* run in a group, which would red-flag a merge commit |
| 5 | Audit implementation | STACK: inline bash, 1 retry | ARCHITECTURE, PITFALLS: `audit-gate.mjs` with fixture selftests, 3 retries (PITFALLS) | **Script with fixtures**, retrying call errors only |
| 6 | Dependabot snippet | STACK: adds cooldown and security groups, keeps `include: scope` | PITFALLS: `include: scope` doubles the scope; Playwright must be excluded from every group | **STACK's shape, corrected:** drop `include: scope`, and add `@playwright/test` to `exclude-patterns` of the development security group (STACK's draft omits it) |
| 7 | Where the Pause fix goes, and how | FEATURES: early; play only while the control row is in view. ARCHITECTURE: region-page phase; CSS height cap | PITFALLS: first plan of the video phase | **Region-page phase, CSS width cap from window height** in `HeaderSlot`. It is a live defect and should not wait for 2027-01-19; the cap matches the todo and the milestone wording ("on the first screen"), whereas pausing off-screen does not put the button there; no client JS |
| 8 | Where VIDEO-F2 goes | All: last | PITFALLS adds: after the 2027-01-19 re-projection | **Last, gated on the re-projection** |
| 9 | `acquireLicensePage` target | STACK: `/contact` with prefill, or a rights-page anchor. ARCHITECTURE: either | FEATURES: per photo `/contact?photo=<slug>`. PITFALLS: contact page, and only if Tim agrees | **`license` -> `/image-rights`; `acquireLicensePage` -> `/contact?photo=<slug>`**, identical on the photo page and the gallery item; needs Tim's yes. Ship PHOTO-F1 and SEO-F1 together |
| 10 | PHOTO-F1 prefill | ARCHITECTURE: seed the message textarea; API unchanged | FEATURES, PITFALLS: separate "Regarding" field; message stays empty; API validates the slug | **Separate field.** A seeded message can satisfy the minimum length by itself. Server-side `searchParams` is fine (ARCHITECTURE); no client island needed |
| 11 | Grid state in the URL | ARCHITECTURE, STACK, PITFALLS: `?layout=grid` | FEATURES: no URL state in v2.2 | **`?layout=grid`**, server-read, `replace`, no history entry. FEATURES' objection assumed prerendering |
| 12 | Filters and lightbox stepping | FEATURES: filters only in the contact sheet; visitors expect filtered stepping | ARCHITECTURE: filter sequence and rail; lightbox steps the full region. PITFALLS: all surfaces follow or all ignore | **Filters only in grid view; lightbox steps the full region**, documented. This is a known UX compromise, so Tim decides |
| 13 | Clip URLs in the lightbox | FEATURES, ARCHITECTURE: a clip needs a slug (deep-link contract), with OG, sitemap, possibly `VideoObject` | PITFALLS: prefer no clip URL; show the clip on the photo it belongs to | **No clip URL** (smallest change), but settle it in discuss before planning; it conflicts with "arrows step onto the clip" |
| 14 | Borders output | STACK: path group inside the existing overview SVG, existing budget | ARCHITECTURE: separate hashed SVG mask with its own budget | **Separate file**, so it can be styled independently of the contours; keep the combined size within reason |

## Implications for Roadmap

Six phases, numbered from 20.

### Phase 20: Toolchain and baselines
**Rationale:** Validate the upgrade under the full CI, and fix the measuring points before any feature.
**Delivers:** `main` merged into the milestone line (merge commit; it is ahead today, including motion 15); Playwright 1.66.1 with every container tag; `@firefox-43967` and `FIREFOX_ONLY_TAGS` removed; approved re-baselines if any; committed client-JS script and new base; photo-page LCP budget (on-demand perf, median of 5); Home meta description; THREE.Clock re-check; real-Safari check run or retired; stale `.planning/codebase/` maps refreshed or labelled.
**Avoids:** Pitfalls 6, 9, 19, 25.

### Phase 21: Slim CI and CI policy
**Rationale:** Every later phase benefits; `full-suite.yml` must be on `main` before any of them can dispatch it. Merge this phase to `main` on its own.
**Delivers:** smoke project and tags, build-and-smoke job, `full-suite.yml`, `ci-ok.jq` and selftest constants, new guard rules (triggers, skip markers, concurrency), selftest gaps, `audit-gate.mjs`, Dependabot monthly and grouped, `check-visual-run.mjs` defaults and `e2e/visual/README.md`, CodeQL alerts, limit-probe print, dev-only advisories, `ci/*` branch deletion after Tim's OK (tag unmerged tips first).
**Avoids:** Pitfalls 1-5, 7, 8, 20-23, 26.
**Proof:** three timed runs at about 5 min; a red smoke test fails `CI OK`; a docs-only PR stays fast; push path proven on a `ci/**` branch; Vercel hold observed and released; full suite dispatched green.

### Phase 22: Region page refinements
**Rationale:** Server-first, about 0 B client JS, shared `RegionSequence` and rail surface.
**Delivers:** view-transition name registry (first plan), Pause fix, REGION-F2, PHOTO-F3, REGION-F1.
**Avoids:** Pitfalls 11-13, 24, 27. Needs a UI-SPEC (ui-ux-pro-max).

### Phase 23: Lightbox, enquiry and rights
**Rationale:** SEO-F1 can point at the PHOTO-F1 URL; the F3 index reuses the Phase 22 thumbnail grid and is the only real client-JS increase (estimated 1.5-3 KB).
**Delivers:** REGION-F3, PHOTO-F1, SEO-F1 (`/image-rights`, JSON-LD; the tests that pin "no license" are rewritten, not deleted), Prettier on the lightbox spec.
**Avoids:** Pitfalls 13, 16, 17, 30.

### Phase 24: Overview
**Rationale:** F4 and F5 both change `OverviewSheet`; generalise `DIAGONAL_REGION_PLATES` before touching it.
**Delivers:** generalised placement, borders data and rendering (REGION-F5), then the morph (REGION-F4).
**Avoids:** Pitfalls 10, 18.

### Phase 25: Drone loops in the sequence and lightbox
**Rationale:** Riskiest item; extends the stepping contract that Phase 23 builds on. Not before 2027-01-19.
**Delivers:** transfer re-projection first, then the data model (clip position and altitude), VIDEO-F2.
**Avoids:** Pitfalls 14, 15.

### Phase Ordering Rationale

- Upgrade before the cut; cut before features; `full-suite.yml` on `main` before any feature phase.
- Client-JS base before client-touching features.
- PHOTO-F1 before or with SEO-F1; thumbnail grid before the lightbox index; Pause fix before loops move.
- Phases 22-24 have no hard dependency on each other except the shared grid component (22 -> 23), so Phase 24 can move earlier if wanted.

### Research Flags

Need deeper research during planning:
- **Phase 21:** smoke membership, runtime and `--workers=2` stability; guard rule design.
- **Phase 24:** the morph target (the plate is below the first screen at 1440x800, so the morph could fly out of view), SVG snapshot behaviour, prefetch; border fidelity next to the contours.
- **Phase 25:** clip URL model, `VideoObject`, transfer, Firefox loop re-requests.

Standard patterns (skip research-phase):
- **Phase 20:** known upgrade and measurement procedures.
- **Phases 22 and 23:** the `/roadmap` URL-filter pattern and existing islands; UI-SPEC still required for 22.

## Open Decisions for Tim

| # | Decision | Options | Research leaning | Needed by |
|---|----------|---------|------------------|-----------|
| 1 | Phase order | Upgrade first / CI cut first | Upgrade first | Roadmap |
| 2 | How the CI phase reaches `main`, given the v2.1 close PR #170 had not merged at milestone start | Merge #170 first, then the CI PR / one combined path | Merge #170 first | Before Phase 21 |
| 3 | Periodic or path-triggered full suite (goes beyond "manual dispatch only") | Manual only / weekly schedule / non-required PR path filter | Offer the weekly schedule; your choice stands | Phase 21 |
| 4 | Audit escape hatch for an advisory with no fix | Expiring exception list with a guard / `overrides` pin or ledger row / none (Force Promote) | Expiring list, 30 days or less | Phase 21 |
| 5 | `dependency-review` severity | Keep `moderate` / match the audit at `high` | Keep `moderate` | Phase 21 |
| 6 | Dependabot details | Cooldown 7 days or the 3-day default; github-actions monthly too | 7 days; monthly for both | Phase 21 |
| 7 | New client-JS cap and per-feature allowance; photo-page LCP budget | Values set from the Phase 20 measurement | Set then | Phase 20 |
| 8 | Real-Safari Tab check | Run it / retire it | No research input | Phase 20 |
| 9 | Dev-only advisories | Fix / leave as warnings | No research input beyond "warn" | Phase 21 |
| 10 | Thresholds: thumbnail index | Around 12 (your earlier choice per FEATURES; confirm) | 12, one constant | Phase 23 |
| 11 | Thresholds: tag filters | Strict (2 values with 2+ photos each, 8+ photos: nothing shows today) / loose (any proper subset: Zermatt shows today) | Strict | Phase 22 |
| 12 | Threshold for the grid toggle | None, as specified / show from 6 photos (Zermatt only) | No researcher consensus; FEATURES suggests 6 | Phase 22 |
| 13 | Lightbox scope with a filter active | Full region / filtered set | Full region | Phase 22 |
| 14 | Pause-fix cap on all region pages | All / Saalfelden only (changes baselines) | All, for consistency | Phase 22 |
| 15 | `acquireLicensePage` at all, and its target | Contact with prefill / rights-page anchor / omit | Contact with prefill | Phase 23 |
| 16 | Image-rights page text | Your approval, word for word; map data excluded | Required | Phase 23 |
| 17 | Borders: lake and disputed areas (Mont Blanc, Lake Constance), neighbouring and microstate lines, country labels | Draw / omit / dash | No line through the lake, no country on disputed summits | Phase 24 |
| 18 | Morph target on short windows | Header locator / mini plate / only where the plate is visible / drop | Decide after a spike | Phase 24 |
| 19 | Clips: header or inline (one place per clip), and position/altitude data you supply | Keep header (keeps the LCP win: 2,088 ms vs 3,860 ms) / move inline | Decide per clip | Phase 25 |
| 20 | Clip URLs | None / own slug with OG, sitemap, `VideoObject` | None | Phase 25 |
| 21 | If no live page crosses a threshold | Ship dark / lower the threshold | Ship dark with tests | Phases 22-23 |

Separately, deleting the `ci/*` branches needs your explicit OK at the time.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Official docs and measurements. EuroGlobalMap licence unverified (fallback only). Smoke-job timings are projections |
| Features | MEDIUM | Specs and vendor docs HIGH; UX conventions and thresholds are judgement. Its prerendering assumption is wrong |
| Architecture | HIGH for CI and file touch points, MEDIUM for feature placement | Read from the repo. Client-JS estimates are LOW |
| Pitfalls | HIGH for repo-derived, MEDIUM for platform behaviour | SVG view-transition capture and Mont Blanc figures are LOW |

**Overall confidence:** MEDIUM-HIGH

### Gaps to Address

- **Browser versions in Playwright 1.66:** STACK says Chromium 160, PITFALLS says 161. Read them from the installed package in Phase 20.
- **Firefox fix for `@firefox-43967`:** issue closed, not confirmed in release notes; a full-suite run must prove it.
- **Thinly researched debt:** THREE.Clock, real Safari, Prettier on the lightbox spec and dev-only advisories got little or no research; scope them at planning.
- **Client-JS measurement:** check that Linux CI and local Windows builds give the same sum.
- **Smoke test count and widths:** proposals differ (1440 only vs 375 and 1440; about 30-60 tests). Settle by timing.
- **Transfer projection:** rests on zero recorded views; redo from 2027-01-19 and confirm Analytics records region pages.

## Sources

Full lists are in the four research files.

### Primary (HIGH confidence)
- Repository files and CI run 50888317817 timings
- GitHub Docs (workflow syntax, events, concurrency, Dependabot options), npm audit (also verified locally)
- Vercel Deployment Checks; Google image license metadata; WCAG 2.2.2; Next.js 16.5 bundled guides
- Natural Earth terms (extract measured); Eurostat GISCO terms; Playwright release notes

### Secondary (MEDIUM confidence)
- Cartographic and faceted-filter conventions; view-transition platform support; lightbox library defaults

### Tertiary (LOW confidence)
- EuroGlobalMap licence; SVG-internal view-transition capture; Mont Blanc dispute figures; intermittent `ENOAUDIT` reports

---
*Research completed: 2026-12-26*
*Ready for roadmap: yes*
