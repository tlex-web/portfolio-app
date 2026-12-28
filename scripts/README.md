# Portfolio App Scripts

This directory contains utility scripts for maintaining and optimizing the portfolio application.

## Available Scripts

### Data pipeline (local generators, committed outputs)

The generators below need inputs that CI does not have (the photo originals, the network), so their write mode runs only on Tim's machine and their outputs are committed. `npm run data:check`, the last step of `npm run lint`, re-checks every committed output in CI without those inputs:

```bash
npm run data:check   # terrain:build -- --check && photos:exif -- --check && photos:derive -- --check && photos:build -- --check && tokens:build -- --check && trails:build -- --check && clip:derive -- --check
```

| Script | Reads (local) | Writes (committed) |
|--------|---------------|--------------------|
| `photos:exif` (`photos/extract-exif.mjs`) | the top-level originals in `assets/photos-original/` (gitignored, never committed; D-09; `incoming/` is not read), `data/photos/photo-map.json` (each record's `precision` `4dp`/`3dp`/`2dp` and `kind` `ground`/`aerial`) and, for a coarse (`3dp`/`2dp`) record only, `data/regions/regions.json`, `data/terrain/plates.json` and the region's plate source (the ground height at the true position, sampled in memory) | `data/photos/exif-sidecar.json` (EXIF facts, sha256 per original, GPS rounded at extraction to the record's precision; `altM` only for a `4dp` ground photo, `groundM` and its plate source's `groundSourceSha256` for a coarse one) |
| `photos:derive` (`photos/build-derivatives.mjs`) | the originals and the sidecar | `public/images/photos/<id>-<edge>.<hash>.<ext>` and `data/generated/image-manifest.ts` |
| `photos:build` (`photos/build-photo-data.mjs`) | the sidecar, `data/photos/corrections.json`, `data/photos/photo-map.json`, `data/regions/regions.json`, `data/terrain/plates.json`, each photo's plate source (`source.json` and its DEM, sha256 verified) and `data/home-waypoints.ts` (no originals) | `data/generated/photos.ts` (capture, kind, position with its precision, DEM height, UV on the region's plate, exposure and tags per photo) and `data/generated/home-photos.ts` (the Home waypoints' facts only) |
| `terrain:fetch -- --plate <id>` (`terrain/fetch-dem.mjs`) | swissALTIRegio: swisstopo STAC + COG over the network (manual, never in CI). A new plate needs a square `--extent W,S,E,N`; a recorded plate reuses its extent; `--plate matterhorn` also needs `--force-home` (Phase 15 D-15); `--out <dir>` for a dry run | `data/terrain/plates/<id>/dem-10m.png` and `source.json` (Matterhorn: `data/terrain/source/`) |
| `terrain:fetch:bev -- --plate <id>` (`terrain/fetch-bev.mjs`) | BEV ALS DTM: one tile by COG range reads over the network (manual, never in CI), with a bounded retry (5 attempts, 500 ms × attempt backoff; the last failure names the tile and writes nothing). Same `--extent` and `--out` rules | `data/terrain/plates/<id>/dem-10m.png` and `source.json` (EPSG:3035) |
| `terrain:fetch:overview` (`terrain/fetch-overview.mjs`) | Copernicus GLO-90: the listed tiles over the network (manual, never in CI), a bounded retry per tile | `data/terrain/overview/dem.png` and `source.json` (with the verbatim GLO-90 notice) |
| `terrain:build` (`terrain/build-terrain.mjs`) | the plate registry `data/terrain/plates.json`, every plate's committed source (`source.json` and DEM), `data/regions/regions.json` (the overview outlines), the overview source `data/terrain/overview/` and its parameters `data/terrain/overview.json` | `public/terrain/*`, `data/generated/terrain.ts` and `data/generated/precache.json` (the home plate; the URLs the service worker precaches), `data/generated/plates.ts` (every plate's 2D sheet), `data/generated/home-plate.ts` (the home plate's sheet, the footer's client-safe input) and `data/generated/overview.ts` (server-only: the overview contour URL, region outlines, summits and the GLO-90 notice) |
| `tokens:build` (`tokens/build-tokens.mjs`) | `app/globals.css` | `data/generated/tokens.ts` (the shader colour tokens) |

