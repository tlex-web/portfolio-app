/**
 * The region page's layout and filter model (22-06, 22-10; REGION-09, PHOTO-09,
 * D-10, D-15 to D-18; T-22-15 to T-22-17, T-22-27, T-22-28). `?layout=grid` asks for the contact sheet, and only that exact text
 * does: any other value, a repeated parameter included, gives the sequence. A
 * region has a sheet from six photos on. Every href is the given base path plus
 * checked parameters, so nothing from the request reaches a link. The filter rule
 * is tested on plain lists of values, so each of its three numbers is tested alone.
 */
import {
  FILTER_MIN_PER_VALUE,
  FILTER_MIN_PHOTOS,
  FILTER_MIN_VALUES,
  SEASONS,
  SHEET_MIN_PHOTOS,
  filterShows,
  offersSheet,
  parseFilter,
  parseLayout,
  photoJumpHref,
  regionLayoutHref,
  regionLayoutView,
  type PhotoTags,
  type RegionLayout,
  type RegionLayoutView,
  type RegionParams,
} from '@/lib/photos/region-layout';
import { regionIds, regionPhotoViews } from '@/lib/regions';

const BASE = '/photos/regions/somewhere';
const SHEET = `${BASE}?layout=grid`;

/** `n` photos of one summer, so no filter splits them (22-10). */
const photosOf = (n: number): PhotoTags[] =>
  Array.from({ length: n }, (_, i) => ({ slug: `photo-${i + 1}`, year: '2021', season: 'summer' }));

/** The state of `n` photos when nothing is filtered. */
const unfiltered = (n: number) => ({
  filters: [],
  shown: photosOf(n).map((photo) => photo.slug),
  total: n,
  chosen: [],
});

const BAD_VALUES: readonly [string, unknown][] = [
  ['undefined', undefined],
  ['null', null],
  ['an empty string', ''],
  ['a wrong case', 'GRID'],
  ['a padded value', 'grid '],
  ['a padded value in front', ' grid'],
  ['an array of one', ['grid']],
  ['a repeated parameter', ['grid', 'grid']],
  ['the sequence by name', 'sequence'],
  ['a prototype key', '__proto__'],
  ['markup', '<script>alert(1)</script>'],
  ['a number', 1],
];

describe('offersSheet (D-10: from six photos on)', () => {
  it('takes six photos as the threshold', () => {
    expect(SHEET_MIN_PHOTOS).toBe(6);
  });

  it.each([
    [0, false],
    [1, false],
    [5, false],
    [6, true],
    [7, true],
    [16, true],
  ])('%i photos: %s', (n, offered) => {
    expect(offersSheet(n)).toBe(offered);
  });
});

describe('parseLayout (D-15: one allowed text)', () => {
  it('gives the sheet for grid from six photos on, and never for five', () => {
    expect(parseLayout('grid', 6)).toBe('grid');
    expect(parseLayout('grid', 16)).toBe('grid');
    expect(parseLayout('grid', 5)).toBe('sequence');
  });

  it.each(BAD_VALUES)('gives the sequence for %s, however many photos', (_, value) => {
    expect(parseLayout(value, 16)).toBe('sequence');
  });
});

describe('regionLayoutHref', () => {
  it('gives the base path for the sequence and adds the one parameter for the sheet', () => {
    expect(regionLayoutHref(BASE, { layout: 'sequence' })).toBe(BASE);
    expect(regionLayoutHref(BASE, { layout: 'grid' })).toBe(SHEET);
  });

  it.each(BAD_VALUES)('drops a layout that is %s', (_, value) => {
    expect(regionLayoutHref(BASE, { layout: value as RegionLayout })).toBe(BASE);
  });
});

