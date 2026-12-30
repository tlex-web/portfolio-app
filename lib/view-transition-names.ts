/**
 * The one source of view-transition names (22 D-22; T-22-02).
 *
 * A name pairs an old and a new element across a navigation, so it may be mounted
 * only once at a time. When two mounted elements carry the same name, the browser
 * skips the whole transition: the page still works, no test of the page sees an
 * error, and every morph on it is gone. So each name family has one builder here,
 * every component that mounts a name has a row in TRANSITION_SURFACES, and
 * lib/__tests__/view-transition-names.test.tsx fails on a hand-built name, on a
 * component without a row and on two rows that can be mounted together.
 *
 * Keep this module free of imports and of top-level work: FigureTransition and
 * PhotoViewer are client files and take it into their chunks. The table is for the
 * test only and is dropped from the client build.
 *
 * Phase 24 (overview pin to plate) adds its family and its surfaces here.
 */

/** The name of a photo's image box, `photo-<slug>`: both halves of the lightbox morph. */
export const photoTransitionName = (slug: string): `photo-${string}` => `photo-${slug}`;

/**
 * The transition type of a navigation that changes only the region page's layout or
 * its filters (SegmentLink). Such a navigation must not animate: FigureTransition
 * maps the type to none. Not a name, so it has no family and no surface.
 */
export const LAYOUT_SWITCH = 'layout-switch';

/** Every name family and its builder. A builder that is not listed here fails the test. */
export const TRANSITION_FAMILIES = { photo: photoTransitionName } as const;

export type TransitionSurface = {
  /** The component that renders ViewTransition, or that renders FigureTransition with a slug. */
  file: string;
  /** The page it is mounted on; the lightbox lies over the region page. */
  page: 'region' | 'photo';
  /** What that page shows while the name is mounted; 'always' overlaps every other state. */
  state: string;
  family: keyof typeof TRANSITION_FAMILIES;
};

/**
 * Every surface that mounts a name. Two rows with one page and one family need
 * different states, and those states must exclude each other in the running page.
 */
export const TRANSITION_SURFACES: readonly TransitionSurface[] = [
  {
    file: 'components/photos/region/SequenceFigure.tsx',
    page: 'region',
    state: 'sequence',
    family: 'photo',
  },
  {
    file: 'components/photos/PhotoViewer.tsx',
    page: 'region',
    state: 'photo open',
    family: 'photo',
  },
  { file: 'components/photos/PhotoViewer.tsx', page: 'photo', state: 'always', family: 'photo' },
  // RegionSequence renders the sequence or the contact sheet, never both (22 D-15).
  {
    file: 'components/photos/region/PhotoTile.tsx',
    page: 'region',
    state: 'sheet',
    family: 'photo',
  },
];
