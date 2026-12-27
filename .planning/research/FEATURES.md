# Feature Research

**Domain:** Photography and engineering portfolio (static Next.js site), milestone v2.2 "Survey Refinements": a slimmer CI, photo features the site can build without new content, and the low-window Pause todo
**Researched:** 2026-12-26
**Confidence:** MEDIUM overall. HIGH where a primary spec or vendor doc was read for this research (Google Search Central, W3C WCAG Understanding, MDN, the Next.js guides bundled in `node_modules/next/dist/docs`, Playwright and GitHub docs). MEDIUM to LOW for UX conventions, which come from common practice and not from measured studies. The research-plan seam rates every web fetch LOW by default. Claims marked HIGH below rest on the official page itself, not on a secondary write-up.

Scope: only the v2.2 items. The features that already exist (overview map, region sequences, map collars, altimeter rail, lightbox, Share, LV95, drone loop, JSON-LD, summit register) are treated as fixed dependencies, not researched again.

---

## How each feature works, and what visitors expect

### A. Slim CI: the smoke suite and the manual full suite

**What a smoke suite is for.** It answers one question on every pull request: "did this change break something a visitor would notice right away?" On a mostly static site the costly regressions are a route that 500s or 404s, a hydration or script error, a CSP violation that blocks a chunk, a broken intercepted lightbox route, an accessibility break on a key template, and a service worker that serves stale or broken pages. Pixel drift, cross-engine quirks and performance budgets cost more minutes per regression found, so they move to the manual run.

