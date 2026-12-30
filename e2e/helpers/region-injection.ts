import type { ComponentProps } from 'react';
import type { RegionPhotographs } from '@/components/photos/region/RegionSequence';
import { platePins } from '@/lib/photos/plate-layout';
import { regionLayoutView, type PhotoTags, type RegionParams } from '@/lib/photos/region-layout';
import { regionHref } from '@/lib/photos/routes';
import type { PhotoView } from '@/lib/photos/view-model';
import { regionPhotoViews, regionPlateSheet, regionRights } from '@/lib/regions';

/**
 * Nine made-up photos of one region, and the props they give RegionPhotographs
 * (22-10; PHOTO-09, D-16 to D-18, D-20). No live region is large enough for the
 * year and season filters, so this is the only place where they show.
 *
 * For tests only (D-20): no production file may import it, and no route renders it. It has no Playwright import, so Jest and the e2e specs share
 * it. The titles and alts say what the photos are; the pictures are Zermatt's.
 */

/** A photo with the tags that a filter reads. */
export type InjectedPhoto = { view: PhotoView; tags: PhotoTags };

/**
 * Year and season per photo, lowest first, each on one of Zermatt's views
 * (`from`, its place in the sequence; two are used twice). By year 2019 has 3,
 * 2021 has 4 and 2024 has 2; by season summer has 3, autumn 4, winter 1, and one
 * photo has none. Neither order in the list is the order a filter prints, and no
 * year's photos stand together, so a wrong sort or a renumbered tile shows.
 */
const TABLE: readonly { from: number; year: string; season: PhotoTags['season'] }[] = [
  { from: 0, year: '2021', season: 'autumn' },
  { from: 0, year: '2019', season: 'autumn' },
  { from: 1, year: '2024', season: 'summer' },
  { from: 2, year: '2021', season: 'summer' },
  { from: 3, year: '2019', season: null },
  { from: 3, year: '2021', season: 'winter' },
  { from: 4, year: '2019', season: 'autumn' },
  { from: 5, year: '2024', season: 'summer' },
  { from: 6, year: '2021', season: 'autumn' },
];

const slugOf = (i: number): string | null =>
  i >= 0 && i < TABLE.length ? `made-up-photo-${i + 1}` : null;

/** The nine photos in altitude order. Throws when Zermatt no longer has the views they stand on. */
export function injectedPhotos(): readonly InjectedPhoto[] {
  const real = regionPhotoViews('zermatt');
  return TABLE.map(({ from, year, season }, i) => {
    const base = real[from];
    const slug = slugOf(i);
    if (!base || !slug) throw new Error(`injectedPhotos: Zermatt has no photo ${from + 1}`);
    return {
      view: {
        ...base,
        id: slug,
        slug,
        title: `Made-up photo ${i + 1}`,
        alt: `Made-up test photo ${i + 1}`,
        years: Number(year),
        captureMonth: year,
        prevSlug: slugOf(i - 1),
        nextSlug: slugOf(i + 1),
      },
      tags: { slug, year, season },
    };
  });
}

/** A URL's query as Next hands it to the page: a repeated parameter is an array. */
function paramsOf(url: string): RegionParams {
  const query = new URL(url, 'http://localhost:3000').searchParams;
  return Object.fromEntries(
    [...new Set(query.keys())].map((key) => {
      const values = query.getAll(key);
      return [key, values.length === 1 ? values[0] : values];
    })
  );
}

/** What RegionSequence would hand to RegionPhotographs at `url` (absolute or relative) if Zermatt had the nine photos. */
export function injectedProps(url: string): ComponentProps<typeof RegionPhotographs> {
  const photos = injectedPhotos();
  const views = photos.map((photo) => photo.view);
  return {
    name: 'Zermatt',
    views,
    state: regionLayoutView({
      base: regionHref('zermatt'),
      photos: photos.map((photo) => photo.tags),
      params: paramsOf(url),
    }),
    rights: regionRights('zermatt'),
    plate: { ...regionPlateSheet('zermatt'), pins: platePins(views) },
  };
}
