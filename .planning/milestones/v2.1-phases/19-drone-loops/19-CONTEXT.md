# Phase 19: Drone Loops - Context

**Gathered:** 2026-11-26
**Status:** Ready for planning: UI-SPEC addendum (D-20) approved 2026-12-19; the master is in place (D-03, D-11 amended 2026-12-19)
**Branch:** `gsd/phase-19-drone-loops`, local, cut from the Phase 18 tip `e0baa31` (Tim: "New branch from Phase 18 tip (Recommended)"). Merge order: 14 → 15 → 16 → 17 → 18 → 19.

<domain>
## Phase Boundary

The Saalfelden region page opens with one short, silent drone loop in the header slot Phase 18 reserved (`components/photos/region/HeaderSlot.tsx`, 18 D-05).
- **Poster first:** the loop's poster shows first.
- **Visitor control:** a visible 44 px toggle pauses and plays it.
- **Preferences:** it never starts on its own under reduced motion or Save-Data.
- **Text alternative:** it has one that says what the flight shows.
- **Serving:** it is served from this site through the clip pipeline (`scripts/media/build-clip.mjs`) and carries no location or telemetry metadata.
- **Budget:** it fits a per-clip byte budget measured from the real encode, and a written transfer projection shows the site stays well inside the Vercel Hobby limit.

Requirements: VIDEO-01, VIDEO-02, VIDEO-03.

**Not in this phase:**
- **VIDEO-F1:** films with sound on an external host.
- **VIDEO-F2:** loops inside the sequence or the lightbox.
- **Other regions:** loops for Zermatt and Ortler. There is no footage, so they keep their cover photo.
- **Other footage:** Tim's Zürich, Airolo and Vättis footage. None of those places is a region.
- **Never changes:** the Home ascent (DATA-09) and the CSP.

</domain>

<decisions>
## Implementation Decisions

### Clip source and timing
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
  - He chose "Clean cut, then you move it (Recommended)", so D-04 stays as written. Tim moved the DJI original out of `assets/clips-original/`; checked gone on 2026-12-19 before research encoded anything.
  - Asked whether the footage is inside the 12 km plate (D-02), Tim answered "Yes, inside the plate".
- **D-04: The master is a graded SDR Rec.709 export** (ProRes or high-bitrate H.264, 1080p or 4K).
  - The pipeline encodes from it and never tone-maps.
  - The master is never committed.
  - The original DJI file, with its telemetry, stays out of the repo.

### Poster and playback
- **D-05: The poster is a frame from the encoded clip**, as `build-clip.mjs` already makes posters (`posterAt` in the encoded file, through sharp).
  - The picture doesn't jump when playback starts.
  - The poster frame is frame 0, the loop's turning point (D-11 as amended).
  - On Saalfelden the poster replaces the cover photo in the header. The cover (`regions.json` `cover: dji-20260919-162232`) stays in the sequence and on the region OG card.
  - The poster becomes Saalfelden's LCP image. `<video poster>` has no `srcset`, so research decides between one poster file and a responsive `<picture>` under the video.
  - Either way, the region page LCP must not regress against 18-29's perf run (PHOTO-LCP region 1280 ms).
  - **Amended 2026-12-19:** the 1280 ms was measured on Zermatt (`e2e/perf/photo-baseline.spec.ts` `REGION_PATH`). Tim chose "No slower than its cover (Recommended)": Saalfelden's cover and its poster are measured in the same test setup, and the poster's LCP must be no slower than the cover's. Zermatt keeps its own 1280 ms check.
  - **Amended 2026-12-19 (19-03 checkpoint): Zermatt's limit is 1300 ms.** 19-01 measured 1284 ms before any Phase 19 app change, 4 ms over the old limit. Asked which limit 19-08 should use, Tim answered "1300ms", the recommended value, which leaves room for run-to-run variation. 19-08 enforces it. The rule for Saalfelden's poster against its cover doesn't change.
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

