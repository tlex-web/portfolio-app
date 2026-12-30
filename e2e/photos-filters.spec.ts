import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { site } from '@/data/site';
import { regionIds, regionPhotoViews } from '@/lib/regions';
import { installAuditProbes, readProbes, settle } from './helpers/audit';
import {
  injectedPhotos,
  injectedProps,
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
 *
 * The expected choices, counts and links come from regionLayoutView with the nine photos'
 * tags. One row names the numbers of the table literally, so a wrong rule can't agree with
 * itself. Three states are audited: the full sheet, a filtered one with choices that lead
 * nowhere, and the empty result that only a typed URL reaches.
 *
 * The second describe uses no helper. It opens the live region pages as visitors get them
 * and finds no filter there, whatever the URL says (D-20).
 */

const ZERMATT = '/photos/regions/zermatt';
const SHEET = `${ZERMATT}?layout=grid`;

const SLUGS = injectedPhotos().map((photo) => photo.view.slug);

/** The photos on the page, tiles and figures alike, by the slug that each link opens. */
const photoLinks = (page: Page) => page.locator('[data-region-sequence] li [data-photo-id]');

const tiles = (page: Page) => page.locator('[data-region-sequence] li[data-sheet-tile]');

const figures = (page: Page) => page.locator('[data-region-sequence] li[data-sequence-item]');

const filterRow = (page: Page) => page.locator('[data-sheet-filters]');

type GroupName = 'Year' | 'Season';

const group = (page: Page, name: GroupName) => page.getByRole('group', { name, exact: true });

/** One choice by its label. A choice that leads nowhere is found as well: it has the role of a link. */
const segment = (page: Page, name: GroupName, label: string) =>
  group(page, name).getByRole('link', { name: new RegExp(`^${label} \\d+ photographs?$`) });

const slugsOf = (page: Page) =>
  photoLinks(page).evaluateAll((links) => links.map((a) => a.getAttribute('data-photo-id')));

/** The filter row as the page shows it: per group its choices with text, state and target. */
const shownFilters = (page: Page) =>
  filterRow(page).evaluate((row) =>
    [...row.querySelectorAll('[role="group"]')].map((track) => ({
      group: document.getElementById(track.getAttribute('aria-labelledby') ?? '')?.textContent,
      segments: [...track.children].map((el) => ({
        text: el.textContent?.replace(/\s+/g, ' '),
        current: el.getAttribute('aria-current') === 'true',
        disabled: el.getAttribute('aria-disabled') === 'true',
        href: el.getAttribute('href'),
      })),
    }))
  );

/** The page at `path` shows exactly the state that regionLayoutView gives for it. */
async function expectSheet(page: Page, path: string) {
  await expect(page).toHaveURL(`${new URL(page.url()).origin}${path}`);
  const { filters, shown, total } = injectedProps(path).state;
  expect(filters.map((filter) => filter.label)).toEqual(['Year', 'Season']);

  await expect(filterRow(page)).toHaveCount(1);
  expect(await shownFilters(page)).toEqual(
    filters.map(({ label, segments }) => ({
      group: label,
      segments: segments.map(({ label: text, count, current, disabled, href }) => ({
        text: `${text} ${count} photograph${count === 1 ? '' : 's'}`,
        current,
        disabled,
        href: disabled ? null : href,
      })),
    }))
  );
  for (const name of ['Year', 'Season'] as const) {
    await expect(group(page, name).locator('[aria-current="true"]')).toHaveCount(1);
  }

  expect(await slugsOf(page)).toEqual(shown);
  await expect(page.locator('[data-count-text]')).toHaveText(
    `${shown.length === total ? '' : `${shown.length} of `}${total} photographs, lowest first`
  );
}

/** How far the page reaches past its window; negative by the width kept free for a scrollbar. */
const sidewaysScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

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

  test('both groups list All first, then every value with its count (the table of 22-10, literally)', async ({
    page,
  }) => {
    await serveInjectedRegion(page);
    await page.goto(SHEET);
    for (const [name, choices] of [
      [
        'Year',
        ['All 9 photographs', '2019 3 photographs', '2021 4 photographs', '2024 2 photographs'],
      ],
      [
        'Season',
        [
          'All 9 photographs',
          'Summer 3 photographs',
          'Autumn 4 photographs',
          'Winter 1 photograph',
        ],
      ],
    ] as const) {
      const links = group(page, name).getByRole('link');
      await expect(links).toHaveCount(choices.length);
      for (const [i, choice] of choices.entries()) {
        await expect(links.nth(i)).toHaveAccessibleName(choice);
        await expect(links.nth(i)).toBeVisible();
      }
    }
    await expectSheet(page, SHEET);
  });

  test('each choice loads its URL with layout, year and season in this order, and All leaves its parameter out', async ({
    page,
  }) => {
    await serveInjectedRegion(page);
    await page.goto(SHEET);
    await expectSheet(page, SHEET);
    for (const [name, label, path] of [
      ['Year', '2021', `${SHEET}&year=2021`],
      ['Season', 'Autumn', `${SHEET}&year=2021&season=autumn`],
      ['Year', 'All', `${SHEET}&season=autumn`],
      ['Season', 'All', SHEET],
    ] as const) {
      await segment(page, name, label).press('Enter');
      await page.waitForURL(`**${path}`);
      await expect(segment(page, name, label)).toHaveAttribute('aria-current', 'true');
      await expectSheet(page, path);
    }
  });

  // In 2019 Summer and Winter lead nowhere, so one gap lies inside a group and one at its end.
  for (const [what, path, gaps] of [
    ['every choice', SHEET, []],
    ['the choices that show something', `${SHEET}&year=2019`, ['Summer', 'Winter']],
  ] as const) {
    // @needs-tab-to-links: WebKit off Linux skips links on Tab (Safari's default).
    test(`Tab goes from the skip link through ${what} of Year, then of Season, to the first tile @needs-tab-to-links`, async ({
      page,
    }) => {
      await serveInjectedRegion(page);
      await page.goto(path);
      await expectSheet(page, path);
      const { filters } = injectedProps(path).state;
      const all = filters.flatMap(({ label, segments }) =>
        segments.map((choice) => ({ name: label as GroupName, ...choice }))
      );
      expect(all.filter((choice) => choice.disabled).map((choice) => choice.label)).toEqual(gaps);

      await page.getByRole('link', { name: 'Skip to next region', exact: true }).focus();
      for (const { name, label } of all.filter((choice) => !choice.disabled)) {
        await page.keyboard.press('Tab');
        await expect(segment(page, name, label), `${name}: ${label}`).toBeFocused();
      }
      await page.keyboard.press('Tab');
      await expect(photoLinks(page).first()).toBeFocused();
    });
  }

  const EMPTY = `${SHEET}&year=2019&season=summer`;

  test('two filters that never meet say so, and Show all photographs brings the nine back', async ({
    page,
  }) => {
    await serveInjectedRegion(page);
    await page.goto(EMPTY);
    await expectSheet(page, EMPTY);
    await expect(photoLinks(page)).toHaveCount(0);
    await expect(segment(page, 'Year', '2019')).toHaveAttribute('aria-current', 'true');
    await expect(segment(page, 'Season', 'Summer')).toHaveAttribute('aria-current', 'true');
    await expect(
      page.getByRole('heading', { level: 3, name: 'No photographs match', exact: true })
    ).toBeVisible();
    await expect(
      page.getByText(
        'Nothing matches 2019 and Summer. Pick another filter, or show every photograph.'
      )
    ).toBeVisible();

    await page.getByRole('link', { name: 'Show all photographs', exact: true }).press('Enter');
    await page.waitForURL(`**${SHEET}`);
    await expect(tiles(page)).toHaveCount(SLUGS.length);
    await expectSheet(page, SHEET);
  });

  test('a filter without the contact sheet is ignored: all nine figures, and no filter row (D-18)', async ({
    page,
  }) => {
    await serveInjectedRegion(page);
    await page.goto(`${ZERMATT}?year=2021`);
    await expect(figures(page)).toHaveCount(SLUGS.length);
    expect(await slugsOf(page)).toEqual(SLUGS);
    await expect(tiles(page)).toHaveCount(0);
    await expect(filterRow(page)).toHaveCount(0);
    for (const name of ['Year', 'Season'] as const) await expect(group(page, name)).toHaveCount(0);
  });

  for (const width of [320, 375]) {
    test(`at ${width} px the groups stand under each other, their choices wrap, and none is cut off or hidden`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 812 });
      await serveInjectedRegion(page);
      await page.goto(SHEET);
      await page.evaluate(() => document.fonts.ready);
      expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);

      const boxes = await filterRow(page).evaluate((row) => {
        const rect = (el: Element) => {
          const { left, top, right, bottom } = el.getBoundingClientRect();
          return { left, top, right, bottom };
        };
        return {
          window: document.documentElement.clientWidth,
          column: rect(row),
          groups: [...row.querySelectorAll('[role="group"]')].map((track) => ({
            whole: rect(track.parentElement!),
            track: rect(track),
            segments: [...track.children].map((el) => ({
              text: el.textContent!,
              hidden: el.scrollWidth - el.clientWidth,
              ...rect(el),
            })),
          })),
        };
      });

      const [year, season] = boxes.groups;
      expect(season.whole.top).toBeGreaterThanOrEqual(year.whole.bottom);
      expect(season.whole.left).toBe(year.whole.left);
      for (const { track, segments } of boxes.groups) {
        expect(segments).toHaveLength(4);
        // Not only inside the window: the free scrollbar strip would hide a few pixels too many.
        expect(track.left).toBeGreaterThanOrEqual(boxes.column.left);
        expect(track.right).toBeLessThanOrEqual(boxes.column.right);
        expect(new Set(segments.map((box) => box.top)).size, 'lines').toBeGreaterThan(1);
        for (const box of segments) {
          expect(box.left, `${box.text}: left`).toBeGreaterThanOrEqual(Math.max(0, track.left));
          expect(box.right, `${box.text}: right`).toBeLessThanOrEqual(
            Math.min(boxes.window, track.right)
          );
          expect(box.bottom, `${box.text}: bottom`).toBeLessThanOrEqual(track.bottom);
          expect(box.bottom - box.top, `${box.text}: height`).toBeGreaterThanOrEqual(44);
          // One pixel, because an engine may round the two widths apart.
          expect(box.hidden, `${box.text}: text wider than its box`).toBeLessThanOrEqual(1);
        }
      }
    });
  }

  for (const [what, path, disabled] of [
    ['the full sheet', SHEET, 0],
    ['a filtered sheet with choices that lead nowhere', `${SHEET}&year=2019`, 2],
    ['the empty result', EMPTY, 1],
  ] as const) {
    for (const width of [1440, 375]) {
      test(`axe finds no WCAG A or AA violations on ${what} at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await serveInjectedRegion(page);
        await page.goto(path);
        await expectSheet(page, path);
        await expect(filterRow(page).locator('[aria-disabled="true"]')).toHaveCount(disabled);
        await page.evaluate(() => document.fonts.ready);
        const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
        expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
      });
    }
  }
});

/**
 * A red row here means that a region has crossed Tim's rule (D-16): it has eight photos or
 * more, and two years or two seasons with two photos each. That is good news and not a
 * defect, but nobody has seen the filters on a live page yet. Before the photo goes out
 * they need a look on that page, a baseline picture of it and a new line in the UI-SPEC;
 * then this describe is rewritten for the regions that are left.
 */
test.describe('Live region pages show no filter (22-11; D-20)', () => {
  async function expectNoFilter(page: Page) {
    await expect(filterRow(page)).toHaveCount(0);
    for (const name of ['Year', 'Season'] as const) await expect(group(page, name)).toHaveCount(0);
  }

  for (const id of regionIds) {
    for (const query of ['', '?layout=grid']) {
      test(`/photos/regions/${id}${query} has no filter row`, async ({ page }) => {
        const response = await page.goto(`/photos/regions/${id}${query}`);
        expect(response?.status()).toBe(200);
        await expect(photoLinks(page)).toHaveCount(regionPhotoViews(id).length);
        await expectNoFilter(page);
      });
    }
  }

  const live = regionPhotoViews('zermatt');

  /** Zermatt's whole contact sheet, with nothing filtered and the plain page as its canonical URL. */
  async function expectWholeSheet(page: Page) {
    await expect(tiles(page)).toHaveCount(live.length);
    expect(await slugsOf(page)).toEqual(live.map((view) => view.slug));
    await expect(page.locator('[data-count-text]')).toHaveText(
      `${live.length} photographs, lowest first`
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `${site.url}${ZERMATT}`
    );
    await expectNoFilter(page);
  }

  test('Zermatt with a year and a season in the URL shows its whole contact sheet', async ({
    page,
  }) => {
    const response = await page.goto(`${SHEET}&year=2021&season=autumn`);
    expect(response?.status()).toBe(200);
    await expectWholeSheet(page);
  });

  test('an image element with an error handler as the year is not run and not printed (T-22-31)', async ({
    page,
  }) => {
    const crafted = '<img src=x onerror="window.__yearRan = true">';
    await installAuditProbes(page);
    const response = await page.goto(`${SHEET}&year=${encodeURIComponent(crafted)}`);
    expect(response?.status()).toBe(200);
    const html = (await response?.text()) ?? '';
    // Two yes-or-no checks, so a red row does not print the whole document.
    expect(html.includes('data-region-sequence=""'), 'the document was read').toBe(true);
    expect(html.includes('<img src=x'), 'the value stands in the HTML as markup').toBe(false);
    await settle(page);

    await expectWholeSheet(page);
    expect(await page.evaluate(() => '__yearRan' in window)).toBe(false);
    // A handler that the policy stopped would show up here.
    expect((await readProbes(page)).csp).toEqual([]);
    await expect(page.locator('img[src="x"]')).toHaveCount(0);
    const main = page.getByRole('main');
    expect(await main.innerText()).not.toContain('onerror');
    // Neither does a link carry it on.
    expect(
      await main
        .getByRole('link')
        .evaluateAll((links) =>
          links.map((a) => a.getAttribute('href')).filter((href) => href?.includes('year='))
        )
    ).toEqual([]);
  });
});
