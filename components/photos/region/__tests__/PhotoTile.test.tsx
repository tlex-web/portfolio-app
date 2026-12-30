/**
 * One contact-sheet tile, and the sheet around it (22-06; REGION-09, D-10 to
 * D-12, D-14; 22-UI-SPEC Contract 3 "Grid", "Tile"). Rendered from real data:
 * every live photo as a tile with a made-up number, so the number can only come
 * from the prop. The sheet's rows go through RegionSequence with the query
 * parameters the page passes on.
 */
import { render, within } from '@testing-library/react';
import PhotoTile from '../PhotoTile';
import RegionSequence from '../RegionSequence';
import { tileSizes } from '@/lib/photos/image-sizes';
import type { PhotoView } from '@/lib/photos/view-model';
import { regionIds, regionPhotoViews, regionRights } from '@/lib/regions';

const NBSP = String.fromCharCode(0xa0);

/** A tile takes plain props, so a caller picks them from its own data. */
function Tile({ view, n }: { view: PhotoView; n: number }) {
  const { slug, title, alt, altitudeLabel, aspect, tile } = view;
  return <PhotoTile {...{ slug, title, alt, altitudeLabel, aspect, tile, n }} />;
}

const ALL = regionIds.flatMap((id) =>
  regionPhotoViews(id).map((view) => [`${id}/${view.slug}`, view] as const)
);

describe('PhotoTile', () => {
  it.each(ALL)('%s: jump target, link, lazy uncropped image, caption', (_name, view) => {
    const { container } = render(
      <ol>
        <Tile view={view} n={42} />
      </ol>
    );
    const li = container.querySelector('li')!;
    // The figure's jump target, without the rail's hook or the mini plate's.
    expect(li).toHaveAttribute('id', `photo-${view.slug}`);
    expect(li).toHaveAttribute('tabindex', '-1');
    expect(li).toHaveAttribute('data-sheet-tile', view.slug);
    expect(li.outerHTML).not.toMatch(/data-(?:sequence-item|rail-|mini-|plate-)/);

    const link = within(li).getByRole('link');
    expect(link).toHaveAttribute('href', `/photos/${view.slug}`);
    expect(link).toHaveAttribute('data-photo-id', view.slug);
    expect(link).toHaveAccessibleName(`${view.alt}, open in the photo viewer`);
    expect(li.querySelector('[data-neatline]')?.contains(link)).toBe(true);

    const img = li.querySelector('img')!;
    expect(link.contains(img)).toBe(true);
    expect(img).toHaveAttribute('loading', 'lazy');
    expect(img).toHaveAttribute('decoding', 'async');
    expect(img).toHaveAttribute('alt', view.alt);
    expect(img).toHaveAttribute('src', view.tile.src);
    expect(img).toHaveAttribute('width', String(view.tile.width));
    expect(img).toHaveAttribute('height', String(view.tile.height));
    expect(img).toHaveAttribute('sizes', tileSizes());
    const sources = [...li.querySelectorAll('source')];
    expect(sources.map((s) => [s.type, s.getAttribute('srcset'), s.getAttribute('sizes')])).toEqual(
      [
        ['image/avif', view.tile.srcSetAvif, tileSizes()],
        ['image/webp', view.tile.srcSetWebp, tileSizes()],
      ]
    );
    // Never cropped (D-11): the frame has the photo's ratio, and nothing covers or clips.
    expect(li.style.getPropertyValue('--ar')).toBe(String(view.aspect.w / view.aspect.h));
    expect(li.outerHTML).not.toMatch(/object-cover|overflow-hidden/);

    // One paragraph: the number from the prop, the title, the altitude label.
    const captions = li.querySelectorAll('p');
    expect(captions).toHaveLength(1);
    const caption = captions[0];
    expect(caption.textContent).toBe(`42 · ${view.title}${NBSP}· ${view.altitudeLabel}`);
    expect(link.contains(caption)).toBe(false);
    const nowrap = [...caption.querySelectorAll('.whitespace-nowrap')];
    expect(nowrap.map((el) => el.textContent)).toEqual([view.altitudeLabel]);
    expect(caption.outerHTML).not.toMatch(/truncate|line-clamp/);
  });
});

describe('the contact sheet (RegionSequence with the page query)', () => {
  const band = (id: string, params?: Record<string, string | string[]>) =>
    render(<RegionSequence id={id} params={params} />).container.querySelector(
      'section[data-region-sequence]'
    ) as HTMLElement;

  it('Zermatt with layout=grid: numbered tiles in the order of the sequence, no rail, the rights line', () => {
    const views = regionPhotoViews('zermatt');
    const sheet = band('zermatt', { layout: 'grid' });
    const list = within(sheet).getByRole('list', { name: 'Zermatt photographs, lowest first' });
    const tiles = [...list.children];
    expect(tiles.map((li) => li.getAttribute('data-sheet-tile'))).toEqual(views.map((v) => v.slug));
    expect(tiles.map((li) => li.querySelector('p')?.textContent)).toEqual(
      views.map((v, i) => `${i + 1} · ${v.title}${NBSP}· ${v.altitudeLabel}`)
    );
    expect(sheet.innerHTML).not.toMatch(/data-(?:sequence-item|region-rail|rail-|mini-)/);
    expect(sheet.textContent).toContain(regionRights('zermatt'));
  });

  it.each(regionIds.filter((id) => regionPhotoViews(id).length < 6))(
    '%s has too few photos: layout=grid gives its sequence, equal to the plain page',
    (id) => {
      const plain = band(id);
      expect(plain.querySelectorAll('li[data-sequence-item]').length).toBeGreaterThan(0);
      expect(band(id, { layout: 'grid' }).outerHTML).toBe(plain.outerHTML);
    }
  );

  it('prints nothing of a value it does not know', () => {
    const odd = band('zermatt', { layout: '<script>alert(1)</script>' });
    expect(odd.outerHTML).toBe(band('zermatt').outerHTML);
  });
});
