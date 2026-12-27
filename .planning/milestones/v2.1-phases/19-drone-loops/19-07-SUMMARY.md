---
phase: 19-drone-loops
plan: 07
subsystem: testing
tags: [drone-loop, visual-regression, baselines, playwright, ci, iphone, d-19, d-21]
status: complete

requires:
  - phase: 19-05
    provides: "the drone loop's island: the Play button appears in the control slot after hydration"
  - phase: 19-06
    provides: "the loop's browser rows, one of which only Linux WebKit can run in that engine"
provides:
  - "A shot of a region with a loop waits for the Play button, decided from the registry"
  - "The served-images row accepts a loop's hashed poster and no other /media/ file"
  - "The compared artifact of dispatch 50528153005: four Saalfelden shots changed, 66 identical"
  - "Tim's commit db0804b: the four Saalfelden shots with the loop's poster, CI green on it"
  - "Six Loop check lines, A1 to A5 and B, all passed in Tim's words"
affects: [19-08]

actuals:
  tokens: 1200    # chars/4 over the text diff f329276..db0804b (4,798 chars); the four PNGs are not counted
  tasks: 3
  commits: 3      # measured: git rev-list --count f329276..HEAD before the SUMMARY commit; the third is Tim's
plan_head_before: f32927621a8ad4f75df02c088f881f7961264d15
plan_head_after: db0804b67d0874f5398fb692f61e9acdd6cb2893

tech-stack:
  added: []
  patterns:
    - "A visual shot of a part that appears only after hydration waits for it, chosen by the registry and not by an id"

key-files:
  created: []
  modified:
    - e2e/visual/routes.spec.ts
    - e2e/visual/README.md
    - e2e/photos-sweep.spec.ts
    - e2e/visual/routes.spec.ts-snapshots/region/saalfelden-top-375-visual-dark-linux.png     # Tim's commit
    - e2e/visual/routes.spec.ts-snapshots/region/saalfelden-top-768-visual-dark-linux.png     # Tim's commit
    - e2e/visual/routes.spec.ts-snapshots/region/saalfelden-top-1440-visual-dark-linux.png    # Tim's commit
    - e2e/visual/routes.spec.ts-snapshots/region/saalfelden-plate-1440-visual-dark-linux.png  # Tim's commit

key-decisions:
  - "19-07: Tim passed the loop on their iPhone (A1 to A5) and on the desktop (B), on the preview of d9723fb; nothing is waived"
  - "19-07: Saalfelden's header is re-baselined in Tim's commit db0804b, four PNGs; the other 66 are byte-identical to the dispatch artifact"
  - "19-07: the served-images row accepts a hashed loop poster under /media/ and no other /media/ file"

requirements-completed: []  # VIDEO-01 also belongs to 19-08, so it stays Pending

coverage:
  - id: D1
    description: "A shot of a region with a loop waits for the Play button, decided from the registry"
    requirement: VIDEO-01
    verification:
      - kind: e2e
        ref: "e2e/visual/routes.spec.ts, Visual Regression in CI run 50532194918, 140 passed"
        status: pass
    human_judgment: false
  - id: D2
    description: "Only Saalfelden's header shots changed, and CI agrees with the new ones"
    requirement: VIDEO-01
    verification:
      - kind: other
        ref: "byte compare of dispatch 50528153005: 4 changed, 66 identical"
        status: pass
      - kind: other
        ref: "check-snapshot-commit.mjs --some --allow region and check-visual-run.mjs on db0804b"
        status: pass
    human_judgment: false
  - id: D3
    description: "The loop works in three engines in CI, its failure row in Linux WebKit included"
    requirement: VIDEO-01
    verification:
      - kind: e2e
        ref: "CI run 50532194918: chromium 804, firefox 707, webkit 710 passed"
        status: pass
    human_judgment: false
  - id: D4
    description: "The loop on Tim's iPhone (A1 to A5) and at full width on the desktop (B)"
    requirement: VIDEO-01
    verification:
      - kind: manual_procedural
        ref: "Tim's replies, quoted below"
        status: pass
    human_judgment: true
    rationale: "No browser on this machine shows how an iPhone plays the film, and whether a turn looks smooth is a matter for the eye. Tim has answered both."

