# Phase 19: Drone Loops - Pattern Map

**Mapped:** 2026-12-19
**Files analyzed:** 22 (4 new source/test files, 13 modified, 5 generated or committed outputs)
**Analogs found:** 21 / 22 (the transfer projection document has none)

Excerpts are from the working tree at `f8aef28`. Most files in this phase are modified, so their best analog is often their own current code. Every analog below is git-tracked.

## Read first: what the code requires that RESEARCH does not say

| # | Finding | Evidence | Effect on plans |
|---|---------|----------|-----------------|
| N1 | **The media manifest must not hold srcset strings.** The guard reads everything between two quotes that starts with `/media/` as one URL. A string `"/media/a.avif 640w, /media/b.avif 1088w"` fails as `missing`. RESEARCH proposes `srcSetAvif` / `srcSetWebp` in the manifest | `check-served-images.mjs:108` regex; reproduced against a throwaway root on 2026-12-19 | Store one URL per quoted string, as `image-manifest.ts` does with `variants`, and join the srcset in server code (`lib/photos/view-model.ts:217-218`) |
| N2 | **Adding a clip id makes the manifest stale at once.** `render()` prints the `CLIP_IDS` union and the interface into the generated file | `build-clip.mjs:136-154`; `--check` compares text at `:363` | The `CLIP_IDS` change, any `render()` change and the regenerated manifest go in one commit, or `npm run lint` is red in between |
| N3 | **`npm run clip:derive` (write) needs every original**, including the coin-flip recording, and re-encodes it | `build-clip.mjs:278-302` | Run `git status --short public/media` afterwards; a coin-flip change stops the plan |
| N4 | **The perf workflow uploads only `home-baseline.json`.** The photo LCP numbers are read from the log line | `visual-baselines.yml:85-92`; `18-29-PLAN.md:152` | New Saalfelden numbers must be in the `PHOTO-LCP:` log line |
| N5 | **`--allow region` covers all three regions**, because it names the snapshot folder. It can't prove that only Saalfelden changed | `e2e/visual/routes.spec.ts-snapshots/region/` holds `ortler-*`, `saalfelden-*`, `zermatt-*` | Add a file-name check for `region/saalfelden-(top\|plate)-` |
| N6 | **Client JS is summed over `.next/static/chunks`**, after deleting `.next/static`. RESEARCH and VALIDATION say `.next/static/**/*.js` | Every Phase 18 measurement, e.g. `18-29-PLAN.md:102` | Use the Phase 18 command for base and result. Phase 18 ended at 1,827,405 B; RESEARCH's 1,830,123 B is a different base, so don't mix them |
| N7 | `image-sizes.test.ts:230-233` pins the literal `sizes={headerSlotSizes(ar)}` in `HeaderSlot.tsx` | source scan | Keep that literal in the no-loop branch |

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `data/schemas/media-manifest.ts` (mod) | schema | transform | itself; `data/generated/image-manifest.ts` for the variants shape | exact |
| `scripts/media/build-clip.mjs` (mod) | build script | file-I/O, batch | itself; `scripts/photos/build-derivatives.mjs` for renditions | exact |
| `data/media/clips.json` (mod) | config | file-I/O | its coin-flip entry | exact |
| `data/generated/media-manifest.ts`, `public/media/saalfelden-loop*` (generated) | generated | file-I/O | coin-flip outputs | exact |
| `data/__tests__/media-manifest.test.ts` (mod) | test | batch | itself | exact |
| `scripts/guards/check-served-images.mjs` (mod) | guard | batch | itself, `checkVideo` | exact |
| `scripts/guards/selftest.mjs` (mod) | test | batch | `TELEMETRY_TRACKS`, `tempMp4TrackRoot` | exact |
| `data/schemas/region.ts` (mod) | schema | transform | `CoverPhotoId` / `cover` | exact |
| `data/regions/regions.json` (mod) | config | CRUD (read) | `cover` field | exact |
| `lib/regions.ts` (mod) | service (server-only) | transform | `COVERS` / `regionCover` | exact |
| `lib/__tests__/regions.test.ts`, `data/__tests__/photo-map.test.ts` (mod) | test | transform | cover rows | exact |
| `components/photos/region/HeaderSlot.tsx` (mod) | component (server) | request-response | itself | exact |
| `components/photos/region/DroneLoop.tsx` (new) | component (client island) | event-driven | `DemoTerminal.tsx` (gates, observer, button); `DemoClip.tsx` (`<video>`); `ShareButton.tsx` (promise handling) | role-match, combined |
| `components/icons/inline-phosphor.tsx` and its test (mod) | component, test | transform | itself | exact |
| `components/photos/region/__tests__/DroneLoop.test.tsx` (new) | test | event-driven | `DemoTerminal.test.tsx`, `useReducedMotion.test.tsx`, `DemoClip.test.tsx` | role-match |
| `components/photos/region/__tests__/HeaderSlot.test.tsx` (new) | test | transform | `SequenceFigure.test.tsx` | role-match |
| `lib/__tests__/client-graph.test.ts` (optional mod) | test | batch | `SERVER_ONLY_MODULES` | exact |
| `e2e/photos-region.spec.ts` (mod) | test | request-response | itself 770-839; `demo-clip.spec.ts`; `home-modes.spec.ts` | exact |
| `e2e/perf/photo-baseline.spec.ts` (mod) | test | batch | itself | exact |
| `e2e/visual/routes.spec.ts-snapshots/region/saalfelden-*` (Tim commits) | baseline | file-I/O | 18-28 Tasks 2-3 | exact |
| Transfer projection (D-13) | doc | n/a | none | none |

