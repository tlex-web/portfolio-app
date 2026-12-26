# Phase 20: Toolchain & Baselines - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-26
**Phase:** 20-toolchain-baselines
**Mode:** `--auto`. No question was put to Tim. Every "Selected" mark below is Claude's pick of the recommended option, logged as `[auto] ... (recommended default)`.
**Areas discussed:** Merge route and order; Playwright 1.66 and re-baseline; Dev-only advisories; Client-JS check; Photo-page LCP budget; Meta description; THREE.Clock; Real-Safari Tab check; Codebase maps; Process

`[--auto] Selected all gray areas: Merge route and order, Playwright 1.66 and re-baseline, Dev-only advisories, Client-JS check, Photo-page LCP budget, Meta description, THREE.Clock, Real-Safari Tab check, Codebase maps, Process.`

Todo cross-reference: one match, "Keep the drone loop's Pause button on the first screen on low windows" (score 0.9). It was not folded even though it is above the 0.4 auto threshold, because it has `resolves_phase: 22` and the roadmap places VIDEO-04 in Phase 22 by Tim's decision.

---

## Merge route and order

[auto] Merge route — Q: "How do `main`'s updates since `d01bdcb` enter the line?" → Selected: "Merge commit of origin/main" (recommended default)

| Option | Description | Selected |
|--------|-------------|----------|
| Merge commit of `origin/main` into the phase branch | Keeps cited SHAs; Pitfall 6 | ✓ |
| Rebase the line onto `main` | Rewrites SHAs that planning docs cite | |
| Cherry-pick the Dependabot commits | Loses merge ancestry; later package-file conflicts | |

[auto] Order — Q: "In which order do the changes land?" → Selected: "Everything that moves chunks or pixels first, measurements last" (recommended default)

| Option | Description | Selected |
|--------|-------------|----------|
| Merge → bump and re-baseline → Firefox tags → advisories → THREE.Clock → meta → measure | Base and LCP describe the final code; re-baseline sees only the bump | ✓ |
| Measure first, then upgrade | Base would be stale at once (Pitfall 19) | |

[auto] Merge not zero-diff — Q: "What if the merge alone changes pixels?" → Selected: "Stop and ask Tim; its own cause and PNG set" (recommended default)

**Notes:** motion 15 is a major version. `@types/three` 0.187.0 on `main` conflicts with v2.1's exact 0.183.1 pin; type-check decides.

---

## Playwright 1.66 and re-baseline

[auto] Version — Q: "Which Playwright?" → Selected: "Newest 1.66.x at execution (1.66.1 today)" (recommended default)

| Option | Description | Selected |
|--------|-------------|----------|
| Newest 1.66.x patch | Requirement says 1.66.x; 1.66.1 out 2026-12-17 | ✓ |
| 1.66.0 | What #165 proposed; #165 is closed | |
| 1.67 if released | Beyond the requirement | |

[auto] Dependabot #173 — Q: "What happens to the open Playwright pull request?" → Selected: "Leave it; Dependabot closes it after the merge; Tim closes it if not" (recommended default)

| Option | Description | Selected |
|--------|-------------|----------|
| Leave #173; Dependabot closes it once `main` has 1.66.x | No outward action by Claude | ✓ |
| Push the tag commit onto #173 and merge it into `main` | Bypasses "Upgrade first" on the line; a second route to `main` before #170 | |
| Claude comments and closes #173 now | Outward action that needs Tim's OK | |

[auto] Re-baseline — Q: "How is 1.66 re-baselined?" → Selected: "One declared visual dispatch on the bump commit; zero diff or per-slug exceptions for Tim" (recommended default; follows the zero-diff policy carried from Phase 7)

[auto] `@firefox-43967` — Q: "How do the five tags come off?" → Selected: "Per test, own commit after the bump, proven by a CI Firefox run" (recommended default)

| Option | Description | Selected |
|--------|-------------|----------|
| Per test; keep a tag only where Firefox still fails, with a reason | Matches the requirement's "or kept with a recorded reason" | ✓ |
| All or nothing | One failure would keep four passing tests off Firefox | |
| Wait for a full-suite run in Phase 21 | The full CI already has Firefox now | |

[auto] HOME-08 version fields — Q: "What about the 1.64 text in `home-baseline.json`?" → Selected: "Limits unchanged; no text edit that implies a 1.66 measurement" (recommended default)

---

