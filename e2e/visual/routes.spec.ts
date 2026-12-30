import path from 'path';
import { test, expect, type Page } from '@playwright/test';
import { buildWaypoints } from '@/lib/ascent/waypoints';
import { regionLoop, regionPhotoViews } from '@/lib/regions';
import { regionHref } from '@/lib/photos/routes';
import { disableWebGL, nextFrames } from '../helpers/webgl';
import { scrollBlockToCentre } from '../helpers/ascent';
import { SLUGS } from '../helpers/photo-fixtures';

/**
 * GUARD-02 visual regression: every route at 375 / 768 / 1440 px, plus Home
 * viewport shots at three fixed ascent positions (top, waypoint 2 centred,
 * summit centred) with motion enabled on the static poster path (D-22), the
 * region page viewport shots (18 D-21), and the lightbox opened from the
 * Zermatt sequence at the same three widths (10-UI-SPEC "Guardrails and
 * Regression Risks", GUARD-02 row).
 *
 * Runs only in the visual-dark and visual-light projects. Baselines are
 * captured in the Playwright Linux container (see e2e/visual/README.md);
 * never update them on Windows.
 *
 * Snapshot names come from explicit name arrays (route slug, width, mode), so
 * retitling or reordering tests cannot orphan a PNG.
 */

/**
 * The film scan is the photo-page shot: its strip carries the partial fields
 * (approx. altitude and position, film line). The slug comes from the data,
 * never from a literal.
 *
 * It is picked as the one Zermatt view whose strip has a film line (18-RESEARCH
 * Pitfall 8), not as the first `approximate` view: four non-Zermatt photos in
 * the published set are approximate too (Saalfelden x2, Ortler x2), and they
 * sort first by altitude, so once the light table retires the old key would
 * move this baseline to another photo. Exactly one match, else the spec throws.
 */
const filmScans = regionPhotoViews('zermatt').filter((view) => view.strip.filmLine !== null);
if (filmScans.length !== 1) {
  throw new Error(
    `regionPhotoViews('zermatt') has ${filmScans.length} film-scan views; the photo shot needs exactly one`,
  );
}
const filmScan = filmScans[0];

const ROUTES = [
  ['home', '/'],
  // The Alps overview (18-22, 18-23): header, sheet with its margin, region list.
  ['photos', '/photos'],
  ['photo', `/photos/${filmScan.slug}`],
  ['projects', '/projects'],
  ['box', '/projects/box'],
  ['coin-flip', '/projects/coin-flip'],
  ['roadmap', '/roadmap'],
  // The data sources page (D-20), first baselined in D-24 round 2 (18-05).
  ['sources', '/sources'],
  ['contact', '/contact'],
  ['offline', '/offline'],
  ['not-found', '/__no-such-page__'],
] as const;

const WIDTHS = [375, 768, 1440] as const;
const HEIGHT = 900;

/**
 * Fixed ascent positions for the Home motion shots (D-22, 09-RESEARCH
 * Pitfall 3): p = 0 at the top, waypoint 2's block centred (inside its arrival
 * plateau) and the summit centred. The waypoint selector comes from the data,
 * never from a literal slug.
 */
const ASCENT_SHOTS = [
  ['start', null],
  ['waypoint-2', `#waypoint-${buildWaypoints()[1].slug}`],
  ['summit', '#summit'],
] as const;

