/**
 * The region header slot's markup pin (19-01; D-01). Written before Phase 19
 * changes HeaderSlot: a region without a drone loop must render exactly this
 * markup after the phase, byte for byte. Today that is every registry region;
 * Saalfelden's row changes in 19-04, when its loop replaces the cover.
 * The expected string is built from the registry and headerSlotSizes, so a new
 * cover moves both sides and only a markup change turns a row red.
 */
import { renderToStaticMarkup } from 'react-dom/server';
import HeaderSlot from '../HeaderSlot';
import { headerSlotSizes } from '@/lib/photos/image-sizes';
import { regionCover, regionIds } from '@/lib/regions';

const ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#x27;',
};

/** Escapes text and attribute values the way React's server renderer does. */
const esc = (value: string | number) => String(value).replace(/[&<>"']/g, (c) => ENTITIES[c]);

/** The cover header of a region without a loop, as HeaderSlot renders it. */
function coverMarkup(id: string): string {
  const { stage, aspect, title, altitudeLabel } = regionCover(id);
  const sizes = esc(headerSlotSizes(aspect.w / aspect.h));
  return [
    '<div class="mt-6">',
    '<div data-region-header-slot="" class="relative -mx-4 aspect-video bg-gallery sm:mx-0">',
    '<picture class="absolute inset-0 block">',
    `<source type="image/avif" srcSet="${esc(stage.srcSetAvif)}" sizes="${sizes}"/>`,
    `<source type="image/webp" srcSet="${esc(stage.srcSetWebp)}" sizes="${sizes}"/>`,
    `<img src="${esc(stage.src)}" width="${stage.width}" height="${stage.height}" alt=""`,
    ` loading="eager" fetchPriority="high" decoding="async" sizes="${sizes}"`,
    ' class="block h-full w-full object-contain"/>',
    '</picture>',
    '</div>',
    '<div data-header-caption="" class="mt-2 flex h-11 items-center justify-between gap-4">',
    `<p class="min-w-0 font-mono text-sm text-ink-muted">${esc(title)} · `,
    `<span class="whitespace-nowrap">${esc(altitudeLabel)}</span></p>`,
    '<span data-header-control="" aria-hidden="true" class="size-11 shrink-0"></span>',
    '</div>',
    '</div>',
  ].join('');
}

describe('HeaderSlot', () => {
  it.each(regionIds.map((id) => [id] as const))('%s: renders exactly the cover markup', (id) => {
    expect(renderToStaticMarkup(<HeaderSlot id={id} />)).toBe(coverMarkup(id));
  });

  it('throws RangeError for an id that is not a registry region', () => {
    expect(() => renderToStaticMarkup(<HeaderSlot id="no-such-region" />)).toThrow(RangeError);
  });
});
