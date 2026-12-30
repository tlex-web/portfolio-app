import type { CSSProperties } from 'react';
import Link from 'next/link';
import FigureTransition from '@/components/photos/region/FigureTransition';
import { tileSizes } from '@/lib/photos/image-sizes';
import { photoHref } from '@/lib/photos/routes';
import type { PhotoImage } from '@/lib/photos/view-model';

/**
 * One frame of a contact sheet (22-06; REGION-09, D-11, D-12, D-14; 22-UI-SPEC
 * Contract 3 "Tile", "Tile states"). A Server Component that takes plain props and
 * knows nothing about the page around it.
 *
 * - The `li` is the jump target `#photo-{slug}` with `tabIndex={-1}`, like a
 *   sequence figure, so the big map's badges and key rows work in both layouts.
 *   Only one layout renders, so the id is on the page once. It never carries
 *   `data-sequence-item`, which the altimeter rail looks for.
 * - The frame reserves the photo's own ratio over surface-overlay (CLS 0) and the
 *   image is contained, so no photo is cropped. A failed image keeps its frame.
 *   The neatline is the figure's: `ink-muted` on hover, `ink` when the tile is the
 *   URL target. No corner ticks and no coordinates; those belong to a map sheet.
 * - The link wraps the image only and is named like a figure's. `data-photo-id` is
 *   where the lightbox's restoreFocus returns focus. FigureTransition gives the
 *   image box the photo's transition name, so opening a tile morphs too.
 * - The caption is one paragraph: number, title, altitude. The number is the
 *   photo's place in the whole region, the one on the map, so it comes in as a prop.
 *   The title wraps; the altitude moves to the next line whole, and the no-break
 *   space before the second dot keeps a dot from starting a line.
 */
export default function PhotoTile({
  slug,
  title,
  alt,
  altitudeLabel,
  aspect,
  tile,
  n,
}: {
  slug: string;
  title: string;
  alt: string;
  altitudeLabel: string;
  aspect: { w: number; h: number };
  tile: PhotoImage;
  n: number;
}) {
  const sizes = tileSizes();

  return (
    <li
      id={`photo-${slug}`}
      tabIndex={-1}
      data-sheet-tile={slug}
      className="group"
      style={{ '--ar': aspect.w / aspect.h } as CSSProperties}
    >
      <div
        data-neatline=""
        className="relative ring-1 ring-line-strong transition-shadow duration-(--duration-fast) ease-erosion hover:ring-ink-muted group-target:ring-ink"
      >
        <Link
          href={photoHref(slug)}
          scroll={false}
          data-photo-id={slug}
          aria-label={`${alt}, open in the photo viewer`}
          className="relative block cursor-zoom-in"
        >
          <FigureTransition slug={slug}>
            <div className="aspect-[var(--ar)] w-full bg-surface-overlay">
              <picture className="block h-full w-full">
                <source type="image/avif" srcSet={tile.srcSetAvif} sizes={sizes} />
                <source type="image/webp" srcSet={tile.srcSetWebp} sizes={sizes} />
                {/* A raw img inside picture (exempt from @next/next/no-img-element): content-hashed manifest derivative; picture type switching. */}
                <img
                  src={tile.src}
                  width={tile.width}
                  height={tile.height}
                  alt={alt}
                  loading="lazy"
                  decoding="async"
                  sizes={sizes}
                  className="block h-full w-full object-contain"
                />
              </picture>
            </div>
          </FigureTransition>
        </Link>
      </div>
      <p data-tile-caption="" className="mt-2 text-sm text-ink-muted">
        <span className="font-mono font-semibold text-ink">{n}</span>
        {' · '}
        <span className="font-semibold text-ink">{title}</span>
        {'\u00a0· '}
        <span className="font-mono whitespace-nowrap">{altitudeLabel}</span>
      </p>
    </li>
  );
}
