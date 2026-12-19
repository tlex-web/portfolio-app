---
phase: "19"
slug: "drone-loops"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-19"
---

# Phase 19 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.
> Seeded from `19-RESEARCH.md` § Validation Architecture. The planner fills in task IDs; until then, rows are keyed by requirement.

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
| TBD | TBD | TBD | VIDEO-01 | — | Glyph and name come from one value; press, refusal, abort, failure, live reduced motion, P4 and P5 follow the UI-SPEC state table | unit | `npx jest components/photos/region/__tests__/DroneLoop.test.tsx` | ❌ W0 | ⬜ pending |
| TBD | TBD | TBD | VIDEO-01 | — | A region without a loop renders exactly today's `HeaderSlot` markup | unit | `npx jest components/photos/region/__tests__/HeaderSlot.test.tsx` | ❌ W0 | ⬜ pending |
| TBD | TBD | TBD | VIDEO-01 | — | Reduced motion and Save-Data: Play, no `src`, no MP4 request; S2 under a stubbed `play()`; S6 under an aborted route; caption row 44 px with at most 2 lines at 320 and 375 px | e2e | `PW_PROD=1 npx playwright test e2e/photos-region.spec.ts --project=chromium --project=firefox; s=$?; git restore public/service-worker.js; exit $s` | ✅ extend | ⬜ pending |
| TBD | TBD | TBD | VIDEO-01 | — | `PauseIcon` and `PlayIcon` equal Phosphor's markup | unit | `npx jest components/icons/__tests__/inline-phosphor.test.tsx` | ✅ extend | ⬜ pending |
| TBD | TBD | TBD | VIDEO-02 | T-19 (transfer) | Per-id caps; schema and guard agree; `MAX_CLIP_BYTES` unchanged; `cut` arguments unchanged; loop graph derived from start and duration | unit | `npx jest data/__tests__/media-manifest.test.ts` | ✅ extend | ⬜ pending |
| TBD | TBD | TBD | VIDEO-02 | T-19 (location leak) | A DJI-shaped clip and over-cap clips fail the guard | selftest | `npm run guard:selftest` | ✅ extend | ⬜ pending |
| TBD | TBD | TBD | VIDEO-02 | T-19 (location leak) | The committed files pass the pipeline check and the served-asset guard; the coin-flip files are unchanged | guard | `npm run clip:derive -- --check && npm run guard:images` | ✅ | ⬜ pending |
| TBD | TBD | TBD | VIDEO-03 | — | Title at most 40 characters with no word over 15; description required, at most 220; the loop's clip exists in the manifest | unit | `npx jest lib/__tests__/regions.test.ts data/__tests__/photo-map.test.ts` | ✅ extend | ⬜ pending |
| TBD | TBD | TBD | VIDEO-03 | — | `<video>` is named by the title and described by the description, both present without JS | e2e | `PW_PROD=1 npx playwright test e2e/photos-region.spec.ts --project=chromium --project=firefox; s=$?; git restore public/service-worker.js; exit $s` | ✅ extend | ⬜ pending |
| TBD | TBD | TBD | VIDEO-01 (D-21) | — | Only the Saalfelden region shots change | visual | the declared `ci/19-*` visual dispatch; `node scripts/ci/check-snapshot-commit.mjs --allow <slug>` on Tim's PNG commit | ✅ | ⬜ pending |
| TBD | TBD | TBD | VIDEO-01 (D-05) | — | Saalfelden's poster LCP is no slower than its cover's in the same test setup; Zermatt keeps its 1280 ms check | perf | the declared perf dispatch (`e2e/perf/photo-baseline.spec.ts`) | ✅ extend | ⬜ pending |
| TBD | TBD | TBD | all (D-23) | — | Client JS at most phase base + 4,096 B; HOME-08 holds; the registry stays off the client graph | build, perf, unit | `npm run build`, then sum `.next/static/chunks/**/*.js`; the perf dispatch; `npx jest lib/__tests__/client-graph.test.ts` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `components/photos/region/__tests__/HeaderSlot.test.tsx`: pin today's markup **before** `HeaderSlot` changes
- [ ] `components/photos/region/__tests__/DroneLoop.test.tsx`: jsdom has no `play`, `pause` or `requestVideoFrameCallback`, so stub them
- [ ] The `cut` argument pin, written before `encodeArgs` is split
- [ ] A Saalfelden sample in `e2e/perf/photo-baseline.spec.ts`, recorded **before** the poster replaces the cover (the D-05 amendment needs both numbers from one setup)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Poster to first frame shows no step (A8); the loop runs past its loop point; Low Power Mode leaves poster plus Play; switching apps and back resumes | VIDEO-01 | No iPhone or real Safari here | Tim opens the Saalfelden region page on an iPhone, normally and in Low Power Mode |
| No GPS, XMP, location or device tag in the committed MP4 | VIDEO-02 | ExifTool is a local tool, not a CI dependency | Run ExifTool 13.69 on the committed file and record the output in the SUMMARY |
| Transfer projection | VIDEO-02 | The usage numbers are only in Tim's Vercel dashboard | Tim reads the last 30 days of Fast Data Transfer and of `/photos` views (D-13 as amended) |
| Flight title, description, control names and failure line | VIDEO-03 | Word-for-word approval (D-17) | Copy checkpoint |

A3, A5, A6, A7 and A10 were checked by Tim on the research encode on 2026-12-19 ("Looks good"). They need another look only if the shipped file's sha256 differs from the one in D-09.

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 60 s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
