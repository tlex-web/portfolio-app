# Phase 13 deferred items

Out-of-scope findings logged during plan execution (scope boundary: not caused by the plan's own changes).

## Deferred Items

- scripts/README.md says the contrast guard measures 36 pairs; it measures 47
  status: resolved
  **Closed by:** 15-12, commit 796feff (2026-11-14). `scripts/README.md` says 47 pairs and `check-contrast.mjs` prints `contrast: OK (47 pairs)`; rechecked at the v2.1 close, 2026-12-20.
  **Earlier status:** handed over (13-22) to Phase 15, ROADMAP.md `**Scope notes**` (fix when the served-asset guard rules are documented in `scripts/README.md`)
  **Found by:** 13-13 (while editing the same paragraph for 07 WR-01)
  **What:** `scripts/README.md:78` still lists 36 pairs (28 UI-SPEC + 4 accent-strong + 4 gallery). Phase 11 added the `ink-inverse`/`ink` toggle pair and the 10 trail pairs, so `check-contrast.mjs` prints `contrast: OK (47 pairs)`. Pre-existing doc drift, not caused by 13-13, so left as is.

- npm audit reports 25 dev-only advisories (3 low, 22 moderate) that the Security Audit job only warns about
  status: acknowledged
  **Recorded by:** 13-22. **Owner:** Tim decides both questions (fix the dev advisories or not; should the audit step fail `CI OK`). **Trigger:** the next dependency review, or any Dependabot security PR that touches these packages. Until then the step stays warn-only, as on `main`.
  **Found by:** 13-15 (PR #143, CI run 43430095783, head 90758db)
  **What:** The Security Audit job concluded success. Its `npm audit --audit-level=moderate` step exited 1 under `continue-on-error: true`, and the next step printed `::warning::Security vulnerabilities found`. The log names, among others, deepmerge GHSA-gcqx-w48m-w2h4 and glob GHSA-3g3m-2fjr-6pw4, both moderate. Locally, `npm audit --omit=dev` finds 0 vulnerabilities, so production dependencies are clean. `main` has the same warn-only step (ci.yml line 243 on origin/main). This is pre-existing and not caused by 13-15. Two decisions for a later plan: whether to fix the dev advisories, and whether the audit step should fail CI OK.
  **Also (19.1 IN-03, added 2026-12-20):** the step is green when the audit call itself fails. With an error body, `jq` returns `null`, the test prints `integer expected`, and the step exits 0 without a `::warning::`. Read the counts with `jq -e` first, and warn or fail when that does not work.

- The production limit probe does not print which request got the 429 or its Retry-After value
  status: acknowledged
  **Recorded by:** 13-22. **Owner:** the next plan that runs or edits the limit probe (`PROD_FORM_LIMIT=1 npm run test:prod-form`, e.g. a GUARD-09 re-check after a limiter or Upstash change). **Trigger:** before that run, add the probe index and the Retry-After value to the output as suggested below. Test-only; no phase owns it.
  **Found by:** 13-17 (Tim's run of `PROD_FORM_LIMIT=1 npm run test:prod-form`, 2026-11-13)
  **What:** `e2e/prod/contact-form.prod.ts`, test "the limiter refuses requests past its window" (lines 169-188), only asserts that a 429 arrived within `LIMIT_PROBES` posts and that `Number(retryAfter) > 0`. The list reporter shows a pass and a duration, nothing else, so 13-17 could prove the 429 and a positive Retry-After but had to infer the request number. Suggested fix (not implemented): when the 429 arrives, push `test.info().annotations` entries such as `{ type: 'limit-probe', description: 'loop post N of 6' }` and `{ type: 'retry-after', description: '<value> s' }`, so a future run records both. `playwright.prod.config.ts` configures only `reporter: 'list'`, and whether the list reporter prints annotations is unverified, so check that when implementing and add a `console.log` of the two values if it does not. Test-only change, no production code. Not caused by 13-17, which changed no source.

- Remove the `@firefox-43967` tags and the Firefox invert entry after the Playwright release with the fixing Firefox roll (hand-over to 13-22)
  status: acknowledged
  **Recorded by:** 13-22. **Owner:** the plan or quick task that takes the next Playwright bump (a Dependabot PR; Tim checks the package first, as in 13-18). **Trigger:** a Playwright release whose Firefox roll fixes microsoft/playwright#43967. Done when the tags and `FIREFOX_INVERT`/`FIREFOX_ONLY_TAGS` are gone and `npx playwright test --list --project=firefox` reads 441 again (434 today). No phase owns it, because the trigger is upstream.
  **Found by:** 13-20 (CI run 43478232610 on ci/13-pw165; exclusions added in 3757994 under Tim's selection "A: Firefox-only fixme (Recommended)", then moved to a title tag in cffcf99 under his selection "A-tag (Recommended)" because GUARD-03 rejects `.fixme(`)
  **Mechanism now (cffcf99):** the 7 titles end in ` @firefox-43967` (in `e2e/audit.spec.ts` the Map and Carousel titles get it from `FIREFOX_43967_VIEWS`), and `playwright.config.ts` gives the firefox project `FIREFOX_INVERT` = `OTHER_ENGINE_INVERT` plus `FIREFOX_ONLY_TAGS` (`['@firefox-43967']`). Firefox's report does not list them as skipped, so the tag and this item are the only reminder. To remove: drop the tag from the 7 titles (and `FIREFOX_43967_VIEWS` with its suffix), delete `FIREFOX_ONLY_TAGS`/`FIREFOX_INVERT` and point the firefox project back at `OTHER_ENGINE_INVERT`, then re-run the three-engine E2E. `npx playwright test --list --project=firefox` must go from 434 back to 441.
  **What:** Under Playwright 1.65, Firefox 159 crashes the page ("Page crashed") on a named role lookup followed by a main-world aria-labelledby read (https://github.com/microsoft/playwright/issues/43967, Mozilla bug 2090055; closed upstream with "Should be fixed in the next FF roll"; npm `latest` was 1.65.0 on 2026-11-13). Seven cases are excluded on Firefox only: `e2e/audit.spec.ts` "photos Map view" and "photos Carousel view", "contact error summary" and "contact register signed"; `e2e/case-study.spec.ts` "sections keep the fixed order" on /projects/box and /projects/coin-flip; and `e2e/roadmap.spec.ts` "@1280: each track is one row and the groups sit side by side". Once a Playwright release ships the fixed Firefox, bump to it, remove the `@firefox-43967` tags and the Firefox invert entry, and re-run the three-engine E2E. Firefox must run all 441 tests with no `Page crashed`. Chromium and WebKit already run all 7.

- `npm run lint` does not run GUARD-03 (`guard:tests`), so a `.fixme(`/`.skip(`/`.only(` under `e2e/` passes every local gate and fails only in CI (suggestion, not implemented)
  status: resolved
  **Closed by:** 15-03, commit 7c07140 (2026-11-14), as option (c): `npm run lint` ends with `guard:tests:scan`, which runs `test-count.mjs --scan-only`. GUARD-03 itself is unchanged.
  **Earlier status:** handed over (13-22) to Phase 15, ROADMAP.md `**Scope notes**` (a suggestion for Tim's call while GUARD-10 reworks `type-check`)
  **Found by:** 13-20 (CI run 43487342878 on 3757994: Unit Tests failed on `npm run guard:tests`, ci.yml:134, after `npm run lint` and `npm run type-check` had passed locally)
  **What:** The `lint` script chains `eslint`, parity, ci-gate, palette, contrast, identity, selftest, data:check and images, but not `guard:tests`, because the ratchet needs a fresh `jest --json` output file. Suggested options for a later plan: (a) add a `guard:tests:local` script that runs `jest --json --outputFile=<tmp>` and then `node scripts/guards/test-count.mjs --jest <tmp>`, and document it as a pre-push step; (b) a pre-push hook that runs it; or (c) have the guard's focus/skip scan (which needs no Jest output) run on its own inside `npm run lint`. Whichever is chosen must not weaken GUARD-03 itself.

- Deployment Checks live proof: no production deployment has yet been seen waiting for `CI OK` (hand-over from 13-16, recorded by 13-22)
  status: resolved
  **Closed by:** the v2.1 milestone audit (2026-12-20). The production deployment of `68b535f` (PR #169) was not created until 11:51:02Z, 2 seconds after its `CI OK`, 25 minutes after the merge at 11:25:56Z. See "Production gating" in the audit report. A commit with a failed `CI OK` has not occurred on `main`.
  **Earlier status:** open (13-22). **Owner:** the Phase 13 close (the phase-close PR to `main`, which Tim merges); fallback: the first Phase 14 merge (ROADMAP.md Phase 14 `**Scope notes**`). **Trigger:** the first merge to `main` after 13-16.
  **What:** Tim's reply in 13-16 was "applied, deployment checks on". The agent could not verify the setting through an API, and the d48af99 production deployment (success 16:09:27Z, before its `CI OK` at 16:39:08Z) predates the setting, so it is not evidence. The proof: the production deployment of the next merge commit is held until that commit's `CI OK` concludes success, and is promoted only then (D-07 expects about 40 minutes after the merge). If it deploys before `CI OK`, the D-07 residual applies and goes back to Tim.

- The relay's long-mirror wait is untested live (hand-over from 13-19)
  status: resolved
  **Closed by:** 19.1-01. Obsolete: Phase 19.1 removed the relay, so no run is mirrored any more.
  **What:** the 13-19 skip proof (run 43476491448) took the docs-only path, so the relay mirrored a run of about 1.5 minutes. A code-changing marked head makes the relay wait for a full CI run of about 40 minutes. `.github/workflows/ci-skip-relay.yml` gives the mirror job `timeout-minutes: 100` and watches with `gh run watch … --interval 60`, so the budget covers it, but it has not run live. Record the mirror job's duration and that its `CI OK` matches the dispatched run's conclusion.

- E2E Tests duration trend: 28m31s, 37m40s, 38m43s, 37m24s across Phase 13, against the roughly 45-minute line
  status: resolved
  **Closed by:** 17-02, commit 13ff26a (2026-11-23), which runs E2E as one job per browser. In CI run 50615353807 (2026-12-20) the three jobs took 20m13s (WebKit), 15m50s (Chromium) and 12m51s (Firefox), and the whole run took 21 minutes.
  **Earlier status:** handed over (13-22) to Phase 17, ROADMAP.md `**Scope notes**` (region pages join the audit gate there; Phase 18 adds more routes)
  **Found by:** 13-15 (28m31s on 90758db, 37m40s on 962e732) and 13-20 (38m43s on 515c7df, 30m48s on 3757994 with 7 Firefox cases excluded, 37m24s on cffcf99). None crossed 45 minutes, so nothing was flagged.

- `ci/13-pw165` is still on origin (at cffcf99)
  status: acknowledged
  **Recorded by:** 13-22. **Owner:** Tim. **Trigger:** after the phase PR merges to `main`, Tim may delete the branch (agents do not delete it; force and branch-delete pushes are outside the standing approval).
