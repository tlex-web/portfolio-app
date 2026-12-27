# Architecture Research

**Domain:** Integrating v2.2 "Survey Refinements" (slim CI, site-only photo features, tech debt) into the live Next.js 16.5 / React 19.3 portfolio
**Researched:** 2026-12-26
**Confidence:** HIGH for the CI integration and the file-level touch points (read from the repo, plus the real job timings of run 50888317817); MEDIUM for the feature placements (design choices still open to discuss-phase and UI-SPEC); LOW where marked

> The `.planning/codebase/*.md` map dates from 2026-02-16 (it still describes Next 14, `data/landscapes.ts` and `GlassmorphismNav`). It is stale. Every path below was checked against the worktree files.

---

## Standard Architecture

### System Overview (as of the v2.1 close, with v2.2 changes marked)

```
┌──────────────────────────── GitHub Actions ─────────────────────────────┐
│ ci.yml (push main/develop/ci/**, pull_request main/develop)             │
│   changes ──┬─ lint-and-typecheck ─────────────┐                        │
│             ├─ unit-tests (+ test-count ratchet)│                       │
│             ├─ [NEW] build-and-smoke (container:│build, client-JS gate,  │
│             │        Chromium @smoke incl. audit│smoke form)             │
│             ├─ security-audit [CHANGED: fails on│prod high/crit + errors]│
│             └─ dependency-review (PRs)          │                       │
│   ci-ok "CI OK"  needs: all of the above, if: always(), jq verdict      │
│   [REMOVED from ci.yml] e2e-tests (3-engine matrix), visual-regression, │
│                         build (folded into build-and-smoke)             │
│ [NEW] full-suite.yml (workflow_dispatch only): e2e matrix ×3 engines +  │
│        visual compare. No job named CI OK (check-ci-gate rule 5)        │
│ visual-baselines.yml (dispatch): update baselines / perf, unchanged     │
│        except the Playwright 1.66 tag (two places)                      │
│ upstash-keepalive.yml (schedule): unchanged                             │
└─────────────────────────────────────────────────────────────────────────┘
┌──────────────────────────── Edge / proxy.ts ────────────────────────────┐
│ nonce CSP │ /photos/<x> slug whitelist (DETAIL_PATH) │ /photos/regions/ │
│ <id> whitelist │ /photos?view= legacy 308 │ neutral 404 self-fetch      │
│ [v2.2] no change needed if new pages stay off /photos/<x>               │
└─────────────────────────────────────────────────────────────────────────┘
┌──────────────────────────── App Router (site) ──────────────────────────┐
│ app/layout.tsx awaits headers() → every route renders per request       │
│ /photos (overview, server) ── OverviewSheet ── [F4 VT source]           │
│                               └ [F5 borders mask layer]                 │
│ /photos/regions/[region] (server) ─ RegionHeader, HeaderSlot(+DroneLoop)│
│    PlateSheet [F4 VT target], PlateKey, RegionSequence                  │
│    [F2 ?layout=grid] [F3-filter ?tag=] RegionRail(client) [F1 mini plate]│
│    [VIDEO-F2 inline loop figure]                                        │
│ /photos/[slug] page + @modal/(.)[slug] intercept → PhotoViewer(client)  │
│    [F3 thumbnail index] [PHOTO-F1 "Ask about this photo" link]          │
│    [VIDEO-F2 clip item in stepping set]                                 │
│ /contact (server) → SummitRegister(client) [PHOTO-F1 ?photo= prefill]   │
│ [NEW] /image-rights (server) [SEO-F1]                                   │
│ /sources (server) [F5 borders credit]                                   │
└─────────────────────────────────────────────────────────────────────────┘
┌──────────────────────────── Data + generators ──────────────────────────┐
│ data/regions/regions.json · data/photos/* · data/media/clips.json       │
│ data/terrain/overview/ (GLO-90) [NEW data/terrain/borders/]             │
│ scripts/terrain/build-terrain.mjs → data/generated/overview.ts          │
│   (SERVER-ONLY) + public/terrain/overview-contours-alps.<hash>.svg      │
│   [NEW overview-borders-alps.<hash>.svg, same run, own budget]          │
│ lib/regions.ts, lib/photos/* (view models), lib/json-ld/* [license]     │
└─────────────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities (new vs modified, v2.2)

| Component | Status | Responsibility in v2.2 | Placement |
|-----------|--------|------------------------|-----------|
| `.github/workflows/ci.yml` | MODIFIED | Slim job set, `ci-ok.needs` rewritten, audit gate | CI |
| `.github/workflows/full-suite.yml` | NEW | Manual three-engine E2E and visual compare | CI (dispatch) |
| `scripts/ci/ci-ok.jq` | MODIFIED | `IN(...)` heavy list = new docs-only skip set | CI |
| `scripts/guards/check-ci-gate.mjs` | MODIFIED (rules unchanged) | Reads the new shape as is; selftest gaps closed | lint |
| `scripts/guards/selftest.mjs` | MODIFIED | `CI_JOBS`/`HEAVY_JOBS` constants, `ci-ok.jq` case names, `VISUAL_JOB.workflow`, new ci-gate cases | lint |
| `scripts/ci/check-visual-run.mjs` | MODIFIED | Default `--workflow` becomes the full-suite workflow's name | manual |
| `scripts/ci/audit-gate.mjs` | NEW | Splits `npm audit` JSON into prod (fail) and dev (warn), and fails when the audit call fails | CI |
| `scripts/guards/client-js.mjs` + `client-js.baseline.json` | NEW | Committed client-JS sum and cap, run after the CI build | CI |
| `playwright.config.ts` | MODIFIED | `smoke` project, `auditWidths` option, `PW_PREBUILT` start mode, drop `FIREFOX_ONLY_TAGS` | tests |
| `e2e/*.spec.ts` | MODIFIED | `{ tag: '@smoke' }` on chosen tests; `@firefox-43967` removed from 9 titles | tests |
| `.github/dependabot.yml` | MODIFIED | Monthly; groups kept; Playwright stays out of the groups | repo |
| `components/photos/region/RegionRail.tsx` | MODIFIED | Accepts server `children` (the mini plate); no new logic | client island |
| `components/photos/region/MiniPlate.tsx` | NEW | F1 server-rendered locator plate, highlighted by CSS from `data-rail-current` | server |
| `components/photos/region/RegionSequence.tsx` | MODIFIED | `layout` and `filter` props; grid variant; inline loop item | server |
| `components/photos/region/LayoutToggle.tsx`, `TagFilters.tsx` | NEW | Plain `<Link replace scroll={false}>` segmented controls (the roadmap pattern) | server |
| `components/photos/region/SequenceLoop.tsx` | NEW | VIDEO-F2 inline loop figure that reuses the `DroneLoop` island | server + existing client |
| `components/photos/PhotoViewer.tsx` | MODIFIED | F3 thumbnail index; PHOTO-F1 link; VIDEO-F2 clip items | client (budget) |
| `components/photos/ExifStrip.tsx` | MODIFIED | "Ask about this photo" row next to the rights line | client graph (imported by PhotoViewer) |
| `components/photos/overview/OverviewSheet.tsx` | MODIFIED | F4 per-region named VT boxes; F5 borders layer | server |
| `components/photos/region/PlateSheet.tsx` (or its page wrapper) | MODIFIED | F4 named VT target | server |
| `components/photos/region/HeaderSlot.tsx` | MODIFIED | Todo: width cap from window height (no client JS) | server |
| `app/(site)/photos/regions/[region]/page.tsx` | MODIFIED | Reads `searchParams` (layout, tag) through whitelists | server |
| `app/(site)/contact/page.tsx` + `components/contact/SummitRegister.tsx` | MODIFIED | `?photo=<slug>` whitelisted on the server, then an initial message prop | server → client prop |
| `app/(site)/image-rights/page.tsx` + `data/image-rights.ts` | NEW | SEO-F1 page, which `IMAGE_RIGHTS_PAGE` feeds to the sitemap, offline catalog and footer legend | server |
| `lib/json-ld/content.ts`, `lib/json-ld/site.ts` | MODIFIED | `license` + `acquireLicensePage` on ImageObject (and ImageGallery) | server |
| `scripts/terrain/build-terrain.mjs` | MODIFIED | Borders layer inside `buildOverview`, its budget and its stale sweep | build-time |
| `scripts/terrain/fetch-borders.mjs` + `data/terrain/borders/source.json` | NEW | Pinned borders source (sha256), same shape as `overview/source.json` | offline |
| `data/schemas/overview.ts` | MODIFIED | `BordersSource` schema, `OVERVIEW_BUDGET.borders*` | build-time |
| `data/sources.ts`, `data/source-credits.ts` | MODIFIED | New `SourceId`, its SHORT_CREDIT and its `/sources` entry | server |
| `lib/photos/overview-layout.ts` | MODIFIED | Generalise `DIAGONAL_REGION_PLATES` | shared |
| `lib/metadata.ts` | MODIFIED | Home/default description (line 8) | server |

---

## Recommended Project Structure (v2.2 additions only)

```
.github/workflows/
├── ci.yml                    # slim: changes, lint, unit, build-and-smoke, audit, dep-review, ci-ok
├── full-suite.yml            # NEW: workflow_dispatch; e2e ×3 engines + visual compare
├── visual-baselines.yml      # unchanged apart from the Playwright tag (image + PW_CONTAINER_TAG)
└── upstash-keepalive.yml
scripts/
├── ci/
│   ├── audit-gate.mjs        # NEW: npm audit JSON → prod fail / dev warn / call error fail
│   ├── ci-ok.jq              # heavy-job IN(...) list updated
│   └── check-visual-run.mjs  # default workflow name → full suite
├── guards/
│   ├── client-js.mjs         # NEW: sums .next/static/chunks/**/*.js against the baseline
│   ├── client-js.baseline.json
│   └── __selftest__/ci-gate/ # new bad-* fixtures for the uncovered failures
└── terrain/
    └── fetch-borders.mjs     # NEW: offline fetch + clip of the borders dataset