`app/(site)/photos/regions/[region]/page.tsx:137` (`<HeaderSlot id={region.id} />`) needs no change if the branch stays inside `HeaderSlot`.

## Pattern Assignments

### `data/schemas/media-manifest.ts` (schema, transform)

**Analog:** itself. Keep the zod-only rule (lines 16-19): Node type-strips this file, so no `@/` imports and only erasable TypeScript.

**Limits and ids today** (lines 22-36):
```ts
/** The largest MP4 any clip may be, in bytes (1.5 MiB, Q4). */
export const MAX_CLIP_BYTES = 1_572_864;
...
export const MIN_CLIP_SECONDS = 4;
export const MAX_CLIP_SECONDS = 10;

/** The clips the site can show; one per case-study demo slot. */
export const CLIP_IDS = ['coin-flip-toss'] as const;
export const ClipId = z.enum(CLIP_IDS);
```

**Optional field with a doc comment, then a refine** (lines 50-55); copy this for `original`:
```ts
    /** libx264 constant rate factor (RESEARCH starts at 26). */
    crf: z.number().int().min(0).max(51),
    /** Output frame rate; the source rate is kept when absent. */
    fps: z.number().int().min(1).max(60).optional(),
  })
  .refine((c) => c.posterAt < c.duration, 'posterAt must fall inside the clip');
```
`posterAt: 0` is already valid. `fps` is an integer of at most 60, so 30000/1001 can't go there; leave it out and let the recipe fix the rate.

**Entry lines that must change** (lines 78-86): `bytes` has the global `.max(MAX_CLIP_BYTES)`, and the poster `src` regex is `-poster\.[0-9a-f]{10}\.webp`, which rejects `-poster-1280.<hash>.webp`.
```ts
  bytes: z.number().int().positive().max(MAX_CLIP_BYTES),
  poster: z.strictObject({
    src: z
      .string()
      .regex(/^\/media\/[a-z0-9-]+-poster\.[0-9a-f]{10}\.webp$/, 'hashed /media/<id>-poster.<hash>.webp URL'),
```
`MediaManifest` (line 91) is `z.partialRecord(ClipId, MediaClipEntry)`. It is the place for a per-id byte check, because an entry doesn't hold its own id.

**Poster renditions (N1):** copy the shape of `data/generated/image-manifest.ts`, one URL per string:
```ts
    "variants": [
      { "longEdge": 640, "width": 640, "height": 360,
        "avif": "/images/photos/dji-20260919-162232-640.6a3071293b.avif",
        "webp": "/images/photos/dji-20260919-162232-640.4ba9498c67.webp" },
```
Make it optional, so the coin-flip entry keeps its object exactly.

`data/schemas/project.ts:147` holds `z.literal('coin-flip-toss')`, so the new id can't reach the case study.

---

### `scripts/media/build-clip.mjs` (build script, file-I/O)

**Analog:** itself, plus `scripts/photos/build-derivatives.mjs` for several files per item.

**One file per kind today** (lines 88-91), used by `assembleManifest` (206-207), `write` (294-297, 317) and `check`'s `lookup` (341-355). All four places need a list for the loop:
```js
const KINDS = {
  mp4: { stem: (id) => id, ext: 'mp4' },
  webp: { stem: (id) => `${id}-poster`, ext: 'webp' },
};
```

**The `cut` argument array** (lines 237-252). Pin it in Jest before splitting; its output must stay equal element for element:
```js
function encodeArgs(clip, original, out) {
  const vf = [`scale=${WIDTH}:-2:flags=lanczos`, 'format=yuv420p'];
  if (clip.fps) vf.push(`fps=${clip.fps}`);
  return [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-ss', String(clip.start), '-t', String(clip.duration), '-i', original,
    '-map', '0:v:0', '-an', '-sn', '-dn',
    '-map_metadata', '-1', '-map_chapters', '-1',
    '-vf', vf.join(','),
    '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', String(clip.crf),
    '-bsf:v', 'filter_units=remove_types=6',
    '-movflags', '+faststart', '-fflags', '+bitexact', '-flags:v', '+bitexact',
    '-metadata:s:v:0', 'encoder=',
    out,
  ];
}
```
**The script can't be imported by a test:** it parses `process.argv` at load (line 114) and runs at the bottom (line 372). Put the argument builders in a side-effect-free module. `scripts/guards/lib/mp4-boxes.mjs` is the precedent: "Pure on purpose (no imports)", shared by two scripts and called directly by the selftest. The loop graph is in RESEARCH "The command".

