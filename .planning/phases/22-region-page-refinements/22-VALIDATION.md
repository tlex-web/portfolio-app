---
phase: "22"
slug: "region-page-refinements"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: false
wave_0_complete: true
created: "2026-12-30"
validated: "2026-12-31"
---

# Phase 22 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution. Seeded from `22-RESEARCH.md` § "Validation Architecture". Validated on 2026-12-31 on the code of `dec7c41`: all 19 requirement rows are covered; 2 of the 38 task rows lack one assertion each, so the phase counts as partial.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Jest 30.5.2 (jsdom) and Playwright 1.66.1 |
| **Config file** | `jest.config.js`, `playwright.config.ts` |
| **Quick run command** | `npx jest lib/__tests__/image-sizes.test.ts lib/__tests__/region-rail.test.ts components/photos` |
| **Full Jest** | `npm test` (2,956 tests on 2026-12-30) |
| **Local e2e** | `npm run build && npm run start`, then `PW_PROD=1 PW_REUSE=1 npx playwright test --project=chromium photos-region photos-lightbox` |
| **Full suite command** | `gh workflow run full-suite.yml --ref BRANCH -f part=all` (only the runs a plan names in advance, D-24) |
| **Estimated runtime** | Full Jest about 21 s; the 13 related spec files in Chromium about 87 s, plus the build |

A local production build rewrites the tracked `public/service-worker.js`. Restore it with `git checkout -- public/service-worker.js` before Jest runs or a commit is made, and stop the server by its own process id.

---

## Sampling Rate

- **After every task commit:** the quick run, plus `npm run type-check` when a signature changes
- **After every plan:** `npm run lint`, `npm test`, the related specs in Chromium against a production build, and `npm run budget:client-js`
- **Per visual cause:** one `visual-baselines` run and one `part=visual` run (D-23)
- **Before `/gsd-verify-work`:** one green `part=all` run, with run id, SHA and the client-JS figure recorded (D-26)
- **Max feedback latency:** 120 seconds locally; CI feedback is per named run

---

## Per-Task Verification Map

