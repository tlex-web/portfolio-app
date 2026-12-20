---
phase: 19-drone-loops
verified: 2026-12-19T21:22:16Z
status: passed
score: 3/3 roadmap success criteria verified (plus 14 plan-level truths checked, none failed)
covered_files:
  - ".planning/phases/19-drone-loops/19-01-PLAN.md"
  - ".planning/phases/19-drone-loops/19-01-SUMMARY.md"
  - ".planning/phases/19-drone-loops/19-02-PLAN.md"
  - ".planning/phases/19-drone-loops/19-02-SUMMARY.md"
  - ".planning/phases/19-drone-loops/19-03-PLAN.md"
  - ".planning/phases/19-drone-loops/19-03-SUMMARY.md"
  - ".planning/phases/19-drone-loops/19-04-PLAN.md"
  - ".planning/phases/19-drone-loops/19-04-SUMMARY.md"
  - ".planning/phases/19-drone-loops/19-05-PLAN.md"
  - ".planning/phases/19-drone-loops/19-05-SUMMARY.md"
  - ".planning/phases/19-drone-loops/19-06-PLAN.md"
  - ".planning/phases/19-drone-loops/19-06-SUMMARY.md"
  - ".planning/phases/19-drone-loops/19-07-PLAN.md"
  - ".planning/phases/19-drone-loops/19-07-SUMMARY.md"
  - ".planning/phases/19-drone-loops/19-08-PLAN.md"
  - ".planning/phases/19-drone-loops/19-08-SUMMARY.md"
  - "components/icons/__tests__/inline-phosphor.test.tsx"
  - "components/icons/inline-phosphor.tsx"
  - "components/photos/region/DroneLoop.tsx"
  - "components/photos/region/HeaderSlot.tsx"
  - "components/photos/region/__tests__/DroneLoop.test.tsx"
  - "components/photos/region/__tests__/HeaderSlot.test.tsx"
  - "data/__tests__/media-manifest.test.ts"
  - "data/__tests__/photo-map.test.ts"
  - "data/generated/media-manifest.ts"
  - "data/media/clips.json"
  - "data/regions/regions.json"
  - "data/schemas/media-manifest.ts"
  - "data/schemas/region.ts"
  - "e2e/perf/photo-baseline.spec.ts"
  - "e2e/photos-region.spec.ts"
  - "e2e/photos-sweep.spec.ts"
  - "e2e/visual/README.md"
  - "e2e/visual/routes.spec.ts"
  - "lib/__tests__/client-graph.test.ts"
  - "lib/__tests__/regions.test.ts"
  - "lib/regions.ts"
  - "public/media/saalfelden-loop.e18517c7ed.mp4"
  - "scripts/guards/check-served-images.mjs"
  - "scripts/guards/selftest.mjs"
  - "scripts/media/build-clip.mjs"
  - "scripts/media/lib/clip-args.mjs"
covered_digest: "v4:sha256:74f3050b0ebdafdfc5de724a7b604a0c1057bdb62c4a3026a5058607cbfa0737"
behavior_unverified: 0
overrides_applied: 0
re_verification: none (initial verification)
---

# Phase 19: Drone Loops Verification Report

**Phase Goal:** A region page can open with a short, silent drone flight that leaks no location, never plays against a visitor's motion or data preferences, and stays well inside the hosting budget.
**Verified:** 2026-12-19, at HEAD `5351b6e` on `gsd/phase-19-drone-loops`
**Status:** passed
**Re-verification:** No, initial verification

The verdict comes from the code, the tests, git history and the run logs. SUMMARY claims were checked against them, not taken from them.

**CI on the tip.** Run 50540790715 (`ci/19-review-fixes`, commit `5351b6e`) was still `in_progress` when this report was written. No result is claimed for it. The orchestrator must check it before the phase is completed. The green CI and perf runs below are on `dd5e6eb` (and `879571e` for the cover run). The three review-fix commits after that touched one comment in a client file and test/schema rows. The review-fix report records the 21 client chunks as byte-identical to the build before the fixes. I re-derived the client-JS sum from the finished `.next` build of HEAD (see Truth 3.6).

