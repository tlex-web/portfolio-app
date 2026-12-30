/**
 * The year and season filters of a contact sheet (22-10; PHOTO-09, D-16 to D-18,
 * D-20; 22-UI-SPEC Contract 4). No live region is large enough to show them, so
 * the rows render nine made-up photos (e2e/helpers/region-injection.ts) with the
 * query of a URL, the same way the page would. The rule and the parsing alone are
 * in lib/__tests__/region-layout.test.ts; keyboard, axe and wrapping need a browser.
 */
import { render, within } from '@testing-library/react';
import { injectedPhotos, injectedProps } from '../../../../e2e/helpers/region-injection';
import RegionSequence, { RegionPhotographs } from '../RegionSequence';

const BASE = '/photos/regions/zermatt';
const SHEET = `${BASE}?layout=grid`;

const at = (url: string) => render(<RegionPhotographs {...injectedProps(url)} />).container;

const tiles = (root: Element) => [...root.querySelectorAll('li[data-sheet-tile]')];

/** The numbers printed under the tiles, which are the ones on the big map. */
const tileNumbers = (root: Element) =>
  tiles(root).map((li) => li.querySelector('[data-tile-caption] > span')?.textContent);

const countText = (root: Element) => root.querySelector('[data-count-text]')?.textContent;

const group = (root: Element, name: string) =>
  within(root as HTMLElement).getByRole('group', { name });

/** A segment as it reads on screen: label and count, without the ending for screen readers. */
const shownText = (segment: Element) =>
  segment.textContent?.replace(segment.querySelector('.sr-only')?.textContent ?? '', '');

const segments = (root: Element, name: string) =>
  within(group(root, name)).getAllByRole('link').map(shownText);

const current = (root: Element, name: string) =>
  [...group(root, name).querySelectorAll('[aria-current="true"]')].map(shownText);

describe('the nine made-up photos', () => {
  it('climb, and have the years and seasons that the rows below count', () => {
    const photos = injectedPhotos();
    const heights = photos.map((p) => p.view.altitudeM);
    expect(heights).toEqual([...heights].sort((a, b) => a - b));
    expect(new Set(photos.map((p) => p.view.slug)).size).toBe(9);
    expect(photos.map((p) => `${p.tags.year} ${p.tags.season}`).sort()).toEqual([
      '2019 autumn',
      '2019 autumn',
      '2019 null',
      '2021 autumn',
      '2021 autumn',
      '2021 summer',
      '2021 winter',
      '2024 summer',
      '2024 summer',
    ]);
  });
});

describe('the filter row (Contract 4 "Layout")', () => {
  it('stands above the nine tiles: Year, then Season, each with All first and every value counted', () => {
    const page = at(SHEET);
    const groups = within(page)
      .getAllByRole('group')
      .map((el) => el.getAttribute('aria-labelledby'))
      .filter((id) => id !== null)
      .map((id) => document.getElementById(id)?.textContent);
    expect(groups).toEqual(['Year', 'Season']);
    expect(segments(page, 'Year')).toEqual(['All 9', '2019 3', '2021 4', '2024 2']);
    expect(segments(page, 'Season')).toEqual(['All 9', 'Summer 3', 'Autumn 4', 'Winter 1']);
    expect([current(page, 'Year'), current(page, 'Season')]).toEqual([['All 9'], ['All 9']]);

    expect(tiles(page)).toHaveLength(9);
    expect(countText(page)).toBe('9 photographs, lowest first');
    const row = page.querySelector('[data-sheet-filters]')!;
    expect(
      row.compareDocumentPosition(page.querySelector('ol')!) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it('a year keeps its four tiles with their own numbers, and the seasons are counted within it', () => {
    const page = at(`${SHEET}&year=2021`);
    expect(tileNumbers(page)).toEqual(['1', '4', '6', '9']);
    expect(countText(page)).toBe('4 of 9 photographs, lowest first');
    expect(current(page, 'Year')).toEqual(['2021 4']);
    expect(segments(page, 'Year')).toEqual(['All 9', '2019 3', '2021 4', '2024 2']);
    expect(segments(page, 'Season')).toEqual(['All 4', 'Summer 1', 'Autumn 2', 'Winter 1']);
    expect(
      within(group(page, 'Season'))
        .getAllByRole('link')
        .map((a) => a.getAttribute('href'))
    ).toEqual([
      `${SHEET}&year=2021`,
      `${SHEET}&year=2021&season=summer`,
      `${SHEET}&year=2021&season=autumn`,
      `${SHEET}&year=2021&season=winter`,
    ]);
  });

  it('is absent from the sequence, which shows the whole climb whatever the query says (D-18)', () => {
    const page = at(`${BASE}?year=2021`);
    expect(page.querySelectorAll('li[data-sequence-item]')).toHaveLength(9);
    expect(page.querySelector('[data-sheet-filters]')).toBeNull();
    expect(countText(page)).toBe('9 photographs, lowest first');
    expect(page.innerHTML).not.toContain('year=');
  });

  it('is absent from the live Zermatt sheet, and a filter in the query changes nothing there (D-20)', () => {
    const live = (params: Record<string, string>) =>
      render(<RegionSequence id="zermatt" params={params} />).container;
    const filtered = live({ layout: 'grid', year: '2021' });
    expect(tiles(filtered)).toHaveLength(7);
    expect(filtered.querySelector('[data-sheet-filters]')).toBeNull();
    expect(filtered.innerHTML).toBe(live({ layout: 'grid' }).innerHTML);
  });
});
