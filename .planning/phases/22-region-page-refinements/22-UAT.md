---
status: complete
phase: 22-region-page-refinements
source: [22-VERIFICATION.md]
started: 2026-12-30T23:31:25Z
updated: 2026-12-30T23:46:53.698Z
---

## Current Test

[testing complete]

## Tests

### 1. Layout switch with a screen reader
expected: |
  On Zermatt's region page, with a screen reader on (NVDA or VoiceOver), Enter on "Contact sheet" and then on "Sequence" is announced once each, from the count line: "7 photographs, lowest first, shown as a contact sheet", then "shown as a sequence". Nothing else is read twice.
  Next's own announcer may also read the region's name. That is an accepted limit (deferred-items.md) and no failure.
result: pass
tested_with: "Windows Narrator (his words). He was sent to the preview of pull request #185; the live site does not have the switch yet"
answer: "Tim, 2026-12-31: first \"windows narrator, hearing \"Zermatt, Switzerland\"\", then \"A\" to the question which lines were read. A stood for: both were read, the region's name and the count line, first 'shown as a contact sheet', then 'shown as a sequence'"

## Summary

total: 1
passed: 1
issues: 0
pending: 0
skipped: 0
blocked: 0

## Gaps
