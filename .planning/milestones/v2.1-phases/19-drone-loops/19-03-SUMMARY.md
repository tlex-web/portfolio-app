---
phase: 19-drone-loops
plan: 03
subsystem: media
tags: [drone-loop, clip-pipeline, poster, exiftool, transfer, copy, d-05, d-09, d-13, d-17, d-24]
status: complete

requires:
  - phase: 19-01
    provides: "Zermatt's container LCP (1284 ms), put to Tim at this plan's checkpoint"
  - phase: 19-02
    provides: "the out-and-back recipe, the limits per clip id and the proof encode"
provides:
  - "public/media/saalfelden-loop.e18517c7ed.mp4 and its six posters, committed once"
  - "mediaManifest['saalfelden-loop'] with poster.variants at 640, 1088 and 1280 px"
  - "The five strings Tim approved, as the one line Approved copy (JSON) in this file"
  - "19-TRANSFER.md: the written projection and the cases that call for a new one"
  - "Zermatt's LCP limit for 19-08: 1300 ms"
affects: [19-04, 19-05, 19-06, 19-08]

actuals:
  tokens: 5593    # chars/4 over the text diff 0d251d1..e36d408 (22,370 chars, media files left out)
  tasks: 3
  commits: 3      # measured: git rev-list --count 0d251d1..HEAD before the final SUMMARY commit
plan_head_before: 0d251d10838ad0b4cfffbdc819abef7667f1b932
plan_head_after: e36d408593817bc4d90c66a714b52a81a72401aa

tech-stack:
  added: []
  patterns:
    - "Approved copy stands as one JSON line in a SUMMARY, and later plans compare the code with it"
    - "The projection's inputs stand as one JSON line, so a script can check the sum"

key-files:
  created:
    - public/media/saalfelden-loop.e18517c7ed.mp4
    - public/media/saalfelden-loop-poster-640.58d73d0a69.avif
    - public/media/saalfelden-loop-poster-640.01c8a546e2.webp
    - public/media/saalfelden-loop-poster-1088.e9fbd0be34.avif
    - public/media/saalfelden-loop-poster-1088.68eda08c78.webp
    - public/media/saalfelden-loop-poster-1280.e1c412c020.avif
    - public/media/saalfelden-loop-poster-1280.32bc23f257.webp
    - .planning/phases/19-drone-loops/19-TRANSFER.md
  modified:
    - data/media/clips.json
    - data/generated/media-manifest.ts
    - .planning/phases/19-drone-loops/19-08-PLAN.md
    - .planning/phases/19-drone-loops/19-CONTEXT.md
    - .planning/phases/19-drone-loops/19-VALIDATION.md

key-decisions:
  - "19-03: Tim approved the five loop strings; the Approved copy (JSON) line in 19-03-SUMMARY is the only source, and its description differs from the plan's draft"
  - "19-03: Zermatt's LCP limit for 19-08 is 1300 ms (Tim, 2026-12-19); it replaces 1280 ms"
  - "19-03: about 14,925 loop plays in 30 days reach 50 GB; /photos views read 0, so the projection is redone once the region pages have been live for 30 days"

requirements-completed: []  # VIDEO-02 also belongs to 19-08, VIDEO-03 to 19-04 and 19-08; both stay Pending

coverage:
  - id: D1
    description: "The loop Tim picked is in the repo once, byte for byte, with six posters from its frame 0"
    requirement: VIDEO-02
    verification:
      - kind: other
        ref: "Task 1's sha256 check, and git log on the MP4 (exactly one commit, e76f99b)"
        status: pass
      - kind: other
        ref: "npm run clip:derive -- --check && npm run guard:images"
        status: pass
    human_judgment: false
  - id: D2
    description: "The committed MP4 carries no GPS, XMP, location, make or model tag"
    requirement: VIDEO-02
    verification:
      - kind: other
        ref: "ExifTool 13.69 with the MIME type as positive control (Task 1's third verify)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The written transfer projection recomputes from its own inputs and is under 50 GB"
    requirement: VIDEO-02
    verification:
      - kind: other
        ref: "Task 3's first verify: projected 0.2 GB, plays to 50 GB 14925"
        status: pass
    human_judgment: false
  - id: D4
    description: "The flight title, description, two control names and failure line are approved by Tim and on record"
    requirement: VIDEO-03
    verification:
      - kind: manual_procedural
        ref: "Tim's reply of 2026-12-19, quoted below"
        status: pass
      - kind: other
        ref: "Task 3's second verify: lengths and the Play/Pause pattern"
        status: pass
    human_judgment: false

