---
phase: 19-drone-loops
plan: 01
subsystem: testing
tags: [photo-lcp, home-08, client-js, header-slot, markup-pin, d-01, d-05, d-19, d-23, ci]
status: complete

requires:
  - phase: 18-29
    provides: "the first PHOTO-LCP baseline (region 1280 ms on Zermatt) and the perf dispatch procedure"
  - phase: 18-08
    provides: "HeaderSlot, the box Phase 19 fills"
provides:
  - "Saalfelden's cover LCP in the Playwright container: 3860 ms, LCP element dji-20260919-162232-1600.f72d0e81e2.avif (run 50501247882)"
  - "The phase's client-JS base 1,827,921 B in 21 files, cap 1,832,017 B"
  - "The phase's own start numbers for Zermatt (1284 ms) and HOME-08 (437,947 B / 3,092 ms)"
  - "HeaderSlot.test.tsx: today's header markup pinned byte for byte for Ortler, Saalfelden and Zermatt"
  - "ci/19-01 green on attempt 1 (CI run 50501235150), so the phase starts from a green CI"
affects: [19-03, 19-04, 19-08]

actuals:
  tokens: 2540     # chars/4 over the diff def73ee..9c427ea (10,166 chars)
  tasks: 2
  commits: 2       # measured: git rev-list --count def73ee..HEAD before the SUMMARY commit
plan_head_before: def73ee1bffdb90caa663398c8e48bed62289b96
plan_head_after: 9c427ea23200692c60d63dad6cd1c8f9619df69c

tech-stack:
  added: []
  patterns:
    - "A perf sample records the LCP element's file name beside its time, so a number is tied to the image it measured"
    - "A markup pin builds its expected string from the registry and headerSlotSizes: a data change moves both sides, a markup change turns it red"

key-files:
  created:
    - components/photos/region/__tests__/HeaderSlot.test.tsx
  modified:
    - e2e/perf/photo-baseline.spec.ts

key-decisions:
  - "19-01: Saalfelden's cover LCP on record is 3860 ms (container, median of 5, run 50501247882); the poster in 19-08 must be no slower in the same spec"
  - "19-01: Zermatt reads 1284 ms against 1280 ms before any Phase 19 source change; 19-03's checkpoint puts it to Tim with the copy"
  - "19-01: phase client-JS base 1,827,921 B, cap 1,832,017 B (D-23)"

requirements-completed: []  # VIDEO-01 stays Pending: this plan only measures and pins; 19-04 to 19-08 also carry it and build the loop

coverage:
  - id: D1
    description: "Saalfelden's cover LCP measured in the Playwright container and tied to the cover's own file"
    requirement: VIDEO-01
    verification:
      - kind: e2e
        ref: "e2e/perf/photo-baseline.spec.ts#region and photo page mobile LCP (record-only), run 50501247882"
        status: pass
    human_judgment: false
  - id: D2
    description: "The phase's client-JS base and cap recorded and matched by a fresh build"
    requirement: VIDEO-01
    verification:
      - kind: other
        ref: "rm -rf .next/static && npm run build, byte sum of .next/static/chunks"
        status: pass
    human_judgment: false
  - id: D3
    description: "Today's region header markup pinned for every registry region"
    requirement: VIDEO-01
    verification:
      - kind: unit
        ref: "components/photos/region/__tests__/HeaderSlot.test.tsx#renders exactly the cover markup"
        status: pass
    human_judgment: false
  - id: D4
    description: "The phase starts from a green CI run on ci/19-01"
    verification:
      - kind: other
        ref: "https://github.com/tlex-web/portfolio-app/actions/runs/50501235150"
        status: pass
    human_judgment: false

duration: 27min
completed: 2026-12-19
---

# Phase 19 Plan 01: Cover LCP, Client-JS Base and Header Pin Summary

**Before anything in the header changes, Saalfelden's cover is on record at 3860 ms LCP in the Playwright container, the phase's client-JS base is 1,827,921 B, and today's header markup is pinned byte for byte for all three regions. CI on ci/19-01 is green. Zermatt reads 1284 ms, 4 ms over its 1280 ms limit, with no Phase 19 source change in place.**

## Numbers later plans read

Phase client JS base: 1827921 bytes in 21 files
Phase client JS cap: 1832017 bytes (base + 4096)
Cover LCP (container): saalfelden 3860 ms [dji-20260919-162232-1600.f72d0e81e2.avif], zermatt 1284 ms, run 50501247882

## Performance

- **Duration:** 27 min (2026-12-19T14:47Z to 15:14Z), including the 21 min CI wait
- **Tasks:** 2 of 2
- **Files:** 1 created, 1 modified

## Task Commits

1. **Task 1 (tracer): Saalfelden in the perf spec, pushed and dispatched** - `879571e` (test)
2. **Task 2: the header markup pin** - `9c427ea` (test)

## Task 1: the perf dispatch

https://github.com/tlex-web/portfolio-app/actions/runs/50501247882

- One dispatch: `visual-baselines.yml --ref ci/19-01 -f suite=perf`. The declared retry was not needed.
- headBranch `ci/19-01`, headSha `879571eef0506d1bf15af7e48cc42091413089c6`, event `workflow_dispatch`, conclusion success (14:51:38 to 14:56:31, 2 passed).
- Log line, median of 5:
  `PHOTO-LCP: region 1284 ms, saalfelden 3860 ms [dji-20260919-162232-1600.f72d0e81e2.avif], photo 4132 ms`

