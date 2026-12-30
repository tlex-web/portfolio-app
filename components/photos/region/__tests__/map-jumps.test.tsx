/**
 * Every badge and key row of the big map leads to a photo, also when a filter hides
 * that photo (D-14; 22 WR-02). A filter leaves tiles out, and with them their jump
 * targets, so the link of a hidden photo first clears the filters. The rule alone is in
 * lib/__tests__/region-layout.test.ts.
 *
 * No live region has a filter (D-20), so the first rows put the map beside the nine
 * made-up photos of e2e/helpers/region-injection.ts. The last rows render the real page:
 * its map has to follow the state that its photographs show.
 */
import { cleanup, render } from '@testing-library/react';
import { injectedProps } from '../../../../e2e/helpers/region-injection';
import RegionPage from '@/app/(site)/photos/regions/[region]/page';
import PlateKey from '@/components/photos/region/PlateKey';
import PlateSheet from '@/components/photos/region/PlateSheet';
import { RegionPhotographs } from '@/components/photos/region/RegionSequence';
import { photoJumpHref, type RegionLayoutView } from '@/lib/photos/region-layout';
import * as regionModel from '@/lib/regions';
import { sheetMargin } from '@/lib/sheet-margin';

/** Set by a row: what the page is told instead of the region's own state. */
let mockState: ((real: RegionLayoutView) => RegionLayoutView) | null = null;
jest.mock('@/lib/regions', () => {
  const actual = jest.requireActual<typeof regionModel>('@/lib/regions');
  return {
    ...actual,
    regionLayoutState: (...args: Parameters<typeof actual.regionLayoutState>) => {
      const real = actual.regionLayoutState(...args);
      return mockState ? mockState(real) : real;
    },
  };
});

afterEach(() => {
  mockState = null;
});

const BASE = '/photos/regions/zermatt';
const SHEET = `${BASE}?layout=grid`;

/** The map's links by photo, the badge's and the key row's. */
function mapLinks(root: Element) {
  const links = [...root.querySelectorAll<HTMLAnchorElement>('[data-plate-badge], [data-key-row]')];
  return links.map((a) => ({
    slug: a.dataset.plateBadge ?? a.dataset.keyRow!,
    href: a.getAttribute('href')!,
  }));
}

/** The map and the photographs of the nine made-up photos at a URL, as the page puts them together. */
function at(url: string) {
  cleanup();
  const props = injectedProps(url);
  const jumpHref = (slug: string) => photoJumpHref(props.state, slug);
  const { plate } = regionModel.regionById('zermatt')!;
  return render(
    <>
      <PlateSheet sheet={props.plate} margin={sheetMargin(plate)} jumpHref={jumpHref} />
      <PlateKey
        pins={props.plate.pins.map((pin) => ({ ...pin, title: pin.slug, altitudeLabel: '' }))}
        jumpHref={jumpHref}
      />
      <RegionPhotographs {...props} />
    </>
  ).container;
}

describe('the map beside a filtered contact sheet', () => {
  it.each([
    ['the sequence', BASE, 0],
    ['the whole sheet', SHEET, 0],
    ['one year', `${SHEET}&year=2021`, 5],
    ['a year and a season', `${SHEET}&year=2021&season=autumn`, 7],
    ['filters that leave nothing', `${SHEET}&year=2019&season=summer`, 9],
  ])('%s: every link leads to a photo', (_, url, hidden) => {
    const page = at(url);
    const links = mapLinks(page);
    expect(links).toHaveLength(18);

    const away = links.filter(({ href }) => !href.startsWith('#'));
    expect(away).toHaveLength(hidden * 2);
    for (const { slug, href } of links) {
      expect(href.endsWith(`#photo-${slug}`)).toBe(true);
      if (href.startsWith('#')) expect(page.querySelector(`li${href}`)).not.toBeNull();
    }

    // The others lead to the sheet without filters, where each has its tile.
    expect(new Set(away.map(({ href }) => href.split('#')[0]))).toEqual(
      new Set(hidden ? [SHEET] : [])
    );
    const cleared = at(SHEET);
    for (const { slug } of away) {
      expect(cleared.querySelector(`li[data-sheet-tile]#photo-${slug}`)).not.toBeNull();
    }
  });
});

describe('the region page', () => {
  const renderPage = async (searchParams: Record<string, string>) =>
    render(
      await RegionPage({
        params: Promise.resolve({ region: 'zermatt' }),
        searchParams: Promise.resolve(searchParams),
      })
    ).container;

  it.each([
    ['the sequence', {}],
    ['the contact sheet', { layout: 'grid' }],
    ['a year that Zermatt cannot filter by', { layout: 'grid', year: '2021' }],
  ])('links every photo of the live map to its place on the page in %s', async (_, params) => {
    const page = await renderPage(params);
    const links = mapLinks(page);
    expect(links).toHaveLength(14);
    for (const { slug, href } of links) {
      expect(href).toBe(`#photo-${slug}`);
      expect(page.querySelector(`li${href}`)).not.toBeNull();
    }
  });

  it('gives the map the state of its photographs: a hidden photo is linked through the whole sheet', async () => {
    const hidden = regionModel.regionPhotoViews('zermatt')[2].slug;
    mockState = (real) => ({ ...real, shown: real.shown.filter((slug) => slug !== hidden) });
    const page = await renderPage({ layout: 'grid' });
    expect(page.querySelector(`#photo-${hidden}`)).toBeNull();
    for (const { slug, href } of mapLinks(page)) {
      expect(href).toBe(slug === hidden ? `${SHEET}#photo-${slug}` : `#photo-${slug}`);
    }
  });
});
