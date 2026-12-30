/**
 * The region page's layout as a URL (22-06; REGION-09, D-10, D-15; 22-UI-SPEC
 * Contract 3). Pure and import-free, like lib/route-log.ts: the caller hands in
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

/** The URL of a layout: the base path, plus the one parameter for the sheet. */
export function regionLayoutHref(base: string, { layout }: { layout: RegionLayout }): string {
  return layout === 'grid' ? `${base}?layout=grid` : base;
}

/** What the page shows and links to, checked: the one object the components read. */
export type RegionLayoutView = {
  layout: RegionLayout;
  offersSheet: boolean;
  sequenceHref: string;
  sheetHref: string;
};

/** The checked state of one region page from its base path, its photos and the raw parameters. */
export function regionLayoutView({
  base,
  photos,
  params,
}: {
  base: string;
  photos: readonly { slug: string }[];
  params: RegionParams;
}): RegionLayoutView {
  return {
    layout: parseLayout(params.layout, photos.length),
    offersSheet: offersSheet(photos.length),
    sequenceHref: regionLayoutHref(base, { layout: 'sequence' }),
    sheetHref: regionLayoutHref(base, { layout: 'grid' }),
  };
}