duration: 1h55m
completed: 2026-12-19
---

# Phase 19 Plan 07: The Saalfelden Re-baseline and the Phone Check Summary

**Saalfelden's header shots now show the loop's poster, the flight title and the Play button, in Tim's own commit `db0804b`, and CI is green on it. The other 66 baselines are unchanged. Tim passed the loop on their iPhone and on the desktop.**

## Performance

- **Duration:** 1 h 55 min (2026-12-19T18:19Z to 20:14Z), with three CI runs and the wait for Tim included
- **Tasks:** 3 of 3
- **Files:** 3 modified by the agent, 4 PNGs by Tim

## Task Commits

1. **Task 1 (tracer): the shot waits for the button** - `98391ec` (test)
2. **Task 1, fix from CI: the served-images row accepts the loop's poster** - `d9723fb` (test)
3. **Task 2: dispatch and compare** - no commit; the four changed PNGs were copied into the working tree, unstaged
4. **Task 3: the new screenshots** - `db0804b67d0874f5398fb692f61e9acdd6cb2893` (test), committed and pushed by Tim

**The agent staged and committed no PNG.**

## Local gate (Task 1)

| Check | Result |
|---|---|
| `npm run lint`, `npm run type-check` | exit 0, on `98391ec` and again with the fix |
| Full Jest with the count guard | jest exit 0, count guard exit 0: 131 suites, 2911 tests; jest 2911 + e2e 866 = 3777 (baseline 3656) |
| Region, lightbox, keyboard, SEO and no-WebGL specs, Chromium and Firefox | exit 0, 555 passed, none failed or flaky |
| Audit, Chromium | exit 0, 21 passed, none failed or flaky |
| Snapshot rule over `dbad2d3..HEAD` | 31 commits, no PNG |
| Client JS, fresh build (extra) | 1,832,008 B in 21 files, unchanged, 9 B under the cap |

Both Playwright commands ran with `PW_PROD=1 PW_REUSE=1`, one after the other, against one production server started from a fresh build. They ran on `98391ec`; `d9723fb` changes only `e2e/photos-sweep.spec.ts`.

**The wait was tried before the push:** the six Saalfelden shots ran locally in reuse mode, which never writes a snapshot. Each got past the wait and stopped only because no Windows baseline exists.

## CI runs on ci/19-07

### Run 50523496622 (`98391ec`, attempt 1): one functional failure

https://github.com/tlex-web/portfolio-app/actions/runs/50523496622

| Job | Conclusion | Minutes |
|---|---|---|
| Classify changes | success | 0.1 |
| Dependency Review | skipped | 0 |
| Security Audit | success | 1.2 |
| Unit Tests | success | 1.4 |
| Lint and Type Check | success | 3.6 |
| Build Application | success | 0.7 |
| Visual Regression | failure (8 failed, 132 passed) | 4.8 |
| E2E Tests (chromium) | **failure**, 1 failed, 803 passed | 18.1 |
| E2E Tests (firefox) | **failure**, 1 failed, 706 passed | 12.8 |
| E2E Tests (webkit) | **failure**, 1 failed, 709 passed | 21.5 |
| CI OK | failure | 0.1 |

The same test failed in all three engines and on all three attempts: the served-images row of `photos-sweep.spec.ts` on Saalfelden's region page. See deviation 1.

### Run 50525860699 (`d9723fb`, attempt 1): red only on Saalfelden's header shots

https://github.com/tlex-web/portfolio-app/actions/runs/50525860699

| Job | Conclusion | Minutes |
|---|---|---|
| Classify changes | success | 0.2 |
| Dependency Review | skipped | 0 |
| Security Audit | success | 1.0 |
| Unit Tests | success, 2911 passed | 2.0 |
| Lint and Type Check | success | 2.5 |
| Build Application | success | 1.4 |
| Visual Regression | failure, as expected (8 failed, 132 passed) | 5.8 |
| E2E Tests (chromium) | success, 804 passed | 15.7 |
| E2E Tests (firefox) | success, 707 passed | 15.1 |
| E2E Tests (webkit) | success, 710 passed | 21.5 |
| CI OK | failure (Visual Regression only) | 0.1 |

