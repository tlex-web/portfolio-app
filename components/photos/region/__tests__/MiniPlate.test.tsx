/**
 * The mini plate above the altimeter rail (22-04; REGION-08, D-05, D-06, D-08,
 * D-09; 22-UI-SPEC Contract 2): the server markup of every registry region,
 * built the way RegionSequence builds it (regionPlateSheet), and the generated
 * stylesheet for every photo count the rail takes. The synthetic sheets change
 * only the pins of the plain props.
 *
 * The numbers here (the 160 px plate, 8 px to its edge, 40 and 45 rem) are the
 * UI-SPEC's, not the source's, so a wrong constant cannot confirm itself. What
 * a browser decides (the lit spot per photo, the fade, low windows, the
 * stacking) is in e2e/photos-region.spec.ts, "Region mini plate".
 */
import { render } from '@testing-library/react';
import MiniPlate, { miniPlateCss } from '@/components/photos/region/MiniPlate';
import { plateGroups } from '@/lib/photos/plate-layout';
import {
  type RegionPlateSheet,
  regionIds,
  regionPhotoViews,
  regionPlateSheet,
} from '@/lib/regions';

/** The plate's side and the space every spot keeps from its edge (22-UI-SPEC, E2 overflow). */
const SIDE_PX = 160;
const EDGE_PX = 8;

function renderMini(sheet: RegionPlateSheet) {
  const { container } = render(<MiniPlate sheet={sheet} />);
  const plate = container.querySelector('[data-mini-plate]') as HTMLElement;
  const spots = [...container.querySelectorAll<HTMLElement>('[data-mini-spot]')];
  return { container, plate, spots };
}

/** A spot's photo numbers, as its hook spells them. */
const numbersOf = (spot: Element) =>
  (spot.getAttribute('data-mini-spot') ?? '').split(' ').map(Number);

/** A spot's dashed rings: four dashes on a path length of 8. */
const ringsOf = (spot: Element) =>
  [...spot.querySelectorAll('circle')].filter(
    (c) => c.getAttribute('pathLength') === '8' && c.getAttribute('stroke-dasharray') === '1 1'
  );

describe.each(regionIds)('MiniPlate for %s (REGION-08)', (id) => {
  it('draws one spot per group of plateGroups, at its true position', () => {
    const sheet = regionPlateSheet(id);
    const groups = plateGroups(sheet.pins);
    const { spots } = renderMini(sheet);
    expect(groups.length).toBeGreaterThan(0);
    expect(spots).toHaveLength(groups.length);
    spots.forEach((spot, i) => {
      expect(parseFloat(spot.style.left)).toBeCloseTo(groups[i].u * 100, 6);
      expect(parseFloat(spot.style.top)).toBeCloseTo(groups[i].v * 100, 6);
      expect(spot.style.left).toMatch(/%$/);
      expect(spot.style.top).toMatch(/%$/);
    });
  });

  it("names each spot's photos by their place in the sequence, every photo exactly once", () => {
    const sheet = regionPlateSheet(id);
    const { spots } = renderMini(sheet);
    expect(spots.map(numbersOf)).toEqual(
      plateGroups(sheet.pins).map((g) => g.pins.map((p) => p.n))
    );
    expect(spots.flatMap(numbersOf).sort((a, b) => a - b)).toEqual(
      regionPhotoViews(id).map((_, i) => i + 1)
    );
  });

  it('dashes both marks of a spot exactly where its group is approximate', () => {
    const sheet = regionPlateSheet(id);
    const { spots } = renderMini(sheet);
    plateGroups(sheet.pins).forEach((g, i) => {
      expect(spots[i].hasAttribute('data-approximate')).toBe(g.approximate);
      expect(ringsOf(spots[i])).toHaveLength(g.approximate ? 2 : 0);
      expect(spots[i].querySelectorAll('[data-mini-current]')).toHaveLength(1);
      expect(spots[i].children).toHaveLength(2);
    });
  });

  it('keeps every spot at least 8 px inside the 160 px plate (UI E2 overflow)', () => {
    const { plate, spots } = renderMini(regionPlateSheet(id));
    expect(plate).toHaveClass('size-40');
    expect(spots.length).toBeGreaterThan(0);
    for (const spot of spots) {
      for (const side of [spot.style.left, spot.style.top]) {
        const px = (parseFloat(side) / 100) * SIDE_PX;
        expect(px).toBeGreaterThanOrEqual(EDGE_PX);
        expect(px).toBeLessThanOrEqual(SIDE_PX - EDGE_PX);
      }
    }
  });

  it('holds nothing focusable, no id, no hook of the big plate and no class that clips (D-06)', () => {
    const { container, spots } = renderMini(regionPlateSheet(id));
    expect(spots.length).toBeGreaterThan(0);
    expect(
      container.querySelectorAll('a, button, input, select, textarea, video, [tabindex], [id]')
    ).toHaveLength(0);
    expect(container.innerHTML).not.toMatch(/data-plate-|data-photo-id|overflow-/);
  });

  it("draws the region's hero contours and carries the stylesheet for its photo count", () => {
    const sheet = regionPlateSheet(id);
    const { plate } = renderMini(sheet);
    expect(plate.querySelector('.bg-contour')?.getAttribute('style')).toContain(
      sheet.contours.assets.contours.hero
    );
    expect(plate.querySelector('style')?.textContent).toBe(miniPlateCss(sheet.pins.length));
    expect(plate.querySelector('img')).toBeNull();
  });
});

