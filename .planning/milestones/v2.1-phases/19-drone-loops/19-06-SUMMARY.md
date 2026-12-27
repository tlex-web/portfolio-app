---
phase: 19-drone-loops
plan: 06
subsystem: testing
tags: [drone-loop, playwright, reduced-motion, save-data, client-js, lcp, client-graph, cls, d-05, d-07, d-22, d-23]
status: complete

requires:
  - phase: 19-01
    provides: "the client-JS base 1,827,921 B and the perf spec that names the LCP element's file"
  - phase: 19-03
    provides: "the approved button names and failure line"
  - phase: 19-05
    provides: "the drone loop's island and its unit-tested state table"
provides:
  - "Eight rows per region with a loop, in real browsers: both gates, the refusal, the visitor's pause, the live switch, the failure, the missing poster, the keyboard"
  - "data/generated/media-manifest.ts on the client-graph guard's server-only list"
  - "Client JS on the final code: 1,832,008 B in 21 files, +4,087 B of the 4,096 B budget"
  - "The LCP element on Saalfelden with the film playing: saalfelden-loop-poster-1088.e9fbd0be34.avif"
affects: [19-07, 19-08]

actuals:
  tokens: 3977    # chars/4 over the diff aa5c34f..0d23aa6 (15,911 chars)
  tasks: 2
  commits: 2      # measured: git rev-list --count aa5c34f..HEAD before the SUMMARY commit
plan_head_before: aa5c34ff30ff79e9f85cfe12a5f0e8888833ff9e
plan_head_after: 0d23aa69bf3ac4e8e1d76cb287b76530ad2984ae

tech-stack:
  added: []
  patterns:
    - "A browser row about media stubs play() and reads the stub's call count back, or aborts a file and checks that the list of aborted requests is not empty"
    - "A stubbed frame callback shows the video layer without playback, so 'back to the poster' is a real change of opacity"

key-files:
  created: []
  modified:
    - e2e/photos-region.spec.ts
    - lib/__tests__/client-graph.test.ts

key-decisions:
  - "19-06: the browsers showed no defect in the island, so DroneLoop.tsx is unchanged and client JS stays at 1,832,008 B, 9 B under the cap"
  - "19-06: with the film playing in the perf profile, the LCP element on Saalfelden is still the poster (local, one sample); 19-08 measures the time in the container"

requirements-completed: []  # VIDEO-01 also belongs to 19-07 and 19-08

coverage:
  - id: D1
    description: "Under reduced motion or Save-Data the poster and Play stand, the video has no src and no MP4 is requested"
    requirement: VIDEO-01
    verification:
      - kind: e2e
        ref: "e2e/photos-region.spec.ts#under reduced motion the poster and Play stand, and no MP4 is requested"
        status: pass
      - kind: e2e
        ref: "e2e/photos-region.spec.ts#under Save-Data the poster and Play stand, and no MP4 is requested"
        status: pass
    human_judgment: false
  - id: D2
    description: "A refusal and a failure are silent without a press; after a press the status line speaks, and the next press asks afresh"
    requirement: VIDEO-01
    verification:
      - kind: e2e
        ref: "e2e/photos-region.spec.ts#a refused play() is silent and not repeated by scrolling; a refused press says so"
        status: pass
      - kind: e2e
        ref: "e2e/photos-region.spec.ts#a film that fails is silent until a press, and the next press asks for it afresh"
        status: pass
    human_judgment: false
  - id: D3
    description: "The visitor's pause lasts, a live switch to reduced motion returns to the poster with the focus kept, and the button works by keyboard"
    requirement: VIDEO-01
    verification:
      - kind: e2e
        ref: "e2e/photos-region.spec.ts#the visitor's pause outlasts scrolling away and back; Play asks again"
        status: pass
      - kind: e2e
        ref: "e2e/photos-region.spec.ts#reduced motion switched on returns to the poster with the focus kept; off starts nothing"
        status: pass
      - kind: e2e
        ref: "e2e/photos-region.spec.ts#Tab reaches the button, and Enter and Space switch it"
        status: pass
    human_judgment: false
  - id: D4
    description: "Without its poster the gallery box keeps its size with no broken-image text, and the button works"
    requirement: VIDEO-01
    verification:
      - kind: e2e
        ref: "e2e/photos-region.spec.ts#without its poster the box keeps its size and stays silent, and the button works"
        status: pass
    human_judgment: false
  - id: D5
    description: "The media manifest reaches no client entry, and client JS is within base + 4,096 B"
    requirement: VIDEO-01
    verification:
      - kind: unit
        ref: "lib/__tests__/client-graph.test.ts#no client entry reaches a server-only module"
        status: pass
      - kind: other
        ref: "fresh build, byte sum and string search of .next/static/chunks: 1,832,008 B, delta 4,087, no server-only string"
        status: pass
    human_judgment: false
  - id: D6
    description: "With the film free to play, the LCP element on Saalfelden is the poster"
    requirement: VIDEO-01
    verification:
      - kind: e2e
        ref: "e2e/perf/photo-baseline.spec.ts#region and photo page mobile LCP (record-only), one local sample"
        status: pass
    human_judgment: false

