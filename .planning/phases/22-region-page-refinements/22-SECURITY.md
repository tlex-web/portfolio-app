---
phase: "22"
slug: "region-page-refinements"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
block_on: high
created: "2026-12-31"
---

# Phase 22 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.
> Built from the 13 plan-time `<threat_model>` blocks (register_authored_at_plan_time: true). No SUMMARY has a Threat Flags section. A security auditor checked every row on the code of `dec7c41`, reading the code, git and GitHub's API only.

---

## Trust Boundaries

| Plan | Boundary | What crosses it |
|------|----------|-----------------|
| 22-01 | URL path to DOM selector | the slug of the route becomes part of an attribute selector |
| 22-01 | client bundle to visitors | whatever the registry imports is shipped |
| 22-02 | none new | the plan adds a static CSS class and a static `sizes` string; no input reaches either |
| 22-03 | local branch to GitHub | a push and two hand-started runs |
| 22-03 | CI artifact to this machine | downloaded PNGs that end up in git through Tim |
| 22-04 | server data to an inline stylesheet | generated CSS in the page |
| 22-04 | server component to client island | what crosses as children |
| 22-05 | local branch to GitHub | a push and two hand-started runs |
| 22-05 | CI artifact to this machine | downloaded PNGs that end up in git through Tim |
| 22-06 | query string to server render | `?layout=` is untrusted text from anyone |
| 22-06 | query string to links | hrefs built on the page |
| 22-07 | links on the page to the router | navigation props that decide history and animation |
| 22-08 | service worker cache to page | a stored answer for one URL must not serve another |
| 22-08 | focus after a dialog | where a keyboard user ends up |
| 22-09 | local branch to GitHub | a push and two hand-started runs |
| 22-09 | CI artifact to this machine | downloaded PNGs that end up in git through Tim |
| 22-10 | query string to server render | `?year=` and `?season=` are untrusted text from anyone |
| 22-10 | test data to production | made-up photos must stay in tests |
| 22-11 | query string to page | crafted `year` and `season` values on a live page |
| 22-11 | test helper to page answer | HTML replaced in the test browser only |
| 22-12 | local branch to GitHub | a push and one hand-started run |
| 22-13 | local branch to the public repository | the phase branch and a pull request |
| 22-13 | pull request to production | a merge deploys |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Evidence | Status |
|-----------|----------|-----------|----------|-------------|------------|----------|--------|
| T-22-01 | Tampering | `restoreFocus` selector | low | mitigate | Both slugs come from `slugFromPath` of a known photo route and pass through `cssEscape`, as today | `LightboxDialog.tsx:155` is the only selector build and uses `cssEscape`; slugs come from `slugFromPath` (:209, :211, :220). No test asserts the escape inside `markOf`, see note 1 | closed |
| T-22-02 | Denial of service | a name mounted twice aborts every morph on the page | medium | mitigate | The registry test fails on a hand-built name, on a surface without a row and on two rows with one page, state and family | `view-transition-names.test.tsx:191,200,214,218` | closed |
| T-22-03 | Repudiation | the client-JS cap raised quietly | medium | mitigate | One line of 4,096 B in its own commit with Tim's approval named; the check rejects a second line for the phase | `a70a46b` changes only `client-js-budget.json` and is its only commit in the phase; a second line is rejected at `check-client-js.mjs:92`; CI runs it at `ci.yml:241` | closed |
| T-22-04 | Denial of service | the page's LCP picture | medium | mitigate | The picture keeps `loading="eager"` and `fetchPriority="high"`; `sizes` stays an upper bound, and `expectFit` proves the candidate at 1440 x 800 | `HeaderSlot.tsx:80-83,108-111`; `photos-region.spec.ts:1030-1031`, `expectFit` at :1151 | closed |
| T-22-05 | Repudiation | a picture change slips in with this cause | medium | mitigate | The expected PNG list is written into the commit, and 22-03 stops on any other file | `6696ac1` lists the 10 expected files; `41a6e9b` holds exactly those | closed |
| T-22-06 | Tampering | the downloaded artifact | medium | mitigate | New empty folder outside the repository, compared by blob hash, opened only as pictures | run 52788130243: 73 files, all PNG, 0 differ from `41a6e9b` by blob hash; download folder outside the repository | closed |
| T-22-07 | Repudiation | a picture change enters the baselines unnoticed | high | mitigate | All files compared against a declared list; Tim commits; his commit is compared with the artifact again | changed files equal the set declared in 22-03-PLAN; `check-snapshot-commit` OK (10); visual run 52791210092 green | closed |
| T-22-08 | Elevation of privilege | a run or push beyond D-24 | high | mitigate | Two named runs, plain pushes to new `ci/22-03` letters; 22-13 lists every run of the phase from the API | two dispatches, 52788130243 and 52791210092, one attempt each; both branches created once, no force push | closed |
| T-22-09 | Tampering | `miniPlateCss` | low | mitigate | The rules hold only integers 1 to 16 and fixed selectors, no slug and nothing from the request; Jest matches the whole text against that shape | `miniPlateCss` takes integers and fixed selectors only; `MiniPlate.test.tsx:144-170` matches the whole text for 1 to 16 photos | closed |
| T-22-10 | Information disclosure | photo positions on the map | medium | mitigate | Spots come from the published uv of `regionPlateSheet`, never from more precise coordinates; approximate ones are drawn dashed | `MiniPlate` reads only the published pins (uv rounded to 4 decimals, `build-photo-data.mjs:461`); no file under `data/` changed; dashed marks at `MiniPlate.test.tsx:70` | closed |
| T-22-11 | Tampering | the Content Security Policy | medium | mitigate | `proxy.ts` is not touched; the inline style is covered by today's `style-src`, and the audit spec fails on a CSP violation | `proxy.ts` has no commit in the phase; `audit.spec.ts:79` turns CSP violations into findings, and the contact sheet is a state of it (:359) | closed |
| T-22-12 | Tampering | the downloaded artifact | medium | mitigate | New empty folder outside the repository, compared by blob hash, opened only as pictures | run 52796816140: 73 files, all PNG, 0 differ from `af68515` | closed |
| T-22-13 | Repudiation | a picture change enters the baselines unnoticed | high | mitigate | All files compared against a declared list; Tim commits; his commit is compared with the artifact again | the 4 changed files equal the set declared in 22-05-PLAN; `check-snapshot-commit` OK (4); visual run 52799606384 green | closed |
| T-22-14 | Elevation of privilege | a run or push beyond D-24 | high | mitigate | Two named runs, plain pushes to new `ci/22-05` letters; 22-13 lists every run of the phase from the API | dispatches 52796816140 and 52799606384 only; branches created once, no force push | closed |
| T-22-15 | Tampering | `?layout=` as reflected markup | high | mitigate | `parseLayout` compares with one allowed text; the raw value is never rendered; the browser row with a script element in the query finds the plain page | `region-layout.ts:40-42` compares with the exact text `grid`; nothing renders the query; browser row with a script element at `photos-region.spec.ts:2976,2981`, in three engines | closed |
| T-22-16 | Tampering | links built from the query | medium | mitigate | `regionLayoutHref` takes the base from `regionHref` and prints only checked values | `region-layout.ts:90-103` prints checked values only; `photoJumpHref` (:149, from the WR-02 fix) uses the same builder | closed |
| T-22-17 | Tampering | odd keys and repeated parameters | low | mitigate | Values are compared as text, arrays count as absent, nothing is used as an object key; Jest rows with `__proto__` and arrays | strict text comparison at `region-layout.ts:41,81`; Jest rows with arrays and `__proto__` at `region-layout.test.ts:51-54,132,180-183,354` | closed |
| T-22-18 | Denial of service | many query variants of one page | low | accept | At most 16 photos and no I/O per request; the page was rendered per request before | `region-layout.ts` imports nothing and the largest region has 7 photos | closed |
| T-22-19 | Tampering | hrefs of the two links | low | mitigate | Both come from `regionLayoutView` with the base of `regionHref`; nothing from the request is copied | `RegionSequence.tsx:152-156` passes the two hrefs set at `region-layout.ts:215-216` | closed |
| T-22-20 | Denial of service | the lightbox morph lost by a wrong share map | medium | mitigate | The morph rows run in the same command as the switch rows; `default` stays as it is | `FigureTransition.tsx:32,44`; morph rows at `photos-lightbox.spec.ts:1838,1953` (Chromium only) | closed |
| T-22-21 | Denial of service | prefetching both layouts on every view | low | mitigate | `prefetch={false}` on every segment link, asserted in Jest | `SegmentLink.tsx:70`, `SheetFilters.tsx:81`; asserted at `LayoutSwitch.test.tsx:73` and `SheetFilters.test.tsx:248` | closed |
| T-22-22 | Spoofing | a cached variant served for another query | medium | mitigate | The worker keeps matching the full URL (no change to `public/service-worker.js`); the offline row proves that an unsaved sheet gives the offline page | `public/service-worker.js` has no commit in the phase, and no `caches.match` ignores the query; offline row in `service-worker.spec.ts` (Chromium only) | closed |
| T-22-23 | Repudiation | the smoke list changed while adding a key | medium | mitigate | 26 keys required, the 25 old ones unchanged, and `guard:tests` compares each with the listing | `smoke-tests.json`: 25 old keys kept, 1 added; compared with the listing by `test-count.mjs:165-172,279`, run at `ci.yml:183` | closed |
| T-22-24 | Tampering | the downloaded artifact | medium | mitigate | New empty folder outside the repository, compared by blob hash, opened only as pictures | run 52814617495: 76 files, all PNG, 0 differ from `08a8d06` | closed |
| T-22-25 | Repudiation | a picture change enters the baselines unnoticed | high | mitigate | All files compared against a declared list; Tim commits; his commit is compared with the artifact again | 3 new and 2 changed files, all in the set declared in 22-09-PLAN; `check-snapshot-commit` OK (5); visual run 52815967056 green | closed |
| T-22-26 | Elevation of privilege | a run or push beyond D-24 | high | mitigate | Two named runs, plain pushes to new `ci/22-09` letters; 22-13 lists every run of the phase from the API | dispatches 52814617495 and 52815967056 only; branches created once, no force push | closed |
| T-22-27 | Tampering | `?year=` and `?season=` as reflected markup | high | mitigate | `parseFilter` returns only a value from the region's own list; the empty result prints segment labels; Jest rows with a script element and `__proto__` | `region-layout.ts:80-82` returns the region's own list entry; the empty result prints labels; `region-layout.test.ts:183,185,365` | closed |
| T-22-28 | Tampering | links that carry a filter | medium | mitigate | `regionLayoutHref` prints checked values after a base from `regionHref`; the raw parameter never reaches a link | `region-layout.ts:100-101` checks year and season again before printing; `region-layout.test.ts:216` | closed |
| T-22-29 | Information disclosure | made-up photos on a live page | medium | mitigate | They live in `e2e/helpers/`; the verify command fails when app, lib or the component imports them; no route is added (D-20) | `region-injection` is imported by two `__tests__` files and one e2e spec only; no route added. No test enforces it, see note 1 | closed |
| T-22-30 | Denial of service | counting per request | low | accept | At most 16 photos times two groups, no I/O | pure code; since the WR-02 fix the state is computed twice per request | closed |
| T-22-31 | Tampering | reflected markup through `?year=` | high | mitigate | A browser row with an image element and an error handler: nothing runs, nothing is printed, no policy violation | `photos-filters.spec.ts:409`: HTML, window flag, CSP violations, visible text and links, in three engines | closed |
| T-22-32 | Repudiation | a test that checks the real page instead of the injected one | medium | mitigate | The helper throws unless it replaced exactly one section; the made-up slugs are asserted | `region-injection.ts:108-117` throws unless it finds one section; tested at `photos-filters.spec.ts:158` | closed |
| T-22-33 | Information disclosure | the injection path in production | low | mitigate | It lives in `e2e/` and works through Playwright's request interception; no route, flag or build switch | `region-injection.ts:133-147` works through `page.route` only; no route, flag or build switch | closed |
| T-22-34 | Elevation of privilege | a second run after a red one | high | mitigate | One named run, a repeat only for a runner fault; anything else carries Tim's quoted reply, and 22-13 compares the API's list with these lines | one dispatch on `ci/22-12`, 52826949663, first attempt green; no repeat, no extra run | closed |
| T-22-35 | Repudiation | an engine's failure hidden by a tag or a softer check | medium | mitigate | Each finding needs its cause in the commit; the totals per engine must be above those of 2026-12-28 | 915, 815 and 813 passed against 804, 712 and 710; closing run 934, 834 and 832; no `.skip` or `.fixme` added, no test file deleted | closed |
| T-22-36 | Elevation of privilege | a merge, a push or a run Tim didn't allow | high | mitigate | The pull request stays a draft; plain pushes only; every hand-started run is counted from the API against the named ones | #185 is an open draft, `main` still at `3fd6686`; 9 branch creations, no force push; exactly 8 hand-started runs | closed |
| T-22-37 | Repudiation | a record that belongs to other code | high | mitigate | The verify command compares the run's SHA with HEAD outside `.planning` and wants the run name "Full suite (all)" with five green jobs; the code review has to be settled first, so its fixes are in that code | run 52855993003 on `dec7c41`, five green jobs; no difference to HEAD outside `.planning`; the review check prints "review settled" | closed |
| T-22-38 | Tampering | `main` moved and the merge result was never tested | medium | mitigate | `main` is merged first, package changes stop for Tim, and the pull request's CI runs on the merge ref | `3fd6686` is an ancestor of `dec7c41`; no package file changed; pull request run 52855416692 ran on the merge ref | closed |
| T-22-SC (in all 13 plans) | Tampering | npm installs | low | accept | No package is installed or updated in this phase | `package.json` and `package-lock.json` have no commit in `231d9fc..HEAD` | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| R-22-01 | T-22-18 | A visitor can ask for many query variants of one page. Each costs one render of at most 16 photos without I/O, and the page was rendered per request before | Plan 22-06 (Claude's call) | 2026-12-30 |
| R-22-02 | T-22-30 | The filter counts are computed on every request, for at most 16 photos times two groups and without I/O | Plan 22-10 (Claude's call) | 2026-12-30 |
| R-22-03 | T-22-SC | The phase installs nothing new, so the lockfile stays as it was | Plans 22-01 to 22-13 (Claude's call) | 2026-12-30 |

*Accepted risks do not resurface in future audit runs.*

---

## Notes

1. **Two mitigations have no test of their own** (T-22-01, T-22-29). Both hold in the code. The tests are in `deferred-items.md` for Phase 23, see 22-VALIDATION.md "Gaps of the Validation".
2. **Who committed the pictures can't be proven from git.** Every commit has the same identity, so "Tim commits" (T-22-07, T-22-13, T-22-25) rests on his replies quoted in 22-03, 22-05 and 22-09-SUMMARY. The file sets and hashes were checked.
3. **T-22-37 holds only while the code stays as it is.** A commit outside `.planning` makes run 52855993003 stale.
4. **Taken from records or read only:** the count of edge pixels in the three picture sets was not measured again, and the offline row of T-22-22 was read in the spec, because the job logs show totals and no titles.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-31 | 39 | 39 | 0 | gsd-security-auditor; the run list, #185 and the record's SHA repeated by the orchestrator |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-31
