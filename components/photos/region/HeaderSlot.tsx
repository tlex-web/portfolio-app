import DroneLoop from './DroneLoop';
import { headerSlotSizes } from '@/lib/photos/image-sizes';
import { regionCover, regionLoop } from '@/lib/regions';

/**
 * The slot's wrapper (22-UI-SPEC Contract 1): from 640 px centred, 24rem floor,
 * nav and 17rem reserve left free; image-sizes.test.ts pins both rem values.
 */
const SLOT_WIDTH =
  'mt-6 sm:mx-auto sm:w-[min(100%,max(24rem,calc((100svh-var(--nav-h)-17rem)*16/9)))]';

/**
 * The region page's header slot (18 D-05, 19 D-01, D-05; 18-UI-SPEC Contract 2
 * "Header slot", 19-UI-SPEC Contracts 2 and 3). A Server Component.
 *
 * The box is 16:9 on gallery-black, full-bleed below 640 px (negative margins
 * over the container's 16 px gutters; a block box with auto width takes them)
 * and at most the container's width above, with a fixed h-11 caption row under
 * it. Both kinds of header have the same two boxes, so the media never moves the
 * page.
 *
 * From 640 px a low window makes the picture smaller, never cropped, so that it
 * and its caption row are complete on the first screen (22-02; VIDEO-04;
 * 22-UI-SPEC Contract 1). The width sits on the wrapper around both header
 * kinds, so it holds on every region page (D-01), and the box and the row inside
 * it always share one width, centred in the page column: the Pause button stays
 * at the picture's corner (D-02). Below 640 px, and in a window tall enough for
 * the full 1088 px box, nothing changes (D-03). The width is CSS alone, so the
 * box has its final size before any image byte.
 *
 * A region with a drone loop (regionLoop, read from the registry, never an id
 * tested here) shows the flight: the loop's poster, its title and its
 * description, rendered by DroneLoop, a client island that gets plain strings
 * and numbers and the poster as children. The poster is frame 0 of the film, so
 * playback starts from the same picture; it is a picture of its own because a
 * video's poster attribute takes no srcset. The cover stays in the sequence and
 * on the Open Graph card.
 *
 * A region without one shows its cover (regionCover, so the slot is never
 * empty) as the stage derivatives, object-contain: never cropped, a 3:2 cover
 * pillarboxes slightly, a portrait one pillarboxes on gallery-black, a 16:9 one
 * fills. Its caption row prints '{cover title} · {altitude label}' (the title
 * wraps at word boundaries, the altitude is one nowrap unit) and keeps an empty
 * 44 px slot at its right (data-header-control). Nothing is drawn over the
 * photo.
 *
 * Either image is the region page's LCP: eager, fetchpriority high, and
 * `sizes` from headerSlotSizes (the box times the contain factor). Its alt is
 * empty: the cover appears in the sequence with its full alt and caption, and
 * the flight has its description, so a screen reader is not told twice, and a
 * failed load shows no broken-image text. It carries no view-transition name:
 * only the sequence figure morphs into the lightbox (two mounted photo-{slug}
 * names would abort the transition).
 *
 * @throws RangeError for an id that is not a registry region.
 */
export default function HeaderSlot({ id }: { id: string }) {
  const loop = regionLoop(id);
  if (loop) {
    const { poster } = loop;
    const sizes = headerSlotSizes(loop.width / loop.height);
    return (
      <div className={SLOT_WIDTH}>
        <DroneLoop
          src={loop.src}
          width={loop.width}
          height={loop.height}
          title={loop.title}
          description={loop.description}
        >
          <picture className="absolute inset-0 block">
            <source type="image/avif" srcSet={poster.srcSetAvif} sizes={sizes} />
            <source type="image/webp" srcSet={poster.srcSetWebp} sizes={sizes} />
            {/* A raw img inside picture, as for the cover below: content-hashed manifest derivative. */}
            <img
              src={poster.src}
              width={poster.width}
              height={poster.height}
              alt=""
              loading="eager"
              fetchPriority="high"
              decoding="async"
              sizes={sizes}
              className="block h-full w-full object-contain"
            />
          </picture>
        </DroneLoop>
      </div>
    );
  }

  const cover = regionCover(id);
  const { stage, aspect, title, altitudeLabel } = cover;
  const ar = aspect.w / aspect.h;

  return (
    <div className={SLOT_WIDTH}>
      <div data-region-header-slot="" className="relative -mx-4 aspect-video bg-gallery sm:mx-0">
        <picture className="absolute inset-0 block">
          <source type="image/avif" srcSet={stage.srcSetAvif} sizes={headerSlotSizes(ar)} />
          <source type="image/webp" srcSet={stage.srcSetWebp} sizes={headerSlotSizes(ar)} />
          {/* A raw img inside picture (exempt from @next/next/no-img-element): content-hashed manifest derivative; picture type switching. */}
          <img
            src={stage.src}
            width={stage.width}
            height={stage.height}
            alt=""
            loading="eager"
            fetchPriority="high"
            decoding="async"
            sizes={headerSlotSizes(ar)}
            className="block h-full w-full object-contain"
          />
        </picture>
      </div>
      <div data-header-caption="" className="mt-2 flex h-11 items-center justify-between gap-4">
        <p className="min-w-0 font-mono text-sm text-ink-muted">
          {title}
          {' · '}
          <span className="whitespace-nowrap">{altitudeLabel}</span>
        </p>
        <span data-header-control="" aria-hidden="true" className="size-11 shrink-0" />
      </div>
    </div>
  );
}