- **Red shots, the same four in visual-dark and visual-light, in both runs:** `region saalfelden-top @375`, `@768` and `@1440`, and `region saalfelden-plate @1440`.
- No job was re-run in either run. No E2E leg came near the 35-minute mark.
- **Linux WebKit ran the island for the first time.** The HTML report of run 50523496622 lists all eight rows of "Drone loop gates and failure" as passed, the failed-film row included. Windows WebKit can't run that one.

### Run 50532194918 (`db0804b`, Tim's commit, attempt 1): green

https://github.com/tlex-web/portfolio-app/actions/runs/50532194918

| Job | Conclusion | Minutes |
|---|---|---|
| Classify changes | success | 0.1 |
| Dependency Review | skipped | 0 |
| Security Audit | success | 1.1 |
| Unit Tests | success, 2911 passed | 1.8 |
| Lint and Type Check | success | 3.0 |
| Build Application | success | 1.8 |
| Visual Regression | success, 140 passed | 4.6 |
| E2E Tests (chromium) | success, 804 passed | 17.0 |
| E2E Tests (firefox) | success, 707 passed | 14.0 |
| E2E Tests (webkit) | success, 710 passed | 21.1 |
| CI OK | success | 0.1 |

No test was reported as flaky or failed, and no job was re-run.

## Task 2: the declared dispatch and the byte compare

- One dispatch, made at 2026-12-19T19:11:35Z after the E2E legs had passed: run **50528153005**, branch `ci/19-07`, SHA `d9723fb173bf46f417c74e81a14884949f9994de`, success, 3.1 min. https://github.com/tlex-web/portfolio-app/actions/runs/50528153005
- Compare with HEAD by blob id: `files=70 changed=4 identical=66 new=0 missing=0 nonLinux=0`. All Zermatt and Ortler shots are identical, and so are `saalfelden-plate` at 375 and 768 px.

| Shot | Pixels that differ | What changed |
|---|---|---|
| `region/saalfelden-top-375` | 77,099; rows 373-577 and 586-629 | The poster fills the box. The flight title stands under it in two lines, the Play button at the row's right edge |
| `region/saalfelden-top-768` | 285,695; rows 269-667 and 676-719 | The same, with the title in one line |
| `region/saalfelden-top-1440` | 665,928; rows 269-880 and 889-899 | The poster fills the box. The shot ends at 900 px, so only the button's top edge shows and the title is below the frame |
| `region/saalfelden-plate-1440` | 64; rows 64-70 | Only the button's bottom edge, just under the site header |

Outside the picture box and the caption row every pixel is the same, so nothing below the row moved.

| Verify | Result |
|---|---|
| Only Saalfelden's top and plate shots changed in the working tree | exit 0 |
| One dispatch on the branch, success, on HEAD | exit 0 |
| `git diff --cached --name-only` has no PNG | 0 |

## Task 3: Tim's check and commit

**The route to the page** was the push's own preview of `d9723fb` (deployment 8692110910, success at 2026-12-19T18:50:58Z, under two minutes after the push), not a deployment from the dashboard: https://portfolio-5bhajgghz-old-shatterhands-projects.vercel.app/photos/regions/saalfelden

### Tim's replies, verbatim

These are Tim's complete replies of 2026-12-19, in order.

1. The checkpoint message gave the preview address, A1 to A5, B and C with the two commands, and asked: "What did you see for A1 to A5 and for B, and have you pushed the screenshots or is something wrong with them?"

   > pushed

2. A second message listed A1 to A5 and B and asked what Tim saw, or which to skip.

   > A passes

3. A third message asked: "Does B pass, or should I go on without it?"

   > B as well

### The six checks

After each result is what Tim was asked to look at. The details are the question's, not Tim's.

