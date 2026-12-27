---
phase: 20-toolchain-baselines
plan: 06
subsystem: infra
tags: [three-clock, react-three-fiber, meta-description, seo, windows-ledger, webkit, clean-05, clean-06, seo-05, d-27, d-28, d-29, d-30, d-31]
status: complete

requires:
  - phase: 20-toolchain-baselines
    provides: "20-02: Playwright 1.66.1 with its Chromium 161, used for the capture"
  - phase: 20-toolchain-baselines
    provides: "20-05: the last proven commit 7ba3b47, CI run 52032331565"
provides:
  - "The approved Home and default meta description, pinned word for word by a Jest test"
  - "The THREE.Clock warning captured on Home's 3D path and recorded as kept, with the upstream link and a re-check trigger"
  - "WINDOWS.md with no open row"
affects: [20-08, 20-09, 20-10]

actuals:
  tokens: 20808    # chars/4 over the diff, the files the tasks name and the check output
  basis: touched
  tasks: 3
  commits: 3       # measured before this SUMMARY's own commit
plan_head_before: 6665baf01b7ca6caee3d0dce0d05159b972f5f9c
plan_head_after: 10e49b787f1bf519286231bb6ac3582ec754a61b

tech-stack:
  added: []
  patterns: []

key-files:
  created: []
  modified:
    - lib/metadata.ts
    - lib/__tests__/metadata.test.ts
    - .planning/PROJECT.md
    - .planning/WINDOWS.md

key-decisions:
  - "20-06: the THREE.Clock warning is kept: React Three Fiber 9.8.2 still creates a Clock per canvas and only the v10 beta drops it (pmndrs/react-three-fiber#3741); re-check when 10.0.0 is stable with a React 19.3 peer range"
  - "20-06: the Home and default meta description is Tim's approved Alps-wide text (D-27), pinned word for word in lib/__tests__/metadata.test.ts"
  - "20-06: WINDOWS.md row 3 (real-Safari Tab check) is waived with Tim's approved reason (D-31); the ledger has no open row"

requirements-completed: [CLEAN-05, SEO-05, CLEAN-06]

coverage:
  - id: D1
    description: "The THREE.Clock warning was captured on Home's 3D path in a production build and is recorded as kept, with the upstream link and a re-check trigger"
    requirement: CLEAN-05
    verification:
      - kind: automated_ui
        ref: "scratch capture script, headed Chromium 161.0.8219.4 on next start: canvas count 1, one THREE.Clock warning"
        status: pass
      - kind: other
        ref: "20-06-PLAN Task 1 verify 1 and 2: the link is in the committed PROJECT.md; no code, package or service worker change"
        status: pass
    human_judgment: false
  - id: D2
    description: "The Home and default meta description is the approved Alps-wide text, and a test fails if it changes"
    requirement: SEO-05
    verification:
      - kind: unit
        ref: "lib/__tests__/metadata.test.ts#SITE_DESCRIPTION (SEO-05) is the approved description, word for word"
        status: pass
      - kind: e2e
        ref: "e2e/seo.spec.ts, chromium, production build: 20 passed"
        status: pass
    human_judgment: false
  - id: D3
    description: "The real-Safari Tab check is retired with Tim's approved reason, and WINDOWS.md has no open row"
    requirement: CLEAN-06
    verification:
      - kind: other
        ref: "20-06-PLAN Task 3 verify 1 and 2: row 3 waived with the exact text; 7 rows, 0 open"
        status: pass
    human_judgment: false

duration: 13min
completed: 2026-12-27
---

# Phase 20 Plan 06: Leftovers (THREE.Clock, meta description, real-Safari check) Summary

**Home and the default route now describe the album as Alps-wide in Tim's approved words, pinned by a Jest test. The `THREE.Clock` warning is still there on React Three Fiber 9.8.2 and is recorded as kept, and the real-Safari Tab check is waived with Tim's reason.**

## Performance

- **Duration:** 13 min
- **Started:** 2026-12-27T01:01:11Z
- **Completed:** 2026-12-27T01:14:00Z (approximate)
- **Tasks:** 3
- **Files modified:** 4

## Accomplishments

- The `THREE.Clock` warning was captured on Home's 3D path in a production build and is recorded as kept, with the upstream link and a re-check trigger (D-30).
- The Home and default meta description is the text Tim approved, and a unit test pins it (D-27, D-28).
- The real-Safari Tab check is retired with Tim's approved reason, and `WINDOWS.md` has no open row (D-31).

## THREE.Clock (CLEAN-05)

CLEAN-05 outcome: kept

Installed: three 0.187.0, @react-three/fiber 9.8.2, React 19.3.1, Next 16.5.3.