describe('regionLayoutView (the one checked state)', () => {
  it('six photos and ?layout=grid: the sheet, with both links', () => {
    expect(
      regionLayoutView({ base: BASE, photos: photosOf(6), params: { layout: 'grid' } })
    ).toEqual({
      layout: 'grid',
      offersSheet: true,
      sequenceHref: BASE,
      sheetHref: SHEET,
      ...unfiltered(6),
    });
  });

  it('six photos and no query: the sequence, with the sheet on offer', () => {
    expect(regionLayoutView({ base: BASE, photos: photosOf(6), params: {} })).toEqual({
      layout: 'sequence',
      offersSheet: true,
      sequenceHref: BASE,
      sheetHref: SHEET,
      ...unfiltered(6),
    });
  });

  it('five photos and ?layout=grid: the sequence, and no sheet on offer', () => {
    expect(
      regionLayoutView({ base: BASE, photos: photosOf(5), params: { layout: 'grid' } })
    ).toMatchObject({ layout: 'sequence', offersSheet: false });
  });

  it('reads the layout parameter alone and copies nothing from the query', () => {
    const view = regionLayoutView({
      base: BASE,
      photos: photosOf(16),
      params: { view: 'grid', 'layout[]': 'grid', layout: ['grid', '"><script>'] },
    });
    expect(view.layout).toBe('sequence');
    expect([view.sequenceHref, view.sheetHref]).toEqual([BASE, SHEET]);
  });
});

/** One value per photo: values(4, 3, 2) is four of a, three of b and two of c. */
const values = (...counts: number[]): (string | null)[] =>
  counts.flatMap((n, i) => Array<string>(n).fill('abc'[i]));

const missing = (n: number) => Array<null>(n).fill(null);

describe('filterShows (D-16: eight photos, and two values with two or more each)', () => {
  it('takes 8, 2 and 2 as its numbers', () => {
    expect([FILTER_MIN_PHOTOS, FILTER_MIN_VALUES, FILTER_MIN_PER_VALUE]).toEqual([8, 2, 2]);
  });

  it.each([
    ['7 photos, 4 and 3', false, values(4, 3)],
    ['8 photos, 4 and 4', true, values(4, 4)],
    ['8 photos, 7 and 1', false, values(7, 1)],
    ['8 photos, 6 and 2', true, values(6, 2)],
    ['8 photos, 6, 1 and 1', false, values(6, 1, 1)],
    ['8 photos of one value', false, values(8)],
    ['16 photos of one value', false, values(16)],
    ['8 photos, 3 and 3, and 2 without a value', true, [...values(3, 3), ...missing(2)]],
    ['8 photos, 3 and 1, and 4 without a value', false, [...values(3, 1), ...missing(4)]],
    ['8 photos, 4 and 4 without a value', false, [...values(4), ...missing(4)]],
    ['8 photos without a value', false, missing(8)],
    ['no photos', false, []],
  ])('%s: %s', (_, shows, list) => {
    expect(filterShows(list)).toBe(shows);
  });
});

describe('parseFilter (D-15: one exact value of the region)', () => {
  const YEARS = ['2019', '2021', '2024'];

  it.each(YEARS)('gives %s, which the region has', (year) => {
    expect(parseFilter(year, YEARS)).toBe(year);
  });

  it.each([
    ['a year the region does not have', '2020'],
    ['an empty string', ''],
    ['a padded value', ' 2021'],
    ['a number', 2021],
    ['an array of one', ['2021']],
    ['a repeated parameter', ['2019', '2021']],
    ['two values in one', '2021,2024'],
    ['a prototype key', '__proto__'],
    ['an array method', 'length'],
    ['markup', '<script>alert(1)</script>'],
    ['undefined', undefined],
    ['null', null],
  ])('gives null for %s', (_, raw) => {
    expect(parseFilter(raw, YEARS)).toBeNull();
  });

  it('takes a season in lower case only', () => {
    expect(parseFilter('autumn', SEASONS)).toBe('autumn');
    expect(parseFilter('Autumn', SEASONS)).toBeNull();
  });
});

