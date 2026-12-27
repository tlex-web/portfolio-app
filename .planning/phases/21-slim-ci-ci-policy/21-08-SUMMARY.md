---
phase: 21-slim-ci-ci-policy
plan: 08
subsystem: testing
tags: [codeql, redos, sanitization, domparser, selftest, limit-probe, rate-limit, clean-02, clean-03, d-41, d-43]
status: complete

requires:
  - phase: 21-slim-ci-ci-policy
    provides: "21-05 and 21-06: the smoke tags in not-found.spec.ts and the pinned smoke list; 21-07: the selftest with 406 cases"
provides:
  - "e2e/helpers/client-module.ts: isClientModule, the one client-directive detector for both Jest files"
  - "New code at all 11 CodeQL alert sites (#8, #11 to #20), with no alert dismissed"
  - "callInChild in selftest.mjs: one fixed child program, values over stdin as JSON"
  - "The LIMIT-PROBE line, and a request number in the rate-limited message of every level"
affects: [21-09, 21-14, 21-slim-ci-ci-policy]

actuals:
  tokens: 45000    # chars/4; the diff is counted (19,203 chars), the files read and the command output are estimated
  basis: touched
  tasks: 3
  commits: 3       # measured before this SUMMARY's own commit
plan_head_before: 4d6f2439adfeef519bbc167424ef8586ceb1edaf
plan_head_after: f3d900e225aa830a6f111f10bc0fadceedde7be2

tech-stack:
  added: []
  patterns:
    - "A selftest child gets one fixed code string; module URL, function name and arguments go through stdin"
    - "Script elements are removed by DOMParser in the page, not by a regular expression"

key-files:
  created:
    - e2e/helpers/client-module.ts
  modified:
    - data/__tests__/trail-profiles.test.ts
    - lib/__tests__/client-graph.test.ts
    - lib/__tests__/photos-hotspots.test.ts
    - components/home/__tests__/summit.test.tsx
    - scripts/guards/selftest.mjs
    - scripts/terrain/fetch-trails.mjs
    - e2e/not-found.spec.ts
    - e2e/prod/contact-form.prod.ts
    - .planning/WINDOWS.md

key-decisions:
  - "21-08: callInChild takes a fourth argument, the text that names the call, so the three callers keep their error texts"

requirements-completed: [CLEAN-02, CLEAN-03]

coverage:
  - id: D1
    description: "Alerts #11 to #14: the four Jest files use patterns without nested repetition and compare the parsed host, and each rewritten test still fails on its fault"
    requirement: CLEAN-02
    verification:
      - kind: unit
        ref: "21-08-PLAN Task 1 verify 1: 62 of 62 tests, type-check exit 0"
        status: pass
      - kind: other
        ref: "21-08-PLAN Task 1 verify 2: 480 files, 39 client modules, different: none, attack strings 0.6 ms"
        status: pass
    human_judgment: false
  - id: D2
    description: "Alerts #8 and #15 to #18: tags are stripped until nothing changes, and the selftest passes values to its child as data"
    requirement: CLEAN-02
    verification:
      - kind: other
        ref: "21-08-PLAN Task 2 verify 1: selftest 406 of 406, trails: OK"
        status: pass
      - kind: other
        ref: "21-08-PLAN Task 2 verify 3: 25 smoke tests, 0 values still written into child code"
        status: pass
    human_judgment: false
  - id: D3
    description: "Alerts #19 and #20: the known-slug test removes scripts with DOMParser and passes in Chromium, Firefox and WebKit"
    requirement: CLEAN-02
    verification:
      - kind: e2e
        ref: "e2e/not-found.spec.ts, a known photo slug passes through the proxy with HTTP 200, project chromium"
        status: pass
      - kind: e2e
        ref: "21-08-PLAN Task 2 verify 2, projects firefox and webkit"
        status: unknown
    human_judgment: true
    rationale: "The browsers of Playwright 1.66.1 for Firefox and WebKit are not installed on this machine, so the plan's check did not reach its 3 passed. 21-09 Task 1 runs all three engines in CI before the cut."
  - id: D4
    description: "The 11 CodeQL alerts close on main"
    requirement: CLEAN-02
    verification: []
    human_judgment: true
    rationale: "CodeQL closes an alert only from main (D-42). 21-14 reads the list after the merge."
  - id: D5
    description: "The limit probe prints which request got the 429, how many were sent and the Retry-After value, and the rate-limited message names its request"
    requirement: CLEAN-03
    verification:
      - kind: e2e
        ref: "21-08-PLAN Task 3 verify 1 against a local stub: LIMIT-PROBE: 429 on request 4 of this run (4 sent), Retry-After 3540 s"
        status: pass
      - kind: e2e
        ref: "21-08-PLAN Task 3 verify 2 against a local stub: Rate limited from this IP on request 1 of this run (1 sent)"
        status: pass
    human_judgment: false

duration: 24min
completed: 2026-12-27
---

# Phase 21 Plan 08: CodeQL Sites and the Limit Probe Summary

**The code behind all 11 CodeQL alerts is rewritten with no dismissal, and the production limit probe now names the refused request and its Retry-After in one line. One check is open: the changed 404 test has run in Chromium only, because this machine lacks the Firefox and WebKit builds of Playwright 1.66.1.**

## Performance

- **Duration:** 24 min
- **Started:** 2026-12-27T18:15:06Z
- **Completed:** 2026-12-27T18:39:57Z
- **Tasks:** 3 of 3
- **Files:** 9 changed, 1 of them new, plus the ledger row in `.planning/WINDOWS.md`

## Accomplishments