- Loop check A1: passed (the still begins to move with no visible jump in brightness or colour)
- Loop check A2: passed (it drifts out and back with no stop and no jump where it repeats)
- Loop check A3: passed (Pause holds through scrolling, Play goes on)
- Loop check A4: passed (it goes on by itself after switching apps)
- Loop check A5: passed (Low Power Mode: the still and a Play button, then Play)
- Loop check B: passed (desktop at full width: the picture fills the box and both turns look smooth)

Nothing is waived.

**Not stated by Tim:**
- what exactly happened when Play was pressed in Low Power Mode, which A5 also asked
- the iPhone model
- the iOS version

**The title's wrap at phone width:** the checkpoint message mentioned that "orbit" stands alone on the title's second line and offered a shorter title before the commit. Tim didn't comment on it and committed the screenshots.

### Checks on Tim's commit

All ran while HEAD was `db0804b`, before any docs commit.

| Check | Result |
|---|---|
| HEAD and `origin/ci/19-07` after a fetch | both `db0804b67d0874f5398fb692f61e9acdd6cb2893` |
| `check-snapshot-commit.mjs --sha db0804b... --some --allow region` | exit 0, `OK (4 changed)` |
| `git show --name-only` | `saalfelden-plate-1440`, `saalfelden-top-375`, `-768` and `-1440`, nothing else |
| `check-visual-run.mjs --sha db0804b... --wait 30` | exit 0, `PASS` (job 155921050025) |
| `gh run watch 50532194918 --exit-status` | exit 0, CI OK success |
| The 70 PNGs of the artifact against `db0804b` (orchestrator's check) | all byte-identical |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The served-images row did not know the loop's poster**
- **Found during:** Task 1, CI run 50523496622
- **Issue:** `photos-sweep.spec.ts` checks that every loaded image is a hashed file under `/terrain/` or `/images/photos/`. Since 19-04 Saalfelden's header shows a hashed poster under `/media/`. The spec was in no local gate from 19-04 to 19-07, so CI was the first to run it.
- **Fix:** the pattern also accepts the poster form that `data/schemas/media-manifest.ts` requires, and no other `/media/` file. It is a test change only and moves no pixel.
- **Files modified:** e2e/photos-sweep.spec.ts, which is not in the plan's `files_modified`
- **Verification:** the spec passed locally in Chromium, Firefox and WebKit (101 tests), then in all three CI legs
- **Committed in:** `d9723fb`, fast-forward pushed

**2. `requirements-completed` is empty**
- VIDEO-01 is also claimed by 19-08, so it stays Pending.

**Total deviations:** 1 auto-fixed (Rule 1), 1 recorded. **Impact:** one test pattern; no page, style or client code changed in this plan.

## Issues Encountered

- **An extra local run had one failure that is not a defect.** After the fix, the specs outside the gate ran once in Chromium: 457 passed, and the service worker's precache row failed. The server reads `public/service-worker.js` from disk, and `git restore` had already put back the version without the precache list. The row passed in all three CI runs.

## Known Stubs

None.

## D-19 ledger

| Action on `ci/19-07` | By | Commit |
|---|---|---|
| Plain push, new branch | agent | `98391ec` |
| Plain push, fast-forward | agent | `d9723fb` |
| The one declared dispatch, run 50528153005 | agent | `d9723fb` |
| Plain push, fast-forward | Tim | `db0804b` |

No further dispatch was made, and no job was re-run. No force push, no push of the phase branch or main. The docs commits that close this plan are local only.

## Next Phase Readiness

- Ready for 19-08: the six `Loop check` lines count 6, Tim's PNG commit is named above, and `origin/ci/19-07` is an ancestor of HEAD.
- VIDEO-01, VIDEO-02 and VIDEO-03 stay open until 19-08.
- **`e2e/photos-sweep.spec.ts` was in no local gate from 19-04 to 19-07.** 19-08's Playwright command doesn't name it either, so run it there as well, or CI is the first to run it again.
- 9 B of client JS are still left; this plan changed no client code.

---
*Phase: 19-drone-loops*
*Completed: 2026-12-19*

## Self-Check: PASSED

The modified files exist, all three commits are ancestors of HEAD, and Task 3's checks and acceptance criteria pass.
