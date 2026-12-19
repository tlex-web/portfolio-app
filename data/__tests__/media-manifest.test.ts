/**
 * D-27: contracts of the clip pipeline (scripts/media/build-clip.mjs).
 *
 * The clips and their posters are generated on Tim's machine with ffmpeg and
 * committed; CI only runs `clip:derive -- --check`, which needs neither ffmpeg nor
 * the original. These tests pin the sidecar schema and the budget constants, the
 * shape of the generated module, the ffmpeg arguments of both recipes and the
 * --check behaviour. The script parses process.argv at load, so it runs in a child
 * process, against the repo and against throwaway roots (`--root`); its argument
 * builders (scripts/media/lib/clip-args.mjs) are pure and imported directly. ffmpeg
 * never runs here: with no clips, neither mode calls it.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { mediaManifest } from '@/data/generated/media-manifest';
import {
  CLIP_IDS,
  CLIP_LIMITS,
  type ClipId,
  ClipsSidecar,
  LOOP_MAX_BYTES,
  MediaManifest,
  MAX_CLIP_BYTES,
  MAX_CLIP_SECONDS,
  MIN_CLIP_SECONDS,
} from '@/data/schemas/media-manifest';
import { cutArgs, LOOP_FPS, loopShape, outAndBackArgs } from '@/scripts/media/lib/clip-args.mjs';

const ROOT = process.cwd();
const SCRIPT = path.join(ROOT, 'scripts/media/build-clip.mjs');
const MANIFEST_REL = 'data/generated/media-manifest.ts';
const SIDECAR_REL = 'data/media/clips.json';
const GUARD_REL = 'scripts/guards/check-served-images.mjs';

/** Runs build-clip.mjs with `args`; returns its exit status and combined output. */
function run(args: string[]): { status: number; out: string } {
  try {
    const out = execFileSync(
      process.execPath,
      ['--disable-warning=MODULE_TYPELESS_PACKAGE_JSON', SCRIPT, ...args],
      { cwd: ROOT, encoding: 'utf8', stdio: 'pipe' }
    );
    return { status: 0, out };
  } catch (e) {
    const err = e as { status: number | null; stdout?: string; stderr?: string };
    return { status: err.status ?? -1, out: `${err.stdout ?? ''}${err.stderr ?? ''}` };
  }
}

/** A throwaway root holding the given files (relative path -> text). */
function tempRoot(files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clip-derive-'));
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), text);
  }
  return dir;
}

const roots: string[] = [];
afterAll(() => {
  for (const dir of roots) fs.rmSync(dir, { recursive: true, force: true });
});

const validClip = {
  id: 'coin-flip-toss',
  sourceSha256: 'a'.repeat(64),
  start: 0,
  duration: 8,
  posterAt: 6.5,
  crf: 26,
};

const loopClip = {
  id: 'saalfelden-loop',
  sourceSha256: 'b'.repeat(64),
  original: 'saalfelden-loop-master',
  start: 5.005,
  duration: 9.943,
  posterAt: 0,
  crf: 25,
};