/**
 * Region page viewport shots (18 D-21; 18-UI-SPEC "Visual Baselines"), 900 px
 * high under reduced motion, never full page: a full-page Zermatt shot would be
 * about 9,000 px and re-baseline with every new photo. Zermatt is shot at the
 * top, the plate, mid sequence and end; Ortler and Saalfelden at the top and
 * the plate.
 *
 * The `plate` position was added on Tim's answer at the 18-14 checkpoint (D-21
 * amended 2026-11-25): the cover fills the top 900 px, so no top shot showed
 * the plate D-21 names. It centres the plate's figure (the sheet and its
 * margin). From 1024 px that figure spans both rows of the facts and plate
 * grid, so the whole block is in frame (710 px: facts, key list, plate,
 * margin); below 1024 px the block is one column and taller than 900 px, so
 * the frame holds the sheet with its pins and the margin, and the key list
 * starts below it. Before the shot it waits for the plate's lazy relief to be
 * loaded and decoded (settle already waits for its hero contours).
 *
 * D-22: these shots are the rewrite of the retired `photos-grid` and
 * `photos-carousel` route entries (their `/photos` view URLs now redirect to
 * the Zermatt region page): the grid's successor is the Zermatt sequence
 * shot `region/zermatt-mid-<w>`, the carousel's the single-photo head
 * `region/zermatt-top-<w>`. Both entries and their six PNGs were removed in
 * 18-28.
 *
 * Positions come from the data, never from a literal slug: the mid shot
 * centres the figure at index floor((N - 1) / 2) of regionPhotoViews('zermatt'),
 * and the end shot centres #next-region. From 768 px each shot waits for the
 * altimeter rail's positive settle signal, `data-rail-current` (18-12): 1 at
 * the top and the plate, index + 1 mid sequence, N at the end (every figure is
 * above the centre line there). Below 768 px the rail is hidden.
 *
 * A region with a drone loop (regionLoop, 19-07) shows the loop's poster, the
 * flight title and the Play button in its header, because these shots run under
 * reduced motion. The button appears only after hydration, so every shot of
 * such a region waits for it at every width.
 *
 * TOP_800 shoots every region's top once more at 1440 x 800 (22-02; VIDEO-04,
 * 22 D-23). The shots above are 900 px high, so none of them can show what
 * VIDEO-04 is about: on a low window the header picture and its caption row with
 * the loop's button are complete on the first screen. A list of its own, because
 * REGION_SHOTS runs at three widths and one height.
 *
 * The contact sheet (22-08; REGION-09, 22 D-23) is Zermatt at `?layout=grid`, the one
 * region with enough photos, at the three widths and 900 px. The top edge of the
 * photograph band stands at the nav's lower edge, so a shot starts with the heading row
 * and the switch. A loop of its own: the sheet has no altimeter rail, for which the
 * REGION_SHOTS loop waits from 768 px.
 */
type RegionShot = {
  id: string;
  pos: 'top' | 'plate' | 'mid' | 'end';
  /** The element to centre, or null for the top of the page. */
  selector: string | null;
  /** The rail's expected 1-based current figure, read from 768 px. */
  railCurrent: number;
};

const zermattViews = regionPhotoViews('zermatt');
const zermattMid = Math.floor((zermattViews.length - 1) / 2);

/** The plate's figure: the sheet and its margin (PlateSheet). */
const PLATE_FIGURE = 'figure:has(> [data-plate-sheet])';

const REGION_SHOTS: readonly RegionShot[] = [
  { id: 'zermatt', pos: 'top', selector: null, railCurrent: 1 },
  { id: 'zermatt', pos: 'plate', selector: PLATE_FIGURE, railCurrent: 1 },
  {
    id: 'zermatt',
    pos: 'mid',
    selector: `#photo-${zermattViews[zermattMid].slug}`,
    railCurrent: zermattMid + 1,
  },
  { id: 'zermatt', pos: 'end', selector: '#next-region', railCurrent: zermattViews.length },
  { id: 'ortler', pos: 'top', selector: null, railCurrent: 1 },
  { id: 'ortler', pos: 'plate', selector: PLATE_FIGURE, railCurrent: 1 },
  { id: 'saalfelden', pos: 'top', selector: null, railCurrent: 1 },
  { id: 'saalfelden', pos: 'plate', selector: PLATE_FIGURE, railCurrent: 1 },
];

/** The region tops on a low laptop window (see the comment above RegionShot). */
const TOP_800 = { ids: ['zermatt', 'ortler', 'saalfelden'], width: 1440, height: 800 } as const;

