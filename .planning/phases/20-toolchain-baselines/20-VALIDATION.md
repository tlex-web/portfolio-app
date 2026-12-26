---
phase: "20"
slug: "toolchain-baselines"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-26"
---

# Phase 20 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution. Seeded from `20-RESEARCH.md` § "Validation Architecture"; the per-task map is filled by requirement until plans assign task ids.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Jest 30.5.x (jsdom via next/jest), Playwright 1.66.1 (chromium, firefox, webkit, visual-dark, visual-light, perf), guard selftest (`node scripts/guards/selftest.mjs`) |
| **Config file** | `jest.config.js`, `playwright.config.ts`, `scripts/guards/selftest.mjs` |
| **Quick run command** | `npm run lint && npm run type-check` (lint runs guard:parity, guard:ci, guard:selftest and guard:tests:scan) |
| **Full suite command** | A push to a `ci/20-*` branch: CI runs the three-engine E2E with `--fail-on-flaky-tests`, Visual Regression, build, unit tests and the ratchet. Needs Tim's push approval first (20-CONTEXT D-34) |
| **Estimated runtime** | Quick run about 120 s locally; full CI about 21 minutes wall time |

---

## Sampling Rate

- **After every task commit:** Run `npm run lint && npm run type-check`, plus `npx jest <touched test>` where a test file changed
- **After every plan wave:** A `ci/20-*` push, then the `CI OK` conclusion and `node scripts/ci/check-visual-run.mjs --sha <sha>`
- **Before `/gsd-verify-work`:** Full CI green on the final SHA (recorded per D-35), both declared perf dispatches green, the re-baseline resolved
- **Max feedback latency:** 120 seconds locally; CI feedback is per wave

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| TBD | TBD | TBD | DEPS-07 | — | N/A | git | `git merge-base --is-ancestor origin/main HEAD && test -z "$(git log HEAD..origin/main --oneline)"` | ✅ | ⬜ pending |
| TBD | TBD | TBD | DEPS-07 | T-20 supply chain | Lockfile-exact install; pins hold | guard | `npm ci && npm ls --depth=0 && npm run guard:parity` | ✅ | ⬜ pending |
| TBD | TBD | TBD | DEPS-07 | — | N/A | CI | `node scripts/ci/check-visual-run.mjs --sha <merge sha>` and `gh run view <id> --json conclusion` (`CI OK` success) | ✅ | ⬜ pending |
| TBD | TBD | TBD | DEPS-08 | T-20 supply chain | Container tag equals lockfile version | guard | `npm run guard:parity` and `git grep -c "playwright:v1.66.1-noble" -- .github/workflows` totals 4 | ✅ | ⬜ pending |
| TBD | TBD | TBD | DEPS-08 | — | N/A | git | `git diff --stat <merge sha>..<bump sha> -- . ':!.planning'` lists only package.json, package-lock.json, ci.yml, visual-baselines.yml | ✅ | ⬜ pending |
| TBD | TBD | TBD | DEPS-08 | T-20 artifacts | Downloaded artifacts read as data only | dispatch (declared) | `gh workflow run visual-baselines.yml --ref ci/20-… -f suite=visual -f update_mode=changed`, then blob-hash compare | ✅ | ⬜ pending |
| TBD | TBD | TBD | DEPS-08 | — | N/A | e2e list + CI | `npx playwright test --list --project=firefox` grows by 5; `git grep -c firefox-43967 -- e2e playwright.config.ts` is 0; CI Firefox stats 712 total, 0 unexpected, 0 flaky | ✅ | ⬜ pending |
| TBD | TBD | TBD | DEPS-09 | T-20 supply chain | No production package moves | audit | `npm audit --json` total 0, or each remaining id in 20-ADVISORIES.md; `npm audit --omit=dev` total 0 | ❌ W0 | ⬜ pending |
| TBD | TBD | TBD | DEPS-09 | T-20 supply chain | Production tree identical | npm | `npm ls --omit=dev --all` before and after, `diff` empty | ✅ | ⬜ pending |
| TBD | TBD | TBD | DEPS-09 | — | N/A | unit | `npm test -- --coverage --json --outputFile=jest-results.json && npm run guard:tests`; coverage file count unchanged | ✅ | ⬜ pending |
| TBD | TBD | TBD | PERF-03 | — | N/A | selftest | `npm run guard:selftest` with client-JS cases: under, exactly at cap, 1 B over, missing directory, and `--report-only` over the cap (exit 0, D-36) | ❌ W0 | ⬜ pending |
| TBD | TBD | TBD | PERF-03 | — | N/A | CI | The step in the `build` job prints the sum line and runs without `--report-only` (D-36); over-cap behaviour proven by the selftest | ❌ W0 | ⬜ pending |
| TBD | TBD | TBD | PERF-04 | — | N/A | dispatch (declared, ×2) | `gh workflow run visual-baselines.yml --ref ci/20-… -f suite=perf`; log line and `photo-baseline` artifact; second run green with the committed budget | ❌ W0 | ⬜ pending |
| TBD | TBD | TBD | PERF-04 | — | N/A | e2e list | `npx playwright test --project=perf --list` and `npm run type-check` | ✅ | ⬜ pending |
| TBD | TBD | TBD | SEO-05 | — | N/A | unit | `npx jest lib/__tests__/metadata.test.ts` | ✅ | ⬜ pending |
| TBD | TBD | TBD | SEO-05 | — | N/A | e2e | `npx playwright test e2e/seo.spec.ts --project=chromium` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `scripts/ci/check-client-js.mjs` (name per plan), its budget JSON and an npm script
- [ ] `scripts/guards/__selftest__/client-js/*` fixtures and cases in `scripts/guards/selftest.mjs`
- [ ] `e2e/perf/photo-baseline.json` (after Tim sets the budget) and the gate block in `e2e/perf/photo-baseline.spec.ts`
- [ ] `.planning/phases/20-toolchain-baselines/20-ADVISORIES.md`

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| `THREE.Clock` warning present or gone, recorded with the upstream link | CLEAN-05 | The outcome is a record, not a gate; the suite collects console errors only | Scratch Playwright capture of console warnings on Home's 3D path in a production build; paste the output and R3F status into the SUMMARY |
| Real-Safari Tab check run or retired | CLEAN-06 | Tim's decision and reason (requirement wording) | Checkpoint: Tim replies; then `gsd-tools windows waive 3 "<reason>"` or `windows fixed 3`; WINDOWS.md row 3 closed |
| Re-baseline exceptions, PNG commits | DEPS-08 | Only Tim approves exceptions and commits PNGs | Per-slug exception packet; Tim's reply and commit |
| Client-JS base, cap, allowance; LCP budget; meta wording | PERF-03, PERF-04, SEO-05 | Values and words are Tim's | Checkpoints with the measured figures and the recommended defaults from 20-CONTEXT |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 120s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
