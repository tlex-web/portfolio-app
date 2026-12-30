import Link from 'next/link';
import type { ReactNode } from 'react';
import { LAYOUT_SWITCH } from '@/lib/view-transition-names';

/**
 * One choice of a segmented control on the region page (22-07; REGION-09, D-13,
 * D-15; 22-UI-SPEC Contract 3 "The switch"). A Server Component: the state is a
 * URL, so a choice is a link. It works without JavaScript and adds no client code.
 *
 * Every navigation prop is set here, so no caller can forget one:
 *
 * - `replace` and `scroll={false}`: a choice adds no history entry and keeps the
 *   scroll position.
 * - the transition type LAYOUT_SWITCH: FigureTransition maps it to none, so the
 *   layouts replace each other in one frame.
 * - `prefetch={false}`: the press makes its own request anyway, so a prefetch
 *   would only cost one server render per link and view.
 *
 * A choice that would show nothing (`disabled`, 22-10) is not an anchor but a span
 * with the role of a link: announced as an unavailable link, and no tab stop. An
 * anchor without `href` would say the same, but the lint rule anchor-is-valid
 * forbids it. It leads nowhere, so none of the props above apply.
 *
 * The look is the route log's segmented control (RouteLogFilters). Its classes are
 * repeated here, because that file is a client island and must not be imported.
 * The current choice is stated by fill, bar and aria-current, never by colour alone.
 */

/** The track around the segments of one group. */
export const SEGMENT_TRACK =
  'inline-flex gap-1 rounded-sm border border-line-strong bg-surface-raised p-1';

const SEGMENT =
  'relative inline-flex min-h-11 touch-manipulation items-center justify-center gap-2 rounded-sm px-4 text-base font-semibold transition-colors duration-(--duration-fast) ease-erosion';

const UNSELECTED = 'cursor-pointer text-ink-muted hover:bg-surface-overlay hover:text-ink';

/** Overlay and ink plus the 2 px accent bar. */
const SELECTED =
  'cursor-pointer bg-surface-overlay text-ink after:absolute after:inset-x-2 after:bottom-1 after:h-0.5 after:bg-accent';

/** A choice with nothing behind it: dimmed, no hover change. Used instead of the other looks, never on top. */
export const SEGMENT_DISABLED = 'cursor-not-allowed text-ink-muted opacity-50';

export default function SegmentLink({
  href,
  current,
  disabled = false,
  children,
}: {
  /** A finished link from the checked state; the current choice links to the current URL. */
  href: string;
  current: boolean;
  /** Nothing to show behind this choice. Never true for the current one. */
  disabled?: boolean;
  children: ReactNode;
}) {
  if (disabled) {
    return (
      <span role="link" aria-disabled="true" className={`${SEGMENT} ${SEGMENT_DISABLED}`}>
        {children}
      </span>
    );
  }
  return (
    <Link
      href={href}
      replace
      scroll={false}
      prefetch={false}
      transitionTypes={[LAYOUT_SWITCH]}
      aria-current={current ? 'true' : undefined}
      className={`${SEGMENT} ${current ? SELECTED : UNSELECTED}`}
    >
      {children}
    </Link>
  );
}
