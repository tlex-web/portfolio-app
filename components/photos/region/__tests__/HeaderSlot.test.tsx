/**
 * The region header slot's markup (19-01, 19-04; D-01, D-05, VIDEO-03).
 *
 * The cover pin was written before Phase 19 changed HeaderSlot: a region
 * without a drone loop must render exactly this markup, byte for byte. The
 * expected string is built from the registry and headerSlotSizes, so a new
 * cover moves both sides and only a markup change turns a row red. The wrapper
 * class is the width cap of 22-02 (VIDEO-04, D-01 to D-03), and both kinds of
 * header must carry it.
 *
 * A region with a loop (regionLoop) renders the flight in its server state:
 * the responsive poster, a transparent video with no src, the description, the
 * title alone and an empty control slot, in that order, with no button. The
 * approved strings themselves are pinned in data/__tests__/photo-map.test.ts.
 */
import { renderToStaticMarkup } from 'react-dom/server';
import HeaderSlot from '../HeaderSlot';
import { headerSlotSizes } from '@/lib/photos/image-sizes';
import { regionCover, regionIds, regionLoop } from '@/lib/regions';

const loopIds = regionIds.filter((id) => regionLoop(id));
const coverIds = regionIds.filter((id) => !regionLoop(id));

const ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#x27;',
};

/** Escapes text and attribute values the way React's server renderer does. */
const esc = (value: string | number) => String(value).replace(/[&<>"']/g, (c) => ENTITIES[c]);

/** The wrapper of both header kinds: centred and capped by the window height from 640 px (22-02). */
const WRAPPER =
  'mt-6 sm:mx-auto sm:w-[min(100%,max(24rem,calc((100svh-var(--nav-h)-17rem)*16/9)))]';

/** The cover header of a region without a loop, as HeaderSlot renders it. */
function coverMarkup(id: string): string {
  const { stage, aspect, title, altitudeLabel } = regionCover(id);
  const sizes = esc(headerSlotSizes(aspect.w / aspect.h));
  return [
    `<div class="${WRAPPER}">`,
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

/** The slot's server HTML, parsed into a detached element. */
function rendered(id: string): HTMLElement {
  const root = document.createElement('div');
  root.innerHTML = renderToStaticMarkup(<HeaderSlot id={id} />);
  return root;
}

describe('HeaderSlot', () => {
  it('both kinds of region exist, so no set of rows below is empty', () => {
    expect(loopIds).not.toHaveLength(0);
    expect(coverIds).not.toHaveLength(0);
  });

  it.each(coverIds.map((id) => [id] as const))('%s: renders exactly the cover markup', (id) => {
    expect(renderToStaticMarkup(<HeaderSlot id={id} />)).toBe(coverMarkup(id));
  });

  it.each(regionIds.map((id) => [id] as const))(
    '%s: the box and the caption row share the one capped wrapper (D-01, D-02)',
    (id) => {
      const root = rendered(id);
      expect(root.children).toHaveLength(1);
      const wrapper = root.children[0];
      expect(wrapper.className).toBe(WRAPPER);
      expect(root.querySelector('[data-region-header-slot]')!.parentElement).toBe(wrapper);
      expect(root.querySelector('[data-header-caption]')!.parentElement).toBe(wrapper);
    }
  );

  describe.each(loopIds.map((id) => [id] as const))('%s: the drone loop, server state', (id) => {
    const loop = regionLoop(id)!;
    const sizes = headerSlotSizes(loop.width / loop.height);

    it("the box holds the loop's poster, eager and responsive, and not the cover", () => {
      const slot = rendered(id).querySelector('[data-region-header-slot]')!;
      expect(slot.className).toBe('relative -mx-4 aspect-video bg-gallery sm:mx-0');
      const sources = [...slot.querySelectorAll('picture > source')].map((s) => [
        s.getAttribute('type'),
        s.getAttribute('srcset'),
        s.getAttribute('sizes'),
      ]);
      expect(sources).toEqual([
        ['image/avif', loop.poster.srcSetAvif, sizes],
        ['image/webp', loop.poster.srcSetWebp, sizes],
      ]);
      const images = slot.querySelectorAll('img');
      expect(images).toHaveLength(1);
      const attributes = Object.fromEntries(
        [...images[0].attributes].map((a) => [a.name, a.value])
      );
      expect(attributes).toEqual({
        src: loop.poster.src,
        width: String(loop.poster.width),
        height: String(loop.poster.height),
        alt: '',
        loading: 'eager',
        fetchpriority: 'high',
        decoding: 'async',
        sizes,
        class: 'block h-full w-full object-contain',
      });
      expect(slot.innerHTML).not.toContain(regionCover(id).stage.src);
    });

    it('one silent video lies over it, with no src, no poster, no controls and no autoplay', () => {
      const videos = rendered(id).querySelectorAll('[data-region-header-slot] > video');
      expect(videos).toHaveLength(1);
      const attributes = Object.fromEntries(
        [...videos[0].attributes].map((a) => [a.name, a.value])
      );
      // The whole attribute list, so anything added here turns the row red.
      expect(attributes).toEqual({
        muted: '',
        loop: '',
        playsinline: '',
        preload: 'none',
        disablepictureinpicture: '',
        width: String(loop.width),
        height: String(loop.height),
        'aria-labelledby': 'flight-title',
        'aria-describedby': 'flight-description',
        class: 'absolute inset-0 h-full w-full object-contain opacity-0',
      });
      expect(videos[0].childElementCount).toBe(0);
    });

    it('the description is plain visually hidden text; the caption is the title alone (D-14, D-15)', () => {
      const root = rendered(id);
      const description = root.querySelector('#flight-description')!;
      expect(description.textContent).toBe(loop.description);
      expect([...description.attributes].map((a) => `${a.name}=${a.value}`)).toEqual([
        'id=flight-description',
        'class=sr-only',
      ]);
      const row = root.querySelector('[data-header-caption]')!;
      expect(row.className).toBe('mt-2 flex h-11 items-center justify-between gap-4');
      expect(row.querySelector('p')!.id).toBe('flight-title');
      // No separator, no altitude: the row's whole text is the title.
      expect(row.textContent).toBe(loop.title);
    });

    it('the order is picture, description, title, control, with no button', () => {
      const root = rendered(id);
      const order = root.querySelectorAll(
        'picture, video, #flight-description, #flight-title, [data-header-control]'
      );
      expect(
        [...order].map(
          (el) => el.id || (el.hasAttribute('data-header-control') ? 'control' : el.localName)
        )
      ).toEqual(['picture', 'video', 'flight-description', 'flight-title', 'control']);
      const control = root.querySelector('[data-header-control]')!;
      expect(control.className).toBe('size-11 shrink-0');
      expect(control.hasAttribute('aria-hidden')).toBe(false);
      expect(control.childNodes).toHaveLength(0);
      expect(root.querySelector('button')).toBeNull();
    });
  });

  it('throws RangeError for an id that is not a registry region', () => {
    expect(() => renderToStaticMarkup(<HeaderSlot id="no-such-region" />)).toThrow(RangeError);
  });
});