describe('regionLayoutHref with filters', () => {
  it.each([
    [{ year: '2021', season: 'autumn' }, `${SHEET}&year=2021&season=autumn`],
    [{ season: 'autumn', year: '2021' }, `${SHEET}&year=2021&season=autumn`],
    [{ year: '2021', season: null }, `${SHEET}&year=2021`],
    [{ year: null, season: 'winter' }, `${SHEET}&season=winter`],
    [{ year: null, season: null }, SHEET],
  ] as const)('%j in the sheet: layout, year, season, without All', (filter, href) => {
    expect(regionLayoutHref(BASE, { layout: 'grid', ...filter })).toBe(href);
  });

  it('drops both filters without the sheet', () => {
    expect(regionLayoutHref(BASE, { layout: 'sequence', year: '2021', season: 'autumn' })).toBe(
      BASE
    );
  });

  it('drops a value that is no year or season, should one get past the types', () => {
    const season = '"><script>' as PhotoTags['season'];
    expect(regionLayoutHref(BASE, { layout: 'grid', year: '2021&x=1', season })).toBe(SHEET);
  });
});

/** Photos from `year season` pairs; '-' stands for no season. */
const tagged = (...pairs: string[]): PhotoTags[] =>
  pairs.map((pair, i) => {
    const [year, season] = pair.split(' ');
    return {
      slug: `photo-${i + 1}`,
      year,
      season: season === '-' ? null : (season as PhotoTags['season']),
    };
  });

/** Eight photos on which both filters show, in no order that a filter prints. */
const EIGHT = tagged(
  '2021 winter',
  '2019 autumn',
  '2024 summer',
  '2019 autumn',
  '2021 autumn',
  '2024 summer',
  '2019 -',
  '2021 spring'
);

describe('photoJumpHref (D-14; 22 WR-02: where a badge or key row of the big map leads)', () => {
  const jumps = (params: RegionParams) => {
    const state = regionLayoutView({ base: BASE, photos: EIGHT, params });
    return EIGHT.map(({ slug }) => photoJumpHref(state, slug));
  };
  const anchors = EIGHT.map(({ slug }) => `#photo-${slug}`);
  const cleared = anchors.map((anchor) => `${SHEET}${anchor}`);

  it('is the place on this page while every photo is shown, in the sequence and in the sheet', () => {
    expect(jumps({})).toEqual(anchors);
    expect(jumps({ year: '2024' })).toEqual(anchors);
    expect(jumps({ layout: 'grid' })).toEqual(anchors);
    expect(jumps({ layout: 'grid', year: '1999' })).toEqual(anchors);
  });

  it('is the sheet without filters, at the photo, for each photo that a filter hides', () => {
    // 2024 leaves photos 3 and 6.
    expect(jumps({ layout: 'grid', year: '2024' })).toEqual(
      anchors.map((anchor, i) => (i === 2 || i === 5 ? anchor : cleared[i]))
    );
  });

  it('clears the filters for every photo when they leave none', () => {
    expect(jumps({ layout: 'grid', year: '2024', season: 'autumn' })).toEqual(cleared);
  });
});