describe('clip sidecar schema and budget (D-27)', () => {
  test('the budget is 1.5 MiB and clips run 4 to 10 seconds (D-27, 4 s minimum since 11-15)', () => {
    expect(MAX_CLIP_BYTES).toBe(1572864);
    expect(MIN_CLIP_SECONDS).toBe(4);
    expect(MAX_CLIP_SECONDS).toBe(10);
  });

  test('accepts an empty sidecar and a valid coin-flip-toss entry', () => {
    expect(ClipsSidecar.safeParse({ clips: [] }).success).toBe(true);
    expect(ClipsSidecar.safeParse({ clips: [validClip] }).success).toBe(true);
    expect(ClipsSidecar.safeParse({ clips: [{ ...validClip, fps: 30 }] }).success).toBe(true);
  });

  test('rejects an unknown key', () => {
    expect(ClipsSidecar.safeParse({ clips: [{ ...validClip, location: 'Zermatt' }] }).success).toBe(false);
  });

  test('accepts 4 and 10 seconds and rejects 3.9 or 10.1 seconds', () => {
    expect(ClipsSidecar.safeParse({ clips: [{ ...validClip, duration: 4, posterAt: 3 }] }).success).toBe(true);
    expect(ClipsSidecar.safeParse({ clips: [{ ...validClip, duration: 10 }] }).success).toBe(true);
    expect(ClipsSidecar.safeParse({ clips: [{ ...validClip, duration: 3.9, posterAt: 3 }] }).success).toBe(false);
    expect(ClipsSidecar.safeParse({ clips: [{ ...validClip, duration: 10.1 }] }).success).toBe(false);
  });

  test('rejects an id the pipeline does not know', () => {
    expect(ClipsSidecar.safeParse({ clips: [{ ...validClip, id: 'box-demo' }] }).success).toBe(false);
  });

  test('accepts the loop, with and without the file stem of its original', () => {
    expect(ClipsSidecar.safeParse({ clips: [validClip, loopClip] }).success).toBe(true);
    expect(ClipsSidecar.safeParse({ clips: [{ ...loopClip, original: undefined }] }).success).toBe(true);
  });

  test.each([
    ['a poster that is not its first frame', { posterAt: 3 }],
    ['a frame rate, which its recipe would ignore', { fps: 60 }],
  ])('rejects the loop with %s; the coin-flip clip may have one', (_what, over) => {
    expect(ClipsSidecar.safeParse({ clips: [loopClip] }).success).toBe(true);
    expect(ClipsSidecar.safeParse({ clips: [{ ...loopClip, ...over }] }).success).toBe(false);
    expect(ClipsSidecar.safeParse({ clips: [{ ...validClip, ...over }] }).success).toBe(true);
  });

  test.each(['../secret', 'a/b', 'a\\b', 'master.mp4', '..', 'Saalfelden', 'a b', ''])(
    'rejects %p as the stem of an original: it can only name a file in the folder',
    (original) => {
      expect(ClipsSidecar.safeParse({ clips: [{ ...loopClip, original }] }).success).toBe(false);
    }
  );
});

describe('limits per clip id (19 D-12)', () => {
  const HASH = '0123456789';
  const coinFlip = (over: object = {}) => ({
    src: `/media/coin-flip-toss.${HASH}.mp4`,
    type: 'video/mp4',
    width: 512,
    height: 1010,
    durationS: 4.417,
    bytes: 211784,
    poster: { src: `/media/coin-flip-toss-poster.${HASH}.webp`, width: 512, height: 1010 },
    ...over,
  });
  const variant = (width: number) => ({
    width,
    height: (width * 9) / 16,
    avif: `/media/saalfelden-loop-poster-${width}.${HASH}.avif`,
    webp: `/media/saalfelden-loop-poster-${width}.${HASH}.webp`,
  });
  const poster = (variants?: object[]) => ({
    src: `/media/saalfelden-loop-poster-1280.${HASH}.webp`,
    width: 1280,
    height: 720,
    ...(variants ? { variants } : {}),
  });
  const loop = (over: object = {}) => ({
    src: `/media/saalfelden-loop.${HASH}.mp4`,
    type: 'video/mp4',
    width: 1280,
    height: 720,
    durationS: 9.943,
    bytes: 3_336_485,
    poster: poster([640, 1088, 1280].map(variant)),
    ...over,
  });
  const accepts = (id: ClipId, entry: object) => MediaManifest.safeParse({ [id]: entry }).success;

  test("the loop's cap is the measured bytes times 1.10, up to the next 64 KiB", () => {
    expect(LOOP_MAX_BYTES).toBe(3735552);
    expect(LOOP_MAX_BYTES).toBe(65536 * Math.ceil((3336485 * 1.1) / 65536));
  });

  test('each id has its recipe, width, cap and poster widths', () => {
    expect(Object.keys(CLIP_LIMITS)).toEqual([...CLIP_IDS]);
    expect(CLIP_LIMITS).toEqual({
      'coin-flip-toss': { recipe: 'cut', width: 512, maxBytes: 1572864 },
      'saalfelden-loop': {
        recipe: 'out-and-back',
        width: 1280,
        maxBytes: 3735552,
        posterWidths: [640, 1088, 1280],
      },
    });
  });

  test('a clip of exactly its cap passes and one byte more fails', () => {
    expect(accepts('saalfelden-loop', loop({ bytes: 3_735_552 }))).toBe(true);
    expect(accepts('saalfelden-loop', loop({ bytes: 3_735_553 }))).toBe(false);
    expect(accepts('coin-flip-toss', coinFlip({ bytes: 1_572_864 }))).toBe(true);
    expect(accepts('coin-flip-toss', coinFlip({ bytes: 1_572_865 }))).toBe(false);
  });

  test('an entry runs 4 to 10 seconds', () => {
    for (const durationS of [4, 10]) expect(accepts('saalfelden-loop', loop({ durationS }))).toBe(true);
    for (const durationS of [3.9, 10.1]) expect(accepts('saalfelden-loop', loop({ durationS }))).toBe(false);
  });

  test("a clip has its own id's width", () => {
    expect(accepts('saalfelden-loop', loop({ width: 1920, height: 1080 }))).toBe(false);
    expect(accepts('coin-flip-toss', coinFlip({ width: 1280 }))).toBe(false);
  });

  test('the loop needs posters at 640, 1088 and 1280 px, ascending', () => {
    expect(accepts('saalfelden-loop', loop({ poster: poster() }))).toBe(false);
    for (const widths of [[], [1280], [640, 1088], [640, 1024, 1280], [1280, 1088, 640], [640, 1088, 1280, 1920]])
      expect(accepts('saalfelden-loop', loop({ poster: poster(widths.map(variant)) }))).toBe(false);
  });

  test('the coin-flip clip keeps its one poster', () => {
    const entry = coinFlip();
    expect(accepts('coin-flip-toss', entry)).toBe(true);
    expect(accepts('coin-flip-toss', { ...entry, poster: { ...entry.poster, variants: [variant(640)] } })).toBe(false);
  });

  test("the served-asset guard's own literals are the same caps", () => {
    // Read as text: the guard runs on import, and it keeps its own numbers on purpose.
    const src = fs.readFileSync(path.join(ROOT, GUARD_REL), 'utf8');
    expect(src).toMatch(/^const MAX_CLIP_BYTES = 1_572_864;/m);
    const map = /^const OWN_CAP_BYTES = new Map\(\[([\s\S]*?)\]\);/m.exec(src);
    expect(map).not.toBeNull();
    expect(map![1].trim()).toBe("['saalfelden-loop', 3_735_552]");
    const own = Object.entries(CLIP_LIMITS).filter(([, limits]) => limits.maxBytes !== MAX_CLIP_BYTES);
    expect(own.map(([id, limits]) => [id, limits.maxBytes])).toEqual([['saalfelden-loop', 3735552]]);
  });
});

