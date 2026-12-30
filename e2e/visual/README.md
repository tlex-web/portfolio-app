# Visual regression baselines (GUARD-02)

`routes.spec.ts` screenshots every route at 375, 768 and 1440 px in the
`visual-dark` and `visual-light` Playwright projects (reduced motion, full
page), plus Home with motion enabled at three fixed ascent positions on the
static poster path: the top (p = 0), waypoint 2's block centred and the summit
centred (`home/<width>-ascent-{start,waypoint-2,summit}.png`), plus the
region page viewport shots (`region/<id>-<position>-<width>.png`, 900 px
high, reduced motion, since 18-14: Zermatt `top`, `plate`, `mid` and `end`,
Ortler and Saalfelden `top` and `plate`; since 22-02 also the top of all three
at 1440 x 800, `region/<id>-top-1440x800.png`, which shows the header picture
and its caption row whole on a low window; since 22-08 also Zermatt's contact
sheet, `region/zermatt-sheet-<width>.png`; 30 PNGs), plus the lightbox opened
from the Matterhorn-from-Zermatt figure in the Zermatt sequence
(`lightbox/<width>.png`, viewport only), plus the menu shot at 375
(`menu/375-current-focus.png`): 76 tests per scheme.
Every later plan is judged against these files.

The region positions come from the data: `mid` centres the figure at index
floor((N - 1) / 2) of `regionPhotoViews('zermatt')` and `end` centres
`#next-region`. `plate` (added on Tim's answer at the 18-14 checkpoint, D-21
amended, since the cover fills the top 900 px) centres the plate's figure, the
sheet and its margin: from 1024 px the whole facts and plate block is in
frame, below 1024 px the sheet, its pins and the margin; it waits for the lazy
relief to load and decode. From 768 px each region shot waits for the altimeter
rail's `data-rail-current` (1 at the top and the plate, index + 1 mid, N at
the end). `sheet` is Zermatt at `?layout=grid`, scrolled so the top edge of the
photograph band stands at the nav's lower edge; it has no rail, so it waits for
its tiles. On a region with a drone loop (today Saalfelden) the `top` shots show
the loop's poster, the flight title and the Play button, because the visual runs
use reduced motion, and each shot waits for that button, which appears only
after hydration. Every test
deletes `navigator.share` and `navigator.canShare` first, so the Share button
is always in copy mode. The region shots are the rewrite of the retired
`photos-grid` and `photos-carousel` entries (18 D-22): their pages now redirect
to the Zermatt region page, the grid's successor is `region/zermatt-mid-<w>`
and the carousel's `region/zermatt-top-<w>`. Both entries and their six PNGs
were removed in 18-28.

Route slugs (one snapshot folder each): `home`, `photos` (the Alps overview:
header, the sheet with its margin and the region list; settle waits for the
sheet's hashed `overview-contours-*.svg` mask), `photo` (the film scan's `/photos/{slug}` page, the photo
with the partial strip; the slug comes from the data: the one view in
`regionPhotoViews('zermatt')` whose strip has a film line, and the spec throws
unless exactly one matches), `projects`, `box`, `coin-flip`, `roadmap`,
`sources` (the data sources page, since 18-05), `contact`, `offline`,
`not-found`; and the `region` and `lightbox` viewport shots.

The Home motion shots switch WebGL off (`disableWebGL` from
`e2e/helpers/webgl.ts`), so the capability gate keeps Home on the poster, its
pins and the live rail, whatever the runner's GPU. Positions are reached by
centring a block, never by a scroll percentage, so a change in track height
cannot move them. Canvases stay hidden either way; the 3D path is covered by
the SwiftShader checks in `e2e/home-canvas.spec.ts`, not by baselines.

Since 07-14 only visual-dark PNGs exist (36 files until 10-13 adds the 12
`photos-grid`, `photos-carousel`, `photo` and `lightbox` files; 18-28 retires
the six `photos-grid` and `photos-carousel` ones); visual-light asserts
against them through `expect.toHaveScreenshot.pathTemplate: DARK_PATH`, so a
light-OS visitor must see exactly the dark site (DSGN-05). Update with
visual-dark only: the baseline workflow runs `--project=visual-dark`, and an
update run on visual-light would overwrite the dark files with light output.

## Rules

- Comparison is near-zero tolerance: `threshold: 0.01`, no `maxDiffPixels`.
  One differing pixel fails the run unless its colour moved by only 1-2 RGB
  levels, which is Chromium's anti-aliasing noise on some edges (roadmap
  release pill, 07-11). Playwright's default per-pixel threshold (0.2) hides
  token-level colour shifts. One exception: `home/1440-ascent-waypoint-2` and
  `home/1440-ascent-summit` allow 3 differing pixels, because the poster's triangle
  mark in those shots has two stable renders (see the comment in `routes.spec.ts`).
- Baselines are captured only from a production build inside
  `mcr.microsoft.com/playwright:v<lockfile @playwright/test version>-noble`,
  by the **Update visual baselines** workflow (`workflow_dispatch`, read-only
  token, artifact upload only). The parity guard keeps the container tag equal
  to the lockfile version.
- Only `-linux.png` files are ever committed. Never run `--update-snapshots`
  locally on Windows. `.gitignore` ignores `-win32.png` and `-darwin.png`
  files under `e2e/`, and `check-snapshot-commit.mjs` rejects any non-Linux
  PNG in a commit. It checks a merge commit against its first parent, so
  every PNG the merge brings in counts.
