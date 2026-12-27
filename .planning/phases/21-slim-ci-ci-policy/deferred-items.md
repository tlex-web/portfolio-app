## Deferred Items

- `scripts/guards/selftest.mjs` leaves 4 temp folders behind per run
  status: open
  **What:** each run adds four `guard-selftest-*` folders to the system temp folder; 2,023 had piled up on Tim's machine by 2026-12-27. The selftest before 21-01 leaks the same four (checked), so the new cases don't add any. Some temp roots are missing from the cleanup loop at the end of the file. No effect on CI, whose runners are thrown away.
  **Found:** 21-01, Task 2. Out of that plan's scope.

- A unit test reads a file under `.planning/` (21-REVIEW IN-04)
  status: open
  **What:** `data/__tests__/overview.test.ts` reads `.planning/milestones/v2.1-phases/16-new-regions-alps-overview-data/16-OVERVIEW-SPIKE.md`. A docs-only pull request that moves that file or changes its two licence sentences skips the unit tests and can merge green, but its push to `main` runs them. So `main` turns red and the release waits. The fix is to copy the two licence sentences to a fixture outside `.planning/`.
  **Found:** the review of Phase 21. It predates the phase. Until it is fixed, leave that file where it is.
