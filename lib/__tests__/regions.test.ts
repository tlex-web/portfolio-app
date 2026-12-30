/**
 * @jest-environment node
 */
/**
 * The server-only region model (REGION-07; D-11, D-14, D-17).
 *
 * - The copy is Tim's approved text (17-01 Task 2, recorded verbatim in
 *   17-01-SUMMARY.md "D-14 copy (Tim's reply, verbatim)"), typed here
 *   literally, like seo.spec's Roadmap description: a change to the copy
 *   templates fails this test instead of shipping unapproved text. The
 *   strings carry U+00A0 where the page prints it (before 'm' in a height,
 *   after 'ground'), written as   so the bytes are visible.
 * - Everything else is derived from the data: the rights line from the
 *   region's capture years, the one-photo description, the photo order.
 *
 * - D-03 (17-16): region ids, photo slugs and the reserved segments under
 *   /photos never collide; see the describe at the end of the file.
 * - D-11 (18-06): nextRegion chains the regions west to east and wraps from
 *   the last to the first; regionNumber is the 1-based place in that order; a
 *   one-region list has no next region (nextRegionIn, pure).
 * - LBOX-09 (18-15, D-12): every published photo's viewer steps through its
 *   region's series (regionViewerSet): the v2.0 four within Zermatt's seven,
 *   each Ortler and Saalfelden photo within its region; an unknown id throws.
 * - LBOX-09 (18-16, D-12): each region's end-of-series card (regionEndCard)
 *   carries its heading, facts, the next region west to east (wrapping) and the
 *   live-region sentence; a one-region list has no next region (regionEndCardIn).
 * - D-09 (18-17): every published photo page's way back (photoBack) is its
 *   region page by the bare region name, the v2.0 four included, read from the
 *   registry by photo id (T-18-37); an unknown id throws.
 * - D-27 (18-26, assumption delta): the region series are the only photo
 *   series. Every published photo is in exactly one region's series, and every
 *   v2.0 slug resolves through photoBySlug to its published view, so nothing
 *   reads a second, hand-listed series beside them.
 * - REGION-01 (18-23, UI E1/partial): the overview sheet's input
 *   (overviewSheetInput) has every region west to east with a four-corner
 *   outline and its number; a region missing either fails here and the build.
 * - VIDEO-01, VIDEO-03 (19-04, D-01): a region's drone loop (regionLoop) is the
 *   registry's clip resolved in the media manifest; a region without one has
 *   none, and a clip that is unknown or has no poster variants fails at load.
 * - PHOTO-09 (22-10, D-20): which regions have the layout switch and which have
 *   filters today, and the tags that the filters read (regionPhotoTags).
 */
import fs from 'node:fs';
import path from 'node:path';
import { NEUTRAL_SLUG } from '../../proxy';
import { plates } from '@/data/generated/plates';
import { editorial } from '@/data/photos/editorial';
import { mediaManifest } from '@/data/generated/media-manifest';
import { overview } from '@/data/generated/overview';
import { formatYearRange } from '@/lib/home-format';
import { regionLayoutView } from '@/lib/photos/region-layout';
import { photoBySlug, publishedViews, seriesInput } from '@/lib/photos/view-model';
import { SLUGS, viewBySlug } from '../../e2e/helpers/photo-fixtures';
import {
  regionById,
  regionContourSrc,
  regionCover,
  regionDescription,
  regionIds,
  regionLoop,
  regionMetadata,
  regionOfPhoto,
  regionOgAlt,
  regionPhotoTags,
  regionPhotoViews,
  regionViewerSet,
  regionRights,
  regionTitle,
  regionYears,
  regions,
  regionsWestToEast,
  regionsWestToEastIn,
  nextRegion,
  nextRegionIn,
  regionNumber,
  regionCardFacts,
  regionEndCard,
  regionEndCardIn,
  photoBack,
  overviewSheetInput,
} from '@/lib/regions';

/** Tim's approved copy per region (D-14), verbatim. */
const APPROVED = {
  ortler: {
    title: 'Ortler, Italy',
    description: '2 photographs by Tim Lui from Ortler, Italy, at 2,190–2,520 m, 2016.',
    ogAlt: 'Ortler, 2 photographs by Tim Lui. Italy, 2,190–2,520 m',
    rights: '© 2016 Tim Lui, all rights reserved',
  },
  saalfelden: {
    title: 'Saalfelden, Austria',
    description:
      '2 aerial photographs by Tim Lui over Saalfelden, Austria, ground 820–880 m, 2026.',
    ogAlt: 'Saalfelden, 2 photographs by Tim Lui. Austria, ground 820–880 m',
    rights: '© 2026 Tim Lui, all rights reserved',
  },
  zermatt: {
    title: 'Zermatt, Switzerland',
    description: '7 photographs by Tim Lui from Zermatt, Switzerland, at 1,617–2,928 m, 2019–2024.',
    ogAlt: 'Zermatt, 7 photographs by Tim Lui. Switzerland, 1,617–2,928 m',
    rights: '© 2019–2024 Tim Lui, all rights reserved',
  },
} as const;