Filled from the 13 plans on 2026-12-30. Each plan has a wave of its own, so plan number and wave are the same. The full commands, each with its failing direction, stand in the plans; this table names what they run. "At least N tests" is a floor against rows that silently don't run. Where a task creates a Jest file, its command first checks that the file exists, because Jest accepts a missing path beside an existing one.

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 22-01-01 | 01 | 1 | REGION-08, REGION-09, PHOTO-09 | T-22-03 | The client-JS cap is raised in the open, alone in its commit | unit, build | `npm run budget:client-js` on a fresh build | ✅ | ✅ green |
| 22-01-02 | 01 | 1 | REGION-09 | T-22-02 | No transition name is mounted twice | unit, e2e | `npx jest lib/__tests__/view-transition-names.test.tsx`; build, then `playwright test --project=chromium photos-region photos-lightbox -g "morphs\|view-transition-name"` | ✅ | ✅ green |
| 22-01-03 | 01 | 1 | PHOTO-09, REGION-08 | T-22-01 | The focus selector takes only a known slug | unit, e2e | `npx jest components/photos/__tests__/lightbox-dialog.test.tsx`; related specs in Chromium on a fresh build, at least 448 tests; lint, types, Jest | ✅ edit | ⚠️ partial, see the gaps |
| 22-02-01 | 02 | 2 | VIDEO-04 | T-22-04 | N/A | unit, e2e | `npx jest lib/__tests__/image-sizes.test.ts`; build, then `playwright test --project=chromium photos-region -g "first screen"` | ✅ | ✅ green |
| 22-02-02 | 02 | 2 | VIDEO-04 | T-22-04 | N/A | e2e | build, then `playwright test --project=chromium photos-region -g "first screen"` | ✅ | ✅ green |
| 22-02-03 | 02 | 2 | VIDEO-04 | T-22-05 | Every expected picture is declared before the run | visual listing, e2e | `playwright test --project=visual-dark --list` (73); related specs in Chromium on a fresh build, at least 471 tests; lint, types, Jest | ✅ edit | ✅ green |
| 22-03-01 | 03 | 3 | VIDEO-04 | T-22-06, T-22-07, T-22-08 | The artifact is compared by blob hash outside the repository; one named run | CI, script | run 1 of 8, `visual-baselines.yml`; comparison script of the plan, which also counts edge pixels (at most 1,000, no 4 x 4 block) | ✅ | ✅ green |
| 22-03-02 | 03 | 3 | VIDEO-04 | T-22-07 | Only Tim commits PNGs | checkpoint | `check-snapshot-commit.mjs` on the newest PNG commit, which holds the set's named shot | ✅ | ✅ green |
| 22-03-03 | 03 | 3 | VIDEO-04 | T-22-08 | One named run | visual, CI | run 2 of 8, `full-suite.yml part=visual` | ✅ | ✅ green |
| 22-04-01 | 04 | 4 | REGION-08 | — | N/A | unit | `npx jest lib/__tests__/image-sizes.test.ts components/photos` | ✅ edit | ✅ green |
| 22-04-02 | 04 | 4 | REGION-08 | T-22-09, T-22-10 | The map shows rounded spots, never coordinates | e2e, unit | build, then `playwright test --project=chromium photos-region -g "mini plate"` | ✅ | ✅ green |
| 22-04-03 | 04 | 4 | REGION-08 | T-22-09, T-22-11 | The generated stylesheet passes the Content Security Policy | unit, e2e | `npx jest components/photos/region/__tests__/MiniPlate.test.tsx lib/__tests__/region-rail.test.ts`; related specs in Chromium on a fresh build, at least 479 tests; lint, types, Jest | ✅ | ✅ green |
| 22-05-01 | 05 | 5 | REGION-08 | T-22-12, T-22-13, T-22-14 | As 22-03-01 | CI, script | run 3 of 8, `visual-baselines.yml`; comparison script of the plan | ✅ | ✅ green |
| 22-05-02 | 05 | 5 | REGION-08 | T-22-13 | Only Tim commits PNGs | checkpoint | `check-snapshot-commit.mjs` on the newest PNG commit, which holds the set's named shot | ✅ | ✅ green |
| 22-05-03 | 05 | 5 | REGION-08 | T-22-14 | One named run | visual, CI | run 4 of 8, `full-suite.yml part=visual` | ✅ | ✅ green |
| 22-06-01 | 06 | 6 | REGION-09 | T-22-15, T-22-16 | Only the exact text `grid` selects the sheet | e2e, unit | build, then `playwright test --project=chromium photos-region -g "contact sheet"` | ✅ | ✅ green |
| 22-06-02 | 06 | 6 | REGION-09 | T-22-15, T-22-17 | Wrong case, repeats, markup and `__proto__` give the sequence; no client file reaches the layout model | unit | `npx jest lib/__tests__/region-layout.test.ts components/photos/region/__tests__/PhotoTile.test.tsx lib/__tests__/image-sizes.test.ts lib/__tests__/client-graph.test.ts` | ✅ | ✅ green |
| 22-06-03 | 06 | 6 | REGION-09 | T-22-15, T-22-17, T-22-18 | A script element in the query is neither run nor printed | e2e | related specs in Chromium on a fresh build, at least 488 tests; lint, types, Jest | ✅ | ✅ green |
| 22-07-01 | 07 | 7 | REGION-09 | T-22-19, T-22-20 | N/A | e2e | build, then `playwright test --project=chromium photos-region photos-lightbox -g "layout switch\|morphs"` | ✅ | ✅ green |
| 22-07-02 | 07 | 7 | REGION-09 | T-22-21 | No layout is prefetched | unit, e2e, human | `npx jest components/photos lib/__tests__/view-transition-names.test.tsx`; build, then `playwright test --project=chromium photos-region -g "layout switch\|Region sequence at"` | ✅ | ✅ green |
| 22-07-03 | 07 | 7 | REGION-09 | T-22-19 | A failed answer loads the link's own URL | e2e | related specs in Chromium on a fresh build, at least 505 tests; lint, types, Jest | ✅ | ✅ green |
| 22-08-01 | 08 | 8 | REGION-09 | T-22-23 | The 25 old smoke keys stay | e2e, smoke, unit | build, then `playwright test --project=chromium --project=smoke photos-lightbox -g "Contact sheet and lightbox"`; `npm run guard:tests`; a `?layout=grid` row in `proxy.test.ts` and `saved-pages.test.ts` | ✅ | ✅ green |
| 22-08-02 | 08 | 8 | REGION-08, REGION-09, PHOTO-09 | — | N/A | e2e | build, then `playwright test --project=chromium photos-lightbox -g "Focus on close stays in view"` (20 rows) | ✅ | ✅ green |
| 22-08-03 | 08 | 8 | REGION-09 | T-22-22 | A saved page never answers for another query | e2e, visual listing | `playwright test --project=visual-dark --list` (76); related specs in Chromium on a fresh build, at least 517 tests; lint, types, Jest | ✅ | ✅ green |
| 22-09-01 | 09 | 9 | REGION-09 | T-22-24, T-22-25, T-22-26 | As 22-03-01 | CI, script | run 5 of 8, `visual-baselines.yml`; comparison script of the plan, with the edge-pixel count of 22-03-01 | ✅ | ✅ green |
| 22-09-02 | 09 | 9 | REGION-09 | T-22-25 | Only Tim commits PNGs | checkpoint | `check-snapshot-commit.mjs` on the newest PNG commit, which holds the set's named shot | ✅ | ✅ green |
| 22-09-03 | 09 | 9 | REGION-09 | T-22-26 | One named run | visual, CI | run 6 of 8, `full-suite.yml part=visual` | ✅ | ✅ green |
| 22-10-01 | 10 | 10 | PHOTO-09 | T-22-28, T-22-29 | Production code never imports the made-up photos | component, unit | `npx jest components/photos lib/__tests__/client-graph.test.ts lib/__tests__/photo-routes.test.ts` | ✅ | ⚠️ partial, see the gaps |
| 22-10-02 | 10 | 10 | PHOTO-09 | T-22-27 | Only a region's own values pass | unit | `npx jest lib/__tests__/region-layout.test.ts lib/__tests__/regions.test.ts` | ✅ edit | ✅ green |
| 22-10-03 | 10 | 10 | PHOTO-09 | T-22-27, T-22-30 | The empty result prints labels, never a parameter | component, e2e | `npx jest components/photos lib`; related specs in Chromium on a fresh build, at least 517 tests; lint, types, Jest | ✅ | ✅ green |
| 22-11-01 | 11 | 11 | PHOTO-09 | T-22-32, T-22-33 | The helper throws unless it replaced exactly one section | e2e, injected | build, then `playwright test --project=chromium photos-filters` | ✅ | ✅ green |
| 22-11-02 | 11 | 11 | PHOTO-09 | T-22-32 | As 22-11-01 | e2e, injected | build, then `playwright test --project=chromium photos-filters` (8 rows) | ✅ | ✅ green |
| 22-11-03 | 11 | 11 | PHOTO-09 | T-22-31 | A crafted year runs nothing and prints nothing | e2e | related specs in Chromium on a fresh build, at least 528 tests; lint, types, Jest | ✅ | ✅ green |
| 22-12-01 | 12 | 12 | REGION-08, REGION-09, PHOTO-09 | T-22-34, T-22-35 | One named run | e2e, 3 engines | run 7 of 8, `full-suite.yml part=e2e`; each engine above its total of 2026-12-28 | ✅ | ✅ green |
| 22-12-02 | 12 | 12 | REGION-08, REGION-09, PHOTO-09 | T-22-34, T-22-35 | A further run needs Tim's quoted reply | e2e, unit | conclusion of run 7; lint, types, Jest | ✅ | ✅ green |
| 22-13-01 | 13 | 13 | all four | T-22-37, T-22-38 | The code review is settled and `main` is merged before the proof | script, unit, CI | review check of the plan (`22-REVIEW.md`, `22-REVIEW-FIX.md`); `npm run guard:tests`; CI on `ci/22-13` with the same total | ✅ | ✅ green |
| 22-13-02 | 13 | 13 | all four | T-22-36 | The pull request stays a draft | CI | `gh pr checks`: seven named jobs pass | ✅ | ✅ green |
| 22-13-03 | 13 | 13 | all four | T-22-36, T-22-37 | The record names the SHA of the merged code; every started run is counted | full suite | run 8 of 8, `full-suite.yml part=all`; runs on `ci/22-*` equal the eight plus every `Repeat run:` and `Extra run:` id | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ partial*

