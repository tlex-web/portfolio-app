---
phase: 19-drone-loops
plan: 02
subsystem: media
tags: [clip-pipeline, ffmpeg, h264, byte-cap, served-asset-guard, selftest, poster, d-05, d-10, d-11, d-12, d-24]
status: complete

requires:
  - phase: 11-09
    provides: "clip:derive, the MP4 box walker and the served-asset guard's video rules"
  - phase: 15
    provides: "the spliced telemetry-track fixtures in selftest.mjs (DATA-15)"
  - phase: 19-01
    provides: "the phase's starting numbers and the pinned header markup"
provides:
  - "scripts/media/lib/clip-args.mjs: LOOP_FPS, loopShape, cutArgs, outAndBackArgs, pure and pinned"
  - "Proof that the pipeline's loop is the file of D-09, byte for byte"
  - "CLIP_LIMITS per clip id (recipe, width, byte cap, poster widths); LOOP_MAX_BYTES 3,735,552"
  - "The sidecar's optional `original` file stem and the manifest's optional `poster.variants`"
  - "Responsive posters: AVIF and WebP at 640, 1088 and 1280 px"
  - "The guard's own cap for saalfelden-loop.<hash>.mp4 directly in public/media/, and the DJI-shaped selftest"
affects: [19-03, 19-04, 19-08]

actuals:
  tokens: 15770    # chars/4 over the diff fd29bb1..62ab658 (63,082 chars)
  tasks: 3
  commits: 3       # measured: git rev-list --count fd29bb1..HEAD before the SUMMARY commit
plan_head_before: fd29bb1ddfe8d939eca70e2eb6327093fec0cbbd
plan_head_after: 62ab658a7d1833d5194e909949c0f40d5bb0972e

tech-stack:
  added: []
  patterns:
    - "Limits belong to a clip id (CLIP_LIMITS), so a new clip states its own recipe, width, cap and poster widths"
    - "A cap lives in two places as independent literals, and a Jest row pins them equal"
    - "ffmpeg arguments come from a module without imports, so tests pin them element for element without running ffmpeg"

key-files:
  created:
    - scripts/media/lib/clip-args.mjs
  modified:
    - scripts/media/build-clip.mjs
    - data/schemas/media-manifest.ts
    - data/generated/media-manifest.ts
    - data/__tests__/media-manifest.test.ts
    - scripts/guards/check-served-images.mjs
    - scripts/guards/selftest.mjs
    - scripts/README.md

key-decisions:
  - "19-02: the pipeline's loop encode equals D-09 byte for byte (3,336,485 B, sha256 e18517c7...), so 19-03 can commit it without a fresh look"
  - "19-02: limits are per clip id in CLIP_LIMITS; MAX_CLIP_BYTES stays 1,572,864 and the loop's 3,735,552 B cap holds only for its exact hashed name directly in public/media/"
  - "19-02: the loop's poster.src is the 1280 px WebP; poster.variants holds one URL per string, and the srcset is joined in server code"

requirements-completed: []  # VIDEO-02 stays Pending: 19-03 (the loop itself) and 19-08 also carry it

coverage:
  - id: D1
    description: "The out-and-back recipe reproduces the encode of D-09 byte for byte"
    requirement: VIDEO-02
    verification:
      - kind: other
        ref: "Task 1's third verify: sha256 and size of <os temp dir>/clip-proof-19/saalfelden-loop.mp4 against D-09"
        status: pass
      - kind: unit
        ref: "data/__tests__/media-manifest.test.ts#its arguments are the command of the encode Tim picked, in order"
        status: pass
    human_judgment: false
  - id: D2
    description: "The cut recipe and the coin-flip files are unchanged"
    requirement: VIDEO-02
    verification:
      - kind: unit
        ref: "data/__tests__/media-manifest.test.ts#the committed coin-flip entry gives the same arguments as before, element for element"
        status: pass
      - kind: other
        ref: "npm run clip:derive, then git diff --quiet dbad2d3 -- public/media"
        status: pass
    human_judgment: false
  - id: D3
    description: "Each clip id has its own limits in the schema and the guard, to the byte"
    requirement: VIDEO-02
    verification:
      - kind: unit
        ref: "data/__tests__/media-manifest.test.ts#limits per clip id (19 D-12)"
        status: pass
      - kind: integration
        ref: "scripts/guards/selftest.mjs#served-images: clip cap (6 cases)"
        status: pass
    human_judgment: false
  - id: D4
    description: "A file shaped like a whole DJI recording fails the guard under the loop's own name"
    requirement: VIDEO-02
    verification:
      - kind: integration
        ref: "scripts/guards/selftest.mjs#a DJI-shaped recording under saalfelden-loop's name fails on its tracks, position box and uuid box"
        status: pass
    human_judgment: false
  - id: D5
    description: "The pipeline writes the loop's responsive poster set from frame 0"
    requirement: VIDEO-02
    verification:
      - kind: other
        ref: "build-clip.mjs --root <temp root with the loop's sidecar entry>, then --check and the guard on that root"
        status: pass
    human_judgment: false