/** The photograph band of a region page: the heading row and the photos (RegionSequence). */
const PHOTO_BAND = 'section[data-region-sequence]';

/** The width from which the region rail renders (md). */
const RAIL_MIN_WIDTH = 768;

// Hides every <canvas> (WebGL / random). Never use `mask:` for these.
// Resolved from this file, so the run does not depend on the cwd.
const stylePath = path.join(__dirname, 'hide-canvas.css');

/**
 * Brings a page to a deterministic state before a screenshot:
 * fonts loaded, every once:true whileInView animation fired and every
 * rendered lazy image loaded (by scrolling the full height), back at the top,
 * and no finite time-based animation still running.
 *
 * Scroll-driven animations (Motion's useScroll runs on a ViewTimeline) are
 * ignored: their play state stays 'running' at any scroll position, so waiting
 * on them would never return.
 */
async function settle(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(async () => {
    const step = window.innerHeight / 2;
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 60));
    }
    window.scrollTo(0, 0);
  });
  // An image with no layout box (inside a display: none wrapper, such as the
  // map's hover previews) cannot be in the shot, and a lazy one is never
  // fetched, so its `complete` stays false: only rendered images are awaited.
  await page.waitForFunction(() =>
    Array.from(document.images).every((img) => img.complete || img.getClientRects().length === 0)
  );
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .filter((a) => a.timeline === document.timeline)
      .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
      .every((a) => a.playState !== 'running')
  );
  // The footer's contour band is a CSS mask image, which does not hold up the
  // load event: wait for the hashed strip SVG, then two frames for the paint,
  // so a baseline can never capture an empty band (08-UI-SPEC "Mask image timing").
  await page.waitForFunction(() =>
    performance
      .getEntriesByType('resource')
      .some((entry) => /\/terrain\/contours-strip\.[0-9a-f]{10}\.svg$/.test(entry.name))
  );
  // Home's poster draws its contour lines from the hashed hero SVG, which does
  // not hold up the load event either: wait for it wherever the poster renders,
  // so a baseline can never show an empty contour layer (09-RESEARCH Pitfall 3).
  // The v2.0 /photos map sheet ([data-map-mark]) that shared this wait was
  // retired in 18-27 (D-27).
  await page.waitForFunction(
    () =>
      !document.querySelector('[data-ascent-stage]') ||
      performance
        .getEntriesByType('resource')
        .some((entry) => /\/terrain\/contours-hero\.[0-9a-f]{10}\.svg$/.test(entry.name))
  );
  // A region page's plate masks its own hero contours, which can carry the
  // plate's prefix (ortler-contours-hero.<hash>.svg); the wait above matches only
  // the unprefixed name. Wait for the URL the plate itself names, so the shot can
  // never show an empty contour layer on the plate (18-09, 18-14).
  await page.waitForFunction(() => {
    const sheet = document.querySelector('[data-plate-sheet]');
    if (!sheet) return true;
    const masked = sheet.querySelector<HTMLElement>('[style*="contours-hero"]');
    const mask = masked?.style.maskImage || masked?.style.getPropertyValue('-webkit-mask-image');
    const url = mask?.match(/url\("?([^")]+)"?\)/)?.[1];
    if (!url) return false;
    const pattern = /\/terrain\/(?:[a-z]+-)?contours-hero\.[0-9a-f]{10}\.svg$/;
    return performance
      .getEntriesByType('resource')
      .some((entry) => pattern.test(entry.name) && entry.name.endsWith(url));
  });
  // The /photos overview sheet (18-23) draws its 1,000 m contours as a CSS mask
  // of its own hashed SVG (overview-contours-alps.<hash>.svg), which holds up
  // neither the load event nor document.images: wait for it wherever the sheet
  // renders, so an overview shot can never capture an empty contour layer.
  await page.waitForFunction(
    () =>
      !document.querySelector('[data-overview-sheet]') ||
      performance
        .getEntriesByType('resource')
        .some((entry) =>
          /\/terrain\/overview-contours-[a-z0-9-]+\.[0-9a-f]{10}\.svg$/.test(entry.name)
        )
  );
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  );
}