Nothing image-related runs at build time, so a Vercel build needs neither the originals nor full-resolution copies (D-11). The only `prebuild` step (`inject-build-hash.mjs`) writes a build hash and the precache URLs into `public/service-worker.js`. It runs before `next build` because a deployment adapter copies `public/` during it. After a local build, run `git restore public/service-worker.js`.

A coarse photo's sidecar `groundM` comes from its region's plate, and the sidecar records that plate source's sha256 beside it (`groundSourceSha256`). After the plate source changes (a refetch, a moved extent) or the record's region changes, `photos:build` fails on that photo, in CI too, and `photos:exif -- --check` with the originals present reports it stale, until `photos:exif` runs again. `terrain:build` reads `data/regions/regions.json` for the overview outlines, so editing it leaves `terrain:build -- --check` stale until `terrain:build` runs again; a region whose plate is not registered fails.

**After adding or editing a photo:**

```bash
# 1. Put the original (an sRGB JPEG) in assets/photos-original/ and give it a record
#    (region, country, precision, kind) in data/photos/photo-map.json
npm run photos:exif     # refresh the sidecar (sha256, EXIF facts)
npm run photos:derive   # hashed AVIF/WebP at 640/1024/1600/2560 + one 1200 JPEG, image manifest
npm run photos:build    # typed photo facts (data/generated/photos.ts) from the sidecar and corrections
npm run data:check      # what CI runs
# 2. Commit the sidecar, public/images/photos/, data/generated/image-manifest.ts and
#    data/generated/photos.ts. Never commit an original.
```

**`photos:build`** fails the build, rather than publish a wrong fact, when a position lies outside the DEM extent (no pin or height can be placed off the sheet), when a recorded EXIF `OffsetTimeOriginal` is not the offset derived in the photo's country zone (`ZONE_BY_COUNTRY` in `data/schemas/photo.ts`: Europe/Zurich for CH, Europe/Rome for IT, Europe/Vienna for AT; 17 D-26), or when a `corrections.json` position is not `hand-placed`. A GPS fix without an altitude keeps its latitude and longitude; heights come from the DEM.

**`photos:derive`** rotates each original from its EXIF orientation, resizes it on the long edge without enlarging it (at most 2560 px, D-13) and encodes it with sharp's default output, which keeps no EXIF, XMP, IPTC or ICC data. The script never calls a metadata-retaining sharp method, because those re-leak the GPS block. It refuses an original that is not sRGB (dropping the ICC profile must stay colour-neutral) and an original whose sha256 differs from the sidecar (run `photos:exif` first). Each file name carries the first 10 hex characters of the sha256 of its bytes. Lossy encoders are not byte-stable across platforms, so the committed files are authoritative. Write mode encodes everything in memory, builds and validates the manifest from those buffers, only then writes the files and the manifest, and deletes stale files in `public/images/photos/` last, so a failed run leaves the committed files untouched.

`photos:derive -- --check` needs no originals. It fails when a manifest file is missing, its name hash does not match its bytes, its format or size differs from the manifest, or it carries EXIF, XMP, IPTC, ICC or an orientation tag; when a file in `public/images/photos/` is not in the manifest; when a `sourceSha256` differs from the sidecar's sha256 (derivatives built from an older original); or when the manifest text differs from a rebuild from disk and the sidecar.

The manifest (`imageManifest`) is the only image source (DATA-08): every photo path a component renders comes from it, and it lists only the hashed derivatives in `public/images/photos/`. The v1 `-large` / `-thumb` files and their `public/images/optimized/` folder were deleted in Phase 12 (VERIFY-01), behind `data/__tests__/asset-exists.test.ts`, which fails when any path referenced from `data/` is missing under `public/`.

