---
phase: "21"
slug: "slim-ci-ci-policy"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-27"
---

# Phase 21 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution. Seeded from `21-RESEARCH.md` § "Validation Architecture". The per-task map is filled once the plans exist.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Jest 30.5.x (jsdom via next/jest), Playwright 1.66.1, guard selftest (`node scripts/guards/selftest.mjs`, 304 cases on 2026-12-27) |
| **Config file** | `jest.config.js`, `playwright.config.ts`, `scripts/guards/selftest.mjs` |
| **Quick run command** | `npm run guard:ci && npm run guard:parity && npm run guard:selftest` |
| **Full suite command** | `npm run lint && npm run type-check && npm test` locally; the proof is a `CI` run on a `ci/21-*` push and the push-triggered "Full suite" proof (D-46), both only with Tim's OK |
| **Estimated runtime** | Quick run about 60 to 90 s; full local run about 4 minutes |

---

## Sampling Rate

- **After every task commit:** the quick run, plus the touched Jest file or spec
- **After every plan wave:** the full local run, plus a `ci/21-*` push where the plan asks for one
- **Before `/gsd-verify-work`:** three timed green runs on the pull request, the full-suite proof run, then the observations on `main`
- **Max feedback latency:** 90 seconds locally; CI feedback is per wave

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| (filled from the plans) | | | | | | | | | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `scripts/guards/selftest.mjs`: a helper that edits the fixture's `ci-ok.jq` (GUARD-12)
- [ ] `scripts/guards/lib/workflow-shell.mjs`: the stub `gh` answers the pull request call, and the variables it clears include `PR` (D-25)
- [ ] `scripts/guards/__selftest__/test-count/`: listings with `every-test` and `smoke`, an orphan test, and smoke lists that are good, empty and unreadable (D-06, D-07)
- [ ] `scripts/guards/__selftest__/visual-run/`: runs with `path`, and a run whose visual job was skipped (D-20)
- [ ] Audit fixtures from the captured npm shapes, and an npm stub that fails once (D-31)
- [ ] A pure gate function for the photo LCP with its Jest test (D-37)

No framework install is needed.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Vercel holds production until the merge commit's own `CI OK`, then promotes it | CI-02 | Happens once, on the merge into `main`, in Vercel | Watch the deployment of the merge commit; record the times of the hold, of `CI OK` and of the promotion |
| First hand-started "Full suite (all)" run on `main` is green | CI-04 | `workflow_dispatch` needs the file on the default branch | Start it after the merge; record run id and SHA |
| `dependabot.yml` is accepted by GitHub | CI-07 | There is no local validator | After the merge: repository Insights, Dependency graph, Dependabot; no error is shown for either ecosystem |
| No CodeQL alert is open | CLEAN-02 | Alerts close only on `main` | `gh api 'repos/{owner}/{repo}/code-scanning/alerts?state=open'` returns an empty list after the merge |
| `ci/*` branches are deleted | CI-08 | Needs Tim's OK at that time | The checks of D-44, then the deletion |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 90s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