/**
 * Freezes every time-based animation the way `animations: 'disabled'` does
 * (finite ones finished, infinite ones cancelled to their initial state) but
 * leaves scroll-driven animations alone, so they render the state of the
 * current scroll position. Playwright's own 'disabled' mode would cancel them,
 * because their end time is a percentage rather than a finite number of ms.
 */
async function freezeTimeAnimations(page: Page) {
  await page.evaluate(() => {
    for (const a of document.getAnimations()) {
      if (a.timeline !== document.timeline) continue;
      try {
        if (a.effect?.getComputedTiming().iterations === Infinity) a.cancel();
        else a.finish();
      } catch {
        a.cancel();
      }
    }
  });
}

// Copy mode in every shot (18-RESEARCH Pitfall 7): with no Web Share the Share
// button reads "Copy link" in every engine and build, whatever the runner ships.
// The server and hydration render copy mode anyway, so no earlier shot changes.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    delete (Navigator.prototype as Partial<Navigator>).share;
    delete (Navigator.prototype as Partial<Navigator>).canShare;
  });
});

for (const [name, route] of ROUTES) {
  for (const w of WIDTHS) {
    test(`${name} @${w} reduced`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.setViewportSize({ width: w, height: HEIGHT });
      await page.goto(route);
      if (name === 'box') {
        // 14 D-06: under reduced motion the client opens the terminal's
        // transcript once after hydration, so the full-page shot waits for it
        // (before settle, whose scroll pass then covers the taller page).
        // Declared re-baseline (14-06): box/{375,768,1440}-reduced, for the
        // step buttons in the command bar (14-05) and the open transcript,
        // produced in 14-08 and committed by Tim.
        await expect(page.locator('details[data-transcript]')).toHaveAttribute('open', '');
      }
      await settle(page);
      await expect(page).toHaveScreenshot([name, `${w}-reduced.png`], {
        fullPage: true,
        stylePath,
      });
    });
  }
}

// Motion ON: exercises the ascent's scroll-driven paths (progress spring, live
// rail, poster pins) that reduced-motion shots cannot see. Viewport only.
// WebGL is switched off so Home takes the static poster path every time: with
// SwiftShader the canvas would load at idle and swap the poster pins for HTML
// 3D pins on a timing no baseline can pin (09-RESEARCH Pitfall 3). Canvases
// stay hidden through hide-canvas.css either way; the 3D path is covered by
// the SwiftShader checks in e2e/home-canvas.spec.ts, not by baselines.
// `animations: 'allow'` plus freezeTimeAnimations keeps the scroll-driven
// state in the shot while every time-based animation is still frozen.
for (const w of WIDTHS) {
  for (const [shot, selector] of ASCENT_SHOTS) {
    test(`home ascent ${shot} @${w}`, async ({ page }) => {
      await disableWebGL(page);
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.setViewportSize({ width: w, height: HEIGHT });
      await page.goto('/');
      await settle(page);
      // A jump of more than one leg snaps the spring, so two frames suffice.
      if (selector === null) {
        await page.evaluate(() => window.scrollTo(0, 0));
        await nextFrames(page);
      } else {
        await scrollBlockToCentre(page, selector);
      }
      await freezeTimeAnimations(page);
      // The 1440 waypoint-2 and summit shots alone tolerate differing pixels. The
      // poster's triangle mark sits at the same place in both, and it renders in two
      // stable states: waypoint-2 in runs 42105785881 (PR #103, visual-dark), 42127714611
      // (a50956e, visual-light) and 42149842086 (8270572, visual-light), summit in runs
      // 42252166424 (PR #103, visual-light) and 42252840837 (PR #126, visual-dark). Each
      // reported exactly 2 pixels on the mark's slanted edge, about x 137-141, y 710-717.
      // So the limit of 3 is the observed 2 plus a margin of 1. The 1440 start shot does
      // not show the mark there, and no other shot gets a tolerance. The per-call option
      // merges over SCREENSHOT, so its threshold stays in force.
      await expect(page).toHaveScreenshot(['home', `${w}-ascent-${shot}.png`], {
        stylePath,
        animations: 'allow',
        ...(w === 1440 && (shot === 'waypoint-2' || shot === 'summit') ? { maxDiffPixels: 3 } : {}),
      });
    });
  }
}