duration: 34min
completed: 2026-12-19
---

# Phase 19 Plan 03: The Loop, Its Words and Its Transfer Summary

**The Saalfelden loop Tim picked is in the repository with six posters and no location or device tag. Tim approved its five texts, and 19-TRANSFER.md shows that about 14,925 plays in 30 days would bring the site to half of Hobby's 100 GB.**

## Performance

- **Duration:** 34 min (2026-12-19T15:58Z to 16:32Z), with the wait for Tim's reply included
- **Tasks:** 3 of 3
- **Files:** 8 created, 5 modified, plus this SUMMARY

## Task Commits

1. **Task 1 (tracer): the loop, its posters, the sidecar and the manifest** - `e76f99b` (feat), nine files
2. **Task 2: Zermatt's limit from Tim's reply** - `e2d9c0d` (docs)
3. **Tasks 2 and 3: the approved copy and the transfer projection** - `e36d408` (docs)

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
- **Copy drafts:** the plan's five drafts were inside their limits (35, 174, 17, 18 and 56 characters), but two phrases in the description went further than the picture:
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

The description is not the draft in 19-03-PLAN.md and 19-RESEARCH.md. 19-04 and 19-05 take every string from the line above. The approved description has 180 characters.

**Zermatt's limit** moved to 1300 ms in 19-08-PLAN.md (the truth, the action, the verify command and its `fails_when`), in a dated amendment under D-05 in 19-CONTEXT.md, and in the matching row of 19-VALIDATION.md. `bash -n` on the changed command exits 0. What 18-29 and 19-01 recorded stays as written.

## Task 3: the transfer projection

| Check | Result |
|---|---|
| `Inputs (JSON)` check | exit 0: `projected 0.2 GB, plays to 50 GB 14925` |
| `Approved copy (JSON)` check | exit 0 |
| `tbd` or `todo` in 19-TRANSFER.md | 0 |
| Window dates and the stand-in sentence | present |
| Source URL on every Vercel fact | yes; the three pages were read again on 2026-12-19 and still say it |

- **The projected month is only today's transfer.** V is 0, so the formula adds nothing for the loop. The number of plays carries the argument, and it doesn't depend on V.
- **The 0 is not explained.** Nobody may have opened `/photos`, or Analytics may not be recording those views. The document says both and puts no other number in its place.
- **A new projection is due** once the region pages have been live for 30 days, when Saalfelden passes 1,492 views in 30 days, or when another or larger loop ships.

## Plan-level verification

Run again after the projection commit: the MP4's sha256, `clip:derive -- --check`, `guard:images`, the ExifTool check and `npm run lint` all exit 0. The MP4 is in one commit, and all three commits pass `check-snapshot-commit.mjs --none`. Nothing was pushed or dispatched.

## Deviations from Plan

**1. [Process] Three planning files outside `files_modified` were changed**
- **Found during:** Task 2
- **Issue:** Tim set a new limit for Zermatt, and 19-08's verify command had 1280 as a literal.
- **Change:** 19-08-PLAN.md, 19-CONTEXT.md and 19-VALIDATION.md now say 1300 ms. Only Zermatt's limit changed.
- **Commit:** `e2d9c0d`

**2. `requirements-completed` is empty**
- VIDEO-02 is also claimed by 19-08, and VIDEO-03 by 19-04 and 19-08. Both stay Pending until those plans finish.

**Total deviations:** 0 auto-fixed, 2 recorded. No scope change.

## Issues Encountered

None.

## Known Stubs

None. No page renders the loop yet; 19-04 adds the poster and the texts, and 19-05 the player.

## Next Phase Readiness

- Ready for 19-04. It reads the title and description from the `Approved copy (JSON)` line, not from the plan's table or RESEARCH.
- Worth a look by Tim when convenient: whether Analytics records a visit to `/photos` at all. The next projection needs a count that works. It blocks nothing in this phase.

---
*Phase: 19-drone-loops*
*Completed: 2026-12-19*

## Self-Check: PASSED

The eight created files exist, the three commits are ancestors of HEAD, and both Task 3 checks pass on this file and on 19-TRANSFER.md.