duration: 19min
completed: 2026-12-19
---

# Phase 19 Plan 06: The Loop's Gates and Failures in Real Browsers Summary

**Eight new browser rows show that Saalfelden's flight stays still when asked to, says so when a press fails, and survives a missing poster. They found no defect, so the island is unchanged. Client JS is 1,832,008 B (+4,087 B of 4,096 B), and the poster stays the LCP element while the film plays.**

## Performance

- **Duration:** 19 min (2026-12-19T17:57Z to 18:16Z)
- **Tasks:** 2 of 2
- **Files:** 2 modified

## Task Commits

1. **Task 1 (tracer): the gates, the refusal, the failure and a missing poster** - `d7f2562` (test)
2. **Task 2: the manifest on the client-graph guard** - `0d23aa6` (test)

## The new rows

All in "Drone loop gates and failure (VIDEO-01)", for every region with a loop (today Saalfelden).

| Row | Chromium | Firefox | WebKit (Windows) |
|---|---|---|---|
| Under reduced motion: poster, Play, no `src`, no MP4 request in 2 s | pass | pass | pass |
| Under Save-Data: the same | pass | pass | pass |
| A refused `play()`: silent, not repeated by scrolling; a refused press fills the status line | pass | pass | pass |
| The visitor's pause outlasts scrolling; Play asks again | pass | pass | pass |
| Reduced motion on: poster, focus kept; off starts nothing | pass | pass | pass |
| A failed film: silent until a press; the next press clears the line and asks afresh | pass | pass | not run (`@no-win-webkit`) |
| No poster: 16:9 `gallery` box, no text, the button works | pass | pass | pass |
| Tab, Enter and Space | pass | pass | pass |

The plan asks for Chromium and Firefox. WebKit was run as well, because CI runs it.

**Each row was seen to fail.** The describe ran against two builds with a deliberately broken island, and the file was restored after each:

| Change to the island | Rows that went red |
|---|---|
| Gates ignored at load; `NotAllowedError` treated as nothing; Chromium's own pause taken as a stop | both gate rows, the refusal and the missing poster in all three engines; the failure row in Chromium (19-05's bug, which only Chromium has) |
| Every return to view starts over; no return to the poster; the button remounted on each press; the failure line always present | the pause, live switch and keyboard rows in all three engines, plus every row that needs an empty status line |

**How two rows avoid depending on the codec (D-22):**
- After the route is restored, the film may or may not decode. The row records the status line's texts and checks that the first one after the press is empty and that the file is requested again.
- In the live-switch row a stubbed frame callback makes the video layer opaque, so the return to the poster is a visible change. Nothing plays.

