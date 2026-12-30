import SegmentLink, { SEGMENT_TRACK } from '@/components/photos/region/SegmentLink';
import type { FilterGroup } from '@/lib/photos/region-layout';

/**
 * The year and season filters above a contact sheet (22-10; PHOTO-09, D-16 to D-18;
 * 22-UI-SPEC Contract 4). A Server Component: a filter is a URL, so a choice is the
 * layout switch's own link. RegionPhotographs renders the row only when the region is
 * large enough for a filter, which no live region is today (D-20).
 *
 * One group per filter, named by its visible label, with one current choice. The
 * look follows the route log's filters (RouteLogFilters); its classes are repeated,
 * because that file is a client island and must not be imported. A track wraps to
 * further lines instead of scrolling or hiding a value. The label ids are fixed:
 * a page has one sheet.
 */
export default function SheetFilters({ filters }: { filters: readonly FilterGroup[] }) {
  return (
    <div data-sheet-filters="" className="mt-6 flex flex-wrap gap-x-8 gap-y-4">
      {filters.map(({ key, label, segments }) => {
        const labelId = `sheet-filter-${key}`;
        return (
          <div key={key}>
            <p id={labelId} className="text-sm font-semibold text-ink-muted">
              {label}
            </p>
            <div
              role="group"
              aria-labelledby={labelId}
              className={`${SEGMENT_TRACK} mt-2 flex-wrap`}
            >
              {segments.map((segment) => (
                <SegmentLink key={segment.key} href={segment.href} current={segment.current}>
                  {segment.label} <span className="font-mono text-sm">{segment.count}</span>
                  <span className="sr-only"> photographs</span>
                </SegmentLink>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
