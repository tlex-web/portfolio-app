# Phase 19: Drone Loops - Research

**Researched:** 2026-12-19
**Domain:** ffmpeg loop encoding, MP4 metadata guards, a small React 19 video island, Vercel Hobby transfer
**Confidence:** HIGH for everything measured on this machine; LOW or MEDIUM where a row says so (Linux CI codecs, iPhone behaviour)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Clip source and timing
- **D-01: Only Saalfelden gets a loop in this phase.**
  - One loop meets VIDEO-01's "at least one region ships with a loop".
  - Zermatt and Ortler keep their cover photo in the slot. Their header markup and baselines stay unchanged.
  - The data model allows one optional loop per region, so a later clip for another region is only a data change (a clip entry plus its reference).
- **D-02: The flight must show terrain inside the 12 km Saalfelden plate**, so the header matches the plate and the photos below it.
  - Tim picks the clip.
  - No take-off or flight position is stored, committed or shown anywhere.
- **D-03: Tim copies the graded master into `assets/clips-original/` (gitignored) before `/gsd-plan-phase 19`.**
  - Research encodes it, records the bytes, and fixes the budget (D-12) and the transfer projection inputs (D-13) from the real file.
  - Planning waits for the file. The ROADMAP rule is "encode one of Tim's real clips and record its bytes before fixing any budget".
  - As of 2026-11-26 the folder holds only `coin-flip-toss.mp4`.
  - **Amended 2026-12-19:** Tim copied in `compose_video_1797683421318.mp4` (3840×2160, 60 fps, SDR Rec.709, 33.1 s, with audio). It is an edited montage with a burned-in title, letterbox opening and transitions, and its longest clean shots are about 4.8 s and 4.4 s. After a 0.5 s crossfade (D-11) they loop at about 4.3 s and 3.9 s, against the 4 s minimum. **It is not the loop's master.**
  - Tim chose "New single-shot export (Recommended)": one uncut flight of 6–12 s exported from the original, with no titles, transitions or bars, SDR Rec.709 (D-04).
  - **The master is `assets/clips-original/saalfelden-loop-master.mp4`** (2026-12-19; gitignored; 3840×2160, HEVC 10-bit, SDR Rec.709, 29.97 fps, 12.01 s, 85,829,548 B, sha256 `5549f215f78d49fdc4f83a8f9d3f0befe529e1e09808a897f373fc880d459a52`).
    - Tim's second file was the drone's original 111 s take. Claude cut 12 s out of it by stream copy (a decoded frame is bit-identical to the source): one video track, no telemetry track, no SEI data, no metadata tags, and the MP4 walker reports no problem.
    - Tim picked the stretch "A: wide orbit, 22-30 s (Recommended)", which is 2.98–10.98 s in the master. The rest is handle.
  - **Open, Tim's:** he chose "Clean cut, then you move it (Recommended)", so he moves the DJI original out of `assets/clips-original/` and D-04 stays as written. Claude neither moves nor deletes it. Check that it is gone before planning encodes anything.
  - Asked whether the footage is inside the 12 km plate (D-02), Tim answered "Yes, inside the plate".
- **D-04: The master is a graded SDR Rec.709 export** (ProRes or high-bitrate H.264, 1080p or 4K).
  - The pipeline encodes from it and never tone-maps.
  - The master is never committed.
  - The original DJI file, with its telemetry, stays out of the repo.

#### Poster and playback
- **D-05: The poster is a frame from the encoded clip**, as `build-clip.mjs` already makes posters (`posterAt` in the encoded file, through sharp).
  - The picture doesn't jump when playback starts.
  - The poster frame is frame 0, the loop's turning point (D-11 as amended).
  - On Saalfelden the poster replaces the cover photo in the header. The cover (`regions.json` `cover: dji-20260919-162232`) stays in the sequence and on the region OG card.
  - The poster becomes Saalfelden's LCP image. `<video poster>` has no `srcset`, so research decides between one poster file and a responsive `<picture>` under the video.
  - Either way, the region page LCP must not regress against 18-29's perf run (PHOTO-LCP region 1280 ms).
- **D-06: The loop autoplays muted while the slot is in view.**
  - It pauses when the slot scrolls out of view and resumes on return, unless the visitor paused it. The visitor's pause wins.
  - No video bytes are fetched until it is about to play, so nothing loads while it is off-screen or gated.
- **D-07: Under reduced motion, Save-Data, or a rejected `play()` (iOS Low Power Mode), the slot shows the poster plus a Play button.**
  - The loop never starts on its own.
  - Bytes load only when the visitor presses Play. The preference is the default, not a ban.
  - Reduced motion is live: switching it on while the loop plays pauses it.
  - The signals and their precedence follow `lib/ascent/capability.ts` (`decideAscentMode`: reduced motion first, then `saveData === true`).
- **D-08: The control is an icon-only 44 px toggle in the reserved `data-header-control` spot**, so nothing in the layout moves.
  - It shows a Pause or Play glyph. Its accessible name states the action ("Pause drone flight" / "Play drone flight"; the final words are confirmed at the D-17 copy checkpoint).
  - It has a visible focus ring and is never drawn over the video.
  - Tim approved an option described as "aria-pressed state" next to swapped names. ARIA practice uses either a name swap or a constant name with `aria-pressed`, not both. The UI-SPEC addendum (D-20) picks one.

#### Encoding and budget
- **D-09: Research encodes Tim's master at 1280 and 1920 px wide and records each file's bytes.**
  - It shows Tim both, and Tim picks by eye.
  - The budget is fixed from the file he picks.
  - One rendition ships. A phone rendition wasn't chosen; if the picked file breaks a mobile or transfer budget, that comes back to Tim.
- **D-10: H.264 only:** libx264 High, yuv420p, `+faststart`, metadata, chapters and SEI stripped, bitexact (the existing `build-clip.mjs` recipe).
  - No AV1 rendition in v2.1, because the installed ffmpeg 9.0.2 essentials build has no SVT-AV1.
  - The MP4 walker and guard stay single-codec.
- **D-11 (amended 2026-12-19): The loop runs out and back, with an eased turn at each end. There is no crossfade.**
  - Tim was given two test encodes to compare and chose "Out and back (Recommended)". With a 1 s crossfade on this orbit, the building and the mountains appeared twice for about 1 s in every 7.
  - The footage plays forward, slows, reverses and slows again. Frame 0 is the turning point, so it is also the poster frame (D-05).
  - Within 10 s, at no more than real flight speed, each leg holds about 3.2 s of footage. The preview Tim was given ran from about 24.0 to 27.2 s of the original (4.98–8.2 s in the master); research picks the final part inside his 22–30 s stretch.
  - It is baked in the encode, so it needs no client JS, and the encoded loop stays within 4–10 s. The test encode came out at 10.01 s, so the real one needs a few frames fewer.
  - Cost Tim was shown: about 4.3 MB at 1280 px (CRF 25, 10 s) against 2.7 MB for the 7 s crossfade, and clouds and trees run backwards half the time. D-12's budget is still fixed from the real encode.
  - The original decision follows for the record; its crossfade no longer applies.