**ffmpeg calls** stay as at line 285, argument array and no shell:
```js
execFileSync('ffmpeg', encodeArgs(clip, original, tmpMp4), { stdio: ['ignore', 'ignore', 'inherit'] });
```

**Original lookup** (lines 255-264): matches `path.parse(f).name === clip.id`. With the optional `original` stem, compare with `clip.original ?? clip.id`. Keep the sha256 refusal at lines 280-283.

**Limits used per clip:** `checkMp4(file.bytes, { maxBytes: MAX_CLIP_BYTES })` (line 160) and the generated header sentence "at most ${MAX_CLIP_BYTES} bytes" (line 140), which stops being true for the loop.

**Poster check** (lines 187-192): expects `webp` and the clip's own size. Keep the metadata check for every rendition, and compare each rendition's size with its declared width. sharp reports AVIF as `heif` (`build-derivatives.mjs:130-134`):
```js
const DECODED = {
  avif: { format: 'heif', compression: 'av1' },
  webp: { format: 'webp' },
```

**Rendition settings** (`build-derivatives.mjs:287-289`):
```js
  if (ext === 'avif') return img.avif({ quality: QUALITY.avif, effort: 4 }).toBuffer();
  if (ext === 'webp') return img.webp({ quality: QUALITY.webp, effort: 6 }).toBuffer();
```
with `QUALITY = { avif: 50, webp: 82, jpeg: 82 }`. `build-clip.mjs:293` calls `.webp({ quality: 82 })` with no effort; leave that for the coin-flip poster, or its hash changes.

**Validate, write, then delete stale files last** (lines 305-330): keep this order. Nothing is written when `assembleManifest` fails.

---

### `data/media/clips.json` (config)

**Analog:** lines 3-11, the coin-flip entry. Copy the field order: `id`, `sourceSha256`, `start`, `duration`, `posterAt`, `crf`, then optional fields. The loop's values are in CONTEXT D-03 and D-09 and in RESEARCH (`start` 5.005, `duration` 9.943, `posterAt` 0, `crf` 25).

---

### `data/__tests__/media-manifest.test.ts` (test, batch)

**Analog:** itself. Child-process runner (lines 30-42) and throwaway root (lines 45-57):
```ts
    const out = execFileSync(
      process.execPath,
      ['--disable-warning=MODULE_TYPELESS_PACKAGE_JSON', SCRIPT, ...args],
      { cwd: ROOT, encoding: 'utf8', stdio: 'pipe' }
    );
```
ffmpeg never runs here; keep that.

| Line | Today | Change |
|------|-------|--------|
| 70 | `expect(MAX_CLIP_BYTES).toBe(1572864)` | **Keep** (D-12: never raised) |
| 92-94 | rejects `id: 'box-demo'` | Keep; its title "other than coin-flip-toss" needs rewording |
| 106-116 | every entry `<= MAX_CLIP_BYTES` | Compare with the entry's own cap |
| 118-131 | header and interface equal write mode's | Passes once the manifest is regenerated (N2) |

New rows: the `cut` pin, the loop graph derived from `start` and `duration`, and guard literal equal to schema cap. For the last, read the guard's source as text; it runs `main()` on import. `lib/__tests__/image-sizes.test.ts:205-233` is the source-scan precedent.

---

### `scripts/guards/check-served-images.mjs` (guard, batch)

**Analog:** itself. The literal (lines 91-92) and its one use (lines 253-262):
```js
// Equal to MAX_CLIP_BYTES in data/schemas/media-manifest.ts (1.5 MiB, 11-RESEARCH Q4).
const MAX_CLIP_BYTES = 1_572_864;
...
  const opts = underPublic(rel) ? { maxBytes: MAX_CLIP_BYTES } : {};
  for (const problem of checkMp4(bytes, opts)) violations.push(`${rel} video: ${problem}`);
```
- Add a map of exceptions, for example `{ 'saalfelden-loop': 3_735_552 }`, looked up by the exact name before `.<10 hex>.mp4` directly under `public/media/`. `hashedDir` (line 217) already tests "directly in the folder". Any other MP4 under `public/` keeps 1,572,864.
- Keep the guard's own literals (no import from the schema), as today.
- Update the header comment at lines 42-47, which states the single cap.
- `HASH_NAME` (line 102) already accepts `saalfelden-loop-poster-1088.<hash>.avif`.
- `mp4-boxes.mjs` needs no change: `checkMp4(buf, { maxBytes })` takes the cap per call.

---

### `scripts/guards/selftest.mjs` (test, batch; 4,487 lines, so use Grep and ranges)

**Analog:** lines 63-114 (builders), 1125-1132 (temp root), 2959-2993 (cases).

**Builders to reuse** (lines 78-105): `box(type, ...payload)`, `full`, `zeros`, `trak(handler, entry)`, `withTrack(buf, t)`. `withTrack` inserts after the first `trak` and grows `moov`. For the DJI-shaped file, chain `withTrack` calls; because each inserts after the first track, add them in reverse of the order wanted. A `udta` with `©xyz` goes inside `moov` (a new helper), and `uuid` is appended at the top level.