### Encoding and budget
- **D-09: Research encodes Tim's master at 1280 and 1920 px wide and records each file's bytes.**
  - It shows Tim both, and Tim picks by eye.
  - The budget is fixed from the file he picks.
  - One rendition ships. A phone rendition wasn't chosen; if the picked file breaks a mobile or transfer budget, that comes back to Tim.
  - **Picked 2026-12-19:** "1280 px, 3.3 MB (Recommended)": 1280 × 720, CRF 25, 298 frames, 9.943 s, 3,336,485 B, sha256 `e18517c7edb9df8d9bc35194354414341f90a8d9d2882148537ccbb293ffa252` (command in `19-RESEARCH.md` "The command").
  - Asked how the loop looks over three passes, he answered "Looks good": the turns, the first frame as a still, nothing private visible, and the aircraft trail (UI-SPEC A3, A5, A6, A7, A10). Poster to first frame on an iPhone (A8) is still open.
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
  - **Fixed 2026-12-19 with the D-09 pick: 3,735,552 B** (measured bytes × 1.10, rounded up to the next 64 KiB). The number was in the option Tim picked.
  - **Reversibility:** reversible. One schema constant and one guard rule.
- **D-13: The written transfer projection uses Tim's real Vercel usage.**
  - At a checkpoint, Tim reads the last 30 days of Fast Data Transfer and of Saalfelden page views from the Vercel dashboard.
  - The projection adds clip bytes × page views × 10 to current usage and states how many plays would reach half of Hobby's 100 GB a month.
  - It counts every Saalfelden page view as a play, because in-view autoplay fetches the clip on every eligible visit.
  - It is committed with the phase.
  - **Amended 2026-12-19:** production has no region pages yet, so there are no Saalfelden views to read. Tim chose "Views of /photos (Recommended)": the last 30 days of `/photos` views stand in for Saalfelden visits. The checkpoint asks him for that number and for Fast Data Transfer.

### Text alternative and caption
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

### Process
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

### Carried into this phase (ROADMAP notes and earlier decisions)
- **D-21: Baselines** (ROADMAP "Baselines"): the Saalfelden region page with its loop poster is one declared PNG set.
  - Visual tests run with reduced motion, so they capture the poster plus the Play state.
  - Only Saalfelden's region shots should change; Zermatt's and Ortler's stay identical.
  - One `visual-baselines` dispatch with `update_mode=changed`, and Tim commits the PNGs.
- **D-22: E2E never asserts playback.**
  - **Corrected 2026-12-19:** the rule stands, its reason does not. Playwright 1.65's Chromium does play H.264 on this machine (19-RESEARCH X1; Linux CI not checked). So tests must not expect a missing codec either: they stub `play()`, abort the MP4 or use a gate.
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

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Scope and requirements
- `.planning/ROADMAP.md` § "Phase 19: Drone Loops": goal, 3 success criteria, the UI-SPEC note, the Research list (encode first; H.264 vs AV1; DJI `djmd` / `uuid`; ExifTool ≥ 13.05; a DJI-shaped selftest fixture; per-kind budgets; no CSP change), Baselines, Inputs from Tim.
- `.planning/REQUIREMENTS.md`:
  - VIDEO-01..03;
  - VIDEO-F1 and VIDEO-F2 (deferred);
  - DATA-14 (coarse locations);
  - DATA-15 (telemetry guard).
- `.planning/PROJECT.md`:
  - Key Decision 2026-11-12 "Drone video: one silent, same-origin loop per region page…" (line 249);
  - the telemetry-guard row (A-15-12, line 266);
  - the visual-baseline rows.

### Prior phase decisions
- `.planning/phases/18-immersive-survey-layout/18-CONTEXT.md` D-05 (the header slot is the Phase 19 reserve), D-21 (region viewport shots, amended), D-23 (CI approval shape), D-24 (re-baseline discipline).
- `.planning/phases/18-immersive-survey-layout/18-UI-SPEC.md`:
  - § "Header slot (Phase 19 reserve)": box, caption row, 44 px `data-header-control`, "No overlay";
  - spacing and colour tokens (`bg-gallery`, `h-11`);
  - the E3 Header slot state table.
