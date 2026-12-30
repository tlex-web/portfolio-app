# Requirements: Portfolio App

**Defined:** 2026-12-26
**Core Value:** A portfolio that is visually memorable and distinctive (not another generic Tailwind site) while being stable and well-maintained under the hood.

## v2.2 Requirements

Requirements for milestone v2.2 Survey Refinements. Each maps to exactly one roadmap phase. IDs continue the earlier numbering (`milestones/v2.1-REQUIREMENTS.md`, `milestones/v2.0-REQUIREMENTS.md`, `milestones/v1.0-REQUIREMENTS.md`); the new CI category starts at 01. Research: `.planning/research/SUMMARY.md`.

### CI Pipeline

- [x] **CI-01**: Every pull request and every push to `main` runs only lint, type-check, unit tests, one build with the Chromium smoke suite, the security audit and (on pull requests) the dependency review, all feeding one `CI OK`. A code pull request gets its `CI OK` within 7 minutes and with at most 12 job-minutes in each of three timed runs (62 job-minutes and about 21 minutes before), and a docs-only pull request stays on its fast path
- [x] **CI-02**: `CI OK` stays the only required check on `main` and the Vercel production gate: after a merge, production waits for the merge commit's own `CI OK` and is promoted when it turns green, observed on a real merge
- [x] **CI-03**: The smoke suite is chosen from existing tests by a `@smoke` tag and covers every route including the 404 (no console errors, CSP violations or failed requests), axe on the key pages, the main journeys (overview to region, region to lightbox with a step and Escape returning focus, the contact error summary) and the Home poster under reduced motion. A failing smoke test fails `CI OK`, and a test pins the minimum smoke list so it can't shrink unnoticed
- [x] **CI-04**: The full suite (every Playwright test in Chromium, Firefox and WebKit, the visual regression and the budget specs) runs from its own workflow that is started by hand only and never reports `CI OK`. A written list says when to run it: before upgrades and Dependabot majors, after risky changes and once at every feature phase's close, recorded with run id and SHA. No test is deleted and the test-count ratchet still counts every test
- [x] **CI-05**: The visual baseline workflow and the zero-diff tooling (`scripts/ci/check-visual-run.mjs`, `e2e/visual/README.md`) work against the full-suite workflow
- [x] **CI-06**: The security audit fails `CI OK` on a high or critical advisory in production dependencies and when the audit call itself fails (after retrying call errors only); findings in development dependencies are warnings. Fixture selftests prove each case, and the phase decides what happens to an advisory with no fix
- [x] **CI-07**: Dependabot opens grouped version-update pull requests once a month for npm and GitHub Actions, security updates still arrive immediately, Playwright stays in its own pull request, and the deprecated `reviewers` key is gone
- [x] **CI-08**: The leftover `ci/*` branches on origin are deleted after Tim's explicit OK at that point (any tip not on `main` is tagged first), and the `ci/**` push trigger stays

### Repo Safety

- [x] **GUARD-11**: The `CI OK` guard enforces the new pipeline: `ci.yml` starts only on `push` and `pull_request` (no manual start), no `concurrency` setting can cancel a run on `main`, and no other workflow reports `CI OK`; every new rule has selftest cases
- [x] **GUARD-12**: Every failure message of `check-ci-gate.mjs` has a selftest case (closes 19.1 WR-05)

### Toolchain & Budgets

- [x] **DEPS-07**: The milestone line includes `main`'s Dependabot updates since the v2.1 close tip (motion 15.0.3, Next 16.5.3 and the rest), with the full three-engine CI and visual regression green on it
- [x] **DEPS-08**: Playwright is upgraded to 1.66.x together with every container tag in one commit and re-baselined alone before any intended visual change; the `@firefox-43967` tags are removed once Firefox passes those five tests, or kept with a recorded reason
- [x] **DEPS-09**: The development-only npm advisories are fixed where an update or override exists; any left are recorded with a reason
- [x] **PERF-03**: Client JS is measured by a committed script against a new base and cap, set after the upgrades and before any feature adds client code, with a per-feature allowance; exceeding the cap fails CI
- [x] **PERF-04**: The photo page has an LCP budget (median of five runs on the on-demand perf profile) that the full suite enforces

### Cleanup