- **D-11 as first written: A baked crossfade hides the loop seam.**
  - The encoder blends roughly the last 0.5–1 s into the opening frames, so each loop has no hard jump.
  - It is done in ffmpeg, so the seam needs no client JS.
  - The clip stays within the existing 4–10 s bounds (`MIN_CLIP_SECONDS` / `MAX_CLIP_SECONDS`).
- **D-12: The loop gets its own byte budget, fixed after the D-09 encode.**
  - The global `MAX_CLIP_BYTES` (1,572,864 B) is never raised. The coin-flip clip keeps it.
  - The guard in `scripts/guards/check-served-images.mjs` holds the same literal for every MP4 under `public/`, so it must learn the new per-clip or per-kind cap in the same change.
  - The ROADMAP says "per-kind clip budgets"; PITFALLS 13 says "per-clip with a reason". The mechanism is Claude's call (see Discretion).
  - **Reversibility:** reversible. One schema constant and one guard rule.
- **D-13: The written transfer projection uses Tim's real Vercel usage.**
  - At a checkpoint, Tim reads the last 30 days of Fast Data Transfer and of Saalfelden page views from the Vercel dashboard.
  - The projection adds clip bytes × page views × 10 to current usage and states how many plays would reach half of Hobby's 100 GB a month.
  - It counts every Saalfelden page view as a play, because in-view autoplay fetches the clip on every eligible visit.
  - It is committed with the phase.

#### Text alternative and caption
- **D-14: The text alternative (VIDEO-03, WCAG 1.2.1) is a 1–2 sentence description in an element linked by `aria-describedby`, visually hidden.**
  - The video's accessible name comes from the flight title (D-15).
  - The slot's layout stays as Phase 18 set it, so nothing below the caption row moves.
- **D-15: The caption row's left side prints the flight title only.**
  - No height and no position: nothing is read from the drone's telemetry.
  - The row keeps its fixed `h-11` and its 2-line fit at 375 px (18-UI-SPEC E3 overflow backstop).
- **D-16: No `VideoObject` JSON-LD.**
  - The loop is header atmosphere, not the page's main content.
  - The region page's JSON-LD stays as Phases 17 and 18 left it.
- **D-17: Claude drafts the flight title and description from frames of the encoded clip.**
  - Tim approves them word for word at one copy checkpoint, as in 17 D-14 and 18 D-20.
  - The control's two accessible names (D-08) join that checkpoint.

#### Process
- **D-18: Branch `gsd/phase-19-drone-loops`,** cut from `e0baa31`, local, no upstream.
- **D-19: Standing approval for `ci/19-*`, including the dispatches plans declare** (Tim, 2026-11-26: "ci/19-* plus declared dispatches (Recommended)"; same shape as 18 D-23).
  - **Covered:**
    - plain pushes of new `ci/19-*` branches;
    - fast-forward fix pushes;
    - reading their CI runs;
    - each visual-baselines dispatch a plan declares, with download and compare.
  - **Excluded:**
    - force pushes;
    - pushing the phase branch or `main`;
    - PNG commits, which stay Tim's;
    - any undeclared dispatch: an unexpected visual diff stops and asks.
- **D-20: A short UI-SPEC addendum comes before planning:** `/gsd-ui-phase 19` with the ui-ux-pro-max skill.
  - **It covers:**
    - the toggle's glyphs and states (playing, paused, the D-07 Play fallback, and whether there is a loading state);
    - its focus ring and contrast on the caption row;
    - the D-08 accessible-name pattern;
    - how the poster sits in the 16:9 slot.
  - Every other slot value stays as `18-UI-SPEC.md` "Header slot (Phase 19 reserve)" set it.

#### Carried into this phase (ROADMAP notes and earlier decisions)
- **D-21: Baselines** (ROADMAP "Baselines"): the Saalfelden region page with its loop poster is one declared PNG set.
  - Visual tests run with reduced motion, so they capture the poster plus the Play state.
  - Only Saalfelden's region shots should change; Zermatt's and Ortler's stay identical.
  - One `visual-baselines` dispatch with `update_mode=changed`, and Tim commits the PNGs.
- **D-22: E2E never asserts playback.**
  - Playwright's bundled Chromium cannot play H.264 (`e2e/demo-clip.spec.ts:13`), and `--fail-on-flaky-tests` turns a waiting-on-`playing` test red.
  - Tests assert the poster, the attributes, the toggle, the reduced-motion and Save-Data gates and the in-view rules, with `canPlayType` gates where needed.
- **D-23: Client JS and Home:**
  - In-view autoplay and the toggle need a small client island. Hold client JS to the phase base plus 4,096 B (the Phase 15–17 convention), measured at the phase start.
  - Re-run HOME-08 after the change.
  - Home's output does not change (DATA-09).
- **D-24: Privacy and metadata** (VIDEO-02, DATA-15, ROADMAP "Research"):
  - The output passes the MP4 box walker: no `uuid`, `XMP_`, `©xyz` or `loci` box, and exactly one video track, so no DJI `djmd`/`dbgi` track.
  - A DJI-shaped selftest fixture proves the guard catches those.
  - Research verifies the shipped file with ExifTool 13.05 or later. ExifTool is not installed on this machine (checked 2026-11-26), so research proposes the install or asks Tim.
  - No flight or take-off coordinates appear in any committed planning file (the 16 D-25 practice).

### Claude's Discretion
- **Budget mechanism (D-12):** a per-kind cap in the schema (for example a `drone-loop` kind next to the coin-flip demo) or a per-clip `maxBytes` with a reason in `data/media/clips.json`. Either way there is no global raise, and the guard and schema change together.
- **Other per-clip limits:** `build-clip.mjs` hard-codes `WIDTH = 512` and `CLIP_IDS = ['coin-flip-toss']`. Generalise them per clip or kind without changing the coin-flip clip's bytes or hashes.
- **The region-to-loop link:** for example an optional field in `data/regions/regions.json` or a clip map. Pick it so that a region without a loop renders exactly today's `HeaderSlot` markup.
- **Poster delivery (D-05):** one poster file or a responsive `<picture>` under the video, decided in research against the region LCP.
- **In-view mechanics (D-06):** the IntersectionObserver threshold and how the source is attached (`preload="none"`, then load on intersect).
- **Whether a visitor's pause lasts beyond the page view** (for example `sessionStorage`). A pause always holds for the rest of the page view.
- **A total-size guard on `public/media/`** (PITFALLS 13 suggests ≤ 40 MB): optional.
- **The clip id and file naming,** following the existing `/media/<id>.<hash>.mp4` scheme.

### Deferred Ideas (OUT OF SCOPE)

