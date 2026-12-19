import type { ReactNode } from 'react';

export type DroneLoopProps = {
  /** The encoded film's pixel size. */
  width: number;
  height: number;
  /** Tim's approved flight title and description. */
  title: string;
  description: string;
  /** The poster: the server-rendered picture of the film's first frame. */
  children: ReactNode;
};

/**
 * The header slot of a region with a drone loop (19-UI-SPEC Contracts 2 and 3;
 * VIDEO-01, VIDEO-03; Next `02-guides/videos.md`). This is its server state,
 * S0: what every visitor sees first, and all a visitor without JavaScript ever
 * sees. HeaderSlot renders it and passes plain strings and numbers.
 *
 * The box, the caption row and the 44 px control slot keep the sizes of the
 * cover header, so no state moves anything. The poster (children) fills the
 * box and never leaves it. The video lies over it, transparent, not hidden, so
 * it keeps its name and description in the accessibility tree. Here it has no
 * src, so it requests nothing, and no poster attribute, so the page's LCP
 * image is the responsive picture alone. `muted` is written bare so
 * jsx-a11y/media-has-caption accepts the silent film (as in DemoClip); it has
 * no audio track, so there is nothing to caption.
 *
 * The flight title is both the caption and the video's accessible name (D-14,
 * D-15): the title alone, with no height and no position. The description is
 * the text alternative (WCAG 1.2.1): plain visually hidden text right after the
 * box, linked by aria-describedby, so a screen reader meets it in reading
 * order even where it skips the video. The control slot is empty here, so
 * there is no dead button, and it is not aria-hidden: an empty span announces
 * nothing. One loop per region page, so the two ids are unique.
 */
export default function DroneLoop({ width, height, title, description, children }: DroneLoopProps) {
  return (
    <>
      <div data-region-header-slot="" className="relative -mx-4 aspect-video bg-gallery sm:mx-0">
        {children}
        <video
          muted
          loop
          playsInline
          preload="none"
          disablePictureInPicture
          width={width}
          height={height}
          aria-labelledby="flight-title"
          aria-describedby="flight-description"
          className="absolute inset-0 h-full w-full object-contain opacity-0"
        />
      </div>
      <p id="flight-description" className="sr-only">
        {description}
      </p>
      <div data-header-caption="" className="mt-2 flex h-11 items-center justify-between gap-4">
        <p id="flight-title" className="min-w-0 font-mono text-sm text-ink-muted">
          {title}
        </p>
        <span data-header-control="" className="size-11 shrink-0" />
      </div>
    </>
  );
}