- [x] **CLEAN-02**: The 11 open CodeQL alerts are fixed, or dismissed in GitHub with a recorded reason
- [x] **CLEAN-03**: The production limit probe prints which request got the 429 and its `Retry-After` value
- [ ] **CLEAN-04**: `e2e/photos-lightbox.spec.ts` is Prettier-clean
- [x] **CLEAN-05**: The R3F `THREE.Clock` warning is re-checked upstream: gone after an upgrade, or kept with a recorded reason
- [x] **CLEAN-06**: The unrun real-Safari Tab check in `WINDOWS.md` is run, or retired with Tim's recorded reason
- [ ] **DATA-16**: A region's plate placement on the overview comes from its data, so a further region needs no hand-written row like today's `DIAGONAL_REGION_PLATES`
- [x] **SEO-05**: The Home and default meta descriptions describe the Alps-wide album, not only "the Matterhorn region"

### Region Pages

- [x] **VIDEO-04**: On region pages, the header picture or loop and its 44 px control row fit on the first screen at 1440 × 800 and on other low windows (from the 2026-12-19 todo), with CLS still 0, `sizes` following the new width and phones keeping the full-bleed picture
- [x] **REGION-08**: A sticky mini plate beside the region sequence marks where the current photo was taken, and it never covers the focus restored after the lightbox closes (REGION-F1)
- [x] **REGION-09**: Visitors can switch a region page to a grid (contact sheet) of uncropped tiles in altitude order and back; the choice lives in the URL (`?layout=grid`, never `?view=`) without adding history entries, and works by keyboard and screen reader (REGION-F2)
- [x] **PHOTO-09**: Tag filters appear on a region page only when a filter splits that region's photos under one fixed rule, keep their state in the URL, and are tested with injected data while no live region meets the rule (PHOTO-F3)

### Lightbox, Enquiry & Rights

- [ ] **LBOX-10**: Once a region passes a photo threshold (one constant, about 12), the lightbox offers a thumbnail index of that region; below it the index is not shown, and injected-data tests cover both sides (REGION-F3)
- [ ] **PHOTO-10**: "Ask about this photo" on the photo page and in the lightbox opens Contact with that photo named in its own field, taken from a validated slug only; no free text travels in the URL, and the contact API validates the slug (PHOTO-F1)
- [ ] **SEO-06**: An image-rights page at `/image-rights` states the all-rights-reserved terms and how to ask for a licence, in wording Tim approves, and is linked from the site and listed in the sitemap and the offline catalog (SEO-F1)
- [ ] **SEO-07**: Every photo's JSON-LD, on its photo page and in its region gallery, carries `license` pointing at `/image-rights` and, if Tim agrees, `acquireLicensePage` pointing at the prefilled contact URL; the tests that pin the old absence of `license` are rewritten, not deleted (SEO-F1)

### Overview

- [ ] **REGION-10**: The overview map shows country borders from a public-domain or suitably licensed dataset (research points to Natural Earth 1:10m), within the overview size budget, drawn as Tim decides for lakes and disputed areas, with a credit where the licence asks for one (REGION-F5)
- [ ] **REGION-11**: Choosing a region on the overview morphs its marker or plate outline into the region page's plate with a View Transition where the browser supports it, with no animation under reduced motion, a plain navigation elsewhere, and no clash with the existing lightbox transition (REGION-F4)

### Drone Loops

- [ ] **VIDEO-05**: The drone-loop transfer projection is redone from 30 days of real traffic after 2027-01-19, including whether Vercel Analytics records region-page visits, before any new loop placement ships
- [ ] **VIDEO-06**: A drone loop can sit inline in its region's sequence at its altitude position, each clip shown in one place only (VIDEO-F2)
- [ ] **VIDEO-07**: Drone clips can be opened in the lightbox, with the stepping, URL and transfer rules settled in the phase's discussion (VIDEO-F2)

## Future Requirements

Deferred to a later release. Tracked but not in the current roadmap.

### Photos & Regions

- **DATA-F1**: Further regions outside the swissALTIRegio footprint (Dolomites core, Hohe Tauern) with a second elevation source (TINITALY 1.1, or BEV ALS DTM as Saalfelden uses), proj4 and per-source credit; needs Tim's photos

### Video

