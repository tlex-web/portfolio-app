# Pitfalls Research

**Domain:** v2.2 Survey Refinements: slim CI, site-only photo features and tech debt on a live Next.js 16.5 / React 19.3 portfolio (www.tlui.de, public repo, Vercel Hobby)
**Researched:** 2026-12-26
**Confidence:** HIGH for the pitfalls read from this repo's code and history; MEDIUM for GitHub, Vercel, Google and browser behaviour (official docs fetched today and checked against what this repo has already seen); LOW where marked

Phase names below are suggestions for the roadmapper (numbering starts at 20):

| Tag | Suggested phase | Contents |
|---|---|---|
| **P-UPG** | Pre-slim upgrades and baselines | Merge `main` into the milestone line, Playwright 1.66 with the container tags, remove `@firefox-43967`, re-baseline, reset the client-JS base, set the photo-page LCP budget. Runs while the full 3-engine CI still runs on every PR |
| **P-CI** | Slim CI, heavy workflow, Dependabot, audit, branch cleanup | Merged to `main` on its own, before any feature phase |
| **P-RIGHTS** | Image rights and "Ask about this photo" | SEO-F1, PHOTO-F1, copy debt, CodeQL |
| **P-BORDERS** | Country borders on the overview | REGION-F5 |
| **P-LAYOUT** | Region layout features | REGION-F1, REGION-F2, PHOTO-F3, REGION-F3 |
| **P-MORPH** | Overview pin to plate morph | REGION-F4 |
| **P-VIDEO** | Loops in the sequence and clips in the lightbox | VIDEO-F2 and the Pause-button todo, after the 2027-01-19 transfer re-projection |

---

## Critical Pitfalls

### Pitfall 1: Putting the heavy suite inside `ci.yml` (a manual start, or jobs that skip on PRs)

**What goes wrong:**
The obvious way to build "heavy suite on demand" is to give `ci.yml` a `workflow_dispatch` input such as `full: true`, or to keep the 3-engine and visual jobs in `ci.yml` behind `if: github.event_name == 'workflow_dispatch'`. Both break the gate:
- A manual run of `ci.yml` posts a `CI OK` check run on whatever SHA it runs on. `scripts/ci/ci-ok.jq` accepts a skipped `dependency-review` whenever the event is not `pull_request`. So a manual run on a PR branch can put a green `CI OK` on the PR head without the dependency review. The ruleset matches `CI OK` by name and by the GitHub Actions app, so the PR becomes mergeable. Phase 19.1 removed the manual start for this reason (D-02), but **no guard rule enforces D-02**: `check-ci-gate.mjs` has no rule about `workflow_dispatch`. Rule 8 only requires `push` and `pull_request`.
- Heavy jobs that skip on PRs come back as `skipped`. `ci-ok.jq` accepts a skip only for docs-only diffs, so `CI OK` goes red on every PR. The tempting "fix" is to widen the jq skip list, and that weakens the only required check.

**Why it happens:** One workflow file looks simpler. Nobody on the phase remembers why D-02 exists.

**How to avoid:**
- Put the heavy suite in its own workflow (for example `heavy.yml`, or an extended `visual-baselines.yml`) started by `workflow_dispatch`, with optional non-required triggers (see Pitfall 4). Its job names must differ from every name in `ci.yml`, never contain `CI OK` (rule 5 already enforces that), and need explicit `permissions: contents: read` (rule 7) and `timeout-minutes`.
- Add a `check-ci-gate.mjs` rule that `ci.yml`'s `on:` holds only `push` and `pull_request` (no `workflow_dispatch`, `schedule`, `workflow_call`, `repository_dispatch` or `merge_group`), plus selftest cases for each.
- Leave the skip rules in `ci-ok.jq` unchanged except for removing ids. When `e2e-tests` (its firefox and webkit legs) and `visual-regression` leave `ci.yml`, remove them from `ci-ok.needs` and from the `IN(...)` list in the same commit. Rules 3 and 10 catch drift between the two.

**Warning signs:** a diff that adds `workflow_dispatch` or `inputs:` to `ci.yml`; a diff to `ci-ok.jq` that adds a skip condition rather than only removing ids; `CI OK` red on a PR where every real job passed.

**Phase to address:** P-CI

---

### Pitfall 2: Vercel production held forever by a `CI OK` that never arrives on the merge commit

