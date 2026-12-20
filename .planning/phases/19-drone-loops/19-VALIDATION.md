---
phase: "19"
slug: "drone-loops"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-19"
validated: "2026-12-19"
---

# Phase 19 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.
> Seeded from `19-RESEARCH.md` § Validation Architecture. The planner filled in the task IDs, waves and threat references on 2026-12-19.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Jest 30.5 (`next/jest`, jsdom) and Playwright 1.65 (Chromium, Firefox and WebKit) |
| **Config file** | `jest.config.js`, `playwright.config.ts` |
| **Quick run command** | `npx jest <touched test paths> && npm run type-check` |
| **Full suite command** | `npm run type-check && npm test && npm run lint`, then `PW_PROD=1 npx playwright test e2e/photos-region.spec.ts e2e/demo-clip.spec.ts e2e/audit.spec.ts --project=chromium --project=firefox; s=$?; git restore public/service-worker.js; exit $s` |
| **Estimated runtime** | ~60 s for the per-task loop; several minutes for full Jest and for the touched Playwright specs |

`npm run build` rewrites the tracked `public/service-worker.js`. Run `git restore public/service-worker.js` after every build.

**Known local flake:** `audit.spec.ts` on `/offline` in Firefox crashes on this machine ("Page crashed") and passes in CI, so local audit runs use Chromium.

**Codec rule (D-22 as corrected):** no test asserts playback, and no test relies on a missing H.264 codec. State tests stub `play()`, abort the MP4 route or use a gate.

---

## Sampling Rate

- **After every task commit:** the quick run command, plus `node scripts/ci/check-snapshot-commit.mjs --none`
- **After every plan wave:** `npm test && npm run lint`, plus the touched Playwright specs in Chromium and Firefox
- **Before `/gsd-verify-work`:** full suite green on a `ci/19-*` push, then the declared visual and perf dispatches
- **Max feedback latency:** ~60 s for the per-task loop

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 19-05-T1, 19-05-T2 | 19-05 | 5 | VIDEO-01 | T-19-15 | Glyph and name come from one value; press, refusal, abort, failure (the error event and a `NotSupportedError` rejection), live reduced motion, P4 and P5 follow the UI-SPEC state table; a stale promise or frame callback changes nothing | unit | `npx jest components/photos/region/__tests__/DroneLoop.test.tsx` | ✅ (created in 19-05-T1) | ✅ green |
| 19-01-T2, 19-04-T1 | 19-01, 19-04 | 1, 4 | VIDEO-01 | — | A region without a loop renders exactly today's `HeaderSlot` markup | unit | `npx jest components/photos/region/__tests__/HeaderSlot.test.tsx` | ✅ (created in 19-01-T2) | ✅ green |
| 19-04-T1, 19-04-T2, 19-05-T1, 19-06-T1 | 19-04, 19-05, 19-06 | 4, 5, 6 | VIDEO-01 | T-19-14, T-19-23 | Reduced motion and Save-Data: Play, no `src`, no MP4 request; S2 under a stubbed `play()`; S6 under an aborted route; a missing poster leaves the box without broken-image text; caption row 44 px with at most 2 lines at 320 and 375 px | e2e | `PW_PROD=1 npx playwright test e2e/photos-region.spec.ts --project=chromium --project=firefox; s=$?; git restore public/service-worker.js; exit $s` | ✅ extend | ✅ green |
| 19-05-T1 | 19-05 | 5 | VIDEO-01 | — | `PauseIcon` and `PlayIcon` equal Phosphor's markup | unit | `npx jest components/icons/__tests__/inline-phosphor.test.tsx` | ✅ extend | ✅ green |
| 19-02-T1, 19-02-T2 | 19-02 | 2 | VIDEO-02 | T-19-04, T-19-05 | Per-id caps at their exact boundaries; schema and guard agree; `MAX_CLIP_BYTES` unchanged; `cut` arguments unchanged; loop graph derived from start and duration | unit | `npx jest data/__tests__/media-manifest.test.ts` | ✅ extend | ✅ green |
| 19-02-T3 | 19-02 | 2 | VIDEO-02 | T-19-03 | A DJI-shaped clip and over-cap clips fail the guard | selftest | `npm run guard:selftest` | ✅ extend | ✅ green |
| 19-03-T1 | 19-03 | 3 | VIDEO-02 | T-19-06, T-19-07 | The committed files pass the pipeline check and the served-asset guard; the MP4 is the approved encode, committed once; the coin-flip files are unchanged | guard | `npm run clip:derive -- --check && npm run guard:images` | ✅ | ✅ green |
| 19-03-T3 | 19-03 | 3 | VIDEO-02 | T-19-08 | The projection recomputes from its own inputs, uses the manifest's bytes and stays at or under 50 GB a month | script | the `Inputs (JSON)` check in 19-03-PLAN Task 3 | ✅ (created in 19-03-T3) | ✅ green |
| 19-04-T1, 19-04-T2 | 19-04 | 4 | VIDEO-03 | T-19-11, T-19-12 | Title at most 40 characters with no word over 15; description required, at most 220; the loop's clip exists in the manifest; the strings are Tim's, character for character | unit | `npx jest lib/__tests__/regions.test.ts data/__tests__/photo-map.test.ts` | ✅ extend | ✅ green |
| 19-04-T1, 19-04-T2 | 19-04 | 4 | VIDEO-03 | — | `<video>` is named by the title and described by the description, both present without JS | e2e | `PW_PROD=1 npx playwright test e2e/photos-region.spec.ts --project=chromium --project=firefox; s=$?; git restore public/service-worker.js; exit $s` | ✅ extend | ✅ green |
| 19-07-T1, 19-07-T2, 19-07-T3, 19-08-T1 | 19-07, 19-08 | 7, 8 | VIDEO-01 (D-21) | T-19-17 | Only the Saalfelden region shots change | visual | the declared `ci/19-07` visual dispatch and the file-name check in 19-07-PLAN Task 2; `node scripts/ci/check-snapshot-commit.mjs --sha <tim sha> --some --allow region` on Tim's PNG commit | ✅ | ✅ green |
| 19-01-T1, 19-06-T2, 19-08-T1, 19-08-T2 | 19-01, 19-06, 19-08 | 1, 6, 8 | VIDEO-01 (D-05) | T-19-02, T-19-21 | Saalfelden's poster LCP is no slower than its cover's in the same test setup, and the poster stays the LCP element with the loop playing; Zermatt is at most 1300 ms (Tim, 2026-12-19, in 19-03; 1280 ms before) | perf | the one-sample local run in 19-06-PLAN Task 2 and 19-08-PLAN Task 1 (LCP element only); the declared perf dispatches on `ci/19-01` (cover) and `ci/19-08` (poster), compared by the last check in 19-08-PLAN Task 2 | ✅ extend | ✅ green |
| 19-01-T1, 19-06-T2, 19-08-T1, 19-08-T2 | 19-01, 19-06, 19-08 | 1, 6, 8 | all (D-23) | T-19-16 | Client JS at most phase base + 4,096 B; HOME-08 holds; the registry and the manifest stay off the client graph | build, perf, unit | `npm run build`, then sum `.next/static/chunks/**/*.js`; the perf dispatch; `npx jest lib/__tests__/client-graph.test.ts` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