**The rule to keep** (lines 71-74): "Write spliced clips only into temp roots; never write one into scripts/guards/__selftest__/ or commit one".

**Temp root** (lines 1125-1132):
```js
function tempMp4TrackRoot(name, handler, entry) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-selftest-'));
  const root = path.join(dir, 'root');
  fs.mkdirSync(path.join(root, 'clips'), { recursive: true });
  fs.writeFileSync(path.join(root, 'clips', name), withTrack(goodMp4(), trak(handler, entry)));
  telemetryTempRoots.push(root);
  return root;
}
```
It writes to `clips/`, where only the walker applies. The new cases need `public/media/<id>.<hash>.mp4`, so the root must also have a correct name hash (`crypto` is already imported) and a `data/generated/media-manifest.ts` that lists the URL. Otherwise `hash-name` and `orphan` violations join the output. Push the root to `telemetryTempRoots`, which the cleanup at line 4478 reads.

**Case shape** (lines 2959-2970):
```js
  ...TELEMETRY_TRACKS.map(({ name, handler, entry, kind }) => ({
    name: `served-images: an MP4 with a ${kind} track fails the video rule`,
    guard: SERVED,
    args: [],
    setup: () => ['--root', tempMp4TrackRoot(name, handler, entry)],
    expectExit: 1,
    expectOutput: [`clips/${name} video: tracks: vide,${handler}`, 'served-images: 1 violations'],
  })),
```

**Size cases without a big fixture:** append a zero-filled `free` box to `goodMp4()`; `free` is allowed at the top level (`mp4-boxes.mjs:21`). Checked on 2026-12-19: a file padded by 2,000,000 bytes gives today's guard exactly one violation, `size 2001123 B over 1572864 B`. Cases needed:
1. the loop's name at about 2 MB passes;
2. the same bytes under another id fail at 1,572,864;
3. the loop's name above 3,735,552 fails.

---

### `data/schemas/region.ts` and `data/regions/regions.json`

**Analog:** `cover`. The slug shape is duplicated, not imported (lines 34-46), and existence is checked elsewhere:
```ts
const CoverPhotoId = z
  .string()
  .max(40, PHOTO_ID_RULE)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, PHOTO_ID_RULE);
```
Add `loop` to the strict `Region` object (lines 73-88) as an optional `z.strictObject`, with a message on each rule as `facts` has (lines 80-87). The "no word over 15 characters" rule is a `.refine` like the unique-facts one. Extend the doc comments at lines 8-10 and 66-72.

In `regions.json`, put `loop` on the Saalfelden record only. The strings are Tim's copy (D-17), so nothing lands before the checkpoint.

---

### `lib/regions.ts` (service, server-only)

**Analog:** `COVERS` and `regionCover` (lines 220-244). Resolve once at module load, throw a message naming the region and the file, and give a getter that throws `RangeError` for an unknown id:
```ts
const COVERS: ReadonlyMap<string, PhotoView> = new Map(
  regions.map((r) => {
    const cover = regionPhotoViews(r.id).find((v) => v.id === r.cover);
    if (!cover) {
      throw new Error(
        `lib/regions: region ${r.id} names cover ${r.cover} in data/regions/regions.json, ` +
          'which is not one of its photos (data/photos/photo-map.json)'
      );
    }
    return [r.id, cover];
  })
);
...
export function regionCover(id: string): PhotoView {
  const cover = COVERS.get(id);
  if (!cover) throw new RangeError(`regionCover: ${id} is not a registry region`);
  return cover;
}
```
For the loop, the getter returns `undefined` for a known region without one, as `nextRegion` does (line 140), and still throws for an unknown id.

**srcset joined on the server** (`lib/photos/view-model.ts:217-219`):
```ts
    srcSetAvif: set.map((v) => `${v.avif} ${v.width}w`).join(', '),
    srcSetWebp: set.map((v) => `${v.webp} ${v.width}w`).join(', '),
    src: variant(id, variants, src).webp,
```

**Tests:**
- `lib/__tests__/regions.test.ts:212-239` is the "throws at module load" row. Copy it with a missing clip: `jest.isolateModulesAsync`, `jest.doMock('@/data/regions/regions.json', …)`, `await import('@/lib/regions')`, and `jest.dontMock` in `finally`. Copy the "loads cleanly" row (241-246) as its control.
- `data/__tests__/photo-map.test.ts:93-109` pins the Saalfelden record with `toEqual`, so it changes with the data. The Ortler and Zermatt pins (63-92) stay and prove they have no `loop`.

---

### `components/photos/region/HeaderSlot.tsx` (server component)

