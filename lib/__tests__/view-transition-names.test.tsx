/**
 * The view-transition name registry (22 D-22; T-22-02).
 *
 * A name mounted twice makes the browser skip the whole transition without an error,
 * so the rules are checked in the source and on the rendered page:
 *
 * - The source scan reads app/, components/, lib/ (skipping __tests__), proxy.ts and
 *   app/globals.css as text, comments removed. Every ViewTransition element must take
 *   its name from a builder of the registry, and nothing else may set a name. The BAD
 *   and GOOD snippets prove that the patterns still catch what they must.
 * - The table lists exactly the components that mount a name, with their families. A
 *   component mounts one when it renders ViewTransition itself or renders
 *   FigureTransition. FigureTransition.tsx has no row, because its caller owns the slug.
 * - No two rows can be mounted together with the same family, and the names built from
 *   every photo slug and every region id differ across all families.
 * - Zermatt's sequence and its contact sheet, rendered with ViewTransition mocked, each
 *   carry every photo's name once and in order, and no name at all while a photo is
 *   open: the three states of the region page in the table.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { ReactNode } from 'react';
import { render } from '@testing-library/react';
import RegionSequence from '@/components/photos/region/RegionSequence';
import type { RegionParams } from '@/lib/photos/region-layout';
import { photoHref, regionHref } from '@/lib/photos/routes';
import { publishedViews } from '@/lib/photos/view-model';
import { regionIds, regionPhotoViews } from '@/lib/regions';
import * as registry from '@/lib/view-transition-names';

const { photoTransitionName, TRANSITION_FAMILIES, TRANSITION_SURFACES } = registry;

jest.mock('react', () => {
  const actual = jest.requireActual<typeof import('react')>('react');
  return {
    ...actual,
    ViewTransition: ({ name, children }: { name?: string; children?: ReactNode }) => (
      <div data-vt-name={name}>{children}</div>
    ),
  };
});

let mockPathname = '/';
jest.mock('next/navigation', () => ({ usePathname: () => mockPathname }));

const ROOT = process.cwd();
const REGISTRY = 'lib/view-transition-names.ts';
const WRAPPER = 'components/photos/region/FigureTransition.tsx';
const toPosix = (p: string) => p.split(path.sep).join('/');

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === '__tests__' ? [] : walk(full);
    return /\.(?:tsx?|css)$/.test(entry.name) ? [full] : [];
  });
}

/** Block comments and whole-line `//` comments removed, as in client-graph.test.ts. */
const stripComments = (source: string) =>
  source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[ \t]*\/\/.*$/gm, '');

/** Every scanned file (repo-relative, forward slashes) and its text without comments. */
const SOURCES = new Map(
  [
    ...['app', 'components', 'lib'].flatMap((dir) => walk(path.join(ROOT, dir))),
    path.join(ROOT, 'proxy.ts'),
  ].map((f) => [toPosix(path.relative(ROOT, f)), stripComments(fs.readFileSync(f, 'utf8'))])
);

/** The builders by function name, e.g. photoTransitionName -> photo. */
const FAMILY_OF = new Map(
  Object.entries(TRANSITION_FAMILIES).map(([family, build]) => [build.name, family])
);

/** The text from `open` to the `close` that ends it, skipping nested braces. */
function upTo(text: string, from: number, close: '>' | '}'): string {
  let depth = 0;
  for (let i = from; i < text.length; i++) {
    if (depth === 0 && text[i] === close) return text.slice(from, i);
    if (text[i] === '{') depth++;
    else if (text[i] === '}') depth--;
  }
  return text.slice(from);
}