---

## Per-Requirement Verification Map

This table is the contract the plans' `<verify>` blocks cover. One row is proven in another way than it says: the injected page of 22-11 runs no scripts, so no lightbox can open on it. The case "shown photo hidden by a filter" is therefore tested on the live contact sheet with that tile's hook removed (22-08-02) and in Jest (22-01-03). For the same reason no browser shows that a filter change starts no view transition: Jest checks the transition type of the filter links (22-10-03), the layout switch with the same link is watched in the browser (22-07-01), and VERIFICATION says so.

| Requirement | Behaviour | Test type | Command or file | File exists | Status |
|-------------|-----------|-----------|-----------------|-------------|--------|
| VIDEO-04 | Caption row at least 4 px inside the window with the box's edges, at 5 windows on 3 regions; button and ring on Saalfelden | e2e | `photos-region -g "first screen"` | ✅ | ✅ green |
| VIDEO-04 | Floor 384 × 216; box and row fit after one scroll at 720 × 450 and 844 × 390; caption in at most two lines | e2e | `photos-region -g "first screen"` | ✅ | ✅ green |
| VIDEO-04 | `sizes` strings and the two rem constants | unit | `lib/__tests__/image-sizes.test.ts` | ✅ edit | ✅ green |
| VIDEO-04 | CLS and axe on the region template | e2e, smoke | `e2e/audit.spec.ts` | ✅ | ✅ green |
| REGION-08 | Lit spot equals `data-rail-current` for every photo of every region | e2e | `photos-region -g "mini plate"` | ✅ | ✅ green |
| REGION-08 | Height function at 13, 14 and 16 photos; every spot at least 8 px inside; stylesheet; `aria-hidden` | unit | `region-rail`, `MiniPlate.test.tsx` | ✅ | ✅ green |
| REGION-08 | Restored focus in view with the plate shown, 1440 × 800 and 1024 × 768 | e2e | LBOX-08 matrix rows in `e2e/photos-lightbox.spec.ts` | ✅ | ✅ green |
| REGION-09 | Parsing at 5 and 6 photos, wrong case, repeated value | unit | `region-layout` | ✅ | ✅ green |
| REGION-09 | Switch by mouse and Enter: URL, history length, scroll, focus, no view transition | e2e | `photos-region -g "contact sheet"` | ✅ | ✅ green |
| REGION-09 | Tiles: order, columns at 375, 768 and 1440, own ratio, number equal to the map's | e2e, unit | `photos-region`, `PhotoTile.test.tsx` | ✅ | ✅ green |
| REGION-09 | A tile opens with the morph; the sheet stays after stepping and closing | e2e | `e2e/photos-lightbox.spec.ts` | ✅ | ✅ green |
| REGION-09 | Status line text, `aria-current`, axe on the sheet at 3 widths | e2e | `e2e/audit.spec.ts` | ✅ | ✅ green |
| REGION-09 | `?layout=grid` is never redirected and adds no saved-pages row | unit | `proxy`, `saved-pages` | ✅ | ✅ green |
| REGION-09 | No two surfaces on one page share a transition name | unit | `view-transition-names` | ✅ | ✅ green |
| PHOTO-09 | Rule at 7 and 8 photos and at 1 and 2 per value; year and season judged apart | unit | `region-layout` | ✅ | ✅ green |
| PHOTO-09 | Real data pins which regions show the switch and the filters | unit | `region-layout` | ✅ | ✅ green |
| PHOTO-09 | Row, counts, disabled zero, empty result | component | `SheetFilters.test.tsx` | ✅ | ✅ green |
| PHOTO-09 | Keyboard, axe, wrapping at 375 px, one current segment per group | e2e, injected | `e2e/photos-filters.spec.ts` | ✅ | ✅ green |
| PHOTO-09 | Shown photo hidden by a filter: focus returns to the opened tile with its ring in view | e2e, unit | injected row, `lightbox-dialog.test.tsx` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ partial*

