---
phase: 19-drone-loops
plan: 08
subsystem: phase-close
tags: [phase-close, drone-loop, photo-lcp, home-08, client-js, ci, validation, d-05, d-19, d-21, d-23, d-24]
status: complete

requires:
  - phase: 19-01
    provides: "the cover's LCP (3860 ms, run 50501247882), the client-JS base and the header pin"
  - phase: 19-03
    provides: "the MP4's sha256, the ExifTool record and Zermatt's 1300 ms limit"
  - phase: 19-07
    provides: "Tim's PNG commit db0804b and the six passed loop checks"
provides:
  - "The whole local gate on dd5e6eb, the sweep spec included"
  - "ci/19-08 green on attempt 1 (CI run 50535772682), Visual Regression without an update"
  - "Perf run 50537751831: Saalfelden's poster 2088 ms against the cover's 3860 ms, Zermatt 1280 ms, HOME-08 within its limits"
  - "19-VALIDATION.md with all 13 rows green and Wave 0 complete"
affects: [phase-19-verification, v2.1-milestone-audit]

actuals:
  tokens: 2934    # chars/4 over the diff of 19-VALIDATION.md (11,734 chars)
  tasks: 2
  commits: 0      # measured: git rev-list --count dd5e6eb..HEAD before the SUMMARY commit; no code changed, the plan commits 19-VALIDATION.md with this file
plan_head_before: dd5e6eb77268f7c6e52f3da08bbacc4b627b81e2
plan_head_after: dd5e6eb77268f7c6e52f3da08bbacc4b627b81e2

tech-stack:
  added: []
  patterns: []

key-files:
  created: []
  modified:
    - .planning/phases/19-drone-loops/19-VALIDATION.md

key-decisions:
  - "19-08: Saalfelden's LCP is 2088 ms with the loop's poster and was 3860 ms with the cover (container, median of 5, runs 50537751831 and 50501247882); the LCP element is the 1088 px AVIF poster"
  - "19-08: Zermatt reads 1280 ms against the 1300 ms limit; HOME-08 reads 437,947 B and 3,112 ms against 468,770 B and 4,692 ms"
  - "19-08: client JS ends the phase at 1,832,008 B, 9 B under the cap of base + 4,096 B"

requirements-completed: [VIDEO-01, VIDEO-02, VIDEO-03]

coverage:
  - id: D1
    description: "One region page shows a silent drone loop, poster first, with a pause control and no playback under reduced motion or Save-Data"
    requirement: VIDEO-01
    verification:
      - kind: e2e
        ref: "e2e/photos-region.spec.ts in three engines, CI run 50535772682"
        status: pass
      - kind: unit
        ref: "components/photos/region/__tests__/DroneLoop.test.tsx"
        status: pass
      - kind: manual_procedural
        ref: "19-07-SUMMARY.md, Loop check A1 to A5 and B"
        status: pass
    human_judgment: false
  - id: D2
    description: "The poster is no slower than the cover it replaced, and it is the LCP element"
    requirement: VIDEO-01
    verification:
      - kind: e2e
        ref: "e2e/perf/photo-baseline.spec.ts, runs 50501247882 and 50537751831"
        status: pass
    human_judgment: false
  - id: D3
    description: "The shipped MP4 is the checked file, entered history once, carries no location or device tag, and the transfer projection recomputes"
    requirement: VIDEO-02
    verification:
      - kind: other
        ref: "sha256, git log, ExifTool 13.69 and the Inputs (JSON) check at the tip"
        status: pass
    human_judgment: false
  - id: D4
    description: "The loop has the title and description Tim approved, present without JavaScript"
    requirement: VIDEO-03
    verification:
      - kind: unit
        ref: "data/__tests__/photo-map.test.ts, lib/__tests__/regions.test.ts"
        status: pass
      - kind: e2e
        ref: "e2e/photos-region.spec.ts in three engines, CI run 50535772682"
        status: pass
    human_judgment: false
  - id: D5
    description: "The rest of the site is as fast as before: HOME-08, Zermatt and client JS are within their limits"
    verification:
      - kind: e2e
        ref: "e2e/perf/home-baseline.spec.ts and photo-baseline.spec.ts, run 50537751831"
        status: pass
      - kind: other
        ref: "fresh build, byte sum of .next/static/chunks"
        status: pass
    human_judgment: false

duration: 37min
completed: 2026-12-19
---

# Phase 19 Plan 08: Phase Close Gate Summary