**Analog:** itself, lines 31-66. The no-loop branch must return this markup unchanged:
```tsx
      <div data-region-header-slot="" className="relative -mx-4 aspect-video bg-gallery sm:mx-0">
        <picture className="absolute inset-0 block">
          <source type="image/avif" srcSet={stage.srcSetAvif} sizes={headerSlotSizes(ar)} />
          <source type="image/webp" srcSet={stage.srcSetWebp} sizes={headerSlotSizes(ar)} />
          {/* A raw img inside picture (exempt from @next/next/no-img-element): content-hashed manifest derivative; picture type switching. */}
          <img src={stage.src} width={stage.width} height={stage.height} alt="" loading="eager"
            fetchPriority="high" decoding="async" sizes={headerSlotSizes(ar)}
            className="block h-full w-full object-contain" />
        </picture>
      </div>
      <div data-header-caption="" className="mt-2 flex h-11 items-center justify-between gap-4">
        <p className="min-w-0 font-mono text-sm text-ink-muted">…</p>
        <span data-header-control="" aria-hidden="true" className="size-11 shrink-0" />
      </div>
```
- Branch on "this region has a loop" from `lib/regions.ts`, never on a region id.
- Pass the poster `<picture>` as `children` and everything else as strings and numbers.
- Update the doc comment (lines 4-30): it describes the slot as a reserve.

---

### `components/photos/region/DroneLoop.tsx` (client island, event-driven)

No single analog. Build it from tracked pieces; behaviour comes from the UI-SPEC state table and RESEARCH Pattern 2. RESEARCH's prototype is scratch output, not repo source: use it as a reference and don't cite it as a pattern.

**`<video>` attributes** (`components/projects/DemoClip.tsx:32-43`):
```tsx
        <video
          controls
          muted
          preload="none"
          playsInline
          poster={media.poster.src}
          width={media.width}
          height={media.height}
          aria-label="coin-flip: one coin toss, screen recording"
          aria-describedby="demo-clip-description"
```
Keep `muted` bare (jsx-a11y `media-has-caption`, lines 17-19), `playsInline`, `preload="none"` and the manifest's width and height. Differences: no `controls`, no `poster`, no `<source>` and no `src` in the markup; add `loop` and `disablePictureInPicture`; name it with `aria-labelledby`.

**Server-safe browser signal.** `lib/photos/share-mode.ts:19-32` is the closest match: an empty subscribe, a client snapshot and a server snapshot:
```ts
const subscribe = (): (() => void) => () => {};
const serverSnapshot = (): ShareMode => 'copy';
export function useShareMode(url: string): ShareMode {
  return useSyncExternalStore(subscribe, () => clientShareMode(url), serverSnapshot);
}
```
For the loop the server snapshot is `null`, so no button renders in S0. `useReducedMotion` (`lib/useReducedMotion.ts:17-19`) returns `false` on the server, so it alone can't express S0.

**Signals and order** (`lib/ascent/capability.ts:36-38`): reduced motion first, then `s.saveData === true`. Reading it (`lib/useAscentMode.ts:49-53`):
```ts
  const saveData = nav.connection?.saveData;
  ...
    saveData: typeof saveData === 'boolean' ? saveData : undefined,
```
Do not call `decideAscentMode` or `useAscentMode` (memory and WebGL2 gates).

**Live media query with cleanup** (`lib/useReducedMotion.ts:7-11`):
```ts
  const mediaQuery = window.matchMedia(QUERY);
  mediaQuery.addEventListener('change', callback);
  return () => mediaQuery.removeEventListener('change', callback);
```

**Hidden tab** (`DemoTerminal.tsx:59-65`): `visibilitychange` with cleanup, reading `document.hidden`.

**Observer** (`DemoTerminal.tsx:251-262`): guard for a missing API, read the last entry, disconnect on cleanup:
```tsx
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (entry) setOffscreen(!entry.isIntersecting);
      },
      { threshold: 0 }
    );
    observer.observe(node);
    return () => observer.disconnect();
```
The loop uses thresholds `[0, 0.26]` and `intersectionRatio` (RESEARCH).

**The visitor's choice wins over the default** (`DemoTerminal.tsx:216, 222`):
```tsx
  const [override, setOverride] = useState<boolean | null>(null);
  ...
  const sticky = override ?? reduced;
```

**Button.** `STEP` (`DemoTerminal.tsx:49-50`) without its three `aria-disabled:` classes; the exact string is in 19-UI-SPEC "Look". Name swap through `aria-label` as in lines 386-394, **never** `aria-pressed` (lines 339-345 are the pattern not to copy):
```tsx
              <CaretLeftIcon size={24} aria-hidden="true" />
```

**Rejected promise, AbortError and stale results** (`components/photos/ShareButton.tsx:208-217`):
```tsx
    shared.then(
      () => { pending.current = false; },
      (err: unknown) => {
        pending.current = false;
        if (!mounted.current || gen !== generation.current || isAbort(err)) return;
        void copy();
      }
    );
```
Same need here: ignore `AbortError`, and drop a result whose command is no longer the last one.

**Status line** (`ShareButton.tsx:258-260`): always mounted, empty beforehand. Add a data attribute, because the page already has a `role="status"` in the header band:
```tsx
      <span role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </span>
```