describe('regionLayoutView with filters (D-16 to D-18)', () => {
  const view = (photos: readonly PhotoTags[], params: RegionParams) =>
    regionLayoutView({ base: BASE, photos, params: { layout: 'grid', ...params } });
  const read = (state: RegionLayoutView, key: string) =>
    state.filters
      .find((filter) => filter.key === key)
      ?.segments.map(
        (s) => `${s.label} ${s.count}${s.current ? ' *' : ''}${s.disabled ? ' x' : ''}`
      );

  it('years ascend and seasons follow the calendar; a photo without a season counts under All alone', () => {
    const state = view(EIGHT, {});
    expect(state.filters.map((filter) => filter.label)).toEqual(['Year', 'Season']);
    expect(read(state, 'year')).toEqual(['All 8 *', '2019 3', '2021 3', '2024 2']);
    expect(read(state, 'season')).toEqual([
      'All 8 *',
      'Spring 1',
      'Summer 2',
      'Autumn 3',
      'Winter 1',
    ]);
  });

  it('each filter is judged on its own: either can show without the other', () => {
    const oneSeason = tagged(...EIGHT.map((photo) => `${photo.year} summer`));
    const oneYear = tagged(...EIGHT.map((photo) => `2021 ${photo.season ?? '-'}`));
    // A parameter of the filter that is not shown counts as All.
    const params = { year: '2021', season: 'summer' };
    expect(view(oneSeason, params).filters.map((filter) => filter.key)).toEqual(['year']);
    expect(view(oneSeason, params).chosen).toEqual(['2021']);
    expect(view(oneYear, params).filters.map((filter) => filter.key)).toEqual(['season']);
    expect(view(oneYear, params).chosen).toEqual(['Summer']);
  });

  it('seven photos have no filter, and their parameters change nothing', () => {
    const state = view(EIGHT.slice(0, 7), { year: '2019', season: 'autumn' });
    expect([state.filters, state.chosen]).toEqual([[], []]);
    expect(state.shown).toHaveLength(7);
    expect(state.sheetHref).toBe(SHEET);
  });

  it('a filter never removes itself: the rule reads the whole region, not the photos left', () => {
    const state = view(EIGHT, { year: '2024' });
    expect(state.shown).toEqual(['photo-3', 'photo-6']);
    expect(state.filters.map((filter) => filter.key)).toEqual(['year', 'season']);
  });

  it('counts each group under the choice of the other, and disables what would show nothing', () => {
    const state = view(EIGHT, { year: '2024' });
    expect(read(state, 'year')).toEqual(['All 8', '2019 3', '2021 3', '2024 2 *']);
    expect(read(state, 'season')).toEqual([
      'All 2 *',
      'Spring 0 x',
      'Summer 2',
      'Autumn 0 x',
      'Winter 0 x',
    ]);
  });

  it('two valid values that never meet leave nothing, and stay current and enabled', () => {
    const state = view(EIGHT, { year: '2019', season: 'summer' });
    expect([state.shown, state.total, state.chosen]).toEqual([[], 8, ['2019', 'Summer']]);
    expect(read(state, 'year')).toEqual(['All 2', '2019 0 *', '2021 0 x', '2024 2']);
    expect(read(state, 'season')).toEqual([
      'All 3',
      'Spring 0 x',
      'Summer 0 *',
      'Autumn 2',
      'Winter 0 x',
    ]);
  });

  it('in the sheet the current links carry the filters, and Sequence drops them', () => {
    const state = view(EIGHT, { year: '2021', season: 'autumn' });
    const current = `${SHEET}&year=2021&season=autumn`;
    expect([state.sheetHref, state.sequenceHref]).toEqual([current, BASE]);
    expect(
      state.filters.flatMap((filter) => filter.segments.filter((s) => s.current).map((s) => s.href))
    ).toEqual([current, current]);
  });

  it.each([
    ['no layout', undefined],
    ['a repeated layout', ['grid', 'grid']],
  ])('%s: the filters are ignored and the climb is whole (D-18)', (_, layout) => {
    const state = view(EIGHT, { layout, year: '2021', season: 'autumn' });
    expect(state).toMatchObject({ layout: 'sequence', filters: [], chosen: [], total: 8 });
    expect(state.shown).toHaveLength(8);
    expect(state.sheetHref).toBe(SHEET);
  });

  it('a value the region does not have counts as All and reaches no link', () => {
    const odd = { year: '<img src=x onerror=alert(1)>', season: ['autumn', 'autumn'] };
    expect(view(EIGHT, odd)).toEqual(view(EIGHT, {}));
    expect(view(EIGHT, { year: '__proto__', season: 'spring ' })).toEqual(view(EIGHT, {}));
  });
});

/**
 * The counts are written out on purpose. A region that crosses six photos gets a
 * contact sheet without another line of code, and that needs a look at its tiles,
 * a baseline picture and its line in 22-UI-SPEC's list. So a new photo turns this
 * row red, and whoever adds it decides. For Saalfelden that includes its
 * altitude labels, which are wider than a tile on a phone (22-06, deferred-items.md).
 */
describe('the live regions (D-10)', () => {
  const LIVE = [
    ['zermatt', 7, true],
    ['ortler', 2, false],
    ['saalfelden', 2, false],
  ] as const;

  it.each(LIVE)('%s: %i photos, a sheet on offer: %s', (id, count, offered) => {
    const views = regionPhotoViews(id);
    expect(views).toHaveLength(count);
    expect(offersSheet(views.length)).toBe(offered);
  });

  it('are all named above', () => {
    expect([...regionIds].sort()).toEqual(LIVE.map(([id]) => id).sort());
  });
});