**Phase 19 passes every gate on one commit, `dd5e6eb`. In the Playwright container Saalfelden's largest paint is now at 2088 ms with the loop's poster; with the cover it was 3860 ms. Zermatt, HOME-08 and client JS are within their limits, CI is green in every job, and no baseline changed.**

## Performance

- **Duration:** 37 min (from 2026-12-19T20:17:37Z), including the 19 min CI run and the 4 min perf run
- **Tasks:** 2 of 2
- **Files:** 1 modified, plus this SUMMARY

## Task Commits

Neither task changed a source file, and no defect needed a fix. `19-VALIDATION.md` is committed together with this SUMMARY, as the plan says.

## Task 1: the local gate on `dd5e6eb`

| Gate | Exit | Result |
|---|---|---|
| `npm run lint` | 0 | selftest 307/307, `clips: OK`, `served-images: OK`, `test-count: scan OK` |
| `npm run type-check` | 0 | three configs |
| Full Jest | 0 | 131 suites, 2911 tests, none failed, pending or todo |
| `guard:tests` | 0 | jest 2911 + e2e 866 = 3777, floor 3656 |
| Nine specs, Chromium and Firefox | 0 | 668 passed: Chromium 347, Firefox 321 |
| `audit.spec.ts`, Chromium | 0 | 21 passed |
| `photos-sweep.spec.ts`, Chromium and Firefox (added) | 0 | 69 passed: Chromium 35, Firefox 34 |
| Tim's PNG commit, `--some --allow region`, and its file names | 0 | `db0804b`, 4 changed: `saalfelden-plate-1440`, `saalfelden-top-375`, `-768`, `-1440` |
| Every other commit in `dbad2d3..HEAD`, `--none` | 0 | range of 34 commits: 33 checked with `--none`, plus Tim's |
| Shipped MP4 and the files this phase must not touch | 0 | the checked sha256, one commit (`e76f99b`), no recording tracked under `assets/`, all listed paths as at `dbad2d3` |
| Client JS, fresh build | 0 | see below |
| LCP spec, one sample | 0 | LCP element `saalfelden-loop-poster-1088.e9fbd0be34.avif`; times discarded |

No Playwright run had a failed or flaky test. The known local flake (`/offline` in Firefox) could not show up, because audit runs only in Chromium here.

| Client JS | Bytes |
|---|---|
| Phase base (19-01) | 1,827,921 in 21 files |
| Tip | **1,832,008** in 21 files |
| Delta | **+4,087** of 4,096, 9 left |

