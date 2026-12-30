---
status: complete
phase: 21-slim-ci-ci-policy
source: [21-VERIFICATION.md]
started: 2026-12-28T00:29:18Z
updated: 2026-12-28T01:00:50.595Z
---

## Current Test

[testing complete]

## Tests

### 1. Look at the Dependabot page
expected: |
  On GitHub under Insights, Dependency graph, Dependabot, npm and GitHub Actions are both listed as monthly, and neither shows an error.
result: pass

### 2. The monthly Dependabot pull requests
expected: |
  From 2027-01-01 there is one pull request per group of dependabot.yml, and Playwright comes alone. The next monthly run updates an open group pull request and opens no second one.
  Tim can also accept this now as GitHub's own behaviour.
result: pass

### 3. A security update while a monthly pull request is open
expected: |
  The security update gets its own pull request at once.
  Tim can also accept this now as GitHub's own behaviour, because it needs a real advisory.
result: pass

### 4. Confirm the facts that rest on Tim's own action
expected: |
  (1) The replies quoted in 21-02-SUMMARY.md and 21-MAIN-RECORD.md are his.
  (2) He merged #178, #180, #181 and #179.
  (3) Nothing on main was re-run, started or deleted without his yes.
  (4) The plans' 28 "must not" rules were kept (21-VERIFICATION.md, "Judgment-tier prohibitions").
result: pass

## Summary

total: 4
passed: 4
issues: 0
pending: 0
skipped: 0
blocked: 0

## Gaps

[none]

## Reply

The four checks were asked as one question on 2026-12-28: "Do all four checks pass? Reply "pass", or tell me which one is wrong."
Tim's whole reply was "pass, all four checks hold".

For checks 2 and 3 the question asked Tim to accept now what Dependabot will do. Nobody has seen either happen yet: the first monthly pull requests are due on 2027-01-01.