## Dev-only advisories

[auto] Scope — Q: "Which advisories count?" → Selected: "All dev-only, any severity, read after the merge" (recommended default)

| Option | Description | Selected |
|--------|-------------|----------|
| All dev-only, including low | Criterion 3: none left that has a fix | ✓ |
| Moderate and above only | Today's warning threshold; leaves fixable lows | |

[auto] Mechanism — Q: "How are they fixed?" → Selected: "In-range update, then scoped override, then a major only if everything stays green" (recommended default)

| Option | Description | Selected |
|--------|-------------|----------|
| Update → scoped override → guarded major | The 12-06 fflate pattern; production tree unchanged | ✓ |
| Global overrides | Can move production packages | |
| `npm audit fix --force` | Unreviewed majors | |

[auto] Leftovers — Q: "Where are unfixable ones recorded?" → Selected: "One phase file with reasons and triggers, pointed to from STATE.md for Phase 21" (recommended default)

---

## Client-JS check

[auto] Measure — Q: "What does the script sum?" → Selected: "Raw bytes of `.next/static/chunks/**/*.js`, as in v2.1, plus a breakdown" (recommended default)

| Option | Description | Selected |
|--------|-------------|----------|
| Raw chunk sum, as Phases 15 to 19 | Continuity with every v2.1 figure | ✓ |
| Gzip or brotli transfer | Matches HOME-08's metric, breaks continuity | |
| Per-route first-load JS from the build output | Fragile across Next versions | |

[auto] Storage — Q: "Where do the base, cap and allowances live?" → Selected: "Committed JSON read by a committed script; cap = base + allowances" (recommended default)

[auto] Where it runs — Q: "Which CI job runs it?" → Selected: "A step in the existing `build` job" (recommended default)

| Option | Description | Selected |
|--------|-------------|----------|
| Step in `build` | Fails `CI OK` with no new job id; no guard or selftest churn | ✓ |
| New `client-js` job | Touches `ci-ok.jq`, the guard and the selftest, which Phase 21 redoes | |
| Inside `npm run lint` | Lint does not build | |

[auto] Authority — Q: "Which platform's figure counts?" → Selected: "Linux CI; local Windows information only" (recommended default)

[auto] Allowance — Q: "How is the per-feature allowance shaped?" → Selected: "Each feature phase adds its own line in its first plan, in a commit with no feature code; recommend 4,096 B per phase; Tim sets the values" (recommended default)

| Option | Description | Selected |
|--------|-------------|----------|
| Per-phase lines added at each phase start | A cap raise never shares a commit with the feature (Pitfall 19) | ✓ |
| One milestone-wide allowance now | Lets one phase spend another's room | |
| No allowance; re-base each time | Re-basing would hide growth | |

[auto] Dependency drift — Q: "What if a dependency update crosses the cap?" → Selected: "A base-reset commit touching only the budget file, with Tim's OK" (recommended default)

---

## Photo-page LCP budget

[auto] Page — Q: "Which photo page gets the budget?" → Selected: "The film-scan photo the perf spec already measures (4,128 ms)" (recommended default)

| Option | Description | Selected |
|--------|-------------|----------|
| The film-scan photo page | Already measured; the 4,128 ms figure | ✓ |
| The slowest photo page after a sweep | Extra run; no evidence it differs | |
| Every photo page | Eleven pages × five runs | |

[auto] Enforcement — Q: "Where is it enforced in Phase 20?" → Selected: "Gate in `photo-baseline.spec.ts`, on-demand perf profile; Phase 21 moves it to the full suite" (recommended default)

| Option | Description | Selected |
|--------|-------------|----------|
| Gate in the existing spec, read from a committed JSON | HOME-08 pattern | ✓ |
| A new spec | Duplicates the measuring code | |
| Per pull request | Container noise (Pitfall 25) | |

[auto] Value — Q: "What budget to recommend?" → Selected: "Median + 10 %, rounded up to 100 ms; Tim sets it" (recommended default)

| Option | Description | Selected |
|--------|-------------|----------|
| Median + 10 %, up to the next 100 ms | Headroom over run-to-run noise | ✓ |
| Median + 5 % | Tighter | |
| Median rounded up to 100 ms | Tightest; like Zermatt's 1,300 vs 1,284 | |

---

## Meta description

[auto] Approach — Q: "How should the new description read?" → Selected: "One shared string, 'across the Alps', no region list; Tim approves the words" (recommended default)

