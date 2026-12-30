import LayoutSwitch from '@/components/photos/region/LayoutSwitch';
import MiniPlate from '@/components/photos/region/MiniPlate';
import PhotoTile from '@/components/photos/region/PhotoTile';
import RegionRail from '@/components/photos/region/RegionRail';
import SequenceFigure from '@/components/photos/region/SequenceFigure';
import SheetFilters, { EmptySheet } from '@/components/photos/region/SheetFilters';
import { countLabel } from '@/lib/home-format';
import {
  regionLayoutHref,
  regionLayoutView,
  type RegionLayoutView,
  type RegionParams,
} from '@/lib/photos/region-layout';
import { railHead, railTicks } from '@/lib/photos/region-rail';
import { regionHref } from '@/lib/photos/routes';
import type { PhotoView } from '@/lib/photos/view-model';
import {
  regionById,
  regionPhotoTags,
  regionPhotoViews,
  regionPlateSheet,
  regionRights,
  type RegionPlateSheet,
} from '@/lib/regions';

/**
 * The region's photographs on gallery-black (REGION-03; D-07; 18-UI-SPEC
 * Contract 2 "Sequence"). A Server Component: a full-bleed band with the
 * container inside, so the photo column shares the page's left edge.
 *
 * Head row: h2 'Photographs', the count '{n} photographs, lowest first' and a
 * 'Skip to next region' link to #next-region (the block that closes every
 * region page). Below 768 px one column; from 768 px the photo column and the
 * 10rem rail column (RAIL_COLUMN_PX, lib/photos/image-sizes.ts; image-sizes.test
 * pins the two), which holds the sticky altimeter rail (18-12, REGION-05): its
 * ticks and head label are built here from the views and cross to the RegionRail
 * island as plain props (T-18-29), with the mini plate as its server-rendered
 * child (22-04, REGION-08). No ancestor of the rail column clips overflow
 * (18-RESEARCH Pitfall 10: an overflow ancestor would break the rail's sticky box).
 *
 * The list is in regionPhotoViews order (DEM height ascending, ties by id),
 * one SequenceFigure per photo, and the region's rights line follows it (its
 * text is the ImageGallery JSON-LD's copyrightNotice, so it stays unchanged).
 * A region with no photo never reaches this: regionPhotoViews throws at module
 * load (UI E5/empty).
 *
 * The contact sheet (22-06; REGION-09, D-10 to D-15; 22-UI-SPEC Contract 3): for
 * a region with enough photos, ?layout=grid renders the same list as a grid of
 * PhotoTile frames across the full content width, two columns below 768 px and
 * three from there. The server renders exactly one of the two layouts, so each
 * photo has one jump target and one transition name on the page. The sheet has no
 * rail column, because all photos are visible at once (D-14).
 *
 * The switch (22-07; REGION-09, D-13): where the region offers the sheet, the
 * heading row ends with one group of LayoutSwitch and the skip link, the same in
 * both layouts, so nothing above the photos moves. The count is then a status line
 * whose ending, for screen readers only, names the layout: the server's answer changes
 * that text, so a switch is announced once and without a script. A region without the
 * sheet keeps the row it had, with a plain paragraph.
 *
 * The filters (22-10; PHOTO-09, D-16 to D-18): a region large enough for them has
 * SheetFilters between the heading row and the tiles, in the sheet only. A filtered
 * sheet leaves tiles out, but each keeps its number from the whole region, and the
 * count line says '3 of 9 photographs, lowest first'. Filters that leave nothing give
 * EmptySheet in place of the list. No live region has filters (D-20).
 *
 * Two components: the default export reads the registry and turns the page's raw
 * query into a checked state; RegionPhotographs only draws plain props, so tests
 * can hand it photos that do not exist.
 */

/**
 * '7 photographs, lowest first'; '1 photograph, lowest first' for one. Built on
 * the shared countLabel (lib/home-format.ts), which rejects a negative or
 * non-integer count; a region always has at least one photo here.
 */
export function sequenceCountLabel(n: number): string {
  return `${countLabel(n, 'photograph', 'photographs')}, lowest first`;
}

/** The count line of a filtered sheet: '3 of 9 photographs, lowest first'. */
export function shownCountLabel(shown: number, total: number): string {
  return `${shown} of ${sequenceCountLabel(total)}`;
}

/** The sheet's grid: equal columns, tiles hung from a common top edge (UI-SPEC "Grid"); image-sizes.test.ts pins it. */
const SHEET_GRID =
  'mt-8 grid grid-cols-2 items-start gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6 md:gap-y-12';

