import { test, expect, type Page } from '@playwright/test';
import { regionPhotoViews } from '@/lib/regions';
import {
  injectedPhotos,
  replacePhotographSection,
  serveInjectedRegion,
} from './helpers/region-injection';

/**
 * The year and season filters of a contact sheet in a real browser (22-11; PHOTO-09,
 * D-16 to D-20; 22-UI-SPEC Contract 4). A filter needs a region with eight photos and
 * two values worth choosing between. No live region is that large, so the rows of the
 * first describe look at nine photos that do not exist.
 *
 * - Made up: the nine photos, their slugs, titles, years and seasons. The helper
 *   (e2e/helpers/region-injection.ts) renders the page's own component with them.
 * - Real: everything else. The page is Zermatt's own answer from the production server,
 *   with its header, map, nav, response headers and stylesheet; only the photograph
 *   section is replaced in the test browser. A link leads to a real URL, whose answer
 *   gets the section for that URL.
 * - No route shows this in production (D-20), and no flag or build switch exists for it:
 *   a page that nobody may see would still be a page to keep, to hide and to audit.
 *
 * The page's scripts don't load, because React would put the seven real photos back. So
 * a press is a full page load here. That the focus stays on a pressed segment is proven
 * in SheetFilters.test.tsx, and on the live layout switch in photos-region.spec.ts.
 */

const ZERMATT = '/photos/regions/zermatt';
const SHEET = `${ZERMATT}?layout=grid`;

const SLUGS = injectedPhotos().map((photo) => photo.view.slug);

/** The photos on the page, tiles and figures alike, by the slug that each link opens. */
const photoLinks = (page: Page) => page.locator('[data-region-sequence] li [data-photo-id]');

const tiles = (page: Page) => page.locator('[data-region-sequence] li[data-sheet-tile]');

const slugsOf = (page: Page) =>
  photoLinks(page).evaluateAll((links) => links.map((a) => a.getAttribute('data-photo-id')));

test.describe('Tag filters on injected photos (22-11; PHOTO-09, D-16 to D-20)', () => {
  test("nine made-up photos stand inside Zermatt's own page, in its production stylesheet", async ({
    page,
  }) => {
    await serveInjectedRegion(page);
    const response = await page.goto(SHEET);
    expect(response?.status()).toBe(200);
    expect(response?.headers()['content-security-policy']).toContain("script-src 'self' 'nonce-");

    await expect(tiles(page)).toHaveCount(SLUGS.length);
    expect(await slugsOf(page)).toEqual(SLUGS);
    expect(
      await photoLinks(page).evaluateAll((links) => links.map((a) => a.getAttribute('href')))
    ).toEqual(SLUGS.map((slug) => `/photos/${slug}`));

    // Around the section stands the real page: its h1, its map with the real badges, its nav.
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Zermatt, Switzerland');
    const badges = page.locator('[data-plate-badge]');
    expect(
      await badges.evaluateAll((all) => all.map((badge) => badge.getAttribute('data-plate-badge')))
    ).toEqual(
      regionPhotoViews('zermatt')
        .filter((view) => view.uv)
        .map((view) => view.slug)
    );
    await expect(
      page.getByRole('banner').getByRole('link', { name: 'Photographs' }).first()
    ).toHaveAttribute('href', '/photos');

    // The gallery token colours the band, and the page around it has another colour.
    const colours = await page.locator('[data-region-sequence]').evaluate((section) => {
      const probe = document.createElement('div');
      probe.style.backgroundColor = 'var(--gallery-black)';
      document.body.append(probe);
      const token = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return {
        band: getComputedStyle(section).backgroundColor,
        token,
        body: getComputedStyle(document.body).backgroundColor,
      };
    });
    expect(colours.band).toBe(colours.token);
    expect(colours.band).not.toBe(colours.body);
  });

  test('the photograph section is replaced once and literally, or the helper throws', () => {
    const real = '<section class="a" data-region-sequence="">real</section>';
    const other = '<section id="facts">facts</section>';
    // `$&` would print the matched text if the new HTML were a replacement pattern.
    expect(replacePhotographSection(`<main>${other}${real}</main>`, '<p>$& $1</p>')).toBe(
      `<main>${other}<p>$& $1</p></main>`
    );
    expect(() => replacePhotographSection(`<main>${other}</main>`, '<p></p>')).toThrow(
      /0 sections with data-region-sequence/
    );
    expect(() => replacePhotographSection(`<main>${real}${real}</main>`, '<p></p>')).toThrow(
      /2 sections with data-region-sequence/
    );
  });
});