**Imports allowed:** React, `@/components/icons/inline-phosphor`, and types. Not `lib/regions`, `regions.json` or the manifest.

---

### `components/icons/inline-phosphor.tsx` and its test

**Analog:** lines 44-50, `export const CheckIcon = icon('<d>')`. Copy the regular `d` verbatim from `@phosphor-icons/react` 2.1.10 `dist/defs/Pause.es.js` and `Play.es.js`. Update the "four" in the header comment.

**Test** (`__tests__/inline-phosphor.test.tsx`): add both to the Phosphor import (17-22), the inline import (23), and `PAIRS` (28-33). Add the call site at line 68:
```tsx
    for (const rel of ['photos/ShareButton.tsx', 'photos/EndCard.tsx']) {
```
→ append `'photos/region/DroneLoop.tsx'`. `PROPS` has no size 24 with `aria-hidden`; adding that row covers the real call.

---

### `components/photos/region/__tests__/DroneLoop.test.tsx` (new)

**Capturing observer** (`components/projects/__tests__/DemoTerminal.test.tsx:39-75`):
```tsx
let observers: ObserverRecord[] = [];
const OriginalIO = window.IntersectionObserver;

class CapturingIntersectionObserver {
  record: ObserverRecord;
  constructor(callback: IntersectionObserverCallback) {
    this.record = { callback, disconnected: false, targets: [] };
    observers.push(this.record);
  }
  observe(target: Element) { this.record.targets.push(target); }
  unobserve() {}
  disconnect() { this.record.disconnected = true; }
  takeRecords() { return []; }
}

function reportVisibility(isIntersecting: boolean) {
  const live = observers.filter((o) => !o.disconnected);
  act(() => {
    for (const o of live) {
      o.callback([{ isIntersecting } as IntersectionObserverEntry], {} as unknown as IntersectionObserver);
    }
  });
}
```
Install in `beforeEach` and restore in `afterEach` (lines 150-162). The loop reads `intersectionRatio`, so the helper must report `{ intersectionRatio, isIntersecting }`. Capture the options too, as `components/projects/__tests__/RouteIndex.test.tsx:30-32` does. `jest.setup.js:22-35` mocks an observer that never reports.

**Hidden tab** (lines 92-97): `Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden })`, then dispatch `visibilitychange` inside `act`. Reset it in `beforeEach` (line 156).

**Live reduced motion:** `DemoTerminal.test`'s `setReducedMotion` can't fire a change. Copy `lib/__tests__/useReducedMotion.test.tsx:12-37` (a `matches` getter plus collected `change` listeners) and fire it as at 67-72:
```tsx
    act(() => {
      currentMatches = true;
      listeners.forEach((listener) => listener({ matches: true } as MediaQueryListEvent));
    });
```

**Fake media element: no analog.** No test in the repo stubs `play`, `pause` or `requestVideoFrameCallback`. The nearest convention is the prototype stub in `jest.setup.js:42-58` (`HTMLDialogElement.showModal`). Keep the media stubs local to this test file:
- `play`: a `jest.fn` whose promise the test resolves or rejects, with `new DOMException('…', 'NotAllowedError')` as in `e2e/photos-region.spec.ts:403`;
- `pause`: a `jest.fn` that dispatches `pause`;
- `requestVideoFrameCallback` and `cancelVideoFrameCallback`: capture the callback, and delete both in one row for the `timeupdate` fallback;
- restore all of them in `afterEach`.

**Media assertions** (`DemoClip.test.tsx:65-86`): read `video.muted` (the property, since a client render sets no attribute) and `not.toHaveAttribute('autoplay')`. Add `not.toHaveAttribute('src')` before the first request.

**Server render (S0):** `renderToString` from `react-dom/server` (`DemoTerminal.test.tsx:22`): no `<button>`, no `src`, title and description present.

---

### `components/photos/region/__tests__/HeaderSlot.test.tsx` (new, written before HeaderSlot changes)

**Analog:** `SequenceFigure.test.tsx`, rendered from real data with no hand-typed copy (imports at 8-13; data loop at line 80):
```tsx
const ALL = regionIds.flatMap((id) => regionPhotoViews(id).map((view) => [id, view] as const));
```
Pin the full markup for Ortler and Zermatt with `renderToStaticMarkup`, as `inline-phosphor.test.tsx:43-44` does, building the expected string from `regionCover(id)` and `headerSlotSizes`. The first version may cover all three regions; Saalfelden's row changes with the loop.

---

### `lib/__tests__/client-graph.test.ts` (test)

The existing walk (lines 210-215) already covers `DroneLoop.tsx`, because it starts from every `'use client'` file, and `data/regions/regions.json` is on `SERVER_ONLY_MODULES` (63-67). `data/generated/media-manifest.ts` is on neither list. Adding it to `SERVER_ONLY_MODULES` enforces "strings only"; no client component value-imports it today (`DemoClip.tsx` is a server component with a type import).

---

### `e2e/photos-region.spec.ts` (test)

**Analog:** the header slot describe, lines 770-839. It loops over every region and three widths.