- The comparing job, **Visual Regression** of the "Full suite" workflow, never
  uses `--update-snapshots=missing` or `all`. Under CI the config sets
  `updateSnapshots: 'none'`, so a missing PNG fails the run.
- Snapshot names are explicit arrays (`['photos', '375-reduced.png']`), stored
  as `routes.spec.ts-snapshots/<route>/<width>-<mode>-<project>-linux.png`.
  Retitling or reordering tests does not orphan files.
- Canvases (WebGL, random particles) are hidden through `hide-canvas.css`
  (`stylePath`), never masked. A mask would paint over the full-bleed canvases
  and the content above them. Infinite JS-driven animations that Playwright's
  `animations: 'disabled'` cannot reach are pinned in the same file; a new one
  shows up as "Failed to take two consecutive stable screenshots".
- Native `<video>` controls are hidden in the same file
  (`video::-webkit-media-controls`): Chromium draws a loading arc over a
  `preload="none"` poster at a different angle on every load. The poster
  itself stays in the shot; the control bar is reviewed live, not in
  baselines.

## Branches

Both procedures below work on a throwaway branch `ci/NN-MM`, named after the plan
(phase NN, plan MM). It is always a new branch and a plain push. The next push of
the same plan takes a letter: `ci/NN-MMb`, then `ci/NN-MMc`. The push starts CI
but not "Full suite"; the comparison is started by hand.

The branch must contain `.github/workflows/full-suite.yml`, so it must be cut
from a commit that has Phase 21. In the commands, `SHA` is the pushed commit.

## Zero-diff gate

For a plan whose change must not move a single pixel:

1. Commit, then push the commit to a new branch:
   `git push origin HEAD:refs/heads/ci/NN-MM`
2. Start the comparison on that branch:
   `gh workflow run full-suite.yml --ref ci/NN-MM -f part=visual`
3. Wait for the result:
   `node scripts/ci/check-visual-run.mjs --sha SHA --wait 30`
   needs exit 0 (`PASS <job url>`). Exit 1 is a pixel diff or a cancelled job.
   Exit 2 means the job is still pending, never ran, or the API could not be
   read. A later e2e or perf run on the same commit does not change the answer.
   Set `GITHUB_TOKEN` for long waits (the anonymous API allows 60 requests an
   hour).
4. Prove that the commit changed no PNG:
   `node scripts/ci/check-snapshot-commit.mjs --sha SHA --none`

A failure is never re-baselined in a zero-diff step. The code is fixed until
the pixels match, and the fix goes to a new branch letter.

For a commit from before Phase 21, CI made the comparison: add
`--workflow ci.yml` in step 3 and skip step 2.

## Intentional re-baseline

For a plan that is meant to change some screenshots:

1. Commit, with the reason for the visual change in the commit body and the
   expected PNG list in the plan. Push the commit to a new branch:
   `git push origin HEAD:refs/heads/ci/NN-MM`
2. Start **Update visual baselines** on that branch, always with `--ref`
   (`gh` starts on `main` without it, and the browser dialog preselects `main`):
   `gh workflow run visual-baselines.yml --ref ci/NN-MM -f update_mode=changed`
   `changed` rewrites only the pictures that differ; `all` regenerates every
   one.
3. Download the artifact into the snapshot folder. `-D` extracts its contents
   (the route folders `home/`, `photos/`, `region/`, ...) without a wrapper
   folder:

   ```bash
   gh run list --workflow visual-baselines.yml --branch ci/NN-MM --limit 1   # note the run id; gh run watch <id> to follow it
   gh run download <id> -n visual-baselines -D e2e/visual/routes.spec.ts-snapshots
   ```

   If `gh run download` refuses to overwrite existing files, download to a temp
   folder and copy only the changed PNGs into place. After a download in the
   browser, Windows "Extract all" adds a folder named after the zip
   (`visual-baselines/`); do not keep it.
4. Tim reviews `git status --short e2e/visual` against the plan's expected list
   and opens the changed PNGs. The workflow uploads the whole
   `routes.spec.ts-snapshots/` folder, so a stray subfolder committed there comes
   back in the artifact; look for anything outside the list.
5. Tim commits the PNGs by hand, nobody else does:
   `git add e2e/visual && git commit`
6. Push that commit to the next branch letter and compare it:
   `git push origin HEAD:refs/heads/ci/NN-MMb`
   `gh workflow run full-suite.yml --ref ci/NN-MMb -f part=visual`
   `node scripts/ci/check-visual-run.mjs --sha SHA --wait 30`
7. Verify the changed set of the PNG commit, for example
   `node scripts/ci/check-snapshot-commit.mjs --sha SHA --some --allow photos`
   (repeat `--allow` per folder; the 18-20 viewer re-baseline is
   `--allow photo --allow lightbox`; add `--allow-deletions` only when the plan
   deletes PNGs, as 18-28 does for the retired `photos-grid` and
   `photos-carousel` folders with `--allow photos --allow-deletions`).

## Running locally

`npx playwright test --project=visual-dark --list` lists the matrix. A local
run uses the dev server unless `PW_PROD=1` is set, and writes `-win32.png`
files on Windows. Use a local run only to debug a spec, never to produce or
update baselines, and do not commit what it writes.
