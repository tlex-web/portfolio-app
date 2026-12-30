/**
 * The region page's layout model (22-06; REGION-09, D-10, D-15; T-22-15 to
 * T-22-17). `?layout=grid` asks for the contact sheet, and only that exact text
 * does: any other value, a repeated parameter included, gives the sequence. A
 * region has a sheet from six photos on. Every href is the given base path plus
 * at most the one checked parameter, so nothing from the request reaches a link.
 */
import {
  SHEET_MIN_PHOTOS,
  offersSheet,
  parseLayout,
  regionLayoutHref,
  regionLayoutView,
  type PhotoTags,
  type RegionLayout,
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
