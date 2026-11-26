---
status: testing
phase: 18-immersive-survey-layout
source: [18-VERIFICATION.md]
started: 2026-11-26T20:26:32Z
updated: 2026-11-26T20:26:32Z
---

## Current Test

number: 1
name: Press Share on a real phone (iOS Safari and Android Chrome), on a photo page and on a region page
expected: |
  The OS share sheet opens with the canonical URL and the title; cancelling the sheet leaves the button and shows no failure line; on a desktop without navigator.share the button reads Copy link and the clipboard receives the canonical URL
awaiting: user response

## Tests

### 1. Press Share on a real phone (iOS Safari and Android Chrome), on a photo page and on a region page
expected: The OS share sheet opens with the canonical URL and the title; cancelling the sheet leaves the button and shows no failure line; on a desktop without navigator.share the button reads Copy link and the clipboard receives the canonical URL
result: [pending]

### 2. Record the CI result of the review-fix tip 3ffd31c (branch ci/18-review-fixes) before merging
expected: Every CI job green, including Visual Regression and E2E on chromium, firefox and webkit
result: [pending]

## Summary

total: 2
passed: 0
issues: 0
pending: 2
skipped: 0
blocked: 0

## Gaps
