import Link from 'next/link';
import SegmentLink, { SEGMENT_TRACK } from '@/components/photos/region/SegmentLink';
import type { FilterGroup } from '@/lib/photos/region-layout';
import { LAYOUT_SWITCH } from '@/lib/view-transition-names';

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
 * a page has one sheet, and the keys are the values, so a pressed segment stays the
 * same element and keeps the focus when the server's answer arrives.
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
                <SegmentLink
                  key={segment.key}
                  href={segment.href}
                  current={segment.current}
                  disabled={segment.disabled}
                >
                  {segment.label} <span className="font-mono text-sm">{segment.count}</span>
                  <span className="sr-only">
                    {segment.count === 1 ? ' photograph' : ' photographs'}
                  </span>
                </SegmentLink>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * What stands in place of the tiles when two filters never meet (UI E8). Only a
 * typed URL gets here, because the filter row disables such a choice. The sentence
 * joins the labels of the set filters, never a parameter (T-22-27). The structure is
 * the route log's empty state; the link is outlined, because a region page has no
 * filled button.
 */
export function EmptySheet({
  chosen,
  href,
}: {
  /** The labels of the set filters. */
  chosen: readonly string[];
  /** The contact sheet without filters. */
  href: string;
}) {
  return (
    <div className="mt-8 rounded-sm border border-dashed border-line-strong p-8">
      <h3>No photographs match</h3>
      <p className="mt-2 max-w-prose text-base text-ink-muted">
        Nothing matches {chosen.join(' and ')}. Pick another filter, or show every photograph.
      </p>
      <Link
        href={href}
        replace
        scroll={false}
        prefetch={false}
        transitionTypes={[LAYOUT_SWITCH]}
        className="mt-6 inline-flex min-h-11 touch-manipulation items-center rounded-sm border border-line-strong px-4 text-base font-semibold text-ink transition-colors duration-(--duration-fast) ease-erosion hover:border-ink-muted"
      >
        Show all photographs
      </Link>
    </div>
  );
}
