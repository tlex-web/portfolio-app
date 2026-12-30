/**
 * The year and season filters of a contact sheet (22-10; PHOTO-09, D-16 to D-18,
 * D-20; 22-UI-SPEC Contract 4). No live region is large enough to show them, so
 * the rows render nine made-up photos (e2e/helpers/region-injection.ts) with the
 * query of a URL, the same way the page would. The rule and the parsing alone are
 * in lib/__tests__/region-layout.test.ts; keyboard, axe and wrapping need a browser.
 *
 * next/link is wrapped, not replaced: it renders as always and records its props,
 * because the navigation props leave no trace in the HTML.
 */
import type { ComponentProps } from 'react';
import type Link from 'next/link';
import { cleanup, render, within } from '@testing-library/react';
import { injectedPhotos, injectedProps } from '../../../../e2e/helpers/region-injection';
import RegionSequence, { RegionPhotographs } from '../RegionSequence';
import { LAYOUT_SWITCH } from '@/lib/view-transition-names';

type LinkProps = ComponentProps<typeof Link>;

const mockLinks: LinkProps[] = [];
jest.mock('next/link', () => {
  const ActualLink = jest.requireActual<{ default: typeof Link }>('next/link').default;
  return {
    __esModule: true,
    default: (props: LinkProps) => {
      mockLinks.push(props);
      return <ActualLink {...props} />;
    },
  };
});

beforeEach(() => {
  mockLinks.length = 0;
});

const BASE = '/photos/regions/zermatt';
const SHEET = `${BASE}?layout=grid`;

/** The band at a URL. It replaces the one before: two bands would share ids and transition names. */
const at = (url: string) => {
  cleanup();
  return render(<RegionPhotographs {...injectedProps(url)} />).container;
};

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
    const sheet = { layout: 'grid' };
    const { container, rerender } = render(<RegionSequence id="zermatt" params={sheet} />);
    const plain = container.innerHTML;
    rerender(<RegionSequence id="zermatt" params={{ ...sheet, year: '2021' }} />);
    expect(tiles(container)).toHaveLength(7);
    expect(container.querySelector('[data-sheet-filters]')).toBeNull();
    expect(container.innerHTML).toBe(plain);
  });
});

/** Accessible names of a group's segments, as a screen reader says them. */
const spoken = (root: Element, name: string) =>
  within(group(root, name))
    .getAllByRole('link')
    .map((a) => a.textContent);

describe('zero and one (UI E7 zero-one-many)', () => {
  // Under 2024 only the summer has photos.
  const URL_2024 = `${SHEET}&year=2024`;

  it('a season without photos under the year prints 0 and is announced, but is no link to follow', () => {
    const page = at(URL_2024);
    expect(segments(page, 'Season')).toEqual(['All 2', 'Summer 2', 'Autumn 0', 'Winter 0']);
    const [all, summer, ...empty] = within(group(page, 'Season')).getAllByRole('link');
    for (const segment of empty) {
      expect(segment).toHaveAttribute('aria-disabled', 'true');
      expect(segment).not.toHaveAttribute('href');
      expect(segment).not.toHaveAttribute('tabindex');
      expect(segment.tagName).not.toBe('A');
      expect(segment).toHaveClass('opacity-50', 'cursor-not-allowed');
      expect(segment.className).not.toMatch(/cursor-pointer|hover:bg-surface-overlay|after:/);
    }
    for (const segment of [all, summer]) {
      expect(segment).not.toHaveAttribute('aria-disabled');
      expect(segment).toHaveAttribute('href');
      expect(segment.className).not.toMatch(/opacity-50|cursor-not-allowed/);
    }
  });

  it('a count of one ends in the singular, every other count in the plural', () => {
    expect(spoken(at(SHEET), 'Season')).toEqual([
      'All 9 photographs',
      'Summer 3 photographs',
      'Autumn 4 photographs',
      'Winter 1 photograph',
    ]);
    expect(spoken(at(URL_2024), 'Season').slice(2)).toEqual([
      'Autumn 0 photographs',
      'Winter 0 photographs',
    ]);
  });

  it('a value with one photo shows that photo', () => {
    const page = at(`${SHEET}&season=winter`);
    expect(tileNumbers(page)).toEqual(['6']);
    expect(countText(page)).toBe('1 of 9 photographs, lowest first');
  });
});

