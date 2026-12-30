---
gsd_state_version: "1.0"
milestone: v2.2
milestone_name: Survey Refinements
current_phase: 23
current_phase_name: Lightbox, Enquiry & Rights
status: planning
stopped_at: Phase 22 complete, ready to plan Phase 23
last_updated: "2026-12-30T23:47:08.215Z"
last_activity: 2026-12-31
last_activity_desc: Phase 22 complete, transitioned to Phase 23
state_head: c91861a7e669f098f3e113053ec1695bd521dd28
progress:
  total_phases: 6
  completed_phases: 3
  total_plans: 37
  completed_plans: 37
  percent: 50
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-12-31)

**Core value:** A portfolio that is visually memorable and distinctive (not another generic Tailwind site) while being stable and well-maintained under the hood.
**Current focus:** Phase 23 — Lightbox, Enquiry & Rights

## Current Position

Phase: 23 — Lightbox, Enquiry & Rights
Plan: Not started
Status: Ready to plan
Last activity: 2026-12-31 — Phase 22 complete, transitioned to Phase 23

Progress: [█████░░░░░] 50%

## Performance Metrics

**v2.2:** 6 phases planned (20-25); the finished plans are in the table below.
**v2.1:** 119 plans in 8 phases, about 61 hours of plan execution, 32 of them in Phase 18. The per-plan table is in `.planning/milestones/v2.1-STATE.md`.
**v2.0:** 128 plans in 6 phases, about 70 hours. The per-plan table is in `.planning/milestones/v2.0-STATE.md`.
**Per-Plan Metrics:**

| Plan | Duration | Tasks | Files |
|------|----------|-------|-------|
| Phase 20 P01 | 28 min | 2 tasks | 2 files |
| Phase 20 P02 | 45 min | 3 tasks | 6 files |
| Phase 20 P03 | 69 min | 2 tasks | 71 files |
| Phase 20 P04 | 19 min | 2 tasks | 4 files |
| Phase 20 P05 | 33 min | 3 tasks | 4 files |
| Phase 20 P06 | 7 min | 3 tasks | 4 files |
| Phase 20 P07 | 8 min | 2 tasks | 7 files |
| Phase 20 P08 | 32 min | 3 tasks | 1 files |
| Phase 20 P09 | 28 min | 3 tasks | 6 files |
| Phase 20 P10 | 52 min | 3 tasks | 8 files |
| Phase 21 P01 | 17 min | 3 tasks | 10 files |
| Phase 21 P03 | 10 min | 3 tasks | 13 files |
| Phase 21 P05 | 8 min | 2 tasks | 7 files |
| Phase 21 P06 | 9 min | 1 tasks | 9 files |
| Phase 21 P02 | checkpoint | 1 tasks | 0 files |
| Phase 21 P04 | 22 min | 2 tasks | 2 files |
| Phase 21 P07 | 26 min | 3 tasks | 5 files |
| Phase 21 P08 | 24 min | 3 tasks | 9 files |
| Phase 21 P09 | 31 min | 3 tasks | 7 files |
| Phase 21 P10 | 9 min | 2 tasks | 0 files |
| Phase 21 P11 | 13 min | 2 tasks | 7 files |
| Phase 21 P12 | 4 min | 1 tasks | 3 files |
| Phase 21 P13 | 18 min | 3 tasks | 1 files |
| Phase 21 P14 | 4 runs with waits | 3 tasks | 1 files |
| Phase 22 P01 | 12 min | 3 tasks | 7 files |
| Phase 22 P02 | 13 min | 3 tasks | 7 files |
| Phase 22 P03 | 27 min with the wait for Tim | 3 tasks | 10 files |
| Phase 22 P04 | 18 min | 3 tasks | 10 files |
| Phase 22 P05 | 25 min with the wait for Tim | 3 tasks | 4 files |
| Phase 22 P06 | 24 min | 3 tasks | 11 files |
| Phase 22 P07 | 22 min | 3 tasks | 9 files |
| Phase 22 P08 | 20 min | 3 tasks | 8 files |
| Phase 22 P09 | 18 min with the wait for Tim | 3 tasks | 5 files |
| Phase 22 P10 | 21 min | 3 tasks | 11 files |
| Phase 22 P11 | 22 min | 3 tasks | 2 files |
| Phase 22 P12 | 36 min, mostly CI | 2 tasks | 0 files |
| Phase 22 P13 | 35 min, mostly CI | 3 tasks | 5 files |

