---
phase: "22"
slug: "region-page-refinements"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-30"
---

# Phase 22 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution. Seeded from `22-RESEARCH.md` § "Validation Architecture".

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

## Per-Requirement Verification Map

The per-task map is filled from the plans once they are checked. Until then this table is the contract each plan's `<verify>` blocks have to cover.

| Requirement | Behaviour | Test type | Command or file | File exists | Status |
|-------------|-----------|-----------|-----------------|-------------|--------|
| VIDEO-04 | Caption row at least 4 px inside the window with the box's edges, at 5 windows on 3 regions; button and ring on Saalfelden | e2e | `photos-region -g "first screen"` | ❌ W0 | ⬜ pending |
| VIDEO-04 | Floor 384 × 216; box and row fit after one scroll at 720 × 450 and 844 × 390; caption in at most two lines | e2e | `photos-region -g "first screen"` | ❌ W0 | ⬜ pending |
| VIDEO-04 | `sizes` strings and the two rem constants | unit | `lib/__tests__/image-sizes.test.ts` | ✅ edit | ⬜ pending |
| VIDEO-04 | CLS and axe on the region template | e2e, smoke | `e2e/audit.spec.ts` | ✅ | ⬜ pending |
| REGION-08 | Lit spot equals `data-rail-current` for every photo of every region | e2e | `photos-region -g "mini plate"` | ❌ W0 | ⬜ pending |
| REGION-08 | Height function at 13, 14 and 16 photos; every spot at least 8 px inside; stylesheet; `aria-hidden` | unit | `region-rail`, `MiniPlate.test.tsx` | ❌ W0 | ⬜ pending |
| REGION-08 | Restored focus in view with the plate shown, 1440 × 800 and 1024 × 768 | e2e | LBOX-08 matrix rows in `e2e/photos-lightbox.spec.ts` | ❌ W0 rows | ⬜ pending |
| REGION-09 | Parsing at 5 and 6 photos, wrong case, repeated value | unit | `region-layout` | ❌ W0 | ⬜ pending |
| REGION-09 | Switch by mouse and Enter: URL, history length, scroll, focus, no view transition | e2e | `photos-region -g "contact sheet"` | ❌ W0 | ⬜ pending |
| REGION-09 | Tiles: order, columns at 375, 768 and 1440, own ratio, number equal to the map's | e2e, unit | `photos-region`, `PhotoTile.test.tsx` | ❌ W0 | ⬜ pending |
| REGION-09 | A tile opens with the morph; the sheet stays after stepping and closing | e2e | `e2e/photos-lightbox.spec.ts` | ❌ W0 rows | ⬜ pending |
| REGION-09 | Status line text, `aria-current`, axe on the sheet at 3 widths | e2e | `e2e/audit.spec.ts` | ❌ W0 row | ⬜ pending |
| REGION-09 | `?layout=grid` is never redirected and adds no saved-pages row | unit | `proxy`, `saved-pages` | ❌ W0 rows | ⬜ pending |
| REGION-09 | No two surfaces on one page share a transition name | unit | `view-transition-names` | ❌ W0 | ⬜ pending |
| PHOTO-09 | Rule at 7 and 8 photos and at 1 and 2 per value; year and season judged apart | unit | `region-layout` | ❌ W0 | ⬜ pending |
| PHOTO-09 | Real data pins which regions show the switch and the filters | unit | `region-layout` | ❌ W0 | ⬜ pending |
| PHOTO-09 | Row, counts, disabled zero, empty result | component | `SheetFilters.test.tsx` | ❌ W0 | ⬜ pending |
| PHOTO-09 | Keyboard, axe, wrapping at 375 px, one current segment per group | e2e, injected | `e2e/photos-filters.spec.ts` | ❌ W0 | ⬜ pending |
| PHOTO-09 | Shown photo hidden by a filter: focus returns to the opened tile with its ring in view | e2e, unit | injected row, `lightbox-dialog.test.tsx` | ❌ W0 row | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `lib/__tests__/view-transition-names.test.tsx`
- [ ] `lib/__tests__/region-layout.test.ts`
- [ ] `components/photos/region/__tests__/{MiniPlate,LayoutSwitch,PhotoTile,SheetFilters}.test.tsx`
- [ ] `e2e/helpers/region-injection.ts`: nine injected photos and the route recipe, shared with Jest
- [ ] `e2e/photos-filters.spec.ts`
- [ ] New rows in `photos-region`, `photos-lightbox`, `audit`, `visual/routes`, `proxy.test.ts` and `saved-pages.test.ts`

No framework install is needed. Each file may be created by the plan whose behaviour it tests, before or together with that behaviour.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| The new and changed baselines show the intended picture | VIDEO-04, REGION-08, REGION-09 | Tim commits every PNG (D-23) | Compare each declared set with the UI-SPEC's "Visual Baselines" table before committing |
| Screen reader announces a switch once, from the count line | REGION-09 | Automated checks prove the live region and its text, not the speech | On Zermatt, choose "Contact sheet" with a screen reader on and listen for one announcement |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 120s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