**Lines that must become two-way** (813-835); today's values stay for Zermatt and Ortler:
```ts
        expectFit(await srcsetFit(img), `${r.id} cover at ${width}`);
        ...
        await expect(row.locator('p')).toHaveText(`${cover.title} · ${cover.altitudeLabel}`);
        ...
        const control = row.locator('[data-header-control]');
        await expect(control).toHaveAttribute('aria-hidden', 'true');
        expect(await control.evaluate((el) => el.childElementCount)).toBe(0);
        const size = await control.boundingBox();
        expect([size?.width, size?.height]).toEqual([44, 44]);
```
- Decide the branch from the registry, not from `r.id === 'saalfelden'`.
- `expectFit` (620-628) also asserts `filePx >= need`. On the loop region both lower bounds relax to "or the largest candidate" (RESEARCH X5). Leave the helper strict for every other caller.
- The box checks (789-812: 16:9, `contain`, no view-transition name, full-bleed) apply unchanged to the poster.
- Update the file's header comment (lines 91-94).

**Gates:**
- Reduced motion: `await page.emulateMedia({ reducedMotion: 'reduce' })` before `goto` (line 1225). To switch live, call it again after load.
- Save-Data: `spoofSaveData(page)` from `./helpers/webgl` (`e2e/helpers/webgl.ts:43-55`), before `goto`. It defines `navigator.connection` in every engine.

**Stub `play()`** through `addInitScript`, modelled on the share stub (lines 369-379):
```ts
    await page.addInitScript(() => {
      const w = window as unknown as { __shareCalls: number };
      w.__shareCalls = 0;
      Object.defineProperty(Navigator.prototype, 'share', {
        configurable: true,
        value: () => {
          w.__shareCalls += 1;
          return Promise.reject(new DOMException('Share canceled', 'AbortError'));
        },
      });
    });
```
Use `HTMLMediaElement.prototype` and `play`: a promise that never settles for S2, `NotAllowedError` for the refusal. Count calls the same way, to prove the stub ran.

**Requests and aborted media** (`e2e/demo-clip.spec.ts:49-59, 187-190`):
```ts
  page.on('request', (request) => requested.push(request.url()));
...
    await page.route('**/*.mp4', (route) => {
      aborted.push(route.request().url());
      return route.abort();
    });
```
Assert that `aborted` is not empty (line 206), so the test can't pass without a request. Tag the title `@no-win-webkit` with the reason above it (lines 179-182). For "no request" rows also assert that the video has no `src`. Functional projects already block the service worker (`playwright.config.ts:126`).

**Hidden tab:** `setVisibility` in `e2e/home-canvas.spec.ts:977-987` is local to that file; copy it or move it to a helper.

**Other helpers:** `waitForHydration` (199-205) before pressing the button. Scope the status locator (`[data-region-header] [role="status"]`, line 393, is the existing one).

---

### `e2e/perf/photo-baseline.spec.ts` (test, batch)

**Analog:** itself. Add a third path and sample field beside these (lines 39, 44-47, 104-108):
```ts
const REGION_PATH = '/photos/regions/zermatt';
interface Sample { regionLcpMs: number; photoLcpMs: number; }
...
    const regionLcpMs = await measureLcp(browser, baseURL, REGION_PATH);
    const photoLcpMs = await measureLcp(browser, baseURL, photoPath);
    samples.push({ regionLcpMs, photoLcpMs });
```
Also extend:
- the finite-and-positive assertions (110-119);
- `result` and `pages` (128-133);
- the `PHOTO-LCP:` line (152-155), which is the only output the dispatch keeps (N4);
- the timeout `RUNS * 2 * 60_000` (line 99), which counts pages.

Zermatt stays `region`. The spec is record-only (lines 7-10), so "poster no slower than cover" compares two runs with the same setup; the cover run must come before the poster lands.

## Shared Patterns

### No silent drift between two literals
**Source:** `check-served-images.mjs:91-92` with the schema. Today only a comment links them.
**Apply to:** the loop cap in schema and guard, changed in one commit and pinned by a Jest row.

### Generated files
**Source:** `build-clip.mjs` write and `--check`.
**Apply to:** the manifest and `public/media/`. Never edit by hand; commit the bytes once, after Tim's pick; `npm run data:check` (inside lint) verifies them without ffmpeg.

### Errors at module load
**Source:** `lib/regions.ts:220-231`.
**Apply to:** the loop's clip lookup. A bad registry fails the build and names the region and the file.

### After every production build
**Source:** every Phase 18 plan: `git restore public/service-worker.js`, keeping the first exit code:
```bash
PW_PROD=1 npx playwright test e2e/photos-region.spec.ts --project=chromium --project=firefox; s=$?; git restore public/service-worker.js; exit $s
```
Stop any `next start` on port 3000 before building.

