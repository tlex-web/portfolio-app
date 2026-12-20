# Visual regression baselines (GUARD-02)

`routes.spec.ts` screenshots every route at 375, 768 and 1440 px in the
`visual-dark` and `visual-light` Playwright projects (reduced motion, full
page), plus Home with motion enabled at three fixed ascent positions on the
static poster path: the top (p = 0), waypoint 2's block centred and the summit
centred (`home/<width>-ascent-{start,waypoint-2,summit}.png`), plus the
region page viewport shots (`region/<id>-<position>-<width>.png`, 900 px
high, reduced motion, since 18-14: Zermatt `top`, `plate`, `mid` and `end`,
Ortler and Saalfelden `top` and `plate`; 24 PNGs), plus the lightbox opened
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
the end). On a region with a drone loop (today Saalfelden) the `top` shots show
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
- The CI compare job never uses `--update-snapshots=missing` or `all`. Under CI
  the config sets `updateSnapshots: 'none'`, so a missing PNG fails the run.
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

`<NN>` below is the plan number (`ci/07-05` for plan 07-05). `ci/**` pushes run
the CI workflow.

## Zero-diff gate

For a plan whose change must not move a single pixel:

1. The executor commits.
2. Tim pushes from the executor's working directory:
   `git push --force origin HEAD:refs/heads/ci/07-NN`
3. The executor runs
   `node scripts/ci/check-visual-run.mjs --sha <HEAD> --wait 30`
   and needs exit 0 (`PASS <job url>`). Exit 1 is a pixel diff; exit 2 means
   the job is still pending, missing, or the API could not be read. Set
   `GITHUB_TOKEN` for long waits (the anonymous API allows 60 requests/hour).
4. The executor also runs
   `node scripts/ci/check-snapshot-commit.mjs --sha HEAD --none`
   to prove no PNG changed.

A failure is never re-baselined in a zero-diff step. The code is fixed until
the pixels match.

## Intentional re-baseline

For a plan that is meant to change some screenshots:

1. The executor commits, with the reason for the visual change in the commit
   body and the expected PNG list in the plan.
2. Tim pushes to `ci/07-NN`:
   `git push --force origin HEAD:refs/heads/ci/07-NN`
3. Tim runs **Actions -> Update visual baselines -> Run workflow** on
   `ci/07-NN` with suite `visual` (update_mode `changed`, or `all` for a full
   regeneration).
4. Tim downloads the `visual-baselines` artifact and unzips it into
   `e2e/visual/routes.spec.ts-snapshots/`, overwriting existing files. The
   zip's contents (the route folders `home/`, `photos/`, `photo/`,
   `region/`, `lightbox/`, ...) go directly into
   that folder. Windows "Extract all" adds a wrapper folder named after the
   zip (`visual-baselines/`); do not keep it.
5. Tim reviews `git status --short e2e/visual` against the plan's expected
   list and opens the changed PNGs.
6. Tim commits by hand:
   `git add e2e/visual && git commit --amend --no-edit`
   then force-pushes to `ci/07-NN` again.
7. The executor verifies the changed set, for example
   `node scripts/ci/check-snapshot-commit.mjs --sha HEAD --some --allow photos`
   (repeat `--allow` per folder; the 18-20 viewer re-baseline is
   `--allow photo --allow lightbox`; add `--allow-deletions` only when the plan
   deletes PNGs, as 18-28 does for the retired `photos-grid` and
   `photos-carousel` folders with `--allow photos --allow-deletions`), and the green CI
   run with `node scripts/ci/check-visual-run.mjs --sha <HEAD> --wait 30`.

### With the GitHub CLI (optional, replaces steps 3-4)

The browser dialog defaults to `main` and Windows "Extract all" adds a wrapper
folder; both went wrong once in 07-04. `gh` avoids both, because `--ref` is
explicit and `-D` extracts the artifact's contents with no wrapper:

```bash
gh workflow run visual-baselines.yml --ref ci/07-NN -f suite=visual -f update_mode=changed
gh run list --workflow visual-baselines.yml --branch ci/07-NN --limit 1   # note the run id; gh run watch <id> to follow it
gh run download <id> -n visual-baselines -D e2e/visual/routes.spec.ts-snapshots
```

If `gh run download` refuses to overwrite existing files, download to a temp
folder and copy only the changed PNGs into place. The workflow uploads the
whole `routes.spec.ts-snapshots/` folder, so a stray subfolder committed there
comes back in the artifact; check `git status --short e2e/visual` for anything
outside the expected list.

## Running locally

`npx playwright test --project=visual-dark --list` lists the matrix. A local
run uses the dev server unless `PW_PROD=1` is set, and writes `-win32.png`
files on Windows. Use a local run only to debug a spec, never to produce or
update baselines, and do not commit what it writes.
