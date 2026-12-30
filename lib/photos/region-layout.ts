/**
 * The region page's layout and filters as a URL (22-06, 22-10; REGION-09, PHOTO-09,
 * D-10, D-15 to D-18; 22-UI-SPEC Contracts 3 and 4). Pure and import-free, like lib/route-log.ts: the caller hands in
 * the region's base path, because lib/photos/routes.ts would pull the editorial
 * copy into this module.
 *
 * The URL is the only place that knows the layout. `?layout=grid` asks for the
 * contact sheet; the sequence is the parameter left out. parseLayout compares
 * with that one text, so everything else (absent, a wrong case, a padded value, a
 * repeated parameter that Next hands over as an array) gives the sequence.
 * regionLayoutHref prints checked values only, so nothing a visitor typed reaches
 * a link (T-22-15, T-22-16).
 *
 * The contact sheet of a large region can be narrowed by year and season (22-10):
 * `?layout=grid&year=2021&season=autumn`, in that order, with All left out. A filter
 * exists only when filterShows says so for the region's whole set, so a choice can
 * never remove its own filter. parseFilter compares with the region's own values, so
 * a value that this region does not have counts as All. Without the sheet there is
 * no filter: the sequence always shows the whole climb (D-18).
 *
 * For the server only: the page parses the query once and passes finished links
 * on. client-graph.test.ts fails when a client file imports this module.
 */

/** A region has a contact sheet from this many photos on (D-10). */
export const SHEET_MIN_PHOTOS = 6;

/** The two layouts: the full-size sequence, and the contact sheet. */
export type RegionLayout = 'sequence' | 'grid';

/** The page's awaited searchParams, unchecked. */
export type RegionParams = Readonly<Record<string, string | string[] | undefined>>;

/** Whether a region with `n` photos has a contact sheet. */
export function offersSheet(n: number): boolean {
  return n >= SHEET_MIN_PHOTOS;
}

/** The layout a `?layout=` value selects for a region with `n` photos: exactly `grid`, else the sequence. */
export function parseLayout(value: unknown, n: number): RegionLayout {
  return value === 'grid' && offersSheet(n) ? 'grid' : 'sequence';
}

/** A filter needs a region with this many photos (D-16). */
export const FILTER_MIN_PHOTOS = 8;

/** So many of the filter's values must have FILTER_MIN_PER_VALUE photos, or it splits nothing (D-16). */
export const FILTER_MIN_VALUES = 2;

/** The photos a value needs to count towards the rule (D-16). A value with fewer is still listed. */
export const FILTER_MIN_PER_VALUE = 2;

/** The seasons in calendar order, as the filter lists them; the photo schema's own list starts with winter. */
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;

export type Season = (typeof SEASONS)[number];

export const SEASON_LABELS: Readonly<Record<Season, string>> = {
  spring: 'Spring',
  summer: 'Summer',
  autumn: 'Autumn',
  winter: 'Winter',
};

/** What the filters know about one photo. A scan dated by its year alone has no season. */
export type PhotoTags = { slug: string; year: string; season: Season | null };