describe('generated media manifest', () => {
  const text = fs.readFileSync(path.join(ROOT, MANIFEST_REL), 'utf8');

  test('starts with the AUTO-GENERATED header, has no import and exports mediaManifest', () => {
    expect(text.split('\n')[0]).toMatch(/^\/\/ AUTO-GENERATED by scripts\/media\/build-clip\.mjs/);
    expect(text).not.toMatch(/^\s*import\s/m);
    expect(text).toMatch(/^export const mediaManifest\b/m);
  });

  test('lists exactly the sidecar clips, each a valid entry within its own budget and 4-10 s', () => {
    const sidecar = ClipsSidecar.parse(JSON.parse(fs.readFileSync(path.join(ROOT, SIDECAR_REL), 'utf8')));
    expect(Object.keys(mediaManifest).sort()).toEqual(sidecar.clips.map((c) => c.id).sort());
    expect(MediaManifest.safeParse(mediaManifest).success).toBe(true);
    for (const [id, entry] of Object.entries(mediaManifest)) {
      expect(entry.bytes).toBeLessThanOrEqual(CLIP_LIMITS[id as ClipId].maxBytes);
      expect(entry.durationS).toBeGreaterThanOrEqual(MIN_CLIP_SECONDS);
      expect(entry.durationS).toBeLessThanOrEqual(MAX_CLIP_SECONDS);
      expect(fs.statSync(path.join(ROOT, 'public', entry.src)).size).toBe(entry.bytes);
    }
  });

  test('has the header and interface write mode produces (empty sidecar, throwaway root), byte for byte', () => {
    const dir = tempRoot({ [SIDECAR_REL]: '{ "clips": [] }\n' });
    roots.push(dir);
    const { status, out } = run(['--root', dir]);
    expect(out).toContain('clips: OK');
    expect(status).toBe(0);
    // Only the object literal depends on the clips; the --check tests below prove it against the files.
    const marker = 'MediaClipEntry>> = ';
    const head = (t: string) => t.slice(0, t.indexOf(marker) + marker.length);
    const empty = fs.readFileSync(path.join(dir, MANIFEST_REL), 'utf8');
    expect(empty.endsWith(`${marker}{};\n`)).toBe(true);
    expect(text).toContain(marker);
    expect(head(text)).toBe(head(empty));
  });
});