**What goes wrong:**
Vercel Deployment Checks hold each production deployment until its required GitHub check passes. The check is matched by job name, Vercel documents no timeout, and the only bypass is Force Promote ([Vercel Deployment Checks](https://vercel.com/docs/deployment-checks), updated 2026-12-08). If `ci.yml` never posts `CI OK` on a merge commit, that release never goes live and nothing alerts. Causes specific to this milestone:
1. **A skip marker in the merge commit message.** GitHub's default merge commit message includes the PR title. A title containing `[skip ci]` (or `[ci skip]`, `[no ci]`, `[skip actions]`, `[actions skip]`) skips the push run on `main`. The ruleset is already satisfied by then, so the PR merges and production waits. Phase 19.1 covered marked PR *heads*, not merge commit messages.
2. **A workflow that only breaks on `push`.** For example, a new workflow-level `concurrency.group` expression that reads `github.event.pull_request.number` with no fallback, or a step that assumes PR context. The PR run is green, and the merge commit's run fails at startup ("workflow file issue") or posts a red `CI OK`.
3. **A renamed job or a second `CI OK`.** Guard rules 2, 5 and 18 cover this, and Vercel warns that duplicate job names across workflows "will collide and introduce race conditions" with rulesets and Deployment Checks.
4. **`concurrency` cancelling the merge commit's run** (Pitfall 3).

**Why it happens:** PR CI and push CI are different events. The gate on merging and the gate on deploying are separate, and only the merge gate is visible to the person merging.

**How to avoid:**
- Before the slim-CI PR merges, run the restructured workflow on a `ci/20-*` branch push. That is exactly what the kept `ci/**` push trigger is for: it exercises the `push` event path (the `changes` job's `BASE=main` branch, no `dependency-review`) without touching `main`.
- Add a guard or a PR-title check: no PR title or merge message may contain a GitHub skip marker. A cheap option is a `ci.yml` step on `pull_request` that fails when `github.event.pull_request.title` (passed through `env`, never interpolated into `run:`) contains one.
- After the P-CI merge, repeat the 13-UAT production-gate proof: "Waiting for checks" appears, `CI OK` turns green on the merge commit, and the deployment completes seconds later. The v2.1 audit timeline is the template.
- Write the recovery steps into `scripts/README.md`: re-run the workflow for the merge SHA (`gh run rerun <id>`), or Force Promote in Vercel when the commit is known good.

**Warning signs:** a Vercel production deployment that stays "Waiting for checks to complete" for longer than one CI run (about 5 minutes after the slim cut); a merge commit with no `CI` run in `gh run list --commit <sha>`.

**Phase to address:** P-CI (guard and proof). Re-check at every phase-close merge.

---

### Pitfall 3: `concurrency` cancelling `main` runs

**What goes wrong:**
Adding `concurrency: { group: ci-${{ github.ref }}, cancel-in-progress: true }` to cut duplicate runs cancels the CI of a merge commit on `main` when a second merge lands within about 5 minutes. Even **without** `cancel-in-progress`, GitHub allows only one *pending* run per group by default: a new run "cancels the existing pending" one ([GitHub concurrency docs](https://docs.github.com/en/actions/writing-workflows/choosing-what-your-workflow-does/control-the-concurrency-of-workflows-and-jobs)). Three quick merges cancel the middle run. `ci-ok` keeps `if: always()` (rule 2), and `always()` runs even on a cancelled workflow ([workflow cancellation](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-cancellation)). So the cancelled run posts a **red** `CI OK` on that merge commit, because `ci-ok.jq` treats `cancelled` as failure. Vercel then never promotes that deployment. The next merge usually supersedes it, but the record gets a red `CI OK` on `main`, which the v2.1 audit lists as never observed and never tested.

**How to avoid:**
- Prefer no `concurrency` at all. CI runs about 37 times in 30 days, so concurrency saves next to nothing.
- If Tim wants it, give `main` pushes a group per SHA and cancel only on PRs: `group: ci-${{ github.event_name == 'pull_request' && github.event.pull_request.number || github.sha }}` with `cancel-in-progress: ${{ github.event_name == 'pull_request' }}`. Do not use `queue: max` together with `cancel-in-progress`, which is a validation error per the docs.
- Add a guard rule (with selftest cases) that a `ci.yml` concurrency block either is absent or keys `main` pushes by `github.sha`.

**Warning signs:** "Canceled" runs on `main` in `gh run list --branch main`; a `CI OK` failure whose log lists `cancelled` results.

**Phase to address:** P-CI

---

### Pitfall 4: Regressions only the dropped engines and visual tests would catch, and baselines that drift while the heavy suite sleeps

**What goes wrong:**
After the cut, per-PR CI sees Chromium only, with no screenshots. Yet almost every v2.2 feature is cross-engine sensitive: sticky positioning (REGION-F1), View Transitions (REGION-F4: Firefox 144 shipped them without transition types, and Next's own guide warns that "some animations may behave differently in Safari"), video autoplay policies in WebKit (VIDEO-F2), and focus restoration (LBOX-08's 14-row matrix ran in three engines). This repo already has engine-only failures: the WebKit `@no-linux-webkit` tags, the Firefox `/offline` audit flake and `@firefox-43967`. Monthly Dependabot groups add more risk, because a `next`, `motion` or `react` minor can change pixels. When the heavy suite runs only by hand:
- Failures pile up across weeks, and the first heavy run after a phase shows many red tests with no way to tell which commit caused them.
- New routes and UI states (the image-rights page, grid view, filters, the thumbnail index, the mini plate) get no baselines, so visual regression either fails "missing snapshot" (which is correct, because `updateSnapshots` is `none` in CI) or is quietly not extended to cover them.
- `scripts/ci/check-visual-run.mjs` defaults to workflow `CI` and job `Visual Regression`, and `e2e/visual/README.md`'s zero-diff flow assumes that a `ci/**` push runs Visual Regression. Both break silently once that job leaves `ci.yml`.

**Why it happens:** "On demand" turns into "never" when the only reminder is memory. The repo is public, so Actions minutes cost nothing, and only discipline keeps the heavy suite in use.

**How to avoid:**
- **Make the heavy run part of the GSD gates, not optional.** Every feature phase's VERIFICATION needs one green heavy run (all engines plus visual) on the phase tip, with its run id and SHA recorded. Every Playwright, Next, React or motion upgrade PR, and every monthly Dependabot group PR, gets a heavy run on its branch before merging (`gh workflow run heavy.yml --ref <branch>`; Dependabot runs need no secrets, and the suite uses dummy env values).
- **Add a cheap periodic trigger.** A weekly `schedule` on `heavy.yml` costs no money on a public repo. Use an off-hour minute, not `:00`: GitHub says schedules are delayed or even dropped at "the start of every hour" ([events that trigger workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows)). The run turns red long before anyone opens a dispatch. It shares the 60-day inactivity pause that `upstash-keepalive.yml` already lives with.
- **Optionally add non-required path triggers.** `heavy.yml` may use `pull_request` with `paths:` (`package-lock.json`, `playwright.config.ts`, `e2e/**`, `app/globals.css`, `.github/workflows/**`). Guard rule 9 bans path filters only in `ci.yml`. This shows a red check on risky PRs without gating them. It goes beyond Tim's "manual dispatch only" choice, so present it to Tim as an option.
- Update `check-visual-run.mjs` (default `--workflow` and `--job`), `e2e/visual/README.md` and the visual re-baseline routine in memory in the same P-CI plan that moves the job.
- Keep `--fail-on-flaky-tests` in both suites.

**Warning signs:** no heavy run id in a phase VERIFICATION; the last heavy run is more than 14 days old; a "missing snapshot" failure in a heavy run; `check-visual-run.mjs` returning MISSING.

**Phase to address:** P-CI builds the workflow, the schedule and the docs. Each feature phase runs it at close.

---

### Pitfall 5: The heavy workflow cannot be dispatched until it is on `main`

**What goes wrong:**
A `workflow_dispatch` "will only trigger a workflow run if the workflow file exists on the default branch" ([events that trigger workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows)). The milestone runs on `gsd/v2.2-survey-refinements`, which is cut from the v2.1 close tip (draft PR #170 is still unmerged). If `heavy.yml` ships only with the milestone PR, no feature phase can dispatch it, and the gates in Pitfall 4 cannot run.

**How to avoid:** Merge P-CI to `main` as its own PR, right after P-UPG and before any feature phase, then confirm `gh workflow run heavy.yml --ref <feature branch>` works. Any later change to the heavy workflow's inputs or jobs takes effect for dispatch only after it reaches `main` again, because the file on `main` sets the inputs and the file on the ref sets the jobs.

**Warning signs:** `gh workflow run` answers "workflow not found" or "could not find any workflows named …".

**Phase to address:** P-CI (merge order). The roadmapper should make P-CI a hard dependency of every feature phase.

---

### Pitfall 6: The milestone line has drifted from `main`

**What goes wrong:**
`origin/main` is 6 commits ahead of the milestone branch, among them motion 14.14 → 15.0.3 (#174) and the production and development dependency groups (#171, #172). The client-JS base, the LCP budget and any baseline measured on the milestone branch therefore describe code that is not on `main`. The v2.1 audit already hit "conflicts in the package files" when phase branches met `main` late.

**How to avoid:** Start P-UPG by merging `main` into the milestone line (merge commit, no rebase: planning docs cite SHAs). Measure the client-JS base and the LCP only after that. Repeat the merge after each monthly Dependabot batch lands on `main`.

**Warning signs:** `git log HEAD..origin/main` is not empty when a phase starts; `package-lock.json` conflicts at phase close.

**Phase to address:** P-UPG, then a standing step at the start of every phase.

---

### Pitfall 7: A failing `npm audit` turns `CI OK` red on unrelated work and holds production

**What goes wrong:**
Tim chose to fail `CI OK` on production high and critical advisories and on audit-call errors. Two failure modes follow:
- **Network or registry errors.** `npm audit` exits non-zero both when it finds vulnerabilities and when the advisory call fails. Intermittent `ENOAUDIT` failures that pass on a rerun are a known CI pattern ([audit-ci #75](https://github.com/IBM/audit-ci/issues/75)). The current step hides this: on an error, `.metadata` is missing, `[ ... -gt 0 ]` errors out, and the step stays green (19.1 IN-03). Once errors fail the gate, an npm registry incident blocks every PR and holds every production deploy. There are no bypass actors, so the only exits are disabling the ruleset or Force Promote.
- **A new advisory with no fix.** A high advisory published against `next` (or a production transitive) with no patched version yet turns `CI OK` red on every non-docs PR and on every merge commit until upstream ships a fix. A fix for something else can't merge either.

**How to avoid:**
- Parse `npm audit --omit=dev --json` (and a second call without `--omit=dev` for the dev warning). Treat a JSON `error` object, a missing `metadata`, or a non-JSON output as an *error*. Retry errors only, 3 times with backoff, and fail after that. Never retry or soften a real finding.
- Add a committed, reviewed exception list: GHSA id, package, reason and an expiry date of 30 days or less. A guard should fail on expired entries and on entries without a reason, with selftest cases. This is the escape hatch for "no fix exists", and it keeps the gate honest.
- Exercise the script with fixture JSON (findings, error, empty, dev-only) in the guard selftest, so the logic is covered without network calls.
- `dependency-review` (fail on moderate, PRs only) stays. It uses a different source (the GitHub API) and fails differently, so describe both in `scripts/README.md`.
- Recovery: "Re-run failed jobs" re-runs the failed job and the jobs that depend on it, which includes `ci-ok`.

**Warning signs:** a red `security-audit` whose log has no advisory table; the same advisory blocking more than one PR.

**Phase to address:** P-CI

---

### Pitfall 8: The test-count ratchet stays green while specs stop running anywhere

**What goes wrong:**
`test-count.mjs` counts `playwright test --list --reporter=json` over the *default config* and all its projects, as unique file plus title keys. It never asks whether a test runs anywhere. Slimming creates two false outcomes:
- **A false red, then a weakened guard.** If the heavy specs move into a second config (`playwright.heavy.config.ts`) and the default config shrinks to the smoke set, the e2e count drops and the ratchet fails. The tempting "fix" is to point the ratchet at the smoke listing, or to lower the baseline by hand. `--update` cannot lower it, but someone can edit the JSON.
- **A false green: de facto deletion.** A test that every project in every workflow excludes (through `grepInvert`, `testIgnore`, or a tag nobody's grep includes) still counts but never runs. That breaks "tests are rewritten, never deleted" without lowering any number.

**How to avoid:**
- Keep one Playwright config with projects (for example `smoke` using `grep: /@smoke/` on Chromium, plus the existing `chromium`, `firefox`, `webkit`, `visual-*` and `perf`). Prefer Playwright's `tag` option over title text, so titles and keys stay put. Smoke then *selects* tests and moves nothing.
- Add a ratchet assertion that the union of the heavy workflow's `--project` listings equals the full listing. In other words, every listed test runs in at least one heavy project. Give it a selftest case with an orphan spec.
- Do not move or rename spec files only to sort them into suites. Renames change keys, and each renamed key looks like a deletion plus an addition to anyone reading a diff of the count.

**Warning signs:** `test-count.baseline.json` edited by hand; a `guard:tests` change that adds `--project`; a heavy run whose test total is below the listing.

**Phase to address:** P-CI

---

### Pitfall 9: The Playwright container tag parity breaks in places PR CI no longer runs

**What goes wrong:**
`check-install-parity.mjs` rule 4 requires every `mcr.microsoft.com/playwright:vX.Y.Z-noble` string to equal the lockfile `@playwright/test` version. Dependabot can't edit those strings, so every Playwright PR (today #173, 1.66.1, superseding #165) stays red until somebody pushes the tag change onto it. After slimming:
- The tag lives in `ci.yml` (smoke), the heavy workflow, `visual-baselines.yml` (two places, including `PW_CONTAINER_TAG`), and as text in `e2e/perf/home-baseline.json`, which still names 1.64. The parity guard checks only strings. A tag that is wrong but still parity-valid, or an image that was never published, fails only in workflows that run by hand.
- The 1.66 upgrade brings Chromium 161, Firefox 162.0.1 and WebKit 27.2 (1.66.1 release notes). Chromium 161 can shift pixels, and that needs the zero-diff exception process (Tim approves, documented reason, per-slug checks). Issue #43967 was closed on 2026-11-09 as "fixed in the next FF roll". Removing the five `@firefox-43967` tags (the config comment still says seven) can only be checked by a Firefox run, and after the cut only the heavy suite has one.

**How to avoid:** Do the upgrade in P-UPG, **before** the CI cut. The full 3-engine CI and Visual Regression then validate it on every push, and the existing ci/** visual flow still works. Close #173 in favour of the phase branch, or push the tag commit onto it. Remove the tags and the `FIREFOX_ONLY_TAGS` entry, and fix the "seven" comment and the 1.64 reference. The last full-CI run on the old pipeline is then a known-good heavy baseline at a recorded SHA. Playwright 1.66's conditional `retries` rules are new: do not adopt them to hide crashes, because `--fail-on-flaky-tests` stays.

**Warning signs:** Dependabot Playwright PRs red on `parity`; a heavy run failing at "Initialize containers"; a Firefox leg still skipping five tests after the upgrade.

**Phase to address:** P-UPG

---

### Pitfall 10: View Transition morph (REGION-F4) that silently never forms, or breaks the existing photo morph

**What goes wrong:**
- **Duplicate names.** View transition names must be unique among rendered elements. If two elements share a name, the transition is skipped. A sticky mini plate (REGION-F1) that renders a second copy of the plate, a grid view (REGION-F2) that keeps `photo-{slug}` on its tiles while the sequence is also mounted, or lightbox thumbnails (REGION-F3) that reuse `photo-{slug}` all collide with the names that `FigureTransition` and `PhotoViewer` already own. The open-lightbox morph from v2.0 and v2.1 then stops working, and no test notices because visual tests don't capture motion.
- **SVG internals cannot be participants.** An inline SVG is captured as a single unit, so naming a `<g>` or `<circle>` inside the overview sheet does nothing (LOW confidence: community answer, not spec text). The overview markers are HTML `<Link>`s that wrap small SVGs (`OverviewSheet.tsx`), so the name has to go on the HTML element.
- **No pair when the destination isn't ready.** Next's guide (`node_modules/next/dist/docs/app/guides/view-transitions.md`) says the morph plays only when the destination renders in the same commit. "If the destination suspends into a fallback first, no pair forms." Region pages are rendered per request for the CSP nonce. Adding a `loading.tsx`, or a Suspense boundary around the plate, kills the morph. Without one, the click waits for a server round trip and then morphs, which can feel broken.
- **Back never animates.** Browser Back, swipe and `router.back()` skip view transitions (popstate). Lightbox close is a history traversal, which is expected; a "back to overview" link that should animate must be a forward `<Link>`.
- **Reduced motion and support.** The global `::view-transition-*` reduced-motion rule in `app/globals.css` must also cover the new names. Without support (old Safari, older Firefox) the navigation must work instantly.

**How to avoid:** Use one registry of view-transition name builders (`photo-`, `plate-`, `pin-`) with a unit test that no two surfaces on one route can render the same name at the same time. Use `share="morph" default="none"` on every named pair, per Next's guide, and keep the explicit `share` with `default="none"`. Write an e2e that checks `document.getAnimations()` or the `::view-transition-group(...)` pseudo-elements during the navigation, in Chromium smoke and in all three engines in the heavy suite, plus a reduced-motion variant that expects none. Re-run the existing lightbox morph test in the same phase.

**Warning signs:** a React dev warning about duplicate `ViewTransition` names; the lightbox open morph gone in a manual check; a morph that works in `next dev` but not in a production build.

**Phase to address:** P-MORPH. The name registry should exist before P-LAYOUT adds duplicate surfaces, so put it in P-LAYOUT's first plan.

---

### Pitfall 11: The sticky mini plate hides focus and breaks the LBOX-08 restore

**What goes wrong:**
`LightboxDialog.restoreFocus` reveals the trigger "inside the viewport below the sticky nav (`--nav-h`)". It knows about nothing else that is sticky. A mini plate stuck under the nav covers the restored trigger, and the 14-row matrix was tuned to land the focus ring "flush on the viewport bottom, 0 px spare" at 720x450. That fails WCAG 2.2 SC 2.4.11 (Focus Not Obscured), and Phase 14's fix regresses. The page already has one sticky element, the altimeter rail (`sticky top-[calc(var(--nav-h)+24px)]`, md and up), so a second one fights over the same column and stacking. Plain keyboard Tab through the sequence is also hidden under the sticky band unless `scroll-padding-top` grows with it.

**How to avoid:** Expose the mini plate's height as a CSS variable. Make the restore reveal and the `html` `scroll-padding-top` read `--nav-h` plus that variable. Hide the mini plate below a viewport height (720x450 is in the matrix) or move it out of the top band. Extend the LBOX-08 matrix to run with the mini plate visible. It is cross-engine, so it belongs in the heavy suite with one Chromium case in smoke. Don't let the mini plate duplicate SVG ids or `data-*` hooks (`data-region-row`, plate pin selectors from T-18-23): duplicate ids break `url(#…)` and `aria-labelledby`, and Playwright strict mode fails on locators that resolve to two elements.

**Warning signs:** the focus ring partly under a band after Escape; Playwright "strict mode violation: resolved to 2 elements"; axe reporting duplicate ids or landmarks.

**Phase to address:** P-LAYOUT

---

### Pitfall 12: The grid toggle reuses `?view=grid` on `/photos`, a permanent redirect

**What goes wrong:**
`proxy.ts` `legacyViewRedirect` answers `/photos?view=grid` (and `carousel`) with a **308 to the Zermatt region page** before render (Phase 18 D-03). Browsers may cache a 308 indefinitely. A REGION-F2 toggle that writes `?view=grid` on the overview would redirect visitors away, and even a later fix can't undo the redirect they already cached. On region pages, `?view=` is free but reads as the retired API.

**How to avoid:** Use a new parameter name on region pages only (for example `?layout=grid`, plus `?tag=` for PHOTO-F3), validated through a whitelist the way the route-log filters are (T-11-10). Add a proxy test that the new parameter never matches `legacyViewRedirect`. Change it with `router.replace(href, { scroll: false })`, the existing pattern: no history entries, so Back still closes the lightbox, and without `scroll: false` Next scrolls to the top. Canonicals already come from `alternates.canonical` with no query (`lib/metadata.ts`), so variants don't need `noindex`. Keep them out of the sitemap. Share already uses the canonical URL with no query (T-18-39), so a shared link drops the layout state by design; write that down rather than "fixing" it.

**Warning signs:** any new code that writes `view=`; a Playwright `toHaveURL` that expects `/photos/regions/zermatt` after a click on the overview.

**Phase to address:** P-LAYOUT

---

### Pitfall 13: Threshold-gated UI that no real data reaches (REGION-F3, PHOTO-F3)

**What goes wrong:**
The site has 11 photos in 3 regions, with Ortler and Saalfelden at 2 each. A thumbnail index "shown past a threshold" and tag filters "shown only when a filter splits the set" can be invisible on every live page. Then the code ships, client JS grows, and e2e, axe, visual and CLS checks never see the feature. The day Tim adds photos, untested UI appears on the live site and shifts the layout (CLS, plus visual diffs nobody planned for).

**How to avoid:**
- Keep each threshold and predicate in one exported pure function, with unit tests at threshold − 1, threshold and threshold + 1, and with a "real data today" test that pins which regions show the index and filters now. That test fails when the data changes and forces a review, like the `homeWaypointIds` injected-data test.
- Use component tests (Jest) with injected data for rendering, focus order and axe (`jest-axe` or an equivalent already in use). Don't add a fixture route to production.
- If no real region crosses the threshold, say so in the phase VERIFICATION and ask Tim whether the feature should ship dark or whether the threshold should be lower.
- Reserve the space the gated UI takes (or place it where it can't shift content) so it can't push CLS past 0.1 when it appears.
- Decide the filtered-set semantics up front: lightbox stepping, the end card, the thumbnail index and the altimeter rail ticks must all follow the same filtered set (or all ignore it).

**Warning signs:** coverage shows the gated branch only in unit tests; a "real data" test that nobody wrote; the lightbox stepping into photos the filter hid.

**Phase to address:** P-LAYOUT

---

### Pitfall 14: VIDEO-F2 multiplies the transfer cost that the 50 GB projection assumed

**What goes wrong:**
The Phase 19 projection is about 14,925 plays of the 3,336,485 B loop to 50 GB. It counts one play per view and rests on **0** recorded `/photos` views (re-projection due 2027-01-19). VIDEO-F2 adds more surfaces that can fetch MP4 bytes:
- loops autoplaying inline in the sequence (more plays per visit);
- clips in the lightbox. A full-screen clip tempts a larger encode, and each clip id needs its own byte cap (D-12); never raise the global 1.5 MiB cap;
- lightbox neighbour preloading. If stepping preloads the next slide and the next slide is a video, every step can fetch megabytes;
- Firefox possibly re-requesting the file on each loop pass (open in 19-RESEARCH);
- bots, which Vercel counts as Fast Data Transfer.

A Hobby overrun pauses the site, and a paused team "doesn't resume on its own" (19-TRANSFER, citing Vercel's fair-use page).

**How to avoid:** Schedule P-VIDEO after 2027-01-19 and start it with the re-projection, using the region pages' own 30-day views (check first that Analytics records them). Lightbox clips use `preload="none"` with a poster and play only on a user gesture; neighbour preloading excludes video. Reuse the same file URL wherever possible, so the immutable cache (`/media/:path*`) serves repeat plays. Keep the existing Save-Data and reduced-motion gates and the IntersectionObserver start. Pause loops when they are off screen. Re-test Firefox's loop requests in the heavy suite or by hand before adding loops. Each autoplaying loop needs its own reachable Pause control (WCAG 2.2.2), which is the same problem as the 1440x800 todo, so fix the todo in the same component first.

**Warning signs:** the Vercel usage page above about 1.6 GB per day (about 50 GB per 30 days); more than one MP4 request per view in a network log; a new clip file without its own cap row.

**Phase to address:** P-VIDEO (after the re-projection)

---

### Pitfall 15: Clips inside the photo sequence break the slug and route model

**What goes wrong:**
Lightbox stepping writes `/photos/{slug}` with `history.replaceState` (Tim's OQ1). Every slug has a page, an OG card, a JSON-LD `ImageObject`, a sitemap entry, an EXIF strip, zoom and hotspots. A clip slide has none of these. If clips get slugs, each needs a route, an OG image, JSON-LD `VideoObject` (Google expects its own properties, such as a thumbnail and an upload date), and a place in the pairwise-disjoint test of region ids, photo slugs and reserved segments (D-03). If clips get no slugs, stepping onto one has no URL to write, and Back and close semantics, the counter and the end card all need special cases.

**How to avoid:** Make this the first decision in P-VIDEO's discuss and spec step and record it in Key Decisions. Prefer "clips are not deep-linkable items, the lightbox shows them on the photo they belong to", unless Tim wants clip URLs. Extend the served-asset and telemetry guard and `clip:derive --check` to every new clip.

**Warning signs:** a plan that adds clips to the step list without naming the URL behaviour.

**Phase to address:** P-VIDEO

---

### Pitfall 16: The JSON-LD `license` misstates the rights of an all-rights-reserved photographer

**What goes wrong:**
Google's image metadata takes `license` as "a URL to a page that describes the license governing an image's use", and requires it for the Licensable badge. `acquireLicensePage` is recommended and may be a contact page ([Google image metadata](https://developers.google.com/search/docs/appearance/structured-data/image-license-metadata)). The pitfalls:
- pointing `license` at a Creative Commons URL, or at the homepage, which claims or implies rights Tim never granted;
- a rights page that claims "all rights reserved" over the whole page. The pages also show maps derived from swisstopo, BEV and Copernicus, whose terms are on `/sources`, so the rights page must limit itself to the photographs and the film;
- wording that drifts between the footer (`siteRights()`: current year), the viewer line ("© {capture year} Tim Lui, all rights reserved"), JSON-LD `copyrightNotice`, the new page and the OG cards;
- the badge inviting licence requests Tim doesn't want. Whether to add `acquireLicensePage` at all is Tim's call;
- marking up only some image instances: Google wants the markup "for every instance an image is used". `contentUrl` is the 2560 px WebP while the page serves a `<picture>` srcset, so check in the Rich Results Test and URL Inspection that Google ties the metadata to the indexed image (MEDIUM confidence).

**How to avoid:** Build the rights page first, then add `license` (the absolute URL of that page from `site.url`) and, if Tim agrees, `acquireLicensePage` (the contact page, which can carry the PHOTO-F1 `?photo=` prefill). Pin each node in `lib/__tests__/json-ld.test.ts`; those tests are rewritten, not deleted. Have Tim approve the page text word for word, as with D-20. Add the route to the sitemap, metadata, the production audit gate route list, smoke, and visual baselines (dispatch, then Tim commits the PNGs).

**Warning signs:** `license` that isn't on `www.tlui.de`; a rights page that doesn't mention the third-party map data; Rich Results Test warnings.

**Phase to address:** P-RIGHTS

---

### Pitfall 17: "Ask about this photo" leaks data, invites spam or echoes input

**What goes wrong:**
- **Reflecting free text.** `/contact?message=…` or `?subject=…` lets anyone craft a link that prefills arbitrary text, a spam or phishing vector, and it echoes request input. The proxy already refuses to echo unknown slugs for that reason.
- **Trusting client-supplied titles** in the email. Resend takes a JSON subject, so header injection is unlikely, but an unescaped title in the HTML template is still an injection point.
- **Prefilling the message textarea.** "About photo X:" can satisfy `messageMin` on its own, so the honeypot and limiter receive near-empty messages, and Tim's inbox fills with them.
- **CSRF and origin flows broken** by the new entry point (for example, a token fetched only on some mounts).
- **Query strings in caches and logs.** Every `/contact?photo=…` is its own network-first navigation entry in the service worker, and the query reaches analytics.

**How to avoid:** Pass only `?photo=<slug>`. Validate it on the server against the photo slug set (a zod enum from `data/`). On a miss, drop it silently (no echo, no error). Resolve the title on the server. Show it as a read-only "Regarding: {title}" line with a hidden field the API re-validates as the same enum, never as text in the message. Keep `messageMin`, the honeypot, the origin check and the Upstash limit unchanged. Add Jest cases for an unknown slug, an over-long value, a control character and a repeated parameter, plus an e2e from the lightbox button to a submitted form with the slug in the request.

**Warning signs:** `searchParams.get('message')` anywhere; the email template printing a value that came from the request body without the enum check.

**Phase to address:** P-RIGHTS

---

### Pitfall 18: The country-borders dataset brings licence, scale and politics problems (REGION-F5)

**What goes wrong:**
- **Licence.** GISCO and EuroGeographics country data is non-commercial and requires a "© EuroGeographics" notice ([Eurostat GISCO administrative units](https://ec.europa.eu/eurostat/web/gisco/geodata/administrative-units)). A professional portfolio is arguably commercial use. Natural Earth is public domain and needs no credit ([Natural Earth disputed boundaries policy](https://www.naturalearthdata.com/about/disputed-boundaries-policy/)), but this project credits every source on `/sources` and in the sheet margin, so add it there anyway.
- **Disputed borders inside the overview window** (5–17° E, 43–49° N in `fetch-overview.mjs`):
  - **Mont Blanc.** France and Italy disagree over the summit area and the Dôme du Goûter (about 65 ha and 10 ha; LOW confidence on the figures). The overview labels Mont Blanc with the IGN height.
  - **Lake Constance.** There is no agreed border in the lake.
  - **Slovenia–Croatia** (the Piran Bay area, inside the window).
  - **Glacier-driven changes** to the Swiss–Italian line near Zermatt.

  Natural Earth draws de facto lines, marks disputes and offers point-of-view variants since v5, but says its coverage of disputes is incomplete.
- **Projection and scale.** The overview uses its own equirectangular grid (standard parallel 46.5°) built in `fetch-overview.mjs`. Borders projected any other way (EPSG:3035, as the Saalfelden plate uses) are offset from the contours. Borders at 1:10m are fine at overview scale but must never appear on a local plate.
- **Byte budget.** The overview is 14,302 B brotli against a 30,000 B budget. Unclipped, unsimplified borders can take most of the rest.

**How to avoid:** Choose Natural Earth 1:10m admin-0 boundary lines (de facto). Clip to the window, simplify, and project with the *same* function the overview build uses: one shared module, plus a test that puts a known border point (for example the CH–IT–FR tripoint near Mont Dolent) on the expected pixel. Draw lake borders as no line, or dashed with a note. Avoid a solid border through the Mont Blanc summit. Have Tim sign off the disputed-area rendering, and record the decision. Add the build to `terrain:build --check` (data:check) with a byte budget test. Credit the source verbatim on `/sources`.

**Warning signs:** a border offset from contour features such as lakes and summit markers; overview brotli above about 20 KB; a licence line with "non-commercial" in it.

**Phase to address:** P-BORDERS

---

### Pitfall 19: Every feature pushes client JS past a cap that is already 9 B from the limit

**What goes wrong:**
Client JS is 9 B under the Phase 19 cap. Even the footer link to the new rights page grows client JS: `SiteFooter` renders inside the client-rendered `global-error`, and `lib/site-rights.ts` says everything it imports "ships in a client chunk". Resetting the base *after* features land hides the growth, which defeats the cap.

**How to avoid:** Reset the base in P-UPG, after the `main` merge (motion 15 changes the bundle) and before any feature. Record the measured bytes, the commit and the method as a Key Decision. Give each feature phase its own budget line: CSS-only `position: sticky`, server-rendered borders, and filters and grid as `<Link>` navigations with server-read params all cost close to 0 B. Measure chunk by chunk, so a new dependency or an accidental `'use client'` boundary shows up by name.

**Warning signs:** a new `'use client'` at a page or layout level; a cap raised in the same commit that adds the feature.

**Phase to address:** P-UPG (base). Every feature phase checks its own budget.

---

## Moderate Pitfalls

### Pitfall 20: Monthly Dependabot grouping and security updates

**What goes wrong and how to avoid it:**
- `groups` default to `applies-to: version-updates` ([Dependabot options reference](https://docs.github.com/en/code-security/dependabot/working-with-dependabot/dependabot-options-reference)), so security PRs stay individual and immediate unless a `security-updates` group exists. If one is added, keep `@playwright/test` excluded there too, or a single security bump turns the whole group red on parity.
- `open-pull-requests-limit` applies to version updates only (security updates have a fixed limit of 10), and `update-types` ignores do not block security updates. The existing majors-ignore for `next`, `react`, `eslint` and `typescript` therefore won't stop a security PR. Expect one now and then.
- The repo-level "Dependabot security updates" toggle (currently `enabled: true`, `paused: false`) is what keeps security updates immediate, not `dependabot.yml`. Re-check it at P-CI close.
- `monthly` runs on the 1st. The first run after the change (2027-01-01) can bring one large group. With slim CI that group passes Chromium smoke only, so run the heavy suite on its branch before merging (Pitfall 4).
- The `github-actions` ecosystem is still weekly. Move it to monthly too if Tim means "all of Dependabot".
- Commit titles read `chore(deps)(deps):` and `chore(deps-dev)(deps-dev):` (for example #173 and #174): `include: "scope"` adds the scope a second time on top of the prefix. Fix this while editing the file.
- Changing `groups` can make Dependabot close and reopen existing PRs. Expect churn on the first run.

**Phase to address:** P-CI

### Pitfall 21: Deleting `ci/*` branches that history still cites

**What goes wrong:** origin holds 21 `ci/*` branches (`ci/13-pw165` … `ci/19.1-03`). Planning files cite them: `ci/15-16` in 11 files, `ci/13-pw165` in 8, and `ci/13-pw165` is an open audit item. Deleting a branch whose commits never reached `main` breaks `tree/ci/...` links. The commits then hang only on GitHub's retention of unreachable objects. Open PRs right now come from `dependabot/...` and `chore/v2.1-milestone-close`, not from `ci/*`, but check again on the day.

**How to avoid:** Get Tim's explicit OK (PROJECT.md requires it). For each branch: check `gh pr list --head <branch> --state open` is empty, and run `git merge-base --is-ancestor <tip> origin/main`. Tag any tip that isn't merged (`archive/ci/<name>`) before deleting it. A tag push doesn't start `ci.yml`, because `push.branches` is set, so tag pushes don't match. Keep the `ci/**` trigger (Pitfall 2 needs it). Rewrite `e2e/visual/README.md`, whose `ci/07-NN` force-push flow no longer applies: force pushes to `ci/*` are blocked in auto mode, and Visual Regression no longer runs on `ci/**`.

**Phase to address:** P-CI

### Pitfall 22: A slow or flaky smoke suite holds production

**What goes wrong:** Smoke runs on every push to `main`, and `CI OK` gates the Vercel promotion. A flaky smoke test with `--fail-on-flaky-tests` blocks releases. A smoke job that rebuilds the app through `webServer` (`npm run build && npm run start`), on top of the container pull and `npm ci`, misses the 5-minute target, and the production hold grows.

**How to avoid:** Choose deterministic tests: every route returns 200 with no console errors or CSP violations, axe passes on key pages, the lightbox intercept opens and closes (this Next feature is the most likely to break on monthly `next` minors), unknown slugs 404 without echoing them, CLS stays at or below 0.1 on the region page, and the service worker registers. Build once: either one job builds and runs smoke against `next start` (the config already has a reuse path), or smoke downloads the `nextjs-build` artifact. Stay in the Playwright container: `--with-deps` once used 55 of 60 minutes. Set `timeout-minutes` (rule 16). Measure wall time on 3 runs before calling the target met.

**Phase to address:** P-CI

### Pitfall 23: Guard and selftest updates fall behind the new shape

**What goes wrong:** `check-ci-gate.mjs` changes (new rules for D-02, concurrency and skip markers; removed jobs) land without selftest cases, which repeats 19.1 WR-05 ("some failures have no selftest case"). The guard's stated limits (AR-19.1-03: flow-map jobs, escaped names) also apply to the new `heavy.yml`, because rule 5 scans every workflow and fails a workflow whose jobs it cannot read.

**How to avoid:** Write one selftest case per new rule and per removed job (the 285 cases rise accordingly). Write `heavy.yml` in the same plain block style as `ci.yml`. Close WR-05 in the same plan.

**Phase to address:** P-CI

### Pitfall 24: Grid view and filters load every image at once

**What goes wrong:** A grid shows all of a region's photos above or near the fold. Eager images, or a missing or too-large `sizes` value, inflate LCP (the photo page is already at 4,128 ms) and transfer. A layout preference kept in `localStorage` makes the server render the sequence and the client then switch to grid: a flash plus CLS.

**How to avoid:** Read the layout on the server from the URL (Pitfall 12). Use the smallest tile derivatives with `loading="lazy"` beyond the first row, and a correct `sizes`. Add grid-view cases to the CLS and LCP checks.

**Phase to address:** P-LAYOUT

### Pitfall 25: An LCP budget enforced where it cannot be stable

**What goes wrong:** Enforcing the photo-page LCP budget in per-PR CI flakes, because container timing is noisy. A budget set from a single run is either too tight or meaningless.

**How to avoid:** Use the HOME-08 pattern: an on-demand `perf` project in the heavy or baselines workflow, a median of 5 runs, and a budget with headroom over the measured 4,128 ms, recorded with the container tag. Use Vercel Speed Insights field data as a cross-check, not as the gate.

**Phase to address:** P-UPG (set the budget). P-LAYOUT and P-VIDEO re-measure.

### Pitfall 26: Fixing CodeQL alerts by weakening tests

**What goes wrong:** All 11 open alerts sit in tests, the guard selftest and one offline script (`js/bad-code-sanitization` ×4 in `selftest.mjs`, `js/redos` ×3, the sanitization rules in `not-found.spec.ts`). A "fix" that changes a test regex can weaken what the test proves. `not-found.spec.ts` checks the no-echo 404 guarantee.

**How to avoid:** Fix a real defect, such as the `fetch-trails.mjs` sanitization, in code. For test-only patterns, either rewrite them with a parser and keep the assertion strength, or dismiss them with GitHub's "used in tests" reason and a comment. Never delete a test (ratchet). Keep `heavy.yml` free of new Actions alerts: inputs go through `env` and never into `run:`, as `visual-baselines.yml` already does, with `permissions: contents: read`.

**Phase to address:** Tech-debt plans (any phase; P-RIGHTS is light enough)

---

## Minor Pitfalls

### Pitfall 27: The Pause-button fix shifts the region header

**What goes wrong:** Moving the button onto the first screen at 1440x800 changes the region header layout, so every region-page baseline (dark and light) changes.

**How to avoid:** Add a Playwright assertion that the button's bounding box is inside the viewport at 1440x800, 1366x650 and 720x450. Re-baseline through dispatch, then Tim commits the PNGs. Do it before VIDEO-F2 adds more loops.

**Phase to address:** P-VIDEO, first plan

### Pitfall 28: Stale codebase maps mislead the planners

**What goes wrong:** `.planning/codebase/CONCERNS.md` and `TESTING.md` are dated 2026-02-16 (they still mention `legacy-peer-deps`, in-memory rate limiting, Playwright 1.58 and three e2e files). Planners who read them as current plan against a codebase that no longer exists.

**How to avoid:** Re-run `/gsd-map-codebase`, or label the two files as historical, before the first feature phase.

**Phase to address:** P-UPG

### Pitfall 29: The schedule pause also stops the weekly heavy run

**What goes wrong:** GitHub disables scheduled workflows on public repos after 60 days without repository activity. That would stop both the keep-alive and the new weekly heavy run.

**How to avoid:** List both in `scripts/README.md` with the re-enable steps.

**Phase to address:** P-CI

### Pitfall 30: Thumbnail clicks add history entries

**What goes wrong:** A thumbnail index click implemented as `router.push`, or as a `<Link>` without replace, adds history entries. Back then no longer closes the lightbox (OQ1).

**How to avoid:** Use the existing `replaceState` stepping path.

**Phase to address:** P-LAYOUT

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|---|---|---|---|
| Heavy suite "when someone remembers" | Fast PRs, no process | Regressions pile up; nobody can tell which commit caused them; baselines rot | Never. Tie it to phase gates and a weekly schedule |
| Widening the `ci-ok.jq` skip list to fit a new job shape | Green `CI OK` quickly | The only required check passes jobs that never ran | Never |
| `npm audit … \|\| true`, or treating errors as warnings | No red CI during npm incidents | A blind gate, which is what 19.1 IN-03 already found | Never. Retry errors and fail after 3 tries |
| Resetting the client-JS base after features | The cap passes | The cap measures nothing | Only at milestone start, recorded as a Key Decision |
| Threshold UI with no real-data test | Ships faster | Untested UI appears on the live site when photos are added | Never. Pin today's state in a test |
| Raising the global 1.5 MiB clip cap | One line | Every MP4 can silently grow | Never (D-12). Add a cap per clip |
| Prefilling free text from the query | Flexible links | A spam and echo vector | Never. Use a slug enum only |
| Deleting `ci/*` branches without tagging | Tidy origin | Dead links in 20+ planning files | Only for tips already merged into `main` |

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|---|---|---|
| GitHub ruleset (`CI OK`, app 15368) | A second workflow or a manual `ci.yml` run posting `CI OK` | One `CI OK`, only from `ci.yml` on `push` and `pull_request`; guard D-02 |
| GitHub required checks | Workflow-level `paths:` on `ci.yml` (leaves the check Pending) | Keep the `changes` job; path filters are fine on non-required `heavy.yml` |
| Vercel Deployment Checks | Renaming `CI OK`, or reusing job names across workflows (documented race) | Literal `CI OK`; unique job names; prove the hold after the P-CI merge |
| GitHub `concurrency` | Grouping `main` by ref (the pending run gets cancelled) | No concurrency, or `main` keyed by `github.sha` |
| `workflow_dispatch` | Expecting to dispatch a workflow that only exists on a phase branch | Merge P-CI to `main` first |
| Dependabot | Expecting `dependabot.yml` to control security PRs | Security updates follow the repo toggle; `applies-to` defaults to version updates |
| npm audit | One exit code for both findings and errors | Parse the JSON; retry errors only; keep an expiring exception list |
| Next 16.5 View Transitions | A `loading.tsx` on the destination; expecting Back to animate | Same-commit render; forward `<Link>` for animated returns |
| Google image metadata | A CC URL as `license` | `license` = the rights page on `www.tlui.de`; `acquireLicensePage` only if Tim agrees |
| Natural Earth or GISCO | GISCO's non-commercial terms; a projection that doesn't match the overview grid | Natural Earth (public domain), projected with the overview's own function |

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|---|---|---|---|
| Video on several surfaces | Vercel transfer climbing; more than one MP4 per view | `preload="none"` in the lightbox, no video neighbour preload, the same file URL, the re-projection first | About 497 plays a day gets to 50 GB in 30 days |
| Grid loading all tiles eagerly | LCP rising above the 4,128 ms baseline | Lazy loading beyond the first row; correct `sizes` | Already at the current photo count |
| Unclipped borders in the overview SVG | Overview brotli near 30 KB | Clip, simplify, add a budget test | One unclipped NE 10m layer |
| Smoke rebuilding the app | Wall time above 5 minutes; a longer production hold | Build once, reuse it | Immediately |

## Security Mistakes

| Mistake | Risk | Prevention |
|---|---|---|
| A manual start re-added to `ci.yml` | A green `CI OK` without the dependency review on a PR head | A guard rule for D-02 |
| Reflecting `?message=` or `?title=` on `/contact` | Crafted spam and phishing links; an echo surface | A slug enum, resolved on the server, dropped silently on a miss |
| `heavy.yml` interpolating inputs into `run:` | Script injection (CodeQL Actions alert) | Pass inputs through `env`, as `visual-baselines.yml` does |
| An audit gate with no exception path | Pressure to disable the gate during an unfixable advisory | A reviewed, expiring exception list with a guard |
| A JSON-LD `license` claiming the wrong rights | Misrepresented rights; spammy-markup risk | Tim approves the rights page text; maps excluded |

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---|---|---|
| A sticky mini plate on short windows | Content and focus hidden at 720x450 | Hide it below a height; scroll padding plus the restore offset |
| A filter that hides photos while the lightbox steps through all of them | Disorienting counts and steps | One filtered set for the sequence, stepping, the index and the rail |
| A morph that waits for the server | The click seems to do nothing, then something jumps | Keep the pin's hover and active state; accept the instant fallback; test in a production build |
| Autoplay loops in the sequence without Pause | Motion sickness; WCAG 2.2.2 | A Pause control per loop; reduced motion and Save-Data gates |
| Disputed borders drawn as solid lines | Takes a political side on a photo site | De facto lines, lake borders left out, a Tim-approved style |

## "Looks Done But Isn't" Checklist

- [ ] **Slim CI:** a push to a `ci/20-*` branch shows the push path green, and after the merge the Vercel hold was observed and released on the merge commit.
- [ ] **Heavy workflow:** it is on `main`, can be dispatched against a feature branch, the weekly schedule fired once, `check-visual-run.mjs` finds it, and `e2e/visual/README.md` is rewritten.
- [ ] **Guards:** there are rules plus selftest cases for D-02, concurrency, skip markers and removed jobs; the test-count union assertion exists; the parity guard sees every container tag.
- [ ] **Audit:** fixture JSON covers findings, error, empty and dev-only; the retry is proven by a simulated error; the exception list guard has expiry cases.
- [ ] **Dependabot:** the repo toggle is still enabled; Playwright is excluded from every group; the doubled scope is fixed; the github-actions schedule matches Tim's intent.
- [ ] **Branch cleanup:** each deleted branch was either merged or tagged first, and Tim's OK is quoted in the plan summary.
- [ ] **Playwright 1.66:** the five `@firefox-43967` tags and the config entry are gone, Firefox ran them green, the re-baseline was approved by Tim, and the 1.64 reference is fixed.
- [ ] **REGION-F4:** the morph is verified in a production build in all three engines; the reduced-motion case shows none; the lightbox morph still works.
- [ ] **REGION-F1:** the LBOX-08 matrix passes with the mini plate visible, and there are no duplicate ids or `data-*` hooks.
- [ ] **REGION-F3 and PHOTO-F3:** there are threshold boundary tests, the "real data today" test exists, and the VERIFICATION says whether any live page shows them.
- [ ] **SEO-F1:** the Rich Results Test passes on a photo page and a region page; the route is in the sitemap, smoke, the audit gate and the baselines.
- [ ] **PHOTO-F1:** an unknown slug is dropped silently; the message text is never prefilled; the API re-validates the slug.
- [ ] **REGION-F5:** a border pixel test exists, the overview budget passes, the source is on `/sources`, and Tim signed off the disputed areas.
- [ ] **VIDEO-F2:** the re-projection is done after 2027-01-19, each clip has its own cap, the lightbox preloads no video, and every loop has a Pause control.

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---|---|---|
| Production held (no `CI OK` on the merge commit) | LOW | `gh run rerun` for the merge SHA, or Force Promote in Vercel when the commit is known good; then fix the cause |
| `CI OK` red from an audit error | LOW | Re-run failed jobs, which re-runs `ci-ok` too |
| `CI OK` red from a new unfixable advisory | LOW | Add an exception entry with an expiry, in a reviewed PR |
| Heavy suite red after weeks of not running | MEDIUM | Bisect over the run SHAs recorded in VERIFICATION files; that is why they are recorded |
| A wrong 308 shipped | HIGH | Browsers may keep the cached redirect; only a new URL fixes it, so prevent it |
| A branch deleted while history still cites it | MEDIUM | Restore from a local clone or the tag; GitHub keeps unreachable commits only for a limited time |
| A Vercel Hobby pause from transfer | HIGH | Up to 30 days offline; prevent it with the re-projection and preload rules |

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---|---|---|
| 1 Heavy suite inside `ci.yml` | P-CI | A guard rule for D-02 plus selftest; `ci.yml` `on:` has push and pull_request only |
| 2 Production held without `CI OK` | P-CI | `ci/20-*` push proof; Vercel hold observed on the P-CI merge |
| 3 Concurrency cancelling `main` | P-CI | No concurrency, or a SHA-keyed group; guard case |
| 4 Heavy drift and dropped engines | P-CI, then every phase | A heavy run id in each VERIFICATION; the weekly schedule fired |
| 5 Dispatch needs `main` | P-CI | `gh workflow run` against a feature branch succeeds |
| 6 Milestone line behind `main` | P-UPG, every phase | `git log HEAD..origin/main` is empty at phase start |
| 7 Audit gate flakiness | P-CI | Fixture selftest; exception list guard |
| 8 Ratchet blind spot | P-CI | Union-of-projects assertion plus orphan selftest |
| 9 Container tag parity and 1.66 | P-UPG | Full 3-engine CI plus visual green on 1.66 before the cut |
| 10 Morph never forms or collides | P-LAYOUT (registry), P-MORPH | Name uniqueness test; animation e2e in a production build |
| 11 Sticky hides focus | P-LAYOUT | LBOX-08 matrix with the mini plate |
| 12 `?view=grid` 308 | P-LAYOUT | Proxy test for the new parameter |
| 13 Threshold UI dead code | P-LAYOUT | Boundary plus real-data tests |
| 14 Video transfer | P-VIDEO | Re-projection document; network log shows one MP4 per view |
| 15 Clip slugs | P-VIDEO | Decision recorded before planning |
| 16 JSON-LD `license` | P-RIGHTS | Rich Results Test; Tim-approved text; json-ld tests |
| 17 Contact prefill | P-RIGHTS | Jest cases for bad input; e2e |
| 18 Borders | P-BORDERS | Pixel test, byte budget, `/sources` credit, Tim sign-off |
| 19 Client-JS cap | P-UPG | A recorded base; per-phase budget lines |
| 20 Dependabot | P-CI | Toggle check; first monthly run reviewed |
| 21 `ci/*` deletion | P-CI | Merged-or-tagged check per branch |
| 22 Smoke speed and flake | P-CI | 3 timed runs at 5 minutes or less; 0 flaky |
| 23 Guard selftests | P-CI | Selftest count up; WR-05 closed |
| 24 Grid loading | P-LAYOUT | CLS and LCP grid cases |
| 25 LCP budget | P-UPG | On-demand perf median of 5 |
| 26 CodeQL | Any (tech debt) | 0 open alerts, or dismissed with a reason; test count unchanged or higher |

## Sources

Repo (HIGH, direct inspection): `.github/workflows/ci.yml`, `visual-baselines.yml`, `.github/dependabot.yml`, `scripts/guards/check-ci-gate.mjs` (rules 1–18, no rule on `workflow_dispatch`), `scripts/ci/ci-ok.jq`, `scripts/ci/check-visual-run.mjs`, `scripts/guards/test-count.mjs`, `check-install-parity.mjs`, `playwright.config.ts`, `proxy.ts` (`legacyViewRedirect`, `buildCsp`), `components/photos/LightboxDialog.tsx`, `region/FigureTransition.tsx`, `overview/OverviewSheet.tsx`, `lib/json-ld/content.ts`, `lib/site-rights.ts`, `public/service-worker.js`, `scripts/terrain/fetch-overview.mjs`, `.planning/PROJECT.md` (Key Decisions), `.planning/milestones/v2.1-MILESTONE-AUDIT.md`, `19-TRANSFER.md`, `19.1-CONTEXT.md` (D-02); `git log HEAD..origin/main`; `gh pr list`; `git ls-remote` (21 `ci/*` branches); `gh api` (security updates enabled, 11 CodeQL alerts).

External (MEDIUM unless noted; official docs read 2026-12-26):
- [GitHub: control the concurrency of workflows and jobs](https://docs.github.com/en/actions/writing-workflows/choosing-what-your-workflow-does/control-the-concurrency-of-workflows-and-jobs): one pending run per group, `queue: max`
- [GitHub: events that trigger workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows): dispatch needs the default branch; schedule delays at the top of the hour; the 60-day pause
- [GitHub: troubleshooting required status checks](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks): filtered workflows stay Pending; conditional skips report Success
- [GitHub: workflow cancellation](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-cancellation): `always()` runs after a cancel
- [GitHub: Dependabot options reference](https://docs.github.com/en/code-security/dependabot/working-with-dependabot/dependabot-options-reference): `applies-to`, the PR limits, monthly on the 1st, cooldown
- [GitHub: controlling dependencies updated](https://docs.github.com/en/code-security/how-tos/secure-your-supply-chain/manage-your-dependency-security/controlling-dependencies-updated): `update-types` doesn't affect security updates
- [Vercel: Deployment Checks](https://vercel.com/docs/deployment-checks) (updated 2026-12-08): name matching, the duplicate-name race, Force Promote
- [Google: image metadata in Google Images](https://developers.google.com/search/docs/appearance/structured-data/image-license-metadata): `license` and `acquireLicensePage`
- [web.dev: same-document view transitions are Baseline](https://web.dev/blog/same-document-view-transitions-are-now-baseline-newly-available): Firefox 144 without types
- Next.js 16.5.1 bundled guide `node_modules/next/dist/docs/app/guides/view-transitions.md` (HIGH: version-matched): same-commit pairing, popstate, `share`/`default`
- [MDN: view-transition-name](https://developer.mozilla.org/docs/Web/CSS/view-transition-name): unique names; SVG-internal capture (LOW, community answer)
- [Natural Earth: disputed boundaries policy](https://www.naturalearthdata.com/about/disputed-boundaries-policy/): de facto lines, POV variants, public domain
- [Eurostat GISCO: administrative units](https://ec.europa.eu/eurostat/web/gisco/geodata/administrative-units): non-commercial, © EuroGeographics
- Mont Blanc border dispute (LOW: secondary sources; check before writing any copy): [Wikipedia: Mont Blanc](https://en.wikipedia.org/wiki/Mont_Blanc), [CNES Géoimage](https://cnes.fr/index%2ephp/geoimage/france-italie-suisse-mont-blanc-un-massif-transfrontalier-entre-desaccords-frontaliers-laboratoire)
- Playwright: `gh issue view 43967` (closed 2026-11-09, "fixed in the next FF roll"); `gh release view v1.66.0` and `v1.66.1` (browser versions, conditional retries) (HIGH, primary)
- [IBM/audit-ci #75](https://github.com/IBM/audit-ci/issues/75): intermittent `ENOAUDIT` in CI (LOW, community)

---
*Pitfalls research for: v2.2 Survey Refinements (slim CI, photo features, tech debt) on the live tlui.de portfolio*
*Researched: 2026-12-26*
