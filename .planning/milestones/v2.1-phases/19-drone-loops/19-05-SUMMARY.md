---
phase: 19-drone-loops
plan: 05
subsystem: ui
tags: [drone-loop, client-island, video, intersection-observer, reduced-motion, save-data, accessibility, d-06, d-07, d-08, d-20, d-22, d-23]
status: complete

requires:
  - phase: 19-03
    provides: "the Approved copy (JSON) line: two button names and the failure line"
  - phase: 19-04
    provides: "DroneLoop in its server state, and the header's e2e rows"
provides:
  - "DroneLoop as a client island: in-view playback, one 44 px button, the motion and data gates, the failure line"
  - "PauseIcon and PlayIcon as inline single-weight copies"
  - "DroneLoop.test.tsx: the approved state table under a fake media element (35 tests)"
  - "Two e2e rows per region with a loop: the 44 px button, and Pause over the poster while play() is pending"
affects: [19-06, 19-07, 19-08]

actuals:
  tokens: 11517    # chars/4 over the diff 39aabb0..8e123bf (46,067 chars)
  tasks: 2
  commits: 4       # measured: git rev-list --count 39aabb0..HEAD before the SUMMARY commit
plan_head_before: 39aabb018d3de1e1ad65b736e70c56cbe8f1681c
plan_head_after: 8e123bfa200bc42db3c9c3818c67ee9c9d4435f5

tech-stack:
  added: []
  patterns:
    - "One state value (null, true, false or the failure line) drives the glyph, the name, playback and the status text"
    - "Each play() or pause() counts up a command number, and a late promise or frame callback acts only if its number is still the latest"

key-files:
  created:
    - components/photos/region/__tests__/DroneLoop.test.tsx
  modified:
    - components/photos/region/DroneLoop.tsx
    - components/photos/region/HeaderSlot.tsx
    - components/icons/inline-phosphor.tsx
    - components/icons/__tests__/inline-phosphor.test.tsx
    - e2e/photos-region.spec.ts

key-decisions:
  - "19-05: client JS is 1,832,008 B in 21 files, 9 B under D-23's cap of 1,832,017 B; any addition to a client chunk before 19-06 measures would break the cap"
  - "19-05: a refused play() goes back to the poster even if a frame was shown (UI-SPEC S1); a failure keeps the shown frame (S6)"
  - "19-05: Chromium and Edge pause a film that fails, so the island ignores a pause event while the element has an error set; its error event handles that case"

requirements-completed: []  # VIDEO-01 also belongs to 19-06, so it stays Pending

coverage:
  - id: D1
    description: "The loop starts muted in view, pauses out of view, resumes on return and never after the visitor's pause; no src before the first request"
    requirement: VIDEO-01
    verification:
      - kind: unit
        ref: "components/photos/region/__tests__/DroneLoop.test.tsx#DroneLoop: server state and first request (S0, S2)"
        status: pass
      - kind: unit
        ref: "components/photos/region/__tests__/DroneLoop.test.tsx#DroneLoop: the button and the view (S3, S4, S5)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Under reduced motion, Save-Data or a refused play() the slot shows the poster and Play, and one press plays"
    requirement: VIDEO-01
    verification:
      - kind: unit
        ref: "components/photos/region/__tests__/DroneLoop.test.tsx#DroneLoop: a refused play() (S2 to S1)"
        status: pass
      - kind: unit
        ref: "components/photos/region/__tests__/DroneLoop.test.tsx#DroneLoop: live settings, gates and the tab (P4, P5, S5)"
        status: pass
    human_judgment: false
  - id: D3
    description: "A failure returns the button to Play, speaks only after a press, and the next press loads afresh"
    requirement: VIDEO-01
    verification:
      - kind: unit
        ref: "components/photos/region/__tests__/DroneLoop.test.tsx#DroneLoop: a failure (S6)"
        status: pass
    human_judgment: false
  - id: D4
    description: "One 44 x 44 px button fills the reserved control slot after hydration; it reads Pause over the poster while play() is pending"
    requirement: VIDEO-01
    verification:
      - kind: e2e
        ref: "e2e/photos-region.spec.ts#after hydration the control holds exactly one 44 x 44 px button"
        status: pass
      - kind: e2e
        ref: "e2e/photos-region.spec.ts#while play() is pending the button reads Pause over the poster; a press reads Play"
        status: pass
    human_judgment: false
  - id: D5
    description: "On an iPhone: Low Power Mode, switching apps and back, and no visible step from the poster to the first frame"
    requirement: VIDEO-01
    verification: []
    human_judgment: true
    rationale: "No automated engine here reproduces iOS Low Power Mode or the poster-to-frame step (UI-SPEC A8, RESEARCH Pitfalls 7 and 8)"

