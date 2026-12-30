import ContourField from '@/components/terrain/ContourField';
import { plateGroups } from '@/lib/photos/plate-layout';
import { miniPlateMinRem } from '@/lib/photos/region-rail';
import type { RegionPlateSheet } from '@/lib/regions';

/**
 * The mini plate above the altimeter rail (22-04; REGION-08, D-04 to D-09;
 * 22-UI-SPEC Contract 2): a 160 px map with the region's hero contours and one
 * mark per photo spot, so the rail column says where and how high.
 *
 * A Server Component, passed to the RegionRail island as its child. The rail
 * writes data-rail-current on its root, an ancestor of this plate, and the
 * generated rules light the spot whose data-mini-spot holds that number. So
 * map and rail read one signal and cannot disagree (D-09): no observer, no
 * scroll listener and no client state here. The selectors are descendant
 * selectors, no :has(), which WebKit does not always restyle (syncRules in
 * lib/photos/plate-layout.ts).
 *
 * Display only (D-06): it sits inside the rail's aria-hidden box without
 * pointer events, holds nothing focusable, no id, and none of the big plate's
 * data-plate-* hooks. No overflow class: nothing in the band may clip
 * (18-RESEARCH Pitfall 10), and every spot is well inside the plate.
 *
 * The spots are the big plate's groups (plateGroups): photos taken at one place
 * share a mark that is lit for each of them, a spot is dashed only when every
 * photo at it is approximate, and no spot is moved from its published uv. Where
 * two spots nearly overlap (Saalfelden's are under 2 px apart) the current mark
 * covers the resting one: it is a z-10 layer inside the rail's own stacking
 * context (a sticky box makes one), and the spots themselves make none.
 *
 * Until the contour file decodes, or if it fails, the plate is its surface
 * square with every mark in place. Without JavaScript photo 1 stays lit.
 */

/**
 * The plate's stylesheet for a region of n photos: hidden below the window
 * height of miniPlateMinRem (D-08), every current mark transparent, and the one
 * whose spot holds the rail's number opaque. Built from integers and fixed
 * selectors only (T-22-09); the CSP allows inline styles, as for PlateSheet.
 *
 * @throws RangeError for a photo count the rail does not take (miniPlateMinRem).
 */
export function miniPlateCss(n: number): string {
  const lit = Array.from(
    { length: n },
    (_, i) => `[data-rail-current="${i + 1}"] [data-mini-spot~="${i + 1}"] [data-mini-current]`
  );
  return [
    '[data-mini-plate]{display:none}',
    `@media (min-height:${miniPlateMinRem(n)}rem){[data-mini-plate]{display:block}}`,
    '[data-mini-current]{opacity:0}',
    `${lit.join(',\n')}{opacity:1}`,
  ].join('\n');
}

/** Every mark is centred on its spot. */
const CENTRED = 'absolute -translate-x-1/2 -translate-y-1/2';

/** The current mark: the top layer, and only its opacity changes, with the rail marker's timing (D-07). */
const CURRENT =
  'z-10 transition-opacity duration-(--duration-panel) ease-erosion motion-reduce:transition-none motion-reduce:duration-0';

/** An exact position: a 6 px disc with a 1 px casing; current, 12 px in the accent with 2 px. */
function ExactMarks() {
  return (
    <>
      <span className={`${CENTRED} size-1.5 rounded-full bg-ink-muted ring-1 ring-surface`} />
      <span
        data-mini-current=""
        className={`${CENTRED} ${CURRENT} size-3 rounded-full bg-accent ring-2 ring-surface`}
      />
    </>
  );
}

/**
 * An approximate position: a 7 px ring with a 1 px line; current, a 12 px ring
 * with a 2 px accent line and a 4 px accent disc. The surface disc under each
 * ring is its casing and its open centre. pathLength 8 with dashes of 1 gives
 * exactly four dashes at any size and in every engine, which a dashed CSS
 * border does not.
 */
function ApproximateMarks() {
  return (
    <>
      <svg viewBox="0 0 9 9" className={`${CENTRED} size-2.25`}>
        <circle cx="4.5" cy="4.5" r="4.5" className="fill-surface" />
        <circle
          cx="4.5"
          cy="4.5"
          r="3"
          pathLength="8"
          strokeDasharray="1 1"
          strokeWidth="1"
          className="fill-none stroke-ink-muted"
        />
      </svg>
      <svg data-mini-current="" viewBox="0 0 16 16" className={`${CENTRED} ${CURRENT} size-4`}>
        <circle cx="8" cy="8" r="8" className="fill-surface" />
        <circle
          cx="8"
          cy="8"
          r="5"
          pathLength="8"
          strokeDasharray="1 1"
          strokeWidth="2"
          className="fill-none stroke-accent"
        />
        <circle cx="8" cy="8" r="2" className="fill-accent" />
      </svg>
    </>
  );
}

export default function MiniPlate({ sheet }: { sheet: RegionPlateSheet }) {
  return (
    <div
      data-mini-plate=""
      className="relative mb-6 size-40 shrink-0 bg-surface outline-1 -outline-offset-1 outline-line"
    >
      <style>{miniPlateCss(sheet.pins.length)}</style>
      <ContourField sheet={sheet.contours} lod="hero" className="absolute inset-0" />
      {plateGroups(sheet.pins).map((g) => (
        <div
          key={g.key}
          data-mini-spot={g.pins.map((p) => p.n).join(' ')}
          data-approximate={g.approximate || undefined}
          className="absolute size-0"
          style={{ left: `${g.u * 100}%`, top: `${g.v * 100}%` }}
        >
          {g.approximate ? <ApproximateMarks /> : <ExactMarks />}
        </div>
      ))}
    </div>
  );
}