- `.planning/phases/16-new-regions-alps-overview-data/16-CONTEXT.md` D-01..D-04 (precision and aerial rules), D-25 (no coordinates in planning files).
- `.planning/phases/15-region-plate-data-model/15-CONTEXT.md`: the telemetry guard decisions (DATA-15).
- `.planning/milestones/v2.0-phases/11-engineering-roadmap/11-09-PLAN.md` and `11-09-SUMMARY.md`: the clip pipeline (D-27, Q4 budget, `clip:derive`, `--check`).

### Research
- `.planning/research/PITFALLS.md`:
  - Pitfall 13: drone video weight, Hobby transfer, the guard, the CSP;
  - Pitfall 14: autoplay, WCAG 2.2.2 and 1.2.1, LCP and CLS with video, CI codecs.
- `.planning/research/STACK.md` § 3 "Drone video": what exists, the encoding recipe, the expected-size table, the codec table.
- `.planning/research/FEATURES.md` § 4 "Drone Video": accessibility rules, table stakes, anti-features.
- `.planning/research/SUMMARY.md`: conflict 5 (drone video placement and budgets) and D3.

### Next.js 16.4.5 bundled docs (AGENTS.md: read before writing Next code)
- `node_modules/next/dist/docs/01-app/02-guides/videos.md`: dimensions, poster, fallback content, accessible controls (`DemoClip.tsx` already cites it).

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- **`scripts/media/build-clip.mjs`** (`npm run clip:derive`, `-- --check` inside `data:check`):
  - **Encode:** ffmpeg through `execFileSync`, H.264 High, `+faststart`, stripped and bitexact.
  - **Poster:** taken from the encoded clip at `posterAt` through sharp WebP q82.
  - **Output:** hashed names in `public/media/` and the generated `data/generated/media-manifest.ts`.
  - **To generalise:** `WIDTH = 512` and the single clip id.
- **`data/schemas/media-manifest.ts`:** `MAX_CLIP_BYTES`, `MIN/MAX_CLIP_SECONDS` (4–10), `CLIP_IDS`, the `ClipSource` / `ClipsSidecar` / `MediaClipEntry` zod schemas. It imports only zod, because Node type-strips it.
- **`data/media/clips.json`:** the sidecar (`id`, `sourceSha256`, `start`, `duration`, `posterAt`, `crf`, `fps`).
- **`scripts/guards/lib/mp4-boxes.mjs`:** the ISO-BMFF walker. It forbids `uuid`, `XMP_`, `©xyz`, `loci` and `!bad`, and requires exactly one video track.
- **`scripts/guards/check-served-images.mjs`:** the served-asset guard. It applies the walker to every tracked MP4, a 1,572,864 B literal under `public/`, and the DATA-15 telemetry rules (sidecar extensions, GPS tracks).
- **`components/projects/DemoClip.tsx`:** the site's `<video>` pattern:
  - `muted` written bare so jsx-a11y `media-has-caption` accepts a silent clip;
  - `playsInline`, `preload="none"`, poster, `width`/`height` from the encoded file;
  - `aria-describedby` to the text alternative;
  - tests read `video.muted`.
- **`components/photos/region/HeaderSlot.tsx`:**
  - the 16:9 `bg-gallery` box (`data-region-header-slot`, full-bleed below 640 px);
  - the `h-11` caption row (`data-header-caption`);
  - the empty `data-header-control` span (`aria-hidden`, `size-11`) that becomes the toggle;
  - `headerSlotSizes` (`lib/photos/image-sizes.ts:105`).
- **`lib/ascent/capability.ts`:** `decideAscentMode(signals)`. It reads reduced motion first, then `navigator.connection?.saveData` (undefined outside Chromium); reuse its signals and precedence for D-07.