### Icons

`npm run icons:build` writes `app/favicon.ico` (16, 32 and 48 px) and `app/apple-icon.png` (180 px) from `app/icon.svg`. Run it after editing the SVG and commit the outputs.

## Guards (`scripts/guards/`)

CI guards that run in `npm run lint` (`eslint . && guard:parity && guard:ci && guard:palette && guard:contrast && guard:identity && guard:selftest && data:check && guard:images`). Each guard prints one line per violation and exits 1 on any failure. `selftest.mjs` runs every guard against the fixtures in `scripts/guards/__selftest__/` and proves that each one can fail.

### `check-palette.mjs` (GUARD-04)

Raw-text scan of `app/`, `components/`, `lib/`, `data/` and `e2e/` (every `__tests__` included), so object maps, template literals, tests and CSS `@apply` are covered.

| Rule | Fails on |
|------|----------|
| `dark` | any `dark:` variant |
| `stock` | any stock Tailwind palette class (`bg-red-500`, `hover:text-cyan-400/50`, `border-t-red-500`, `ring-offset-red-500`, `drop-shadow-red-500`, ...), directional borders, ring offsets and the `inset-ring`/`inset-shadow`/`drop-shadow`/`text-shadow` colours included (the `wb` rule reads the same prefixes) |
| `variant` | a `@custom-variant dark` line in CSS |
| `wb` | a file's `white`/`black` utility count differing from `palette-ratchet.json` (absent entry = 0) |
| `png` | a `.png` under `e2e/` that does not end in `-linux.png`, among the files git lists (`git ls-files -co --exclude-standard`: tracked plus untracked, ignored skipped), so the git-ignored `-win32.png` files a local visual run writes do not fail lint; outside a git work tree it walks the disk |
| `v1names` | a v1 alias name (`frost-500`, ...) in any scanned file (the v1 dead files are exempt only while nothing imports them) |
| `emoji` | emoji in `.ts/.tsx/.js/.mjs` (©, ®, ™ and ❯ allowed; ✓ ✔ ✗ ✘ banned) |

```bash
npm run guard:palette                     # read-only check (never writes the ratchet)
npm run guard:palette -- --update         # record lower white/black counts
node scripts/guards/check-palette.mjs --root <dir> [--ratchet <file>] [--skip <rule,...>]
```

The ratchet only goes down: a higher count fails, a lower count fails until `--update` records it, and `--update` refuses to raise any count. Never raise a count or add an exemption to make the guard pass.

### `check-contrast.mjs` (GUARD-05)

Reads every token from `app/globals.css` (the top-level `:root` and `@theme` blocks; a token block nested in an at-rule such as `@media` or `@supports` is not merged, and fails if it declares a custom property, because media-scoped palettes are not measured), resolves `var()` chains and measures 47 pairs (the 28 UI-SPEC pairs, 4 `accent-strong` pairs, the 4 photo-viewer `gallery` pairs: `accent`/`gallery`, `gallery`/`ink`, `focus`/`gallery`, `line-strong`/`gallery`, the Phase 11 `ink-inverse`/`ink` toggle pair and the 10 non-text trail pairs: `trail-mountain` and `trail-alpine` on `trail-blaze` and the three surfaces, `trail-blaze` and `trail-yellow` on `surface-raised`) with `colorjs.io` (`contrast(…, 'WCAG21')`): text pairs need 4.5:1, non-text pairs (focus, line-strong) 3:1, compared as raw floats. An unknown `--color-*` token, a missing pair token, an alpha token in a measured pair or a file without token blocks fails. v1 alias tokens are skipped; `line` and `contour` are decorative and exempt. Adding a semantic token means adding it and its pairs to the script in the same commit.

```bash
npm run guard:contrast
node scripts/guards/check-contrast.mjs --css <file>
```

This replaces the old `verify-contrast.mjs` postbuild step, which checked a hand-copied hex table.

### `check-served-images.mjs` (DATA-05)

