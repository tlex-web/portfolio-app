# Milestones

## v2.1 Survey Expansion (Shipped: 2026-12-20)

**Delivered:** The topographic survey grew from one mountain to photo series from three regions of the Alps, with an overview map, an immersive page per region and the first drone loop, behind a merge gate that keeps red code out of `main`.

**Phases completed:** 8 phases (13-19, plus 19.1 inserted), 119 plans, 275 tasks

**Closeout:** override closeout. All 39 requirements are satisfied and the audit status is `tech_debt` ([audit report](milestones/v2.1-MILESTONE-AUDIT.md)).

**Key accomplishments:**
- Repo safety: a ruleset on `main` requires one `CI OK` check that depends on every CI job, Vercel holds production until that check is green, and the contact form's rate limiter is proven live and refuses when it can't be reached
- v2.0 debt closed: the mobile menu, 375 px, rail contrast and lightbox focus bugs are fixed, the terminal demo has step buttons and a transcript, the audit gate covers every page, and all 44 open review rows are triaged
- A data model for many regions: an explicit Home waypoint list, a region, country, precision and kind on every photo, a terrain build for any number of plates, and a guard that rejects drone telemetry, all landed without changing a pixel
- New content: seven new photographs, the Ortler (swissALTIRegio) and Saalfelden (BEV ALS DTM) regions with their own plates, and an Alps overview from Copernicus GLO-90
- Immersive survey: `/photos` opens on the overview, each region page shows its photographs uncropped in map collars along an altimeter rail, the lightbox stays inside the region, and Share, LV95 coordinates and a sources page join them
- Final URLs and search data: region pages at `/photos/regions/<id>` with their own cards, unchanged photo links, and JSON-LD without a licence claim or finer coordinates than the page shows
- The first drone loop: a silent, same-origin flight at Saalfelden with a Pause button, under its own byte cap and free of location data

**Stats:**
- Timeline: 38 days (2026-11-12 → 2026-12-20)
- Commits: 804 | Files: 851 | Lines: +122,997 / -10,007, all files; source alone is 287 files, +39,798 / -6,905
- Codebase: about 90,000 LOC (TypeScript, CSS, scripts; generated data excluded), 57,400 at v2.0 by the same count | Tests: 3,780 (Jest 2,914, Playwright 866)
- Shipped in PRs #143, #147, #148, #167 and #169; `main` is `68b535f`

### Known Gaps

None. All 39 requirements are checked off.

**Known verification overrides:** 11 newly acknowledged, 10 carried forward from a prior close (see STATE.md Deferred Items). Phases 13-19 also closed with `stale` verification digests, because later phases changed their covered files as planned. The newest full CI pass on the shipped source is run 50615353807 on `7af0b72`, the same tree as `68b535f`.

**Open at close:**
- The drone loop's Pause button is below the first screen on 1440 px wide windows up to 800 px high (Tim: fix later)
- Undecided: fix the dev-only npm advisories or not, and whether the audit step should fail `CI OK`
- Client JS is 9 B under the phase cap, so the next phase that adds client code needs a new one
- A commit with a failed `CI OK` being held back from production has never been observed, because none has occurred on `main`

---

## v2.0 Topographic Identity (Shipped: 2026-11-05)

**Delivered:** The whole site rebuilt around the real Matterhorn terrain, so Tim Lui's photography and engineering read as one Swiss topographic survey on a single enforced design system.

**Phases completed:** 6 phases, 128 plans, 314 tasks

**Closeout:** override closeout. All 67 active requirements are satisfied and the audit status is `tech_debt` ([audit report](milestones/v2.0-MILESTONE-AUDIT.md)).

**Key accomplishments:**
- Guardrails first: Linux visual baselines for every route, a test-count ratchet and palette, contrast and identity guards in CI; isolated upgrades to motion 14, Next 16.4, React 19.3 and Playwright 1.64; one dark, token-driven shell with Tim Lui's real identity
- Real data: swissALTIRegio terrain and EXIF photo facts as committed, typed, staleness-checked data; originals out of the public site, metadata-free hashed derivatives enforced by a CI scan; a footer map legend on every route
- Home ascent: native-scroll climb up the real Matterhorn with a contour shader, altimeter rail and four photo waypoints, and a static contour poster for reduced motion, Save-Data, no WebGL2, low memory or a lost context
- Photography: Map, Grid and Carousel views kept in the URL, deep-linkable `/photos/[slug]` pages that open in-site as a gallery-black lightbox with EXIF strip, hotspot callouts, zoom and a View Transitions morph
- Engineering: box and coin-flip as route panels and case studies with audited metrics and a per-project safety slot, a token-styled terminal with Pause, and a route-log roadmap on an elevation axis with URL filters
- Finish: summit-register contact form, designed 404, error and offline pages, a network-first service worker, per-route SEO and per-slug Open Graph cards, dead v1 code removed, and an audit gate (axe, CLS, links, images, CSP) in three-engine CI

**Stats:**
- Timeline: 26 days (2026-10-10 → 2026-11-05)
- Commits: 887 | Files: 1,082 | Lines: +148,863 / -14,463, all files; source alone is 532 files, +58,631 / -11,623
- Codebase: about 56,100 LOC (TypeScript, CSS, scripts; generated data excluded) | Tests: 2,243 (Jest 1,694, Playwright 549)

### Known Gaps

- ENG-03: CLI_X risk bands as Swiss trail grades (Phase 11). Dropped by decision D-24 because CLI_X is discontinued; not a defect. It appears here because its checkbox stays unchecked.

**Known verification overrides:** 18 newly acknowledged, 0 carried forward from a prior close (see STATE.md Deferred Items). Phases 7-11 also closed with `stale` verification digests, because later phases changed their covered files as planned. The newest full CI pass on the shipped source is run 42104591800 on `082cfb8`.

**Open at close:**
- A real send from the contact form is untested on production
- `main` has no branch protection or required checks
- CI run 42105427622 on the merge commit shows `cancelled`: E2E hung during browser install and ran no tests

---

## v1.0 Stabilization & Visual Identity (Shipped: 2026-03-12)

**Phases completed:** 6 phases, 24 plans, 0 tasks

**Key accomplishments:**
- Clean dependency tree — resolved React 19 peer conflicts, removed legacy-peer-deps, replaced 7 `any` types
- Security hardening — nonce-based CSP, CSRF validation, Upstash Redis persistent rate limiting
- Swiss Alps design system — 30 OKLCH color tokens, JetBrains Mono/Inter typography, WCAG AA verified
- Crystalline UI components — glassmorphism nav, hexagonal cards, GeologicalButton, scroll-linked glow
- Progressive 3D loading — thumbnail-first textures, reduced-motion gating across all animated components
- Integration wiring fixes — middleware convention, Upstash packages, build-hash injection pipeline

**Stats:**
- Timeline: 24 days (2026-02-16 → 2026-03-12)
- Commits: 134 | Files: 165 | Lines: +15,103 / -1,374
- Codebase: 12,484 LOC (TypeScript/CSS)

---