---

## Wave 0 Requirements

- [x] `lib/__tests__/view-transition-names.test.tsx`
- [x] `lib/__tests__/region-layout.test.ts`
- [x] `components/photos/region/__tests__/{MiniPlate,LayoutSwitch,PhotoTile,SheetFilters}.test.tsx`
- [x] `e2e/helpers/region-injection.ts`: nine injected photos and the route recipe, shared with Jest
- [x] `e2e/photos-filters.spec.ts`
- [x] New rows in `photos-region`, `photos-lightbox`, `audit`, `visual/routes`, `proxy.test.ts` and `saved-pages.test.ts`

No framework install is needed. Each file may be created by the plan whose behaviour it tests, before or together with that behaviour.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| The new and changed baselines show the intended picture | VIDEO-04, REGION-08, REGION-09 | Tim commits every PNG (D-23) | Compare each declared set with the UI-SPEC's "Visual Baselines" table before committing |
| Screen reader announces a switch once, from the count line | REGION-09 | Automated checks prove the live region and its text, not the speech | On Zermatt, choose "Contact sheet" with a screen reader on and listen for one announcement |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 120s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-31 as partial; two assertions are open (below)

---

## Gaps of the Validation

Both hold in the code today. Only the test that would notice a later mistake is missing. They are in `deferred-items.md` for Phase 23, because a changed test would make the phase's closing run (52855993003 on `dec7c41`) stale.

