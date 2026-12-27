/**
 * @jest-environment node
 */
/**
 * SHELL-04, EDGE-02: the build hash and the precache URLs reach the service
 * worker before `next build` starts.
 *
 * What broke: Vercel builds with a Next deployment adapter, and an adapter
 * copies public/ inside `next build` (in onBuildComplete). The injection ran in
 * the npm hook behind `next build`, so it edited a file that was already copied:
 * the deployed worker kept its placeholders, never changed between releases and
 * never precached the contour files. `next start` reads public/ from disk, so
 * no local or CI run showed the fault.
 *
 * - The npm scripts run the injection once, before `next build`, and Vercel
 *   builds with `npm run build`, the only form that runs the hook.
 * - scripts/inject-build-hash.mjs needs no .next/ folder, writes a fresh hash
 *   per run, and exits 1 with the worker untouched when anything is wrong, which
 *   stops the build before `next build`.
 *
 * The script works on its current directory, so every run here gets a temporary
 * root with copies of the two files it needs, never the repo root.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const REPO = process.cwd();
const SCRIPT_REL = 'scripts/inject-build-hash.mjs';
const WORKER_REL = 'public/service-worker.js';
const PRECACHE_REL = 'data/generated/precache.json';

const readJson = (rel: string): unknown =>
  JSON.parse(fs.readFileSync(path.join(REPO, rel), 'utf8'));

const roots: string[] = [];

/** A temporary root that holds only the worker and the precache list. */
function makeRoot(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sw-injection-'));
  roots.push(root);
  for (const rel of [WORKER_REL, PRECACHE_REL]) {
    const target = path.join(root, rel);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(REPO, rel), target);
  }
  return root;
}

function inject(root: string) {
  return spawnSync(process.execPath, [path.join(REPO, SCRIPT_REL)], {
    cwd: root,
    encoding: 'utf8',
  });
}

const readWorker = (root: string) => fs.readFileSync(path.join(root, WORKER_REL), 'utf8');

const hashOf = (worker: string) => /^const BUILD_HASH = '([^']*)';/m.exec(worker)?.[1];

function precacheOf(worker: string): unknown {
  const list = /^const PRECACHE = (.*);/m.exec(worker)?.[1];
  return list === undefined ? undefined : JSON.parse(list);
}

afterAll(() => {
  for (const root of roots) fs.rmSync(root, { recursive: true, force: true });
});

describe('the build order', () => {
  test('npm run build injects once, before next build', () => {
    const { scripts } = readJson('package.json') as { scripts: Record<string, string> };
    // npm runs pre<name>, <name> and post<name> in this order.
    const commands = [scripts.prebuild, scripts.build, scripts.postbuild]
      .filter((command) => command !== undefined)
      .join(' && ');

    expect(commands.split(SCRIPT_REL)).toHaveLength(2);
    expect(commands).toContain('next build');
    expect(commands.indexOf(SCRIPT_REL)).toBeLessThan(commands.indexOf('next build'));
  });

  test('Vercel builds with npm run build, which runs the hook', () => {
    expect(readJson('vercel.json')).toMatchObject({ buildCommand: 'npm run build' });
  });
});

describe('scripts/inject-build-hash.mjs', () => {
  test('injects the hash and the precache list without a .next folder', () => {
    const root = makeRoot();
    const run = inject(root);
    const worker = readWorker(root);

    expect(run.stderr).toBe('');
    expect(run.status).toBe(0);
    expect(worker).not.toContain('__BUILD_HASH__');
    expect(worker).not.toContain('__PRECACHE_URLS__');
    expect(hashOf(worker)).toMatch(/^[0-9a-f]{16}$/);
    expect(precacheOf(worker)).toEqual(readJson(PRECACHE_REL));
  });

  test('gives two builds two different hashes', () => {
    const hashes = [makeRoot(), makeRoot()].map((root) => {
      expect(inject(root).status).toBe(0);
      return hashOf(readWorker(root));
    });

    expect(hashes[0]).toMatch(/^[0-9a-f]{16}$/);
    expect(hashes[1]).not.toBe(hashes[0]);
  });

  test('does not take the build id an earlier build left in .next', () => {
    const root = makeRoot();
    fs.mkdirSync(path.join(root, '.next'));
    fs.writeFileSync(path.join(root, '.next', 'BUILD_ID'), 'leftover-build-id');

    expect(inject(root).status).toBe(0);
    expect(readWorker(root)).not.toContain('leftover-build-id');
    expect(hashOf(readWorker(root))).toMatch(/^[0-9a-f]{16}$/);
  });

  test('stops on an already injected worker and says how to restore it', () => {
    const root = makeRoot();
    expect(inject(root).status).toBe(0);
    const injected = readWorker(root);
    expect(injected).not.toContain('__PRECACHE_URLS__');

    const second = inject(root);
    expect(second.status).toBe(1);
    expect(second.stderr).toContain('git checkout -- public/service-worker.js');
    expect(readWorker(root)).toBe(injected);
  });

  test('stops when the worker is missing', () => {
    const root = makeRoot();
    fs.rmSync(path.join(root, WORKER_REL));

    const run = inject(root);
    expect(run.status).toBe(1);
    expect(run.stderr).toContain('Could not read public/service-worker.js');
  });

  test.each([
    ['not an array', { url: '/terrain/contours-strip.0123456789.svg' }],
    ['a URL on another origin', ['https://evil.example/terrain/contours-strip.0123456789.svg']],
    ['a /terrain/ path without a content hash', ['/terrain/contours-strip.svg']],
  ])('stops on an invalid precache list: %s', (_case, list) => {
    const root = makeRoot();
    fs.writeFileSync(path.join(root, PRECACHE_REL), JSON.stringify(list));
    const before = readWorker(root);

    const run = inject(root);
    expect(run.status).toBe(1);
    expect(run.stderr).toContain(PRECACHE_REL);
    expect(readWorker(root)).toBe(before);
  });
});