describe("Tim's approved region copy (D-14)", () => {
  it('pins every registry region, and only those', () => {
    expect([...regionIds].sort()).toEqual(Object.keys(APPROVED).sort());
  });

  describe.each(Object.entries(APPROVED))('%s', (id, copy) => {
    it('has the approved title, rendered as "{title} · Tim Lui" by the root template', () => {
      expect(regionTitle(id)).toBe(copy.title);
      expect(regionMetadata(id).title).toBe(copy.title);
    });

    it('has the approved meta description', () => {
      expect(regionMetadata(id).description).toBe(copy.description);
    });

    it('has the approved OG alt text (17-07 reads it)', () => {
      expect(regionOgAlt(id)).toBe(copy.ogAlt);
    });

    it('prints the approved rights line, the span of its capture years (D-17)', () => {
      expect(regionRights(id)).toBe(copy.rights);
      expect(regionRights(id)).toBe(
        '© ' + formatYearRange(regionYears(id)) + ' Tim Lui, all rights reserved'
      );
    });

    it('has its absolute-ready canonical path /photos/regions/<id> (D-15)', () => {
      expect(regionMetadata(id).alternates?.canonical).toBe('/photos/regions/' + id);
    });
  });

  it('gives an unknown id no metadata', () => {
    expect(regionMetadata('nowhere')).toEqual({});
  });
});

describe('the description for a one-photo region (REGION-07 edge: empty and single)', () => {
  it("says '1 photograph' and prints its altitude once", () => {
    const text = regionDescription({
      name: 'Ortler',
      country: 'IT',
      views: [{ altitudeM: 2190, aerial: false, years: 2016 }],
    });
    expect(text).toBe('1 photograph by Tim Lui from Ortler, Italy, at 2,190 m, 2016.');
  });

  it("says '1 aerial photograph' for a single aerial photo", () => {
    const text = regionDescription({
      name: 'Saalfelden',
      country: 'AT',
      views: [{ altitudeM: 820, aerial: true, years: 2026 }],
    });
    expect(text).toBe(
      '1 aerial photograph by Tim Lui over Saalfelden, Austria, ground 820 m, 2026.'
    );
  });

  it('throws seriesInput’s RangeError, naming the region, for a region with no photo', () => {
    expect(() => seriesInput('nowhere')).toThrow(RangeError);
    expect(() => seriesInput('nowhere')).toThrow(/nowhere/);
  });
});

describe('region photo order (PHOTO-05 ordering, region half)', () => {
  it.each(regionIds.map((id) => [id]))(
    '%s lists its photos by DEM height ascending, ties broken by photo id',
    (id) => {
      const views = regionPhotoViews(id);
      expect(views.length).toBeGreaterThan(0);
      const sorted = [...views].sort(
        (a, b) => a.altitudeM - b.altitudeM || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
      );
      expect(views.map((v) => v.id)).toEqual(sorted.map((v) => v.id));
    }
  );

  it('matches region ids exactly and case-sensitively', () => {
    expect(regionById('zermatt')?.id).toBe('zermatt');
    expect(regionById('Zermatt')).toBeUndefined();
  });
});

/**
 * D-13: each region's cover is Tim's pick (17-07 Task 1, his reply recorded
 * verbatim in 17-07-SUMMARY.md "D-13 covers (Tim's reply, verbatim)"), typed
 * here literally so a changed cover fails instead of shipping unpicked.
 */
const TIM_COVERS = {
  ortler: 'meadow-stream-below-the-peaks',
  saalfelden: 'castle-below-limestone-peaks',
  zermatt: 'matterhorn-from-zermatt',
} as const;

type RegionsModule = typeof import('@/lib/regions');

