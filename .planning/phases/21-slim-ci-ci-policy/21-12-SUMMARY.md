---
phase: 21-slim-ci-ci-policy
plan: 12
subsystem: infra
tags: [dependabot, npm, github-actions, security-updates, cooldown, ci-07, d-33, d-34, d-35, d-36]
status: complete

requires:
  - phase: 21-slim-ci-ci-policy
    provides: "21-02: Dependabot cooldown 7 days, Actions cadence monthly, and Tim's literal reply"
  - phase: 21-slim-ci-ci-policy
    provides: "21-03 and 21-09: the container tag also sits in full-suite.yml"
provides:
  - "dependabot.yml: npm and GitHub Actions monthly with a 7-day cooldown"
  - "The groups production-security, development-security and github-actions"
  - "PROJECT.md row with Tim's four policy values and his reply"
affects: [21-14, phase-22, phase-23, phase-24, phase-25]

actuals:
  tokens: 22000    # chars/4; the diff is counted (5,047 chars), the files read and the command output are estimated
  basis: touched
  tasks: 1
  commits: 1       # measured before this SUMMARY's own commit
plan_head_before: d185c9e9cee89ab8e761587eb059430141abc1e7
plan_head_after: edeed658cf10350b670c6f222ecaf1bff88e73e4

tech-stack:
  added: []
  patterns: []

key-files:
  created: []
  modified:
    - .github/dependabot.yml
    - .github/copilot-instructions.md
    - .planning/PROJECT.md

key-decisions: []

requirements-completed: [CI-07]

coverage:
  - id: D1
    description: "dependabot.yml matches D-33 to D-36 with Tim's two values, and the ignore block, limit, versioning strategy, labels and assignee equal those of d5ce656"
    requirement: CI-07
    verification:
      - kind: other
        ref: "21-12-PLAN Task 1 verify 1: dependabot.yml OK, cooldown 7, Actions monthly"
        status: pass
    human_judgment: false
  - id: D2
    description: "PROJECT.md quotes Tim's reply of 2026-12-27 beside the four values"
    requirement: CI-07
    verification:
      - kind: other
        ref: "21-12-PLAN Task 1 verify 2: exit 0, lint included"
        status: pass
    human_judgment: false
  - id: D3
    description: "CI-07 and success criterion 5 fit the monthly cadence without a change"
    requirement: CI-07
    verification:
      - kind: other
        ref: "21-12-PLAN Task 1 verify 3: Actions monthly, wording that does not fit: none"
        status: pass
    human_judgment: false
  - id: D4
    description: "GitHub accepts the file, a second monthly run updates the open group pull request, and a security update gets its own pull request at once"
    requirement: CI-07
    verification: []
    human_judgment: true
    rationale: "Only GitHub can show this, after the merge. 21-14 checks that the file is accepted; the first monthly run comes on the first of the month after the merge."

duration: 4min
completed: 2026-12-27
---

# Phase 21 Plan 12: Monthly Dependabot Summary

**Dependabot now proposes npm and GitHub Actions updates once a month in groups, after a 7-day cooldown, and security updates have two groups outside the schedule. The file has only been checked locally; GitHub reads it after the merge.**

## Performance

- **Duration:** about 4 min from the first check to the commit
- **Started:** 2026-12-27T19:47:41Z
- **Completed:** 2026-12-27T19:51:11Z
- **Tasks:** 1 of 1
- **Files:** 3 changed, none new

## Accomplishments

- npm and GitHub Actions run monthly with `default-days: 7`. The two values come from 21-02, where Tim's whole reply to the five questions was "yes, all recommended" (2026-12-27).
- `production-security` and `development-security` apply to security updates only. No schedule or cooldown holds a security update back.
- `@playwright/test` is excluded from the four groups that select by dependency type. The fifth, `tailwind`, names its two packages, so Playwright can't join it either.
- `reviewers` and `include: scope` are gone. The Playwright comment names `ci.yml`, `full-suite.yml` and `visual-baselines.yml`.
- `copilot-instructions.md` describes the new rules. `PROJECT.md` has a row with the four values and his reply, and the older Dependabot row says what was built and that it isn't proven yet.

## Task Commits

1. **Task 1: Dependabot once a month, in groups, and Tim's rules on record** - `edeed65` (chore)

## Verification Results

| Check | Result |
|-------|--------|
| Precondition | both lines found: `Dependabot cooldown: 7 days`, `Actions cadence: monthly` |
| Verify 1, the file against D-33 to D-36 | `dependabot.yml OK, cooldown 7, Actions monthly`, exit 0 |
| Verify 2, his reply in `PROJECT.md`, then `npm run lint` | exit 0, selftest 441/441 |
| Verify 3, CI-07 and criterion 5 | `Actions monthly, wording that does not fit: none`, exit 0 |
| Each group and each kept `ignore` entry has a comment with its reason | yes, read by eye. `next`, `react` and `react-dom` share one, as before |
| The commit holds exactly the three files | yes, and it deletes none |
| `STATE.md`, `ROADMAP.md`, `REQUIREMENTS.md`, `.github/workflows` | no change since `d185c9e` |

Verify 2 ran twice, the second time after a comment in `dependabot.yml` was reworded and right before the commit.

## Decisions Made

None beyond the plan.

## Deviations from Plan

None - plan executed exactly as written. With monthly Actions updates, `REQUIREMENTS.md` and `ROADMAP.md` stay as they are.

## Issues Encountered

None.

## User Setup Required

None.

## Next Phase Readiness

- **21-14** checks after the merge that GitHub accepts the file. The repository setting "Dependabot security updates" is what makes security updates come at once, so it has to be on. It wasn't looked at here.
- The first monthly pull requests come on the first of the month after the merge. Until the merge, the weekly schedule on `main` goes on.
- Changed groups can make Dependabot close and reopen its open pull requests (research Pitfall 20).
- Accepted limit from the plan: a security update of `tailwindcss` or `@tailwindcss/postcss` alone splits the pair. The build in CI shows it, and the fix is one pull request by hand.
- The line in `copilot-instructions.md` about ignored majors names only Next.js and React, while the file also ignores ESLint, `@eslint/js` and TypeScript majors. It was incomplete before this plan and was left alone.
- `requirements-completed` copies the plan's field. CI-07 is proven only on GitHub, and `REQUIREMENTS.md` is untouched.

## Self-Check: PASSED

- The three files exist, and `edeed65` is an ancestor of `HEAD`.
- Known stubs: none.