describe('clip:derive --check', () => {
  test('passes on the repo: the committed clip, poster and manifest match the sidecar', () => {
    const { status, out } = run(['--check']);
    expect(out).toContain('clips: OK');
    expect(status).toBe(0);
  });

  test('fails with a missing line when a sidecar clip has no files', () => {
    const committed = fs.readFileSync(path.join(ROOT, MANIFEST_REL), 'utf8');
    const dir = tempRoot({
      [SIDECAR_REL]: JSON.stringify({ clips: [validClip] }),
      [MANIFEST_REL]: committed,
    });
    roots.push(dir);
    const { status, out } = run(['--check', '--root', dir]);
    expect(out).toMatch(/coin-flip-toss: .*missing/);
    expect(out).toMatch(/clips: \d+ problems/);
    expect(status).toBe(1);
  });

  test('names the MP4 and each of the six posters when the loop has no files', () => {
    const committed = fs.readFileSync(path.join(ROOT, MANIFEST_REL), 'utf8');
    const dir = tempRoot({
      [SIDECAR_REL]: JSON.stringify({ clips: [loopClip] }),
      [MANIFEST_REL]: committed,
    });
    roots.push(dir);
    const { status, out } = run(['--check', '--root', dir]);
    const missing = [...out.matchAll(/saalfelden-loop: public\/media\/(\S+) is missing/g)].map((m) => m[1]);
    expect(missing).toEqual([
      'saalfelden-loop.<hash>.mp4',
      'saalfelden-loop-poster-640.<hash>.avif',
      'saalfelden-loop-poster-640.<hash>.webp',
      'saalfelden-loop-poster-1088.<hash>.avif',
      'saalfelden-loop-poster-1088.<hash>.webp',
      'saalfelden-loop-poster-1280.<hash>.avif',
      'saalfelden-loop-poster-1280.<hash>.webp',
    ]);
    expect(out).toContain('clips: 7 problems');
    expect(status).toBe(1);
  });

  test('fails when the generated manifest is missing', () => {
    const dir = tempRoot({ [SIDECAR_REL]: '{ "clips": [] }\n' });
    roots.push(dir);
    const { status, out } = run(['--check', '--root', dir]);
    expect(out).toContain(`${MANIFEST_REL} is missing`);
    expect(status).toBe(1);
  });
});

describe('ffmpeg arguments: the cut recipe (19 D-10)', () => {
  // Typed from encodeArgs' output for the committed sidecar before the function moved (19-02).
  const COIN_FLIP = [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-ss', '0', '-t', '4.421', '-i', 'in.mp4',
    '-map', '0:v:0', '-an', '-sn', '-dn',
    '-map_metadata', '-1', '-map_chapters', '-1',
    '-vf', 'scale=512:-2:flags=lanczos,format=yuv420p,fps=60',
    '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '26',
    '-bsf:v', 'filter_units=remove_types=6',
    '-movflags', '+faststart', '-fflags', '+bitexact', '-flags:v', '+bitexact',
    '-metadata:s:v:0', 'encoder=',
    'out.mp4',
  ];
  const sidecar = ClipsSidecar.parse(JSON.parse(fs.readFileSync(path.join(ROOT, SIDECAR_REL), 'utf8')));
  const coinFlip = sidecar.clips.find((c) => c.id === 'coin-flip-toss')!;

  test('the committed coin-flip entry gives the same arguments as before, element for element', () => {
    expect(cutArgs(coinFlip, { width: 512 }, 'in.mp4', 'out.mp4')).toEqual(COIN_FLIP);
  });

  test('without fps there is no fps filter', () => {
    const args = cutArgs({ ...coinFlip, fps: undefined }, { width: 512 }, 'in.mp4', 'out.mp4');
    expect(args).toEqual(
      COIN_FLIP.map((a) => (a.startsWith('scale=') ? 'scale=512:-2:flags=lanczos,format=yuv420p' : a))
    );
  });
});