The third attempt, in a headed browser, printed:

```
mode: 3d
user agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/161.0.0.0 Safari/537.36
browser: 161.0.8219.4 headed
canvas count: 1
warnings (1):
  THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.
```

The first two attempts were headless and ended with canvas count 0, so they don't count as proof. In both, a canvas was attached first and the stage was back in `static` mode two seconds later. They logged the same `THREE.Clock` warning plus four WebGL "GPU stall due to ReadPixels" driver messages.

The source is `new THREE.Clock()` in `@react-three/fiber/dist/events-e51d7528.esm.js:1207`, once per canvas. Upstream on 2026-12-27:

- npm dist-tags: `latest` 9.8.2, `beta` 10.0.0-beta.1. There is no newer stable release, so no package question went to Tim.
- [Issue #3741](https://github.com/pmndrs/react-three-fiber/issues/3741) is closed with "Clock is removed in v10".

Re-check when 10.0.0 is stable with a React 19.3 peer range. Nothing was silenced or patched.

## Meta description (SEO-05)

> Tim Lui is a developer and photographer. Landscape photographs from across the Alps and software projects.

Tim was asked on 2026-12-26 whether this text is "right as written?" and replied "yes to all".

- **RED:** the new test failed on its own assertion, with the old "from the Matterhorn region" text as the received value; the other three tests passed.
- **GREEN:** one string changed in `lib/metadata.ts`; 4 of 4 tests pass.
- `e2e/seo.spec.ts` passes in Chromium on a production build (20 passed): `/` serves the constant and every other route differs from it.
- The OG image alt is unchanged, because it describes the picture (D-29).

## Real-Safari Tab check (CLEAN-06)

Tim was asked on 2026-12-26: "May I record that as your reason for retiring the Safari Tab check?" He replied "yes". The reason, as recorded in row 3:

> Linux WebKit in CI already runs the Tab and Shift+Tab steps on every push. The row only stood in for a local WebKit run that was blocked at the time. I accept that macOS Safari's default of skipping links and buttons on Tab stays untested.

Supporting evidence, not part of his reason. The Tab and Shift+Tab leg belongs to the E5 test (`e2e/photos-sweep.spec.ts:341`, steps at 379-386):

- Run 50888317817 (`main`, `e171382`): its WebKit report lists the E5 test as passed, with 710 of 710 tests as expected.
- Run 41565046890 (`ci/12-23`, `28f141d`): the E5 test passed in Linux WebKit, but the run as a whole failed. Its 12 failures were all in WebKit, 2 in `demo-clip.spec.ts` and 10 in `keyboard.spec.ts`; the E5 test is not among them.

## Task Commits

1. **Task 1: THREE.Clock capture and record** - `e7b7548` (docs)
2. **Task 2: Approved meta description with its test** - `17f0ca1` (feat)
3. **Task 3: Real-Safari check retired** - `10e49b7` (docs)

Nothing was pushed. The CI run of 20-08 proves these commits.

## Files Created/Modified

- `lib/metadata.ts` - the approved description
- `lib/__tests__/metadata.test.ts` - one new case that pins it
- `.planning/PROJECT.md` - the `THREE.Clock` entry on its own line, the Safari item removed
- `.planning/WINDOWS.md` - row 3 waived, `open_count` 0

## Decisions Made

None beyond the plan.

## Deviations from Plan

None in the work. The test and the text share one commit, as the plan says, instead of a separate RED commit.

## Issues Encountered

- **A verify command hung.** Task 1's first check feeds `PROJECT.md` to `grep` through a here-string. Git Bash 5.3 deadlocks when that text is just over 65,536 bytes, and the file is now 65,590 bytes. Sizes of 65,536 and 65,588 bytes hang and 65,535 and 65,700 don't. The same command with `BASH_COMPAT=5.0` set exits 0, and all checks of this plan ran that way afterwards. 20-09 reads `PROJECT.md` the same way.
- The server's listening process was a child of the shell process id noted at start. It was identified by parent and command line before it was stopped.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 20-07 can start. All changes that D-03 puts before the measurements are in.
- No package changed here, so 20-08 has no React Three Fiber commit to revert.
- `PROJECT.md` still lists the old Matterhorn-region description as debt; 20-10 removes that entry.

---
*Phase: 20-toolchain-baselines*
*Completed: 2026-12-27*

## Self-Check: PASSED

- This file and the four changed files exist; `e7b7548`, `17f0ca1` and `10e49b7` are ancestors of HEAD.
- All verify commands of Tasks 1 to 3 exit 0, and the coverage block has no error.