duration: 39min
completed: 2026-12-19
---

# Phase 19 Plan 02: Out-and-Back Recipe and Per-Clip Limits Summary

**The clip pipeline builds the drone loop from two numbers, and the result is the D-09 file byte for byte. Each clip id now has its own width, byte cap and posters, checked in the schema and separately in the served-asset guard. The coin-flip files did not change, and no loop file is in the repo yet.**

## Proof encode (19-03 reads this line)

Proof encode: 3336485 B, sha256 e18517c7edb9df8d9bc35194354414341f90a8d9d2882148537ccbb293ffa252, matches D-09

- Encode time: **568.5 s** (9 min 29 s) with lint running beside it, ffmpeg 9.0.2.
- The file stays in `<os temp dir>/clip-proof-19/saalfelden-loop.mp4`.

## Performance

- **Duration:** 39 min (2026-12-19T15:16Z to 15:55Z)
- **Tasks:** 3 of 3
- **Files:** 1 created, 7 modified

## Task Commits

1. **Task 1 (tracer): the out-and-back recipe** - `0dd3698` (feat)
2. **Task 2: limits per clip id** - `cf7c4a2` (feat)
3. **Task 3: selftest cases** - `62ab658` (test)

Each tdd task is one commit, as the plan asks, so its RED run is recorded below instead of in a `test(...)` commit.

## Task 1: the recipe

- `loopShape` turns `start` and `duration` into the frame numbers. 5.005 s and 9.943 s give 298 frames, half 149, 94 source frames per leg and zone 286-297. A second shape (6.006 s) moves every number in the graph.
- It refuses a length over 10 s (10 s itself rounds to 300 frames, 10.01 s), a start with fewer than two frames before it, and a value that is not a finite number.
- The `cut` pin was typed from the old function's output before the function moved.

**RED** (stub module in place, so the rows failed on their assertions): `Tests: 13 failed, 11 passed, 24 total`, for example

```
● the approved loop is 298 frames at 30000/1001 fps, with 94 source frames per leg
-   "den": 1001,
-   "num": 30000,
+   "den": 0,
+   "num": 0,
```

**GREEN:** 24 passed. The tracer's verify commands passed again before Task 2 started.

## Task 2: limits per clip id

| Clip | Recipe | Width | Cap | Posters |
|---|---|---|---|---|
| `coin-flip-toss` | cut | 512 px | 1,572,864 B (`MAX_CLIP_BYTES`, unchanged) | one WebP of the clip's size |
| `saalfelden-loop` | out-and-back | 1280 px | 3,735,552 B (`LOOP_MAX_BYTES`) | AVIF and WebP at 640, 1088 and 1280 px |

**RED:** `Tests: 9 failed, 33 passed, 42 total`, for example

```
● limits per clip id (19 D-12) › a clip of exactly its cap passes and one byte more fails
Expected: true
Received: false
```

Some new rejection rows were already green, because the old schema refused every loop entry. **GREEN:** 42 passed.

`npm run clip:derive` encoded the coin-flip clip again and wrote the same two files; `git status --short public/media` printed nothing. The manifest changed only above the coin-flip entry's object.

**Full run on a temp root (extra):** with the loop's sidecar entry added there, write mode, `--check` and the guard all passed. The MP4 had the D-09 hash again. These are the names 19-03 should get:

| File | Bytes |
|---|---|
| `saalfelden-loop.e18517c7ed.mp4` | 3,336,485 |
| `saalfelden-loop-poster-640.58d73d0a69.avif` | 23,489 |
| `saalfelden-loop-poster-640.01c8a546e2.webp` | 52,026 |
| `saalfelden-loop-poster-1088.e9fbd0be34.avif` | 64,915 |
| `saalfelden-loop-poster-1088.68eda08c78.webp` | 141,160 |
| `saalfelden-loop-poster-1280.e1c412c020.avif` | 90,757 |
| `saalfelden-loop-poster-1280.32bc23f257.webp` | 197,394 |

The six poster sizes equal the table in 19-RESEARCH "Poster delivery (D-05)". The temp root, with its copies of the originals, is deleted.

## Task 3: the selftest

**Case count:** 299 before, **307** after. The eight new cases are six for the cap, one for the DJI-shaped clip and one for its determinism.

**Mutation, the guard's cap raised to 9_999_999:**

```
FAIL served-images: clip cap: saalfelden-loop fails one byte over its cap
  - expected exit 1, got 0
  - output lacks: video: size 3735553 B over 3735552 B
selftest: 306/307 cases passed
```

The Jest pin went red on the same mutation:

```
● limits per clip id (19 D-12) › the served-asset guard's own literals are the same caps
Expected: "['saalfelden-loop', 3_735_552]"
Received: "['saalfelden-loop', 9_999_999]"
```

The guard was restored with `git restore`. The DJI-shaped clip is synthetic, built per run and written only into temp roots.

## Verification

| Check | Result |
|---|---|
| `media-manifest.test.ts` after Task 1; with `plates.test.ts` after Task 2 | 24 passed; 103 passed |
| `clip:derive -- --check`, `guard:images` | `clips: OK`, `served-images: OK` |
| Proof encode against D-09 and the line above | exit 0 |
| `npm run lint && npm run type-check` | exit 0 for each task |
| `guard:selftest` | 307/307 |
| Passing cases that name the loop or the DJI-shaped clip | 8 (needs 7) |
| `scripts/guards/__selftest__` has no new file | exit 0 |
| `public/media/` and `mp4-boxes.mjs` against dbad2d3 | no difference |
| `encodeArgs` in build-clip.mjs; `import` lines in clip-args.mjs | 0; 0 |
| Full Jest (extra) | 130 suites, 2840 passed (2809 before) |
| `check-snapshot-commit.mjs --none` on each commit | OK (0 changed) |

## Decisions Made

- **The loop's `poster.src`** is the 1280 px WebP, as the plan says. 19-04 joins the srcset from `poster.variants`.
- **The manifest schema also checks the width,** so a loop entry at 1920 px or a coin-flip entry at 1280 px fails.

## Deviations from Plan

**1. [Rule 2 - Missing critical] scripts/README.md updated with the guard**
- **Found during:** Task 2
- **Issue:** the README's table of guard rules gave 1.5 MiB as the only cap under `public/`.
- **Fix:** one clause names the loop's cap. Task 2's commit therefore has six files, not five.
- **Files modified:** scripts/README.md
- **Commit:** `cf7c4a2`

**2. [Rule 2 - Missing critical] loopShape also refuses a loop of 12 frames or fewer**
- **Found during:** Task 1
- **Issue:** a zero or negative length would give a zone with negative frame numbers.
- **Fix:** a RangeError and a test row.
- **Files modified:** scripts/media/lib/clip-args.mjs, data/__tests__/media-manifest.test.ts
- **Commit:** `0dd3698`

**Total deviations:** 2 auto-fixed (both Rule 2). No scope change.

## Issues Encountered

None.

## Known Stubs

None. `saalfelden-loop` is a known id without a sidecar entry until 19-03 adds it.

## Next Phase Readiness

- Ready for 19-03. The sidecar entry it needs is `original` "saalfelden-loop-master", `start` 5.005, `duration` 9.943, `posterAt` 0, `crf` 25, without `fps`. Write mode takes about 10 minutes, so it should run in the background.
- Nothing from this plan needs Tim: the encode matches the one he picked.

---
*Phase: 19-drone-loops*
*Completed: 2026-12-19*

## Self-Check: PASSED

The created file exists, the three task commits are ancestors of HEAD, the proof line matches the file on disk, and `public/media/` equals dbad2d3.