Keeps photo originals and their GPS out of the repository and out of what is served. In repo mode it scans every tracked image anywhere in the repo (`git ls-files`, case-insensitive): `.jpg`, `.jpeg`, `.jfif`, `.png`, `.webp`, `.avif`, `.gif`, `.tif`, `.tiff`, `.heic`, `.heif`, `.jxl`, `.bmp`, `.svg` and the camera raws `.dng`, `.cr2`, `.cr3`, `.nef`, `.arw`, and every tracked video (`.mp4`, `.m4v`, `.mov`, `.webm`, `.mkv`, `.3gp`). For the `telemetry` rule the repo scan also covers untracked files no ignore rule covers (`git ls-files -co --exclude-standard`) and every file under `public/`, ignored files included, because `next start` serves them (D-21); an ignored, untracked file under `assets/photos-original/` or `assets/clips-original/` is skipped, a force-added one fails. The `__selftest__` fixtures are excluded; with `--root <dir>` it walks a fixture folder instead.

| Rule | Fails on |
|------|----------|
| `metadata` | a raster with EXIF, XMP or IPTC, or one sharp cannot read (most raw formats fail here) |
| `oversize` | a raster under `public/` above 2560 px on its long edge (D-13) |
| `orientation` | an image under `public/` with an orientation tag |
| `hash-name` | a file in `public/terrain/` or `public/images/photos/` whose name hash is not the first 10 hex of its sha256 |
| `orphan` / `missing` | a hashed file no generated manifest lists, or a manifest URL with no file |
| `svg-content` | an SVG under `public/` with a script element, an `on*=` handler, an `href` or a `foreignObject` |
| `metadata-call` | a `scripts/photos/` or `scripts/terrain/` source calling a metadata-keeping sharp method |
| `video-format` / `video` | a video container other than MP4 anywhere; an MP4 the box walker rejects (`moov` after `mdat`, a `uuid`, `XMP_`, `©xyz` or `loci` box, metadata items, non-zero times, a clip over 1.5 MiB under `public/`, or over 3,735,552 B for `public/media/saalfelden-loop.<hash>.mp4`) or that holds anything but exactly one video track, which rejects audio, DJI `djmd`/`dbgi` and GoPro `gpmd` telemetry tracks, subtitle (`sbtl`) and text tracks (D-23, proven by synthetic selftest clips spliced from the `good-mp4` fixture at run time; no telemetry clip is committed) |
| `telemetry` | a drone, camera or GPS sidecar or track (DATA-15): `.srt`, `.lrf`, `.dat`, `.lrv`, `.thm`, standalone `.xmp`, `.gpx`, `.kml`, `.kmz`, `.nmea`, `.igc`, `.fit` and `.tcx`, any case, anywhere in the repo or under `public/` (`.geojson` stays allowed) |

```bash
npm run guard:images
node scripts/guards/check-served-images.mjs --root <dir>
```

It runs in `npm run lint` and CI, so it catches a committed original only after the push; there is no pre-commit hook. Never stage `assets/photos-original/` or `public/images/landscapes/` (both gitignored).

### `check-ci-gate.mjs` (GUARD-07, GUARD-08, GUARD-11)

`CI OK` (job `ci-ok`, the last job in `.github/workflows/ci.yml`) is the only check the `main` ruleset requires. It runs with `if: always()`, needs every other `ci.yml` job and passes only when `scripts/ci/ci-ok.jq` accepts `toJSON(needs)`: the `changes` job (`Classify changes`) must succeed, and every other result must be `success`, except `dependency-review`, which may be `skipped` outside `pull_request`, and the four heavy jobs (`lint-and-typecheck`, `unit-tests`, `build-and-smoke` and `security-audit`), which may be `skipped` when `changes` reported `docs_only` `true`. An empty `needs`, a missing or failed `changes`, a `failure`, a `cancelled` or any other `skipped` fails it.