describe("each region's cover (D-13)", () => {
  it('pins every registry region, and only those', () => {
    expect([...regionIds].sort()).toEqual(Object.keys(TIM_COVERS).sort());
  });

  it.each(Object.entries(TIM_COVERS))(
    "%s: regionCover is the view in regionPhotoViews whose id is the registry's cover (%s)",
    (id, slug) => {
      const cover = regionCover(id);
      expect(cover.slug).toBe(slug);
      expect(cover.id).toBe(regionById(id)?.cover);
      expect(regionPhotoViews(id).find((v) => v.id === regionById(id)?.cover)).toBe(cover);
    }
  );

  it('throws RangeError for an id that is not in the registry', () => {
    expect(() => regionCover('nowhere')).toThrow(RangeError);
    expect(() => regionCover('Zermatt')).toThrow(/Zermatt/);
  });

  it('throws at module load, naming the region and data/regions/regions.json, for a cover from another region', async () => {
    await jest.isolateModulesAsync(async () => {
      jest.doMock('@/data/regions/regions.json', () => {
        const actual = jest.requireActual<{ schemaVersion: 1; regions: { id: string }[] }>(
          '@/data/regions/regions.json'
        );
        return {
          ...actual,
          regions: actual.regions.map((r) =>
            r.id === 'saalfelden' ? { ...r, cover: 'img-0605' } : r
          ),
        };
      });
      let error: unknown;
      try {
        await import('@/lib/regions');
      } catch (e) {
        error = e;
      } finally {
        // doMock outlives isolateModulesAsync; the next row loads the committed registry.
        jest.dontMock('@/data/regions/regions.json');
      }
      expect(error).toBeInstanceOf(Error);
      expect((error as Error).message).toMatch(/saalfelden/);
      expect((error as Error).message).toMatch(/img-0605/);
      expect((error as Error).message).toContain('data/regions/regions.json');
    });
  });

  it('loads cleanly with the committed registry (the throw above is the mock, not the data)', async () => {
    await jest.isolateModulesAsync(async () => {
      const mod: RegionsModule = await import('@/lib/regions');
      expect(mod.regionCover('zermatt').slug).toBe(TIM_COVERS.zermatt);
    });
  });
});

describe("each region's drone loop (19-04; VIDEO-01, VIDEO-03, D-01)", () => {
  it("saalfelden: the manifest's clip and poster, with the registry's two strings", () => {
    const clip = mediaManifest['saalfelden-loop'];
    expect(clip).toBeDefined();
    const loop = regionLoop('saalfelden');
    expect(loop).toMatchObject({
      src: clip?.src,
      width: 1280,
      height: 720,
      title: regionById('saalfelden')?.loop?.title,
      description: regionById('saalfelden')?.loop?.description,
      poster: { src: clip?.poster.src, width: 1280, height: 720 },
    });
    for (const [set, type] of [
      [loop?.poster.srcSetAvif, 'avif'],
      [loop?.poster.srcSetWebp, 'webp'],
    ] as const) {
      expect(set).toMatch(
        new RegExp(
          [640, 1088, 1280]
            .map((w) => `/media/saalfelden-loop-poster-${w}\\.[0-9a-f]{10}\\.${type} ${w}w`)
            .join(', ')
            .replace(/^/, '^')
            .replace(/$/, '$')
        )
      );
    }
  });

  it.each(['ortler', 'zermatt'])('%s: a known region without a loop has none', (id) => {
    expect(regionLoop(id)).toBeUndefined();
  });

  it('throws RangeError for an id that is not in the registry', () => {
    expect(() => regionLoop('nowhere')).toThrow(RangeError);
    expect(() => regionLoop('Saalfelden')).toThrow(/Saalfelden/);
  });

  it.each([
    ['no-such-clip', 'is not in the manifest'],
    ['coin-flip-toss', 'has no poster variants'],
  ])(
    'throws at module load, naming the region, the clip and both files, for %s, which %s',
    async (clip) => {
      await jest.isolateModulesAsync(async () => {
        jest.doMock('@/data/regions/regions.json', () => {
          const actual = jest.requireActual<{ schemaVersion: 1; regions: { id: string }[] }>(
            '@/data/regions/regions.json'
          );
          return {
            ...actual,
            regions: actual.regions.map((r) =>
              r.id === 'zermatt'
                ? { ...r, loop: { clip, title: 'A title', description: 'A description.' } }
                : r
            ),
          };
        });
        let error: unknown;
        try {
          await import('@/lib/regions');
        } catch (e) {
          error = e;
        } finally {
          // doMock outlives isolateModulesAsync; the next row loads the committed registry.
          jest.dontMock('@/data/regions/regions.json');
        }
        expect(error).toBeInstanceOf(Error);
        const { message } = error as Error;
        expect(message).toContain(`region zermatt names loop clip ${clip}`);
        expect(message).toContain('data/regions/regions.json');
        expect(message).toContain('data/generated/media-manifest.ts');
      });
    }
  );

  it('loads cleanly with the committed registry (the throws above are the mock, not the data)', async () => {
    await jest.isolateModulesAsync(async () => {
      const mod: RegionsModule = await import('@/lib/regions');
      expect(mod.regionLoop('saalfelden')?.src).toBe(mediaManifest['saalfelden-loop']?.src);
    });
  });
});