- `isClientModule` exists once, in `e2e/helpers/client-module.ts`. It judges every source file as the old copies did, and it no longer lets a comment run past its end over code.
- The Wikipedia test compares the host of the parsed URL. The gradient pattern has one optional prefix.
- The selftest's child process runs one fixed program. Module URL, function name and arguments reach it over stdin.
- `withoutScripts` in `not-found.spec.ts` uses `DOMParser`. Titles and smoke tags are unchanged.
- The limit test stops at the first 429 and prints one line. Its number counts the requests of the run, the browser's own send included.

## Task Commits

1. **Task 1: Four Jest files** - `0551f32` (fix)
2. **Task 2: Child process, tags and scripts** - `7b039b3` (fix)
3. **Task 3: The limit probe** - `f3d900e` (feat)

## Verification Results

| Check | Result |
|-------|--------|
| Task 1 verify 1 | exit 0: 62 of 62 tests, type-check clean |
| Task 1 verify 2 | exit 0: `480 files, 39 client modules, different: none, attack strings 0.6 ms` |
| Task 1, `git grep -l "isClientModule ="` | only `e2e/helpers/client-module.ts` |
| Task 1, ratchet with a fresh Jest result | `jest 2941 + e2e 877 = 3818 (baseline 3802)`, OK; 2,941 Jest tests as before |
| Task 2 verify 1 | exit 0: selftest 406/406 as before, `trails: OK` |
| **Task 2 verify 2, three engines** | **exit 1: `1 passed` (Chromium); Firefox and WebKit did not start, `Executable doesn't exist`** |
| Task 2 verify 3 | exit 0: 25 smoke tests, `0 values still written into child code` |
| Task 3 verify 1 | exit 0, line quoted below |
| Task 3 verify 2 | exit 0, message quoted below |
| Task 3 verify 3, `npm run lint && npm run type-check` | exit 0, selftest 406/406 |
| `ci.yml`, `full-suite.yml`, `visual-baselines.yml`, `STATE.md`, `ROADMAP.md` | unchanged |

### The three-engine check

Playwright 1.66.1 needs `firefox-1589` and `webkit-2413`. The machine has older builds only, and this phase installs nothing.

- **WebKit:** the unchanged test passes in the installed `webkit-2388`, and it fails there on both faults below. That is supporting evidence, not the planned check.
- **Firefox:** no evidence. The installed `firefox-1572` can't run any script under this Playwright version, not even `1 + 1`.

21-09 Task 1 needs all three engines green in CI before the cut. Row 8 of `.planning/WINDOWS.md` holds the open check until then.

## Fault Proofs

Each fault was put in alone and taken out again.

**Task 1**

- A gradient utility on the summit plaque (`bg-linear-to-t`, then `summit-compact:motion-safe:bg-gradient-to-t`): `collapses to the compact plate under summit-compact, with no block scrim` fails both times.
- A client directive after a comment in `RouteProfile.tsx`, which imports the trail profiles: `no client module under app/, components/ or lib/ imports data/generated/trail-profiles` fails and names the file.
- `ShareButton.tsx` imports `data/sources.ts`: `no client entry reaches a server-only module` fails and prints the import chains.
- The label of a Wikipedia source reads "Wiki": `img-0629's third fact is plain text 'Source: Tim'; every Wikipedia fact is a 'Wikipedia' link` fails.

**Task 2**

- `withoutScripts` returns its input: the known-slug test fails on "Page not found".
- The known-slug test asks for a real 404 page: it fails on "Page not found", so the parser doesn't remove too much.
- The child gets its arguments as one list instead of spread: 8 selftest cases fail, 6 of `privacy` and 2 of `geo`.

## The Limit Probe

No request went to production. Every run had `PROD_URL` set to a stub on `127.0.0.1`, and no stub is in the repo. The line of the plan's check:

```
LIMIT-PROBE: 429 on request 4 of this run (4 sent), Retry-After 3540 s
```

The default level against a stub that refuses everything: `Rate limited from this IP on request 1 of this run (1 sent), so no result. Run again in 120 s.`

Further stub runs:

| Case | Result |
|------|--------|
| 429 on the first request | `429 on request 1 of this run (1 sent), Retry-After 17 s`, passes |
| 429 without the header | `Retry-After none`, then the test fails |
| No 429 | fails with today's text, no line printed |
| Whole file, 5 slots, foreign origin refused first | `429 on request 7 of this run (7 sent)`, 5 passed |
| The same with the browser send | request 7 again, 6 passed |

## Decisions Made

- `callInChild` has a fourth argument that names the call. The plan lists three, but it also wants the error texts kept, and they differ per caller.

## Deviations from Plan

None that change the result.

- The new detector input is written with `\n` between its parts. In its first form the old pattern took the two test files themselves for client modules, so the comparison of old and new named them. That was the old pattern's fault, but the check has to compare source files.
- The loop in `stripTags` changes no result: 488,281 short strings gave the same output with one pass and with the loop. It is there for the query, and the comment says so.

## Issues Encountered

- The three-engine check, described above.
- Two later lint runs took several minutes because other processes used the whole processor. They passed.

## User Setup Required

None. To run the three engines locally, `npx playwright install firefox webkit` would download the missing builds.

## Next Phase Readiness

- **21-09 Task 1** is the first run of the changed 404 test in Firefox and in the current WebKit. When it is green, mark row 8 with `gsd-tools windows fixed 8`.
- **21-14** reads the CodeQL list after the merge. Whether the alerts close is judged from the query sources so far.
- A run of the limit probe against production stays Tim's call.
- `requirements-completed` copies the plan's field. CLEAN-02 is finished only when the list on `main` is empty, and `REQUIREMENTS.md` is untouched.

## Self-Check: PASSED

- `e2e/helpers/client-module.ts` exists. The three commits are ancestors of `HEAD` and delete no file.
- `public/service-worker.js` is unchanged, and nothing was pushed.
- Known stubs: none.
