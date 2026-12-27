# Portfolio App

## What This Is

A personal portfolio web application built with Next.js and React that presents Tim Lui's landscape photography and engineering work as one Swiss "topographic survey" of real Alpine terrain. Every page renders inside one dark, token-driven site shell behind CI guardrails for visual regressions, deleted tests and off-system styling. Home is a native-scroll ascent up real swissALTIRegio terrain, with a static contour poster wherever 3D is off or too slow. `/photos` opens on a contour overview of the Alps that leads to a page per region (Zermatt, Ortler and Saalfelden), where the photographs run large and uncropped in map collars along an altimeter rail. Every photo has a deep-linkable `/photos/[slug]` page that opens in-site as a gallery-black lightbox, and Saalfelden opens with a silent drone loop. `/projects` shows box and coin-flip as route panels and case studies, `/roadmap` is a route log, and `/contact` is a summit-register form. Unknown URLs, errors and offline visits get designed pages. Everything supports reduced motion.

## Core Value

A portfolio that is visually memorable and distinctive — not another generic Tailwind site — while being stable and well-maintained under the hood.

## Current State

**Shipped:** v2.1 Survey Expansion on 2026-12-20 (PRs #143, #147, #148, #167 and #169; `main` is `68b535f`, live on www.tlui.de): 8 phases and 119 plans. The audit status is `tech_debt`: 39 of 39 requirements satisfied (`.planning/milestones/v2.1-MILESTONE-AUDIT.md`).

**On the site:** 3 regions, 11 photographs, 1 drone loop, 2 case studies and the roadmap. All 22 sitemap URLs answered 200 at the audit.

## Current Milestone: v2.2 Survey Refinements

Started 2026-12-26, numbered from Phase 20. The close of v2.1 (PR #170) merged into `main` on 2026-12-27 (`67b5962`), after the milestone had started, so the planning commits sit on `gsd/v2.2-survey-refinements`, cut from the close tip `d01bdcb`.

**Goal:** Cut the CI pipeline down to what a portfolio site needs, close every item left open by v2.1, and ship the photo features the site can deliver without new content.

**Target features:**
- Slim CI: every pull request and push to `main` runs lint, type-check, unit tests, build, the security audit and a small Chromium smoke suite (routes load, no console or CSP errors, axe on key pages), about 8 to 10 job-minutes and 5 minutes of wall time instead of 62 and 21. `CI OK` stays the one required check and still gates production through Vercel Deployment Checks
- Heavy suite on demand: the full Playwright suite in Chromium, Firefox and WebKit, the visual regression and the baseline workflow run only when started by hand (before upgrades or risky changes); no test is deleted
- CI policy: Dependabot opens grouped version updates monthly (security updates stay immediate); the audit fails `CI OK` on high or critical advisories in production dependencies and when the audit call itself fails, dev-only findings warn; the leftover `ci/*` branches are deleted after Tim's explicit OK and the `ci/**` push trigger stays; the `CI OK` guard and its selftest follow the new shape
- Photo features the site can build alone: REGION-F1 sticky mini plate, REGION-F2 grid toggle, REGION-F3 lightbox thumbnail index (shown past a photo threshold), REGION-F4 overview-pin-to-plate morph, REGION-F5 country borders on the overview (needs a borders dataset and its licence), PHOTO-F1 "Ask about this photo", PHOTO-F3 tag filters (shown only when a filter splits the set), SEO-F1 an image-rights page with the JSON-LD `license`, VIDEO-F2 drone loops in the sequence and clips in the lightbox
- The open todo: the drone loop's Pause button stays on the first screen on low windows
- All v2.1 tech debt listed under Context

**Not in v2.2:** DATA-F1 new regions further east, VIDEO-F1 films with sound on an external host, PLAT-F3 blog and PLAT-F4 print ordering. They need photos, films, posts or a print provider from Tim and stay future requirements.

<details>
<summary>v2.1 goal and target features, as planned on 2026-11-12</summary>

**Goal:** Grow the topographic survey from one mountain to photo series from regions across the Alps, shown immersively without losing the survey identity, and close the v2.0 debt.

**Target features:**
- Region series: photos grouped by region. Zermatt becomes the first region and gets new photos, and 1–2 new regions launch with it, at least one in Italy or Austria
- Map model: an Alps-wide contour overview with one pin per region; each region opens on its own local terrain plate, as the Matterhorn map works today
- Terrain pipeline for more than one region. Zermatt and Ortler sit inside the swissALTIRegio footprint (about 4.5–12.0° E, including its Italian and Austrian fill); Saalfelden (about 12.85° E) is outside it and gets its plate from BEV ALS DTM (decided 2026-11-15, Phase 16 D-09); Copernicus GLO-90 feeds only the Alps overview
- A fresh, more immersive photo layout (large full-bleed images, less chrome) that stays topographic: contours, coordinates and altitudes frame everything
- Drone video: one silent, same-origin loop per region page (decided after research; films with sound deferred)
- Deferred ideas: PHOTO-F2 Share (Web Share API), PHOTO-F4 LV95 next to WGS84 (Swiss photos only), ENG-F1 terminal step controls and transcript, PLAT-F1 JSON-LD, and the PLAT-F2 saved-pages list (shipped in v2.0) extended to the new pages
- v2.0 debt: repo safety (branch protection and required checks on `main`, including the `[ci skip]` gap; Upstash confirmed in production; the Playwright 1.65 re-baseline), test gaps (audit gate over coin-flip and every photo slug, Nyquist G5 and G6, triage of the open review-ledger rows), UI fixes (mobile menu on the current page, 375 px Home overflow, focus after lightbox Escape, clipped menu focus ring, the 4.81:1 rail label) and small leftovers

**Unchanged:** Home stays the Matterhorn ascent with its four waypoints and links to the wider album. Existing `/photos/[slug]` links and their OG cards keep working through the series URL change.

**Not in v2.1:** PHOTO-F1 "Ask about this photo", PHOTO-F3 tag filters, PLAT-F3 blog, PLAT-F4 print licensing.

</details>

<details>
<summary>v2.0 goal and target features, as planned on 2026-10-10</summary>

**Goal:** Rebuild the whole UI around the real Matterhorn terrain so Tim Lui's photography and engineering read as one Swiss "topographic survey" — on a single enforced design system, without visual regressions.

**Target features:**
- Foundation & guardrails: Playwright screenshot baselines, tokens v2, zero `dark:` variants / stock Tailwind palette classes (lint-enforced), one `SiteNav` in a shared `(site)` layout, "Tim Lui" identity with real links, visible scrollbar, contact contrast fix, framer-motion 12 → 14 upgrade in isolation, React 19.2 → 19.3 / Next 16.2 → 16.4 upgrade in isolation (prerequisite for `<ViewTransition>`)
- Data & terrain pipeline: swisstopo swissALTIRegio (10 m, cross-border) DEM → 16-bit heightmap + contour SVG (d3-contour) at build time, originals moved out of `/public`, EXIF → typed photo data (exif-reader + sharp), corrected capture dates and waterfall location, typed project highlight schemas
- Home "ascent": real Matterhorn terrain with contour-line shader (R3F), altimeter rail 1,617 m → 4,478 m, photo waypoints placed by EXIF GPS with DEM-sampled heights (D-17), Swiss trail-sign routes, static fallback for reduced motion / no WebGL
- Photography: dark light table with Map / Grid / Carousel views, gallery-black lightbox with EXIF strip and hotspot callouts, View Transitions thumbnail → lightbox
- Engineering & roadmap: route panels and case studies for box and coin-flip (hex cards retired), a per-project safety slot, trail grades only as the real SAC badges of the profile trails, terminal restyled to tokens, route-log roadmap (CLI_X risk bands dropped with ENG-03, D-24)
- Contact, edge pages & cleanup: summit-register contact page, "off the marked trail" 404/offline/error, delete `/gradient-mesh` `/particle-buttons` `/transitions`, remove dead code, axe + cross-browser verification

**Reference:** Approved plan with audit, mockups and tooling metrics — https://claude.ai/artifact/GXsHFNbtf7Qp6hPSYxuY8U

</details>

## Requirements

### Validated

- ✓ Portfolio site with project showcase and detail pages — existing
- ✓ 3D landscape/mountain terrain visualizations — existing
- ✓ Interactive photo carousel with 3D effects — existing
- ✓ Hologram terminal component — existing (replaced by DemoTerminal in v2.0)
- ✓ Particle button effects and animations — existing (removed in v2.0)
- ✓ Feedback/contact form with email delivery via Resend — existing
- ✓ Service worker for offline caching — existing
- ✓ Responsive layout with Tailwind CSS — existing
- ✓ Vercel Analytics and Speed Insights integration — existing
- ✓ CI/CD pipeline with lint, typecheck, unit, and E2E tests — existing
- ✓ Peer dependency conflicts resolved (React 19 compatible) — v1.0
- ✓ legacy-peer-deps removed from all configs — v1.0
- ✓ All `any` types replaced with proper TypeScript types — v1.0
- ✓ Image optimization pipeline integrated into build — v1.0 (replaced by the hashed derivative pipeline in v2.0)
- ✓ Nonce-based CSP removing unsafe-inline — v1.0
- ✓ CSRF token validation on feedback endpoint — v1.0
- ✓ Persistent rate limiting via Upstash Redis — v1.0
- ✓ Service worker cache version from build hash — v1.0
- ✓ Custom OKLCH color palette (Swiss Alps theme) — v1.0 (replaced by tokens v2)
- ✓ Custom typography system (JetBrains Mono + Inter) — v1.0 (v2.0 adds Schibsted Grotesk for display; JetBrains Mono is for data only)
- ✓ WCAG AA contrast verified for all color combinations — v1.0
- ✓ Distinctive glassmorphism navigation — v1.0 (replaced by SiteNav in v2.0)
- ✓ Hexagonal crystalline project cards — v1.0 (retired in v2.0)
- ✓ Biophilic micro-interactions with geological easing — v1.0
- ✓ Glowing accents connecting 2D UI to 3D components — v1.0
- ✓ Progressive texture loading for PhotoCarousel3D — v1.0
- ✓ Reduced-motion support across all animated components — v1.0
- ✓ One enforced design system across every page (tokens v2, no `dark:` variants, no stock palette classes, lint-enforced) — v2.0 Phase 7
- ✓ Real identity (Tim Lui) and real contact/social links everywhere — v2.0 Phase 7
- ✓ CI regression nets: Linux visual baselines for every route in dark and light, test-count ratchet, palette/contrast/jsx-a11y guards — v2.0 Phase 7
- ✓ Build-time terrain data: swissALTIRegio source raster (May 2026 edition) → hashed 16-bit heightmaps, three contour LODs and a hillshade poster, re-derived offline by `terrain:build --check` in lint — v2.0 Phase 8
- ✓ Typed, committed photo facts from real EXIF + Tim's corrections + DEM heights (4-dp GPS, year/season tags, approximate film-scan pin), checked for staleness in CI — v2.0 Phase 8
- ✓ Privacy-safe images: originals out of the repo and site, metadata-free hashed derivatives ≤ 2560 px, served-image guard over every tracked image — v2.0 Phase 8
- ✓ Typed project highlights with real CLI_X riskScores and the trail-grade band scale — v2.0 Phase 8 (CLI_X data removed in Phase 11, D-22)
- ✓ Footer map legend (contour band, waypoint ticks, true scale bar, LV95 extent, "Last surveyed", swisstopo attribution) on every route — v2.0 Phase 8
- ✓ Home "ascent" on the real Matterhorn: contour-shader terrain in a lazy R3F chunk, native scroll with no scroll-jacking and a skip link, altimeter rail 1,617 m → 4,478 m, four photo waypoints at their EXIF/DEM positions, trail signs and a summit-plaque readout, and a static contour poster for reduced motion, Save-Data, no WebGL2, low memory, a lost context or a failed frame budget (HOME-01 to HOME-08) — v2.0 Phase 9
- ✓ Photography from real EXIF data: Map / Grid / Carousel views in ascending-altitude order with the view in the URL (no history entries, no auto-advance), deep-linkable `/photos/[slug]` pages that open in-site as a focus-trapped gallery-black lightbox (arrow keys, buttons and swipe without history entries, counter, zoom, EXIF strip with rounded coordinates, hotspot callouts with a hide toggle, "© {year} Tim Lui, all rights reserved", no download button) and a thumbnail morph where View Transitions exist (PHOTO-01 to PHOTO-04, LBOX-01 to LBOX-07) — v2.0 Phase 10
- ✓ Engineering as surveyed routes for box and coin-flip: full-width `/projects` route panels (hex cards and hex-grid code removed), case-study pages that omit any section without data, a per-project safety slot ("Safety" for box, "Privacy" for coin-flip), an instrument-panel metric strip with tabular numerals where every claim is sourced or softened and each source link is named after its tile, and a token-styled terminal demo that stops on focus, hover and reduced motion and has a pause button (ENG-01, ENG-02, ENG-04, ENG-05) — v2.0 Phase 11
- ✓ Route-log roadmap: items on a vertical elevation axis (completed below, in progress at the current camp, planned above), segmented project and status filters kept in the URL with empty combinations disabled, and ordered data with completion dates and a "last surveyed" date (ROUTE-01 to ROUTE-03) — v2.0 Phase 11
- ✓ Summit-register contact page: dark form with visible labels and field borders, Tim's email as selectable text and Zürich as coordinates; errors below each field after the visitor leaves it, one focused error summary on an invalid submit or a server `validation` answer, input never cleared, progress then "register signed" or a recoverable error; a `trail_note` honeypot dropped with a quiet 200 after the unchanged origin check and Upstash limit (CONTACT-01, CONTACT-02, CONTACT-03) — v2.0 Phase 12, 2026-11-03
- ✓ Designed edge pages: the "You've left the marked trail" 404 with contour art and a route home, error and global-error in the same shell, an offline page on the design system, and a network-first service worker that stores only ok, basic, non-redirected navigations, precaches `/offline` with its assets and reloads a tab once on update, never while a field holds typed text (EDGE-01, EDGE-02) — v2.0 Phase 12, 2026-11-03
- ✓ Search and link previews: every route has its own title, description and absolute canonical on one `site.url`; every photo and project page has its own Open Graph card from one shared template; `/sitemap.xml` and `/robots.txt` are generated from the site data (SEO-01, SEO-02, SEO-03) — v2.0 Phase 12, 2026-11-03
- ✓ Cleanup and verification: dead v1 components, aliases, the 60 legacy image variants and the unused CSP origins removed (VERIFY-01); a production audit spec over all 8 routes plus the 404 at 375, 768 and 1440 px fails on any axe violation, CLS above 0.1, CSP violation, console or page error, failed image or broken same-origin link, and passed 54/54 in three engines (VERIFY-02, VERIFY-04); Chromium, Firefox and WebKit run the full suite in CI with `--fail-on-flaky-tests`, green on 147bc82 (VERIFY-03) — v2.0 Phase 12, 2026-11-03; the hand checks (real Safari, Tim's keyboard focus judgement, the production CSP header) are the UAT checklist in 12-24-SUMMARY
- ✓ No visual or functional regressions: screenshot baselines, tests rewritten and never deleted, axe clean on the pinned version, and the hand checks passed at 12-UAT on 2026-11-05 — v2.0
- ✓ Repo safety and test debt: a `main` ruleset requires one aggregate `CI OK`, `[ci skip]` heads are relayed rather than left pending (until GitHub blocked the relay's event on 2026-12-02; removed in Phase 19.1), Vercel Deployment Checks hold production until the merge commit's own `CI OK`, the rate limiter is confirmed in production and fails closed, Playwright 1.65 landed on its own with zero pixel diffs, the audit gate covers coin-flip and every photo slug, the G5/G6 tests exist, the open ledger rows are triaged and the listed dead code is gone (GUARD-07, GUARD-08, GUARD-09, DEPS-06, VERIFY-05 to VERIFY-07, CLEAN-01) — v2.1 Phase 13, 2026-11-14 (PR #147, merge commit `aef25e2`)
- ✓ UI fixes and terminal controls: tapping the current page's link closes the mobile menu with the scroll kept, menu focus rings are inset and never clipped at 375 px, Home has no 375 px overflow (guarded), every altimeter rail label clears 4.5:1 over canvas and poster (lowest 7.91:1), focus after a lightbox step and Escape lands on the shown photo's trigger fully in view below the nav with a 14-row regression matrix, and the terminal demo has previous/next step buttons plus a transcript disclosure open by default under reduced motion (SHELL-07, SHELL-08, HOME-09, HOME-10, LBOX-08, ENG-06) — v2.1 Phase 14, 2026-11-14 (14-UAT: 20/20 keyboard checks in Edge and Firefox)
- ✓ Region and plate data model, with no visible change: Home reads its own four-waypoint list (`homeWaypointIds`), so adding photos or regions cannot move the ascent, the 1,617 m rail start or the footer ticks; every photo names its region and country in a strict, committed `photo-map.json` that `data:check` re-derives; the terrain build loops a zod-validated plate registry with prefixed per-plate files while the Matterhorn plate stays byte-identical; the served-asset guard rejects drone sidecars, GPX/KML and GPS or telemetry tracks inside MP4s anywhere in the repo or `public/`; every photo URL comes from `photoHref`; and `npm run type-check` covers the Jest tests, e2e specs and Playwright configs at zero errors through `@jest/globals` imports (DATA-09, DATA-10, DATA-11, DATA-15, GUARD-10) — v2.1 Phase 15, 2026-11-15 (15-VERIFICATION 6/6; no PNG or terrain byte changed across the phase; client JS +1,190 B of a 4,096 B budget; `ci/15-16` green with Visual Regression)
- ✓ New regions and Alps overview data, still with no visible change: every photo record carries a required precision (`4dp`/`3dp`/`2dp`) and kind (`ground`/`aerial`), rounded at extraction, with no GPS altitude kept for coarse or aerial photos and coarse heights sampled at the true spot then rounded; five new non-Ortler photos (three Zermatt at 4dp, two Saalfelden DJI stills at 3dp aerial) and two Ortler photos at 3dp are committed data; Ortler has a swissALTIRegio plate and Saalfelden a BEV ALS DTM plate on EPSG:3035 (proj4 in scripts only, BEV credit with DOI); a server-only Alps overview from Copernicus GLO-90 (variant C contours, 14,302 B brotli, 3 plate outlines, 5 summits with Triglav marked secondary) builds in the same terrain run; the v2.0 pages stay pinned to the four original photos until Phase 18 (DATA-12, DATA-13, DATA-14) — v2.1 Phase 16, 2026-11-23
- ✓ Region routes, SEO and structured data: each region has its own page at `/photos/regions/<id>` (plain text stand-in until Phase 18 designs it, D-11) with its own title, description, canonical, sitemap entry and Open Graph card (the cover photo over the region plate's contours); the v2.0 `/photos/<slug>` URLs and cards are unchanged and all eleven published photos get the same deep-linkable page, with off-light-table photos linking back to their region; JSON-LD (Person and WebSite site-wide, ImageObject per photo, ImageGallery per region, the projects on their case studies) carries creator, copyright notice and credit text, no `license` and no coordinates finer than the page shows (approximate positions as GeoCircle); the offline page's saved-pages catalog lists region pages and the new photos (REGION-07, PHOTO-05, SEO-04, EDGE-03) — v2.1 Phase 17, 2026-11-24 (17-VERIFICATION 5/5; 17-UAT: deployed region card checked on the Vercel preview of `4d79f22`; the v2.0 four byte-identical except their JSON-LD)
- ✓ Immersive survey layout: `/photos` opens on the Alps overview with one marker and plate label per region; each region page shows its photographs large, uncropped and in sequence inside map collars (neatline and ticks outside the image) along an altimeter rail; the lightbox steps only through the current region and ends on an end-of-series card linking the next region; Share uses the Web Share API where it exists and Copy link elsewhere, always with the canonical `www.tlui.de` URL; Swiss photos show LV95 rounded to 10 m next to WGS84; the overview and each plate carry their own sheet margin credit and the footer links a sources page; the v2.0 Map/Grid/Carousel light table, view switcher and 3D carousel are retired (REGION-01 to REGION-06, PHOTO-06, PHOTO-07, PHOTO-08, LBOX-09) — v2.1 Phase 18, 2026-11-26 (18-VERIFICATION 5/5; 18-UAT: Share checked on a phone on the `3ffd31c` preview, CI 45890503806 green)
- ✓ Drone loops: a region page can open with one silent, same-origin drone flight in the header slot. Saalfelden ships the first one, a 9.9 s out-and-back loop. The still shows first, a 44 px Pause/Play button controls it, it plays only while in view, and it never starts by itself under reduced motion or Save-Data. The flight title is its name and a description for screen readers is in the server HTML. The MP4 is 3,336,485 B under its own cap of 3,735,552 B, carries no location or device tag (ExifTool, box walker and served-asset guard), and a written projection puts half of the Hobby transfer limit at about 14,900 plays (VIDEO-01 to VIDEO-03) — v2.1 Phase 19, 2026-12-19 (iPhone and desktop checks A1 to A5 and B passed by Tim; CI 50540790715 green)
- ✓ Skipped CI can't slip past the gate, without a relay: a docs-only pull request still gets its `CI OK`, and a pull request whose head commit carries a skip marker stays blocked until a commit without it is pushed, shown live on PR #168. The `CI OK` guard also got stricter (GUARD-08) — v2.1 Phase 19.1, 2026-12-20 (19.1-UAT 3/3)
- ✓ Toolchain and baselines: the milestone line holds every update of `main` since the v2.1 close tip; Playwright 1.66.1 landed on its own with its container tags and 70 re-taken baselines that Tim approved and committed; the five Firefox tests run again; `npm audit` went from 30 findings to 0; client JS has a base and cap of 1,841,772 B that fails CI, and the photo page has an LCP budget of 4,600 ms in the on-demand perf suite (Phase 21 moves that gate into the full suite); the default description names the Alps-wide album; the `THREE.Clock` warning is kept and the real-Safari check retired, each with a recorded reason (DEPS-07 to DEPS-09, PERF-03, PERF-04, SEO-05, CLEAN-05, CLEAN-06) — v2.2 Phase 20, 2026-12-27 (20-VERIFICATION 12/12, 20-UAT 2/2, CI 52044682777 on `411cae4` green with Visual Regression; pull request #175)

### Active

v2.2 Survey Refinements; the checkable list with IDs is `.planning/REQUIREMENTS.md`.

- [ ] Per-PR and `main` CI cut to basics plus a Chromium smoke suite, about 5 minutes of wall time, with `CI OK` still the required check and production gate
- [ ] Full three-engine Playwright, visual regression and baselines run on demand only
- [ ] Dependabot monthly and grouped; the audit fails `CI OK` on production high or critical advisories and on audit errors; old `ci/*` branches removed
- [ ] Region and photo features: sticky mini plate, grid toggle, thumbnail index, overview-to-plate morph, country borders, "Ask about this photo", tag filters, image-rights page, loops in the sequence and lightbox
- [ ] The drone loop's Pause button on the first screen on low windows
- [ ] Every v2.1 tech-debt item closed, fixed or retired with a reason

### Out of Scope

- Full Tailwind removal — keep Tailwind as utility layer, build custom on top
- Mobile app — web-first portfolio
- Database/persistent storage for feedback — defer to future milestone
- Error monitoring (Sentry) — defer to future milestone
- Performance test suite — defer to future milestone
- 3D component refactoring (shader extraction) — defer unless needed for CSS work
- Offline mode — service worker caching sufficient, full offline mode fragile
- CLI_X risk bands shown as trail grades (ENG-03) — dropped 2026-11-01 (D-24): CLI_X is discontinued and neither box nor coin-flip has risk bands; trail grades appear only as the real SAC badges of the profile trails
- Changes to the Home ascent — the Matterhorn stays the site's signature; Home only links to the wider album
- Moving photo URLs under regions — every existing link and card keeps working with no redirects
- Slippy or tiled maps and runtime tile fetches — all maps are built ahead and served same-origin under the nonce CSP
- Two elevation sources inside one plate, or Copernicus data for a local plate — datum and seam errors, and GLO-90 is a surface model
- Scroll-snap, parallax, overlays on photos and auto-advancing slideshows — they trap keyboard and zoom users or cover the photographs
- Share button rows and YouTube or Vimeo embeds — third-party scripts and CSP holes; Web Share and same-origin loops cover the need
- Self-hosted films with sound — Vercel Hobby shares 100 GB of transfer a month and pauses the site on overrun; an external host stays an idea (VIDEO-F1)

## Context

Shipped v1.0 with 12,484 LOC TypeScript/CSS across 165 files.
Shipped v2.0 with about 56,100 lines of TypeScript, CSS and scripts (generated data excluded) and 2,243 tests (Jest 1,694, Playwright 549). CI E2E runs Chromium, Firefox and WebKit with `--fail-on-flaky-tests`.
Shipped v2.1 with about 90,000 lines (57,400 at v2.0 by the same count) and 3,780 tests (Jest 2,914, Playwright 866). CI runs E2E as one job per browser engine, and a full run takes about 21 minutes.
Tech stack: Next 16.5, React 19.3, Tailwind v4 (CSS-first `@theme`), `motion` 15.0 (Dependabot PR #174 moved `main` from 14.14 to 15.0.3 on 2026-12-21, after the v2.1 close tip), Three.js with R3F 9.8, zod 4, Jest 30, Playwright 1.66, Node 24 with `npm ci` locally, in CI and on Vercel.
CI at the v2.1 close: one full run cost about 62 job-minutes and 21 minutes of wall time, 50 of them in E2E across three engines (WebKit 20, Chromium 16, Firefox 15). In the 30 days to 2026-12-26 CI ran 37 times: 20 pushes, 11 Dependabot pull requests and 6 of Tim's. The repository is public.
Deployed on Vercel, with Upstash Redis for rate limiting and Resend for email. The canonical host is `https://www.tlui.de`; tlui.de and the vercel.app host redirect to it at Vercel.
Home performance at close (HOME-08, on-demand gate, local run): mobile LCP 3,216 ms against 4,692 ms, 439,840 B of JS against 468,770 B.

Design system: the "topographic survey": tokens v2 (night-map OKLCH primitives and semantic tokens, a neutral gallery-black photo surface), Schibsted Grotesk for display, Inter for body text, JetBrains Mono for data, one Phosphor SVG icon family and shared motion tokens. `dark:` variants and stock palette classes fail lint, and `--color-*: initial` removes the stock palette at compile time.

Known tech debt, from the v2.1 audit (full list in `.planning/milestones/v2.1-MILESTONE-AUDIT.md`):
- The audit step can't fail `CI OK` yet, and it stays green when the audit call itself fails. Phase 21 settles both (CI-06)
- The drone loop's Pause button is below the first screen on 1440 px wide windows up to 800 px high (todo)
- Redo the drone-loop transfer projection from 2027-01-19; today it rests on 0 recorded `/photos` views
- `DIAGONAL_REGION_PLATES` is hard-coded for Zermatt and Ortler; a further region may need a row
- The production limit probe doesn't print which request got the 429; some `check-ci-gate.mjs` failures have no selftest case
- 11 CodeQL alerts (tests, the guard selftest and one offline script) and 3 moderate development-only Dependabot alerts are open on `main` (glob and minimatch; Phase 20 fixes all three, so they close once its pull request is merged)
- About 24 `ci/*` branches remain on origin, for Tim to delete
- The `THREE.Clock` warning in the console on Home's 3D path is kept (re-checked on 2026-12-27 with three 0.187.0 and @react-three/fiber 9.8.2). three deprecated `Clock` in r183, and React Three Fiber creates one per canvas (`events-*.esm.js`, `new THREE.Clock()`). No stable release drops it: https://github.com/pmndrs/react-three-fiber/issues/3741 was closed with "Clock is removed in v10", and v10 is a beta. Re-check when 10.0.0 is stable with a React 19.3 peer range
- Carried from v2.0: 08 review CR-01 (accepted, D-12)

<details>
<summary>Pre-v2.0 UI audit</summary>

UI audit (2026-10-10, the starting point for v2.0):
- v1.0 tokens reach only Home, nav and Projects index; Photos, Project detail, Roadmap, Contact use stock Tailwind blue/cyan/purple/pink/gray — 29 files with stock palette classes
- 23 files use `dark:` variants keyed to `prefers-color-scheme`, so light-OS visitors see white pages despite the dark-only decision; the v1.0 "WCAG AA verified" claim does not hold for that path (Contact h1 is `text-gray-900` on a dark mesh — `app/contact/page.tsx:26`)
- Placeholder identity: "Welcome to My Portfolio", "P + ortfolio" wordmark, "My Portfolio" footer, links to github.com / linkedin.com / your.email@example.com
- Two nav components (`GlassmorphismNav` on Home, `Header` elsewhere) with duplicated link arrays
- Hero mountain is a procedural sine mesh, not the Matterhorn; `DualParticleSystem` hexagons compete with the headline
- Photo EXIF unused (Canon EOS 6D Mark II, EF 24–105 mm f/4L, exposure, GPS on 3 of 4 originals); `captureDate` in `data/landscapes.ts` comes from export filenames (EXIF says 6–7 Sep 2021); waterfall GPS 46.0081 N 7.7385 E 1,715 m points to the gorge south of Zermatt, not the Teufelsschlucht
- Scrollbars hidden globally (`app/globals.css:109–118`); every h1 is JetBrains Mono with a glow text-shadow
- Installed framer-motion 12.35.1; latest is 14.1.0 (24 files import it)

</details>

## Constraints

- **Tech stack**: Keep Next.js, React, Tailwind (as utility layer), Three.js ecosystem
- **Deployment**: Must remain deployable on Vercel
- **Compatibility**: Must work with React 19 and existing 3D component ecosystem
- **Merging**: `main` takes merge commits only, after a green `CI OK`; Tim merges and applies repository and Vercel settings
- **Design**: Dark-only site (no light mode toggle needed) — enforced: no `dark:` variants, no OS-theme-dependent styling
- **Design process**: All UI/UX work (specs, components, styling, layout, interaction, a11y) uses the `ui-ux-pro-max` skill — user requirement since v2.0
- **Assets**: Elevation data, fonts and contour assets must be same-origin (committed to `/public` or generated at build) — nonce CSP in `proxy.ts`, no runtime tile fetches
- **Attribution**: swisstopo data requires source attribution in the footer. Shipped in 08-12 as `site.attribution.terrain` (required `string` in the `Site` type): the full verbatim swissALTIRegio "2025 and all subsequent versions" reference (Option A, Tim at 08-04), copied from the live product page on 2026-10-24, shown as "Contours derived from swissALTIRegio. " + the constant, with no "©" prefix
- **Attribution of the other sources** (since v2.1): BEV (with its DOI) on the Saalfelden plate and the verbatim Copernicus WorldDEM™-90 notice for the overview. Each map carries a short credit in its sheet margin, and `/sources`, linked from the footer, has the full texts
- **Photo rights**: All rights reserved ("© {capture year} Tim Lui"); no download button; full-resolution originals never served publicly
- **Location privacy**: Shipped photo coordinates rounded to 4 decimals (~10 m), or coarser per photo (3 or 2 decimals, marked as approximate). Drone sidecars and telemetry are rejected anywhere in the repo or the site

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Keep Tailwind as utility layer | Removing it would be high-effort rewrite; extend with @theme instead | ✓ Good |
| Bugs before CSS | Stable foundation before visual changes prevents compounding issues | ✓ Good |
| Blend organic + digital aesthetic | Matches portfolio content (nature photography + 3D tech) | ✓ Good |
| OKLCH color space | Perceptual uniformity across custom palette | ✓ Good |
| Dark-only site | Simplifies design, matches geological/crystalline aesthetic | ✓ Good |
| Tailwind v4 CSS-first @theme | Deleted v3 config, cleaner CSS custom properties | ✓ Good |
| Nonce-based CSP with strict-dynamic | Strong security without breaking Vercel Analytics | ✓ Good |
| Upstash Redis rate limiting | Persists across serverless deploys (was in-memory before) | ✓ Good |
| THREE.TextureLoader over drei useTexture | Avoids Suspense blocking, enables progressive loading | ✓ Good |
| 0.01ms duration for reduced-motion CSS | Preserves transitionend event compatibility | ✓ Good |
| GeologicalButton replaces ParticleButton | Consistent with crystalline design system | ✓ Good |
| v2.0 direction A "Topographic Survey" over Console / Field Journal | Only direction where photography and engineering share one content source (real terrain, EXIF GPS, trail-grade risk); continues v1.0 contours/easing/OKLCH | ✓ Good — shipped as v2.0; the trail-grade-risk link fell away with CLI_X (D-24) |
| Gallery-black surface inside the photo viewer | Map palette must never color-cast the photographs | ✓ Good — shipped in Phase 10 on the photo page and the lightbox, with gallery contrast pairs in `guard:contrast` |
| Identity: Tim Lui | Replace all placeholder branding and links | ✓ Good — shipped in Phase 7, held by `guard:identity` |
| Delete `/gradient-mesh`, `/particle-buttons`, `/transitions` | Playground pages dilute the portfolio and are linked from Photos | ✓ Good — removed in Phase 7 |
| Retire hex project cards (`hex-clip`, `useHexGrid`) | Two projects don't need a grid; clip-path complicates focus and content | ✓ Good — retired in Phase 11; full-width route panels replace them (ENG-01) |
| Upgrade framer-motion 12 → 14 first, in isolation | Avoid building new motion on an API about to change; isolate regression risk | ✓ Good — `motion` 14.1 in 73880a2; 6 home scroll-50 re-baselines ratified by Tim at Phase 7 UAT |
| Upgrade React 19.3 / Next 16.4 in Phase 7, in isolation | `<ViewTransition>` and `addTransitionType` ship only in React 19.3; R3F 9.8 supports React <19.4; installed node_modules (19.2.4 / 16.1.6) also lag the lockfile — user approved 2026-10-10 | ✓ Good — Next 16.4.2 + React 19.3.1 in fdeb9fe (security release); 6 offline re-baselines ratified at Phase 7 UAT |
| Build-time DEM + EXIF pipeline (d3-contour, exif-reader + sharp) | Zero client cost, same-origin assets, typed data | ✓ Good — shipped in Phase 8; generators ESLint-fenced into `scripts/`, every output byte-checked offline in lint |
| Platform APIs over libraries (View Transitions, CSS scroll-driven animations); skip GSAP | 0 KB client cost; GSAP would duplicate Motion | ✓ Good — Phase 10: React `<ViewTransition>` drives the thumbnail morph and the view crossfade, justified rows are built in-house, and no layout or lightbox library was added |
| swissALTIRegio (10 m) instead of swissALTI3D | swissALTI3D lacks the Italian side south of the summit (10 tiles); Regio is hole-free across the border and ample for a 512² heightmap — user decision 2026-10-10 | ✓ Good — 11 × 11 km extent (Tim: "defaults", 08-04) aligned to the COG grid, no resampling, no holes |
| Film-scan photo without GPS gets a hand-placed "approx." pin | Keeps all 4 photos on the map and ascent without inventing precision | ✓ Good — Riffelsee north-shore pin (±100 m) approved by Tim at 08-10; dashed footer tick |
| Move GPS-bearing originals (194 MB) out of `/public` | They were publicly downloadable at full resolution with GPS EXIF | ✓ Good — 08-02 (gitignored `assets/photos-original/`), enforced by the 08-09 served-image guard |
| `/photos` opens on the Map view | User preference: lead with the most distinctive view; Grid and Carousel one click away | ✓ Good — Phase 10; `?view=` set via `router.replace`, so switching adds no history entries |
| Deleted playground routes resolve to the designed 404 (no redirects) | No known inbound links | ✓ Good — Phase 7 shell 404 |
| Coordinates rounded to ~10 m and shown in the lightbox | Useful context without exposing more precision than needed | ✓ Good — rounding in Phase 8 (4 dp at extraction, `Coord4` schema, CI-checked); shown in the Phase 10 EXIF strip |
| Photos "all rights reserved" | Supports licensing enquiries via Contact | ✓ Good — Phase 10 rights line on every photo, no download button; right-click and Save image left alone |
| Add photo deep links + full lightbox, and SEO/link previews to scope | Research gaps G1–G3, G2; users expect shareable photo URLs and per-page previews | ✓ Good — deep links and lightbox in Phase 10; per-route metadata, per-slug OG cards, sitemap and robots in Phase 12 (SEO-01 to SEO-03) |
| Previous/next in the lightbox and on the photo page use `history.replaceState` | Stepping must add no history entries, so Back always closes the lightbox (Tim's OQ1 answer, "A: replaceState both", 2026-10-26) | ✓ Good — Phase 10 |
| Zoomed-photo drag prevention kept as an exception to "no right-click or drag blocking" (LBOX-07 / UI-SPEC) | On the 1:1 zoomed photo a mouse drag pans the stage; right-click, Save image and fitted drag stay native (Tim: "Keep, record exception") | Accepted (Phase 10) |
| Wide map plate 240 → 256 px with nowrap title and altitude; plate clearance a 16 px dot square | The Linux CI render wrapped the longest title inside 224 px; the 16 px square reproduces the UI-SPEC 312 px compact floor (Tim, 10-13) | Accepted (Phase 10) — approved UI-SPEC deviations |
| Defer "Ask about this photo" and terminal step controls/transcript | Not needed for v2.0; the demo still gets a WCAG 2.2.2 pause control | Step controls and transcript shipped as ENG-06 (v2.1 Phase 14); "Ask about this photo" is still open as PHOTO-F1 |
| Zero-diff exception policy for upgrades | A screenshot diff that is a verified upstream bug fix matching the code's intent may be re-baselined, with Tim's explicit approval, a documented reason and per-slug checks (Phase 7) | ✓ Good — 3 exceptions (motion 14, Next 16.4 SWC, Chromium 156) ratified at Phase 7 UAT |
| Visual baselines come only from the CI `workflow_dispatch` container; only Tim commits PNGs | Linux-rendered, reproducible baselines; a human reviews every pixel change (Phase 7) | ✓ Good |
| R3F canvases render only through `SafeCanvas` | R3F ≥ 9.8 rethrows WebGL-creation errors through React; the error boundary keeps pages up (Phase 7) | ✓ Good |
| Phase work lives on `gsd/phase-NN-*` branches; Tim merges to `main` | `main` is protected for executors (Phase 7) | ✓ Good — the v2.0 audit found `main` unprotected; since Phase 13 the `main` ruleset (13-16) requires `CI OK` and allows no bypass |
| Leave public git history as is (D-12): GPS-bearing originals at 287c2e9 (deleted in 347d8e1) and full-res copies at 8fa0991 stay reachable in history | Tim accepted the exposure; no history rewrite or force-push; a git filter-repo purge stays possible later as a separate step Tim runs | Accepted (Phase 8) — re-raised as code-review CR-01, recorded as deferred under D-12 |
| Phase 8 branch stacked on the unmerged Phase 7 tip | `origin/main` lacked Phase 7 and the Phase 8 plans; Tim chose "Stack on HEAD" and sequential execution (2026-10-24) | ✓ Good — all stacked phases merged together in PR #109 |
| Photo heights from the DEM, not EXIF altitude (D-17) | One consistent surface for footer, altimeter and terrain; EXIF altitude is noisy (gorge photo DEM 1,668 m vs GPS 1,715 m) | ✓ Good — `lowestDemM` 1,617 m starts the altimeter rail |
| Meteorological seasons for photo tags; capture year only for the film scan | September photos read "autumn"; the 2020 scan date never surfaces (Tim approved at 08-10) | ✓ Good |
| Hillshade poster: NW light 315°/45° + 270°/55°, linear gamma | Tim approved the poster as rendered (08-06) after seeing the light/mid-grey trade-off; tuning stays in the `HILLSHADE` block | ✓ Good |
| Frame-budget decline under automation: tests opt in to a measure-only flag (`window.__ascentBudgetMeasureOnly`); one real-decline e2e keeps the real budget | CI runners cannot hold the 50 ms median, but the poster fallback must stay tested; real visitors are unaffected (Tim, 09-11 and 09-13) | ✓ Good — Phase 9 |
| HOME-08 measured as total JS after the canvas is ready plus mobile LCP ("total-keep") | The canvas chunk arms before the load event on the HOME-08 profile, so an initial/late split measures nothing (Tim, 09-13) | ✓ Good — 444,761 ≤ 468,770 B; LCP 3,112 ≤ 4,692 ms |
| A frame-budget downgrade lasts the session (module-level, until a full reload) | Simpler than re-probing on every mount; documented in the JSDoc (IN-05, Tim: "Keep sticky, document") | Accepted (Phase 9) |
| Altimeter rail in its own sticky aria-hidden layer after the track | The hero scrim painted over the rail at 768–1023 px (1.3–2.5:1), and no z-index inside the sticky stage could escape it (G-09-4, Tim's option B) | ✓ Good — Phase 9 gap closure |
| Compact summit plaque except on landscape 1100–1943 px stages, and only with motion-safe; 3D summit framing fits the pins into the clear rectangles around the plaque | The fixed-pixel plaque covered pins on short, portrait-tablet and 768–1069 px stages (G-09-2, Tim: "Compact plaque + measured 3D") | ✓ Good — Phase 9 gap closure |
| box and coin-flip replace both CLI_X projects (D-22) | CLI_X is discontinued; Tim at the 11-02 checkpoint: "Both CLI_X projects out" (2026-11-01) | ✓ Good — Phase 11 re-planned (11-02 to 11-18) and shipped; ENG-03 dropped with it (D-24) |
| coin-flip is private: no repository link, summarised in general terms, no defect ids or internals in the public `.planning` (D-12, D-23, D-30) | The portfolio repo and its planning docs are public | ✓ Good — Phase 11 shows "Source: private repository · Ask for a walkthrough" |
| Every metric claim audited: sourced or softened (D-09, D-28) | Honest metrics; Tim approves every figure and wording | ✓ Good — Phase 11; coin-flip's "0 network calls" was softened out of the strip, and box source links are named after their tile (G-11-4, 11-19) |
| Phase 11 branch stacked on the unmerged Phase 10 tip | `origin/main` still lacked Phases 7 to 10; Tim chose "Stack on Phase 10 tip" and sequential execution (2026-11-01) | ✓ Good — all stacked phases merged together in PR #109 |
| Static-poster pin cases accepted as decorative: waypoint 3's label hidden at about 768–1090 px (D-09 amended), the portrait-phone summit (pin 4 and the triangle past the edges), landscape phones (pin 3 under the compact plaque) and reduced motion (full plaque over the pins at 375 × 667) | Poster pins keep fixed plan-view positions (D-16); live 3D is unaffected | Accepted at Phase 9 UAT (round 2) |
| One canonical host, `site.url` (D-13), a required `Site` field that feeds `metadataBase`, every canonical, the sitemap and robots (12-09) | One constant instead of host strings per route; the `data/site.ts` comment cites D-13's costly reversibility, since a host change moves every canonical and OG URL | ✓ Good — `https://www.tlui.de` since quick 261105-wty; Tim chose "www.tlui.de" on 2026-11-02; the live miss-path retest passed on 2026-11-05 (Phase 12 deferred-items.md row) |
| Unknown photo and project slugs: a server-rendered 404 through a `proxy.ts` rewrite, then a proxy self-fetch of the neutral `/<section>/_` 404 so the typed slug stays out of the response, script data included (12-02 and its follow-up: b32eb35, 67970b3, d9df0bf) | HTTP 404 with the D-11 section link; Next writes the request URL into the flight payload, which no rewrite can change. Tim on the no-echo check: "cover script data too"; on pinning the self-fetch to loopback and Vercel hosts: "A"; on scrubbing other 404s: "Leave as is (Recommended)" | ✓ Good — a fetch failure or any other host falls back to the plain rewrite (still a 404, slug back in flight data); the self-fetch on a deployed preview is a 12-24 UAT item |
| CSP built by a tested `buildCsp`: `upgrade-insecure-requests` dropped only for http on loopback (D-17 condition), `connect-src 'self'`, `'unsafe-eval'` only under `next dev`, GitHub raw-content origin dropped (12-02) | Local WebKit can load the production build; a fresh build has no `eval(` or `new Function(` in any chunk; Tim acknowledged info.csp without veto (12-01) | ✓ Good — the live production header is a 12-24 UAT item |
| Network-first service worker: navigations stored only when ok, basic and not redirected; `/offline` precached with its assets; one reload per tab on update, never with a dirty field (12-08) | No visitor sees stale v1 pages after a deploy (EDGE-02); sw.reload-once = yes and vercel.plan = Hobby (no Skew Protection) from 12-01 | ✓ Good — the hero contour joined the install precache in 12-30 |
| One shared static OG template (Satori/next-og) with committed full OFL font instances and token hexes; per-slug photo and project cards keep rendering on first request with per-slug alt (12-10, 12-14) | Fonts read from disk at build, never served; the latin subset lacks the U+2192 arrow. Prerendering per-slug cards broke under Next 16.4, and Tim chose "Keep runtime render (Recommended)" over a generic alt (12-19) | ✓ Good — default card prerendered at `/opengraph-image`; per-slug cards route-cached after the first request |
| WebKit in CI next to Chromium and Firefox, with `--fail-on-flaky-tests` and retries unchanged; per-platform WebKit tags with reason comments, never `test.skip` (12-23) | Playwright's Linux and Windows WebKit fail different tests; one engine-wide tag would hide passing coverage. Tim on the re-baseline: "No round 3" | ✓ Good — green on 147bc82 (run 41571031827, 501 + 432 + 430, 0 flaky); real Safari stays a hand check |
| Permanent production audit gate: axe, CLS, CSP events, console and page errors, images and same-origin links on every route at three widths and in 9 states (12-20) | VERIFY-02 and VERIFY-04 as one spec that fails CI on any finding, not a one-off audit | ✓ Good — 54/54 in three engines with zero findings; no app change needed |
| Package and D-25 hygiene (12-06) | Tim: zod "Approve (Recommended)"; fflate "Approve scoped (Recommended)"; THREE.Clock warning "Defer (Recommended)"; Home canvas arm after the load event "Canvas fix" | ✓ Good — zod 4.6.7, fflate 0.8.3 and 0.6.11 overrides, npm audit 46 → 44 |
| Phase 12 reached production before the merge: Tim promoted the `53171db` preview so 12-UAT test 6 could check the real site (2026-11-05) | `/gsd-ship` only accepts a passed verification, and test 6 needed production | Production passed test 6. PR #109 merged as `559bd72` the same day, so production deploys from `main` again |
| Two keyboard findings accepted unfixed at 12-UAT test 3 (Tim: "pass", 2026-11-05) | Focus can land off-screen after stepping in the lightbox then pressing Escape in short windows; the 375 px mobile menu clips the sides of the focus ring | ✓ Fixed in v2.1 Phase 14 (LBOX-08, SHELL-08); the browser's scroll restoration undid the reveal after Escape |
| Ship Phases 7-12 as one milestone PR, not six stacked PRs (2026-11-05) | Tim: "One milestone PR (Recommended)"; planning docs cite SHAs, so it merged with a merge commit | ✓ Good — PR #109, merge commit `559bd72` |
| Close v2.0 carrying its tech debt instead of adding a cleanup phase (2026-11-05) | All active requirements met and the site is live; Tim chose option A after the audit | Override closeout: Phases 7-11 read `stale` and 18 open artifacts were acknowledged. v2.1 Phases 13 and 14 closed most of that debt |
| v2.1 photo series are grouped by region, not by trip or theme (2026-11-12) | Tim's choice at milestone start; Zermatt becomes the first region and grows | ✓ Good — three regions live: Zermatt (7 photos), Ortler (2) and Saalfelden (2) |
| Alps-wide contour overview plus one local terrain plate per region (2026-11-12) | Keeps the Matterhorn map model per region while the album spans the Alps (Tim: "Overview + local") | ✓ Good — Phases 16 and 18; the overview is 14,302 B brotli, and a new region is data plus a title |
| Home ascent stays the Matterhorn with its four waypoints (2026-11-12) | The Matterhorn remains the site's signature; Home links to the wider album | ✓ Good — Phase 15 gave Home its own waypoint list, so new photos change nothing there |
| Drone video: one silent, same-origin loop per region page, in a slot near the header; films with sound deferred (2026-11-12, after research) | Loops reuse the clip pipeline and need no CSP change; films can't be self-hosted on Vercel Hobby (100 GB/month shared transfer, 30-day pause on overrun) | ✓ Good — shipped for Saalfelden in Phase 19; HOME-08, the CSP and Home are unchanged |
| v2.1 launch regions stay inside the swissALTIRegio footprint (2026-11-12) | Its Italian and Austrian fill (TINITALY, DGM Österreich) is already credited, so local plates need no second source, library or credit; regions further east are deferred (DATA-F1) | ⚠️ Revisited — 2026-11-15 (16-CONTEXT D-06 to D-09): the launch regions are Ortler (inside) and Saalfelden (outside, about 12.85° E), where Tim's Austrian photos and drone shots are. Tim chose "B: Saalfelden on BEV now" over deferring it, so v2.1 adds BEV ALS DTM, an EPSG:3035 plate type, proj4 (scripts only) and a BEV credit; one source per plate still holds |
| Photo URLs stay `/photos/<slug>`; regions get their own pages on a non-colliding path (2026-11-12) | No redirects, every existing link and OG card keeps working, and the lightbox intercept and proxy 404 handling stay as they are (Tim chose this over nesting photos under regions) | ✓ Good — Phase 17; the region path is `/photos/regions/<id>` |
| The Map/Grid/Carousel view switch is retired; the overview and region pages replace it (2026-11-12) | The Carousel was built for 4 photos; old `?view=` URLs land on the matching new page and their tests are rewritten, not deleted; a Grid toggle is deferred (REGION-F2) | ✓ Good — Phase 18; live, `?view=grid` and `carousel` answer 308 to Zermatt and `map` shows the overview |
| Data credits: a short credit in each map's sheet margin plus a `/sources` page linked from the footer (2026-11-12) | The footer can't change per page on client navigation, and Copernicus needs its full notice | ✓ Good — Phase 18 |
| JSON-LD without `license`; per-photo coarser location override (2026-11-12) | No image-rights page in v2.1; new photos and drone take-off points near homes can be shown coarser than 4 decimals | ✓ Good — precision per photo in Phase 16, JSON-LD in Phase 17 |
| `main` ruleset (2026-11-13, D-01 to D-05): repository ruleset id 27216079 "main", no bypass actors, pull request required (0 approvals), merge commits only, required check `CI OK` pinned to the GitHub Actions app (integration 15368), strict up-to-date checks off, deletion and force-push blocked; the inert `automated-actions` ruleset 10401314 deleted. Emergency path: Tim disables the ruleset in Settings → Rules | A red PR must not reach `main`, and with no bypass actor nobody, agents included, merges around the gate. Merge commits keep the SHAs that planning docs cite. GitHub added `require_extra_approval_for_unattributed_changes: true` to the live `pull_request` rule (not in `main-ruleset.json`); with 0 approvals it is expected to be inert, no 13-19 proof was blocked by it, and it is the first field to check if a PR ever waits on an approval despite a green `CI OK` | ✓ Good — Tim applied it (13-16); `gh api` matched every field the payload sets; a deliberately red PR was refused live (13-19) |
| `[ci skip]` heads: D-06 option A, the relay mirror (2026-11-13, Tim's 13-19 selection "a-confirmed (Recommended)") | A `pull_request_target` workflow that never checks out PR code confirms GitHub skipped the PR's CI, dispatches `ci.yml`, waits and mirrors the result as `CI OK`. The accepted exception to unique check names: on marked PR heads only, both the relay and the dispatched run emit `CI OK`. The relay never runs on pushes, so Deployment Checks only see `ci.yml`'s `CI OK` (Pitfall 8). Untested path: a code-changing marked head makes the relay wait about 40 minutes for a full run; the mirror job's timeout is 100 minutes (watched on the first such PR, Phase 13 `deferred-items.md`) | ⚠️ Superseded by Phase 19.1: GitHub has blocked `pull_request_target` on public repositories by default since 2026-12-02, so the relay no longer started; it is removed (next row) |
| Skip-marked PR heads: no relay, the pull request stays blocked (2026-12-19, Phase 19.1; Tim chose the milestone audit's option B, removing the relay, over an Actions policy that allows the event) | Accepted risk: a pull request whose head commit carries a skip marker gets no `CI OK`, so it cannot merge until a commit without the marker is pushed. It fails closed, ordinary and docs-only pull requests are unaffected, and the audit found that the installed GSD no longer writes the marker. With the removal, `pull_request_target` is banned in every workflow (D-01) and `ci.yml` has no manual start (D-02) | ✓ Good: live proof on pull request #168, a marked head read BLOCKED without a `CI OK`, and one commit without the marker made it CLEAN (19.1-02) |
| The `CI OK` guard stays a line-by-line reader with stated limits (2026-12-20, Phase 19.1; Tim chose the parser-free fixes over a second pass with `js-yaml`) | It catches mistakes, and somebody with push access could edit the guard itself. It now fails a workflow whose jobs it cannot read, any expression job name and `statuses: write`. Accepted risk AR-19.1-03: unusual YAML such as an escaped name or a job written as a flow map still gets past it | ✓ Good: 285 of 285 selftest cases; on 59 probe files nothing the old guard caught gets through, and ordinary workflows pass |
| Upstash keep-alive doubles as the limiter monitor (2026-11-13, D-13, D-14) | `upstash-keepalive.yml` PINGs Upstash daily (`23 5 * * *`) and on `workflow_dispatch`, fails loudly when Upstash does not answer, never runs on PRs and never joins `CI OK`. Residual risks: GitHub pauses scheduled workflows after 60 days without repository activity (it emails first; re-enable from the Actions tab), and Vercel Hobby keeps runtime logs for only about an hour, so a limiter failure is caught by the monitor, not found in old logs | ✓ Good — first manual run 43466849915 succeeded ("Upstash answered PONG", 13-17) |
| Production gate: Vercel Deployment Checks require `CI OK` before production (2026-11-13, D-07) | With strict checks off, a merge commit is not byte-identical to the tested PR head, so production should wait for the merge commit's own `CI OK` (promotion about 40 minutes after a merge). If the gate does not hold, the D-07 residual applies: the merge commit deploys before its own CI finishes. Deploying production from GitHub Actions and turning on strict checks were considered and rejected. Tim's reply in 13-16 was "applied, deployment checks on"; the agent could not verify the setting through an API, and the d48af99 production deployment predates it | ✓ Good — live proof on the phase-close merge `aef25e2` (PR #147, 2026-11-13 UTC): Vercel reported "Waiting for checks to complete" from 23:28:02Z, `CI OK` went green at 23:55:05Z, and the deployment completed at 23:55:07Z (13-UAT test 1, Tim: "pass") |
| Docs-only fast path inside `CI OK` (2026-11-12, D-08, D-09; Tim chose it over "every PR runs all") | A `changes` job classifies the diff. Docs-only means `.planning/**` plus `README.md`, `AGENTS.md`, `scripts/README.md`, `e2e/visual/README.md` and `.github/copilot-instructions.md`, never a blanket `*.md` (guard selftest fixtures are READMEs). Anything unclassifiable runs the full CI, and workflow-level `paths:` filters stay banned by a guard because they leave the required check pending. On `pull_request` events the classifier compares the PR base with the head, so a docs-only push to an open code PR still runs the full CI, by design: the gate judges what would merge (13-15) | ✓ Good — a docs-only PR got a green `CI OK` in 29 seconds (13-19) |
| LBOX-08: restore focus with a reveal in `restoreFocus`, run once immediately and once in the next animation frame (2026-11-14, 14-03) | Every lightbox close is a history traversal, and the browser's scroll restoration ran after the focus microtask and undid the reveal. No scroll listeners or timers, `history.scrollRestoration` untouched, and the target rounds outward to a whole pixel (Chromium left the ring 0.375 px under the edge) | ✓ Good — 14-row e2e matrix green; 14-UAT keyboard re-check passed at 1366x650, 1280x560 and 720x450 in Edge and Firefox (ring lands flush on the viewport bottom, 0 px spare) |
| HOME-10 rail scrim takes the locked P3 stops at `w-56`, reversing 12-07 D-24 (2026-11-14, 14-02) | D-24 had accepted 4.81:1 behind "2,760 m approx." at 768 px; the P3 stops lift every label above the 5:1 aim on both surfaces | ✓ Good — lowest 7.91:1 (live canvas, 1440 px) and 7.93:1 (poster, 768 px) |
| Terminal command bar: dot row `gap-2` → `gap-1` (2026-11-14, Tim: "c: dot row gap-1 (Recommended)") | Desktop Chromium's 10 px `scrollbar-gutter` left 299 px inside the bar at 375 px and the locked spec wrapped the dots 3 + 1 | ✓ Good — one 48 px row in Chromium and Firefox (61b390a); 14-UI-SPEC Contract 1 amended |
| Photo identity and country come only from `data/photos/photo-map.json` (2026-11-14, 15-06/15-07, D-01, D-02) | `photos:exif` assigns ids by exact file-name lookup, so an unmapped original or two records naming one file fail extraction; country is a closed enum (AT, CH, DE, FR, IT, LI, MC, SI) copied from each record, never defaulted from the region or derived from coordinates | ✓ Good — 4/4 photos carry Zermatt/CH; selftest covers missing, stale, unknown-region and bad-country records |
| Home membership is an explicit list: `homeWaypointIds` → `homePhotos()` → `buildWaypoints`, and the rail start exists only as `homeLowestDemM` (2026-11-14, 15-08/15-09, D-08) | A global "lowest photo" would move the Home rail the day a lower region lands; the generator's global rail start was removed with its five readers | ✓ Good — an injected-data test adds a 900 m photo from another region and an unlisted Zermatt tie; ascent, 1,617 m, 4 ticks and the trail sign are unchanged |
| GUARD-10 via `@jest/globals` imports, not `@types/jest` (2026-11-14, 15-01 to 15-03) | `@types/jest` needed Tim's vetting; explicit imports type the globals with no new dependency, and every remaining error was fixed from real signatures with no `any`, ignore directive or new `@ts-expect-error` | ✓ Good — `npm run type-check` (app, Jest, e2e) exits 0 |
| Telemetry guard has no originals-folder exception (2026-11-14, 15-12, assumption A-15-12) | An ignored, untracked sidecar under `assets/photos-original/` or `assets/clips-original/` is skipped by `--exclude-standard`; a force-added one fails like anywhere else | ✓ Good — accepted (Tim, 2026-11-15, Phase 16 D-05: "Keep it (Recommended)"); reversible in one `repoTelemetry()` condition and one selftest case |
| Per-photo location precision and kind are required and applied at extraction (2026-11-23, Phase 16 D-01 to D-04, 16-01) | A photo or drone still near a home or take-off point can be shown at 3dp or 2dp; rounding before the sidecar write means no finer value is ever committed, and aerial stills show the ground height, labelled | ✓ Good — Tim chose each photo's level in 16-08 and 16-17; `photos:build` and the `Position` schema re-check the rules in CI (16 WR-01, WR-03) |
| Alps overview: variant C contours, no hillshade (2026-11-23, Tim at 16-02: "C, no hillshade (Recommended)") | 14,312 B brotli against a 30,000 B budget; the hillshade AVIF alone measured 25,515-44,436 B. Mont Blanc 4,806 m (IGN), Triglav kept and marked secondary | ✓ Good — built at 14,302 B brotli in 16-15, server-only |
| Saalfelden plate on BEV ALS DTM, 12 km, EVRF2000-AT (2026-11-23, D-28, D-29; credit line with DOI at 16-11) | Saalfelden lies east of swissALTIRegio; the S25 photo outside a 12 km plate stays out | ✓ Good — committed in 16-12, sha256-pinned, credit stored with the source |
| Planning files from v2.0 keep their finer photo positions (2026-11-23, Tim at the 16-01 D-25 halt: "Keep history (Recommended)") | The three published photos appear at about 1 m in eight committed v2.0 planning files; the repo is public and `main` blocks history rewrites | Accepted risk AR-16-04 (16-SECURITY.md); no Phase 16 file adds such a value |
| Region pages live at `/photos/regions/<id>`, photo URLs stay `/photos/<slug>` with no redirects (2026-11-23, Phase 17, after the static-sibling intercept spike) | A static `regions` sibling under `/photos` works under webpack and Turbopack with a null `@modal/regions/[region]` page and a three-segment proxy branch; region ids, photo slugs and reserved segments are tested pairwise disjoint (D-03) | ✓ Good — the v2.0 four pages identical except JSON-LD (identity harness differing=0 of 36); deployed region card passed at 17-UAT |
| JSON-LD rights come from the footer line, and approximate positions are a GeoCircle (2026-11-24, Phase 17 D-14/D-16, review IN-02) | Tim picked option (a), so case-study `copyrightNotice` is `siteRights()`; Person carries no creator/copyright/credit (schema.org defines them on CreativeWork); exact positions stay GeoCoordinates, approximate ones become a `geoMidpoint` + `geoRadius` so no structured value is finer than the page | ✓ Good — pinned per node in `lib/__tests__/json-ld.test.ts`; `schema-dts` is an exact, type-only devDependency |
| The overview and region sequences replace the v2.0 light table (2026-11-26, Phase 18 D-27, 18-24 to 18-27) | Map/Grid/Carousel, the view switcher, `PhotosHeader`, the justified grid, the 3D carousel and `useProgressiveTextures` were deleted with no remaining importer; each retired test has a named successor row and none was merged; `@react-three/drei` was removed and `@types/three` 0.183.1 pinned as an exact devDependency (Home's terrain types need it) | ✓ Good — client JS 1,827,405 B, under the Phase 18 cap of 1,855,841 B; CI 45890503806 green incl. Visual Regression |
| Share always carries the canonical URL, never the window address (2026-11-26, Phase 18 T-18-39, 18-07/18-18) | The server builds `site.url` + `photoHref`/`regionHref`, so a shared link never leaks a preview host or query state. Consequence: links shared from a preview to routes that exist only on an unmerged branch 404 on `www.tlui.de` until the branch ships | ✓ Good — 18-UAT test 1 (Tim, phone): `https://www.tlui.de/photos/riffelsee-reflection` shared and opened, cancel shows no failure line; recheck region links after the merge |
| The loop's poster is frame 0 of an out-and-back film and is its own responsive picture, not the video's `poster` attribute (2026-12-19, Phase 19 D-05, D-11) | Playing the stretch forth and back needs no cut or blend (a crossfade showed the castle twice), and a separate `<picture>` gets AVIF/WebP in three widths, which a `poster` attribute can't | ✓ Good — Saalfelden's LCP 2,088 ms against 3,860 ms with the cover photo (container, median of 5); the size difference explains only about 0.5 s of it |
| Each clip id has its own byte cap; the global 1.5 MiB cap is never raised (2026-12-19, Phase 19 D-12) | A real loop at 1280 px needs 3.3 MB; a second literal in the served-asset guard, pinned equal by a test, stops a silent raise | ✓ Good — one exact file name gets the larger cap, every other MP4 keeps the old one |
| Close v2.1 carrying its tech debt (2026-12-20) | All 39 requirements are met and the site is live. Tim chose to mark 10 finished items resolved, defer the 11 open ones and override the stale reports of Phases 13 to 19 | Override closeout. The debt is listed under Context |
| v2.2 scope: every open item except the features that need new content (2026-12-26) | Tim: "Everything except big ones". New regions, films with sound, a blog and print ordering need photos, films, posts or a print provider | — Pending |
| Slim CI: basics plus a Chromium smoke suite on every pull request and push to `main`; the full three-engine suite, visual regression and baselines run by hand only (2026-12-26) | "It is just a portfolio page and doesn't require an extensive pipeline." The repository is public, so the gain is speed, fewer runs and a shorter production hold, not saved minutes. Tim chose the recommended options for all three | — Pending |
| Dependabot monthly and grouped; the audit fails `CI OK` on production high or critical advisories and on audit errors (2026-12-26) | 11 of 37 CI runs in 30 days were Dependabot pull requests; dev-only findings stay warnings | — Pending |
| REGION-F3 and PHOTO-F3 ship now but show only when useful (2026-12-26) | The regions hold 7, 2 and 2 photos; the index appears past a threshold and a filter only when it splits the set, tested with injected data | — Pending |
| Client-JS budget (PERF-03): base and cap 1,841,772 B in 24 files, with no allowance line yet, in `scripts/ci/client-js-budget.json` (2026-12-27). Each feature phase (22 to 25) may add one allowance line of 4,096 B, in its first plan and in a commit without feature code (20 D-20). A base reset is a commit that changes only the budget file, records the bytes, the cause and the triggering commit, and needs Tim's OK (20 D-21) | Tim: "A1 and B1" (2026-12-27; A1 is a cap equal to the base) and "yes to all" for the 4,096 B (2026-12-26). Method: the raw byte sum of every `.js` file under `.next/static/chunks` after `npm run build`, measured by CI run 52037099794 on commit `19d6bb7` (Linux; the CI build is the one that counts) | ✓ Good — a build over the cap fails the CI build job and `CI OK`; CI run 52041122086 on `9272e16` is exactly at the cap |
| Photo page LCP budget (PERF-04): 4,600 ms for the median of `/photos/riffelsee-reflection`, in `e2e/perf/photo-baseline.json` (2026-12-27). The region pages stay record-only | Tim: "A1 and B1" (2026-12-27; B1 is the median plus 10 %, rounded up to the next 100 ms). Measured median 4,160 ms, perf run 52039294942 on commit `19d6bb7`: Pixel 7 profile, 4x CPU slowdown, median of five in the CI container. The gate runs in the on-demand `perf` suite; Phase 21 moves it to the full suite | ✓ Good — perf run 52043158294 on `9272e16` passed with 4,168 ms |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-12-27 after Phase 20*