/** The generated plates by id, as the region card reads them. */
const PLATE_HEROES = plates as Readonly<
  Record<string, { assets: { contours: { hero: string } } } | undefined>
>;

describe("each region's contour field (17 D-12; 17-REVIEW IN-01)", () => {
  it.each(regionIds.map((id) => [id]))(
    "%s: regionContourSrc is its plate's hero contour SVG",
    (id) => {
      const plate = regionById(id)?.plate;
      if (!plate) throw new Error(`regions.test: ${id} has no plate`);
      const hero = PLATE_HEROES[plate]?.assets.contours.hero;
      expect(hero).toMatch(/^\/terrain\/[a-z0-9.-]+\.svg$/);
      expect(regionContourSrc(id)).toBe(hero);
    }
  );

  it('throws RangeError for an id that is not in the registry', () => {
    expect(() => regionContourSrc('nowhere')).toThrow(RangeError);
    expect(() => regionContourSrc('Zermatt')).toThrow(/Zermatt/);
  });

  it('throws at module load, naming the region, the plate and data/regions/regions.json, for a plate with no generated sheet', async () => {
    await jest.isolateModulesAsync(async () => {
      jest.doMock('@/data/regions/regions.json', () => {
        const actual = jest.requireActual<{ schemaVersion: 1; regions: { id: string }[] }>(
          '@/data/regions/regions.json'
        );
        return {
          ...actual,
          regions: actual.regions.map((r) =>
            r.id === 'ortler' ? { ...r, plate: 'no-such-plate' } : r
          ),
        };
      });
      let error: unknown;
      try {
        await import('@/lib/regions');
      } catch (e) {
        error = e;
      } finally {
        // doMock outlives isolateModulesAsync; the next row loads the committed registry.
        jest.dontMock('@/data/regions/regions.json');
      }
      expect(error).toBeInstanceOf(Error);
      expect((error as Error).message).toMatch(/ortler/);
      expect((error as Error).message).toMatch(/no-such-plate/);
      expect((error as Error).message).toContain('data/regions/regions.json');
    });
  });
});

/**
 * D-03: a region id never collides with a photo slug or a reserved segment.
 *
 * A region id is a public URL segment (/photos/regions/<id>) beside the photo
 * slugs (/photos/<slug>) and the static segments under /photos. Once indexed,
 * the choice is one-way: renaming an id or a slug changes a public URL, so a
 * collision must fail here before any plan publishes it.
 *
 * The reserved set is 'regions', the proxy's NEUTRAL_SLUG (the slug a 404 is
 * rendered under), 'opengraph-image' (the per-photo OG card segment), and the
 * name of every directory under app/(site)/photos that adds a static URL
 * segment. That last part is read from the file system at test time, never
 * typed: a new static directory joins the set with no edit here. Directories
 * whose names start with '[' (dynamic segments), '@' (parallel-route slots) or
 * '(' (route groups) add no static segment and are skipped.
 *
 * Photo slugs are every editorial slug (one per generated photo), the published
 * set, independent of which photos the light table shows.
 */