/** Whether a filter splits a region: `values` holds one entry per photo, null for a photo without a value. */
export function filterShows(values: readonly (string | null)[]): boolean {
  if (values.length < FILTER_MIN_PHOTOS) return false;
  const counts = new Map<string, number>();
  for (const value of values) {
    if (value !== null) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  const large = [...counts.values()].filter((n) => n >= FILTER_MIN_PER_VALUE);
  return large.length >= FILTER_MIN_VALUES;
}

/** The value a filter parameter selects: an exact match with one of `values`, else null for All. */
export function parseFilter<T extends string>(raw: unknown, values: readonly T[]): T | null {
  return values.find((value) => value === raw) ?? null;
}

/**
 * The URL of a layout: the base path, then the sheet's parameters in the order
 * layout, year, season, with All left out. The filters belong to the sheet, so the
 * sequence has none. Year and season must come from parseFilter; what does not look
 * like a year or a season is dropped here as well, never echoed.
 */
export function regionLayoutHref(
  base: string,
  {
    layout,
    year = null,
    season = null,
  }: { layout: RegionLayout; year?: string | null; season?: Season | null }
): string {
  if (layout !== 'grid') return base;
  const params = ['layout=grid'];
  if (year !== null && /^\d{4}$/.test(year)) params.push(`year=${year}`);
  if (season !== null && SEASONS.includes(season)) params.push(`season=${season}`);
  return `${base}?${params.join('&')}`;
}

/** One choice of a filter. */
export type FilterSegment = {
  /** 'all' or the value. */
  key: string;
  label: string;
  /** The photos it would show under the other filter's current value. */
  count: number;
  href: string;
  current: boolean;
  /** It would show nothing. The current choice is never disabled. */
  disabled: boolean;
};

/** One filter with its choices: All first, then every value the region has. */
export type FilterGroup = {
  key: 'year' | 'season';
  label: string;
  segments: readonly FilterSegment[];
};

/** What the page shows and links to, checked: the one object the components read. */
export type RegionLayoutView = {
  layout: RegionLayout;
  offersSheet: boolean;
  /** The plain page. */
  sequenceHref: string;
  /** The sheet with the current filters, so in the sheet it is the current URL. */
  sheetHref: string;
  /** The filters the region is large enough for; empty in the sequence. */
  filters: readonly FilterGroup[];
  /** The slugs that the filters leave, in the region's order. */
  shown: readonly string[];
  /** How many photos the region has. */
  total: number;
  /** The labels of the set filters, never the raw parameters. */
  chosen: readonly string[];
};

/**
 * Where a badge or key row of the big map leads (D-14; 22 WR-02): to the photo's place on
 * this page. A photo that a filter hides has no place here, so its link opens the sheet
 * without filters at that photo. That is a new page load and a new history entry, and
 * Back returns to the filtered sheet.
 */
export function photoJumpHref(state: RegionLayoutView, slug: string): string {
  const place = `#photo-${slug}`;
  if (state.shown.includes(slug)) return place;
  return `${regionLayoutHref(state.sequenceHref, { layout: 'grid' })}${place}`;
}

/** The checked state of one region page from its base path, its photos and the raw parameters. */
export function regionLayoutView({
  base,
  photos,
  params,
}: {
  base: string;
  /** Every photo of the region with its tags, in the page's order. */
  photos: readonly PhotoTags[];
  params: RegionParams;
}): RegionLayoutView {
  const layout = parseLayout(params.layout, photos.length);
  const sheet = layout === 'grid';

  const years = [...new Set(photos.map((photo) => photo.year))].sort();
  const seasons = SEASONS.filter((season) => photos.some((photo) => photo.season === season));
  const showsYear = sheet && filterShows(photos.map((photo) => photo.year));
  const showsSeason = sheet && filterShows(photos.map((photo) => photo.season));
  const year = showsYear ? parseFilter(params.year, years) : null;
  const season = showsSeason ? parseFilter(params.season, seasons) : null;

  type Choice = { year: string | null; season: Season | null };
  const keep = (choice: Choice) =>
    photos.filter(
      (photo) =>
        (choice.year === null || photo.year === choice.year) &&
        (choice.season === null || photo.season === choice.season)
    );
  const segment = (key: string, label: string, choice: Choice): FilterSegment => {
    const current = choice.year === year && choice.season === season;
    const count = keep(choice).length;
    const href = regionLayoutHref(base, { layout, ...choice });
    return { key, label, count, href, current, disabled: count === 0 && !current };
  };

  const filters: FilterGroup[] = [];
  if (showsYear) {
    filters.push({
      key: 'year',
      label: 'Year',
      segments: [
        segment('all', 'All', { year: null, season }),
        ...years.map((value) => segment(value, value, { year: value, season })),
      ],
    });
  }
  if (showsSeason) {
    filters.push({
      key: 'season',
      label: 'Season',
      segments: [
        segment('all', 'All', { year, season: null }),
        ...seasons.map((value) => segment(value, SEASON_LABELS[value], { year, season: value })),
      ],
    });
  }

  return {
    layout,
    offersSheet: offersSheet(photos.length),
    sequenceHref: regionLayoutHref(base, { layout: 'sequence' }),
    sheetHref: regionLayoutHref(base, { layout: 'grid', year, season }),
    filters,
    shown: keep({ year, season }).map((photo) => photo.slug),
    total: photos.length,
    chosen: [...(year ? [year] : []), ...(season ? [SEASON_LABELS[season]] : [])],
  };
}