data/terrain/borders/         # NEW: committed clipped source + source.json (sha256, licence text)
data/image-rights.ts          # NEW: page copy + IMAGE_RIGHTS_PAGE constant
app/(site)/image-rights/page.tsx
components/photos/region/{MiniPlate,LayoutToggle,TagFilters,SequenceLoop}.tsx
lib/photos/{tag-filters,region-layout,thumb-index}.ts   # pure, unit-tested with injected data
```

### Structure Rationale

- **`full-suite.yml` is its own file, not a reusable workflow called from `ci.yml`.** `check-ci-gate.mjs` rule 16 requires `timeout-minutes` on every `ci.yml` job, and GitHub does not allow `timeout-minutes` on a job that calls a reusable workflow (`uses:`). Rule 3 also makes every `ci.yml` job a `ci-ok` need. A reusable workflow would force a guard change and a selftest round for no gain. The duplicated steps (~40 lines) are already held in sync by `check-install-parity.mjs`: container tag = lockfile version (rule 4), `node-version-file`, `npm ci`. Rule 5 stops the new file from carrying a job named CI OK, so it cannot forge the gate. HIGH confidence.
- **Pure decision logic goes in `lib/photos/*.ts`** (which facets split a set, the thumbnail threshold, layout parsing). PROJECT.md says REGION-F3 and PHOTO-F3 must be "tested with injected data" because today's 7/2/2 photos never cross the thresholds. This follows `region-rail.ts`, `stepping.ts` and `overview-layout.ts`.
- **The borders source lives under `data/terrain/`, beside `overview/`.** `build-terrain.mjs` already sweeps stale files by the expected-name union of one run ("RESEARCH Pitfall 4: a separate script's files would be swept"), so the borders layer must come out of the same `buildOverview` run.

---

## Architectural Patterns

### Pattern 1: Smoke as a tag plus a project, never a separate spec tree

**What:** Mark the smoke tests with Playwright's details tag, `test('…', { tag: '@smoke' }, …)` (or on a `test.describe`). Add a `smoke` project: Desktop Chrome, `grep: /@smoke/`, `grepInvert: CHROMIUM_INVERT`, `serviceWorkers: 'block'`. The full-suite `chromium` project runs the same tests unchanged.
**When to use:** Always, for this repo:
- The ratchet (`test-count.mjs`) counts unique `file + title path` keys across every project in `playwright test --list`. A second project over the same tests adds 0 to the count. A separate `e2e/smoke/` tree would duplicate checks and need `testIgnore` in the three engine projects.
- The details `tag` leaves titles unchanged. Today's title-embedded tags (`@chromium-only`, `@firefox-43967`) work, but a new title tag would rename tests in the reports and in the PR history. `--grep` matches details tags as well as titles.
**Trade-offs:** The smoke set is a judgement call that drifts as tests are added. Mitigation: a Jest or selftest row asserts a minimum smoke list. For example, every `ROUTES` entry must have an `@smoke` audit test, read through `playwright test --list --project=smoke --reporter=json`.

**Example:**
```typescript
// playwright.config.ts
const smokeWidths = [375, 1440] as const; // full suite keeps [375, 768, 1440]
{
  name: 'smoke',
  testIgnore: [VISUAL, PERF],
  grep: /@smoke/,
  grepInvert: CHROMIUM_INVERT,
  use: { ...devices['Desktop Chrome'], serviceWorkers: 'block', auditWidths: smokeWidths },
},
// e2e/helpers/audit.ts: a typed option fixture, overridable per project
export const test = base.extend<{ auditWidths: readonly number[] }>({
  auditWidths: [[375, 768, 1440], { option: true }],
});
```

**Does the audit gate run in smoke form? Yes.** The "every route at 375, 768 and 1440" tests in `e2e/audit.spec.ts:128` already do what the smoke brief asks: they load every route, check axe, CLS, CSP and console, and verify images and same-origin links. Tag those 11 tests (the 10 `ROUTES` plus the 404) `@smoke`, and run them at two widths through the `auditWidths` option instead of `WIDTHS` (line 36). The test count and the full-suite behaviour stay as they are. The one-test sitemap sweep (`@chromium-only`, line 186, 30 s per page budget) is worth adding too. It is the only check that every photo slug and region page still answers under 400, which is the "routes load" claim. Leave the interactive-state audits (`D-21`) and the `@firefox-43967` contact states to the full suite.

Measured basis: run 50888317817 ran 804 Chromium tests in 14.2 min (≈1.06 s per test, one worker), and the container plus `npm ci` took about 1.5 min. A smoke set of roughly 40 to 60 tests, the audit tests included, should take 2 to 3 min of test time. That is MEDIUM confidence, because the audit tests are far slower than the average test. CI forces `workers: 1`. The per-project `workers` option (Playwright 1.58+) is capped by the global value, so a faster smoke run needs `--workers=2` on the command line. Prove it is stable before adopting it.

### Pattern 2: One CI OK, an exact needs set, a manual heavy workflow outside the gate

**What:** `ci.yml` keeps the `changes` → jobs → `ci-ok` shape, and only the job set changes:

| Job id | Name | `needs` | docs-only `if:` | In `IN(...)` |
|--------|------|---------|-----------------|--------------|
| `changes` | Classify changes | – | – | (must be success) |
| `lint-and-typecheck` | Lint and Type Check | changes | yes | yes |
| `unit-tests` | Unit Tests | changes | yes | yes |
| `build-and-smoke` (NEW, replaces `build`, `e2e-tests`, `visual-regression`) | Build and Smoke | changes | yes | yes |
| `security-audit` | Security Audit | changes | yes | yes |
| `dependency-review` | Dependency Review | – | no (PR-only `if:`) | no (own clause) |
| `ci-ok` | CI OK | all six above | `always()` | – |

- **check-ci-gate.mjs:** no rule needs to change. Rule 3 re-derives the needs set from the job ids. Rule 10 compares the docs-only skip set with the jq `IN(...)` list. Rule 16 requires a timeout on every job, and rule 2 requires `if: always()`. Edit `ci.yml`, `ci-ok.jq` and the `selftest.mjs` constants together, or lint fails, which is the design.
- **ci-ok.jq:** the `IN(...)` list becomes `"lint-and-typecheck", "unit-tests", "build-and-smoke", "security-audit"`, and the header comment's "the six ids" must follow.
- **selftest.mjs:** `CI_JOBS` (line 147) becomes `['lint-and-typecheck', 'unit-tests', 'build-and-smoke', 'dependency-review', 'security-audit']`. The case names "all seven success" and "six heavy jobs skipped" get reworded. At least one case must prove that a missing `build-and-smoke` fails. The `ci-gate/good` fixture is self-contained (its own `ci.yml` and `ci-ok.jq`), so it does not need to mirror the real file. The "workflow shell" cases run the real `changes` run block and are unaffected.
- **Docs-only classifier (`scripts/ci/classify-changes.mjs`):** no change. `DOCS_ONLY_FILES` and `.planning/**` stay as they are. `full-suite.yml` and `dependabot.yml` count as code, so they run the slim CI.
- **Container-tag parity:** `check-install-parity.mjs` rule 4 matches every `mcr.microsoft.com/playwright:vX.Y.Z-noble` string in every workflow, env values included. After v2.2 that means `ci.yml` (build-and-smoke), `full-suite.yml` (e2e and visual) and `visual-baselines.yml` (the image and `PW_CONTAINER_TAG`). The Playwright 1.66 bump must move all of them in one commit, and lint enforces it. No guard change is needed.
- **Test-count ratchet:** unchanged. It still runs in `unit-tests` and lists every project without a browser. "No test deleted" is held because the heavy tests stay in the listing.
- **visual-baselines.yml:** keep it for update and perf only. The compare mode moves to `full-suite.yml`. Today's comment in `ci.yml` says "The job name is what scripts/ci/check-visual-run.mjs looks up". So `check-visual-run.mjs` defaults (`--workflow CI`), the `VISUAL_JOB` constant in `selftest.mjs:178` and its fixtures, and the zero-diff protocol in `e2e/visual/README.md` (lines 105 and 144: "after Tim pushes … run check-visual-run") all move to "dispatch `full-suite.yml` on the branch, then `check-visual-run --workflow 'Full suite'`".

**Trade-offs:** A pull request can now merge while a visual or cross-engine regression goes unseen. Mitigation: phase verification (GSD verify-work) requires a green `full-suite.yml` run on the phase tip SHA. That is easy to check with `check-visual-run.mjs --sha`.

**Example (the job that replaces three):**
```yaml
  build-and-smoke:
    name: Build and Smoke
    runs-on: ubuntu-latest
    needs: [changes]
    if: needs.changes.outputs.docs_only != 'true'
    timeout-minutes: 20
    permissions:
      contents: read
    container:
      image: mcr.microsoft.com/playwright:v1.66.0-noble   # parity rule 4
      options: --ipc=host
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with: { node-version-file: .node-version, cache: 'npm' }
      - run: npm ci
      - run: npm ls --depth=0
      - name: Build Next.js application
        run: npm run build
        env: { RESEND_API_KEY: dummy_key_for_build, FEEDBACK_RECIPIENT_EMAIL: test@example.com, FEEDBACK_FROM_EMAIL: noreply@example.com }
      - name: Client-JS budget
        run: node scripts/guards/client-js.mjs
      - name: Chromium smoke
        run: npx playwright test --project=smoke --fail-on-flaky-tests
        env: { PW_PREBUILT: '1', HOME: /root, RESEND_API_KEY: dummy_key_for_tests, FEEDBACK_RECIPIENT_EMAIL: test@example.com, FEEDBACK_FROM_EMAIL: noreply@example.com }
```
`PW_PREBUILT` (new in `playwright.config.ts`, honoured only when `CI` is set) makes `webServer.command` just `npm run start`, so the build runs once, as its own step, and a failure shows as "Build" rather than as a timed-out web server. Today `build` waits for `lint-and-typecheck` and `unit-tests` (`needs:`, started at 20:12:59 in run 50888317817), which adds about 2.5 min of wall time. The new job runs in parallel. The `nextjs-build` artifact upload is never downloaded anywhere and can go.

**Budget estimate (MEDIUM, from run 50888317817):** changes 0.2 + lint 2.85 + unit 2.4 + build-and-smoke about 1.5 setup + 0.5 build + 2 to 3 smoke + audit 1.2 + dep-review 0.1 + ci-ok 0.1 ≈ **9 to 11 job-min**. Wall time is changes plus the slowest leg (build-and-smoke), so **about 4.5 to 5.5 min**. The `lint-and-typecheck` job (2.85 min, including `data:check` and every guard) is the next-longest leg. Leave it alone.

### Pattern 3: Server-first features, with URL state read on the server (zero client JS)

**What:** The region page can read its query string on the server. `app/layout.tsx` awaits `headers()`, so every route already renders per request and nothing turns dynamic that is not dynamic today. The roadmap already uses this pattern (`app/(site)/roadmap/page.tsx:59-63`: awaited `searchParams` through whitelists, with empty combinations disabled). Controls are `<Link href="?…" replace scroll={false}>`, so they add no history entries, as with the v2.0 view switch.
**When to use:** F2 grid toggle (`?layout=grid`) and PHOTO-F3 tag filters (`?year=…&season=…&tag=…`) on region pages; PHOTO-F1 prefill (`/contact?photo=<slug>`).
**Trade-offs:** Each toggle is a soft navigation with an RSC round trip, about one request, against zero client bytes. The current client-JS margin is 9 B. The canonical stays the bare path (`regionMetadata` already emits it), so filtered URLs never compete in search.

**Example:**
```typescript
// app/(site)/photos/regions/[region]/page.tsx
type PageProps = {
  params: Promise<{ region: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
const sp = await searchParams;
const layout = parseLayout(sp.layout);               // 'sequence' | 'grid'; anything else → 'sequence'
const filter = parseFilter(sp, regionPhotoViews(id)); // only facets that split this region's set
// <RegionSequence id={id} layout={layout} filter={filter} />
```
Use `?layout=`, never `?view=`. `proxy.ts:227-243` gives `/photos?view=grid|carousel` a 308 to Zermatt, and reusing the word on region URLs would mix a retired contract with a live one.

### Pattern 4: Client islands get server-rendered children, and CSS does the highlighting

**What:** `RegionRail` already writes `data-rail-current` on its root from two IntersectionObservers. The F1 mini plate is a server component passed as `children` into `RegionRail`. A generated stylesheet highlights the current pin, `[data-rail-current="3"] [data-mini-pin="3"] { … }`, written by a pure function like `plateCss` (`lib/photos/plate-layout.ts`). The only client change is accepting and rendering `children`, a few bytes.
**When to use:** F1, and possibly the F3 index (current thumbnail by `[data-current-slug]` on the viewer root).
**Trade-offs:** Screen readers get nothing from CSS-only state. That is fine for F1, because the rail is `aria-hidden` and decorative. F3 is not: the index needs a real `aria-current`, so it lives in `PhotoViewer`'s React state.

---

## Per-feature integration (b)

### REGION-F1: sticky mini plate marking the current photo
- **Touches:** `RegionSequence.tsx` (rail column, `md:grid-cols-[minmax(0,1fr)_6rem]`), `RegionRail.tsx` (MODIFIED: `children`), `lib/regions.ts` `regionPlateSheet(id)` (pins with u/v; existing), `lib/photos/plate-layout.ts` (pattern for a new `miniPlateCss`).
- **New:** `components/photos/region/MiniPlate.tsx` (server). It shows the plate's contours through `ContourField` (same hashed contour URL as `PlateSheet`, so no extra transfer) and one dot per pin. Each dot is numbered as in `PlateKey` (exact versus approximate shape kept, 08 D-02).
- **Placement:** the 96 px rail column already holds the sticky rail (`top-[calc(var(--nav-h)+24px)]`, hidden below 768 px). Put the plate at the head of the rail box and shrink the tick area. On phones it stays hidden, matching the rail; the per-caption `n / N` covers that case.
- **Client JS:** ≈ 0 to 100 B. **Data flow:** none new. **JSON-LD:** none.
- **Risk:** at 96 px, approximate (dashed) pins and pin groups crowd. `plateGroups` already clusters them. Settle the size in UI-SPEC (the rail could widen to 8rem; `RAIL_COLUMN_PX` in `lib/photos/image-sizes.ts` is pinned by `image-sizes.test`).

### REGION-F2: grid toggle on region pages
- **Touches:** region `page.tsx` (reads `searchParams.layout`), `RegionSequence.tsx` (MODIFIED: `layout` prop), `SequenceFigure.tsx` (grid variant: `tile` derivatives with grid `sizes`, no collar EXIF block).
- **New:** `LayoutToggle.tsx` (server, two `Link`s, `aria-current`), `lib/photos/region-layout.ts` (parse, grid `sizes`).
- **Why server-rendered and not a CSS class swap:** (1) `sizes` is fixed in the HTML, and a CSS-only grid would keep downloading `stage` derivatives sized for the sequence. (2) Only one `photo-{slug}` ViewTransition may be mounted per slug (`FigureTransition.tsx`; HeaderSlot's comment warns that two names abort the transition). Rendering one variant keeps the names unique, and the grid tile morphs into the lightbox through the same `photo-{slug}` pair.
- **Grid mode drops** the rail and mini plate (they assume the sequence's vertical rhythm). The rights line, count and "Skip to next region" stay.
- **Client JS:** 0. **JSON-LD:** unchanged (ImageGallery lists the region, not the view).
- **Visual baselines:** new grid screenshots (Tim commits the PNGs).

### REGION-F3: lightbox thumbnail index past a threshold
- **Touches:** `components/photos/PhotoViewer.tsx` (client, 804 lines), `lib/photos/stepping.ts` (reuse the replaceState step), `photos` prop (each `PhotoView` already carries `tile`: 640/1024/1600, `lib/photos/view-model.ts:108`, so the RSC payload needs no new data).
- **New:** `lib/photos/thumb-index.ts` (`THUMB_INDEX_MIN`, pure), and either an in-file `ThumbIndex` or `components/photos/ThumbIndex.tsx` imported by PhotoViewer.
- **Both surfaces:** `/photos/[slug]` page and `@modal/(.)[slug]` intercept already pass `regionViewerSet(view.id)`, so they need no route change.
- **Client JS:** about +1.5 to 3 KB (LOW, an estimate). Lazy-loading does not help the budget, because the measurement sums every file in `.next/static/chunks`, lazy chunks included. The client-JS base reset must therefore come before this.
- **Tests:** Jest with an injected 9+ photo set. No region crosses the threshold today, so visual and e2e coverage relies on injected fixtures (`e2e/helpers/photo-fixtures.ts` exists).

### REGION-F4: overview pin → local plate View Transition morph
- **Touches:** `OverviewSheet.tsx` (server), region page / `PlateSheet.tsx` (server), `app/globals.css` (`::view-transition-group(.morph)` already exists, settled under reduced motion at lines 411-415).
- **Mechanism:** `<ViewTransition name={\`plate-${id}\`} share="morph" default="none">` on both sides. React's `ViewTransition` renders inside Server Components (Next's own guide puts it in `page.tsx`). Client JS is 0. The overview outline is one `<polygon>` per region inside a shared `<svg>`. To give each region a morph box, add one absolutely positioned box per region at the outline's u/v bounding box (`overviewSheetInput().regions[].corners`), because the polygon itself cannot be a named transition. The outline is the plate's extent, so the morph is geometrically honest.
- **Constraints (HIGH, from `node_modules/next/dist/docs/app/guides/view-transitions.md`):** a pair forms only when the destination commits in the same transition (no `loading.tsx` in the path, which holds today: `find app -name loading.tsx` is empty); Back/Forward never animate.
- **Open design risk:** the region page puts `PlateSheet` below the 16:9 `HeaderSlot` (LCP) and the facts. At 1440×800 the target is off the first screen after the scroll reset, so the morph would fly out of view. UI-SPEC must pick a visible target: a small plate locator in `RegionHeader`, the F1 mini plate (but it sits in the sequence, also below the fold), or the morph limited to widths where the plate is visible. This is the item most likely to need a spike.

### REGION-F5: country borders on the overview
- **New data:** `data/terrain/borders/` holds the clipped source (5-17° E, 43-49° N, the overview window in `data/generated/overview.ts`) and `source.json` (product, edition, URL, sha256, licence and credit text), plus `scripts/terrain/fetch-borders.mjs` (offline, like `fetch-overview.mjs`; `npm run terrain:fetch:borders`).
- **Generator:** inside `buildOverview` in `scripts/terrain/build-terrain.mjs:571`. Project with the existing `overviewUv` (plate carrée, linear, no proj4), simplify with the overview's `simplifyPx`, and emit `public/terrain/overview-borders-alps.<hash>.svg` beside the contour file. Add `borders: { url }` to the `overview` meta. Then extend `OVERVIEW_BUDGET` and `overviewBudgetProblems` with border limits, and `data/schemas/overview.ts` with a `BordersSource` zod schema. `data:check` (`terrain:build --check`) re-derives it in lint automatically.
- **Render:** a second mask layer in `OverviewSheet`, drawn like `ContourField` (CSS `mask` over a token background, `bg-line-strong` or dashed via the SVG's own `stroke-dasharray`). Use an external hashed file, not inline paths: inline SVG in a Server Component ships twice (HTML plus flight payload) on every `/photos` view, while the hashed file is `immutable`-cached (`next.config.ts` `/terrain/:path*`).
- **Credit:** a new `SourceId` in `data/source-credits.ts` (`SOURCE_IDS`, `SHORT_CREDIT`), an entry in `data/sources.ts` `SOURCES` (shown on `/sources`), and the short credit in `sheetMargin('overview')` (`lib/sheet-margin.ts`). `data/__tests__/sources.test.ts` pins the copy literally. The dataset choice and its licence (public domain or CC BY, never share-alike for a committed derivative) belong to STACK/PITFALLS.
- **Client JS:** 0. **Interaction with F4:** both change `OverviewSheet` and should land in one phase.

### PHOTO-F1: "Ask about this photo" → Contact prefill
- **Viewer side:** `ExifStrip.tsx` (rights row, `data-strip-rights`, line 175) gets a link `/contact?photo=${current.slug}`. ExifStrip is in PhotoViewer's client graph and the slug changes on replaceState steps, so the href must come from the viewer's current slug. A few dozen bytes.
- **Contact side:** `app/(site)/contact/page.tsx` adds `searchParams`, accepts `photo` only if it is in `photoRouteSlugs` (`lib/photos/routes.ts:45`), and passes `{ slug, title }` to `SummitRegister`. The form uses it as the initial `message` (today `EMPTY.message = ''`, line 123), for example "About "{title}" (www.tlui.de/photos/{slug}): ". A raw query value is never echoed (the no-echo principle of the 12-02 404 work). Unknown values fall back to the empty form.
- **API:** `app/api/feedback` and `lib/contact/api-contract.ts` stay unchanged (the text is part of `message`, within `FEEDBACK_LIMITS.messageMax`).
- **Canonical:** `/contact` stays canonical. A prefilled URL is never in the sitemap.
- **Synergy with SEO-F1:** `acquireLicensePage` can point at `${site.url}/contact?photo=<slug>`.

### PHOTO-F3: tag filters, shown only when they split the set
- **Facets available:** `tags.year` and `tags.season` (generated, `data/schemas/photo.ts:424`) plus hand-written `subjectTags` (`data/photos/editorial.ts`). Today Zermatt (7 photos) splits by year (2021 ×5 against 2016/2019/2024), and Saalfelden (2) splits by subject only.
- **New:** `lib/photos/tag-filters.ts` (`splittingFacets(views)`: a facet value shows only if it selects a non-empty proper subset; pure, with injected-data tests) and `TagFilters.tsx` (server `Link` chips with `aria-pressed` semantics, the roadmap filter pattern).
- **Data flow:** URL → server page → filtered `views` into `RegionSequence`, the rail ticks (`railTicks(views)`) and the mini plate. Counts read "{n} of {N} photographs".
- **Decision for discuss-phase:** the lightbox stepping set. `@modal/(.)[slug]` receives the photo URL, not the region's query string, so it cannot see the filter. Recommended: step through the full region (simple, matches the end card), and document it.
- **Client JS:** 0. **JSON-LD:** ImageGallery stays the full region.

### SEO-F1: image-rights page + JSON-LD license / acquireLicensePage
- **Route:** put it at the top level, `app/(site)/image-rights/page.tsx`. **Never put it under `/photos/<x>`.** `proxy.ts` `DETAIL_PATH = /^\/(photos|projects)\/([^/]+)$/` would treat `rights` as an unknown photo slug (a 404), and the `@modal/(.)[slug]` intercept would catch a soft navigation into the lightbox.
- **Wiring (mirror `SOURCES_PAGE`):** an `IMAGE_RIGHTS_PAGE = { href, title }` constant feeds `app/sitemap.ts`, the offline catalog (`app/(site)/offline/page.tsx:37`, `lib/saved-pages.ts`), the footer legend link (`components/terrain/SheetLegend.tsx:116` links `/sources` today) and `e2e/routes.ts` `ROUTES` (null current, so the audit runs it at every width).
- **JSON-LD:** `photoImageLd` (`lib/json-ld/content.ts:116-168`) and `regionGalleryLd` (`:183-207`) gain `license: ${site.url}/image-rights` and `acquireLicensePage` (the rights page's licensing anchor, or the PHOTO-F1 contact URL). The comments in `lib/json-ld/site.ts:26-34` and `content.ts:125` that forbid `license` must be rewritten. `lib/__tests__/json-ld.test.ts` pins the absence today, so rewrite those rows rather than delete them.
- **Copy:** Tim approves it. It covers "all rights reserved", the no-download policy and how to ask.

### VIDEO-F2: loops inline in the sequence, clips in the lightbox
- **Highest-risk feature, needs its own research or discuss.** Today a loop exists only in `HeaderSlot` (via `regionLoop(id)`, `data/regions/regions.json` `loop`). `PhotoViewer` takes `photos: readonly PhotoView[]` and every step writes `/photos/<slug>`.
- **Inline in the sequence:** `RegionSequence` places a `SequenceLoop` figure. That reuses the existing `DroneLoop` client island, already in the client graph, so it adds almost no JS. Its position must come from data (a new optional `loop.after: <photoId>`, or an altitude in `RegionLoop`, in `data/schemas/region.ts:100`). Decide whether the header keeps the loop. Two `<video>` elements with the same 3.3 MB source double the risk of a second transfer, since range requests cache unreliably. If the header falls back to the cover, the 1440×800 Pause-button todo becomes moot for Saalfelden.
- **In the lightbox:** the stepping set becomes `(PhotoItem | ClipItem)[]`. A clip needs a URL to stay deep-linkable. That means a slug in the photo namespace (`photoRouteSlugs`, which feeds the proxy whitelist), the disjointness tests (region ids / photo slugs / reserved segments, D-03), the sitemap, an OG card and possibly a `VideoObject` (17 D-16 decided against one). Without a URL, the lightbox would break the "every viewer state is a `/photos/<slug>` URL" contract from v2.0.
- **Budgets:** the per-clip cap (`LOOP_MAX_BYTES`, `data/schemas/media-manifest.ts:31`) is unchanged. The Hobby transfer projection (`19-TRANSFER.md`) must be redone (already a debt item due from 2027-01-19). `public/service-worker.js` media handling (`lib/__tests__/service-worker-media.test.ts`) must keep MP4s out of the cache.

### Todo: drone loop Pause button on the first screen at 1440×800
- **Touches:** `HeaderSlot.tsx` (server). Cap the `mt-6` wrapper width by window height, for example `max-w-[calc((100svh-var(--nav-h)-<header band>-44px)*16/9)]`, and keep the 16:9 box. `lib/photos/image-sizes.ts` `headerSlotSizes` must follow the new width. `DroneLoop.tsx` is untouched (no client bytes). Decide whether the loop-less regions get the same cap (that changes their baselines).
- **Order:** same phase as VIDEO-F2's header decision, or before it.

### Tech-debt items (where they land)
| Item | Files | Notes |
|------|-------|-------|
| New client-JS base / cap | NEW `scripts/guards/client-js.mjs`, baseline JSON; `ci.yml` build-and-smoke step | Today the base is a hand-run inline `node -e` from `19-01-PLAN.md:120`, with no committed script. Make it a CI check with a milestone base. Measure it on the CI build (Linux), then check that a local Windows build gives the same sum (MEDIUM: chunk bytes should not depend on the platform, but verify). |
| Photo-page LCP budget | `e2e/perf/photo-baseline.spec.ts` (perf project, run by `visual-baselines.yml` suite `perf`) | On demand only. Not in slim CI. |
| `DIAGONAL_REGION_PLATES` | `lib/photos/overview-layout.ts:109`, `lib/__tests__/overview-layout.test.ts:543-571`, `e2e/photos.spec.ts:19,644` | Replace the hard-coded rows with a derived fallback table computed by the same sweep (or a generated constant checked in `data:check`). Land it before F4/F5 touch the overview. |
| Home meta description | `lib/metadata.ts:8` | One string. `e2e/seo.spec.ts` may pin it. |
| Playwright 1.66 + container tag | `package.json`/lock, `ci.yml`, `full-suite.yml`, `visual-baselines.yml` (×2), `playwright.config.ts` `FIREFOX_ONLY_TAGS` (line 86), 9 titles (`audit.spec.ts` 5, `case-study.spec.ts` 2, `roadmap.spec.ts` 2) | Parity rule 4 forces one commit. Needs a zero-diff `full-suite.yml` run, or approved re-baselines. Dependabot excludes `@playwright/test` from its groups (`.github/dependabot.yml`), so its PR can never pass parity alone. Keep Playwright human-driven. |
| 11 CodeQL alerts | tests, `scripts/guards/selftest.mjs`, one offline script | No CodeQL workflow is committed (default setup), so there is no gate impact. Pair it with the selftest work to avoid two passes over `selftest.mjs`. |
| Limit probe prints the 429 request | `e2e/prod/contact-form.prod.ts:173` (`playwright.prod.config.ts`, on demand) | Isolated. |
| check-ci-gate selftest gaps | `scripts/guards/selftest.mjs`, `__selftest__/ci-gate/` | Failure messages with no matching selftest string (MEDIUM, found by string search): "ci-ok needs lists unknown job", "has N IN(...) calls", "has no top-level on: block", "no job has id ci-ok", "is named …, expected exactly CI OK", "has no jobs under a top-level jobs: key" (ci.yml). |
| Audit gate | `ci.yml` `security-audit`; NEW `scripts/ci/audit-gate.mjs` + selftest fixtures | Today the step is `continue-on-error: true` plus a warning. New: `npm audit --omit=dev --json`, where high/critical fails, an unparseable answer or an `error` key fails, and dev-only findings go to `::warning::`. |
| Dependabot monthly | `.github/dependabot.yml` (both ecosystems `weekly` → `monthly`) | Security updates are triggered by alerts and are not tied to the schedule. GitHub has deprecated the `reviewers:` key (it points to CODEOWNERS). Check this while editing (LOW). |
| Old `ci/*` branches | origin only | After Tim's explicit OK. The `ci/**` trigger stays (rule 8 is unaffected). |

---

## Data Flow

### Request flow (region page with v2.2 state)

```
GET /photos/regions/zermatt?layout=grid&year=2021
  → proxy.ts: REGION_PATH, id in KNOWN_REGIONS → nonce CSP → render
  → page.tsx: await params, await searchParams
       parseLayout(sp.layout) / parseFilter(sp, regionPhotoViews(id))   [whitelists]
  → RegionHeader · HeaderSlot (loop or cover, height-capped) · Facts/PlateSheet[VT plate-<id>]/PlateKey
  → TagFilters (only splitting facets) · LayoutToggle
  → RegionSequence(layout, views') → SequenceFigure × n [VT photo-<slug>] (+ SequenceLoop)
       sequence: RegionRail(client) ⟵ children: MiniPlate (server) ; CSS sync on data-rail-current
       grid: tile derivatives, no rail
  → NextRegion
Click photo → Link /photos/<slug> → @modal/(.)[slug] → PhotoViewer(regionViewerSet) [+ThumbIndex ≥ N]
  "Ask about this photo" → /contact?photo=<slug> → page whitelists → SummitRegister(initialMessage)
```

### State management
- **URL (server-read):** `layout`, facet filters (region pages); `photo` (contact). `Link replace`, no history entries.
- **URL (client-written):** lightbox step via `history.replaceState` (unchanged).
- **Client state:** the rail's current index (existing), the viewer's current slug (existing), the thumbnail index focus (new, inside PhotoViewer).
- **Build-time:** borders → `overview.ts` (SERVER-ONLY, guarded by `lib/__tests__/client-graph.test.ts`).

### Key data flow changes
1. **Borders:** `data/terrain/borders/` → `build-terrain.mjs buildOverview` → hashed SVG + `overview.borders.url` → `OverviewSheet` mask layer; credit `data/sources.ts` → `/sources` + sheet margin.
2. **Rights:** `data/image-rights.ts` → `/image-rights` page + `lib/json-ld/content.ts` (`license`, `acquireLicensePage`) + sitemap + offline catalog + footer legend.
3. **Contact prefill:** viewer slug → query → server whitelist → client initial value (raw input never echoed).
4. **CI verdict:** `needs` → `ci-ok.jq` (new heavy list); heavy suite → `full-suite.yml` result, read by `check-visual-run.mjs --workflow`.

---

## Scaling Considerations

| Concern | Today (3 regions, 11 photos, 1 loop) | ~10 regions / 60 photos | Notes |
|---------|------|------|------|
| Smoke duration | about 2-3 min | The sitemap sweep grows 30 s per page budget | Keep the sweep's one-test shape. Move it to the full suite if smoke passes 4 min. |
| Thumbnail index | hidden (7 < threshold) | shown | The threshold lives in one constant with injected tests. |
| Tag filters | Zermatt year only | many facets | `splittingFacets` caps the chip count. |
| Overview placement | `DIAGONAL_REGION_PLATES` has 2 rows | needs rows per region | Generalise before more regions (debt item). |
| Loop transfer | 3.3 MB/play, Hobby 100 GB | inline + lightbox multiplies plays | Redo the projection with VIDEO-F2. |

---

## Anti-Patterns

### Anti-Pattern 1: A second "CI OK" or a reusable-workflow caller in ci.yml
**What people do:** Give the manual workflow its own aggregate called "CI OK", or call a shared workflow from `ci.yml` with `uses:`.
**Why it's wrong:** Rule 5 fails any CI OK outside `ci.yml`. A caller job cannot carry `timeout-minutes` (rule 16), so lint fails. A skipped second CI OK reports Success.
**Do this instead:** Use a separate `full-suite.yml` with plain jobs and no aggregate. If it needs one, give it a distinct name ("Full suite OK").

### Anti-Pattern 2: A workflow-level `paths:` filter to skip the smoke job on docs
**What people do:** Add `paths-ignore` to `on:`.
**Why it's wrong:** Rule 9. A skipped workflow leaves the required check pending forever.
**Do this instead:** Keep the docs-only `if:` on each job and the jq `IN(...)` list (rule 10).

### Anti-Pattern 3: Client-side layout or filter toggles
**What people do:** Use `useState` plus a CSS class for grid and filters.
**Why it's wrong:** The client-JS margin is 9 B. Static `sizes` would keep loading stage derivatives. Duplicated figures would mount two `photo-{slug}` names and abort the lightbox morph.
**Do this instead:** Server-read URL state with `Link replace` (Pattern 3).

### Anti-Pattern 4: New pages under `/photos/<x>`
**What people do:** Add `/photos/rights` or `/photos/clips`.
**Why it's wrong:** `proxy.ts` `DETAIL_PATH` 404s unknown photo slugs, and `@modal/(.)[slug]` intercepts them into the lightbox.
**Do this instead:** Use top-level routes (`/image-rights`), or add a reserved segment with its own proxy branch and disjointness test, as `regions` got in Phase 17.

### Anti-Pattern 5: Inline border paths in the overview HTML
**What people do:** Render `<path d>` from `overview.ts`.
**Why it's wrong:** The bytes ship twice (HTML plus flight) on every view and escape the immutable cache and `OVERVIEW_BUDGET`.
**Do this instead:** Use a hashed `public/terrain/*.svg` as a mask, built in the same generator run.

### Anti-Pattern 6: Deleting or skipping heavy tests "because CI doesn't run them"
**Why it's wrong:** The ratchet fails on any drop, and `test-count.mjs` rejects `.skip(`.
**Do this instead:** Keep every test. Selection is by project and tag only.

---

## Integration Points

### External services
| Service | Integration | v2.2 notes |
|---------|-------------|------------|
| GitHub ruleset `main` (27216079) | requires `CI OK` (Actions app) | Unchanged. The job id and name stay `ci-ok` / `CI OK`. |
| Vercel Deployment Checks | wait for the merge commit's `CI OK` | The hold shrinks from ~21 to ~5 min. No setting change. |
| Dependabot | version + security PRs | Monthly; Playwright stays manual. |
| CodeQL (default setup) | alerts only | Not part of `CI OK`. |
| Borders dataset host | offline fetch only | Never fetched at runtime (nonce CSP, `connect-src 'self'`). |

### Internal boundaries
| Boundary | Communication | Notes |
|----------|---------------|-------|
| Server page ↔ client island | plain props + server `children` | Keep props serializable (T-18-29 pattern). |
| `overview.ts` ↔ client graph | forbidden | `client-graph.test.ts`. |
| `ci.yml` ↔ `ci-ok.jq` ↔ `selftest.mjs` | three files edited together | `check-ci-gate` rules 3/10 plus the selftest constants. |
| workflows ↔ lockfile | parity guard | Every Playwright image string. |
| `full-suite.yml` ↔ `check-visual-run.mjs` ↔ `e2e/visual/README.md` | workflow name + job name | Change all three together. |

---

## Suggested Build Order (c)

Dependency rules applied: cheap CI first, so every later phase pays ~5 min instead of ~21. Upgrade Playwright before any phase that re-baselines, so screenshots are taken once on the new browser. Reset the client-JS base before client-touching features. Generalise the overview before changing it. Data before rendering. Pick a design for the riskiest feature (VIDEO-F2) last.

1. **Phase 20: Slim CI and gate hygiene.**
   `full-suite.yml`, the `build-and-smoke` job (`smoke` project, `@smoke` tags, `auditWidths`, `PW_PREBUILT`), the `ci-ok.jq` and selftest constants, the check-ci-gate selftest gaps, `audit-gate.mjs`, `check-visual-run` default plus the README protocol, Dependabot monthly, the CodeQL alerts (same files as the selftest), the limit-probe print. Delete the `ci/*` branches after Tim's OK.
   *Avoids:* a gate left pending or forged (rules 3, 5, 9, 10, 16), and tests deleted.
   *Proof:* a draft PR shows CI OK at about 5 min, a docs-only PR stays fast, a red smoke test fails CI OK, and a dispatched full-suite run is green.
2. **Phase 21: Toolchain and baselines.**
   Playwright 1.66 with the container tag in every workflow, removal of `@firefox-43967`, a zero-diff full-suite run, the committed client-JS script, the new baseline measured on the CI build, and the photo-page LCP budget in the perf spec. The Home meta description fits here too (no visual change).
   *Why before the features:* every later visual re-baseline lands once on the new browser, and every later phase checks client JS against a real cap in CI.
   *Could merge into Phase 20* if Tim prefers fewer phases. Keep the Playwright bump in its own plan either way.
3. **Phase 22: Region page refinements (server-first).**
   The todo (the HeaderSlot height cap), F2 grid toggle, PHOTO-F3 filters, and F1 mini plate (shared `RegionSequence` and `RegionRail` surface; filters feed the rail and mini plate).
   *Client JS:* about 0. Needs a UI-SPEC (ui-ux-pro-max).
4. **Phase 23: Lightbox, contact and rights.**
   F3 thumbnail index (the only real client-JS increase), PHOTO-F1 (viewer link plus contact prefill), and SEO-F1 (`/image-rights`, JSON-LD `license`/`acquireLicensePage`, which can point at the PHOTO-F1 URL, so it depends on PHOTO-F1).
5. **Phase 24: Overview.**
   `DIAGONAL_REGION_PLATES` generalised first. Then the F5 borders data (dataset and licence decision, fetch script, `source.json`, generator layer, budget, credit on `/sources` and the sheet margin). Then the F5 rendering. Then the F4 morph, which needs a visible target settled in UI-SPEC and probably a spike.
6. **Phase 25: Drone loops in sequence and lightbox (VIDEO-F2).**
   Data model (loop position, clip as a viewer item with a URL), proxy whitelist and disjointness, the viewer's union type, header-versus-inline decision, the transfer projection redo.
   *Last:* it changes the stepping contract that F3 and PHOTO-F1 build on, so it should extend them rather than be rewritten under them.

**Research flags:**
- Phase 24 (F4): the morph target is off-screen today and a spike is likely. (F5): dataset licence and simplification fidelity at about 1 km/px.
- Phase 25: a URL model for clips, VideoObject or not, transfer.
- Phase 20: smoke membership and `--workers=2` stability under `--fail-on-flaky-tests`.
- Phases 22 and 23: standard patterns (the roadmap filter pattern, existing islands). Low research need, but UI-SPEC is required.

---

## Sources

- Repo files (HIGH): `.github/workflows/{ci,visual-baselines}.yml`, `.github/dependabot.yml`, `scripts/guards/{check-ci-gate,check-install-parity,test-count,selftest}.mjs`, `scripts/ci/{ci-ok.jq,classify-changes.mjs,check-visual-run.mjs,check-snapshot-commit.mjs}`, `playwright.config.ts`, `e2e/{audit.spec.ts,routes.ts,photos.spec.ts}`, `proxy.ts`, `app/layout.tsx`, `app/(site)/{photos,contact,roadmap,sources}/**`, `components/photos/**`, `lib/{regions,metadata,site-rights}.ts`, `lib/photos/*`, `lib/json-ld/*`, `data/{regions,media,terrain,photos}/*`, `data/schemas/{overview,photo,region,media-manifest}.ts`, `scripts/terrain/build-terrain.mjs`, `.planning/PROJECT.md`, `.planning/todos/pending/2026-12-19-*.md`, `.planning/milestones/v2.1-phases/19-drone-loops/19-01-PLAN.md`, `19-VERIFICATION.md`
- CI timings (HIGH): `gh run view 50888317817` (main, 2026-12-21): lint 2.85 min, unit 2.4, build 0.5 (after lint/unit), Chromium 804 tests in 14.2 min, Visual 4.5, WebKit 20.4
- Next.js bundled docs (HIGH): `node_modules/next/dist/docs/app/guides/view-transitions.md` (pairing, `share="morph"` + `default="none"`, no animation on popstate, use in `page.tsx`), `.../api-reference/components/link.md` (`transitionTypes`)
- Playwright per-project `workers` (MEDIUM, mirror of the release notes, v1.58, capped by the global value): [release notes mirror](https://docs.w3cub.com/playwright/release-notes), [official release notes](https://playwright.dev/docs/release-notes), [TestProject API](https://playwright.dev/docs/api/class-testproject), [parallelism](https://playwright.dev/docs/test-parallel)
- GitHub reusable-workflow caller job keys (no `timeout-minutes`): from training knowledge, MEDIUM. Verify against the GitHub docs in Phase 20 research if a reusable workflow is reconsidered.

---
*Architecture research for: v2.2 Survey Refinements integration*
*Researched: 2026-12-26*
