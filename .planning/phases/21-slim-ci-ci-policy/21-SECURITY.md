---
phase: "21"
slug: "slim-ci-ci-policy"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
block_on: high
created: "2026-12-28"
---

# Phase 21 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.
> Built from the 14 plan-time `<threat_model>` blocks (register_authored_at_plan_time: true). No SUMMARY has a Threat Flags section. A security auditor checked every row on `b66ad88`, reading the code, git and GitHub's API only; the commits after it change planning files only.

---

## Trust Boundaries

| Plan | Boundary | What crosses it |
|------|----------|-----------------|
| 21-01 | measured data to verdict | listings, chunk sizes and LCP samples decide whether a gate is green |
| 21-02 | Tim to agent | permissions and policy values enter the phase here |
| 21-03 | dispatch input to job | the part value decides which jobs run |
| 21-03 | run data from GitHub to a local verdict | runs and jobs decide whether pixels count as unchanged |
| 21-04 | local commits to the public repository | the throwaway branch |
| 21-04 | run results to planning records | a run id becomes the proof the cut relies on |
| 21-05 | environment to test server | a switch decides whether the tests build the app or use the one that is there |
| 21-06 | tag and project filters to coverage | a filter decides which tests a merge is judged by |
| 21-07 | pull request author to CI shell | the title is text from anybody |
| 21-07 | workflow file to merge gate | a change of ci.yml can take the gate away |
| 21-08 | server HTML and fetched labels to tests and scripts | text that is filtered before it is judged |
| 21-08 | test runner to production | the limiter counts every request from Tim's address |
| 21-09 | CI jobs to the required check | fewer jobs decide about every merge and every release |
| 21-09 | build environment to shipped code | variables of the job can end up in client chunks |
| 21-10 | throwaway branch to the public repository | a commit with a deliberate failure |
| 21-11 | npm registry to verdict | advisory data and error pages from outside decide about a merge |
| 21-11 | exception list to verdict | a committed file can take a finding out |
| 21-12 | Dependabot to the lockfile | new versions enter the project through its pull requests |
| 21-13 | local branch to the public repository | the phase branch and a pull request |
| 21-13 | pull request to production | a merge deploys |
| 21-14 | merge to production | Vercel promotes what CI OK approved |
| 21-14 | agent to repository refs | tags and deletions on the public repository |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Evidence | Status |
|-----------|----------|-----------|----------|-------------|------------|----------|--------|
| T-21-01 | Repudiation | `test-count.mjs`, a local listing with fewer tests than CI's | medium | mitigate | The script sets `CI` itself; the first verify command runs it with `CI` unset and expects 877 | `scripts/guards/test-count.mjs:135` sets `CI` and `PW_LIST_ALL`; CI and a local run without `CI` both count 877 | closed |
| T-21-02 | Tampering | `client-js-budget.json`, a slip that raises the cap | medium | mitigate | `budgetProblem` rejects an oversized, unexplained or doubled line; one selftest case per rule | `check-client-js.mjs:71-96`; the `client-js:` cases pass | closed |
| T-21-03 | Repudiation | four scripts that pass without running when started through a link | medium | mitigate | Both real paths are compared; one selftest case starts all four through a junction | real paths compared in the five scripts of `scripts/ci`; one selftest case uses a junction | closed |
| T-21-04 | Repudiation | a photo budget met by an error page | medium | mitigate | `photoGateProblems` checks status, page, element and run count; one Jest test per fault | `e2e/perf/photo-gate.ts:59-100` and its Jest tests; since #180 the photo's own preview counts too | closed |
| T-21-05 | Repudiation | a policy or a permission reported as Tim's without his words | high | mitigate | `blocking-human` checkpoint without `auto_select`; the literal reply is quoted, and later plans read only the derived lines beside it | `21-02-PLAN.md:73` is blocking-human; the reply is quoted and the code matches its values | closed |
| T-21-06 | Elevation of privilege | a push permission stretched to merging, re-running on `main`, dispatching or deleting | high | mitigate | The question lists what is not included; 21-14 stops for a re-run on `main`, the dispatch and the deletion at their own time | every update of `main` in the phase is a pull request merge; two manual starts there, no second attempt | closed |
| T-21-07 | Spoofing | a second workflow that reports the required check | high | mitigate | Rules 5, 6, 11 and 18 cover every workflow; five selftest cases break the real full-suite.yml one way each | `check-ci-gate.mjs:571-583`; five cases break the real `full-suite.yml` | closed |
| T-21-08 | Tampering | the dispatch input in a shell | medium | mitigate | `part` is read only in job conditions and the run name; the shape check fails on any expression in a `run` block | `inputs.part` only in conditions and the run name; no expression in any `run` block | closed |
| T-21-09 | Repudiation | a partial run counted as the full record | medium | mitigate | The run name shows the part, the checker skips runs without the job, and the README defines a record as five successful jobs | run name, `check-visual-run.mjs:70,81-88`, `scripts/README.md:204` | closed |
| T-21-10 | Elevation of privilege | the workflow token | medium | mitigate | `contents: read` at the top, no secrets | `full-suite.yml:24-25`; no secret and no write scope | closed |
| T-21-11 | Tampering | the temporary push trigger reaching `main` | medium | mitigate | The commit is built with plumbing on no local branch; the fourth verify command fails when it is an ancestor of HEAD or one of the two files has the trigger on the phase branch | `aca667f` is no ancestor of HEAD; both files start by hand only | closed |
| T-21-12 | Elevation of privilege | pushes beyond what Tim allowed | high | mitigate | The precondition reads his `Pushes:` line; only new `ci/21-*` names, plain pushes. After a no, a branch he pushed himself is only read, never taken as a permission | only new `ci/21-*` names, no force push, first push after the permission was committed | closed |
| T-21-13 | Repudiation | a gap closed on the wrong run | low | mitigate | The verify commands compare run id, SHA, jobs, totals and the artifact's own run id | run 52144189157 on `aca667f`: 804, 712, 710 and 140 passed | closed |
| T-21-14 | Repudiation | the smoke set shrinks while CI stays green | high | mitigate | `smoke-tests.json` pins 25 keys, and `guard:tests` in the unit job fails on a missing one | `smoke-tests.json` (25 keys), `test-count.mjs:165-176`, `ci.yml:182-183`; see note 1 | closed |
| T-21-15 | Repudiation | a test counted by the ratchet but run by no project | medium | mitigate | The orphan check over the unfiltered `every-test` listing; it fails too when that project is missing | `test-count.mjs:178-188`; the two cases pass | closed |
| T-21-16 | Denial of service | a wrong `PW_PREBUILT` value makes the smoke step build again or find no build | low | accept | Both cases stop the step with an error (research Q3); nothing passes | still true: a second build stops with an error, and a missing build fails | closed |
| T-21-17 | Spoofing | a green required check from a manual or reusable start of ci.yml | high | mitigate | Rule 19 allows two triggers only and rejects what it can't read; one case per written form | `check-ci-gate.mjs:116,523`; one case per written form | closed |
| T-21-18 | Denial of service | a cancelled run on `main` that leaves production waiting | high | mitigate | Rule 20 bans the concurrency key anywhere in ci.yml | `check-ci-gate.mjs:120,511`; seen live, runs 52192740161 and 52192856972 overlapped on `main` and both ended green | closed |
| T-21-19 | Elevation of privilege | shell code or a workflow command in a pull request title | high | mitigate | API to file to jq to a variable, no expression in the shell text, never printed; cases with shell characters and a leading workflow command | `ci.yml:98-112`; cases for shell code and workflow commands | closed |
| T-21-20 | Denial of service | a skip marker in the title that starts no CI on `main` | medium | mitigate | The title step fails the changes job; the two remaining ways are written down in the README | the title step in the `changes` job, `ci-ok.jq:34`, `scripts/README.md:121` | closed |
| T-21-21 | Tampering | a guard check removed without anybody noticing | medium | mitigate | One case per message, proven by the mutation run | mutation run repeated on 2026-12-28: 33 failure calls, 37 mutations, none unnoticed | closed |
| T-21-22 | Denial of service | patterns with two ways to match (CodeQL js/redos) | low | mitigate | One comment can match in one way only; the verify command times two attack strings | `e2e/helpers/client-module.ts:15-16`; attack strings in 0.4 ms; alerts #12 to #14 are fixed | closed |
| T-21-23 | Tampering | values written into a child's code string | low | mitigate | One fixed code string, values over stdin as JSON | `selftest.mjs:1807-1819`; alerts #15 to #18 are fixed | closed |
| T-21-24 | Repudiation | a rewritten test that no longer catches its fault | medium | mitigate | A red proof per test, recorded in the SUMMARY | red proofs in 21-08-SUMMARY (record) | closed |
| T-21-25 | Denial of service | the probe locking out Tim's address | medium | mitigate | The proof runs against a local stub; a production run is Tim's call | opt-in by `PROD_FORM_LIMIT=1`, stops at the first 429; both stub runs repeated on 2026-12-28 | closed |
| T-21-26 | Tampering | a job removed from ci.yml but still accepted as skipped, or the other way round | high | mitigate | One commit for workflow, jq list and cases; rules 3 and 10 of the guard compare the sets, and `needsOf` throws on an unknown id | one commit, `1a48f38`; rules 3 and 10 at `check-ci-gate.mjs:470,488` | closed |
| T-21-27 | Repudiation | a regression only Firefox, WebKit or the baselines would show | medium | accept | Tim chose manual only on 2026-12-26; the written list says when the full suite runs, and Task 1 shows today's code green in all of it | see the accepted risks | closed |
| T-21-28 | Denial of service | production waits for a check that never comes | medium | mitigate | Recovery steps in scripts/README.md; rule 20 and the title step prevent the known causes | `scripts/README.md:152-170`, rule 20 and the title step | closed |
| T-21-29 | Information disclosure | job variables written into client chunks | low | mitigate | Only dummy values, no NEXT_PUBLIC variable in the job; the shape check fails on one | `ci.yml:230-235,247-253` holds dummy values; no NEXT_PUBLIC variable in any workflow | closed |
| T-21-30 | Repudiation | a gate that stays green although a smoke test failed | high | mitigate | The live red proof: Build and Smoke and CI OK must both read failure, all others success | run 52159603986 on `0dd05c8`: Build and Smoke and CI OK failed, the others passed | closed |
| T-21-31 | Tampering | the deliberate failure reaching the phase branch or `main` | medium | mitigate | Built with plumbing on no local branch; the last verify command fails when it is an ancestor of HEAD or has a pull request | `0dd05c8` is no ancestor of HEAD and never had a pull request | closed |
| T-21-32 | Tampering | a client-JS base moved to fit the container | medium | mitigate | A different figure stops the plan for Tim; the budget file has no commit in this phase | `client-js-budget.json` has no commit in the phase; CI measures 1,841,772 B | closed |
| T-21-33 | Tampering | a vulnerable production package ships | high | mitigate | The gate fails on high and critical in the `--omit=dev` report; the step is pinned by two wiring cases | `audit-gate.mjs:228,309,327-330`, `ci.yml:302-303`, two wiring cases | closed |
| T-21-34 | Repudiation | an unreachable registry read as a clean audit | high | mitigate | A call without a valid report fails after three attempts; the exit code is never read; the one invisible case is documented | `audit-gate.mjs:240-259,310-313`; the invisible case is documented at lines 17-20 | closed |
| T-21-35 | Tampering | an exception that hides more than intended or never ends | high | mitigate | One id and package per entry, a reason, a maximum age, expiry checked against UTC today, each entry with Tim's OK | `audit-gate.mjs:69,161-177,194-203`; the exception list is empty | closed |
| T-21-36 | Tampering | advisory text read as a workflow command | medium | mitigate | Fixed first word on every line, line breaks removed, no titles in `::warning::` lines; a case with a leading command | `audit-gate.mjs:85-88`, used on every report line, with a case | closed |
| T-21-37 | Tampering | a malicious release proposed by Dependabot | medium | mitigate | The cooldown Tim chose, the dependency review on every pull request, and Tim merges | cooldown 7 days, dependency review at moderate on every pull request, no auto-merge | closed |
| T-21-38 | Elevation of privilege | a merge or a push Tim didn't allow | high | mitigate | Preconditions read his `Pushes:` line part by part, and after a no his own step is only read, never taken as a permission; the pull request stays a draft; the ruleset allows no bypass | ruleset 27216079 without bypass; #178, #180 and #181 were drafts until just before their merge | closed |
| T-21-39 | Repudiation | timings picked to fit | medium | mitigate | The verify command reads every attempt of the run from the API; one successful attempt over a limit fails it | run 52163442162: 202, 203 and 210 s, and 418, 409 and 396 job-seconds | closed |
| T-21-40 | Tampering | `main` moved and the merge result was never tested | medium | mitigate | `main` is merged first, the final tip is proven by push, and the pull request runs on the merge ref | `3f5fce3` green by push (52179919182) and as pull request (52180377197); see note 2 | closed |
| T-21-41 | Elevation of privilege | deletion or a workflow start on an old permission | high | mitigate | Two `blocking-human` checkpoints, each asked at its own time with a fresh list; earlier replies don't count | two blocking-human checkpoints; the deletion reply was committed before the first deletion | closed |
| T-21-42 | Denial of service | a deleted branch with work that is nowhere else | high | mitigate | Ancestor check against origin/main, archive tag for every other tip, full SHAs in the record, no branch with an open pull request | 36 rows compared with git and GitHub's log, no difference; both other tips are tagged | closed |
| T-21-43 | Repudiation | a hold or a green run claimed without evidence | medium | mitigate | The verify commands read statuses, check runs and jobs from the API and compare times and SHAs | API times equal the record for `1089c3d` and `8fa447e` | closed |
| T-21-44 | Spoofing | the full suite reporting the required check on `main` | medium | mitigate | The run's job names are checked for it; rule 5 of the guard forbids it | no job named CI OK in runs 52182001518 and 52188086895; rule 5 | closed |
| T-21-45 | Tampering | pictures of the baseline run reaching the repo without Tim's review | medium | mitigate | The artifact goes to a temporary folder outside the repo and is only compared; a changed picture stops the plan, and no PNG is ever staged | no PNG commit in the phase | closed |
| T-21-46 | Repudiation | the smoke step deleted, skipped or ignored later while CI OK stays green | high | mitigate | Two wiring cases read the real ci.yml in every lint run; the third verify command of Task 2 weakens it five ways and expects each to be noticed; 21-10 shows a red smoke test live | two `smoke-step:` cases on the real `ci.yml`, rule 21, and the red run of T-21-30; five weakenings repeated on 2026-12-28; see note 1 | closed |
| T-21-47 | Elevation of privilege | a re-run on `main` that releases to production on an old or general permission | high | mitigate | Every red or missing run of the merge commit stops for Tim with the run and the proposed step; the third verify command of Task 1 fails when a second attempt exists without his quoted words | every run on `main` is attempt 1; `scripts/README.md:170` | closed |
| T-21-SC (in all 14 plans) | Tampering | npm installs | low | accept | No package is installed or updated in this phase | `package-lock.json` is the same file at the start (`12d22a9`) and at the end (`79cdaf0`) of the phase; resend 6.50.0 came with Dependabot's #179, outside the phase | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| R-21-01 | T-21-27 | A fault that only Firefox, WebKit or the baselines show can reach `main`, because the full suite runs by hand. `scripts/README.md:206-211` says when to run it | Tim ("Manual only") | 2026-12-26 |
| R-21-02 | T-21-16 | A wrong `PW_PREBUILT` value stops the smoke step with an error, and nothing passes | Plan 21-05 (Claude's call) | 2026-12-27 |
| R-21-03 | T-21-SC | The phase installs nothing new, so the lockfile stays as it was | Plans 21-01 to 21-14 (Claude's call) | 2026-12-27 |

*Accepted risks do not resurface in future audit runs.*

---

## Notes

1. **The lint and unit-test steps are not watched** the way the budget, smoke and audit steps are (T-21-14, T-21-46). Whoever removes `npm run guard:tests` from `ci.yml`, or adds `|| true` to it, also removes the check of the smoke list, and no run turns red. The planned mitigation is there, so the threats are closed. The rest is WR-04 in `21-REVIEW.md` and still open.
2. **A pull request can merge without a run on the newest `main`** (T-21-40), because the ruleset doesn't ask for it. The full CI run on `main` before each release catches that.
3. **CR-02 in `21-REVIEW.md` is outside this register.** The contact form reports a failed send as sent. It is older than the phase, loses messages and exposes nothing.

**Taken from records:** Tim's literal replies exist only as quotes in 21-02-SUMMARY and 21-MAIN-RECORD. GitHub shows one login for Tim and for Claude, so it can't tell who merged, started or deleted something. The red proofs of the rewritten tests (T-21-24) and the comparison of the 70 baseline pictures (T-21-13, T-21-45) were not repeated.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-28 | 48 | 48 | 0 | gsd-security-auditor, with five checks repeated by the orchestrator |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-28