**Cross-check at validate-phase (2026-12-19).** Every row was matched to tests that exist at the tip. S0 to S6, P4 and P5 each have at least one named row in `DroneLoop.test.tsx`, and the gates, the failed film and the missing poster have browser rows in `e2e/photos-region.spec.ts`. All of them ran green: 2,911 Jest tests in 131 suites at `9345d59`, and CI run 50535772682 at `dd5e6eb` (E2E chromium 804, firefox 707, webkit 710, visual 140). Only docs commits separate the two. No test asserts playback (D-22), so how the loop looks while it plays is manual and listed below.

---

## Wave 0 Requirements

- [x] `components/photos/region/__tests__/HeaderSlot.test.tsx`: pin today's markup **before** `HeaderSlot` changes (19-01-T2)
- [x] `components/photos/region/__tests__/DroneLoop.test.tsx`: jsdom has no `play`, `pause` or `requestVideoFrameCallback`, so stub them (19-05-T1, before the island)
- [x] The `cut` argument pin, written before `encodeArgs` is split (19-02-T1)
- [x] A Saalfelden sample in `e2e/perf/photo-baseline.spec.ts`, recorded **before** the poster replaces the cover (the D-05 amendment needs both numbers from one setup; 19-01-T1)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Poster to first frame shows no step (A8); the loop runs past its loop point; Low Power Mode leaves poster plus Play; switching apps and back resumes | VIDEO-01 | No iPhone or real Safari here | 19-07-T3: Tim opens the preview's Saalfelden region page on an iPhone, normally and in Low Power Mode. If the push gave no usable preview, the same message tells him how to start a deployment of that commit from his Vercel dashboard |
| No GPS, XMP, location or device tag in the committed MP4 | VIDEO-02 | ExifTool is a local tool, not a CI dependency | 19-03-T1: ExifTool 13.69 on the committed file, output in the SUMMARY |
| Transfer projection | VIDEO-02 | The usage numbers are only in Tim's Vercel dashboard | 19-03-T2: Tim reads the last 30 days of Fast Data Transfer and of `/photos` views (D-13 as amended); 19-03-T3 checks the sum |
| Client JS stays at or under the phase cap of 1,832,017 B (phase base 1,827,921 B + 4,096 B) | all (D-23, budget) | The cap belongs to this phase alone, so a fixed CI number would need resetting in each phase. Phase 18 had the same case and Tim chose "Mark manual-only (Recommended)" there (2026-11-26); that precedent is applied here, and Tim was not asked again. The part that keeps the registry and the manifest off the client graph is automated in `lib/__tests__/client-graph.test.ts` | `rm -rf .next/static && npm run build`, byte-sum `.next/static/chunks/**/*.js`, compare with the cap, then `git restore public/service-worker.js`. Measured at the tip: 1,832,008 B in 21 files, 9 B under |
| Flight title, description, control names and failure line | VIDEO-03 | Word-for-word approval (D-17) | 19-03-T2: one checkpoint with the usage numbers; 19-04, 19-05 and 19-06 compare the code with his reply |

A3, A5, A6, A7 and A10 were checked by Tim on the research encode on 2026-12-19 ("Looks good"). They need another look only if the shipped file's sha256 differs from the one in D-09.

**Results:** the iPhone and desktop checks are in 19-07-SUMMARY (six `Loop check` lines, all passed, with Tim's replies word for word). ExifTool's output, the usage numbers and the reply about the texts are in 19-03-SUMMARY.

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies (except the two checkpoints, 19-03-T2 and 19-07-T3, whose checks are under Manual-Only)
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 60 s (22 s at the tip for the region, icon, registry, manifest and client-graph suites plus type-check)
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-19 by /gsd-validate-phase 19: 13 rows covered, 0 partial, 0 missing, 5 manual-only checks (the client-JS cap by Phase 18's precedent).

## Validation Audit 2026-12-19

| Metric | Count |
|---|---|
| Gaps found | 1 |
| Resolved | 0 |
| Escalated | 0 |
| Manual-only (Phase 18 precedent) | 1 |
| Covered | 13 |