// Region page viewport shots (D-21; see REGION_SHOTS). Titled like the route
// loop ('<name> @<width> reduced'), named region/<id>-<pos>-<width>.
for (const { id, pos, selector, railCurrent } of REGION_SHOTS) {
  for (const w of WIDTHS) {
    test(`region ${id}-${pos} @${w} reduced`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.setViewportSize({ width: w, height: HEIGHT });
      await page.goto(regionHref(id));
      await settle(page);
      if (selector === null) {
        await page.evaluate(() => window.scrollTo(0, 0));
        await nextFrames(page);
      } else {
        await scrollBlockToCentre(page, selector);
      }
      if (pos === 'plate') {
        // The relief is lazy (the cover is the LCP image): a positive signal that
        // it has loaded and decoded, so the sheet never shows bare bg-surface.
        const relief = page.locator('[data-plate-sheet] img');
        await expect
          .poll(() => relief.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0))
          .toBe(true);
        await relief.evaluate((img: HTMLImageElement) => img.decode());
      }
      if (w >= RAIL_MIN_WIDTH) {
        await expect(page.locator('[data-region-rail]')).toHaveAttribute(
          'data-rail-current',
          String(railCurrent)
        );
      }
      if (regionLoop(id)) {
        // The control slot is empty until hydration: without this wait a shot
        // could hold the moment before the button.
        await expect(page.locator('[data-header-control] button')).toBeVisible();
      }
      await nextFrames(page);
      await expect(page).toHaveScreenshot(['region', `${id}-${pos}-${w}.png`], { stylePath });
    });
  }
}

// The region tops at 1440 x 800 (VIDEO-04, 22 D-23; see TOP_800): the picture or the
// loop's poster, its caption row and the loop's button, whole on the first screen.
// New in 22-02; the three PNGs come from a visual-baselines.yml run and Tim commits them.
for (const id of TOP_800.ids) {
  const { width, height } = TOP_800;
  test(`region ${id}-top @${width}x${height} reduced`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width, height });
    await page.goto(regionHref(id));
    await settle(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    await nextFrames(page);
    await expect(page.locator('[data-region-rail]')).toHaveAttribute('data-rail-current', '1');
    if (regionLoop(id)) {
      // The control slot is empty until hydration, as in the loop above.
      await expect(page.locator('[data-header-control] button')).toBeVisible();
    }
    await nextFrames(page);
    await expect(page).toHaveScreenshot(['region', `${id}-top-${width}x${height}.png`], {
      stylePath,
    });
  });
}

// Zermatt's contact sheet (REGION-09, 22 D-23; see the comment above RegionShot): the switch
// and seven uncropped tiles with their captions. New in 22-08; the three PNGs come from a
// visual-baselines.yml run and Tim commits them.
for (const w of WIDTHS) {
  test(`region zermatt-sheet @${w} reduced`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: w, height: HEIGHT });
    await page.goto(`${regionHref('zermatt')}?layout=grid`);
    await settle(page);
    const tiles = page.locator('li[data-sheet-tile]');
    await expect(tiles).toHaveCount(zermattViews.length);
    // The band's top edge to the lower edge of the sticky nav, measured from both.
    const offsetFromNav = () =>
      page.locator(PHOTO_BAND).evaluate((band) => {
        const probe = document.createElement('div');
        probe.style.cssText = 'position:absolute;visibility:hidden;height:var(--nav-h)';
        document.body.appendChild(probe);
        const navH = probe.getBoundingClientRect().height;
        probe.remove();
        return band.getBoundingClientRect().top - navH;
      });
    const distance = await offsetFromNav();
    await page.evaluate((top) => window.scrollBy({ top, behavior: 'instant' }), distance);
    await nextFrames(page);
    expect(Math.abs(await offsetFromNav()), "the band starts at the nav's edge").toBeLessThan(1);
    // Lazy images decode on their own time: every tile is ready before the shot.
    await tiles.locator('img').evaluateAll(async (imgs: HTMLImageElement[]) => {
      await Promise.all(imgs.map((img) => img.decode()));
    });
    await nextFrames(page);
    await expect(page).toHaveScreenshot(['region', `zermatt-sheet-${w}.png`], { stylePath });
  });
}