duration: 48min
completed: 2026-12-19
---

# Phase 19 Plan 05: The Loop Plays, and Stops When Asked Summary

**Saalfelden's flight now plays, muted, while a quarter or more of its box is in view. One 44 px button pauses and plays it. Under reduced motion or Save-Data nothing loads until a press. The approved state table is covered by 35 unit tests, and client JS ends 9 B under the phase cap.**

## Performance

- **Duration:** 48 min (from 2026-12-19T17:07:52Z)
- **Tasks:** 2 of 2
- **Files:** 1 created, 5 modified

## Task Commits

1. **Task 1 (tracer), RED** - `f2e0f1f` (test)
2. **Task 1 (tracer), GREEN** - `cded61e` (feat)
3. **Task 2, RED** - `1fd2126` (test)
4. **Task 2, GREEN** - `8e123bf` (feat)

## Client JS against the cap

Measured after `rm -rf .next/static && npm run build`, as the byte sum of `.next/static/chunks/**/*.js`.

| Build | Bytes | Files | Against the cap (1,832,017) |
|---|---|---|---|
| Phase base (19-01) | 1,827,921 | 21 | |
| Task 1 | 1,831,285 | 21 | 732 under |
| Task 2, first version | 1,832,015 | 21 | 2 under |
| Task 2, with the Chromium fix | 1,832,032 | 21 | **15 over** |
| Task 2 as committed | **1,832,008** | 21 | **9 under** |

The last step only wrote the same logic more briefly (one `running` value, shorter handlers). No row of the state table was cut. **9 B is no real reserve.** If 19-06 or a later fix touches a client chunk, the cap will probably break.

## RED record

| Run | Result |
|---|---|
| Task 1 Jest (island and icon suites), before the code | 22 failed, 25 passed of 47. Island: 9 failed, each on an assertion (no button, no observer, no `play()`); the server-state row passed, since 19-04 had built that state. Icons: 13 failed, 12 of them because `PauseIcon` and `PlayIcon` did not exist yet, so they threw instead of failing an assertion |
| Task 1 e2e, the two new rows | 4 failed: both rows in Chromium and in Firefox (no button; 0 calls of `play()`) |
| Task 2 Jest, before the code | 20 failed, 14 passed of 34, with no TypeError |
| Regression row for Chromium's pause, before its fix | 1 failed, 34 passed of 35: expected the approved line, received an empty string |

**Red before the change (Task 2):** both NotAllowedError rows, the refusal after a shown frame, both NotSupportedError rows, the one-failure row in both orders, the stale-result row, the error event without a press, the failure after a press, the status line's markup, the line under a gate, reduced motion on, reduced motion off again (three cases), the hidden tab, P5, the unrequested pause, and unmount.