describe('an empty result (UI E8; two valid values that never meet)', () => {
  const EMPTY = `${SHEET}&year=2019&season=summer`;

  it('says so in place of the list, and keeps the heading row and the filters', () => {
    const page = within(at(EMPTY));
    expect(page.queryByRole('list')).toBeNull();
    const box = page.getByRole('heading', {
      level: 3,
      name: 'No photographs match',
    }).parentElement!;
    expect(box.querySelector('p')?.textContent).toBe(
      'Nothing matches 2019 and Summer. Pick another filter, or show every photograph.'
    );
    expect(within(box).getByRole('link', { name: 'Show all photographs' })).toHaveAttribute(
      'href',
      SHEET
    );
    expect(page.getByRole('group', { name: 'Photograph layout' })).toBeVisible();
    expect(page.getByRole('status').textContent).toBe(
      '0 of 9 photographs, lowest first, shown as a contact sheet'
    );
  });

  it('keeps the two chosen segments current and enabled, although they count 0', () => {
    const page = at(EMPTY);
    expect([current(page, 'Year'), current(page, 'Season')]).toEqual([['2019 0'], ['Summer 0']]);
    for (const segment of page.querySelectorAll('[data-sheet-filters] [aria-current="true"]')) {
      expect(segment).toHaveAttribute('href', EMPTY);
      expect(segment).not.toHaveAttribute('aria-disabled');
    }
  });
});

describe('a choice (D-13, D-15)', () => {
  it('every segment and "Show all photographs" replace the entry, keep the scroll position, prefetch nothing and start no transition', () => {
    at(`${SHEET}&year=2019&season=summer`);
    const links = mockLinks.map((props) => String(props.href));
    // The switch, the segments of both groups that are not disabled, and the empty result's link.
    expect(links).toEqual([
      BASE,
      `${SHEET}&year=2019&season=summer`,
      `${SHEET}&season=summer`,
      `${SHEET}&year=2019&season=summer`,
      `${SHEET}&year=2021&season=summer`,
      `${SHEET}&year=2024&season=summer`,
      `${SHEET}&year=2019`,
      `${SHEET}&year=2019&season=summer`,
      `${SHEET}&year=2019&season=autumn`,
      SHEET,
    ]);
    for (const props of mockLinks) {
      expect(props).toMatchObject({
        replace: true,
        scroll: false,
        prefetch: false,
        transitionTypes: [LAYOUT_SWITCH],
      });
    }
  });

  it('keeps the focus on the pressed segment, which stays the same element when the answer arrives', () => {
    const { container, rerender } = render(<RegionPhotographs {...injectedProps(SHEET)} />);
    const press = (name: string, choice: RegExp) => {
      const pressed = within(group(container, name)).getByRole('link', { name: choice });
      pressed.focus();
      expect(pressed).toHaveFocus();
      rerender(<RegionPhotographs {...injectedProps(pressed.getAttribute('href')!)} />);
      expect(within(group(container, name)).getByRole('link', { name: choice })).toBe(pressed);
      expect(pressed).toHaveFocus();
      expect(pressed).toHaveAttribute('aria-current', 'true');
    };
    press('Year', /^2024/);
    expect(tileNumbers(container)).toEqual(['3', '8']);
    press('Season', /^Summer/);
    press('Year', /^All/);
    expect(tileNumbers(container)).toEqual(['3', '4', '8']);
    press('Season', /^All/);
    expect(tiles(container)).toHaveLength(9);
  });
});
