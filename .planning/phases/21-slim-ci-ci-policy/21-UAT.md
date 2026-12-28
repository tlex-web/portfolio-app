---
status: testing
phase: 21-slim-ci-ci-policy
source: [21-VERIFICATION.md]
started: 2026-12-28T00:29:18Z
updated: 2026-12-28T00:29:18Z
---

## Current Test

number: 1
name: Look at the Dependabot page
expected: |
  On GitHub under Insights, Dependency graph, Dependabot, npm and GitHub Actions are both listed as monthly, and neither shows an error.
awaiting: user response

## Tests

### 1. Look at the Dependabot page
expected: |
  On GitHub under Insights, Dependency graph, Dependabot, npm and GitHub Actions are both listed as monthly, and neither shows an error.
result: [pending]

### 2. The monthly Dependabot pull requests
expected: |
  From 2027-01-01 there is one pull request per group of dependabot.yml, and Playwright comes alone. The next monthly run updates an open group pull request and opens no second one.
  Tim can also accept this now as GitHub's own behaviour.
result: [pending]

### 3. A security update while a monthly pull request is open
expected: |
  The security update gets its own pull request at once.
  Tim can also accept this now as GitHub's own behaviour, because it needs a real advisory.
result: [pending]

### 4. Confirm the facts that rest on Tim's own action
expected: |
  (1) The replies quoted in 21-02-SUMMARY.md and 21-MAIN-RECORD.md are his.
  (2) He merged #178, #180, #181 and #179.
  (3) Nothing on main was re-run, started or deleted without his yes.
  (4) The plans' 28 "must not" rules were kept (21-VERIFICATION.md, "Judgment-tier prohibitions").
result: [pending]

## Summary

total: 4
passed: 0
issues: 0
pending: 4
skipped: 0
blocked: 0

## Gaps