// The lightbox (LBOX-01): a viewport shot, not full page, since the dialog
// covers the viewport and the page behind it is inert. Opened by a click on the
// Matterhorn-from-Zermatt figure in the Zermatt sequence (18-14; the photo the
// grid's first tile opened until then, so the PNGs stay byte-identical), so the
// intercepted route renders exactly as a visitor sees it; reduced motion keeps
// the open instant.
for (const w of WIDTHS) {
  test(`lightbox @${w}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: w, height: HEIGHT });
    await page.goto(regionHref('zermatt'));
    await settle(page);
    const tile = page.locator(`[data-photo-id="${SLUGS.matterhornFromZermatt}"]`);
    // A click before hydration is a document navigation (no dialog).
    await expect
      .poll(
        () => tile.evaluate((el) => Object.keys(el).some((k) => k.startsWith('__reactProps'))),
        {
          timeout: 15000,
        }
      )
      .toBe(true);
    await tile.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible({ timeout: 20000 });
    await expect
      .poll(() =>
        dialog
          .locator('img')
          .evaluateAll((imgs: HTMLImageElement[]) =>
            imgs.every((img) => img.complete && img.naturalWidth > 0)
          )
      )
      .toBe(true);
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    );
    await expect(page).toHaveScreenshot(['lightbox', `${w}.png`], { stylePath });
  });
}

// The mobile menu open at 375 on /projects with keyboard focus on the current row
// ('Engineering', aria-current="page"): SHELL-08's inset ring meeting the accent bar
// (14-UI-SPEC "Visual Baselines", P5). A new set: no menu set existed before, so the
// PNG comes only from the 14-08 visual-baselines.yml dispatch and Tim commits it.
// Review the 1.21:1 focus-versus-accent pair in that PNG: the ring and the bar must
// abut, never overlap. Never run --update-snapshots locally. A viewport shot: the
// panel is absolutely positioned under the sticky header.
test('menu @375 current row focused', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 375, height: HEIGHT });
  await page.goto('/projects');
  await settle(page);
  const button = page.getByRole('button', { name: 'Menu' });
  // Enter before hydration does nothing: wait for React's props on the button.
  await expect
    .poll(
      () => button.evaluate((el) => Object.keys(el).some((k) => k.startsWith('__reactProps'))),
      {
        timeout: 15000,
      }
    )
    .toBe(true);
  // A keyboard activation, so :focus-visible draws the ring on the row Tabbed to.
  await button.focus();
  await page.keyboard.press('Enter');
  const panel = page.locator('#site-menu');
  await expect(panel).toBeVisible();
  const current = panel.getByRole('link', { name: 'Engineering', exact: true });
  for (let i = 0; i < 6; i++) {
    if (await current.evaluate((el) => el === document.activeElement)) break;
    await page.keyboard.press('Tab');
  }
  await expect(current).toBeFocused();
  await expect(current).toHaveAttribute('aria-current', 'page');
  await panel.evaluate((el) =>
    Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => undefined)))
  );
  await expect(page).toHaveScreenshot(['menu', '375-current-focus.png'], { stylePath });
});