describe('D-03: region ids never collide with a photo slug or a reserved segment', () => {
  const PHOTOS_DIR = path.join(process.cwd(), 'app', '(site)', 'photos');

  /** Directory names under app/(site)/photos that are static URL segments. */
  const staticSegments = fs
    .readdirSync(PHOTOS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !/^[[@(]/.test(entry.name))
    .map((entry) => entry.name);

  const reserved = [...new Set(['regions', NEUTRAL_SLUG, 'opengraph-image', ...staticSegments])];
  const editorialSlugs = Object.values(editorial).map((e) => e.slug);

  /**
   * Every value that appears in more than one of the named lists, with the
   * names of the lists it appears in (in the order given), sorted by value.
   */
  function collisions(lists: Record<string, readonly string[]>): { value: string; in: string[] }[] {
    const seen = new Map<string, string[]>();
    for (const [name, values] of Object.entries(lists)) {
      for (const value of new Set(values)) {
        seen.set(value, [...(seen.get(value) ?? []), name]);
      }
    }
    return [...seen]
      .filter(([, names]) => names.length > 1)
      .map(([value, names]) => ({ value, in: names }))
      .sort((a, b) => (a.value < b.value ? -1 : a.value > b.value ? 1 : 0));
  }

  it('reads the static segments from the file system (it sees the regions directory)', () => {
    expect(staticSegments).toContain('regions');
    expect(reserved).toEqual(expect.arrayContaining(['regions', NEUTRAL_SLUG, 'opengraph-image']));
  });

  it('has no duplicate region id and no duplicate photo slug', () => {
    expect(new Set(regionIds).size).toBe(regionIds.length);
    expect(new Set(editorialSlugs).size).toBe(editorialSlugs.length);
  });

  it('keeps region ids, photo slugs and reserved segments pairwise disjoint', () => {
    expect(
      collisions({ 'region ids': regionIds, 'photo slugs': editorialSlugs, reserved })
    ).toEqual([]);
  });

  it('reports a region id equal to a photo slug (the check can fail)', () => {
    const slug = editorialSlugs[0];
    expect(
      collisions({ 'region ids': [...regionIds, slug], 'photo slugs': editorialSlugs })
    ).toEqual([{ value: slug, in: ['region ids', 'photo slugs'] }]);
  });

  it('reports a photo slug equal to a reserved segment', () => {
    expect(collisions({ 'photo slugs': [...editorialSlugs, NEUTRAL_SLUG], reserved })).toEqual([
      { value: NEUTRAL_SLUG, in: ['photo slugs', 'reserved'] },
    ]);
  });
});

describe('regions west to east (D-01; REGION-01 ordering and empty)', () => {
  it('orders every registry region by the centre u of its overview outline', () => {
    expect(regionsWestToEast().map((r) => r.id)).toEqual(['zermatt', 'ortler', 'saalfelden']);
    expect([...regionsWestToEast().map((r) => r.id)].sort()).toEqual([...regionIds].sort());
  });

  it('leaves the registry export in registry order', () => {
    regionsWestToEast();
    expect(regions.map((r) => r.id)).toEqual(['ortler', 'saalfelden', 'zermatt']);
  });

  it('breaks a tie in centre u by id ascending, whatever the input order', () => {
    const square = (u: number) => [
      { u: u - 0.01 },
      { u: u + 0.01 },
      { u: u + 0.01 },
      { u: u - 0.01 },
    ];
    const list = [
      { id: 'c', corners: square(0.5) },
      { id: 'a', corners: square(0.5) },
      { id: 'w', corners: square(0.1) },
      { id: 'b', corners: [{ u: 0.5 }] },
    ];
    expect(regionsWestToEastIn(list).map((e) => e.id)).toEqual(['w', 'a', 'b', 'c']);
    expect(regionsWestToEastIn([...list].reverse()).map((e) => e.id)).toEqual(['w', 'a', 'b', 'c']);
    expect(list.map((e) => e.id)).toEqual(['c', 'a', 'w', 'b']);
  });

  it('throws a RangeError naming an entry with no outline (missing or empty)', () => {
    const ok = { id: 'zermatt', corners: [{ u: 0.2 }] };
    expect(() => regionsWestToEastIn([ok, { id: 'nowhere', corners: undefined }])).toThrow(
      new RangeError('regionsWestToEast: nowhere has no overview outline')
    );
    expect(() => regionsWestToEastIn([{ id: 'hollow', corners: [] }, ok])).toThrow(RangeError);
    expect(() => regionsWestToEastIn([{ id: 'hollow', corners: [] }])).toThrow(/hollow/);
  });

  it('returns an empty list for an empty input', () => {
    expect(regionsWestToEastIn([])).toEqual([]);
  });
});

describe('the next-region chain (18-06; D-01, D-11; REGION-02 ordering and empty)', () => {
  it('follows west to east and wraps from the last region to the first', () => {
    expect(nextRegion('zermatt')?.id).toBe('ortler');
    expect(nextRegion('ortler')?.id).toBe('saalfelden');
    expect(nextRegion('saalfelden')?.id).toBe('zermatt');
  });

  it('visits every region once before returning to the start', () => {
    const seen: string[] = [];
    let id = regionsWestToEast()[0].id;
    for (let i = 0; i < regionIds.length; i++) {
      seen.push(id);
      id = nextRegion(id)!.id;
    }
    expect(id).toBe(seen[0]);
    expect([...seen].sort()).toEqual([...regionIds].sort());
  });

  it('throws a RangeError for an unknown or wrong-case id', () => {
    expect(() => nextRegion('nowhere')).toThrow(
      new RangeError('nextRegion: nowhere is not a registry region')
    );
    expect(() => nextRegion('Zermatt')).toThrow(RangeError);
  });

  it('nextRegionIn: a one-region list has no next region; two regions point at each other', () => {
    expect(nextRegionIn([{ id: 'solo' }], 'solo')).toBeUndefined();
    const pair = [{ id: 'w' }, { id: 'e' }];
    expect(nextRegionIn(pair, 'w')?.id).toBe('e');
    expect(nextRegionIn(pair, 'e')?.id).toBe('w');
    expect(() => nextRegionIn(pair, 'x')).toThrow(RangeError);
    expect(() => nextRegionIn([], 'x')).toThrow(RangeError);
  });

  it('regionNumber is the 1-based place west to east', () => {
    expect(regionNumber('zermatt')).toBe(1);
    expect(regionNumber('ortler')).toBe(2);
    expect(regionNumber('saalfelden')).toBe(3);
    expect(() => regionNumber('nowhere')).toThrow(
      new RangeError('regionNumber: nowhere is not a registry region')
    );
  });
});

describe("the viewer set: one region's series (18-15; LBOX-09, D-12)", () => {
  /** The series' slugs and its neighbour chain: each view's prevSlug and nextSlug stay inside it. */
  function expectChain(
    set: readonly { slug: string; prevSlug: string | null; nextSlug: string | null }[]
  ) {
    set.forEach((v, i) => {
      expect(v.prevSlug).toBe(i > 0 ? set[i - 1].slug : null);
      expect(v.nextSlug).toBe(i < set.length - 1 ? set[i + 1].slug : null);
    });
  }

  it.each(Object.values(SLUGS).map((slug) => [slug]))(
    "%s (a v2.0 photo) steps within Zermatt's seven, in sequence order",
    (slug) => {
      const view = viewBySlug(slug);
      const set = regionViewerSet(view.id);
      expect(set).toBe(regionPhotoViews('zermatt'));
      expect(set).toHaveLength(7);
      expect(set.map((v) => v.slug)).toContain(slug);
      expectChain(set);
    }
  );

  it.each(
    publishedViews
      .filter((v) => regionOfPhoto(v.id) === 'ortler' || regionOfPhoto(v.id) === 'saalfelden')
      .map((v) => [v.slug, v.id, regionOfPhoto(v.id) ?? ''])
  )("%s steps within its own region's series", (_slug, id, region) => {
    const set = regionViewerSet(id);
    expect(set).toBe(regionPhotoViews(region));
    expect(set.length).toBeGreaterThan(1);
    expectChain(set);
  });

  it('puts every published photo in its own set exactly once, and the sets cover them all', () => {
    expect(publishedViews).toHaveLength(11);
    const covered = new Set<string>();
    for (const view of publishedViews) {
      const set = regionViewerSet(view.id);
      expect(set.filter((v) => v.slug === view.slug)).toHaveLength(1);
      for (const v of set) covered.add(v.slug);
    }
    expect([...covered].sort()).toEqual(publishedViews.map((v) => v.slug).sort());
  });

  it('throws a RangeError naming an unknown photo id', () => {
    expect(() => regionViewerSet('no-such-photo')).toThrow(
      new RangeError('regionViewerSet: photo no-such-photo has no registry region')
    );
  });
});

describe('one photo model: the region series and the published views (18-26; D-27)', () => {
  it('puts every published photo in exactly one region series', () => {
    expect(publishedViews).toHaveLength(11);
    for (const view of publishedViews) {
      const holders = regionIds.filter((id) =>
        regionPhotoViews(id).some((v) => v.slug === view.slug)
      );
      expect({ slug: view.slug, regions: holders }).toEqual({
        slug: view.slug,
        regions: [regionOfPhoto(view.id)],
      });
    }
  });

  it.each(Object.values(SLUGS).map((slug) => [slug]))(
    '%s (a v2.0 photo) resolves through photoBySlug to its published view',
    (slug) => {
      const published = publishedViews.find((v) => v.slug === slug);
      expect(published).toBeDefined();
      expect(photoBySlug(slug)).toBe(published);
    }
  );
});

describe("a photo page's way back (18-17; D-09, T-18-37)", () => {
  it.each(publishedViews.map((v) => [v.slug, v.id] as const))(
    '%s leads back to its own region page, by the bare region name',
    (_slug, id) => {
      const regionId = regionOfPhoto(id);
      if (regionId === undefined) throw new Error(`regions.test: ${id} has no region`);
      const region = regionById(regionId)!;
      expect(photoBack(id)).toEqual({ href: `/photos/regions/${region.id}`, name: region.name });
    }
  );

  it('the v2.0 four lead back to Zermatt, not to /photos (D-09)', () => {
    for (const slug of Object.values(SLUGS)) {
      expect(photoBack(viewBySlug(slug).id)).toEqual({
        href: '/photos/regions/zermatt',
        name: 'Zermatt',
      });
    }
  });

  it('throws a RangeError naming an unknown photo id (never a URL-built fallback)', () => {
    expect(() => photoBack('no-such-photo')).toThrow(
      new RangeError('photoBack: photo no-such-photo has no registry region')
    );
  });
});

describe("each region's end-of-series card (18-16; LBOX-09, D-12, D-11)", () => {
  /** A region's card facts as the FactsLine parts. */
  const parts = (id: string) => {
    const { count, range, years } = regionCardFacts(id);
    return [count, range, years];
  };

  it("Zermatt's card: heading, facts, the Ortler sign and the live sentence", () => {
    expect(regionEndCard('zermatt')).toEqual({
      regionName: 'Zermatt',
      heading: 'End of the Zermatt series',
      facts: parts('zermatt'),
      next: { heading: 'Ortler, Italy', href: '/photos/regions/ortler', facts: parts('ortler') },
      allHref: '/photos',
      announcement: 'End of the Zermatt series. Next region: Ortler, Italy.',
    });
    expect(regionEndCard('zermatt').facts).toEqual(['7 photographs', '1,617–2,928 m', '2019–2024']);
  });

  it('the last region west to east wraps to the first (Saalfelden to Zermatt)', () => {
    const card = regionEndCard('saalfelden');
    expect(card.next?.href).toBe('/photos/regions/zermatt');
    expect(card.next?.heading).toBe('Zermatt, Switzerland');
    expect(card.announcement).toBe(
      'End of the Saalfelden series. Next region: Zermatt, Switzerland.'
    );
  });

  it('every card leads to nextRegion and names it in the sentence', () => {
    for (const { id } of regionsWestToEast()) {
      const card = regionEndCard(id);
      const next = nextRegion(id)!;
      expect(card.next?.href).toBe(`/photos/regions/${next.id}`);
      expect(card.announcement).toBe(`${card.heading}. Next region: ${card.next?.heading}.`);
    }
  });

  it('a one-region list: no next region and a one-sentence announcement (UI E7 empty)', () => {
    const solo = regionsWestToEast().filter((r) => r.id === 'ortler');
    const card = regionEndCardIn(solo, 'ortler');
    expect(card.next).toBeNull();
    expect(card.announcement).toBe('End of the Ortler series.');
    expect(card.allHref).toBe('/photos');
  });

  it('throws a RangeError for an unknown id', () => {
    expect(() => regionEndCard('nowhere')).toThrow(
      new RangeError('regionEndCard: nowhere is not a registry region')
    );
  });
});

/**
 * The Alps overview sheet's input (18-23; REGION-01, UI E1/partial and empty).
 * Every region, in regionsWestToEast order, reaches the sheet with its overview
 * outline (four uv corners, the sheet-index rectangle) and its marker number
 * (the list badge's number). A region missing either would render without its
 * rectangle or marker, so it throws instead, naming the region.
 */
describe("the overview sheet's input (18-23; REGION-01, UI E1/partial)", () => {
  const input = overviewSheetInput();

  it('has every region west to east, numbered 1..N like regionNumber, with its four outline corners', () => {
    expect(input.regions.map((r) => r.id)).toEqual(regionsWestToEast().map((r) => r.id));
    expect(input.regions.map((r) => r.id)).toEqual(['zermatt', 'ortler', 'saalfelden']);
    for (const r of input.regions) {
      expect(r.number).toBe(regionNumber(r.id));
      const outline = overview.outlines.find((o) => o.region === r.id);
      expect(outline).toBeDefined();
      expect(r.corners).toHaveLength(4);
      expect(r.corners).toEqual(outline!.corners);
      for (const c of r.corners) {
        expect(c.u).toBeGreaterThanOrEqual(0);
        expect(c.u).toBeLessThanOrEqual(1);
        expect(c.v).toBeGreaterThanOrEqual(0);
        expect(c.v).toBeLessThanOrEqual(1);
      }
    }
  });

  it("gives each plate the region's short name and its photo count", () => {
    expect(input.regions.map((r) => [r.name, r.count])).toEqual([
      ['Zermatt', '7 photographs'],
      ['Ortler', '2 photographs'],
      ['Saalfelden', '2 photographs'],
    ]);
    for (const r of input.regions) expect(r.count).toBe(regionCardFacts(r.id).count);
  });

  it("prints every reference summit's stored height plainly, Triglav's included (18-01 P6)", () => {
    expect(input.summits.map((s) => `${s.name} ${s.height}`)).toEqual([
      'Dufourspitze 4,634 m',
      'Mont Blanc 4,806 m',
      'Grossglockner 3,798 m',
      'Zugspitze 2,962 m',
      'Triglav 2,864 m',
    ]);
    expect(input.summits.map((s) => [s.u, s.v])).toEqual(
      overview.summits.map((s) => [s.uv.u, s.uv.v])
    );
    expect(input.summits.find((s) => s.name === 'Triglav')?.height).toBe('2,864 m');
    expect(input.summits.every((s) => !s.height.includes('approx'))).toBe(true);
  });

  it('throws a RangeError naming a region whose outline does not have four corners', async () => {
    await jest.isolateModulesAsync(async () => {
      jest.doMock('@/data/generated/overview', () => {
        const actual = jest.requireActual<{ overview: typeof overview }>(
          '@/data/generated/overview'
        );
        return {
          overview: {
            ...actual.overview,
            outlines: actual.overview.outlines.map((o) =>
              o.region === 'ortler' ? { ...o, corners: o.corners.slice(0, 3) } : o
            ),
          },
        };
      });
      try {
        const mod = await import('@/lib/regions');
        expect(() => mod.overviewSheetInput()).toThrow(RangeError);
        expect(() => mod.overviewSheetInput()).toThrow(/ortler/);
      } finally {
        jest.dontMock('@/data/generated/overview');
      }
    });
  });

  it('throws a RangeError naming a region with no overview outline at all', async () => {
    await jest.isolateModulesAsync(async () => {
      jest.doMock('@/data/generated/overview', () => {
        const actual = jest.requireActual<{ overview: typeof overview }>(
          '@/data/generated/overview'
        );
        return {
          overview: {
            ...actual.overview,
            outlines: actual.overview.outlines.filter((o) => o.region !== 'saalfelden'),
          },
        };
      });
      try {
        const mod = await import('@/lib/regions');
        expect(() => mod.overviewSheetInput()).toThrow(RangeError);
        expect(() => mod.overviewSheetInput()).toThrow(/saalfelden/);
      } finally {
        jest.dontMock('@/data/generated/overview');
      }
    });
  });
});

/**
 * The results are written out on purpose. A new photo can give a region the switch
 * or a filter without another line of code. When this turns red, look at that
 * region's page with ?layout=grid, read Contract 4 of 22-UI-SPEC.md, and check
 * whether its baseline pictures (e2e/visual) need an update; then edit the row.
 */
describe('the layout switch and the filters on the live regions (22-10; PHOTO-09, D-20)', () => {
  const LIVE: readonly [id: string, hasSwitch: boolean, filters: readonly string[]][] = [
    ['zermatt', true, []],
    ['ortler', false, []],
    ['saalfelden', false, []],
  ];

  it.each(LIVE)('%s: switch %s, filters %j', (id, hasSwitch, filters) => {
    const state = regionLayoutView({
      base: '/base',
      photos: regionPhotoTags(id),
      params: { layout: 'grid' },
    });
    expect(state.offersSheet).toBe(hasSwitch);
    expect(state.filters.map((filter) => filter.key)).toEqual(filters);
  });

  it('are all named above', () => {
    expect(LIVE.map(([id]) => id).sort()).toEqual([...regionIds].sort());
  });
});

describe('regionPhotoTags (22-10; D-17)', () => {
  it.each(regionIds.map((id) => [id]))('%s: one entry per photo, in view order', (id) => {
    const views = regionPhotoViews(id);
    const tags = regionPhotoTags(id);
    expect(tags.map((tag) => tag.slug)).toEqual(views.map((view) => view.slug));
    expect(tags.map((tag) => tag.year)).toEqual(views.map((view) => String(view.years)));
  });

  it("Zermatt's film scan alone has no season", () => {
    const views = regionPhotoViews('zermatt');
    const without = regionPhotoTags('zermatt').filter((tag) => tag.season === null);
    expect(without.map((tag) => tag.slug)).toEqual(
      views.filter((view) => view.strip.filmLine !== null).map((view) => view.slug)
    );
    expect(without).toHaveLength(1);
  });

  it.each(['nowhere', 'Zermatt', ''])('throws for %j, which is no region', (id) => {
    expect(() => regionPhotoTags(id)).toThrow(RangeError);
  });
});