describe('ffmpeg arguments: the out-and-back recipe (19 D-11)', () => {
  const LOOP = { start: 5.005, duration: 9.943, crf: 25 };

  test('the approved loop is 298 frames at 30000/1001 fps, with 94 source frames per leg', () => {
    expect(LOOP_FPS).toEqual({ num: 30000, den: 1001 });
    expect(loopShape({ start: 5.005, duration: 9.943 })).toEqual({
      firstFrame: 150,
      frames: 298,
      half: 149,
      legFrames: 94,
      zone: [286, 297],
    });
  });

  test('its arguments are the command of the encode Tim picked, in order (19-RESEARCH "The command")', () => {
    expect(outAndBackArgs(LOOP, { width: 1280 }, 'in.mp4', 'out.mp4')).toEqual([
      '-nostdin', '-hide_banner', '-loglevel', 'error', '-y',
      '-i', 'in.mp4',
      '-an', '-sn', '-dn',
      '-map_metadata', '-1', '-map_chapters', '-1',
      '-filter_complex',
      "[0:v:0]trim=start_frame=148:end_frame=248,settb=1001/30000000,setpts='if(lt(N,2),N*2000,if(gt(N,96),153000+(N-96)*2000,4000.5+298*1000/(2*PI)*acos(1-2*(N-2)/94)))',format=yuv420p,minterpolate=fps=30000/1001:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none,trim=start_pts=4:end_pts=154,setpts=PTS-STARTPTS,scale=1280:-2:flags=lanczos,split[out][back];[back]trim=start_frame=1:end_frame=149,reverse,setpts=PTS-STARTPTS[rev];[out][rev]concat=n=2:v=1,settb=1001/30000,setpts=N[v]",
      '-map', '[v]',
      '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '25',
      '-x264-params', 'keyint=600:scenecut=0:zones=286,297,q=20',
      '-bsf:v', 'filter_units=remove_types=6',
      '-movflags', '+faststart', '-fflags', '+bitexact', '-flags:v', '+bitexact',
      '-metadata:s:v:0', 'encoder=',
      'out.mp4',
    ]);
  });

  test('a second shape moves every number in the graph', () => {
    const short = { start: 5.005, duration: 6.006, crf: 30 };
    expect(loopShape(short)).toEqual({ firstFrame: 150, frames: 180, half: 90, legFrames: 57, zone: [168, 179] });
    const args = outAndBackArgs(short, { width: 640 }, 'in.mp4', 'out.mp4');
    expect(args[args.indexOf('-filter_complex') + 1]).toBe(
      "[0:v:0]trim=start_frame=148:end_frame=211,settb=1001/30000000,setpts='if(lt(N,2),N*2000,if(gt(N,59),94000+(N-59)*2000,4000.5+180*1000/(2*PI)*acos(1-2*(N-2)/57)))',format=yuv420p,minterpolate=fps=30000/1001:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none,trim=start_pts=4:end_pts=95,setpts=PTS-STARTPTS,scale=640:-2:flags=lanczos,split[out][back];[back]trim=start_frame=1:end_frame=90,reverse,setpts=PTS-STARTPTS[rev];[out][rev]concat=n=2:v=1,settb=1001/30000,setpts=N[v]"
    );
    expect(args[args.indexOf('-x264-params') + 1]).toBe('keyint=600:scenecut=0:zones=168,179,q=20');
    expect(args[args.indexOf('-crf') + 1]).toBe('30');
  });

  test('refuses a length over 10 s instead of rounding it down', () => {
    // 10 s is 299.7 frames; the nearest pair is 300, which runs 10.01 s.
    expect(() => loopShape({ start: 5.005, duration: 10.01 })).toThrow(RangeError);
    expect(() => loopShape({ start: 5.005, duration: 10 })).toThrow(RangeError);
  });

  test('refuses a start without two source frames of handle before it', () => {
    expect(() => loopShape({ start: 0, duration: 9.943 })).toThrow(RangeError);
    expect(() => loopShape({ start: 1001 / 30000, duration: 9.943 })).toThrow(RangeError);
    expect(loopShape({ start: 2002 / 30000, duration: 9.943 }).firstFrame).toBe(2);
  });

  test.each([NaN, Infinity, -Infinity, '5.005' as unknown as number, undefined as unknown as number])(
    'refuses %p as start or duration',
    (bad) => {
      expect(() => loopShape({ start: bad, duration: 9.943 })).toThrow(RangeError);
      expect(() => loopShape({ start: 5.005, duration: bad })).toThrow(RangeError);
    }
  );

  test('refuses a loop shorter than its quality zone', () => {
    expect(() => loopShape({ start: 5.005, duration: 0 })).toThrow(RangeError);
    expect(() => loopShape({ start: 5.005, duration: -6 })).toThrow(RangeError);
  });
});
