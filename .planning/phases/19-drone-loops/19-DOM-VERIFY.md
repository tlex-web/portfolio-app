---
schema_version: 1
wave: all
outcome: verified
reason: ok
checked: 20
passed: 15
failed: 0
needs_review: 5
---

# Phase 19 - live-DOM verification

Target: production build at `http://localhost:3019`, Chrome via claude-in-chrome (a new tab), viewport 2560x1324, `document.visibilityState` was `visible` throughout. Server HTML came from a same-origin fetch plus DOMParser.

## Passed

- 19-04 server HTML (Saalfelden): one `video`, no `src`, no `source` child, no `autoplay`, no `poster` attribute (by design; the poster is the responsive picture in the header slot, which is present). Flight title (`#flight-title`) and description (`#flight-description`) are present. No button in `[data-header-control]`.
- 19-04 JSON-LD: no `VideoObject` anywhere in the Saalfelden server HTML.
- 19-04 hydrated markup: button present, 44x44, `muted`, `playsInline`, `loop` true, `controls` false, `aria-labelledby="flight-title"`, `aria-describedby="flight-description"`.
- 19-05 playing: `paused` false, `currentTime` advanced 8.1587 to 9.1734 in 1 s, button name `Pause drone flight`. Exactly one MP4 resource requested (`/media/saalfelden-loop.e18517c7ed.mp4`), still one at the end of the run.
- 19-05 loop point: `duration` 9.943267; `currentTime` wrapped during an 11 s watch, video still playing, `error` null.
- 19-05 pause: click gave `paused` true and name `Play drone flight`. Scroll away and back left it paused. Play resumed it (`Pause drone flight`).
- 19-05 in-view gating: scrolled out while playing, it paused. Back in view it resumed (`paused` false).
- 19-06 keyboard: the button is a native `button type=button`, focusable; Enter toggled Play to Pause, Space toggled Pause to Play (real key events, focus retained).
- 19-06 status line: `[data-loop-status]` empty after all of the above, with no failure.
- 19-05 Zermatt and Ortler: no `video`, no button, `[data-header-control]` empty, cover `img` present in the header slot, no `VideoObject`.
- Console: no error messages on the Saalfelden page.

## Needs review

- 19-05 reduced motion (poster only, no auto-start, Play name): not produced in this browser. Look at the matching row in `e2e/photos-region.spec.ts`.
- 19-05 Save-Data: could not be emulated. See the e2e row in `e2e/photos-region.spec.ts`.
- 19-05 aborted or failed download (status line text, press to retry): not produced. See the e2e row in `e2e/photos-region.spec.ts`.
- 19-04 narrow widths (box, caption row and 44 px slot unchanged at small sizes): not produced here, the viewport was 2560 wide. See the e2e row in `e2e/photos-region.spec.ts`.
- 19-04 poster against the first frame and caption wording: visual or editorial judgement, no screenshot compare in scope. A human eye is needed.

## Notes

- The two known Vercel 404s were not checked, since the console tool does not list failed loads. No other console errors.
- The page was exercised with a temporary spacer element for scrolling, removed afterwards. No state beyond the tab was changed.

---

## Orchestrator notes on the five needs-review items (2026-12-19)

The check ran on a local production build of the phase tip (`next start -p 3019`). The orchestrator looked up the rows below in `e2e/photos-region.spec.ts`; the checker had named only the file. All of them ran green in CI on `ci/19-08` (run 50535772682: E2E chromium 804, firefox 707, webkit 710).

1. **Reduced motion.** `Drone loop gates and failure`: "under reduced motion the poster and Play stand, and no MP4 is requested", and "reduced motion switched on returns to the poster with the focus kept; off starts nothing".
2. **Save-Data.** The same describe block: "under Save-Data the poster and Play stand, and no MP4 is requested".
3. **Failed download.** "a film that fails is silent until a press, and the next press asks for it afresh". It carries `@no-win-webkit`, so it runs in WebKit only on Linux, where it passed in CI.
4. **Narrow widths.** `Region header slot on small screens` runs at 320 and 375 px. The committed screenshots cover 375, 768 and 1440 px.
5. **Poster against the first frame, and the caption wording.** Both were for Tim. The first is check A1 in 19-07-SUMMARY (passed), the second is the reply quoted in 19-03-SUMMARY.