- **VIDEO-F1**: Longer drone films with sound on an external host (one `frame-src` origin), with captions; needs films and a host

### Platform

- **PLAT-F3**: Photography blog (carried from v2.0); needs posts
- **PLAT-F4**: Print licensing and ordering (carried from v2.0); needs a print and payment provider
- **SEO-F2**: A text-and-data-mining opt-out for the photographs (raised by the v2.2 research)

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Weekly or path-triggered full-suite runs | Tim chose manual runs only (2026-12-26); each feature phase records one full run instead |
| A `concurrency` block that can cancel runs on `main` | A cancelled or pending merge-commit run never reaches a green `CI OK`, so Vercel would hold production indefinitely |
| A manual start (`workflow_dispatch`) in `ci.yml`, or the heavy suite inside it | A manual run could post a green `CI OK` without the dependency review (Phase 19.1 D-02); the full suite gets its own workflow |
| New npm dependencies for v2.2 features | The research found every item buildable with the installed stack and platform APIs |
| Prefilled message text from the URL in Contact | A crafted link could put words in a visitor's message; only a validated photo slug travels |
| The same drone loop in the header and inline | Each clip appears in one place; doubling it doubles transfer and repeats the film |
| Local-only Firefox and WebKit-on-Windows flakes (Phase 18 deferred items) | Never seen in CI; revisit only if the full suite shows them |
| Changes to the Home ascent | The Matterhorn stays the site's signature; Home only links to the wider album |
| Moving photo URLs under regions | Keeps every existing link and OG card working with no redirects |
| Self-hosted films with sound | Vercel Hobby has 100 GB/month of shared transfer and pauses the site for 30 days on overrun |
| Slippy or tiled maps, runtime tile fetches | Same-origin assets under the nonce CSP; all maps are generated at build time |
| Scroll-snap, parallax, Ken Burns, overlays on photos, auto-advancing slideshows | They trap keyboard and zoom users or crop and cover the photographs |
| Social share button rows, YouTube or Vimeo embeds | Third-party scripts and CSP holes; Web Share and same-origin loops cover the need |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| CI-01 | Phase 21 | Complete |
| CI-02 | Phase 21 | Complete |
| CI-03 | Phase 21 | Complete |
| CI-04 | Phase 21 | Complete |
| CI-05 | Phase 21 | Complete |
| CI-06 | Phase 21 | Complete |
| CI-07 | Phase 21 | Complete |
| CI-08 | Phase 21 | Complete |
| GUARD-11 | Phase 21 | Complete |
| GUARD-12 | Phase 21 | Complete |
| DEPS-07 | Phase 20 | Complete |
| DEPS-08 | Phase 20 | Complete |
| DEPS-09 | Phase 20 | Complete |
| PERF-03 | Phase 20 | Complete |
| PERF-04 | Phase 20 | Complete |
| CLEAN-02 | Phase 21 | Complete |
| CLEAN-03 | Phase 21 | Complete |
| CLEAN-04 | Phase 23 | Pending |
| CLEAN-05 | Phase 20 | Complete |
| CLEAN-06 | Phase 20 | Complete |
| DATA-16 | Phase 24 | Pending |
| SEO-05 | Phase 20 | Complete |
| VIDEO-04 | Phase 22 | Complete |
| REGION-08 | Phase 22 | Complete |
| REGION-09 | Phase 22 | Complete |
| PHOTO-09 | Phase 22 | Complete |
| LBOX-10 | Phase 23 | Pending |
| PHOTO-10 | Phase 23 | Pending |
| SEO-06 | Phase 23 | Pending |
| SEO-07 | Phase 23 | Pending |
| REGION-10 | Phase 24 | Pending |
| REGION-11 | Phase 24 | Pending |
| VIDEO-05 | Phase 25 | Pending |
| VIDEO-06 | Phase 25 | Pending |
| VIDEO-07 | Phase 25 | Pending |

**Coverage:**
- v2.2 requirements: 35 total
- Mapped to phases: 35
- Unmapped: 0 ✓

**Per phase:** Phase 20: 8 · Phase 21: 12 · Phase 22: 4 · Phase 23: 5 · Phase 24: 3 · Phase 25: 3

---
*Requirements defined: 2026-12-26*
*Last updated: 2026-12-26 after roadmap creation (Phases 20-25)*
