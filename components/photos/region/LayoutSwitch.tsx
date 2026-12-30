import SegmentLink, { SEGMENT_TRACK } from '@/components/photos/region/SegmentLink';
import type { RegionLayout } from '@/lib/photos/region-layout';

/**
 * The switch between the sequence and the contact sheet (22-07; REGION-09, D-13):
 * two links in a named group, in the heading row of "Photographs". Both layouts
 * render the same two links in the same place, so React keeps the elements and the
 * focus stays on the pressed one. Rendered only where the region offers the sheet.
 */
export default function LayoutSwitch({
  layout,
  sequenceHref,
  sheetHref,
}: {
  layout: RegionLayout;
  sequenceHref: string;
  sheetHref: string;
}) {
  return (
    <div role="group" aria-label="Photograph layout" className={SEGMENT_TRACK}>
      <SegmentLink href={sequenceHref} current={layout === 'sequence'}>
        Sequence
      </SegmentLink>
      <SegmentLink href={sheetHref} current={layout === 'grid'}>
        Contact sheet
      </SegmentLink>
    </div>
  );
}