/** The value of each ViewTransition element's name prop: the expression in braces, or null. */
function nameValues(text: string): (string | null)[] {
  return [...text.matchAll(/<(?:\w+\.)?ViewTransition\b/g)].map((m) => {
    const tag = upTo(text, m.index + m[0].length, '>');
    const name = /(?<![\w-])name=\{/.exec(tag);
    return name ? upTo(tag, name.index + name[0].length, '}').trim() : null;
  });
}

/** The builder a name expression is one call of, e.g. `photoTransitionName(slug)`; else null. */
function builderOf(value: string | null): string | null {
  const call = /^(\w+)\((?:[^()]|\([^()]*\))*\)$/.exec(value ?? '');
  return call && FAMILY_OF.has(call[1]) ? call[1] : null;
}

/** What is wrong with the way a source text (comments removed) names its transitions. */
function problemsOf(text: string): string[] {
  const problems = nameValues(text)
    .filter((value) => builderOf(value) === null)
    .map((value) => `ViewTransition name={${value ?? ''}} is not a call of a registry builder`);
  if (/viewTransitionName|view-transition-name(?!s\b)/.test(text)) {
    problems.push('sets a transition name outside ViewTransition');
  }
  // Another name for the component, or createElement(ViewTransition), would hide it from the scan.
  const rest = text
    .replace(/<\/?(?:\w+\.)?ViewTransition\b/g, '')
    .replace(/^import\s*\{[^}]*\}\s*from\s*['"]react['"]/gm, (line) =>
      /\bViewTransition\s+as\b/.test(line) ? line : ''
    );
  if (/\bViewTransition\b/.test(rest))
    problems.push('uses ViewTransition other than as an element');
  return problems;
}

/** The families a component mounts: its own ViewTransition names, and FigureTransition's. */
function familiesIn(text: string): string[] {
  const own = nameValues(text).map((value) => FAMILY_OF.get(builderOf(value) ?? '') ?? 'unknown');
  const wrapped = /<FigureTransition\b/.test(text) ? familiesIn(SOURCES.get(WRAPPER) ?? '') : [];
  return [...new Set([...own, ...wrapped])].sort();
}

/** Pairs of rows that can be mounted at the same time with the same family. */
function clashes(rows: readonly registry.TransitionSurface[]): string[] {
  return rows.flatMap((a, i) =>
    rows
      .slice(i + 1)
      .filter(
        (b) =>
          a.page === b.page &&
          a.family === b.family &&
          (a.state === b.state || a.state === 'always' || b.state === 'always')
      )
      .map(
        (b) =>
          `${a.file} and ${b.file} both mount ${a.family} on ${a.page} (${a.state}, ${b.state})`
      )
  );
}

describe('the source scan (D-22)', () => {
  const BAD = [
    '<ViewTransition name={`photo-${slug}`} share="morph" default="none">',
    '<ViewTransition name="photo-riffelsee-reflection">',
    "<ViewTransition name={'photo-' + slug}>",
    '<ViewTransition name={name}>',
    '<ViewTransition default="none">',
    '<ViewTransition onEnter={() => done()} name={`photo-${slug}`}>',
    '<ViewTransition name={photoTransitionName(slug) + "-2"}>',
    '<ViewTransition name={otherName(slug)}>',
    '<React.ViewTransition name={`photo-${slug}`}>',
    "import { ViewTransition as VT } from 'react';",
    'createElement(ViewTransition, { name: `photo-${slug}` })',
    'style={{ viewTransitionName: `photo-${slug}` }}',
    'className="[view-transition-name:photo-1]"',
    '.cover { view-transition-name: cover; }',
  ];
  const GOOD = [
    '<ViewTransition name={photoTransitionName(slug)} share="morph" default="none">',
    '<ViewTransition key={current.slug} name={photoTransitionName(current.slug)}>',
    '<ViewTransition name={photoTransitionName(slugOf(view))}>',
    '<ViewTransition share={{ default: "morph" }} name={photoTransitionName(slug)}></ViewTransition>',
    "import {\n  ViewTransition,\n  useState,\n} from 'react';",
    "import { photoTransitionName } from '@/lib/view-transition-names';",
    '<FigureTransition slug={slug}>',
    '::view-transition-group(.morph) { animation-duration: 0s; }',
    '/* no view-transition-name here */',
    '// <ViewTransition name={`photo-${slug}`}>',
  ];

  it.each(BAD.map((s) => [s]))('catches %s', (snippet) => {
    expect(problemsOf(stripComments(snippet))).not.toEqual([]);
  });

  it.each(GOOD.map((s) => [s]))('allows %s', (snippet) => {
    expect(problemsOf(stripComments(snippet))).toEqual([]);
  });

  it('reads the app, component and lib sources, proxy.ts and the stylesheet, without tests', () => {
    for (const file of [REGISTRY, WRAPPER, 'proxy.ts', 'app/globals.css']) {
      expect([...SOURCES.keys()]).toContain(file);
    }
    expect([...SOURCES.keys()].some((f) => f.includes('/__tests__/'))).toBe(false);
  });

  it('finds no transition name that is not built by lib/view-transition-names.ts', () => {
    const found = [...SOURCES].flatMap(([file, text]) =>
      problemsOf(text).map((problem) => `${file}: ${problem}`)
    );
    expect(found).toEqual([]);
  });
});

describe('the table of surfaces (D-22)', () => {
  it('lists exactly the components that mount a name, each with its families', () => {
    const mounted = [...SOURCES]
      .filter(([file]) => file !== WRAPPER)
      .map(([file, text]) => [file, familiesIn(text)] as const)
      .filter(([, families]) => families.length > 0);
    const listed = new Map<string, Set<string>>();
    for (const { file, family } of TRANSITION_SURFACES) {
      listed.set(file, (listed.get(file) ?? new Set<string>()).add(family));
    }
    expect(Object.fromEntries(mounted)).toEqual(
      Object.fromEntries([...listed].map(([file, families]) => [file, [...families].sort()]))
    );
  });

  it('holds no two rows that mount one family on one page at the same time', () => {
    expect(clashes(TRANSITION_SURFACES)).toEqual([]);
  });

  it('would catch a second surface in the same state, and one beside a surface that is always there', () => {
    const [sequence, , photoPage] = TRANSITION_SURFACES;
    expect(clashes([sequence, { ...sequence, file: 'second.tsx' }])).toHaveLength(1);
    expect(clashes([photoPage, { ...photoPage, file: 'second.tsx', state: 'open' }])).toHaveLength(
      1
    );
    expect(clashes([sequence, { ...sequence, file: 'second.tsx', state: 'sheet' }])).toEqual([]);
  });

  it('lists every exported builder as a family', () => {
    const builders = Object.values(registry).filter((value) => typeof value === 'function');
    expect(builders.length).toBeGreaterThan(0);
    expect(new Set(Object.values(TRANSITION_FAMILIES))).toEqual(new Set(builders));
  });

  it('names a photo photo-<slug>', () => {
    expect(photoTransitionName('riffelsee-reflection')).toBe('photo-riffelsee-reflection');
  });

  it('builds a different name for every photo slug and region id in every family', () => {
    const ids = [...publishedViews.map((v) => v.slug), ...regionIds];
    expect(publishedViews.length).toBeGreaterThan(0);
    expect(regionIds.length).toBeGreaterThan(0);
    const names = Object.values(TRANSITION_FAMILIES).flatMap((build) => ids.map((id) => build(id)));
    expect(names.filter((name, i) => names.indexOf(name) !== i)).toEqual([]);
  });
});

describe.each([
  ['sequence', {}, 'li[data-sequence-item]'],
  ['contact sheet', { layout: 'grid' }, 'li[data-sheet-tile]'],
] as const)('the rendered %s (D-22)', (_layout, params: RegionParams, items) => {
  const views = regionPhotoViews('zermatt');

  /** The names mounted by Zermatt's photographs at a pathname, in DOM order. */
  function mountedNames(pathname: string): (string | null)[] {
    mockPathname = pathname;
    const { container } = render(<RegionSequence id="zermatt" params={params} />);
    expect(container.querySelectorAll(items)).toHaveLength(views.length);
    return [...container.querySelectorAll('[data-vt-name]')].map((el) =>
      el.getAttribute('data-vt-name')
    );
  }

  it("carries each photo's name once, in the order of the photographs", () => {
    const names = mountedNames(regionHref('zermatt'));
    expect(names).toEqual(views.map((v) => photoTransitionName(v.slug)));
    expect(new Set(names).size).toBe(views.length);
  });

  it('carries no name while a photo is open, so the lightbox is the only carrier', () => {
    expect(mountedNames(photoHref(views[0].slug))).toEqual([]);
  });
});