- **AV1 rendition:** about half the bytes, but it needs the Gyan full ffmpeg build and an `av01` guard rule. Revisit if the H.264 budget or the projection is tight.
- **A phone rendition (~960 px):** not chosen in D-09.
- **Loops for Zermatt and Ortler:** a data change once Tim has footage from those regions (D-01).
- **Footage from Zürich, Airolo and Vättis:** no region covers these places, so it would need new regions (Phase 16-type content work).
- **`VideoObject` JSON-LD (D-16).**
- **A flight path drawn on the plate from drone telemetry** (FEATURES § 4 differentiator): out, because telemetry is never read.
- **Already deferred by the requirements:** VIDEO-F1 (films with sound, external host, captions) and VIDEO-F2 (loops inline in the sequence, clips in the lightbox).
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| VIDEO-01 | A region page can show one silent drone loop in a fixed slot near its header, poster first, with a visible pause control and no playback under reduced motion or Save-Data; at least one region ships with a loop | "Pattern 2: the island" (a prototype ran the UI-SPEC state table in four browsers), "Poster delivery", "Region-to-loop link" |
| VIDEO-02 | Drone loops are served same-origin through the clip pipeline with no location or telemetry metadata, within a per-clip byte budget fixed after encoding one real clip, and a written transfer projection that stays well inside the Vercel Hobby limit | "Encodes", "Metadata check", "Budget", "Transfer projection", "Pattern 1: the pipeline" |
| VIDEO-03 | Each drone loop has a text alternative describing what the flight shows | "Region-to-loop link" (the description is required data), "Copy drafts", Validation map |
</phase_requirements>

## Summary

The master encodes cleanly as an out-and-back loop at both widths. Each file is 298 frames, 9.943 s, 29.97 fps, CRF 25. The 1280 px file is **3,336,485 B** and the 1920 px file is **8,030,975 B**. Two runs of each gave identical bytes. Both pass the box walker, apart from the 1.5 MiB cap that D-12 replaces, and ExifTool 13.69 finds no GPS, XMP, location or device tag in either. Tim picks the width by eye (D-09); nothing here chooses for him.

Two encode problems had to be solved, and the plans must keep both fixes. Easing the footage with whole source frames holds frames (stutter), so the slow frames are motion-interpolated at 4K before scaling. And x264's default settings left the last frame measurably softer than frame 0 (a sharpness step of 42 % at 1280 and 55 % at 1920), so the picture snapped sharp at each loop point, when it is almost still. A 12-frame quality zone at the end brings that step to 8 % and 14 %.

Four statements in CONTEXT, the UI-SPEC or the code don't hold today. Playwright's bundled Chromium **does** play H.264 on this machine. The 1280 ms region LCP was measured on **Zermatt**, and Saalfelden's own header today takes about 3.9 s in the same profile. Production has no region pages yet, so there are no Saalfelden page views for D-13 to read. The master's file name does not match what `build-clip.mjs` looks for. See "Contradictions".

**Primary recommendation:** add an `out-and-back` recipe to `build-clip.mjs` keyed by a clip kind, ship the poster as a responsive AVIF/WebP `<picture>` with a 1088 px candidate, and build one client island that sets `video.src` only when it is about to play.

## Contradictions with CONTEXT, UI-SPEC or code