/** The count line; where the region offers the sheet it also says how the photos are shown. */
function CountLine({ state }: { state: RegionLayoutView }) {
  const className = 'font-mono text-sm text-ink-muted';
  const { shown, total } = state;
  const text =
    shown.length === total ? sequenceCountLabel(total) : shownCountLabel(shown.length, total);
  if (!state.offersSheet) {
    return (
      <p data-sequence-count="" className={className}>
        {text}
      </p>
    );
  }
  return (
    <p data-sequence-count="" role="status" aria-atomic="true" className={className}>
      <span data-count-text="">{text}</span>
      <span className="sr-only">
        {state.layout === 'grid' ? ', shown as a contact sheet' : ', shown as a sequence'}
      </span>
    </p>
  );
}

/** The band itself, from plain props: `state` decides which of the two layouts it draws. */
export function RegionPhotographs({
  name,
  views,
  state,
  rights,
  plate,
}: {
  /** The region's name, for the list's accessible name. */
  name: string;
  /** Every photo of the region, lowest first; a photo's number is its place here. */
  views: readonly PhotoView[];
  state: RegionLayoutView;
  rights: string;
  /** The region's plate, for the mini plate beside the sequence. */
  plate: RegionPlateSheet;
}) {
  const listName = `${name} photographs, lowest first`;
  const skip = (
    <a
      href="#next-region"
      className="inline-flex min-h-11 items-center text-base font-semibold text-ink-muted transition-colors duration-(--duration-fast) ease-erosion hover:text-ink"
    >
      Skip to next region
    </a>
  );

  return (
    <section
      aria-labelledby="region-photos"
      data-region-sequence=""
      className="mt-16 bg-gallery py-12 md:py-16"
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <h2 id="region-photos">Photographs</h2>
            <CountLine state={state} />
          </div>
          {state.offersSheet ? (
            <div className="mt-2 flex w-full flex-wrap items-center justify-between gap-x-6 gap-y-2 lg:mt-0 lg:w-auto">
              <LayoutSwitch
                layout={state.layout}
                sequenceHref={state.sequenceHref}
                sheetHref={state.sheetHref}
              />
              {skip}
            </div>
          ) : (
            skip
          )}
        </div>
        {state.filters.length > 0 && <SheetFilters filters={state.filters} />}
        {state.shown.length === 0 ? (
          <EmptySheet
            chosen={state.chosen}
            href={regionLayoutHref(state.sequenceHref, { layout: 'grid' })}
          />
        ) : state.layout === 'grid' ? (
          <ol aria-label={listName} className={SHEET_GRID}>
            {/* Over the whole list, so a tile that a filter leaves keeps its number. */}
            {views.map(({ slug, title, alt, altitudeLabel, aspect, tile }, i) =>
              state.shown.includes(slug) ? (
                <PhotoTile
                  key={slug}
                  slug={slug}
                  title={title}
                  alt={alt}
                  altitudeLabel={altitudeLabel}
                  aspect={aspect}
                  tile={tile}
                  n={i + 1}
                />
              ) : null
            )}
          </ol>
        ) : (
          <div className="mt-8 md:grid md:grid-cols-[minmax(0,1fr)_10rem] md:gap-6">
            <ol aria-label={listName} className="flex flex-col gap-y-12 md:gap-y-16">
              {views.map((view, i) => (
                <SequenceFigure key={view.slug} view={view} n={i + 1} N={views.length} />
              ))}
            </ol>
            <div data-region-rail-column="" className="hidden md:block">
              <RegionRail ticks={railTicks(views)} head={railHead(views)}>
                <MiniPlate sheet={plate} />
              </RegionRail>
            </div>
          </div>
        )}
        <p className="mt-12 text-sm text-ink-muted">{rights}</p>
      </div>
    </section>
  );
}

/**
 * The band of one registry region. `params` is the page's awaited query, unchecked;
 * without it the band is the sequence.
 *
 * @throws RangeError for an id that is not a registry region.
 */
export default function RegionSequence({ id, params = {} }: { id: string; params?: RegionParams }) {
  const region = regionById(id);
  if (!region) throw new RangeError(`RegionSequence: ${id} is not a registry region`);
  const views = regionPhotoViews(id);

  return (
    <RegionPhotographs
      name={region.name}
      views={views}
      state={regionLayoutView({ base: regionHref(id), photos: regionPhotoTags(id), params })}
      rights={regionRights(id)}
      plate={regionPlateSheet(id)}
    />
  );
}