| Task | What no test asserts | Why it holds today | Test to add |
|------|----------------------|--------------------|-------------|
| 22-01-03 (T-22-01) | that `restoreFocus` escapes a crafted slug in its selector | `markOf` calls `cssEscape` (`components/photos/LightboxDialog.tsx:155`), which has its own tests, and slugs come from known routes only | `lightbox-dialog.test.tsx`: a slug with `"],[data-photo-id="x` matches no mark and the h1 gets the focus |
| 22-10-01 (T-22-29) | that production code never imports the made-up photos | only `SheetFilters.test.tsx`, `map-jumps.test.tsx` and `photos-filters.spec.ts` import `e2e/helpers/region-injection.ts` | a scan of `app/`, `components/`, `lib/`, `data/` and `proxy.ts` without `__tests__` that finds no import from `e2e/` |

## What Runs in Chromium Only

- The layout-shift checks (only Chromium reports layout shifts); axe runs in all three engines
- The morph from a tile, and 18 of the 20 rows for the focus after closing the lightbox
- The offline press on "Contact sheet", and all pictures

The screen-reader check of the manual list has not been done yet.

## Validation Audit 2026-12-30

| Metric | Count |
|---|---|
| Gaps found | 2 |
| Resolved | 0 |
| Escalated | 2 |