## Accumulated Context

### Decisions

Key decisions are in the PROJECT.md Key Decisions table. The full per-plan logs are in `.planning/milestones/v2.1-STATE.md` and `.planning/milestones/v2.0-STATE.md`.
Recent decisions affecting current work:

- [Roadmap]: 6 phases (20-25), one at a time: toolchain under the full CI → slim CI merged alone → region page → lightbox, enquiry and rights → overview → drone loops (not before 2027-01-19). Each phase ships through its own pull request that Tim merges with a merge commit.
- [Roadmap]: Tim, 2026-12-26: "Upgrade first" (DEPS-07, DEPS-08, PERF-03 and PERF-04 run under today's full three-engine CI); the full suite is "Manual only"; VIDEO-F2 is "Keep, last phase"; the Pause fix (VIDEO-04) goes with the region-page work in Phase 22.
- [Roadmap]: DEPS-09 moved from the research's Phase 21 to Phase 20, since it changes dependencies and "Upgrade first" puts those under the full CI.
- [Phase 21]: Merges into `main` before any feature phase starts, because the full-suite workflow can only be started once it is on the default branch. The phase closes after its merge, once the Vercel hold and the first full-suite run have been observed on `main`.
- [Phases 22-25]: Each closes with one green full-suite run recorded with run id and SHA (CI-04). Phases 22-25 need a UI-SPEC made with ui-ux-pro-max; Phases 21, 24 and 25 need research during planning.
- [Phase 20]: 20-01: origin/main e171382 merged as 78c8a82 with no conflicts; no version is held back, so @types/three is 0.187.0 and the old 0.183.1 pin is gone (D-05)
- [Phase 20]: 20-01: motion 15.0.3 is zero-diff under Visual Regression (ci/20-01 run 52012990645), so D-04 needed no decision and 20-02 can start
- [Phase 20]: 20-02: Tim approved all 21 versions of 20-ADVISORIES.md on 2026-12-26 ("yes") and refused none, so 20-05 may install its advisory fixes as listed
- [Phase 20]: 20-02: Playwright is 1.66.1 in one commit (4d3d69e) with its four container tags and the floor; no test expectation had to change locally
- [Phase 20]: 20-03: Tim accepted all 70 changed baselines on 2026-12-27 ("yes") and committed them as fee6069; Chromium 161 draws letters differently, and in two pictures the altitude rail's tick marks also move one pixel. CI run 52026537864 on ci/20-03b proves them
- [Phase 20]: 20-03: one of the three approved dispatches is used (visual, run 52024456268); the two perf dispatches are left for 20-08 and 20-09
- [Phase 20]: 20-04: no test keeps the @firefox-43967 tag; all five pass in Firefox on Playwright 1.66.1 (CI run 52029448510 on ci/20-04, 712 Firefox tests), and FIREFOX_ONLY_TAGS and FIREFOX_INVERT are gone
- [Phase 20]: 20-05: all seven development-only advisories are fixed (npm audit 30 to 0, production stays 0), two by updates in range (ws, semver) and five by range-keyed overrides for glob, minimatch and parse5; none had to be dropped (CI run 52032331565 on ci/20-05)
- [Phase 20]: 20-05: jsdom 26 runs on parse5 8.1.1 on Node 24.24.0 in CI, with the same 2914 Jest tests and 174 covered files as before
- [Phase 20]: 20-06: the THREE.Clock warning is kept: React Three Fiber 9.8.2 still creates a Clock per canvas and only the v10 beta drops it (pmndrs/react-three-fiber#3741); re-check when 10.0.0 is stable with a React 19.3 peer range
- [Phase 20]: 20-06: the Home and default meta description is Tim's approved Alps-wide text (D-27), pinned word for word in lib/__tests__/metadata.test.ts
- [Phase 20]: 20-06: WINDOWS.md row 3 (real-Safari Tab check) is waived with Tim's approved reason (D-31); the ledger has no open row
- [Phase 20]: 20-07: client JS is measured by scripts/ci/check-client-js.mjs (npm run budget:client-js), the 19-01 raw byte sum; the CI build job runs it with --report-only until 20-09 commits the budget (D-36)
- [Phase 20]: 20-07: --report-only excuses only an overage or a budget file that does not exist; a missing or empty chunks folder and an invalid budget exit 2 with it too
- [Phase 20]: 20-08: Tim set the client-JS base and cap to 1,841,772 B in 24 files, with no allowance line yet ("A1 and B1", 2026-12-27); measured by CI run 52037099794 on 19d6bb7
- [Phase 20]: 20-08: Tim set the photo LCP budget to 4,600 ms ("A1 and B1", 2026-12-27) for a measured median of 4,160 ms, perf run 52039294942 on the same commit
- [Phase 20]: 20-08: Home passes the unchanged HOME-08 limits on Playwright 1.66 with 3,064 ms and 449,467 B; one of the three approved dispatches is left (perf, for 20-09)
- [Phase 20]: 20-09: the client-JS cap (1,841,772 B) is enforced in the CI build job without --report-only; CI run 52041122086 on 9272e16 is exactly at the cap, so one more byte fails CI
- [Phase 20]: 20-09: the photo LCP budget (4,600 ms) is a gate of the on-demand perf suite; perf run 52043158294 on 9272e16 passed with 4,168 ms, and Home passed HOME-08 with 3,080 ms and 449,467 B
- [Phase 20]: 20-09: all three approved dispatches of the phase are used (visual 52024456268, perf 52039294942 and 52043158294); a further one needs a new question to Tim
- [Phase 20]: 20-10: Tim merged #170 as 67b5962 and allowed the phase branch, its draft pull request, later commits of this phase and re-runs of flaky or runner failures ("yes", 2026-12-27)
- [Phase 20]: 20-10: draft pull request #175 is open to main with all 16 checks green on 0dac823; Tim merges it with a merge commit, which deploys to production
- [Phase 20]: 20-10: the known-good heavy baseline before the CI cut is CI run 52044682777 on 411cae4 (chromium 804, firefox 712, webkit 710, Visual Regression PASS) (D-35)
- [Phase 20]: UAT: Tim confirmed the four facts and accepted the two conclusions of 20-VERIFICATION.md ("pass", 2026-12-27), so the report is `passed` and the phase is closed
- [Phase 21]: 21-01: the e2e listing always runs with CI set, so the ratchet counts 877 e2e tests on every machine; its baseline is 3,802 (2,925 Jest and 877 e2e), and the tree already holds 3,818
- [Phase 21]: 21-01: the client-JS budget rejects an allowance line over 4,096 B, without a phase or reason, or for a phase that already has one; every script in scripts/ci runs when started through a link, and the selftest checks each .mjs in that folder with --bogus
- [Phase 21]: 21-01: the photo LCP gate also checks status, page, LCP element and run count; its container proof is still open (21-04)
- [Phase 21]: 21-03: `full-suite.yml` runs the E2E tests in three engines, Visual Regression and the performance budgets, by hand only and with a `part` input; only a green run named "Full suite (all)" with all five jobs is a phase-close record. It has not run on GitHub yet (21-04)
- [Phase 21]: 21-03: `check-visual-run.mjs` finds a run by its workflow file (default `full-suite.yml`) and skips runs that left Visual Regression out; `--workflow ci.yml` reads commits from before the cut
- [Phase 21]: 21-03: the baseline workflow only makes screenshots; the perf suite moved to "Full suite", and scripts/README.md lists when to run it
- [Phase 21]: 21-05: the smoke suite is 25 existing tests with the details tag `@smoke`, run by the `smoke` project in Chromium; no title changed (877 keys, hash ac44aaf78ad43bcc), and it takes about 75 s on one worker locally. `ci.yml` doesn't run it yet (21-09)
- [Phase 21]: 21-05: `PW_PREBUILT=1` together with `CI` lets Playwright start the app without building it again; the listing-only project `every-test` exists only with `PW_LIST_ALL`
- [Phase 21]: 21-06: `scripts/guards/smoke-tests.json` pins the 25 smoke tests, and `guard:tests` fails when one leaves the `smoke` project or when a test runs in none of the six full-suite projects; renaming a pinned test needs a change of that list in the same commit
- [Phase 21]: 21-02: Tim answered all five questions with "yes, all recommended" (2026-12-27): an exception list with entries of at most 30 days, dependency review at moderate, Dependabot cooldown 7 days, GitHub Actions updates monthly, and all three push groups
- [Phase 21]: 21-02: the push permission covers new `ci/21-*` branches, the phase branch with its pull requests, and re-runs of that pull request's CI; it excludes force pushes, pushes to `main`, PNG commits, merging, re-runs on `main`, starting the full suite on `main` and deleting branches
- [Phase 21]: 21-04: the full suite is proven on GitHub: run 52144189157 on aca667f (parent 5eefc1d), chromium 804, firefox 712, webkit 710, Visual Regression PASS, photo 4,164 ms, Home 3,072 ms. The proof goes stale if `full-suite.yml` or `visual-baselines.yml` changes on the phase branch
- [Phase 21]: 21-04: the changed baseline workflow is proven by run 52144188989 (70 pictures, 0 changed), and the old CI is green on the same code (run 52144189046); all gaps of `20-VALIDATION.md` are closed
- [Phase 21]: 21-07: `check-ci-gate.mjs` has two new rules: `ci.yml` starts only on `push` and `pull_request` (rule 19, block map or flow form, no block list) and holds no `concurrency` key (rule 20); each of its 32 failure messages has a selftest case, proven by 36 mutations. Stated limit: an explicit `? concurrency` key gets past rule 20
- [Phase 21]: 21-07: the `changes` job fails a pull request whose title holds a GitHub skip marker; the step has run only under a stub so far, and its first real run is the phase's own pull request. A title edited after the last run and a hand-written merge message stay open
- [Phase 21]: 21-08: the code behind all 11 CodeQL alerts is rewritten and none is dismissed; whether they close shows only on `main` (21-14). The changed 404 test ran only in Chromium locally, so its Firefox and WebKit proof is the pre-cut run of 21-09 (WINDOWS.md row 8)
- [Phase 21]: 21-08: the limit probe prints which request of its run got the 429 and the Retry-After value; it was tested against a local stub only, never against production
- [Phase 21]: 21-09: the last green run of the old pipeline is CI run 52154761687 on 1118af7 (chromium 804, firefox 712, webkit 710, Visual Regression PASS); it also proves the changed 404 test in Firefox and WebKit, so WINDOWS.md row 8 is closed
- [Phase 21]: 21-09: `ci.yml` is cut in one commit (1a48f38) to changes, lint-and-typecheck, unit-tests, build-and-smoke, security-audit, dependency-review and ci-ok; `ci-ok.jq` accepts no skip it did not accept before, and lint fails when the smoke or budget step is lost or weakened
- [Phase 21]: 21-09: scripts/README.md says how to free a stuck release; a re-run on `main` and a Force Promote both release to production, so Tim starts them or allows exactly that one
- [Phase 21]: 21-10: the slim pipeline is proven on GitHub: green in run 52159091823 on ab60e23 (224 s to `CI OK`, 453 job-seconds, 25 smoke tests, 1,841,772 B of client JS in 24 files in the container too), and red in run 52159603986, where one deliberately failing smoke test failed Build and Smoke and `CI OK`
- [Phase 21]: 21-11: the Security Audit job runs `npm run audit:gate`: a high or critical production advisory, or an audit call that fails three times, fails `CI OK`; development and lower findings only warn. The exception list is empty, and each entry needs Tim's OK and lasts at most 30 days. The new step has not run on GitHub yet (21-13)
- [Phase 21]: 21-11: a new advisory can now turn `CI OK` red without a code change, on `main` too; scripts/README.md gives the order: update, then override, then an exception
- [Phase 21]: 21-12: `dependabot.yml` opens grouped pull requests monthly for npm and GitHub Actions with a cooldown of 7 days; security updates come apart from them in a production and a development group, and Playwright comes alone. GitHub reads the file only after the merge (21-14)
- [Phase 21]: 21-13: draft pull request #178 is open to `main` at a756013 with every check green, the audit gate, the dependency review and the title step included; CodeQL reports 0 open alerts on it, and it changes the line of each of the 11
- [Phase 21]: 21-13: three timed runs of #178 reach `CI OK` in 202, 203 and 210 s with 418, 409 and 396 job-seconds (run 52163442162), against 1,214 s and 3,560 job-seconds before; the smoke run keeps its three widths
- [Phase 21]: 21-13: the test-count baseline is 3,818 (2,941 Jest and 877 e2e)
- [Phase 21]: Code review: Tim decided on 2026-12-27 "yes, run all checks on every push to main, A": the docs-only fast path no longer applies to pushes to `main`, because a green `CI OK` there releases everything below it
- [Phase 21]: 21-14: on `main` Vercel held both merges of the phase until their own `CI OK` (#178: 150 s, released 1 s after it), `CI OK` is the only required check, and all 11 CodeQL alerts closed as fixed
- [Phase 21]: 21-14: full suite run 52188086895 on 8fa447e is green (chromium 804, firefox 712, webkit 710, Visual Regression PASS, photo 4,156 ms, Home 3,080 ms); the first one (52182001518) was red only through the photo gate, fixed in #180 with Tim's OK to accept the page's own preview
- [Phase 21]: 21-14: all 36 `ci/*` branches are deleted with Tim's OK, two throwaway tips are kept as `archive/ci/21-full-suite` and `archive/ci/21-red-smoke`, and every SHA is in `21-MAIN-RECORD.md`
- [Phase 21]: #181 and #179 were merged one minute apart on 2026-12-28: their CI runs on `main` overlapped, neither cancelled the other, and each release waited for its own `CI OK`. The push of #181, planning files only, ran all checks
- [Phase 22]: Discussion (Tim, 2026-12-30): header limit on every region page, centred; mini plate about 160 px on top of the rail, display only; contact sheet from 6 photos on; year and season filters from 8 photos on, only in the contact sheet, so nothing shows today; the lightbox always steps the whole region
- [Phase 22]: Push permission (Tim, 2026-12-30): `ci/22-*` branches, the phase branch with one draft pull request and re-runs of its CI, and each baseline or full-suite run a plan names in advance (22 D-24)
- [Phase 22]: 22-01: the client-JS cap has 4,096 B of room for Phase 22 in its own commit (a70a46b); a local Windows build stands at 1,841,779 B, 7 B over the old cap, and CI's figure is read in 22-03
- [Phase 22]: 22-01: view-transition names come only from `lib/view-transition-names.ts`; a component that mounts a name needs its row in `TRANSITION_SURFACES` in the same commit
- [Phase 22]: 22-01: the lightbox returns focus by slug: the photo shown, else the photo opened, else the main h1
- [Phase 22]: 22-02: the region header's picture is capped by the window height from 640 px (24rem floor, 17rem reserve) on the server-side wrapper, so it costs no client JS; at 1440 x 800 the caption row ends at y = 785 instead of 933 on all three regions
- [Phase 22]: 22-03: baseline set 1 (header slot, 7 changed and 3 new PNGs) is committed by Tim as 41a6e9b and proven by full-suite run 52791210092 (part=visual, 146 passed); CI's client-JS figure equals the local one, 1,841,779 B
- [Phase 22]: 22-04: a 160 px mini plate (server HTML, lit by CSS from `data-rail-current`) stands on the rail from 768 px of width and 40rem of window height (45rem for 14 to 16 photos); the rail column is 160 px; client JS 1,841,792 B (+13 B)
- [Phase 22]: 22-05: baseline set 2 (mini plate, 4 changed PNGs) is committed by Tim as af68515 and proven by full-suite run 52799606384 (part=visual); CI's client-JS figure is 1,841,792 B
- [Phase 22]: 22-06: `?layout=grid` shows a contact sheet for a region with at least 6 photos (Zermatt today), rendered on the server with 0 B of client JS; every other value and every smaller region shows the sequence, and the plain pages' markup is unchanged
- [Phase 22]: 22-07: two server-rendered links (`SegmentLink`) switch the layout with `replace`, `scroll={false}` and the transition type `LAYOUT_SWITCH`, so nothing morphs; client JS 1,841,867 B (+75 B)
- [Phase 22]: 22-07: open, not decided by Tim: Next's route announcer may also read the h1 after a switch (WINDOWS.md entry 9), and Zermatt's sequence scrolls 40 px sideways at 320 px since Phase 18 (deferred-items.md)
- [Phase 22]: 22-08: the lightbox, the focus return, the audits and the offline cache treat the contact sheet and the mini plate like the rest of the site (Chromium; 534 browser tests), with one new smoke test on every push and no defect found
- [Phase 22]: 22-09: baseline set 3 (contact sheet, 3 new and 2 changed PNGs) is committed by Tim as 08a8d06 and proven by full-suite run 52815967056 (part=visual, 152 passed); 76 baselines per scheme
- [Phase 22]: Tim, 2026-12-30: "yes accept the announcement and fix the camera name": Next's extra route announcement is a known limit (WINDOWS.md entry 9 waived), and the camera name in the sequence may wrap below 360 px
- [Phase 22]: 22-10: year and season filters exist for a contact sheet of at least 8 photos where at least two values have 2 or more photos each; no live page shows them and the HTML of 8 region URLs is byte-identical; client JS unchanged at 1,841,867 B
- [Phase 22]: 22-11: the filter row works by keyboard, with axe and at 320 to 1440 px on nine made-up photos in a rewritten page answer (no fixture route), and 8 rows prove that no live region page shows a filter
- [Phase 22]: 22-12: the engine run 52826949663 on 99493e8 is green in all three engines (chromium 915, firefox 815, webkit 813), with no finding; eight rows of the phase run in Chromium only
- [Phase 22]: Tim, 2026-12-30: "yes, fix the photo viewer too": below 375 px the viewer's camera name and capture time wrap (24f206c); client JS 1,841,967 B, and `ExifStrip.tsx` joins the client files this phase changed

- [Phase 22]: 22-13: draft pull request #185 is green; the closing full suite 52855993003 on dec7c41 passed all five jobs (chromium 934, firefox 834, webkit 832); client JS 1,841,930 B in CI, 158 B over the base; test count 4,227
- [Phase 22]: Screen-reader check passed by Tim with Windows Narrator on 2026-12-31 (22-UAT.md): the count line is read after each switch, and the region's name too

### Pending Todos

### Blockers/Concerns

- [Phase 22] Not live yet: pull request #185 waits for Tim's merge. Cut the Phase 23 branch from `gsd/phase-22-discuss` or from `main` after the merge.
- [Phase 23] Left open by Phase 22, and proposed for Phase 23 without Tim's answer so far: the header row leaves the first screen when the browser's text size is 24 px (`--nav-h` is px, the nav is rem), IN-03, and two assertions no test makes (22-VALIDATION is partial for them). All in `22-region-page-refinements/deferred-items.md`.
- [Phase 20 review] Resolved on 2026-12-27: all three warnings about the new budget gates (WR-01, WR-03, WR-04) are fixed in 21-01 and closed in `20-VALIDATION.md`, with full-suite run 52144189157 as the container proof of the photo gate.
- [Phase 20] `20-VERIFICATION.md` reads `stale` since `e225406`, because it covers `scripts/guards/selftest.mjs`. That commit only adds tests, so the `passed` result of 2026-12-27 stands.
- [Phase 21] `21-VERIFICATION.md` was `passed` when the phase was closed on 2026-12-28. It reads `stale` since `main` was merged back in, because #183 changed `ci.yml`, the guard and the photo test, which it covers. Those changes were tested on their own, so the result stands.
- [Phase 20] The development-only npm advisories, fixed and left open, are listed in `.planning/phases/20-toolchain-baselines/20-ADVISORIES.md` (none left open on 2026-12-27). Phase 21's audit gate (CI-06) starts from that list.
- [Production] Resolved on 2026-12-27: the contact form was down from 2026-12-24 (last good keep-alive 2026-12-23) until 11:41 UTC on 2026-12-27, because Upstash had removed the free database although the daily `PING` succeeded for six weeks. Tim created a new database and set its values in GitHub and Vercel; `npm run test:prod-form` passes 4 of 4 without sending an email. The daily job writes a key since #176 (`6da8aef`); run 52099645788 wrote to the new database. Still to watch: whether a daily write keeps it alive. Upstash sends warning emails after 15 and 22 days, so about 2027-01-26 is the first date that proves it.
- [Production] Resolved on 2026-12-27: the live service worker was never injected, because Vercel copies `public/` inside `next build` and the injection ran in npm `postbuild`. Quick task 261227-hp0 moved it to `prebuild` (#177, `d5ce656`, live 12:53 UTC). `npm run test:prod-form -- service-worker.prod` passes on production, and in a real browser the live worker installs with both contour files and serves `/offline` without a network. From now on each release reloads open tabs once (EDGE-02) and empties "Saved on this device" on `/offline`; both are the v2.0 design. The cut-over from one injected release to the next has not been watched in production yet.
- [Phases 22-25] Home has 19,303 B of JS transfer left under the HOME-08 limit (449,467 of 468,770 B, perf run 52039294942), down from 30,823 B at the end of v2.1. All feature phases share this room. HOME-08 counts transferred bytes and runs only in the `perf` suite; the 4,096 B allowance per phase counts raw file bytes. The cause of the +11,520 B was not analysed (`20-08-SUMMARY.md`).
- [Production] Since 2025-11 the contact form told the visitor that a message was sent although the send had failed. `lib/email.ts` ignored the error that Resend returns instead of throwing. Reproduced on 2026-12-28 with a refused key, a used-up quota and no network. The last email known to have arrived is Tim's test of 2026-11-06; a send that failed since then would have left no trace in the site's logs. The fix is merged as #182 (`679a3f8`, CR-02 in `21-REVIEW.md`); one real test message still has to show that sending works.
- [Phase 21 review] #183 (`056da0a`) closed WR-04 (a lint or unit-test step can no longer hide its failure) and logs the arrival time of the photo page's large picture (WR-05). A limit for that time is still to be set, once a few full suite runs have measured it. The rest is in `21-REVIEW-DISPOSITION.md`.

Carried from v2.1, with the phase that closes each:

- [Phase 19] Redo the drone-loop transfer projection from 2027-01-19, 30 days after the region pages went live. Today it rests on 0 recorded `/photos` views, so only the figure of 14,925 plays to 50 GB is meaningful. Also open: whether Vercel Analytics records `/photos` visits at all, and whether Firefox asks for the film again on each pass (`19-TRANSFER.md`). (VIDEO-05, Phase 25)
- [Phase 16] WR-05's BEV scale assertion has not run against a live tile yet; it runs on the next `terrain:fetch:bev`.
- [Milestone] No commit on `main` has had a failed `CI OK` since the production gate exists, so a red one being held back has not been observed. A pending one was held for 22 minutes on 2026-12-20. (CI-02 in Phase 21 observes the hold on its own merge commit.)
- [Phase 21 review] Resolved on 2026-12-27: Tim decided CR-01 with "yes, run all checks on every push to main, A", so the docs-only fast path counts for pull requests and other branches only (`b599f39`). All warnings of `21-REVIEW.md` are fixed (`21-REVIEW-FIX.md`); IN-04 is open in the phase folder's `deferred-items.md`.
- [Phase 21] Resolved on 2026-12-28: the first full suite on `main` (run 52182001518) was red only because the photo budget gate rejected the page's own preview. Tim chose to accept it ("yes, accept the preview too and open the draft pull request"), #180 is merged as 8fa447e, and full suite run 52188086895 on it is green.

### Quick Tasks Completed

| # | Description | Date | Commit | Directory |
|---|-------------|------|--------|-----------|
| 261227-hp0 | fix the service worker build hash on Vercel | 2026-12-27 | e13a09a | [261227-hp0-fix-the-service-worker-build-hash-on-ver](./quick/261227-hp0-fix-the-service-worker-build-hash-on-ver/) |

The seven quick tasks of November 2026 are in `.planning/milestones/v2.1-quick/`.

## Deferred Items

Items acknowledged and deferred at milestone close, most recent first:

| Category | Item | Status | Deferred At | Milestone |
|----------|------|--------|-------------|-----------|
| todos | 2026-12-19-keep-the-drone-loop-s-pause-button-on-the-first-screen-on-lo.md | (presence-only) | 2026-12-20 | v2.1 |
| deferred_items | 13/deferred-items.md: npm audit reports dev-only advisories that the Security Audit job only warns about (Tim decides) | acknowledged | 2026-12-20 | v2.1 |
| deferred_items | 13/deferred-items.md: The production limit probe does not print which request got the 429 or its Retry-After value | acknowledged | 2026-12-20 | v2.1 |
| deferred_items | 13/deferred-items.md: Remove the `@firefox-43967` tags after the Playwright release with the fixing Firefox roll | acknowledged | 2026-12-20 | v2.1 |
| deferred_items | 13/deferred-items.md: `ci/13-pw165` is still on origin (Tim may delete it) | acknowledged | 2026-12-20 | v2.1 |
| deferred_items | 16/deferred-items.md: `e2e/photos-lightbox.spec.ts` is not Prettier-clean | acknowledged | 2026-12-20 | v2.1 |
| deferred_items | 18/deferred-items.md: From 18-06, Firefox audit flake on /offline (local only) | acknowledged | 2026-12-20 | v2.1 |
| deferred_items | 18/deferred-items.md: From 18-08, the /offline Firefox audit flake came back once (local only) | acknowledged | 2026-12-20 | v2.1 |
| deferred_items | 18/deferred-items.md: From 18-15, the region soft-navigation row is flaky in WebKit on Windows (local only) | acknowledged | 2026-12-20 | v2.1 |
| deferred_items | 18/deferred-items.md: From 18-16, WebKit on Windows crashes on a soft navigation out of the lightbox after a step (local only) | acknowledged | 2026-12-20 | v2.1 |
| deferred_items | 19.1/deferred-items.md: Some failures of check-ci-gate.mjs still have no selftest case (19.1 WR-05) | acknowledged | 2026-12-20 | v2.1 |
| debug_sessions | 12-slug-script-data | resolved | 2026-11-05 | v2.0 |
| debug_sessions | e2e-test-ci-failures | resolved | 2026-11-05 | v2.0 |
| debug_sessions | eslint10-ci-failures | superseded | 2026-11-05 | v2.0 |
| debug_sessions | hero-scrim-over-rail | resolved | 2026-11-05 | v2.0 |
| debug_sessions | hidden-tab-burst-decline | resolved | 2026-11-05 | v2.0 |
| debug_sessions | summit-pins-under-plaque | resolved | 2026-11-05 | v2.0 |
| debug_sessions | waypoint2-label-and-kicker | resolved | 2026-11-05 | v2.0 |
| uat_gaps | 03/03-UAT.md (archived v1.0) | diagnosed | 2026-11-05 | v2.0 |
| verification_gaps | 04/04-VERIFICATION.md (archived v1.0) | human_needed | 2026-11-05 | v2.0 |
| verification_gaps | 05/05-VERIFICATION.md (archived v1.0) | human_needed | 2026-11-05 | v2.0 |
| deferred_items | 08/deferred-items.md: Home overflows horizontally at 375 px | acknowledged (fixed as HOME-09, Phase 14) | 2026-11-05 | v2.0 |
| deferred_items | 09/deferred-items.md: Rail tick label "2,760 m approx." measures 4.81:1 at 768 px | acknowledged (fixed as HOME-10, Phase 14) | 2026-11-05 | v2.0 |
| deferred_items | 09/deferred-items.md: R3F 9 logs the THREE.Clock deprecation warning on every canvas mount | acknowledged | 2026-11-05 | v2.0 |
| deferred_items | 09/deferred-items.md: Static poster at about 768-1090 px hides waypoint 3's pin label while it is active | acknowledged | 2026-11-05 | v2.0 |
| deferred_items | 09/deferred-items.md: S3, phone summit shots cut off pin 4 and the summit triangle | acknowledged | 2026-11-05 | v2.0 |
| deferred_items | 09/deferred-items.md: Reduced motion, full summit plaque covers the poster pins at 375 x 667 | acknowledged | 2026-11-05 | v2.0 |
| deferred_items | 12/deferred-items.md: Switch the canonical host to www.tlui.de once the domain is live | resolved | 2026-11-05 | v2.0 |
| deferred_items | 12/deferred-items.md: caniuse-lite is 7 months old in the production build | acknowledged (refreshed since: release of 2026-12-04) | 2026-11-05 | v2.0 |

Acknowledging records the item; it doesn't fix it. The phase folders named here are in `.planning/milestones/v2.1-phases/` and `.planning/milestones/v2.0-phases/`. Each v2.1 item keeps its owner and trigger in its file.

At the v2.1 close, 10 more deferred items turned out to be finished already and were marked `resolved` with their evidence, not deferred: four of Phase 13, two of Phase 14, two of Phase 16 and two of Phase 18. From the v2.0 rows, the `THREE.Clock` warning is still open, and the three poster pin cases (Phase 9) are accepted as decorative. The seven debug sessions were closed on 2026-11-06 and moved to `.planning/debug/resolved/`.

**Stale verification reports:** Phases 13 to 19 passed verification and read `stale` at the close, because later phases changed files they cover. Tim chose to proceed with an override on 2026-12-20. CI run 50615353807 on `7af0b72` stands in for a re-run.

## Session Continuity

Last session: 2026-12-30T23:47:40.491Z
Stopped at: Phase 22 complete, ready to plan Phase 23
Resume file: None

## Operator Next Steps

- Merge draft pull request #185: "Ready for review", then "Create a merge commit". This releases to production. Then `/gsd-discuss-phase 23`. The stale `gsd/phase-22-region-page-refinements` in the main checkout can be fast-forwarded to `gsd/phase-22-discuss`
- Send one real test message through the contact form now that #182 is on `main`
- On 2027-01-01 look at the first monthly Dependabot pull requests
