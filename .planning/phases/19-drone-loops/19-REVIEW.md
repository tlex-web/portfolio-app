---
phase: 19-drone-loops
reviewed: 2026-12-19T21:06:12Z
depth: standard
files_reviewed: 26
files_reviewed_list:
  - components/photos/region/DroneLoop.tsx
  - components/photos/region/HeaderSlot.tsx
  - components/photos/region/__tests__/DroneLoop.test.tsx
  - components/photos/region/__tests__/HeaderSlot.test.tsx
  - components/icons/inline-phosphor.tsx
  - components/icons/__tests__/inline-phosphor.test.tsx
  - lib/regions.ts
  - lib/__tests__/regions.test.ts
  - lib/__tests__/client-graph.test.ts
  - data/schemas/region.ts
  - data/schemas/media-manifest.ts
  - data/generated/media-manifest.ts
  - data/media/clips.json
  - data/regions/regions.json
  - data/__tests__/media-manifest.test.ts
  - data/__tests__/photo-map.test.ts
  - scripts/media/build-clip.mjs
  - scripts/media/lib/clip-args.mjs
  - scripts/guards/check-served-images.mjs
  - scripts/guards/selftest.mjs
  - scripts/README.md
  - e2e/perf/photo-baseline.spec.ts
  - e2e/photos-region.spec.ts
  - e2e/photos-sweep.spec.ts
  - e2e/visual/routes.spec.ts
  - e2e/visual/README.md
findings:
  critical: 0
  warning: 0
  info: 4
  total: 4
  necessity: 0
status: issues_found
---

# Phase 19: Code Review Report

**Reviewed:** 2026-12-19T21:06:12Z
**Depth:** standard
**Files Reviewed:** 26
**Status:** issues_found (Info only)

## Summary

The review covered the Phase 19 changes (`dbad2d3..HEAD`) in the 26 listed files, checked against D-01 to D-24 and the UI-SPEC state table. For the long, mostly older files (`e2e/photos-region.spec.ts`, `scripts/guards/selftest.mjs`, the visual and sweep specs), the diff was read and not the whole file.

**No Critical or Warning finding could be confirmed.** Four Info items remain. None changes what a visitor sees in normal use, and none has to be fixed before shipping.

`DroneLoop.tsx` was traced hardest:

| Question | Result |
|----------|--------|
| Stale promises and frame callbacks | Each effect run, its cleanup and the reduced-motion switch count up `command`. A late rejection or first frame is dropped. |
| Error event and rejection of one `play()` | They end in the same state in either order, and a retry after them loads the file once. |
| Observer and listener cleanup | All three are removed in the effect's cleanup. A late result after unmount is dropped. |
| StrictMode and remount | `running` is false on the first pass, so the doubled effects only pause an idle element. `cacheComponents` is not set in `next.config.ts`, so no hidden page keeps the state. |
| Gates read live | `gatedNow()` runs on each render and on each view or tab change. Reduced motion also has its own listener. |
| Focus | The button is one element for its whole life. |
| Status line | It is set only when a press had asked for the film, emptied by the next press, and kept by a change of gate. |
| Tab hidden and shown | Run in real browsers; see IN-01. |

Other checks:

- The Jest suites for the reviewed units pass (9 suites, 293 tests).
- `build-clip.mjs --check` and `check-served-images.mjs` both report OK.
- The guard's own cap applies only to the exact hashed loop name directly in `public/media/`.
- The guard selftest, the E2E suites and the perf run were not run again for this review.

## Narrative Findings (AI reviewer)

## Info

### IN-01: Resuming after a hidden tab depends on an event order that no test covers

**File:** `components/photos/region/DroneLoop.tsx:214-218` (with `:116-120`)

**Issue:** Chromium pauses a film without an audio track by itself when its tab is hidden. `onPause` treats any pause that arrives while `running` is true as one nobody asked for, and sets `choice` to false. The loop survives a tab change only because React has already committed `running = false` when the browser's `pause` event arrives. In the opposite order the button would turn to Play and the loop would not resume on return, against state S5.