describe('MiniPlate: a spot that two photos share (UI E2 partial)', () => {
  const pin = (n: number, approximate: boolean) => ({
    slug: `made-up-${n}`,
    n,
    u: 0.5,
    v: 0.5,
    approximate,
  });
  const at = (...flags: boolean[]): RegionPlateSheet => ({
    ...regionPlateSheet(regionIds[0]),
    pins: flags.map((f, i) => pin(i + 1, f)),
  });

  it('is drawn as exact when one of its photos is exact, in either order', () => {
    for (const sheet of [at(true, false), at(false, true)]) {
      const { spots, container } = renderMini(sheet);
      expect(spots.map(numbersOf)).toEqual([[1, 2]]);
      expect(spots[0]).not.toHaveAttribute('data-approximate');
      expect(container.querySelector('circle')).toBeNull();
    }
  });

  it('is drawn dashed only when every one of its photos is approximate', () => {
    const { spots } = renderMini(at(true, true));
    expect(spots.map(numbersOf)).toEqual([[1, 2]]);
    expect(spots[0]).toHaveAttribute('data-approximate');
    expect(ringsOf(spots[0])).toHaveLength(2);
  });
});

describe('miniPlateCss (T-22-09: integers and fixed selectors only)', () => {
  const LIT = String.raw`\[data-rail-current="\d+"\] \[data-mini-spot~="\d+"\] \[data-mini-current\]`;
  const SHAPE = new RegExp(
    [
      String.raw`^\[data-mini-plate\]\{display:none\}`,
      String.raw`@media \(min-height:(\d+)rem\)\{\[data-mini-plate\]\{display:block\}\}`,
      String.raw`\[data-mini-current\]\{opacity:0\}`,
      String.raw`(${LIT}(?:,\n${LIT})*)\{opacity:1\}$`,
    ].join('\n')
  );

  it.each(Array.from({ length: 16 }, (_, i) => [i + 1] as const))(
    '%i photos: the whole text has the fixed shape, with one selector per photo',
    (n) => {
      const match = SHAPE.exec(miniPlateCss(n));
      expect(match).not.toBeNull();
      expect(Number(match![1])).toBe(n <= 13 ? 40 : 45);
      const pairs = [...match![2].matchAll(/current="(\d+)"\] \[data-mini-spot~="(\d+)"\]/g)];
      expect(pairs.map((m) => [Number(m[1]), Number(m[2])])).toEqual(
        Array.from({ length: n }, (_, i) => [i + 1, i + 1])
      );
    }
  );

  it('throws for a count the rail does not take', () => {
    for (const bad of [0, 17, 1.5]) expect(() => miniPlateCss(bad)).toThrow(RangeError);
  });
});
