# Phase 19.1 deferred items

## Deferred Items

- Some failures of check-ci-gate.mjs still have no selftest case (19.1 WR-05)
  status: acknowledged
  **Recorded by:** 19.1. **Owner:** Tim. **Trigger (Claude's proposal):** the next change to `scripts/guards/check-ci-gate.mjs`.
  **Found by:** the code review of Phase 19.1 (19.1-REVIEW.md, WR-05). Older than the phase.
  **What:** each of these checks can be deleted and the selftest stays green: a job name that only contains `CI OK`; no job with the id `ci-ok`; `ci-ok.needs` listing an unknown job; more than one `IN(...)` call in `ci-ok.jq`; `ci.yml` without jobs or without `on:`; a workflow file that cannot be read; the word boundaries of rule 11. The two parts that guard the required check directly, a second `CI OK` in `ci.yml` and `ci-ok` without an `if:`, got cases in a7c3487.