**Evidence:** The production build on port 3019 was loaded in separate headless browsers, with `pause()` calls and events logged.

- In the 25 runs that logged the calls, the browser's `pause` event came first and the component's own `pause()` call followed it.
- All 29 runs kept "Pause drone flight" and resumed: Edge 159 unmodified (8), with the main thread blocked for 30 and 200 ms (8), under 20x CPU throttling (6) and with the window minimised (4), and Chromium 158 (3).
- On the iPhone, check A4 passed ("it goes on by itself after switching apps", 19-07-SUMMARY).

So the wrong order was not produced, and this is not a confirmed bug.

The unit row "a hidden tab pauses and resumes" (`DroneLoop.test.tsx:594`) does not model the browser's own pause. The comment in `onPause` does not mention it either. A React or browser update that changes the order would pass every test.

**Fix:** At 0 client bytes, add a unit row that hides the tab, then sets `paused = true` and dispatches `pause` before showing the tab again, and expects Pause and a second `play()`. Add the case to the comment.

A code guard would remove the dependence, but it adds about 18 minified bytes and 9 are left under the cap:

```tsx
if (running && !document.hidden && film.paused && !film.error) setChoice(false);
```

### IN-02: A film started outside the button plays under a "Play" button and ignores scrolling

**File:** `components/photos/region/DroneLoop.tsx:202-224`

**Issue:** A pause from outside the component is handled (`onPause`), a start is not. After the visitor has paused the loop, a start by any other route leaves the glyph and name on Play while the film runs. The film also keeps running out of view. The visitor then needs two presses to stop it: the first only turns the button to Pause.

**Evidence:** In Edge 159 the button was pressed to pause, then `video.play()` was called from the page. The film ran with the name "Play drone flight" and was still running after a scroll to the end of the page.

**Open question:** Whether a visitor can do this without scripts. The likely routes are a browser's own video menu (Firefox's Play entry, "Show all controls" in Chromium) or an extension. None was tried. The visitor would have started the film on purpose, so the effect is small.

**Fix:** Accept it, or add an `onPlay` handler that sets `choice` to true when `running` is false. The handler adds client bytes, more than the 9 that are left. Accepting it is reasonable.

### IN-03: The sidecar accepts `fps` and a non-zero `posterAt` for the loop, which the recipe ignores or contradicts

**File:** `data/schemas/media-manifest.ts:86-91`, `scripts/media/lib/clip-args.mjs:108-141`

**Issue:** `ClipSource` has one shape for both recipes, so two wrong entries for `saalfelden-loop` pass without a message:

- `fps` has no effect. `outAndBackArgs` always encodes at 30000/1001.
- `posterAt` above 0 makes a poster that is not frame 0. The picture would then jump when playback starts, against D-05 as amended.

**Evidence:** A loop entry with `"posterAt": 3, "fps": 60` is accepted by `ClipsSidecar`, and `outAndBackArgs` returns the same arguments as without them. No test pins the committed `posterAt`. The committed entry is correct (`posterAt: 0`, no `fps`), so nothing shipped is affected. It takes a later sidecar edit and a new local encode.

**Fix:** Add a refinement to `ClipSource`. It is server and script code, so it adds no client bytes.

```ts
.refine(
  (c) => CLIP_LIMITS[c.id].recipe !== 'out-and-back' || (c.posterAt === 0 && c.fps === undefined),
  'an out-and-back loop has its poster at 0 and no fps of its own'
)
```

### IN-04: A test comment names an option that does not exist

**File:** `e2e/photos-region.spec.ts:1026`

**Issue:** The comment on `StubWindow` says "with `show`, pretends". The option of `stubPlay` is `firstFrame`, and `StubWindow` holds only the call counter.

**Fix:** Change the comment to "How often the loop asked to play, counted by stubPlay."

---

_Reviewed: 2026-12-19T21:06:12Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
