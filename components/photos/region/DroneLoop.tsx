'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { PauseIcon, PlayIcon } from '@/components/icons/inline-phosphor';

export type DroneLoopProps = {
  /** The film's hashed MP4 URL. Set on the element on the first request, never in the markup. */
  src: string;
  /** The encoded film's pixel size. */
  width: number;
  height: number;
  /** Tim's approved flight title and description. */
  title: string;
  description: string;
  /** The poster: the server-rendered picture of the film's first frame. */
  children: ReactNode;
};

/** The button's two names, as Tim approved them (19-03). */
const PLAY = 'Play drone flight';
const PAUSE = 'Pause drone flight';

/** The share of the box that counts as in view. The observer's threshold lies just above it. */
const IN_VIEW = 0.25;

/**
 * The visitor's own settings, reduced motion first and then Save-Data, in the
 * order of lib/ascent/capability.ts. Its decideAscentMode is not used: it also
 * gates on memory and WebGL2, which say nothing about a film (UI-SPEC C4).
 */
const gatedNow = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
  (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
const never = () => () => {};
const unknown = () => null;

/**
 * The header slot of a region with a drone loop (19-UI-SPEC Contracts 1 to 3;
 * VIDEO-01, VIDEO-03; Next `02-guides/videos.md`). HeaderSlot renders it and
 * passes plain strings and numbers; the registry and the media manifest stay on
 * the server.
 *
 * Markup. The box, the caption row and the 44 px control slot keep the sizes of
 * the cover header, so no state moves anything. The poster (children) fills the
 * box and never leaves it. The video lies over it, transparent, not hidden, so
 * it keeps its name and description in the accessibility tree; it has no poster
 * attribute, so the page's LCP image is the responsive picture alone. `muted`
 * is written bare so jsx-a11y/media-has-caption accepts the silent film (as in
 * DemoClip); it has no audio track, so there is nothing to caption. The flight
 * title is both the caption and the video's accessible name (D-14, D-15). The
 * description is the text alternative (WCAG 1.2.1): plain visually hidden text
 * right after the box, so a screen reader meets it in reading order even where
 * it skips the video. One loop per region page, so the ids are unique.
 *
 * Server state (S0): no src, so nothing is requested, and an empty control, so
 * there is no dead button. It is what a visitor without JavaScript keeps.
 *
 * Playback. `requested` is the one value behind the glyph, the name and the
 * film: the visitor's choice once there is one, and otherwise "not gated". The
 * film plays while it is requested and in view. The button appears when the
 * gate is known, so a reduced-motion visitor never sees Pause first, and it
 * stays the same element, so a press keeps the focus. The name is swapped, with
 * no second state attribute (D-08).
 */
export default function DroneLoop({
  src,
  width,
  height,
  title,
  description,
  children,
}: DroneLoopProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  /** The element needs its src (again) before it can play. */
  const stale = useRef(true);
  const inView = useRef(false);
  /** Any part of the box is in view: enough for a press to start the film. */
  const partlyInView = useRef(false);

  const gated = useSyncExternalStore<boolean | null>(never, gatedNow, unknown);
  const [choice, setChoice] = useState<boolean | null>(null);
  const [visible, setVisible] = useState(false);
  const [shown, setShown] = useState(false);
  const requested = choice ?? gated === false;

  useEffect(() => {
    const update = () => setVisible(inView.current && !document.hidden);
    const observer = new IntersectionObserver(
      (entries) => {
        const { intersectionRatio, isIntersecting } = entries[entries.length - 1];
        partlyInView.current = isIntersecting;
        // Between the two marks nothing changes, so the film neither flickers nor starts for a sliver.
        if (intersectionRatio >= IN_VIEW) inView.current = true;
        else if (intersectionRatio === 0) inView.current = false;
        update();
      },
      { threshold: [0, IN_VIEW + 0.01] }
    );
    observer.observe(videoRef.current!);
    document.addEventListener('visibilitychange', update);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current!;
    if (!requested || !visible) {
      video.pause();
      return;
    }
    if (stale.current) {
      stale.current = false;
      video.src = src;
    }
    video.requestVideoFrameCallback?.(() => setShown(true));
    video.play().catch(() => {});
  }, [requested, visible, src]);

  function toggle() {
    if (!requested && partlyInView.current) {
      inView.current = true;
      setVisible(true);
    }
    setChoice(!requested);
  }

  const Glyph = requested ? PauseIcon : PlayIcon;

  return (
    <>
      <div data-region-header-slot="" className="relative -mx-4 aspect-video bg-gallery sm:mx-0">
        {children}
        <video
          ref={videoRef}
          muted
          loop
          playsInline
          preload="none"
          disablePictureInPicture
          width={width}
          height={height}
          aria-labelledby="flight-title"
          aria-describedby="flight-description"
          // The fallback for a missing frame callback. At 0 no frame has played: a new src fires one too.
          onTimeUpdate={(e) => {
            if (requested && visible && e.currentTarget.currentTime) setShown(true);
          }}
          className={`absolute inset-0 h-full w-full object-contain ${shown ? 'opacity-100' : 'opacity-0'}`}
        />
      </div>
      <p id="flight-description" className="sr-only">
        {description}
      </p>
      <div data-header-caption="" className="mt-2 flex h-11 items-center justify-between gap-4">
        <p id="flight-title" className="min-w-0 font-mono text-sm text-ink-muted">
          {title}
        </p>
        <span data-header-control="" className="size-11 shrink-0">
          {gated !== null && (
            <button
              type="button"
              aria-label={requested ? PAUSE : PLAY}
              onClick={toggle}
              className="inline-flex size-11 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-sm border border-line-strong text-ink transition-colors duration-(--duration-fast) ease-erosion hover:bg-surface-overlay"
            >
              <Glyph size={24} aria-hidden="true" />
            </button>
          )}
        </span>
      </div>
    </>
  );
}