| Measure | This run | Reference | Margin |
|---|---|---|---|
| Saalfelden LCP (cover) | **3860 ms** | none; this is the base for 19-08 | |
| Zermatt LCP | **1284 ms** | 1280 ms (18-29) | 4 ms over |
| Photo page LCP | 4132 ms | 4128 ms (18-29, record only) | 4 ms over |
| HOME-08 JS transferred | **437,947 B** | 468,770 B | 30,823 B under |
| HOME-08 LCP | **3,092 ms** | 4,692 ms | 1,600 ms under |

**Zermatt, for 19-03's checkpoint:** no source file under `app`, `components`, `lib`, `data`, `scripts` or `public` has changed in Phase 19, so the 4 ms is not from this phase's work. One run can't say whether it is noise or comes from the Phase 18 review fixes made after 18-29's run.

The local structural runs (one sample each) passed. Their times were discarded.

## Task 2: the pin and the CI run

**The pin was seen red.** With `size-11` changed to `size-10` in `HeaderSlot.tsx`, all three region rows failed (`Tests: 3 failed, 1 passed, 4 total`):

```
● HeaderSlot › saalfelden: renders exactly the cover markup
Expected: "...<span data-header-control=\"\" aria-hidden=\"true\" class=\"size-11 shrink-0\"></span></div></div>"
Received: "...<span data-header-control=\"\" aria-hidden=\"true\" class=\"size-10 shrink-0\"></span></div></div>"
```

The file was restored with `git restore`. `git diff --quiet dbad2d3` on `HeaderSlot.tsx`, `lib/regions.ts` and `regions.json` exits 0, and the suite is green again.

**CI run 50501235150** (push, headSha `879571e`, attempt 1): https://github.com/tlex-web/portfolio-app/actions/runs/50501235150

| Job | Conclusion | Minutes | 18-29 |
|-----|-----------|---------|-------|
| Classify changes | success | 0.1 | |
| Dependency Review | skipped | 0 | |
| Security Audit | success | 1.2 | |
| Unit Tests | success, 2805 passed | 2.2 | |
| Lint and Type Check | success | 2.7 | |
| Build Application | success | 0.6 | |
| Visual Regression | success, 140 passed | 5.3 | |
| E2E Tests (chromium) | success, 789 passed | **15.6** | 13.7 |
| E2E Tests (firefox) | success, 692 passed | **14.2** | 12.6 |
| E2E Tests (webkit) | success, 695 passed | **21.0** | 20.4 |
| CI OK | success | 0.1 | |

This run covers `879571e`, not the pin. The plan has one push, and it comes before Task 2, so `9c427ea` first reaches CI with the next `ci/19-*` push. Locally it passes.

## Verification

| Check | Result |
|---|---|
| `npm run lint`, `npm run type-check` | exit 0, after each task |
| Local structural run (`PHOTO_LCP_RUNS=1`) | exit 0, twice |
| Client-JS base line against a fresh build | exit 0 (1827921 bytes in 21 files, same as the first build) |
| Perf run success on ci/19-01's SHA; its log names the cover file | exit 0, exit 0 |
| `HeaderSlot.test.tsx` and `SequenceFigure.test.tsx` | 2 suites, 26 tests passed |
| CI success on ci/19-01's SHA | exit 0 |
| `LOOP_REGION_PATH` count in the spec | 4 |
| `check-snapshot-commit.mjs --none` on both commits | OK (0 changed) |
| Full Jest and `guard:tests` (extra) | 130 suites, 2809 passed; 2809 + 851 = 3660 against the floor of 3,656 |

Port 3000 is free and `public/service-worker.js` is restored.

**D-19 ledger:** one plain push, which created ci/19-01 at `879571e`; one dispatch; no retry, fix push or force push. The phase branch and `main` were not pushed, and no PNG was touched.

## Deviations from Plan

**1. [Process] Task 2's test was written and committed before the perf result was read**
- **Found during:** Task 2
- **Issue:** the tracer gate re-runs Task 1's verify before any later task. I wrote and committed the pin (14:54:55Z) while the perf run was still going (finished 14:56:31Z), and re-ran Task 1's verify commands after that.
- **Effect:** none on the result. All of Task 1's verify commands passed on the re-run, and the pin adds one test file that the measured commit doesn't contain.
- **Commit:** `9c427ea`

**2. `requirements-completed` is empty**
- VIDEO-01 is also claimed by 19-04 to 19-08, which build the loop. It stays Pending, as in Phase 18's partial plans.

**Total deviations:** 0 auto-fixed, 2 recorded. No scope change.

## Issues Encountered

None.

## Known Stubs

None.

## Next Phase Readiness

- Ready for 19-02. The header can change from 19-04 on, because the cover's number and the pin are both on record.
- For Tim, at 19-03's checkpoint: Zermatt's 1284 ms against the 1280 ms limit.

---
*Phase: 19-drone-loops*
*Completed: 2026-12-19*

## Self-Check: PASSED

Both key files exist and both task commits are ancestors of HEAD.