**The most protection per minute, in priority order** (target: about 30 to 40 tests, Chromium only, against `next start` of the build job's artifact, about 2 to 3 minutes):

| # | Check | Why it gives the most per minute | Cost |
|---|-------|----------------------------------|------|
| 1 | HTTP sweep over every `/sitemap.xml` URL (22 today) through Playwright's `request` context: status 200, HTML content type, a CSP header with a nonce; plus one unknown photo slug and one unknown region that must answer 404 without echoing the slug | Catches dead routes, broken `generateStaticParams`, proxy rewrite mistakes and a lost CSP in seconds, with no browser rendering | Seconds |
| 2 | Template render sweep in the browser (Home, `/photos`, one region, one photo page opened directly, `/projects/box`, `/contact`, `/sources`, `/roadmap`, the 404): no `console.error`, no `pageerror`, no `securitypolicyviolation` event, no failed same-origin request (chunks, images, the MP4 HEAD), an `h1`, and JSON-LD that parses | The single highest-yield browser check; it is what `e2e/audit.spec.ts` already does at three widths. Run it at one width (1440) | ~30 s |
| 3 | axe (serious and critical) on the overview, a region page, the lightbox open, the contact form and the Home poster | Accessibility is a project-level promise, and axe on 5 states is cheap. The other widths and states move to the full run | ~20 s |
| 4 | Three journeys: region page to lightbox (intercepted route), arrow step (URL changes through `replaceState`, no history entry), Escape (focus returns to the trigger, LBOX-08); overview marker or list to region; contact form invalid submit shows the error summary (no request reaches Resend) | These are the interactions with real history and focus logic, where a regression is invisible in a static render | ~30 s |
| 5 | Home under reduced motion: the poster renders, the rail labels exist, no canvas needed | Home is the front door; WebGL is flaky on CI runners, the poster path is not | ~10 s |
| 6 | Service worker: registers, precaches `/offline`, a navigation after "going offline" gets the offline page | A broken worker keeps hurting returning visitors after the fix ships, so its blast radius is larger than its test cost | ~15 s |

**How to build it without deleting tests:** tag existing tests with `{ tag: '@smoke' }` (or tag a `describe`) and add a `smoke` project with `grep: /@smoke/` in `playwright.config.ts`; the full run ignores the tag (HIGH, [Playwright annotations](https://playwright.dev/docs/test-annotations)). New smoke-only tests (check 1) live in their own spec. The test-count ratchet (`guard:tests`) must count both runs, so moving a test out of the per-PR path is never read as a deletion.

**What the manual "full suite" workflow should hold** (`workflow_dispatch` only, never a required check):
- Inputs: the ref, the engines (all three by default), and which groups to run (e2e, visual, audit, perf).
- The full Playwright suite in Chromium, Firefox and WebKit with `--fail-on-flaky-tests`, the per-platform WebKit and `@firefox-43967` tags unchanged.
- Visual regression (dark and light), the production audit spec at 375, 768 and 1440 in all 9 states, the photo sweep, and the HOME-08 perf gate.
- The baseline workflow stays its own dispatch (`visual-baselines.yml`); only Tim commits PNGs.
- When to run it (write this into the workflow description and the PR template): before any Next, React, Playwright, motion or Three upgrade; before a milestone close; after any change to the lightbox, proxy, CSP, service worker or terrain build; and on demand when a smoke failure looks engine-specific.

**Policy items visitors never see but the roadmap needs** (HIGH, [GitHub dependabot.yml options](https://docs.github.com/en/code-security/dependabot/dependabot-version-updates/configuration-options-for-the-dependabot.yml-file)): `schedule.interval: monthly`; `groups` with `applies-to: version-updates`, split by `dependency-type` (production or development) and `update-types` (minor and patch grouped, majors alone); a `cooldown` delays new releases and never applies to security updates. Security updates are raised from alerts, not on the version schedule. The audit gate is `npm audit --omit=dev --audit-level=high`, failing on a non-zero exit that is not a findings exit as well (the "audit call itself fails" case), with a separate warn-only full audit.

**Expectation to state plainly:** with visual regression off the per-PR path, a pixel regression is found at the next manual run, not at the PR. That is the trade Tim chose; the mitigation is the "when to run it" list above, not a smaller visual suite in the PR path (Linux baselines only render in the CI container, so a partial visual run costs nearly the same setup time).

---

### B. REGION-F1: sticky mini plate (locator inset)

**Convention.** A locator or inset map is a small, simplified map that sits beside the main content and answers "where am I?" while the content scrolls. Scrollytelling pieces (newsrooms, travel features) keep it sticky in a side column and move one highlight as each item scrolls past. Visitors expect: the whole region visible at once, every photo's spot shown faintly, the current photo's spot clearly marked, and no motion that competes with the photographs (MEDIUM: common practice, no single authoritative source).

**What that means here:**
- It is the region's own plate, scaled down, with the same pin language: solid dot for an exact position, hollow dashed for an approximate one (Contract 5, by shape not colour). The current pin gets the accent marker; the others stay muted.
- It reads the same "current photo" signal as the altimeter rail (`railCurrent`, two IntersectionObservers, no scroll listener). One signal, two displays, so they can never disagree.
- It sits in the margin column next to the rail, never over a photograph (photo overlays are out of scope). Shown from the breakpoint where a margin column exists (likely 1024 px and up); below that, the full plate above the sequence and the `n / N` captions already do the job.
- It must fit a low window: at 1440 x 800 the sticky stack (rail plus mini plate) has about 800 - nav - 48 px. Pair them into one sticky instrument or let the mini plate replace the top of the rail, rather than two sticky boxes fighting for height.
- Accessibility: decorative and `aria-hidden`, like the rail, because each caption already names the place and altitude. If its pins are clickable, follow PlateSheet: pointer-only anchors (`tabIndex -1`), so the keyboard path stays the sequence itself.
- Reduced motion: the marker jumps; otherwise it moves with the rail's `--duration-panel ease-erosion` transform.
- Items without a position (a drone loop placed inline by VIDEO-F2, if its spot is withheld) leave the marker where it was or dim it; never invent a pin.

**Complexity:** MEDIUM. A server-rendered SVG (the plate contours already exist per region) plus a small client island that only moves one marker. Depends on the client JS base being reset first (the cap had 9 B left at the v2.1 close).

---

### C. REGION-F2: grid (contact-sheet) toggle

**Convention.** Photo sites offer a dense overview next to the large view (Flickr, SmugMug, Adobe Portfolio, Lightroom web galleries). A contact sheet in the darkroom sense shows every frame small and whole. Visitors expect: one control with two clear states, the same order as the main view, clicking a frame opens it large, and getting back puts them where they were (MEDIUM).

**What that means here:**
- Frames stay uncropped (aspect-preserving tiles on gallery-black), in the same ascending-altitude order, numbered like the plate badges, with a one-line caption (place, altitude). A square-cropped grid would break the "uncropped" principle the whole region layout rests on.
- The control is a two-state segmented control, "Sequence" and "Contact sheet": two buttons with `aria-pressed` and labels that never change (HIGH, [WAI-ARIA APG button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/)), or a radio group. Focus stays on the control after switching; the change is visible and announced through the pressed state, with no focus jump. Space and Enter activate.
- A frame is a link to `/photos/<slug>`, so the existing intercepted lightbox opens. Closing it must return focus to that frame in the sheet; the LBOX-08 restore matrix needs sheet rows.
- In the sheet, the altimeter rail and the mini plate hide (they describe a scroll position the sheet does not have).

**URL state: recommend not storing it in v2.2.** Reasons: the region pages are prerendered, and reading the query on the server makes them dynamic, while reading it on the client (`useSearchParams` inside a `Suspense` boundary, HIGH, bundled Next docs `use-search-params.md`) renders the sequence first and swaps after hydration, a visible flash on shared links. `?view=` is already taken: old `/photos?view=grid` URLs answer 308 to Zermatt. With 7 photos at most, a shareable sheet link has little value. If Tim wants it later, use a new parameter name (`?layout=sheet`), `router.replace` (no history entries, as the roadmap filters and the v2.0 view switch did) and keep the canonical on the plain region URL.

**Show only when useful:** a contact sheet of 2 photos is noise. Recommend the same rule as REGION-F3 and PHOTO-F3: render the toggle only from a threshold (for example 6 photos), which shows it on Zermatt (7) and hides it on Ortler and Saalfelden (2 each). This is a decision for Tim; the spec says "on region pages".

**Complexity:** MEDIUM. A server-rendered sheet plus a client toggle. The sheet's thumbnail grid is the same component the REGION-F3 index needs, so build it once.

---

### D. REGION-F3: lightbox thumbnail index, shown past a threshold

**Convention.** Two shapes exist. A persistent filmstrip under the stage (Fancybox's Thumbs plugin is on by default; lightGallery has a thumbnail plugin), or an on-demand index grid opened from a button. PhotoSwipe ships neither, and relies on a counter and arrows (MEDIUM, library defaults). A filmstrip steals height from the photo on every screen, which matters most on gallery-black viewers and on phones.

**The threshold.** Below about 10 to 12 items, the counter (`3 / 7`) plus arrows, swipe and the end-of-series card get a visitor anywhere in a few presses, and a strip adds clutter. Past that, jumping to a known photo by stepping becomes tedious, and an index pays off. No study fixes the number; 12 (Tim's choice) is in the usual range (LOW, judgement). Make it one named constant and test both sides with injected data, since no region reaches it today.

**What that means here:**
- An "Index" button in the lightbox chrome with `aria-expanded`, rendered only past the threshold (absent, not disabled, below it).
- It opens a grid panel in place of the stage (a deliberate, temporary view the visitor asked for, not a persistent overlay on the photo). Thumbnails come from the smallest existing derivative and load only when the panel opens.
- Keyboard: Tab through the thumbnails (or arrow-key roving), the current one has `aria-current="true"`, Enter jumps to it through the same `replaceState` stepping (no history entry) and closes the panel. Escape closes the panel first and returns focus to the Index button; a second Escape closes the lightbox. Nested Escape inside the existing focus trap is the main risk.
- The index lists only the current region (LBOX-09 scope), plus clips if VIDEO-F2 puts them in the lightbox.

**Complexity:** MEDIUM. Ships "dark" today, so its tests and any visual baseline must use injected data.

---

### E. REGION-F4: overview pin to local plate morph

**How it works.** A shared-element morph: an element on the overview and an element on the region page carry the same view transition name, and the browser animates the old snapshot's box into the new one's (HIGH, [MDN Using the View Transition API](https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API/Using)). The site already does this for the photo thumbnail to lightbox morph with React `<ViewTransition name share="morph" default="none">`, and `app/globals.css` already turns view transition animations off under reduced motion.

**Facts from the bundled Next 16 guide (HIGH, `node_modules/next/dist/docs/app/guides/view-transitions.md`):**
- `<Link>`, `router.push` and `router.replace` are transitions, so the morph starts by itself.
- The morph plays only when the destination renders in the same commit, that is, when the region page is prefetched. If it suspends into a fallback, there is no pair and no morph.
- Browser Back, Forward, swipe-back and `router.back()` never animate (React skips view transitions on `popstate` to keep scroll and form restoration). The reverse morph exists only for an explicit in-page link back to the overview.
- Without browser support the navigation just happens. Same-document view transitions have been Baseline since Firefox 144 (October 2025) (HIGH, [web.dev](https://web.dev/blog/same-document-view-transitions-are-now-baseline-newly-available)).
- Names must be unique among rendered elements, or the transition is skipped (HIGH, MDN).

**What visitors expect:** "I zoomed into that part of the map." It should be quick (about 300 to 400 ms), never block input, and never replay on Back.

**Design recommendation:** morph the region's plate-extent rectangle on the overview (it is already drawn there) into the region page's plate sheet, not the round pin. A rectangle growing into the square sheet is the map's own logic (this extent is that plate) and avoids a circle stretched into a square. Two cautions: the rectangle lives inside an SVG, and capturing SVG child elements as transition snapshots is unreliable (LOW; spike it), so an absolutely positioned HTML box laid over the rectangle may be needed. The overview has both a marker and a list entry per region; only one element per name may render, so the name goes on the map element (or is set on the clicked element just before navigating).

**Complexity:** MEDIUM, mostly in the spike and the prefetch condition. The infrastructure exists.

---

### F. REGION-F5: country borders on the overview

**Cartographic conventions** (MEDIUM, common practice in national and Alpine maps): international boundaries are a thin line with a dash or dash-dot pattern, in an ink that is not used by any contour, often over a soft, wider band (the "boundary ribbon" of swisstopo and Alpine club maps). They sit above the relief and contours and below labels and pins. Country names on a small-scale overview are short labels (here ISO codes such as CH, IT, AT, FR, DE, SI, LI in the data typeface) placed inside each country, away from pins. A small-scale map uses generalized lines whose detail matches the rest of the sheet.

**Disputed or undefined borders in this extent:**
- Mont Blanc: France and Italy disagree about where the line runs on the summit area (about 75 ha) (MEDIUM, [Wikipedia, France–Italy border](https://en.wikipedia.org/wiki/France%E2%80%93Italy_border) and press). At overview scale it is far below one pixel, but the summit is a labelled reference summit, so its label should name the mountain and height only, with no country.
- Lake Constance: for most of the Obersee there is no legally defined border; Switzerland's view is a median line, Austria's a condominium, Germany holds no firm position (HIGH for "no legally defined border", [swisstopo, technical boundary in Lake Constance](https://www.swisstopo.admin.ch/en/technical-boundary-in-lake-constance)). Convention: end the boundary at the shore and draw the lake, not a line through it. Check whatever line the chosen dataset draws there.
- Natural Earth publishes point-of-view boundary variants; the default view is acceptable for the Alps (LOW, from memory of the dataset).

**Data and licence** (detailed choice belongs to STACK.md): Natural Earth is public domain, credit optional ("Made with Natural Earth") (HIGH, [Natural Earth terms](https://www.naturalearthdata.com/about/terms-of-use/)), but its 1:10 m set is generalized for about 1:10,000,000 and may look coarse next to the GLO-90 contours at the overview's on-screen scale. Eurostat GISCO countries come at 1:1M and 1:3M with their own download rules and a EuroGeographics credit (the terms page was not readable in this session; LOW). Either way: built at build time into the overview, clipped to its extent, projected like it, simplified, and inside the overview's byte budget (14,302 B brotli of 30,000 B used). The sheet margin credit, the map key and `/sources` gain an entry.

**Accessibility:** decorative. The region list stays the keyboard and screen-reader path; the photo country is already in the data and captions.

**Complexity:** MEDIUM (pipeline work in `scripts/`, plus the styling pass against the contours).

---

### G. PHOTO-F1: "Ask about this photo"

**Common patterns:** a link from the item to the contact page that carries a reference, or a `mailto:` with a prefilled subject. Galleries and stock sites put "Enquire" or "License this image" next to the item. Visitors expect the form to show what they are asking about, to let them remove it, and to keep their own message theirs (MEDIUM).

**What that means here:**
- A real link (`<a href="/contact?photo=<slug>">`), so open-in-new-tab and copy-link work, in the lightbox action row next to Share and on the full photo page. Following it leaves the intercepted lightbox; Back must return to the photo.
- The URL carries only the public slug. Never the visitor's name, email or message, and never free text such as `?message=` or `?subject=`: a crafted link could put words into a visitor's message or show attacker text on the site (the same reasoning as the proxy's no-echo 404). The slug is checked against the published photo list; an unknown one is ignored silently, never echoed.
- The form shows an "About this photo" line (title and a small thumbnail) with a Remove button, and sends the slug as its own validated field. The message field stays empty: a prefilled template would count toward the minimum length and let a visitor send nothing of their own. The email to Tim gets the photo title and canonical URL in its subject or first line.
- `/contact` is prerendered today. Read the parameter in a small client island inside `Suspense` (the form and page shell stay static, HIGH, bundled Next docs); reading `searchParams` in the page would make the whole route dynamic. Before hydration, the form shows no reference, which is fine.
- The honeypot, origin check and Upstash limit stay unchanged. The API schema gains one optional, allowlisted field.
- A plain `mailto:` alternative is not needed; the Direct contact panel already shows the address.

**Complexity:** LOW to MEDIUM (form field, schema, email template, tests). It pairs with SEO-F1: the image-rights page's "request a licence" path and the per-photo `acquireLicensePage` can both point to this prefilled link.

---

### H. PHOTO-F3: tag filters, shown only when a filter splits the set

**Conventions** (MEDIUM, faceted-navigation practice, [NN/g on applying filters](https://www.nngroup.com/articles/applying-filters/), Baymard, CXL): show counts so visitors do not pick a dead end; never offer a value that returns nothing (hide or disable it); keep the active filters visible with a clear "Show all"; apply instantly on a small set. The site's own roadmap already does segmented filters in the URL with empty combinations disabled, so visitors meet one pattern twice.

**The data today** (counted from `data/generated/photos.ts`):

| Region | Year | Season | Kind |
|--------|------|--------|------|
| Zermatt (7) | 2021 x5, 2019 x1, 2024 x1 | autumn x6, none x1 (film scan) | ground x7 |
| Ortler (2) | 2016 x2 | summer x2 | ground x2 |
| Saalfelden (2) | 2026 x2 | autumn x2 | aerial x2 |

So "splits the set" needs an exact rule, because the naive one ("at least two values") already shows a Year filter on Zermatt with groups of 5, 1 and 1, and a Season filter that only separates the undated film scan. Recommended rule, to confirm with Tim: a facet appears when it has at least two non-empty values, each with at least 2 photos, in a set of at least 8 photos. Photos without a value (season `null`) stay visible under "All" and never form an option. Under that rule nothing shows today, which matches "build now, show only when useful", and injected-data tests prove both sides.

**Where filters live: recommend inside the contact sheet (REGION-F2), not on the sequence.** The sequence is an ascent with an altimeter rail, a mini plate and `n / N` captions; filtering it would leave gaps in all three. In the sheet, filtering is the natural browsing tool and touches nothing else. The open question is the lightbox: opened from a filtered sheet, should it step through the filtered set? Visitors usually expect yes (the "n / N" then counts the filtered set). This is a decision for Tim; the simpler alternative is to open the lightbox on the full region and clear nothing.

**URL state:** if the sheet itself is not in the URL (see C), filters should not be either. If Tim later puts the sheet in the URL, use `router.replace` as the roadmap does.

**Empty state:** cannot happen under the rule above (single facets never offer empty values; with two facets, disable empty combinations as on the roadmap). Keep a defensive "No photos match. Show all" line for injected data.

**Complexity:** MEDIUM, mostly logic and tests. Depends on F2 if placed in the sheet.

---

### I. SEO-F1: the image-rights page and the JSON-LD `license`

**Google's rules** (HIGH, [Google Search Central, image metadata](https://developers.google.com/search/docs/appearance/structured-data/image-license-metadata)):
- `contentUrl` is required, plus at least one of `creator`, `creditText`, `copyrightNotice`, `license`. The site already has the other three.
- The Licensable badge needs `license`. `acquireLicensePage` is recommended.
- `license` is "a URL to a page that describes the license governing an image's use"; Google's own example is a site's terms and conditions, so an all-rights-reserved terms page qualifies. `acquireLicensePage` is "a URL to a page where the user can find information on how to license that image", and a general "how to contact you" page qualifies.
- "You need to add structured data for every instance an image is used, even if it's the same image." So the photo pages, the region `ImageGallery` items and any other page that shows a photo in its markup need the same properties.
- IPTC fields in the file (Web Statement of Rights, Licensor URL) are the alternative; where both exist and conflict, structured data wins. Display is never guaranteed.
- Image license metadata is not among the rich-result types Google retired in 2025 (MEDIUM, [June 2025](https://developers.google.com/search/blog/2025/06/simplifying-search-results) and [November 2025](https://developers.google.com/search/blog/2025/11/update-on-our-efforts) announcements list other types).
- What visitors see: in Google Images, a "Licensable" label on the thumbnail and, in the image panel, links to the licence details and to "get this image" (MEDIUM, from Google's 2020 launch description; the current doc only says the badge "provides a link to the license and more detail on how someone can use the image").

**What the page should say** (an all-rights-reserved photographer who handles requests by form):
1. Ownership: every photograph and drone film is © its capture year, Tim Lui, all rights reserved (the existing footer and lightbox line).
2. What needs no permission: viewing, linking to a page, sharing a page link (Web Share and Copy link).
3. What needs a licence: any copy, print, editorial or commercial use, and use in training data sets. A machine-readable text-and-data-mining opt-out is a separate decision; state the reservation in words.
4. How to ask: the form, with the photo named (PHOTO-F1 link), and what to include (photo, intended use, medium, size or print run, territory, duration). What comes back: a reply by email, a larger file under licence. No prices and no promises the site cannot keep.
5. Scope: map data, contours and relief have their own licences on `/sources`; this page covers the photographs and films only.

Route: something like `/image-rights`, linked from the footer (next to Sources) and from the rights line in the lightbox and photo page, with its own title, canonical and sitemap entry. JSON-LD: `license` points to the page; `acquireLicensePage` points to its "How to request a licence" section, or per photo to `/contact?photo=<slug>`, which ties SEO-F1 and PHOTO-F1 together.

**Regression note:** this reverses a recorded v2.1 decision ("JSON-LD without `license`", SEO-04), and `lib/__tests__/json-ld.test.ts` pins the absence of `license` per node. Those tests are rewritten to pin the new values, never deleted.

**Complexity:** LOW for the markup, MEDIUM for the copy (Tim approves every sentence, as with the metric claims).

---

### J. VIDEO-F2: loops inline in the sequence, and clips in the lightbox

**Rules that apply** (HIGH): WCAG 2.2.2 requires a way to pause, stop or hide auto-starting motion that lasts more than 5 seconds and runs next to other content, and a pause that holds only while focus stays on the content fails ([W3C Understanding 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)). A silent looping video is in scope by its plain reading. Muted autoplay is always allowed in Chrome; `play()` returns a promise that rejects when playback is blocked, and the advice is to show Pause only once playback has actually started and to show Play on rejection ([Chrome autoplay policy](https://developer.chrome.com/blog/autoplay)). `DroneLoop.tsx` already follows all of this, plus reduced motion and Save-Data.

**Inline in the sequence: what visitors expect.** A loop between photos behaves like a photo that moves: poster first, it starts only when scrolled into view, it stops when scrolled away, only one plays at a time, and its Pause/Play control is next to it and visible while it moves. Under reduced motion or Save-Data it stays a still with a Play button.

What that means here:
- "At its altitude position" needs an altitude per clip. Drone sidecars and telemetry are stripped by design, so the clip needs a hand-entered, coarse position and height (aerial photos already show the ground height, labelled). This is a data decision for Tim before any layout work.
- One clip, one place. Showing the same loop in the header slot and in the sequence doubles the motion and the transfer risk. Recommend: a region's loop lives either in the header slot or inline, chosen per clip in the registry.
- Moving Saalfelden's loop inline would remove the low-window Pause problem in the header and cut plays (only visitors who scroll to it), but the header poster was the page's LCP win (2,088 ms against 3,860 ms with the cover photo). That trade needs Tim's call.
- Rail ticks, mini plate and `n / N` need to know that one item is a film.

**Clips in the lightbox:** visitors expect the clip to behave like the photos around it: arrows and swipe step onto it, it shows its poster, plays (muted) once it is the current item unless reduced motion or Save-Data hold it, and has a Pause/Play control in the chrome. Zoom and hotspots do not apply; the EXIF strip shows film facts (duration, approximate position, ground height) instead of camera data. The hard part: every lightbox item today has a deep-linkable `/photos/<slug>` URL that stepping writes with `replaceState`, plus an OG card, a sitemap entry and JSON-LD. A clip in the lightbox therefore needs its own slug in the same namespace (the pairwise-disjoint test over photo slugs, region ids and reserved segments grows a fourth set) and a `VideoObject` in JSON-LD, or the URL model breaks. Flag this as the largest unknown of the milestone.

**Transfer:** the clip's hashed URL is cached immutably, so the same visitor seeing it inline and then in the lightbox downloads it once. The written projection (half the Hobby limit at about 14,900 plays) is redone from 2027-01-19 with real views; an inline placement should lower plays per visit.

**Complexity:** HIGH (data model, lightbox item types, URL and SEO model, tests across engines).

---

### K. The open todo: the Pause button on the first screen at 1440 x 800

**Expectation:** the control for moving content should be visible whenever the motion is. WCAG does not require the control on the first screen, but at 1440 x 800 the loop plays (it counts as in view at 25 % visible) while its 44 px control sits below the fold, so a visitor sees motion with no visible way to stop it.

**Options, in order of preference:**
1. Tie playback to the control: play only while both the film and its control row are in view (a second IntersectionObserver target). Correct at every window size, no layout change, no visual re-baseline at the usual sizes. LOW complexity.
2. Cap the header slot's height in `svh` so box, caption row and control fit below the nav. Changes the layout on low windows and needs baselines there.
3. Move the control into a corner of the video box. Standard on video players, but it is an overlay on the poster image, close to the "no overlays on photos" line.

Recommend 1, optionally with 2. It must land before VIDEO-F2 changes where loops live, and VIDEO-F2's inline loops reuse the same rule.

---

## Feature Landscape

### Table Stakes (Users Expect These)

For a polished photography portfolio, and for a public repository's CI. Missing them makes the feature feel broken.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Smoke suite on every PR and `main` push: route sweep, render sweep with console/CSP/failed-request checks, axe on key states, the lightbox journey | A green check must mean "a visitor sees no breakage" | LOW to MEDIUM | Tag existing tests `@smoke`; a smoke project with `grep`; reuse the build artifact |
| Full three-engine, visual and audit run on manual dispatch, with a written "when to run" list | Upgrades and risky changes still get the heavy net | LOW | Inputs for engines and groups; baselines stay a separate dispatch |
| Audit fails `CI OK` on production high and critical, and on an audit error | A public site must not ship known high advisories silently | LOW | `--omit=dev --audit-level=high`; dev findings warn |
| Pause control visible whenever the drone loop moves (the todo) | WCAG 2.2.2 intent; motion without a visible stop feels broken | LOW | Play only while the control row is in view |
| Image-rights page that `license` and `acquireLicensePage` point to | Search engines and licensees look for a stated licence; an all-rights-reserved site with a contact path is the normal case | LOW (markup), MEDIUM (copy) | Required for the Licensable badge; markup on every instance of each image |
| "Ask about this photo" carries the photo into the form, removable, no PII or free text in the URL | Visitors expect the enquiry to know which photo; a blank form loses the context | LOW to MEDIUM | Allowlisted slug field; message stays the visitor's own |
| The contact sheet keeps photos uncropped, in the same order, and returns focus to the frame after the lightbox | Any grid view on a photo site opens items and returns to them | MEDIUM | Extends the LBOX-08 matrix |
| Filters never offer a value that returns nothing, and show "All" | Faceted-navigation basics | LOW | Same pattern as the roadmap filters |
| Reduced motion respected by every new motion (mini plate marker, morph, inline loops) | Project-wide promise since v1.0 | LOW | Existing CSS already turns view transitions off |

### Differentiators (Competitive Advantage)

These make the site memorable in the "topographic survey" voice (Core Value: visually memorable and distinctive).

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| REGION-F1 sticky mini plate | Every photo is located on the map as it scrolls by; no generic portfolio does this | MEDIUM | Same signal as the rail; margin column only; decorative |
| REGION-F4 plate-extent morph from overview to region | "Zooming into the sheet" makes the map model tangible | MEDIUM | Morph the extent rectangle, not the pin; prefetch required; no reverse on Back |
| REGION-F5 country borders in survey style | Orients non-local visitors (which country is Ortler in?) with real cartographic craft | MEDIUM | Boundary ribbon style; Lake Constance and Mont Blanc handled; inside the byte budget |
| VIDEO-F2 loops at their altitude in the ascent | The film becomes part of the ascent instead of a header ornament | HIGH | Needs a clip altitude and, for the lightbox, a clip URL model |
| Per-photo `acquireLicensePage` to the prefilled enquiry | Google's "get this image" path lands on a form that already names the photo | LOW | Once both SEO-F1 and PHOTO-F1 exist |
| "Show only when useful" thresholds (index, filters, contact sheet) | The interface grows with the album instead of showing empty machinery | LOW per feature | One constant each, injected-data tests on both sides |

### Anti-Features (Commonly Requested, Often Problematic)

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| A persistent filmstrip under the lightbox stage | Library default (Fancybox) | Steals height from the photo on every screen, clutters gallery-black, useless below about 12 items | On-demand "Index" panel past the threshold |
| Square-cropped grid thumbnails | Simplest grid to build | Contradicts the uncropped principle the region layout rests on | Aspect-preserving tiles |
| Filtering the ascent sequence itself | Filters look natural above any list | Breaks the rail, the mini plate and `n / N`, leaves gaps in an altitude story | Filters inside the contact sheet |
| Prefilled message text or `?message=`/`?subject=` from the URL | Fastest-looking prefill | Lets a crafted link put words into a visitor's message, counts toward the minimum length, can carry PII in logs and referrers | Allowlisted `?photo=<slug>` and a separate field |
| Showing every facet that has two values | "More filters = more power" | On 7 photos a 5/1/1 year split or a "season unknown" option is noise | Explicit splitting rule; nothing shows today |
| The same loop in the header and inline | Wants both the header impact and the ascent position | Double motion, double risk on transfer, two controls | One placement per clip |
| A reverse morph on browser Back | Feels symmetrical | Next and React skip view transitions on `popstate` by design | Accept no animation on Back; an explicit "All regions" link can morph back |
| A border line through Lake Constance, or country labels on disputed summits | Datasets draw a line; labels look complete | States a border that does not legally exist; takes sides on Mont Blanc | End at the shore; label summits by name and height only |
| A smaller visual-regression job in the PR path | Seems like a cheap middle ground | Linux baselines need the CI container, so most of the cost remains; partial coverage gives false comfort | Manual full run before risky changes |
| Licence prices, checkout or "download for personal use" | Stock-site habit | Contradicts all rights reserved with no download; PLAT-F4 is out of v2.2 | "How to request a licence" through the form |
| Embedding IPTC rights fields in the served derivatives | Google reads IPTC too | The derivatives are metadata-free by design and the served-image guard enforces it | Structured data alone (it wins on conflict anyway) |

## Feature Dependencies

```
Client JS base reset (v2.1 debt: 9 B left under the cap)
    └──required by──> REGION-F1, REGION-F2, REGION-F3, REGION-F4, PHOTO-F1, PHOTO-F3, VIDEO-F2

Slim CI (smoke project + manual full run + test ratchet counting both)
    └──should precede──> every feature phase (they get the fast per-PR net)

railCurrent signal (existing RegionRail observers)
    └──required by──> REGION-F1 mini plate

Thumbnail grid component
    ├──used by──> REGION-F2 contact sheet
    └──used by──> REGION-F3 lightbox index

REGION-F2 contact sheet
    └──hosts──> PHOTO-F3 tag filters (recommended placement)

Existing <ViewTransition share="morph"> + reduced-motion CSS
    └──required by──> REGION-F4

Overview pipeline (GLO-90, byte budget, sheet margin credit, /sources)
    └──required by──> REGION-F5 borders (+ dataset and licence choice)

PHOTO-F1 prefilled enquiry ──enhances──> SEO-F1 (per-photo acquireLicensePage)
SEO-F1 rights page ──reverses──> v2.1 "JSON-LD without license" (rewrite json-ld tests)

Pause-on-first-screen todo
    └──should precede──> VIDEO-F2 (same play rule for inline loops)

VIDEO-F2 clips in the lightbox
    ├──requires──> clip altitude and coarse position (Tim's data)
    ├──requires──> clip slugs in the photo namespace + VideoObject JSON-LD + OG + sitemap
    └──touches──> REGION-F1, REGION-F3, PHOTO-F3 (a film item in the set)

PHOTO-F3 lightbox scope (filtered or full) ──conflicts──> LBOX-09 "steps through the region" if filtered stepping is chosen
```

### Dependency Notes

- **Client JS base first:** every interactive v2.2 feature adds client code, and the v2.1 cap had 9 B left. A phase must set a new base and per-feature budgets before the first feature lands.
- **Slim CI first:** it is independent of the photo features and makes every later PR faster. Its ratchet change must land with it so no moved test reads as deleted.
- **One grid component for F2 and F3:** building the contact sheet first gives the lightbox index its tiles, keyboard model and lazy loading.
- **F3 filters inside F2:** keeps the sequence, rail and mini plate untouched; the only open coupling is whether the lightbox honours the filter.
- **F4 depends on prefetch:** if the overview's region links are not prefetched before the click, the pair never forms and the morph silently does nothing.
- **SEO-F1 and PHOTO-F1 together:** shipping them in one phase lets `acquireLicensePage` point at the prefilled form from day one.
- **The Pause todo before VIDEO-F2:** the rule "plays only while its control is visible" should exist before loops move into the sequence.
- **VIDEO-F2 is the riskiest item:** it reaches the data model, the lightbox item type, the URL and slug namespace, JSON-LD, OG cards and the sitemap. It belongs last, after a decision on clip placement and altitude.

## MVP Definition

### Launch With (v2.2 core)

- [ ] Slim CI: smoke project, manual full run, Dependabot monthly and grouped, audit gate on production high and critical — Tim's first-listed goal, and it speeds up everything after it
- [ ] Pause control visible whenever the loop plays — an accessibility fix with a known small solution
- [ ] SEO-F1 image-rights page and `license` / `acquireLicensePage` on every image instance — low cost, real search value
- [ ] PHOTO-F1 "Ask about this photo" — low cost, it serves the licensing path directly
- [ ] REGION-F1 sticky mini plate — the strongest differentiator that needs no new content
- [ ] REGION-F2 contact sheet with the shared thumbnail grid — prerequisite for F3 index and filters
- [ ] REGION-F5 country borders — orients visitors; pipeline work that is well bounded

### Add After the Core (still v2.2, higher risk)

- [ ] REGION-F4 morph — after a spike on SVG snapshots and prefetch
- [ ] REGION-F3 lightbox index and PHOTO-F3 filters — ship dark behind their thresholds with injected-data tests
- [ ] VIDEO-F2 inline loops and lightbox clips — after Tim decides clip placement, altitude and the clip URL model

### Future Consideration

- [ ] Contact-sheet and filter state in the URL — only if sharing a filtered sheet turns out to matter
- [ ] Machine-readable text-and-data-mining opt-out — a separate legal and policy decision
- [ ] Border point-of-view variants — irrelevant until regions near disputed borders exist

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Slim CI (smoke, manual full, policy) | HIGH (for Tim) | MEDIUM | P1 |
| Pause on first screen | MEDIUM | LOW | P1 |
| SEO-F1 image rights + `license` | MEDIUM | LOW | P1 |
| PHOTO-F1 Ask about this photo | MEDIUM | LOW | P1 |
| REGION-F1 sticky mini plate | HIGH | MEDIUM | P1 |
| REGION-F2 contact sheet | MEDIUM | MEDIUM | P1 |
| REGION-F5 country borders | MEDIUM | MEDIUM | P2 |
| REGION-F4 overview to plate morph | MEDIUM | MEDIUM | P2 |
| REGION-F3 lightbox index (dark) | LOW today | MEDIUM | P2 |
| PHOTO-F3 tag filters (dark) | LOW today | MEDIUM | P2 |
| VIDEO-F2 inline loops and lightbox clips | MEDIUM | HIGH | P3 within v2.2 (last) |

**Priority key:**
- P1: core of the milestone
- P2: should ship in v2.2, after the core
- P3: last in v2.2, gated on Tim's data and URL decisions

## Competitor Feature Analysis

Confidence MEDIUM to LOW: from library defaults and common portfolio platforms, not a measured survey.

| Feature | Typical photo platforms (Flickr, SmugMug, Adobe Portfolio) | Lightbox libraries (PhotoSwipe, Fancybox, lightGallery) | Our approach |
|---------|------------------------------------------------------------|---------------------------------------------------------|--------------|
| Grid vs large view | Grid first, large on click | n/a | Sequence first (the ascent), contact sheet as an option past a threshold |
| Thumbnails in the lightbox | Filmstrip common | PhotoSwipe none; Fancybox on by default; lightGallery plugin | On-demand index past 12 items |
| Location context | A small map per photo (Flickr) | n/a | Sticky mini plate in the margin, the region's own terrain |
| Filters | Tags and albums, always shown | n/a | Shown only when a facet truly splits the set |
| Licensing | Stock-style "buy" or no licence info | n/a | All rights reserved, a rights page, an enquiry that names the photo |
| Video | Separate video items, often third-party players | Video slides via plugins | Same-origin silent loops, poster first, visible pause |

## Sources

Primary specs and vendor docs (read for this research):
- Google Search Central, image metadata in Google Images: https://developers.google.com/search/docs/appearance/structured-data/image-license-metadata
- Google Search Central blog, simplifying the results page (June 2025): https://developers.google.com/search/blog/2025/06/simplifying-search-results and the November 2025 update: https://developers.google.com/search/blog/2025/11/update-on-our-efforts
- W3C, Understanding SC 2.2.2 Pause, Stop, Hide (WCAG 2.2): https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html
- W3C WAI-ARIA APG, Button pattern (toggle buttons): https://www.w3.org/WAI/ARIA/apg/patterns/button/
- MDN, Using the View Transition API: https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API/Using
- web.dev, same-document view transitions Baseline (Firefox 144, October 2025): https://web.dev/blog/same-document-view-transitions-are-now-baseline-newly-available
- Next.js 16 bundled guides: `node_modules/next/dist/docs/app/guides/view-transitions.md` and `node_modules/next/dist/docs/app/api-reference/functions/use-search-params.md`
- Chrome for Developers, autoplay policy: https://developer.chrome.com/blog/autoplay
- Playwright, test annotations and tags: https://playwright.dev/docs/test-annotations
- GitHub Docs, dependabot.yml options: https://docs.github.com/en/code-security/dependabot/dependabot-version-updates/configuration-options-for-the-dependabot.yml-file
- Natural Earth, terms of use: https://www.naturalearthdata.com/about/terms-of-use/
- Eurostat GISCO, countries: https://ec.europa.eu/eurostat/web/gisco/geodata/administrative-units/countries (licence terms on a linked page, not read)
- swisstopo, technical boundary in Lake Constance: https://www.swisstopo.admin.ch/en/technical-boundary-in-lake-constance

Secondary (UX conventions, MEDIUM to LOW):
- NN/g, applying filters: https://www.nngroup.com/articles/applying-filters/
- Baymard, ecommerce filter UI: https://baymard.com/learn/ecommerce-filter-ui
- CXL, product filtering: https://cxl.com/ecommerce-product-filtering/
- Wikipedia, France–Italy border (Mont Blanc): https://en.wikipedia.org/wiki/France%E2%80%93Italy_border

Project files read: `.planning/PROJECT.md`, `.planning/milestones/v2.1-REQUIREMENTS.md`, `.planning/codebase/ARCHITECTURE.md` (dated 2026-02-16, pre-v2.0, partly stale), `components/photos/region/RegionRail.tsx`, `PlateSheet.tsx`, `DroneLoop.tsx`, `components/contact/SummitRegister.tsx`, `app/(site)/contact/page.tsx`, `app/globals.css` (view transition rules), `.github/workflows/ci.yml`, `e2e/routes.ts`, `data/generated/photos.ts`.

---
*Feature research for: Swiss topographic-survey photography portfolio, milestone v2.2*
*Researched: 2026-12-26*