| # | Stated | Found | What the plan should do |
|---|--------|-------|-------------------------|
| X1 | D-22, 19-UI-SPEC line 352 and `e2e/demo-clip.spec.ts:13`: Playwright's Chromium cannot play H.264, so the loop ends in S6 there | Bundled Chromium 158 (Playwright 1.65, Windows) answers `canPlayType` "probably" and **played the loop**, as did Edge, Firefox 159 and WebKit 27.2 `[VERIFIED: run 2026-12-19]`. Since 1.57 Playwright ships Chrome for Testing builds `[CITED: playwright.dev/docs/release-notes]`. Linux CI was not run `[ASSUMED]` | Keep D-22 (never assert playback). Never assert S6 as Chromium's natural end state either. Every state test stubs `play()`, aborts the MP4, or uses a gate |
| X2 | D-05: Saalfelden's LCP must not regress against 18-29's region 1280 ms | `e2e/perf/photo-baseline.spec.ts:39` measures `const REGION_PATH = '/photos/regions/zermatt';`. In the same profile locally: Zermatt 1268 ms (CI 1280), **Saalfelden with today's cover 3856 ms** | Compare like with like: Saalfelden's poster against Saalfelden's cover. Add a Saalfelden sample to the perf spec. Zermatt's number stays its own check |
| X3 | D-13: Tim reads the last 30 days of Saalfelden page views | Phases 15-18 are unpushed (CONTEXT `<specifics>`), so production has no Saalfelden region page and the count is zero or absent | The checkpoint asks Tim which stand-in to use. See Open Questions 2 |
| X4 | D-03 names the master `saalfelden-loop-master.mp4` | `findOriginal` (`build-clip.mjs:255-264`) takes the file whose name without extension **equals the clip id** | Add an optional `original` file stem to the sidecar entry, defaulting to the id. Tim's file then keeps its name |
| X5 | 18-08's slot test runs `expectFit` on every region at three widths | `expectFit` (`e2e/photos-region.spec.ts:620-628`) needs the chosen candidate to be at least rendered width x DPR. WebKit runs at DPR 2, so at 1440 px it needs 2176 px, and neither 1280 nor 1920 reaches that (1280 also misses 1440 px at the 768 viewport) | On Saalfelden accept "the largest candidate" when the need exceeds it. Zermatt and Ortler keep the strict check |
| X6 | D-11: about 4.3 MB at 1280 px, CRF 25 | 3.34 MB with this recipe | Use the measured number |
| X7 | D-10: the existing `build-clip.mjs` recipe | The loop needs two additions: the filter graph and `-x264-params` (below). Every D-10 flag stays | Add them for the loop kind only |

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Loop shape, easing, seam | Build script on Tim's machine | none | D-11: baked in, no client JS |
| Metadata and byte caps | Build script and lint guards (CI) | none | Checks the committed bytes, never flags |
| Poster, title, description, `<video>` element | Frontend server (Server Component markup plus the island's SSR) | none | Present without JS; the poster is the LCP |
| Play, pause, gates, in-view | Browser (one client island) | none | Only the browser knows motion, data and visibility |
| Region-to-loop link and copy | Data module, read server-side by `lib/regions.ts` | none | The registry must not reach a client chunk (`client-graph.test.ts` `SERVER_ONLY_MODULES`) |
| Delivery | CDN / static `public/media/` | none | `/media/:path*` is already immutable in `next.config.ts`; the service worker and CSP need no change |

## Encodes

All files are in `C:/Users/tim/AppData/Local/Temp/claude/s/021705178117/scratchpad/loop-research/`. `view.html` there plays both files looped at 1088 px and 375 px CSS width.

| | 1280 wide | 1920 wide |
|---|---|---|
| File | `saalfelden-loop-1280.mp4` | `saalfelden-loop-1920.mp4` |
| Bytes | 3,336,485 | 8,030,975 |
| Size | 1280 x 720 | 1920 x 1080 |
| Duration, frames, rate | 9.943 s, 298, 30000/1001 | 9.943 s, 298, 30000/1001 |
| CRF | 25 (last 12 frames at QP 20) | 25 (last 12 frames at QP 20) |
| sha256 | `e18517c7edb9df8d9bc35194354414341f90a8d9d2882148537ccbb293ffa252` | `80d847fdba00f4aa21c80181bab9f23e553468a880a4921ea70c87b98c51174c` |
| Second run | identical bytes | identical bytes |
| VMAF against its own lossless frames | 92.35 | 92.36 |
| Encode time | 307-316 s with four encodes in parallel | the same |

`[VERIFIED: measured 2026-12-19, ffmpeg 9.0.2 Gyan essentials]`. Identical bytes hold for this machine; x264 output can change with thread count and version, which is why the committed bytes are authoritative (`build-clip.mjs:22-25`).

**Same settings, other CRFs** (these came from lossless intermediates and the same x264 settings):

| CRF | 1280 bytes / VMAF | 1920 bytes / VMAF |
|-----|-------------------|-------------------|
| 23 | 4,487,916 / 93.95 | 10,650,235 / 94.09 |
| **25** | **3,336,485 / 92.35** | **8,030,975 / 92.36** |
| 27 | 2,473,049 / 90.23 | 6,036,345 / 90.17 (`saalfelden-loop-1920-crf27.mp4`) |
| 28 | 2,129,245 / 88.98 | 5,257,013 / 88.77 |
| 29 | 1,843,969 / 87.51 | 4,603,359 / 87.22 |

**What each width covers.** The slot is at most 1088 CSS px wide. 1280 fills it up to a device pixel ratio of 1.18 and 1920 up to 1.76; above that the browser upscales. A 375 px phone at 3x needs 1125 px, which both cover.

### The command

```bash
# $W is 1280 or 1920. Source frames 150-244 of the master (5.005-8.141 s, inside Tim's 2.98-10.98 s).
ffmpeg -nostdin -hide_banner -loglevel error -y -i saalfelden-loop-master.mp4 -an -sn -dn -map_metadata -1 -map_chapters -1 \
 -filter_complex "[0:v:0]trim=start_frame=148:end_frame=248,settb=1001/30000000,setpts='if(lt(N,2),N*2000,if(gt(N,96),153000+(N-96)*2000,4000.5+298*1000/(2*PI)*acos(1-2*(N-2)/94)))',format=yuv420p,minterpolate=fps=30000/1001:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none,trim=start_pts=4:end_pts=154,setpts=PTS-STARTPTS,scale=$W:-2:flags=lanczos,split[out][back];[back]trim=start_frame=1:end_frame=149,reverse,setpts=PTS-STARTPTS[rev];[out][rev]concat=n=2:v=1,settb=1001/30000,setpts=N[v]" \
 -map "[v]" -c:v libx264 -profile:v high -preset slow -crf 25 -x264-params "keyint=600:scenecut=0:zones=286,297,q=20" \
 -bsf:v filter_units=remove_types=6 -movflags +faststart -fflags +bitexact -flags:v +bitexact -metadata:s:v:0 encoder= out.mp4
```

How it works, with N = 298 output frames, H = N/2 = 149 and L = 94 source frames per leg:
- **Easing.** Source position is `L/2 * (1 - cos(2*pi*n/N))`. The `setpts` is its inverse. Peak speed is `L*pi/N` = 0.991 source frames per output frame, so it never outruns the real flight (A5). L is the largest integer not above N/pi.
- **Frame 0 is a real source frame** (interpolation weight 0), so the poster is as sharp as the footage.
- **Handles.** Two source frames before and three after give the interpolator context; the second `trim` removes them.
- **Return leg** is output frames 148 down to 1, so neither turning frame is doubled and frame 297 leads back into frame 0.
- **N is even and at most 298.** 300 frames is 10.01 s, over `MAX_CLIP_SECONDS`.
- **Interpolate at 4K, then scale.** The motion vectors are whole pixels. At 1280 px the footage moves 1.25 px a frame, so interpolating after scaling was no better than a plain blend.

### What was tried for A6 (turns)

| Slow-frame method | Step error, RMS in source frames | Sharpness swing between frames | Result |
|---|---|---|---|
| Nearest source frame | 0.37, with many held frames in each turn | none | Stutters |
| Blend of neighbours | 0.03 | 35 % at 1920 (28 % at 1280) | Smooth, but the texture pulses soft and sharp |
| **Motion-compensated at 4K, then scaled** | 0.10 (at most 0.27, about 0.5 px at 1920) | 17 % at 1920 (8 % at 1280) | Used |

Tim's preview (`loop_A_sway.mp4`) held and skipped frames through the whole loop, so the new files should look smoother than what he saw.

**The loop point.** With plain CRF 25, frame 297 measured 1237 on a sharpness index (variance of the Laplacian) and frame 0 measured 1759, so the picture snapped sharp once per loop. x264 also placed a second keyframe at frame 250, with a smaller snap mid-leg. The fix:

| Setting | 1280 bytes | 1280 sharpness step at the loop point | 1920 bytes | 1920 step |
|---|---|---|---|---|
| Default | 3,218,528 | +42 % | 7,382,824 | +55 % |
| `keyint=600:scenecut=0` | 3,039,686 | +41 % | 7,062,768 | +53 % |
| **plus `zones=286,297,q=20`** | **3,336,485** | **+8 %** | **8,030,975** | **+14 %** |

Frame 286 is where the zone starts, because the picture is still moving enough there to hide the change. If N changes, the zone is the last 12 frames.

## Shot acceptance (UI-SPEC A1-A10)

| # | Result | Basis | Tim's eye? |
|---|--------|-------|------------|
| A1 | Pass | No cut in 298 frames: largest frame-to-frame change 6.3 (1280) and 8.1 (1920) of 255, smooth throughout | No |
| A2 | Pass | 9.943 s from `mvhd` | No |
| A3 | Pass on the frames viewed (0, 74, 149) | No text, logo or date seen | Confirm while watching |
| A4 | Pass | 16:9; all four edges are picture (edge standard deviation 37-62) in frames 0, 74 and 149 | No |
| A5 | Pass on numbers | Peak 0.991x real speed; mean brightness moves at most 0.42 of 255 per frame, so no flashing | Yes, how it feels |
| A6 | Better than the preview on numbers | Tables above | **Yes**, three loops at full width |
| A7 | Looks good at 375 px: building, ridge, cloud and slope all read | Poster downscaled to 375 px | **Yes** |
| A8 | Pass on numbers in Chromium, Edge and Firefox: video minus poster is at most 1.5 of 255 per channel | Canvas comparison | **Yes**, on an iPhone; not measurable here |
| A9 | Pass | Frame 0 mean luminance 0.185, 5th percentile 0.016-0.019, 95th 0.61 | No |
| A10 | Nothing found in the frames viewed: no people, vehicles or plates | Full-size crops | **Yes** |

A short aircraft trail is at the right edge near the far turn (frame 149). It is small and steady, but Tim should know it is there. Clouds and trees run backwards on the return leg, the cost he accepted in D-11.

## Metadata check (D-24)

`[VERIFIED: run 2026-12-19 on both files]`
- **Box walker** (`checkMp4`): no violations without a cap. With today's cap the only line is `size 3336485 B over 1572864 B` (or `8030975 B`). One `trak`, `moov` before `mdat`, an empty `ilst` (8 bytes), no `uuid`, `XMP_`, `©xyz` or `loci`.
- **NAL units:** 1 IDR and 297 non-IDR slices, no SEI (type 6).
- **ExifTool 13.69** with `-ee3 -a -G1 -s` over `GPS:all`, `XMP:all`, `Keys:all`, `UserData:all`, `ItemList:all`, `*GPS*`, `*Location*`, `*Make*` and `*Model*`: no output for either file. All six create and modify dates read `0000:00:00 00:00:00`, the handler reads `VideoHandler`, `-validate` says OK, and the colour tags are BT.709, limited range.

The plan repeats the walker (already in `--check` and the guard) and one ExifTool run on the **committed** file, and records both in its SUMMARY. The path is `C:/Users/tim/AppData/Local/Programs/ExifTool/ExifTool.exe`.

## Budget (D-12)

Rule: **bytes x 1.10, rounded up to the next 64 KiB.** A re-encode on another ffmpeg patch version fits; one CRF step lower (about +16 %) doesn't.

| Choice | Measured | Cap under the rule | Real headroom |
|---|---|---|---|
| 1280, CRF 25 | 3,336,485 B | 3,735,552 B (3.56 MiB) | 12.0 % |
| 1920, CRF 25 | 8,030,975 B | 8,847,360 B (8.44 MiB) | 10.2 % |

Nothing is fixed until Tim picks. If he picks another CRF, apply the rule to that file.

## Transfer projection (D-13)

- `U` = Fast Data Transfer used in the last 30 days, in GB (Tim)
- `V` = Saalfelden page views in the same window (Tim; see X3)
- `B` = clip bytes / 1e9

```
projected month            = U + B * V * 10     must stay well under 100 GB
plays to reach half Hobby  = (50 - U) / B       only while U < 50
```

| | 1280 | 1920 |
|---|---|---|
| GB per 1,000 plays | 3.34 | 8.03 |
| Plays to 50 GB if U were 0 (an upper bound, not an estimate) | 14,985 | 6,225 |
| Added GB (`B * V * 10`) | 0.03336 x V | 0.08031 x V |

Facts behind it:
- Hobby includes the first 100 GB of Fast Data Transfer. Over the limit the feature is unavailable until 30 days have passed, and a paused Hobby team does not resume by itself `[CITED: vercel.com/docs/plans/hobby, vercel.com/docs/limits/fair-use-guidelines]`.
- It counts full requests and responses, headers included, and bots too `[CITED: vercel.com/docs/manage-cdn-usage]`.
- Use decimal GB (1e9), which is the stricter reading.
- One play was one request in Chromium, Edge and Firefox, and looping sent no further request in Chromium and Edge. Whether Firefox re-requests on a loop was not separated from a deliberate reload in the same test, so it is open.
- Repeat visits hit the browser cache (`immutable`), so "every view is a play" overstates the real use.
- Tim finds the number in the dashboard under **Usage → Fast Data Transfer**.

## Poster delivery (D-05)

**Use a responsive `<picture>` under the video, with 640, 1088 and clip-width candidates in AVIF and WebP.** Pixel 7 emulation, 4x CPU, 1.6 Mbps, median of 5, against the Phase 18 production build:

| Header image on Saalfelden | File loaded | Bytes | LCP |
|---|---|---|---|
| Today's cover | 1600 AVIF | 159,278 | 3856 ms |
| One WebP at 1280 (today's pipeline output) | 1280 WebP | 197,394 | 4084 ms |
| One WebP at 1920 | 1920 WebP | 431,594 | 5264 ms |
| One AVIF at 1280 | 1280 AVIF | 90,757 | 2520 ms |
| Responsive 640 / 1024 / 1280 | 1280 AVIF | 90,757 | 2624 ms |
| **Responsive 640 / 1088 / 1280** | 1088 AVIF | 64,915 | **2108 ms** |
| **Responsive 640 / 1088 / 1920** | 1088 AVIF | 65,886 | **2120 ms** |
| (Zermatt's cover, for scale) | 1024 AVIF | 29,093 | 1268 ms |

- A single WebP, the only thing the pipeline makes today, would **regress** Saalfelden. The responsive set improves it by about 1.7 s.
- 1088 is the slot's maximum width, and a 412 px phone at 2.625x needs 1082 px. With 1024 in the set that phone skips to 1280.
- With the prototype island playing the real 1280 loop, LCP stayed 2124 ms with and without reduced motion, CLS was 0, and the LCP element stayed the `<img>`. The video's first frame never became a new LCP candidate.

Bytes of every candidate (frame 0 of each encode; AVIF quality 50 effort 4 and WebP quality 82, the photo pipeline's settings):

| Width | 1280 clip AVIF / WebP | 1920 clip AVIF / WebP |
|---|---|---|
| 640 | 23,489 / 52,026 | 23,203 / 52,176 |
| 1088 | 64,915 / 141,160 | 65,886 / 144,050 |
| 1280 | 90,757 / 197,394 | 90,387 / 197,360 |
| 1600 | - | 138,909 / 302,566 |
| 1920 | - | 197,534 / 431,594 |

Files: `poster/poster-<clip>clip-<width>.<avif|webp>`, with the lossless frames in `poster/from-1280.png` and `poster/from-1920.png`. AVIF is a little softer than the video's first frame (mean difference 5.0 of 255, WebP 2.9), so texture may firm up slightly at the start. That is part of Tim's A8 look.

## Standard Stack

No new package, runtime or dev `[VERIFIED: the prototype built with the repo's own node_modules]`.

| Tool | Version | Purpose |
|------|---------|---------|
| ffmpeg / ffprobe | 9.0.2 Gyan essentials | Encode (Tim's machine only) |
| ExifTool | 13.69 | One-off metadata check, not a repo dependency |
| sharp | ^0.35.5 (installed) | Poster derivatives |
| zod | ^4.6.7 (installed) | Sidecar, manifest and registry schemas |
| Next.js / React | 16.4.5 / 19.3.1 | Server slot plus one client island |

| Instead of | Could use | Why not |
|------------|-----------|---------|
| Native `<video>` | react-player, video.js (named in Next's `videos.md`) | Over the 4,096 B budget; the UI-SPEC forbids a new dependency |
| `minterpolate` at 4K | Plain blend | Seconds instead of 5 minutes, but the texture pulses |

**Package Legitimacy Audit:** not applicable. The phase installs nothing.

## Architecture Patterns

### System Architecture Diagram

```
master (gitignored) --> build-clip.mjs --recipe by clip kind--+
                          |  'cut' (coin-flip, unchanged)     |
                          |  'out-and-back' (ease, reverse)   |
                          v                                   v
                    frame 0 -> sharp -> poster set      hashed MP4
                          |                                   |
                          +------> box walker + byte cap <----+
                                          |
                     public/media/* + data/generated/media-manifest.ts
                                          |
        CI: clip:derive --check  and  check-served-images.mjs (own caps)
                                          |
regions.json (loop: clip, title, description) --> lib/regions.ts (server)
                                          |
                            HeaderSlot (Server Component)
                     no loop /                       \ loop
              today's markup, unchanged         DroneLoop (client island)
                                                 poster passed as children
                                                        |
                         signals: reduced motion, Save-Data, in view, tab, press
                                                        |
                              set video.src on first request -> play()
                                                        |
                              first frame presented -> opacity 1
```

### Component Responsibilities

| File | Change |
|------|--------|
| `data/schemas/media-manifest.ts` | Second clip id, kinds with limits, optional sidecar `original`, optional poster `srcSetAvif` / `srcSetWebp` |
| `scripts/media/build-clip.mjs` | Kind limits replace `WIDTH`; the recipe step; poster renditions for the loop kind |
| `data/media/clips.json` | The loop entry |
| `scripts/guards/check-served-images.mjs` | A cap per clip id, default unchanged |
| `scripts/guards/selftest.mjs` | Cap cases and the DJI-shaped case |
| `data/schemas/region.ts`, `data/regions/regions.json`, `lib/regions.ts` | Optional `loop` |
| `components/photos/region/HeaderSlot.tsx`, new `DroneLoop.tsx` | Branch and island |
| `components/icons/inline-phosphor.tsx` | `PauseIcon`, `PlayIcon` |
| `e2e/photos-region.spec.ts`, `e2e/perf/photo-baseline.spec.ts` | Two-way slot rows; a Saalfelden LCP sample |

### Pattern 1: the pipeline

Today's values, read this session:
- `data/schemas/media-manifest.ts:23` `export const MAX_CLIP_BYTES = 1_572_864;`, `:30-31` `export const MIN_CLIP_SECONDS = 4;` / `export const MAX_CLIP_SECONDS = 10;`, `:34` `export const CLIP_IDS = ['coin-flip-toss'] as const;`
- `scripts/media/build-clip.mjs:81` `const WIDTH = 512;`
- `scripts/guards/check-served-images.mjs:92` `const MAX_CLIP_BYTES = 1_572_864;`, used at `:258` `const opts = underPublic(rel) ? { maxBytes: MAX_CLIP_BYTES } : {};`

**Budget mechanism: per kind in the schema, per clip id in the guard.** New names here are proposals:

```ts
// data/schemas/media-manifest.ts (still imports only zod)
export const CLIP_IDS = ['coin-flip-toss', 'saalfelden-loop'] as const;
export const CLIP_LIMITS = {
  'coin-flip-toss': { recipe: 'cut', width: 512, maxBytes: MAX_CLIP_BYTES },
  // Measured <bytes> B at <width> px, CRF 25; x 1.10 up to the next 64 KiB (19 D-12).
  'saalfelden-loop': { recipe: 'out-and-back', width: LOOP_WIDTH, maxBytes: LOOP_MAX_BYTES },
} as const;
```

- `MediaClipEntry.bytes` loses its single `.max`; the manifest schema checks each entry against its own id's limit.
- The guard keeps its **own** literal map (`{ 'saalfelden-loop': N }`, everything else 1,572,864), keyed by the name before `.<hash>.mp4` directly under `public/media/`. Two literals mean raising one alone fails. A Jest row pins them equal; today only a comment claims it.
- `data/__tests__/media-manifest.test.ts:111` compares every entry with `MAX_CLIP_BYTES`, so it becomes per id. Line 70 (the global constant) stays.

**Recipe step: yes, a new one is needed.** The eased graph can't be expressed with `start`, `duration` and `-vf`. Split `encodeArgs` in two:
- `cut` returns today's argument array **unchanged, element for element**. Pin it with a test.
- `out-and-back` derives everything from `start` (5.005) and `duration` (9.943): N is the even frame count, L = floor(N / pi), and the zone is the last 12 frames.

**The coin-flip clip is safe.** Running today's `clip:derive` against a throwaway root reproduced both committed files byte for byte on ffmpeg 9.0.2 (`9b55947b70`, `8519b0dca7`) `[VERIFIED: run 2026-12-19]`. Write mode re-encodes **every** clip and deletes unlisted files, so the executing plan checks `git status public/media` after the run: the coin-flip files must show no change. The generated header comment and interface do change.

**Poster renditions:** the loop kind writes `saalfelden-loop-poster-<w>.<hash>.avif|webp`. The guard's `HASH_NAME` already allows those names, and its orphan rule needs each URL in the manifest. `KINDS` and `lookup` in `build-clip.mjs` assume one file per kind, so they need a list.

### Pattern 2: the island

A prototype was built into a scratch copy of the app and run in Chromium, Edge, Firefox and WebKit `[VERIFIED: run 2026-12-19]`. Copies: `DroneLoop.proto.tsx` and `HeaderSlot.proto.tsx` in the research folder. `eslint` and `tsc` were clean on it.

**Client JS: +3,217 B** (1,830,123 to 1,833,340 in the same copy), so 879 B of D-23's 4,096 B remain. Measure the phase base afresh.

```tsx
// One value drives glyph, name and playback. gated is null on the server (S0: no button).
const gated = useSyncExternalStore<boolean | null>(never, gatedNow, () => null);
const [choice, setChoice] = useState<boolean | null>(null); // a press, a refusal, a failure, a live change
const requested = choice ?? gated === false;
```

| Question | Answer |
|---|---|
| In view | One observer, thresholds `[0, 0.26]`: in view once the ratio is at least 0.25, out when it is 0, otherwise unchanged. Meets "started by half, paused at none" and doesn't fetch for a sliver |
| Attaching the source | `video.src = src` on the first request, never in JSX. The server markup has no `src`. This also covers engines that ignore `preload="none"`: Windows WebKit fetched as soon as `src` was set, and Linux WebKit does too (`e2e/demo-clip.spec.ts`, the `@no-linux-webkit` comment) |
| First frame presented | `requestVideoFrameCallback`, raced with one `timeupdate`. The callback exists in Chromium, Edge and Firefox, is Baseline 2024 `[CITED: MDN]`, and is missing in Playwright's Windows WebKit. A `timeupdate` reveal is up to about 250 ms late, when the eased loop has moved about 1 px |
| `play()` rejections | `AbortError`: ignore. `NotAllowedError`: gate the page view. Anything else: failure. Pause-over-play gave `AbortError` and a 404 gave `NotSupportedError` in all four browsers |
| A pause nobody asked for | On `pause`, if the last command was play and `video.paused` is true, go to Play |
| Retry | Mark the source stale on failure; the next press sets `src` again and hides the old frame |
| Reduced motion switched on | `pause()`, `currentTime = 0`, opacity 0, `choice = false`. Switched off: `choice ?? false`, so it never autostarts (P4) |
| P5 | On leaving view or hiding the tab while gated, a `true` choice becomes `false` |

**State rows that passed in all four browsers:** S1 (reduced motion and Save-Data: Play, no `src`, no MP4 request), S2 with a stubbed `play()`, S3, S4 (holds its frame; stays paused after scrolling away and back), S5, P4, P5, focus kept through a live reduced-motion change, refusal, five quick presses, and retry after a failure. The failure line was checked in Chromium and Edge. On Windows WebKit the abort never reaches the media stack, so failure can't be tested there.

`HeaderSlot` stays a Server Component and passes the poster `<picture>` as `children`, so no poster markup enters the bundle. Pass strings only: the island must not import `lib/regions`, the registry or the manifest.

### Region-to-loop link

Add an optional `loop` to the region record:

```ts
// data/schemas/region.ts: shape only, like `cover`
loop: z.strictObject({
  clip: ClipSlug,
  title: z.string().min(1).max(40),        // plus: no word over 15 characters (UI-SPEC)
  description: z.string().min(1).max(220),
}).optional(),
```

- `lib/regions.ts` checks at load that the manifest has the clip, as it does for `cover`. A missing clip fails the build.
- The description is required with the clip, so a loop can't ship without its text alternative (VIDEO-03).
- **Adding the field does not stale other generated files.** With it in place, `terrain:build`, `photos:exif`, `photos:derive`, `photos:build` and `clip:derive` all passed `--check` `[VERIFIED: run in the scratch copy]`.
- One test pins the record exactly and must change: `data/__tests__/photo-map.test.ts:93`.
- `data/schemas/project.ts` holds `z.literal('coin-flip-toss')`, so a second clip id can't leak into the case study.

### Anti-Patterns to Avoid
- **An `autoplay` attribute** or `src` in the server markup: bytes load before the gates are read.
- **Reusing `decideAscentMode` or `useAscentMode`:** they also gate on memory and WebGL2 (UI-SPEC C4).
- **`setState` from a promise without checking the last command:** a stale callback can reveal the video after the visitor paused it.
- **Raising `MAX_CLIP_BYTES`.**
- **Committing trial encodes:** each is 3 to 8 MB in git history for good. Commit the loop once, after Tim's pick.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| In-between frames | A frame-mixing script | ffmpeg `minterpolate` | Handles occlusion and block edges |
| Easing and reversing | Client JS that scrubs `currentTime` | `setpts`, `reverse`, `concat` in the encode | D-11; seeking stutters and costs JS |
| Metadata proof | String searches over the file | `checkMp4` plus ExifTool | Three-letter strings turn up by chance in 8 MB of video (one "XMP" did) |
| First-frame timing | Timers | `requestVideoFrameCallback` plus `timeupdate` | Timers show a blank frame on slow links |
| Save-Data and hidden-tab spoofs in e2e | New helpers | `spoofSaveData` (`e2e/helpers/webgl.ts`) | Already runs in three engines |

## Common Pitfalls

### Pitfall 1: The texture snap at the loop point
**What goes wrong:** the picture sharpens once per loop. **Why:** x264 gives its last frames fewer bits, and frame 0 is a keyframe. **How to avoid:** keep `keyint=600:scenecut=0:zones=<last 12>,q=20`. **Warning sign:** frame 297 much softer than frame 0.

### Pitfall 2: Write mode touches the coin-flip clip
**What goes wrong:** a re-encode on a changed ffmpeg gives new bytes and a new hash. **How to avoid:** check `git status public/media` before committing. If the coin-flip files changed, stop.

### Pitfall 3: The single-file poster
**What goes wrong:** Saalfelden's LCP gets worse than the cover it replaces. **How to avoid:** the responsive set with 1088.

### Pitfall 4: Tests that assume a codec
**What goes wrong:** a test expecting Play without reduced motion in Chromium fails, because the loop plays. **How to avoid:** stub `play()` in an init script (pending for S2, `NotAllowedError` for refusal) or abort the MP4 route (S6; skip Windows WebKit, as `demo-clip.spec.ts` does with `@no-win-webkit`).

### Pitfall 5: "No request" checks in WebKit
**What goes wrong:** Windows WebKit's media requests don't show in Playwright's request events, so the test proves nothing. **How to avoid:** also assert that the `<video>` has no `src` attribute.

### Pitfall 6: `role="status"` is not unique
**What goes wrong:** the region page already has one (the prototype page showed two), so a bare `[role=status]` locator finds the wrong one. **How to avoid:** give the loop's a data attribute.

### Pitfall 7: Windows WebKit stops at the loop point
**What goes wrong:** Playwright's Windows WebKit reported `paused` after one pass, and the toggle then correctly shows Play. **How to avoid:** never test looping there. Real Safari needs the iPhone check `[ASSUMED]`.

### Pitfall 8: A pause that comes before `visibilitychange`
**What goes wrong:** if iOS pauses the video before the page learns it is hidden, the glyph turns to Play and the loop doesn't resume. **How to avoid:** include "switch apps and come back" in the iPhone check `[ASSUMED]`.

## DJI-shaped selftest fixture (D-24)

`scripts/guards/selftest.mjs:64-126` already splices one synthetic `djmd`, `dbgi`, `gpmd`, `sbtl` or `text` track at a time into the clean fixture and proves each fails. What is missing is one file shaped like a whole drone recording. A synthetic one was built in memory from the same helpers and run through the walker:

- **Contents:** the clean video track, plus `djmd` and `dbgi` tracks (handler `meta`), a `tmcd` track, a second `vide` track (`jpeg`, the preview image), a `udta` with `©xyz`, and a trailing `uuid`. All payloads are zeros.
- **Result:** `forbidden box ©xyz`, `forbidden box uuid` and `tracks: vide,meta,meta,tmcd,vide (need exactly one video track: …)`.

Keep the rules written there: generated at run time, never written under `__selftest__/`, never made from a real file. Add a guard case that puts it in a temp root under `public/media/` with the loop's name, and size cases showing that the loop's cap doesn't apply to another clip.

## Copy drafts for the D-17 checkpoint

Drafted from the encoded frames. None is approved.
- Title (35 characters): `Castle below pale peaks, slow orbit`
- Description (174 characters): `A white castle with a square tower stands on a forested hillside below pale limestone peaks. The camera drifts slowly sideways and back, and the peaks slide behind the tower.`

The controls and the failure line are in the UI-SPEC. No place name is suggested (D-24).

## State of the Art

| Old | Current | When | Impact |
|-----|---------|------|--------|
| Playwright bundles plain Chromium | Chrome for Testing builds; headless runs use `chrome-headless-shell` | Playwright 1.57 | X1. The comment in `demo-clip.spec.ts` is out of date; correcting it is optional |
| `requestVideoFrameCallback` in Chromium only | Baseline 2024 | October 2024 | Usable first choice, with a fallback |

## Assumptions Log

| # | Claim | Section | Risk if wrong |
|---|-------|---------|---------------|
| A1 | Linux CI Chromium also plays H.264 | X1 | None if tests stub or gate as advised |
| A2 | iPhone Safari loops, fires the first-frame callback at opacity 0, and rejects `play()` with `NotAllowedError` in Low Power Mode | Pattern 2, Pitfalls 7-8 | The iPhone check fails and the island needs a fix |
| A3 | The local LCP ranking holds in the CI container (Zermatt matched: 1268 against 1280 ms) | Poster delivery | Absolute numbers differ; the ranking should not |
| A4 | Frame interpolation looks natural in motion | A6 | Tim sees shimmer; the blend is the fallback |

## Open Questions (RESOLVED)

1. **Which width?** RESOLVED 2026-12-19: Tim picked "1280 px, 3.3 MB (Recommended)". `LOOP_WIDTH` = 1280, `LOOP_MAX_BYTES` = 3,735,552, poster set 640 / 1088 / 1280. He also answered "Looks good" on the turns, the poster as a still, privacy and the aircraft trail (A3, A5, A6, A7, A10). A8 on an iPhone stays open for the manual check.
2. **What stands in for Saalfelden page views (X3)?** RESOLVED 2026-12-19: "Views of /photos (Recommended)". `V` is the last 30 days of `/photos` views; Tim reads `U` and `V` at the checkpoint.
3. **What LCP gate for Saalfelden (X2)?** RESOLVED 2026-12-19: "No slower than its cover (Recommended)". Cover and poster are measured in the same test setup, so the cover needs a Saalfelden sample recorded before the poster replaces it. Zermatt's 1280 ms stays its own check.

## Environment Availability

| Dependency | Required by | Available | Version | Fallback |
|------------|-------------|-----------|---------|----------|
| ffmpeg, ffprobe | Encode | ✓ | 9.0.2 | none needed |
| ExifTool | D-24 check | ✓ (full path) | 13.69 | none needed |
| The master | Encode | ✓ | sha256 matches D-03 | none |
| Playwright browsers | E2E | ✓ | Chromium 158, Firefox 159, WebKit 27.2 | CI |
| iPhone | A6, A8, Low Power Mode | Tim's | - | none: a manual checkpoint |
| Playwright Linux container | Perf, baselines | ✗ locally | - | The declared `visual-baselines` dispatches |

Nothing missing blocks execution.

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Jest 30.5 (`next/jest`, jsdom) and Playwright 1.65 |
| Config file | `jest.config.js`, `playwright.config.ts` |
| Quick run command | `npx jest <touched test paths> && npm run type-check` |
| Full suite command | `npm run type-check && npm test && npm run lint`, then `PW_PROD=1 npx playwright test e2e/photos-region.spec.ts e2e/demo-clip.spec.ts e2e/audit.spec.ts --project=chromium --project=firefox; s=$?; git restore public/service-worker.js; exit $s` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| VIDEO-01 | Glyph and name from one value; press, refusal, abort, failure, live reduced motion, P4, P5 | unit (stubbed `play`, observer, `matchMedia`) | `npx jest components/photos/region/__tests__/DroneLoop.test.tsx` | ❌ Wave 0 |
| VIDEO-01 | A region without a loop renders exactly today's markup | unit | `npx jest components/photos/region/__tests__/HeaderSlot.test.tsx` | ❌ Wave 0 |
| VIDEO-01 | Reduced motion and Save-Data: Play, no `src`, no MP4 request; S2 under a stubbed `play()`; S6 under an aborted route; caption row 44 px, at most 2 lines at 320 and 375 | e2e | `npx playwright test e2e/photos-region.spec.ts` | ✅ extend lines 768-853 |
| VIDEO-01 | `PauseIcon` and `PlayIcon` equal Phosphor's markup | unit | `npx jest components/icons/__tests__/inline-phosphor.test.tsx` | ✅ extend |
| VIDEO-02 | Per-id caps; schema and guard agree; `cut` arguments unchanged; loop graph derived from start and duration | unit | `npx jest data/__tests__/media-manifest.test.ts` | ✅ extend |
| VIDEO-02 | DJI-shaped clip and over-cap clips fail | selftest | `npm run guard:selftest` | ✅ extend |
| VIDEO-02 | Committed files pass | guard | `npm run clip:derive -- --check && npm run guard:images` | ✅ |
| VIDEO-02 | ExifTool on the committed MP4; projection document has no open input | manual | recorded in the SUMMARY; Tim's inputs | n/a |
| VIDEO-03 | Title at most 40 characters, no word over 15; description required, at most 220; the loop's clip exists | unit | `npx jest lib/__tests__/regions.test.ts data/__tests__/photo-map.test.ts` | ✅ extend |
| VIDEO-03 | `<video>` named by the title and described by the description, present without JS | e2e | `npx playwright test e2e/photos-region.spec.ts` | ✅ extend |
| D-21 | Only the Saalfelden shots change | visual | the declared CI dispatch | ✅ |
| D-23 | Client JS at most phase base + 4,096 B; HOME-08 holds; registry stays off the client graph | build, perf, unit | `npm run build` then sum `.next/static/**/*.js`; the perf dispatch; `npx jest lib/__tests__/client-graph.test.ts` | ✅ |
| A6, A7, A8, A10 | Turns, still, first frame, privacy | manual: Tim, desktop and iPhone | n/a | n/a |

### Sampling Rate
- **Per task commit:** the quick command, plus `node scripts/ci/check-snapshot-commit.mjs --none`
- **Per wave merge:** `npm test && npm run lint`, plus the touched specs in Chromium and Firefox
- **Phase gate:** full suite green on `ci/19-*`, then the visual and perf dispatches

### Wave 0 Gaps
- [ ] `components/photos/region/__tests__/DroneLoop.test.tsx` (VIDEO-01). jsdom has no `play`, `pause` or `requestVideoFrameCallback`, so stub them. `DemoTerminal.test.tsx` has a capturing observer to copy
- [ ] `components/photos/region/__tests__/HeaderSlot.test.tsx` (markup pin, written **before** HeaderSlot changes)
- [ ] The `cut` argument pin (written before `encodeArgs` is split)
- [ ] A Saalfelden sample in `e2e/perf/photo-baseline.spec.ts`, recorded before the poster lands if Tim wants a container "before" number

## Security Domain

| ASVS Category | Applies | Standard Control |
|---------------|---------|------------------|
| V2, V3, V4 | no | No accounts, sessions or protected data |
| V5 Input Validation | yes | zod strict schemas for sidecar, manifest and registry |
| V6 Cryptography | no | sha256 only names and checks files |

| Threat | STRIDE | Mitigation |
|--------|--------|------------|
| Take-off position leaks through a telemetry track, `©xyz`, `uuid`, SEI or creation time | Information disclosure | Re-encode only, box walker, ExifTool check, DJI-shaped selftest |
| The master or the DJI original gets committed | Information disclosure | `assets/clips-original/` is gitignored; the guard scans every tracked video |
| Transfer exhaustion pauses the site for 30 days | Denial of service | Per-clip cap, no bytes off-screen or gated, immutable caching, written projection |
| Shell injection through sidecar values in the filter graph | Tampering | `execFileSync` with an argument array; build the graph only from schema-checked numbers |
| Coordinates or place names in planning files | Information disclosure | D-24; none appear here |

## Project Constraints (from CLAUDE.md / AGENTS.md)

- No project `CLAUDE.md` exists. `AGENTS.md`: this Next.js version differs from training data, so read the guide in `node_modules/next/dist/docs/` before writing Next code. `01-app/02-guides/videos.md` was read: set dimensions, use `preload="none"` with a poster, keep fallback content and accessible controls.
- Tim's global file: lead with code, flag regression risks before changing working code, treat UX quality as a first-class concern, present options as a comparison table.
- Project skills: `ui-ux-pro-max` is required for UI work, and the approved UI-SPEC already applied it. The other skills in `.claude/skills/` don't fit this phase.
- No attribution lines in commits (CONTEXT).

## Sources

### Primary (HIGH confidence)
- Measurements and prototype runs on this machine, 2026-12-19
- Repo files cited by path and line
- `node_modules/next/dist/docs/01-app/02-guides/videos.md`

### Secondary (MEDIUM confidence)
- https://vercel.com/docs/plans/hobby, https://vercel.com/docs/limits/fair-use-guidelines, https://vercel.com/docs/manage-cdn-usage
- https://playwright.dev/docs/release-notes (1.57, Chrome for Testing)
- https://developer.mozilla.org/en-US/docs/Web/API/HTMLVideoElement/requestVideoFrameCallback
- https://webkit.org/blog/6784/new-video-policies-for-ios/ (muted inline `play()` without a gesture)

## Metadata

**Confidence breakdown:**
- Encodes, metadata, budget: HIGH, measured twice
- Island: HIGH on desktop engines, LOW on iPhone Safari until Tim checks
- Poster and LCP: HIGH for the ranking, MEDIUM for absolute CI numbers
- Transfer: HIGH for the formula; its inputs are Tim's

**Research date:** 2026-12-19
**Valid until:** 2027-01-18. Re-check the encode if ffmpeg changes.
