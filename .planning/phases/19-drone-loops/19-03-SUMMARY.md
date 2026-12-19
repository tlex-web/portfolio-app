---
phase: 19-drone-loops
plan: 03
subsystem: media
tags: [drone-loop, clip-pipeline, poster, exiftool, transfer, copy, d-05, d-09, d-13, d-17, d-24]
status: draft  # Tasks 1 and 2 done; becomes `complete` after Task 3

requires:
  - phase: 19-01
    provides: "Zermatt's container LCP (1284 ms), put to Tim at this plan's checkpoint"
  - phase: 19-02
    provides: "the out-and-back recipe, the limits per clip id and the proof encode"
provides:
  - "public/media/saalfelden-loop.e18517c7ed.mp4 and its six posters, committed once"
  - "mediaManifest['saalfelden-loop'] with poster.variants at 640, 1088 and 1280 px"
affects: [19-04, 19-05, 19-08]

key-files:
  created:
    - public/media/saalfelden-loop.e18517c7ed.mp4
    - public/media/saalfelden-loop-poster-640.58d73d0a69.avif
    - public/media/saalfelden-loop-poster-640.01c8a546e2.webp
    - public/media/saalfelden-loop-poster-1088.e9fbd0be34.avif
    - public/media/saalfelden-loop-poster-1088.68eda08c78.webp
    - public/media/saalfelden-loop-poster-1280.e1c412c020.avif
    - public/media/saalfelden-loop-poster-1280.32bc23f257.webp
  modified:
    - data/media/clips.json
    - data/generated/media-manifest.ts

plan_head_before: 0d251d10838ad0b4cfffbdc819abef7667f1b932
---

# Phase 19 Plan 03: The Loop, Its Words and Its Transfer Summary

**DRAFT. Tasks 1 and 2 are done.**

- **Started:** 2026-12-19T15:58Z

## Task Commits

1. **Task 1 (tracer): the loop, its posters, the sidecar and the manifest** - `e76f99b` (feat), nine files

## Task 1: the loop in the repository

`npm run clip:derive` in write mode: exit 0 after 653 s, ffmpeg 9.0.2. The coin-flip files came out identical.

| File | Bytes | RESEARCH | Equal |
|---|---|---|---|
| `saalfelden-loop.e18517c7ed.mp4` | 3,336,485 | 3,336,485 | yes |
| `saalfelden-loop-poster-640.58d73d0a69.avif` | 23,489 | 23,489 | yes |
| `saalfelden-loop-poster-640.01c8a546e2.webp` | 52,026 | 52,026 | yes |
| `saalfelden-loop-poster-1088.e9fbd0be34.avif` | 64,915 | 64,915 | yes |
| `saalfelden-loop-poster-1088.68eda08c78.webp` | 141,160 | 141,160 | yes |
| `saalfelden-loop-poster-1280.e1c412c020.avif` | 90,757 | 90,757 | yes |
| `saalfelden-loop-poster-1280.32bc23f257.webp` | 197,394 | 197,394 | yes |

- **MP4:** sha256 `e18517c7edb9df8d9bc35194354414341f90a8d9d2882148537ccbb293ffa252`, the D-09 hash, also read from the staged blob before the commit. 1280 x 720, 9.943 s, 298 frames, H.264 High, yuv420p.
- **Box walker** (`checkMp4` with the 3,735,552 B cap): no violation.
- **Posters are frame 0:** mean difference to the MP4's frame 0 is 2.5 to 4.7 of 255 per channel; to frames 74 and 149 it is 21 to 29. None carries EXIF, XMP, IPTC or ICC data.
- **ExifTool 13.69** on the committed file: MIME type `video/mp4` (the positive control), and no output for the GPS, XMP, Keys, UserData, ItemList, location, make and model query. All six create and modify dates read `0000:00:00 00:00:00`; the handler reads `VideoHandler`.
- `public/media/` now holds 4,124,614 B.

| Verify command | Result |
|---|---|
| sha256 of the MP4 | exit 0 |
| `clip:derive -- --check` and `guard:images` | exit 0, `clips: OK`, `served-images: OK` |
| ExifTool check | exit 0 |
| Coin-flip files unchanged since dbad2d3; loop MP4 in exactly one commit | exit 0, `e76f99b` |
| `media-manifest.test.ts`, lint, type-check | exit 0: 42 tests passed, lint and type-check clean (selftest 307/307) |

| Acceptance | Result |
|---|---|
| `/media/saalfelden-loop` lines in the manifest | 8 (needs 8 or more) |
| `git ls-files assets` ending in .mp4 or .mov | none |
| Files in the commit | 9 |
| `check-snapshot-commit.mjs --none` | OK (0 changed) |

Before the files were staged, `guard:images` reported seven violations of the form "listed in the manifest but not tracked". After `git add` it passed.

## Task 2: what Tim was shown

Frames 0, 74 and 149 were extracted from the committed MP4 and looked at, with enlarged crops of the castle and the small bright objects at the edges.

- **P9:** no person, vehicle, plate or readable text in those frames. A short aircraft trail is at the right edge of frame 149.
- **Copy drafts:** all five are inside their limits (35, 174, 17, 18 and 56 characters). Two phrases in the description go further than the picture:
  - "limestone" names a rock type; the frames show pale, bare rock.
  - "the peaks slide behind the tower": the peaks stand above the castle and shift left against it by about 105 px of 1280. What is directly behind the tower is forest, so no peak passes behind it.

The checkpoint message showed him the description with both phrases changed, and said why.

## Copy and usage (Tim's reply, verbatim)

The question: "Do you approve the five texts as shown (or which would you change), what are the two Vercel numbers, and which Zermatt limit should I use?"

Tim, 2026-12-19:

> yes, 0.2 GB, 0, 1300ms

| Part | What it answers |
|---|---|
| "yes" | The five texts are approved as the message showed them |
| "0.2 GB" | Fast Data Transfer, last 30 days |
| "0" | Page views of `/photos`, last 30 days |
| "1300ms" | Zermatt's LCP limit for 19-08, in place of 1280 ms |

**Window:** 2026-11-20 to 2026-12-19. The message said these dates would be recorded unless he gave others. He gave none, so they are the message's dates, not his.

Approved copy (JSON): {"title":"Castle below pale peaks, slow orbit","description":"A white castle with a square tower stands on a forested hillside below pale, rocky peaks. The camera drifts slowly sideways and back, and the peaks shift sideways above the castle.","play":"Play drone flight","pause":"Pause drone flight","failed":"Couldn't play the drone flight. Press Play to try again."}

The description is not the draft in 19-03-PLAN.md and 19-RESEARCH.md. 19-04 and 19-05 take every string from the line above.

## Deviations from Plan

None so far.