**Already green (Task 1's code covered them):** AbortError, five presses, the press with a tenth in view, and a press made out of view. Each was shown to be able to fail, the five-press row only through its same-button check (see below).

### The NotSupportedError mutation

With every rejection sent to the gate, exactly the two rows the plan names go red, both on leaving view:

```
NotSupportedError without a press: Play over the poster in silence, no retry, nothing gated
  Expected: "Pause drone flight"
  Received: "Play drone flight"
  at DroneLoop.test.tsx:417:20
NotSupportedError after a press: the line speaks, the next press loads afresh, nothing gated
  Expected: "Pause drone flight"
  Received: "Play drone flight"
  at DroneLoop.test.tsx:435:20
```

20 more single changes to the island (AbortError as a failure, no command check, no partial view, gate without the refusal, listener left behind, button remounted and so on) each turned at least one row red. The code was restored after each.

## Verification

| Command | Result |
|---|---|
| Task 1 Jest, region and icon suites | exit 0, 82 passed |
| Task 1 Playwright, region spec, Chromium and Firefox | exit 0, 271 passed (137 and 134); run again after the commit as the tracer gate: 271 passed |
| Task 2 Jest, region suites | exit 0, 70 passed |
| Approved strings in DroneLoop.tsx | exit 0, `approved strings present` |
| `npm run lint` and `npm run type-check` | exit 0 after each task |
| Region spec again on the final code | exit 0, 271 passed (Chromium 137, Firefox 134) |
| Full Jest | 131 suites, 2911 tests passed (2860 before) |

Not asked for by the plan:
- **Header slot rows in WebKit and Chromium, and the audit's sitemap sweep (axe, CLS, console) in Chromium:** 33 passed (WebKit 16, Chromium 17).
- **The state table by script in real browsers,** production build: in Chromium, Edge and Firefox every state came out as the table says, the refusal, failure and retry included. Focus stayed on the button when reduced motion was switched on. With reduced motion or Save-Data at load there was no MP4 request and no `src`. Windows WebKit matched too, except that its aborted MP4 never reaches the media stack, so a failure can't be shown there. This was a check by hand, not a test; 19-06 holds the permanent proof.
- **Screenshots at 375 and 1440 px** were looked at: the button sits at the caption row's right edge and its focus ring clears the picture and the title.

No Playwright run had a failed or flaky test after the RED runs. 19-04's e2e rows and `HeaderSlot.test.tsx` are unedited.

| Acceptance | Result |
|---|---|
| `PlayIcon` in inline-phosphor.tsx | 1 |
| `aria-pressed`, `autoPlay` or `controls` in the island's code | 0 |
| Registry or manifest imports in the island | 0 |
| `data-loop-status` in DroneLoop.tsx | 1 |
| `NotSupportedError` in the test file | 7 (needs 3) |
| `check-snapshot-commit.mjs --none` after each commit | OK (0 changed) |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The failure line stayed silent in Chromium and Edge after a press**
- **Found during:** Task 2, in the real-browser check, with all unit tests green
- **Issue:** when a film fails, Chromium fires `error`, rejects `play()` and then pauses the element itself, all before React renders. The island took that pause for one nobody had asked for and replaced the failure with a silent "off".
- **Fix:** a `pause` event is ignored while the element has an error set; the `error` event handles that case. The event order was logged in Chromium and Firefox and is now a named unit test.
- **Files modified:** DroneLoop.tsx, DroneLoop.test.tsx
- **Committed in:** `8e123bf`

### Process

**2. Small choices where the plan left room**
- A refusal after a frame was shown goes back to the poster, because UI-SPEC S1 says "Poster" for a refused `play()`. The plan's rows don't cover it. It has its own test.
- `timeupdate` reveals the video only once its clock is past 0, because setting `src` can fire one before any frame exists.
- `PLAY` and `PAUSE` stand in single quotes, as Prettier formats them. The check compares the text alone.
- The reduced-motion row for "switched off again" is three tests, and the one-failure row is two, one per order.

**Total deviations:** 1 auto-fixed (1 bug), 1 process. No scope change. No row of the plan disagreed with the UI-SPEC.

## Issues Encountered

The test file's `afterEach` first restored stubbed properties in the wrong order, so one row's hidden tab leaked into later rows. Fixed before the Task 2 commit.

## Known Stubs

None.

## Next Phase Readiness

- Ready for 19-06. Two things to know: the JS margin is 9 B, and a failure row in Chromium must press first and then read `[data-loop-status]`, since that path had the bug above.
- Still open for an iPhone: Low Power Mode, switching apps and back, and the step from the poster to the first frame (A8).
- The visual suite was not run and no PNG was committed. Nothing was pushed or dispatched.

---
*Phase: 19-drone-loops*
*Completed: 2026-12-19*

## Self-Check: PASSED

The created file exists, all four commits are ancestors of HEAD, and every verify command and acceptance check above passes.
