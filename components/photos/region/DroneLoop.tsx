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

/** The button's two names and the failure line, as Tim approved them (19-03). */
const PLAY = 'Play drone flight';
const PAUSE = 'Pause drone flight';
const FAILED = "Couldn't play the drone flight. Press Play to try again.";

/** The share of the box that counts as in view. The observer's threshold lies just above it. */
const IN_VIEW = 0.25;

/**
 * The visitor's own settings, reduced motion first and then Save-Data, in the
 * order of lib/ascent/capability.ts. Its decideAscentMode is not used: it also
 * gates on memory and WebGL2, which say nothing about a film (UI-SPEC C4).
 */
const REDUCED = '(prefers-reduced-motion: reduce)';
const gatedNow = () =>
  window.matchMedia(REDUCED).matches ||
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
 *
 * What ends a request besides a press:
 * - Under a gate, leaving view or hiding the tab, so the film never starts on
 *   its own there (P5). Without a gate it resumes on return.
 * - Reduced motion switched on: back to the poster. Off again starts nothing (P4).
 * - play() refused (NotAllowedError): back to the poster, and the page view is
 *   gated from then on.
 * - Any other rejection or the element's error event: a failure. A shown frame
 *   stays and nothing is gated.
 * - A pause nobody here asked for.
 * After a refusal or a failure nothing retries by itself; the next press loads
 * the file afresh. If a press had asked for the film, the status line says so,
 * until the next press. An AbortError is only our own pause overtaking play().
 *
 * Promises and frame callbacks arrive late, so each play() or pause() counts up
 * `command`, and a result whose command is no longer the latest is dropped.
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
  /** Counts our play() and pause() calls, so a late result can tell it is out of date. */
  const command = useRef(0);
  const nextCommand = () => ++command.current;
  /** The element needs its src (again) before it can play. */
  const stale = useRef(true);
  /** The browser refused play() in this page view. */
  const refused = useRef(false);
  const inView = useRef(false);
  /** Any part of the box is in view: enough for a press to start the film. */
  const partlyInView = useRef(false);

  const gated = useSyncExternalStore<boolean | null>(never, gatedNow, unknown);
  /** null until the first press, refusal, failure or change of setting; FAILED is "off" with the line. */
  const [choice, setChoice] = useState<boolean | null | typeof FAILED>(null);
  const [visible, setVisible] = useState(false);
  const [shown, setShown] = useState(false);
  // While the gate is unknown there is no button and nothing counts as visible yet.
  const requested = (choice ?? !gated) === true;
  const running = requested && visible;

  useEffect(() => {
    const video = videoRef.current!;
    /** Under a gate: only a press asks for the film, and only while `keep` is true. */
    const gate = (keep: boolean) => setChoice((c) => (c === true ? keep : (c ?? false)));
    const update = () => {
      const now = inView.current && !document.hidden;
      setVisible(now);
      if (refused.current || gatedNow()) gate(now);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        const { intersectionRatio, isIntersecting } = entries[entries.length - 1];
        partlyInView.current = isIntersecting;
        // Between the two marks nothing changes, so the film neither flickers nor starts for a sliver.
        if (intersectionRatio && intersectionRatio < IN_VIEW) return;
        inView.current = intersectionRatio > 0;
        update();
      },
      { threshold: [0, IN_VIEW + 0.01] }
    );
    observer.observe(video);
    document.addEventListener('visibilitychange', update);
    const query = window.matchMedia(REDUCED);
    const onReduced = ({ matches }: MediaQueryListEvent) => {
      gate(!matches);
      if (!matches) return;
      nextCommand();
      video.pause();
      video.currentTime = 0;
      setShown(false);
    };
    query.addEventListener('change', onReduced);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
      query.removeEventListener('change', onReduced);
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current!;
    const id = nextCommand();
    const latest = () => id === command.current;
    if (!running) {
      video.pause();
      return;
    }
    if (stale.current) {
      stale.current = false;
      video.src = src;
    }
    video.requestVideoFrameCallback?.(() => {
      if (latest()) setShown(true);
    });
    video.play().catch(({ name }: DOMException) => {
      if (!latest() || name === 'AbortError') return;
      if (name === 'NotAllowedError') {
        refused.current = true;
        setShown(false);
      }
      fail();
    });
    return () => {
      nextCommand();
    };
  }, [running, src]);

  /** Ends the request; only a film the visitor pressed for (choice is true) sets the line. */
  function fail() {
    stale.current = true;
    setChoice((c) => (c ? FAILED : false));
  }

  function toggle() {
    if (!requested) {
      if (stale.current) setShown(false);
      if (partlyInView.current) {
        inView.current = true;
        setVisible(true);
      }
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
          onError={fail}
          onPause={({ currentTarget: film }) => {
            // Ours come when the film should not run any more, or play() has overtaken them. So does
            // Chromium's own pause in a hidden tab: `running` is false by then. With an error set it is
            // Chromium stopping a film that failed: onError has that case.
            if (running && film.paused && !film.error) setChoice(false);
          }}
          // The fallback for a missing frame callback. At 0 no frame has played: a new src fires one too.
          onTimeUpdate={(e) => {
            if (running && e.currentTarget.currentTime) setShown(true);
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
      <p
        data-loop-status=""
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {choice === FAILED && FAILED}
      </p>
    </>
  );
}
