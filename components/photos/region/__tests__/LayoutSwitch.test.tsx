/**
 * The layout switch and the heading row around it (22-07; REGION-09, D-13, D-15;
 * 22-UI-SPEC Contract 3 "The switch", "Heading row", "Count line"). next/link is
 * mocked to a plain anchor that records its props, because the navigation props
 * leave no trace in the HTML. What a press does is a browser matter
 * (e2e/photos-region.spec.ts, "Region layout switch").
 */
import type { ComponentProps } from 'react';
import type Link from 'next/link';
import { render, within } from '@testing-library/react';
import LayoutSwitch from '../LayoutSwitch';
import RegionSequence, { sequenceCountLabel } from '../RegionSequence';
import { regionIds, regionPhotoViews } from '@/lib/regions';
import { LAYOUT_SWITCH } from '@/lib/view-transition-names';

type LinkProps = ComponentProps<typeof Link>;

const mockLinks: LinkProps[] = [];
jest.mock('next/link', () => ({
  __esModule: true,
  default: (props: LinkProps) => {
    mockLinks.push(props);
    return (
      <a
        href={String(props.href)}
        className={props.className}
        aria-current={props['aria-current']}
        data-photo-id={(props as { 'data-photo-id'?: string })['data-photo-id']}
      >
        {props.children}
      </a>
    );
  },
}));

beforeEach(() => {
  mockLinks.length = 0;
});

const HREFS = { sequenceHref: '/base', sheetHref: '/base?layout=grid' };

describe('LayoutSwitch (D-13, D-15)', () => {
  it.each([
    ['sequence', 'Sequence'],
    ['grid', 'Contact sheet'],
  ] as const)(
    'layout %s: a named group of two links, and only "%s" is current',
    (layout, current) => {
      const { getByRole } = render(<LayoutSwitch layout={layout} {...HREFS} />);
      const links = within(getByRole('group', { name: 'Photograph layout' })).getAllByRole('link');
      expect(links.map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
        ['Sequence', '/base'],
        ['Contact sheet', '/base?layout=grid'],
      ]);
      expect(
        links.filter((a) => a.getAttribute('aria-current') === 'true').map((a) => a.textContent)
      ).toEqual([current]);
      expect(links.filter((a) => a.hasAttribute('aria-current'))).toHaveLength(1);
      // Never by colour alone: the current choice also has the accent bar.
      for (const a of links) {
        expect(a.className.includes('after:bg-accent')).toBe(a.textContent === current);
      }
    }
  );

  it('both links replace the entry, keep the scroll position, prefetch nothing and carry the one transition type', () => {
    render(<LayoutSwitch layout="sequence" {...HREFS} />);
    expect(mockLinks).toHaveLength(2);
    for (const props of mockLinks) {
      expect(props).toMatchObject({
        replace: true,
        scroll: false,
        prefetch: false,
        transitionTypes: [LAYOUT_SWITCH],
      });
    }
  });
});

const COUNT_CLASS = 'font-mono text-sm text-ink-muted';

/** The band of a region, its count line and its heading row. */
function headingRow(id: string, layout?: 'grid') {
  const { container } = render(<RegionSequence id={id} params={layout ? { layout } : {}} />);
  const band = container.querySelector('section[data-region-sequence]') as HTMLElement;
  const row = band.querySelector('h2')!.parentElement!.parentElement!;
  return { band, row, count: band.querySelector('[data-sequence-count]') as HTMLElement };
}

describe('the heading row of a region with a contact sheet (Zermatt)', () => {
  it.each([
    [undefined, 'Sequence', ', shown as a sequence'],
    ['grid', 'Contact sheet', ', shown as a contact sheet'],
  ] as const)(
    'layout %s: the switch shows "%s", and the count line is a status that ends with "%s"',
    (layout, current, ending) => {
      const { band, row, count } = headingRow('zermatt', layout);
      const group = within(row).getByRole('group', { name: 'Photograph layout' });
      expect(group.querySelector('[aria-current="true"]')?.textContent).toBe(current);
      expect(
        within(row)
          .getAllByRole('link')
          .map((a) => a.textContent)
      ).toEqual(['Sequence', 'Contact sheet', 'Skip to next region']);

      // One live region, read as a whole; the visible text is the same in both layouts.
      expect([...band.querySelectorAll('[role="status"], [aria-live]')]).toEqual([count]);
      expect(count).toHaveAttribute('role', 'status');
      expect(count).toHaveAttribute('aria-atomic', 'true');
      expect(count.querySelector('[data-count-text]')?.textContent).toBe(
        '7 photographs, lowest first'
      );
      expect(count.textContent).toBe(`7 photographs, lowest first${ending}`);
      expect(count.querySelector('.sr-only')?.textContent).toBe(ending);
    }
  );
});

describe('the heading row of a region without a contact sheet', () => {
  const small = regionIds.filter((id) => id !== 'zermatt');

  it('covers Ortler and Saalfelden', () => {
    expect([...small].sort()).toEqual(['ortler', 'saalfelden']);
  });

  it.each(small.map((id) => [id]))('%s: the row it had, no switch and no live region', (id) => {
    const { band, row, count } = headingRow(id, 'grid');
    expect(within(band).queryByRole('group')).toBeNull();
    expect([...band.querySelectorAll('[role="status"], [aria-live]')]).toEqual([]);
    expect(count.outerHTML).toBe(
      `<p data-sequence-count="" class="${COUNT_CLASS}">${sequenceCountLabel(regionPhotoViews(id).length)}</p>`
    );
    expect(row.children).toHaveLength(2);
    expect(row.lastElementChild).toBe(
      within(band).getByRole('link', { name: 'Skip to next region' })
    );
  });
});
