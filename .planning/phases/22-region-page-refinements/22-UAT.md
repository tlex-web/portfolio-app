---
status: testing
phase: 22-region-page-refinements
source: [22-VERIFICATION.md]
started: 2026-12-30T23:31:25Z
updated: 2026-12-30T23:31:25Z
---

## Current Test

number: 1
name: Layout switch with a screen reader
expected: |
  On Zermatt's region page, with a screen reader on (NVDA or VoiceOver), Enter on "Contact sheet" and then on "Sequence" is announced once each, from the count line: "7 photographs, lowest first, shown as a contact sheet", then "shown as a sequence". Nothing else is read twice.
awaiting: user response

## Tests

### 1. Layout switch with a screen reader
expected: |
  On Zermatt's region page, with a screen reader on (NVDA or VoiceOver), Enter on "Contact sheet" and then on "Sequence" is announced once each, from the count line: "7 photographs, lowest first, shown as a contact sheet", then "shown as a sequence". Nothing else is read twice.
  Next's own announcer may also read the region's name. That is an accepted limit (deferred-items.md) and no failure.
result: [pending]

## Summary

total: 1
passed: 0
issues: 0
pending: 1
skipped: 0
blocked: 0

## Gaps
