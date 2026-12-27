## Deferred Items

- `scripts/guards/selftest.mjs` leaves 4 temp folders behind per run
  status: open
  **What:** each run adds four `guard-selftest-*` folders to the system temp folder; 2,023 had piled up on Tim's machine by 2026-12-27. The selftest before 21-01 leaks the same four (checked), so the new cases don't add any. Some temp roots are missing from the cleanup loop at the end of the file. No effect on CI, whose runners are thrown away.
  **Found:** 21-01, Task 2. Out of that plan's scope.