The docs-only fast path (D-08, D-09): `scripts/ci/classify-changes.mjs` gets every changed file name, old names of renames included, from one compare API call. The diff is docs-only only when every path is under `.planning/` or is exactly `README.md`, `AGENTS.md`, `scripts/README.md`, `e2e/visual/README.md` or `.github/copilot-instructions.md`. There is no `*.md` rule, because the READMEs under `scripts/guards/__selftest__/` are fixtures. A pull request compares with its base, and a push to a `ci/` branch or `develop` compares with `main` (the merge-base, so the whole branch counts, not just the latest push). A push to `main` never takes the fast path: every merge runs all checks, a docs-only one too, because its `CI OK` releases to production. No base commit (a new branch), a failed compare call, an empty list or a list of 300 or more files runs the full CI. None of those docs files may feed the stylesheet, since a docs-only diff skips the build and the smoke tests: `app/globals.css` excludes each one from Tailwind's sources with `@source not`, and a selftest runs Tailwind's own scanner to keep the two lists in step. This guard keeps a job from escaping that aggregate. It reads the workflow YAML line by line, with comments stripped.

A pull request whose head commit carries a GitHub skip marker (`[skip ci]`, `[ci skip]`, `[no ci]`, `[skip actions]`, `[actions skip]` or the trailer `skip-checks: true`) starts no CI, so `CI OK` stays pending and the pull request cannot merge. To unblock it, push a commit without the marker. This repository's merge commits carry the pull request title, so a marker there would start no CI on `main`, and production would wait for a `CI OK` that never comes. The step "No skip marker in the pull request title" in the `changes` job therefore reads the current title from the API at every pull request run. A title with a marker fails the step, and `CI OK` with it. To fix that, edit the title and re-run the workflow. Two ways for a marker to reach `main` stay open: a title edited after the last run, because editing starts no run, and a merge message written by hand. So check both before merging.

