---
status: complete
phase: 20-toolchain-baselines
source: [20-VERIFICATION.md]
started: 2026-12-27T03:28:43Z
updated: 2026-12-27T10:04:03Z
---

## Current Test

[testing complete]

## Tests

### 1. Confirm the four facts that rest on Tim's own action
expected: |
  (1) Tim committed the 70 new screenshot baselines as `fee6069`.
  (2) His budget reply was "A1 and B1": 1,841,772 B of client JS and a photo-page LCP of 4,600 ms.
  (3) The phase branch was pushed and #175 opened only after his "yes".
  (4) He merged #170.
result: pass

### 2. Accept the two conclusions of the verification report
expected: |
  (1) The plans' 21 "must not" rules were kept (20-VERIFICATION.md, "Judgment-tier prohibitions").
  (2) Until Phase 21 the photo-page LCP limit is checked only when someone starts the perf run by hand.
result: pass

## Summary

total: 2
passed: 2
issues: 0
pending: 0
skipped: 0
blocked: 0

## Gaps

[none]

## Reply

Both tests were asked as one question on 2026-12-27: "Do the four facts and two conclusions hold? Reply "pass", or tell me what's wrong."
Tim's whole reply was "pass".