### Established Patterns
- **Committed media:** media files are generated on Tim's machine and committed; CI only checks them (`--check` needs neither ffmpeg nor the original). The committed bytes are authoritative.
- **Service worker:** `public/service-worker.js` sends media and every `Range` request straight to the network (it needs real 206 responses), so the loop needs no service-worker change.
- **CSP:** there is no `media-src`, so `default-src 'self'` covers a same-origin `<video>`. Don't touch `buildCsp`.
- **Visual suite:** `e2e/visual/routes.spec.ts` has the region shots Saalfelden `top` (`railCurrent: 1`) and `plate`. Baselines come only from the CI dispatch; threshold 0.01, so `changed` is exact; `check-snapshot-commit --allow <slug>`.
- **Copy:** copy checkpoints are word for word (17 D-14, 18 D-20).
- **Commits:** no attribution lines in commits or PRs (harness rule since 2026-11-25).

### Integration Points
- **`app/(site)/photos/regions/[region]/page.tsx:137`:** renders `<HeaderSlot id={region.id} />`. The loop branch goes into HeaderSlot (or a client child of it) and leaves loop-less regions unchanged.
- **`e2e/photos-region.spec.ts:831`:** asserts the empty `data-header-control`. It becomes a two-way assertion: empty on Zermatt and Ortler, the toggle on Saalfelden.
- **`data/regions/regions.json`:** the Saalfelden record, if the loop reference lives there.
- **The audit gate (`e2e/routes.ts`):** Saalfelden is in `AUDIT_SWEEP`; CLS and axe must stay clean with the video mounted.

</code_context>

<specifics>
## Specific Ideas

- Tim picked the Recommended option on all 19 questions.
- The loop is atmosphere at the top of an ascent: the poster is a real frame of the flight, it moves only when the visitor's settings allow, and the control sits in the caption row like the rest of the sheet's furniture, never on the picture.

**Tim-gated inputs, in order:**
1. **The master:** the graded SDR Rec.709 single-shot master (one uncut flight, 6–12 s, no titles, transitions or bars) in `assets/clips-original/` before planning (D-03 as amended, D-04). **Done 2026-12-19**; the DJI original is out of the folder (checked the same day).
2. **The width:** his pick between the 1280 and 1920 encodes in research (D-09). **Done 2026-12-19: 1280 px.**
3. **Vercel usage:** the dashboard's 30-day Fast Data Transfer and `/photos` views (as amended) at the projection checkpoint (D-13).
4. **Copy:** approval of the flight title, the description and the control names at the copy checkpoint (D-17).
5. **UI-SPEC:** approval of the addendum (D-20). **Done 2026-12-19.**
6. **PNGs:** the PNG commit for the Saalfelden set (D-21).

**Context:** Phase 19 is v2.1's last phase. Phases 15–18 are local and unpushed, so production still lacks the region routes (18-UAT note); shipping is a separate step after this phase.

</specifics>

<deferred>
## Deferred Ideas

- **AV1 rendition:** about half the bytes, but it needs the Gyan full ffmpeg build and an `av01` guard rule. Revisit if the H.264 budget or the projection is tight.
- **A phone rendition (~960 px):** not chosen in D-09.
- **Loops for Zermatt and Ortler:** a data change once Tim has footage from those regions (D-01).
- **Footage from Zürich, Airolo and Vättis:** no region covers these places, so it would need new regions (Phase 16-type content work).
- **`VideoObject` JSON-LD (D-16).**
- **A flight path drawn on the plate from drone telemetry** (FEATURES § 4 differentiator): out, because telemetry is never read.
- **Already deferred by the requirements:** VIDEO-F1 (films with sound, external host, captions) and VIDEO-F2 (loops inline in the sequence, clips in the lightbox).

</deferred>

---

*Phase: 19-drone-loops*
*Context gathered: 2026-11-26*