| Rule | Fails on |
|------|----------|
| `ci.yml` | `.github/workflows/ci.yml` missing |
| one `CI OK` | no job named `CI OK`, more than one, or one whose id is not `ci-ok` |
| `if: always()` | `ci-ok` with any other job-level `if:`, or none (a job skipped by `if:` reports Success) |
| needs set | `ci-ok.needs` missing a job id (`ci-ok needs is missing <id>`) or listing one that does not exist; the lists are compared as sets, so order never matters |
| jq verdict | `ci-ok` not running `jq` with `-f scripts/ci/ci-ok.jq`, or that file missing |
| unique name | a job named `CI OK` in any other workflow, or a workflow without jobs the guard can read (a `jobs:` key or map in an unusual form would hide such a job) |
| expression names | a job `name:` holding `${{` in any workflow, `ci.yml` included (the two `CI OK` name rules see only a literal `CI OK`, so a name built from parts would slip past them; 13 IN-03) |
| `checks: write`, `statuses: write` | any workflow line granting one of them, directly or through `permissions: write-all` (such a job could post a forged `CI OK` check run or commit status) |
| token scope | a job with no `permissions:` block in a workflow that sets none at the top (the repository default token may include `checks: write`) |
| triggers | `ci.yml` without `push` or `pull_request` in `on:`, or with no `on:` block at all |
| trigger allow list | any other trigger in `ci.yml`'s `on:` block, such as `workflow_dispatch`, `schedule`, `workflow_call` or `merge_group`: such a start could post a `CI OK` for a commit whose pull request never passed. A line the guard can't read as an event name counts as a forbidden trigger, so write `on:` as a block map; the block-list form fails too (GUARD-11) |
| `concurrency` | a `concurrency` key anywhere in `ci.yml`, at workflow or job level. GitHub cancels a waiting run of the same group even without `cancel-in-progress`, and a run on `main` that never finishes leaves production waiting for its `CI OK` (GUARD-11) |
| `continue-on-error` | a `continue-on-error` key anywhere in `ci.yml`, on a job or a step, whatever its value. GitHub then reports the failure as a success, so `CI OK` would never see it |
| `shell` | a `shell` key anywhere in `ci.yml`, on a step or under `defaults`. A shell of its own can report a failed step as a success |
| the lint step | no job beside `ci-ok` with a step that runs exactly `npm run lint`, on one line and without a step-level `if:`. So a deleted, piped or `\|\| true` lint step fails |
| the guard's own step | no step in `ci-ok` that runs exactly `node scripts/guards/check-ci-gate.mjs`, in the same form |
| no path filter | a `paths:` or `paths-ignore:` key anywhere in `ci.yml`'s `on:` block (a workflow skipped by its trigger filter leaves `CI OK` pending) |
| heavy-job set | the jobs whose `if:` reads `needs.changes.outputs.docs_only` differ from the ids in the one `IN(...)` call of `scripts/ci/ci-ok.jq`, or one of those jobs does not need `changes` |
| `pull_request_target` | any workflow line outside a comment that names the event, in `ci.yml` too, whether `on:` is a block, a flow map, a list or quoted (such a workflow runs with the base repository's token on pull requests from anyone; Phase 19.1, D-01) |
| timeouts | a job in `ci.yml` without a job-level `timeout-minutes`, or with one that is not a positive whole number (a hung step would run to GitHub's 360-minute default and hold `CI OK` pending) |

The guard runs twice in CI: in `npm run lint`, and as the last step of `ci-ok`. A lint step that hid its own failure would hide the guard's failure too, so `ci-ok` checks the lint step, and lint checks the step in `ci-ok`. The selftest, which runs in lint, does the same for the exact commands of the type check, Jest, the test count, the client-JS budget, the smoke suite and the audit. If one of these commands changes on purpose, change it in the selftest in the same commit.

The guard reads YAML line by line and catches mistakes, not somebody who hides a job on purpose. Some valid YAML gets past it, such as escaped names, a job written as a flow map, anchors, tags and aliases, and text after a `#` in some quoted values. The header of `check-ci-gate.mjs` gives examples. Phase 19.1 accepted these limits.

```bash
npm run guard:ci
node scripts/guards/check-ci-gate.mjs --root <dir>
```

A new `ci.yml` job must join `ci-ok.needs` in the same commit. A new heavy job also gets the docs-only `if:` and joins the `IN(...)` list. The selftest runs the `ci-ok.jq` and `classify` cases (the jq cases need `jq` on the PATH, as `ubuntu-latest` has) and at least one failing case per rule, from the fixtures under `scripts/guards/__selftest__/ci-gate/` (plus temp copies of `good/` for the rename, jq-verdict, `paths-ignore`, heavy-set, job-name, token-scope, trigger, `concurrency`, `continue-on-error` and `pull_request_target` variants). Every failure message of the guard and both usage errors have a case (GUARD-12); `GUARD_SELFTEST_CI_GATE` points the `ci-gate:` cases at a mutated copy of the guard, to see one go red when its check is gone. The `workflow-shell` cases run the real `run:` blocks of the steps "Classify the diff" and "No skip marker in the pull request title" (the `changes` job in `ci.yml`) under a stub `gh` (`scripts/guards/lib/workflow-shell.mjs`), with real `jq` and real `node scripts/ci/classify-changes.mjs`. They need bash and never skip: Git Bash on Windows (found through `git --exec-path`, never the WSL `bash` on the PATH) and `/bin/bash` elsewhere, and without one they fail naming the paths tried. The `client-js:`, `smoke-step:` and `audit-gate:` wiring cases read the real `ci.yml` and fail when the client-JS check, the smoke suite or the audit no longer counts: its step is gone, piped, conditional, allowed to fail, given a `shell` of its own or (not for the audit) before the build, its job or the workflow sets a default shell (`defaults: run: shell:`), or its job ignores failures or is missing from `ci-ok.needs`. For the smoke suite the flag `--fail-on-flaky-tests` must stay too. `GUARD_SELFTEST_WORKFLOW_DIR` points these cases and the `workflow-shell` ones at a mutated copy of `ci.yml`, to see one go red.

### When a release is stuck

Vercel builds every merge to `main` but holds the production deployment until the merge commit has its own `CI OK`. The green `CI OK` of the pull request doesn't count for that. If a release waits, look for the run of the merge commit:

```bash
git ls-remote origin refs/heads/main   # the SHA of the newest merge commit
# Its run is the one with this headSha, and databaseId is the RUN_ID. No such headSha means no run.
gh run list --workflow ci.yml --branch main --limit 5 --json databaseId,headSha,status,conclusion,displayTitle
gh run view RUN_ID --log-failed        # why it failed
```

| What you see | What to do |
|--------------|------------|
| still running | wait |
| failed on a runner fault or a flaky test | re-run it, if you may (see below): `gh run rerun RUN_ID`. A green `CI OK` then releases the deployment |
| failed for a real reason | fix it in a new pull request; its merge commit gets its own run. A docs-only merge in between doesn't release the broken code, because every merge to `main` runs all checks. A re-run doesn't help, because it uses the code and the workflow of the same commit |
| no run at all, for example after a skip marker in the merge message | there is nothing to re-run. Check that the pull request's own `CI OK` was green (`gh pr checks NUMBER`), then use Force Promote on the deployment in Vercel. Or merge a further pull request; its merge commit starts a run with all checks, even if it changes only docs |

**Who may do this:** a green re-run on `main` releases to production, and so does a Force Promote. So Tim starts them himself, or he allows exactly that one. An agent shows him the run and the step it proposes, and waits.

### Other guards

- `check-install-parity.mjs` (`guard:parity`): npm ci everywhere, Node 24 pins, Playwright image matches the lockfile, version floors. A floor in `version-floors.json` applies to every lockfile copy of the package, nested `.../node_modules/<name>` copies included. It is either a string (one minimum for all copies) or a list with one floor per version line (the major, or major.minor for 0.x), for example `"fflate": ["0.6.11", "0.8.3"]`; with a list, a copy on a line that has no floor fails.
- `test-count.mjs` (`guard:tests`, CI unit job): the test count may only go up; no skipped or focused tests. It lists the e2e tests once and checks two more things. Every test pinned in `scripts/guards/smoke-tests.json` must run in the `smoke` project, and every listed test must run in at least one project of the full suite (`chromium`, `firefox`, `webkit`, `visual-dark`, `visual-light`, `perf`), so no test can count without running. For the second check the script sets `PW_LIST_ALL`, which adds the listing-only project `every-test`; a listing without it fails.
  - **The smoke list** is a minimum. To add a smoke test, tag it with `{ tag: '@smoke' }`; its key may join the list but doesn't have to. After renaming a pinned test, replace its key. To drop one, remove the tag and the key in one commit that says why. The guard prints the key it misses. The header of the script explains the format.
  - **Name a project when you run Playwright.** A bare `npx playwright test` (`npm run test:e2e` too) runs every project, so the smoke tests run twice in Chromium. Use `npx playwright test --project=chromium`, or `--project=smoke` for the smoke suite alone.
- `test-count.mjs --scan-only` (`guard:tests:scan`, last step of `npm run lint`): runs only the `.only(` / `.skip(` / `.fixme(` scan over `e2e/` and the unit-test folders, needs no Jest results, and closes the local gap where a focused or skipped e2e test failed only in CI; `guard:tests` in CI is unchanged.
- `same-classnames.mjs`: proves a refactor left every `className` literal unchanged. A moved or renamed file is paired with its old path, and a run against a ref that compared no file fails.
- `scripts/ci/check-client-js.mjs` (`budget:client-js`, CI job Build and Smoke): the raw byte sum of every `.js` file below `.next/static/chunks`, checked against the cap in `scripts/ci/client-js-budget.json` (the base plus its allowance lines). It exits 0 within the cap, 1 over it (the last line names the overage in bytes) and 2 when the chunks folder is missing or empty, the budget is missing or invalid, or an argument is wrong. `--report-only` prints the same report and exits 0 over the cap or without a budget file. It needs a build, so it is not part of `npm run lint`. Run `rm -rf .next/static` before a local build, because old chunks stay there and inflate the sum, and `git restore public/service-worker.js` after it. A local figure is information only: the Linux build in CI is the one that counts.
- `scripts/ci/audit-gate.mjs` (`audit:gate`, CI job Security Audit): judges the JSON report of `npm audit`, never its exit code. A high or critical advisory in a production package fails; a low or moderate one there, and everything in development packages only, is a warning. A call without a valid report within 60 s counts as failed and is tried three times. If the production call still fails, the gate fails; if only the second call, for the development findings, does, that is a warning. It exits 0 when it passes, 1 for a blocking advisory, an invalid exception or a misread report, and 2 when the production call failed, the exception list can't be read or an argument is wrong. It asks the npm registry, so it is not part of `npm run lint`. Start it with `npm run`, because it calls the npm that runs it.
  - **When it fails on an advisory:** look for an update first, then for an entry under `overrides` in `package.json`, which can help even when npm says there is no fix. Only then comes the exception list.
  - **The exception list** is `scripts/ci/audit-exceptions.json`. An entry has `ghsa`, `package`, `reason`, `added` and `expires`, the dates as YYYY-MM-DD in UTC, and takes out exactly one advisory of one package. It lasts 30 days at most and is valid through its last day; that is Tim's rule, and each entry needs his OK. An expired, longer or incomplete entry fails the gate. One that matches no production advisory, or whose advisory has a fix by now, is a warning.

## Full suite (manual)

`.github/workflows/full-suite.yml` runs the checks that are too slow for every pull request. It starts by hand only and isn't part of `CI OK`, so it blocks no merge by itself. Start it on a branch, or in the browser under Actions, "Full suite", "Run workflow":

```bash
gh workflow run full-suite.yml --ref BRANCH -f part=all
gh run list --workflow full-suite.yml --branch BRANCH --limit 1   # the run id
gh run view RUN_ID --json displayTitle,headSha,conclusion,jobs    # what a record needs
```

GitHub offers the start once the file is on `main`, and the branch needs the file as well, so it must contain Phase 21.

| `part` | Runs |
|--------|------|
| `all` (default) | everything below, five jobs |
| `e2e` | E2E Tests in Chromium, Firefox and WebKit, one job each; a flaky test fails its job |
| `visual` | Visual Regression against the committed PNGs (`e2e/visual/README.md`) |
| `perf` | Performance Budgets: the Home measurement (HOME-08) and the photo page's LCP budget (PERF-04). The log line `PHOTO-LCP:` also says when the photo page's large picture had arrived. That number has no limit, and it is the only one that shows a slower large picture |

**What counts as a record:** a green run named "Full suite (all)" with all five jobs successful, noted with its run id and SHA. A run with another part ends green too, because its other jobs are skipped, so it is never a record of the full suite.

Run it with `all`:

- before merging an upgrade of Next, React, Playwright, motion or Three, and before merging any Dependabot major; a monthly group that moves one of these packages counts
- after a risky change to the lightbox, the proxy, the CSP, the service worker, the terrain build or view transitions
- once at the close of every feature phase, recorded in its VERIFICATION with run id and SHA
- when a smoke failure looks like an engine problem

## Adding New Scripts

To add a new utility script:

1. Create the file: `scripts/your-script-name.mjs`
2. Add shebang: `#!/usr/bin/env node`
3. Add to package.json:
   ```json
   "scripts": {
     "your-script": "node scripts/your-script-name.mjs"
   }
   ```
4. Document it in this README

## Related Documentation

- **OPTIMIZATION_QUICKSTART.md** - Step-by-step implementation guide
- **PERFORMANCE_OPTIMIZATION.md** - Detailed performance analysis
- **DEPLOYMENT.md** - Production deployment instructions