## Goal Achievement

### Success criteria (the roadmap contract)

| # | Success criterion | Status | Evidence |
|---|---|---|---|
| 1 | At least one region page shows one silent drone loop in a fixed slot near its header: the poster shows first, a visible pause control stops it, and it does not play under reduced motion or Save-Data | VERIFIED (with one recorded caveat, below) | See SC1 |
| 2 | Each loop has a text alternative that describes what the flight shows | VERIFIED | See SC2 |
| 3 | Loops are served same-origin through the clip pipeline with no location or telemetry metadata (the served-asset guard checks the shipped file), each within a per-clip byte budget fixed after encoding one real clip, and a written transfer projection shows the site stays well inside the Vercel Hobby limit | VERIFIED | See SC3 |

**Score:** 3/3 verified. `behavior_unverified: 0`: every behavior-dependent truth (gates, in-view rules, pause/resume, refusal, failure) has a passing behavioral test, not only symbol presence.

### SC1: silent loop, poster first, pause control, motion and data gates

**One loop, fixed slot, silent.**
- `data/regions/regions.json:23-27` gives Saalfelden one `loop`. `lib/regions.ts:318` `regionLoop(id)` resolves it against the media manifest at module load.
- `components/photos/region/HeaderSlot.tsx:41-71` branches on `regionLoop`. A region without a loop falls through to the unchanged cover markup (lines 75-108). `HeaderSlot.test.tsx` pins that markup for all three regions (19-01's pin, still passing).
- `DroneLoop.tsx:200-226`: the 16:9 `aspect-video bg-gallery` box, the `<video muted loop playsInline preload="none">`, and `h-11` caption row with the 44 px `data-header-control`. The built file has one video stream and no audio (ffprobe: `nb_streams 1`, `h264`, 1280x720, 298 frames, 9.943 s).

**Poster first.**
- The poster is a responsive `<picture>` (AVIF/WebP at 640, 1088, 1280 px), eager and `fetchPriority="high"` (`HeaderSlot.tsx:54-69`). The `<video>` has no `poster` attribute and no `src` in the server HTML, and sits at `opacity-0` until a frame has played (`DroneLoop.tsx:224`).
- 19-DOM-VERIFY (live DOM, production build) confirms: one `video`, no `src`, no `source` child, no `autoplay`.

**Visible pause control that stops it.**
- A native `<button type="button">`, 44x44, glyph and accessible name swap together (`Pause drone flight` / `Play drone flight`), no `aria-pressed` (`DroneLoop.tsx:235-244`). It is always drawn (no hover-reveal), never over the picture, and keyboard-operable (DOM-VERIFY: Enter and Space toggled it, focus kept).
- The visitor's pause beats scroll-in resume (state logic `DroneLoop.tsx:112-149`, covered by `DroneLoop.test.tsx`).

**No play under reduced motion or Save-Data.**
- `gatedNow()` (`DroneLoop.tsx:33-35`) reads `prefers-reduced-motion` first, then `navigator.connection.saveData === true`, as `lib/ascent/capability.ts` orders them. Under a gate `choice` resolves to `false`, so `running` is false and `video.src` is never set.
- Real-browser rows: `e2e/photos-region.spec.ts:1110` ("Drone loop gates and failure (VIDEO-01)") covers reduced motion, Save-Data, a refused `play()`, a failed MP4 and a missing poster, with no src and no MP4 request in 2 s of idle. CI run 50535772682 on `dd5e6eb`: Chromium 804, Firefox 707, WebKit 710 passed.
- Unit rows (`DroneLoop.test.tsx`, which I ran: 8 suites, 264 tests, all passed, with the media element faked). No row asserts real playback (D-22).
- Live toggle of reduced motion is handled at `DroneLoop.tsx:135-143` (pause, back to poster, switching it off starts nothing).

**Human checks, on record and not repeated here.** Tim passed A1-A5 on the iPhone and B on the desktop (19-07-SUMMARY lines 219-239; replies "pushed", "A passes", "B as well"). Nothing they covered has changed since: the client chunks and the media files are the same (sha256 below).

**Caveat on "visible", stated openly.** The button is visible in the sense of always drawn and never hidden. It is not always on the first screen. The UI review measured it at 1440 px width: the button spans y = 889-933, so 0 px shows on windows of 768-800 px height, 11 px at 900 px, and all 44 px from 1000 px. On phones (375 px) it is on the first screen (y = 586 of 812). The loop starts by itself once a quarter of the box is in view, so on a low desktop window it can play while the control is one short scroll away. Reduced motion and Save-Data never autoplay, so those visitors are not affected.

My judgment: the criterion asks for a visible pause control that stops the loop, in the slot beside the header. It does not say "on the first screen". The control exists, is always drawn, is 44 px, is reachable in one scroll, and the criterion's other clauses hold. I therefore mark SC1 VERIFIED, not failed. I record the point as a warning, not a pass without comment. Tim was asked on 2026-12-19 and chose "Fix later (Recommended)"; it is in `.planning/todos/pending/2026-12-19-keep-the-drone-loop-s-pause-button-on-the-first-screen-on-lo.md` with a plan sketch (cap the wrapper width by window height in HeaderSlot, no client JS). If a stricter reading of "visible" is wanted (on the first screen at common laptop heights), this is the one item that would flip SC1, and the todo is the fix.

### SC2: text alternative (VIDEO-03)

- Schema `data/schemas/region.ts:100-121`: `RegionLoop` is a strict object (no room for height, position or place). Title non-empty, at most 40 UTF-16 units, no word over 15; description non-empty, at most 220; neither may have edge whitespace; the two must differ.
- Copy in `data/regions/regions.json:24-26` equals Tim's approved JSON line in `19-03-SUMMARY.md:183` character for character (title "Castle below pale peaks, slow orbit"; description of 180 characters). Tim's reply was "yes, 0.2 GB, 0, 1300ms" (19-03-SUMMARY:172).
- Markup: the description is plain `sr-only` text after the box (`DroneLoop.tsx:227-229`), linked by `aria-describedby="flight-description"`; the title is the video's name via `aria-labelledby="flight-title"` and the caption row's visible text. Both are in the server HTML without JavaScript (DOM-VERIFY and the no-JS row `photos-region.spec.ts:972`). No `VideoObject` JSON-LD (D-16; DOM-VERIFY).
- The caption row holds the title in at most 2 lines with no overflow at 320 and 375 px (`photos-region.spec.ts:956-969`, backstop row, green in CI).

Noted, accepted: the title says "orbit" and the description says the camera "drifts slowly sideways and back" (UI review fix 1). Tim answered "Keep it (Recommended)", so it stands. Not a gap.

### SC3: same-origin, no location or telemetry, per-clip budget, transfer projection (VIDEO-02)

**Same-origin through the clip pipeline.** `data/media/clips.json` holds the `saalfelden-loop` sidecar; `scripts/media/build-clip.mjs` with the new `out-and-back` recipe (`scripts/media/lib/clip-args.mjs`) makes `public/media/saalfelden-loop.e18517c7ed.mp4`. It is served under `/media/`. I re-ran `node scripts/media/build-clip.mjs --check` (prints `clips: OK`). No CSP or service-worker change (`git diff dbad2d3..HEAD` on `proxy.ts`, `next.config.ts`, `lib/csp.ts`, `public/service-worker.js`, Home files is empty).

**No location or telemetry metadata, in the shipped file.** Checked independently of the SUMMARY:
- sha256 of the file is `e18517c7edb9df8d9bc35194354414341f90a8d9d2882148537ccbb293ffa252`, 3,336,485 B, the approved encode.
- My own top-level box walk: `ftyp, moov(mvhd, one trak, udta/meta with an empty ilst), free, mdat`. No `uuid`, `XMP_`, `loci`, `©xyz`, `djmd`, `dbgi` or `tmcd`. `ffprobe` shows one video stream and format tags only `major_brand`, `minor_version`, `compatible_brands`; stream tags only `language`, `handler_name`.
- `npm run guard:images` prints `served-images: OK`; `node scripts/guards/selftest.mjs` prints 307/307, including the DJI-shaped fixture under the loop's own name (`selftest.mjs` near line 3044).
- ExifTool 13.69, run by the orchestrator at 2026-12-19T21:22Z after this report was written (the verifier had not found it, because it is not on the PATH): 0 GPS, location, make, model, serial, EXIF or XMP tags on the MP4 and on each of the six posters. As a control, the same GPS query finds tags on all five local original photos tried. This agrees with the records in 19-03, 19-08 and 19-SECURITY.
- The file entered git history once: `git log --follow` shows only `e76f99b`. No master or original is tracked (`assets/clips-original/` is gitignored; `git ls-files` shows no recording, `.srt`, `.mov` or `.dat` file).

**Per-clip budget fixed after a real encode.** `data/schemas/media-manifest.ts:25-31,59-66` keeps `MAX_CLIP_BYTES = 1_572_864` for the coin-flip clip and gives `saalfelden-loop` its own cap `LOOP_MAX_BYTES = 3_735_552` (= 3,336,485 x 1.10 rounded up to the next 64 KiB). The guard holds an independent literal (`check-served-images.mjs:98`, `OWN_CAP_BYTES`), and a Jest row pins the two equal. The real file is 3,336,485 B, under its cap. The cap was fixed from Tim's picked 1280 px encode (D-09), not before.

**Written transfer projection.** `19-TRANSFER.md`: U = 0.2 GB (Tim), V = 0 `/photos` views (Tim), B = 3,336,485 B; plays to 50 GB = 49.8 / 0.003336485 = 14,925 (I recomputed this: 14,925.8 rounded down). Projected month 0.20 GB of 100 GB. It states openly that V = 0 makes the monthly figure say nothing about the loop and that the plays figure is the one to rely on, and it lists when to redo it. It meets "a written transfer projection shows the site stays well inside the limit", with the weakness of its input stated (see Warnings).

### Plan-level truths (spot-verified against code)

| # | Truth | Status | Evidence |
|---|---|---|---|
| 1.1 | Saalfelden's cover LCP was measured before any change; Zermatt re-measured | VERIFIED | Run 50501247882 on `879571e`, `completed/success` (checked with `gh run view`): cover 3860 ms, Zermatt 1284 ms |
| 2.1 | Coin-flip clip keeps its bytes and hashes | VERIFIED | `coin-flip-toss.9b55947b70.mp4` unchanged in `public/media`; `clip:derive --check` OK |
| 3.1 | Poster no slower than the cover; LCP element is the poster | VERIFIED | Run 50537751831 on `dd5e6eb` (`completed/success`): Saalfelden 2088 ms [`saalfelden-loop-poster-1088.e9fbd0be34.avif`] vs 3860 ms cover |
| 3.2 | Zermatt at most 1300 ms | VERIFIED | same run: 1280 ms |
| 3.3 | HOME-08 within limits; Home unchanged (DATA-09) | VERIFIED | same run: 437,947 B vs 468,770 B; 3,112 ms vs 4,692 ms; `git diff` on Home files empty |
| 3.6 | Client JS at most phase base + 4,096 B | VERIFIED | I summed `.next/static/chunks` of the HEAD build: 23 files, 1,901,988 B, of which 2 CSS = 69,980 B; the 21 JS files = 1,832,008 B. Base 1,827,921 + 4,096 = 1,832,017, so 9 B of margin, as 19-08 states |
| 3.7 | The media manifest and registry are in no client chunk | VERIFIED | no `saalfelden-loop` string in `.next/static/chunks`; `client-graph.test.ts` lists the manifest as server-only (passes) |
| 4.1 | Only Saalfelden's PNGs changed, in one commit that is Tim's | VERIFIED | `git diff dbad2d3..HEAD --name-only -- '*.png'` lists exactly `saalfelden-plate-1440`, `saalfelden-top-375`, `-768`, `-1440`; commit `db0804b` |
| 4.2 | Zermatt and Ortler header markup unchanged | VERIFIED | `HeaderSlot.test.tsx` pin (passes) |
| 5.1 | Registry loop with a clip missing from the manifest fails at load | VERIFIED | `lib/regions.ts` (LOOPS map) and `lib/__tests__/regions.test.ts` (passes) |
| 6.1 | A refused `play()` is silent, a press retries, a failure shows the approved line only after a press | VERIFIED | `DroneLoop.tsx:166-183` and the unit and e2e rows |
| 7.1 | CI green on `dd5e6eb` in every job, Visual Regression without an update | VERIFIED | Run 50535772682 `completed/success`, `dd5e6eb` on `ci/19-08` (re-queried) |
| 8.1 | Dispatches within D-19 | VERIFIED (from SUMMARY plus run list) | Three declared dispatches; the two perf runs I re-queried are `workflow_dispatch` on the declared branches; no force push or phase-branch push is recorded |
| 9.1 | No debt markers in the phase's source | VERIFIED | `git grep -E "TBD|FIXME|XXX"` over the phase's components, schemas, `lib/regions.ts` and scripts: no match |

Local checks I ran at HEAD: targeted Jest (region components, media-manifest, regions, client-graph, icons) 264/264; `npm run guard:images` OK; guard selftest 307/307; `clips: OK`. I did not rebuild or start a server.

## Required Artifacts

| Artifact | Status | Details |
|---|---|---|
| `components/photos/region/DroneLoop.tsx` | VERIFIED | 258 lines, client island with the full state table; used by `HeaderSlot.tsx` |
| `components/photos/region/HeaderSlot.tsx` | VERIFIED | branches on `regionLoop`, passes strings and numbers only |
| `components/icons/inline-phosphor.tsx` | VERIFIED | `PauseIcon`, `PlayIcon` imported by `DroneLoop.tsx` |
| `data/schemas/region.ts`, `data/regions/regions.json`, `lib/regions.ts` | VERIFIED | strict `RegionLoop`, Saalfelden's loop, `regionLoop` |
| `data/schemas/media-manifest.ts` (`CLIP_LIMITS`, `LOOP_MAX_BYTES`) | VERIFIED | per-id limits; global cap never raised |
| `scripts/media/lib/clip-args.mjs`, `scripts/media/build-clip.mjs` | VERIFIED | out-and-back recipe beside the unchanged `cut` recipe |
| `scripts/guards/check-served-images.mjs`, `selftest.mjs` | VERIFIED | own-name cap and DJI-shaped fixture |
| `public/media/saalfelden-loop.e18517c7ed.mp4` and six posters | VERIFIED | present, hashed, tracked, generated manifest points at them |
| `19-TRANSFER.md` | VERIFIED | inputs, formula, result recompute |

## Key Link Verification

| From | To | Status |
|---|---|---|
| `HeaderSlot.tsx` | `DroneLoop.tsx` via `regionLoop(id)` | WIRED |
| `regions.json` loop.clip | `data/generated/media-manifest.ts` via `lib/regions.ts` at module load | WIRED |
| `check-served-images.mjs` cap | `media-manifest.ts` cap | WIRED (two literals, pinned equal in a Jest row) |
| `build-clip.mjs` | `clip-args.mjs` via `CLIP_LIMITS[id].recipe` | WIRED |
| `DroneLoop.tsx` | `inline-phosphor.tsx` | WIRED |
| `client-graph.test.ts` | media manifest on the server-only list | WIRED |

## Data-Flow Trace (Level 4)

| Artifact | Data | Source | Real data | Status |
|---|---|---|---|---|
| `DroneLoop` title, description, src, size | props | `regionLoop` from `regions.json` + generated manifest | yes (live DOM: title and description present, one MP4 requested once playing) | FLOWING |
| Poster `<picture>` | srcsets | manifest poster variants | yes (LCP element in run 50537751831 is the 1088 px AVIF) | FLOWING |

## Requirements Coverage

| Requirement | Source plans | Status | Evidence |
|---|---|---|---|
| VIDEO-01 | 19-01, 19-04, 19-05, 19-06, 19-07, 19-08 | SATISFIED | SC1; one region ships a loop |
| VIDEO-02 | 19-02, 19-03, 19-08 | SATISFIED | SC3 |
| VIDEO-03 | 19-03, 19-04, 19-08 | SATISFIED | SC2 |

All three IDs in PLAN frontmatter are in `REQUIREMENTS.md` (lines 63-65, traceability 154-156, "Phase 19: 3"). No requirement maps to Phase 19 that no plan claims: no orphans.

## Anti-Patterns Found

None blocking. No `TBD`, `FIXME`, `XXX`, `TODO` or `HACK` in the phase's source. No stubs: `DroneLoop.tsx` is a full state machine, not a placeholder.

## Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|---|---|---|---|
| Island, header, registry, schema, client graph | `npx jest components/photos/region data/__tests__/media-manifest.test.ts lib/__tests__/regions.test.ts lib/__tests__/client-graph.test.ts components/icons` | 8 suites, 264 passed | PASS |
| Served-asset guard | `npm run guard:images` | `served-images: OK` | PASS |
| Guard self-test | `node scripts/guards/selftest.mjs` | 307/307 | PASS |
| Clip pipeline check | `node scripts/media/build-clip.mjs --check` | `clips: OK` | PASS |

## Probe Execution

No `probe-*.sh` is declared by the phase or present for it. SKIPPED. The guard, selftest and `--check` above play that role.

## Human Verification Required

None open. The iPhone and desktop checks (A1-A5, B) and the five texts are on record with Tim's own replies and nothing they covered has changed. The pause-control position is a decided todo, not an unchecked item.

## Warnings and Concerns (none blocking)

1. **Pause control below the first screen on low desktop windows (SC1 caveat).** Described above. Tim: "Fix later (Recommended)"; todo filed. It is the only item that could change SC1 under a stricter reading.
2. **The transfer projection rests on V = 0.** The monthly figure (0.20 GB) carries no information about the loop; the 14,925-plays figure is the usable one, and `19-TRANSFER.md` says so and says to redo it after the region pages have been live 30 days. It also lists as open whether Firefox re-requests the file on each pass of `loop`; only Chromium and Edge were observed. Neither affects the criterion, which asks for a written projection.
3. **Client JS has 9 B of margin.** Any later change to a client chunk will exceed the cap of base + 4,096 B. The IN-02 fix was skipped partly for this reason.
4. **IN-02 (accepted):** a film started from outside the button (for example a browser's own video menu) leaves the button on Play while it runs. Tim's answer was "Fix 1, 3, 4" with note 2 accepted (19-REVIEW-FIX). Not a gap.
5. **Poster vs cover LCP gain only partly explained.** The poster is 64,915 B and the cover 159,278 B; 19-08 says the size difference accounts for about 0.5 s of the 1.8 s gain, and the rest was not investigated. The criterion (poster no slower than the cover) holds with 1,772 ms to spare, so this is informational.
6. **CI on `5351b6e` (run 50540790715) was in progress** at the time of writing. The orchestrator checks it before the phase is completed.
7. **Title and description wording differ on the camera move** ("orbit" vs "drifts sideways and back"). Tim: "Keep it (Recommended)".

## Gaps Summary

No gaps. All three roadmap success criteria hold in the code, the tests and the CI and perf runs on `dd5e6eb`. The phase goal (a region page can open with a short, silent drone flight that leaks no location, never plays against motion or data preferences, and stays well inside the hosting budget) is achieved for Saalfelden. The one point stated openly is the Pause button's position at 1440 px on windows of 800 px height or less; it is judged to satisfy "a visible pause control" and is recorded as a decided follow-up.

---

_Verified: 2026-12-19_
_Verifier: Claude (gsd-verifier)_