| Option | Description | Selected |
|--------|-------------|----------|
| One durable string, no region names | Does not age as regions are added; keeps one source | ✓ |
| Name the three regions | Ages with each new region | |
| Separate Home text naming the Matterhorn ascent | Splits the single source; changes the seo spec's check | |

Draft: "Tim Lui is a developer and photographer. Landscape photographs from across the Alps and software projects."

[auto] Pin — Q: "How is the wording protected?" → Selected: "A Jest test pins the approved string" (recommended default)

[auto] OG alt — Q: "Does the OG image alt change too?" → Selected: "Only if it describes the site, not the picture" (recommended default)

---

## THREE.Clock

[auto] Re-check — Q: "How is CLEAN-05 settled?" → Selected: "Observe after the upgrades; take an R3F release only if zero-diff and green; else keep with a reason" (recommended default)

| Option | Description | Selected |
|--------|-------------|----------|
| Observe, upgrade only under full proof, else record | Upstream signal kept | ✓ |
| Filter the warning | Hides the upstream signal | |
| Patch R3F | Maintenance burden | |

---

## Real-Safari Tab check

[auto] Run or retire — Q: "What should be recommended to Tim?" → Selected: "Retire, with a drafted reason and the Safari-preference caveat; Tim decides" (recommended default; the requirement makes the call Tim's)

| Option | Description | Selected |
|--------|-------------|----------|
| Retire with Tim's reason | Linux WebKit in CI runs the Tab leg since 12-23 | ✓ |
| Tim runs it on macOS Safari or an iPad with a keyboard | Checks the "Press Tab to highlight each item" behaviour CI cannot | |

---

## Codebase maps

[auto] Housekeeping — Q: "Refresh or label the stale maps?" → Selected: "Label the five February maps historical; offer a full refresh before Phase 22" (recommended default)

| Option | Description | Selected |
|--------|-------------|----------|
| Label five maps historical | Cheap; removes the misleading signal now | ✓ |
| Re-run `/gsd-map-codebase` | Four mapper agents; best for Phases 22 to 25 | |
| Delete them | Loses useful history | |

---

## Process

[auto] Branch — Q: "Where does the work live?" → Selected: "`gsd/phase-20-toolchain-baselines`, local, cut from the milestone tip" (recommended default)

[auto] CI pushes — Q: "Which push approval to ask Tim for?" → Selected: "Offer 'ci/20-* plus declared dispatches'; no push until he replies" (recommended default; nothing is approved yet)

## Follow-up decisions after research (2026-12-26)

Research left two open questions without a matching decision. Claude asked: "Do you want me to record both recommendations as your decisions in `20-CONTEXT.md` (changing D-13 to the range-keyed form and adding one for `--report-only`), so the plan run doesn't stop on them?"

**User's choice:** "yes"

| Question | Decision | Recorded as |
|----------|----------|-------------|
| Override form | Range-keyed, as `package.json` already does | D-13 step 2 |
| First client-JS measurement | A `--report-only` flag, used once, never in the shipped CI step | D-36 |

---

## Answers during planning (2026-12-26)

Claude showed an outline of the phase with open questions. Tim replied "start", which approved the outline and answered none of them. Claude then asked four numbered questions.

**User's choice:** "yes to all"

| Question | Recorded as |
|----------|-------------|
| Push new `ci/20-*` branches and run the three planned dispatches (one visual, two perf); no force pushes, phase-branch or `main` pushes, or PNG commits | D-34 |
| The description, right as written | D-27 |
| Retire the Safari Tab check, and with what reason (no reason given) | D-31 |
| 4,096 B of client JS per feature phase | D-20 |

Claude then showed a drafted Safari reason and asked: "May I record that as your reason for retiring the Safari Tab check?"

**User's choice:** "yes" (the text is in D-31)

---

## Claude's Discretion

- Script, budget-file and npm-script names and paths; the breakdown format
- How the HOME-08 version fields are labelled
- Whether a test asserts `THREE.Clock` stays gone
- The advisory file's name
- The plan split and waves within the fixed order

## Deferred Ideas

- Committed region-page LCP gates (Zermatt ≤ 1,300 ms; Saalfelden poster ≤ cover): Phase 22
- A full `/gsd-map-codebase` refresh before Phase 22
- The production audit gate: Phase 21 (CI-06)