## Measurements

| Measure | Result |
|---|---|
| Client JS base (19-01) | 1,827,921 B in 21 files |
| Client JS now, fresh build | **1,832,008 B** in 21 files |
| Delta against the cap | **+4,087 B** of 4,096 B, 9 B left |
| Registry fact, loop URL or description in a chunk | none |
| LCP element on Saalfelden | **`saalfelden-loop-poster-1088.e9fbd0be34.avif`** (one local sample, times discarded) |
| Audit CLS, `/photos/regions/saalfelden` at 1440 px | **0** |

**The film was really playing when the LCP was read.** A script in local Chromium, with the perf profile and on a plain desktop, found the video running and opaque at 3 s and at 20 s. The last LCP entry was the poster's `<img>` both times.

## Verification

| Command | Result |
|---|---|
| Task 1 Playwright, region spec, Chromium and Firefox | exit 0, 287 passed (145 and 142); run again after the commit as the tracer gate: 287 passed |
| New rows and header-slot rows in WebKit (extra) | exit 0, 23 passed |
| Task 2 Jest, client graph and region suites | exit 0, 86 passed |
| photos-lightbox, keyboard, demo-clip | exit 0, 246 passed: Chromium 132 (110, 11, 11), Firefox 114 (92, 11, 11) |
| audit in Chromium | exit 0, 21 passed, 0 flaky |
| Build and client JS | exit 0 |
| LCP spec, one sample | exit 0 |
| `npm run lint`, `npm run type-check` | exit 0 after each task |
| Full Jest (extra) | 131 suites, 2911 tests passed |

The Playwright commands ran with `PW_PROD=1 PW_REUSE=1` against a production server started from a fresh build, not with a build per command. App code did not change between those runs. The build measurement and the LCP spec ran alone.

| Acceptance | Result |
|---|---|
| `Drone loop gates and failure` in the spec | 1 |
| `'playing'` or `currentTime` in the spec | 0 |
| `data/generated/media-manifest.ts` in the guard's test | 2 |
| No change to package files, `components/home` or `lib/ascent` since dbad2d3 | exit 0 |
| `check-snapshot-commit.mjs --none` after each commit | OK (0 changed) |

**The guard entry was seen red:** with a value import of the manifest in the island, the test failed and named `components/photos/region/DroneLoop.tsx -> data/generated/media-manifest.ts`.

## Deviations from Plan

**1. [Process] Task 2's guard entry was written before Task 1's tracer gate**
- The five lines in `client-graph.test.ts` were written while Task 1's Playwright run was still going, and committed after the gate had passed. No browser test reads that file.

**2. `requirements-completed` is empty**
- VIDEO-01 is also claimed by later plans of this phase, so it stays Pending.

**Total deviations:** 0 auto-fixed, 2 recorded. `DroneLoop.tsx` and its test are in `files_modified` in case of a defect; none was found, so neither changed.

## Issues Encountered

On their first run the missing-poster row failed in all three engines. The mistake was in the test: it read `--color-gallery`, which Tailwind's inline theme does not emit. It now reads `--gallery-black`. The island was right.

## Known Stubs

None.

## Next Phase Readiness

- Ready for 19-07.
- **Not yet shown:** the failure row in WebKit. Windows WebKit loads media outside Playwright's routes, so Linux WebKit runs the row for the first time in the next CI run.
- **9 B of client JS are left.** Any later fix in a client chunk has to make room first.
- Still open for an iPhone: Low Power Mode, switching apps and back, and the step from the poster to the first frame (A8).
- Nothing was pushed or dispatched, the visual suite was not run and no PNG was committed. Port 3000 is free and `public/service-worker.js` is restored.

---
*Phase: 19-drone-loops*
*Completed: 2026-12-19*

## Self-Check: PASSED

Both modified files exist, both task commits are ancestors of HEAD, and every verify command and acceptance check above passes.
