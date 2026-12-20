---
gsd_state_version: "1.0"
milestone: v2.1
milestone_name: Survey Expansion
status: Awaiting next milestone
stopped_at: Milestone v2.1 archived
last_updated: "2026-12-20T14:30:00.000Z"
last_activity: 2026-12-20
last_activity_desc: Milestone v2.1 completed and archived
state_head: eea1dfc50d45c101d01f5c9f59f376b80fe81bec
progress:
  total_phases: 8
  completed_phases: 8
  total_plans: 119
  completed_plans: 119
  percent: 100
current_phase: "19.1"
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-12-20)

**Core value:** A portfolio that is visually memorable and distinctive (not another generic Tailwind site) while being stable and well-maintained under the hood.
**Current focus:** Planning the next milestone

## Current Position

Phase: none. v2.1 is archived, and the next milestone starts at Phase 20.
Plan: —
Status: Awaiting next milestone
Last activity: 2026-12-20 — Milestone v2.1 completed and archived

Progress: [██████████] 100% of v2.1

## Performance Metrics

**v2.1:** 119 plans in 8 phases, about 61 hours of plan execution, 32 of them in Phase 18. The per-plan table is in `.planning/milestones/v2.1-STATE.md`.
**v2.0:** 128 plans in 6 phases, about 70 hours. The per-plan table is in `.planning/milestones/v2.0-STATE.md`.

## Accumulated Context

### Decisions

Key decisions are in the PROJECT.md Key Decisions table. The full per-plan logs are in `.planning/milestones/v2.1-STATE.md` and `.planning/milestones/v2.0-STATE.md`.

### Pending Todos

- [2026-12-19] [ui] Keep the drone loop's Pause button on the first screen on low windows — [todo file](todos/pending/2026-12-19-keep-the-drone-loop-s-pause-button-on-the-first-screen-on-lo.md)

### Blockers/Concerns

None blocks the next milestone. Carried from v2.1:

- [Phase 19] Client JS is 9 B under the phase cap (1,832,008 of 1,832,017 B), so the next phase that adds client code needs a new base and cap.
- [Phase 19] Redo the drone-loop transfer projection from 2027-01-19, 30 days after the region pages went live. Today it rests on 0 recorded `/photos` views, so only the figure of 14,925 plays to 50 GB is meaningful. Also open: whether Vercel Analytics records `/photos` visits at all, and whether Firefox asks for the film again on each pass (`19-TRANSFER.md`).
- [Phase 13] Dependabot PR #165 (Playwright 1.66) is red until the container tag moves with it. Check there whether its Firefox fixes microsoft/playwright#43967, so that the `@firefox-43967` tags can go.
- [Phase 16] WR-05's BEV scale assertion has not run against a live tile yet; it runs on the next `terrain:fetch:bev`.
- [Milestone] No commit on `main` has had a failed `CI OK` since the production gate exists, so a red one being held back has not been observed. A pending one was held for 22 minutes on 2026-12-20.

### Quick Tasks Completed

| # | Description | Date | Commit | Directory |
|---|-------------|------|--------|-----------|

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

Last session: 2026-12-20
Stopped at: Milestone v2.1 archived
Resume file: None

## Operator Next Steps

- Start the next milestone with /gsd-new-milestone