**Run again at the tip for the validation map (not in the plan's list):**

| Check | Exit | Result |
|---|---|---|
| ExifTool 13.69 on the MP4 | 0 | MIME type `video/mp4`, no output for the location, make and model query |
| `Inputs (JSON)` check on 19-TRANSFER.md | 0 | projected 0.2 GB, 14,925 plays to 50 GB |
| Quick loop: region, icon, registry, manifest and client-graph suites, then type-check | 0 | 293 tests, 22 s |

Port 3000 is free, `public/service-worker.js` is restored, and no tracked file had changed when the task ended.

## Task 2: CI

### Run 50535772682 (`dd5e6eb`, attempt 1): green

https://github.com/tlex-web/portfolio-app/actions/runs/50535772682

| Job | Conclusion | Minutes |
|---|---|---|
| Classify changes | success | 0.1 |
| Dependency Review | skipped | 0 |
| Security Audit | success | 1.2 |
| Unit Tests | success, 2911 passed | 2.4 |
| Lint and Type Check | success | 2.9 |
| Build Application | success | 0.8 |
| Visual Regression | success, 140 passed | 5.1 |
| E2E Tests (chromium) | success, 804 passed | **17.5** |
| E2E Tests (firefox) | success, 707 passed | **12.5** |
| E2E Tests (webkit) | success, 710 passed | **18.5** |
| CI OK | success | 0.1 |

- `check-visual-run.mjs --sha dd5e6eb...` printed `PASS https://github.com/tlex-web/portfolio-app/actions/runs/50535772682/job/155932318218`. No baseline was updated.
- CI's count is jest 2911 + e2e 877 = 3788. Its production listing includes the `@prod-only` rows.
- No job was re-run and no fix was pushed.

## Task 2: the poster against the cover

Dispatched once, at 2026-12-19T20:46:23Z, after CI was green. Both runs use the same spec, profile and container, and take the median of 5.

| Measure | Cover, 19-01 | Poster, 19-08 | Limit | Margin |
|---|---|---|---|---|
| Run | [50501247882](https://github.com/tlex-web/portfolio-app/actions/runs/50501247882) | [50537751831](https://github.com/tlex-web/portfolio-app/actions/runs/50537751831) | | |
| SHA | `879571e` | `dd5e6eb` | | |
| Saalfelden LCP | 3860 ms | **2088 ms** | 3860 ms (the cover) | 1772 ms under |
| Saalfelden LCP element | `dji-20260919-162232-1600.f72d0e81e2.avif` | `saalfelden-loop-poster-1088.e9fbd0be34.avif` | a poster file | |
| Zermatt LCP | 1284 ms | **1280 ms** | 1300 ms (Tim, 19-03) | 20 ms under |
| Photo page LCP | 4132 ms | 4128 ms | record only | |
| HOME-08 JS transferred | 437,947 B | **437,947 B** | 468,770 B | 30,823 B under |
| HOME-08 LCP | 3,092 ms | **3,112 ms** | 4,692 ms | 1,580 ms under |

The log lines of run 50537751831:

```
HOME-08: LCP 3112 ms, JS 437947 B transferred / 1526302 B decoded at load + 3 s; initial 172758 B, total 437947 B, canvas ready 6589 ms, modes 3d,3d,3d,3d,3d, 3 late scripts
PHOTO-LCP: region 1280 ms, saalfelden 2088 ms [saalfelden-loop-poster-1088.e9fbd0be34.avif], photo 4128 ms (median of 5; /photos/regions/zermatt, /photos/regions/saalfelden, /photos/riffelsee-reflection)
```

**File size explains only part of the gain.** The poster is 64,915 B and the cover 159,278 B. At the profile's 200 kB/s that difference is about 0.5 s of the 1.8 s. Both images are requested with the same attributes. Where the rest comes from was not investigated.

| Verify | Exit |
|---|---|
| CI success on `origin/ci/19-08` | 0 |
| `check-visual-run.mjs` prints PASS | 0 |
| Exactly one dispatch on the branch, success, on the pushed SHA | 0 |
| Poster no slower than the cover, Zermatt at most 1300 ms, LCP element a poster | 0 |

## Validation map

All 13 rows read green, because each row's check passed at the tip or in the plan that owns it. The four Wave 0 boxes are ticked and `wave_0_complete` is true.

- **One sign-off box carries an exception:** the two checkpoints, 19-03-T2 and 19-07-T3, have no automated verify. Their checks are in the Manual-Only table.
- `status`, `nyquist_compliant` and the approval line are unchanged; they belong to `/gsd-validate-phase`.

## D-19 ledger for the whole phase

| Branch | Action | By | Commit |
|---|---|---|---|
| `ci/19-01` | plain push, new branch | agent | `879571e` |
| `ci/19-01` | dispatch 1, perf, run 50501247882 | agent | `879571e` |
| `ci/19-07` | plain push, new branch | agent | `98391ec` |
| `ci/19-07` | plain push, fast-forward | agent | `d9723fb` |
| `ci/19-07` | dispatch 2, visual, run 50528153005 | agent | `d9723fb` |
| `ci/19-07` | plain push, fast-forward | Tim | `db0804b` |
| `ci/19-08` | plain push, new branch | agent | `dd5e6eb` |
| `ci/19-08` | dispatch 3, perf, run 50537751831 | agent | `dd5e6eb` |

Three dispatches; 19-01's declared retry was not used. No force push, and no push of the phase branch or `main`. The commits that close this plan are local only.

## Deviations from Plan

**1. [Process] One build and one server for all local browser runs**
- The plan's Playwright commands each build and start their own server. They ran with `PW_REUSE=1` added, one after the other, against one production server started from the fresh build that also gave the client-JS number. 19-06 and 19-07 did the same. Every named test ran.
- For this, the client-JS check came before the browser runs instead of after them. The one-sample LCP run was still last and had the machine to itself.

**2. [Added] `photos-sweep.spec.ts` ran locally as well**
- It was the spec that failed first in CI in 19-07, and the plan's command doesn't name it.

**Total deviations:** 0 auto-fixed, 2 recorded. No scope change.

## Issues Encountered

None.

## Known Stubs

None.

## Next Phase Readiness

- Ready for the code review, the phase verification and the phase close.
- **9 B of client JS are left under the phase cap.** A review fix that touches a client chunk will almost certainly exceed it.
- After any such fix this plan's CI and perf numbers no longer describe the tip.
- Still open from 19-03: the `/photos` views read 0, so the transfer projection is due again once the region pages have been live for 30 days.

---
*Phase: 19-drone-loops*
*Completed: 2026-12-19*

## Self-Check: PASSED

Both files exist, every commit named here is an ancestor of HEAD, and all twelve verify commands of the plan exit 0.