### Client JS against the phase base (D-23)
**Source:** `18-07-PLAN.md:153` (record) and `18-29-PLAN.md:102` (enforce). Run it once before the first source change; cap = that base + 4,096:
```bash
rm -rf .next/static && npm run build > /dev/null 2>&1; b=$?; git restore public/service-worker.js; test $b -eq 0 && node -e "const fs=require('fs'),p=require('path');let t=0,n=0;(function w(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const f=p.join(d,e.name);if(e.isDirectory())w(f);else if(f.endsWith('.js')){t+=fs.statSync(f).size;n++}}})('.next/static/chunks');console.log(t+' bytes in '+n+' files');process.exit(t<=1855841?0:1)"
```
`1855841` was Phase 18's cap; replace it. Record total, file count and delta in the SUMMARY.

### Visual re-baseline in three tasks (D-21)
**Source:** `18-28-PLAN.md:132-174` (changed existing PNGs, the closest case) and `18-04-PLAN.md` Task 2 (the compare procedure).

1. **Gate and push.** Precondition: `git ls-remote origin refs/heads/ci/19-NN` prints nothing. Local gate, then `git push origin HEAD:refs/heads/ci/19-NN`, never forced. CI must be red only on the declared shots.
2. **Dispatch once and compare.**
   - `gh workflow run visual-baselines.yml --ref ci/19-NN -f suite=visual -f update_mode=changed`
   - Find the run with `gh run list --workflow visual-baselines.yml --branch ci/19-NN --limit 1 --json databaseId,headBranch,headSha`, and confirm branch and SHA before waiting with `gh run watch <id> --exit-status`.
   - `gh run download <id> -n visual-baselines -D <new empty scratchpad directory>`, never into the repo.
   - Compare each PNG by blob id (`git hash-object <file>` against `git rev-parse HEAD:<path>`) with a script kept outside that directory. Copy only declared files. Anything else changed stops for Tim.
   - Check, adapted from `18-28-PLAN.md:143` for N5:
   ```bash
   s=$(git status --porcelain -- e2e/visual/routes.spec.ts-snapshots) && test -n "$s" && ! printf '%s\n' "$s" | grep -vE "routes\.spec\.ts-snapshots/region/saalfelden-(top|plate)-(375|768|1440)-visual-dark-linux\.png$"
   ```
3. **`checkpoint:human-action`.** Tim commits and pushes the PNGs. Then `node scripts/ci/check-visual-run.mjs --sha <tim sha> --wait 30` and `node scripts/ci/check-snapshot-commit.mjs --sha <tim sha> --some --allow region`.

`REGION_SHOTS` (`e2e/visual/routes.spec.ts:134-135`) already has both Saalfelden positions under reduced motion. The toggle appears only after hydration, so the `top` shot needs a positive wait for `[data-header-control] button`, like the rail wait at lines 354-359.

Every agent commit: `node scripts/ci/check-snapshot-commit.mjs --none`. `gh` is `"/c/Program Files/GitHub CLI/gh.exe"`.

### Perf dispatch (D-05, HOME-08)
**Source:** `18-29-PLAN.md:97, 106, 152`.
- First a one-sample local run, so a spec defect can't waste the dispatch. Its numbers are discarded:
```bash
PW_PROD=1 PHOTO_LCP_RUNS=1 PHOTO_LCP_OUT=test-results/photo-baseline-local.json npx playwright test e2e/perf/photo-baseline.spec.ts --project=perf; s=$?; git restore public/service-worker.js; exit $s
```
- Then `gh workflow run visual-baselines.yml --ref ci/19-NN -f suite=perf`, with the same branch and SHA check. Read `home-baseline` from the artifact (limits 468,770 B and 4,692 ms) and `PHOTO-LCP:` from `gh run view <id> --log`.
- Comparing poster and cover in the container takes **two** perf dispatches, one before the poster lands. Each must be declared in a plan (D-19).
- `home-baseline.spec.ts` is never run locally.

### Privacy
**Source:** D-24 and the 16 D-25 practice.
**Apply to:** every plan and SUMMARY: hashes, bytes, counts and timings only. No coordinates and no place name guessed from the footage. Search with `git grep`, not a recursive grep from the root.

## No Analog Found

| File or part | Role | Data Flow | Reason |
|------|------|-----------|--------|
| Transfer projection (D-13) | doc | n/a | No earlier phase wrote one. Use the formula and sources in RESEARCH "Transfer projection"; Tim's two inputs come from a `checkpoint:human-action` like the ones above |
| Media stubs in Jest (part of `DroneLoop.test.tsx`) | test | event-driven | No test stubs a media element; see that section |
| The out-and-back filter graph (part of `build-clip.mjs`) | build script | transform | First `-filter_complex` in the repo; use RESEARCH "The command" |

## Metadata

**Analog search scope:** `app/`, `components/`, `lib/`, `data/`, `scripts/`, `e2e/`, `.github/workflows/`, `.planning/phases/18-immersive-survey-layout/`
**Files scanned:** about 40 read in full or in ranges
**Checked by running:** the served-asset guard against three throwaway roots in the scratchpad (loop name accepted; padded size case; srcset string rejected). Nothing in the repo changed except this file
**Pattern extraction date:** 2026-12-19
