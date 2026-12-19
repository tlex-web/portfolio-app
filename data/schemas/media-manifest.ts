/**
 * Media manifest contract (D-27, 11-RESEARCH Q4).
 *
 * `scripts/media/build-clip.mjs` turns a gitignored recording
 * (assets/clips-original/) into one content-hashed, metadata-free H.264 MP4 and
 * its posters in public/media/ and writes data/generated/media-manifest.ts.
 * The sidecar data/media/clips.json says which part of the recording to keep;
 * `ClipsSidecar` parses it in write mode and in every `--check`.
 *
 * - D-27: one silent MP4 per clip, metadata stripped, about 1.5 MB at most,
 *   generated locally and committed; CI only checks it.
 * - Q4 (decided in 11-09): the budget is 1,572,864 bytes (1.5 MiB).
 * - 19 D-12: limits belong to a clip id (CLIP_LIMITS). The drone loop has its own
 *   cap; MAX_CLIP_BYTES is never raised and stays the cap of every other MP4
 *   under public/. The served-asset guard (scripts/guards/check-served-images.mjs)
 *   holds both numbers as its own literals, and a Jest row pins them equal.
 *
 * Imports only 'zod' on purpose (RESEARCH Pattern 1): Node 24 type-strips this
 * file when a scripts/*.mjs generator imports it, and Node cannot resolve `@/`
 * or extension-less relative imports. Keep it to erasable TypeScript.
 */
import { z } from 'zod';

/** The largest MP4 a clip without a cap of its own may be, in bytes (1.5 MiB, Q4; never raised, 19 D-12). */
export const MAX_CLIP_BYTES = 1_572_864;

/**
 * The drone loop's cap, in bytes: the encode Tim picked is 3,336,485 B (1280 px,
 * CRF 25), times 1.10, rounded up to the next 64 KiB (19 D-12).
 */
export const LOOP_MAX_BYTES = 3_735_552;

/**
 * Shortest and longest clip, in seconds (D-27: 4-10 s of the real thing; the
 * minimum was 5 s until Tim lowered it to 4 s on 2026-11-01 in 11-15, so his
 * one-flip recording ships as recorded).
 */
export const MIN_CLIP_SECONDS = 4;
export const MAX_CLIP_SECONDS = 10;

/** The clips the site can show: the coin-flip case study's demo and Saalfelden's drone loop. */
export const CLIP_IDS = ['coin-flip-toss', 'saalfelden-loop'] as const;
export const ClipId = z.enum(CLIP_IDS);
export type ClipId = z.infer<typeof ClipId>;

/** What the pipeline may do with one clip id. */
export interface ClipLimits {
  /** Argument builder in scripts/media/lib/clip-args.mjs. */
  recipe: 'cut' | 'out-and-back';
  /** Width of the encoded video in px; the height follows from the aspect ratio. */
  width: number;
  /** The largest MP4, in bytes. */
  maxBytes: number;
  /** Responsive poster widths in px, ascending; one WebP of the video's size when absent. */
  posterWidths?: readonly number[];
}

/** Each clip's own limits (19 D-12). */
export const CLIP_LIMITS: Record<ClipId, ClipLimits> = {
  // 2x the 256 px CSS frame (11-RESEARCH B).
  'coin-flip-toss': { recipe: 'cut', width: 512, maxBytes: MAX_CLIP_BYTES },
  // 1280 px: Tim's pick (19 D-09). 1088 px is the header slot's widest box (19 D-05).
  'saalfelden-loop': {
    recipe: 'out-and-back',
    width: 1280,
    maxBytes: LOOP_MAX_BYTES,
    posterWidths: [640, 1088, 1280],
  },
};

/** One clip cut from a recording: where to start, how long, poster frame, encoder settings. */
export const ClipSource = z
  .strictObject({
    id: ClipId,
    /** sha256 of the original recording; write mode refuses any other file. */
    sourceSha256: z.string().regex(/^[0-9a-f]{64}$/),
    /** File stem of the recording in assets/clips-original/; the id when absent. A slug, so it can't name a path. */
    original: z
      .string()
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'a lower-case file stem without extension')
      .optional(),
    /** Seconds into the recording where the clip starts. */
    start: z.number().min(0),
    /** Clip length in seconds. */
    duration: z.number().min(MIN_CLIP_SECONDS).max(MAX_CLIP_SECONDS),
    /** Seconds into the encoded clip for the poster frame; 0 for an out-and-back loop, which starts from its poster (19 D-05). */
    posterAt: z.number().min(0),
    /** libx264 constant rate factor (RESEARCH starts at 26). */
    crf: z.number().int().min(0).max(51),
    /** Output frame rate; the source rate is kept when absent. The out-and-back recipe sets its own. */
    fps: z.number().int().min(1).max(60).optional(),
  })
  .refine((c) => c.posterAt < c.duration, 'posterAt must fall inside the clip')
  .refine(
    (c) =>
      CLIP_LIMITS[c.id].recipe !== 'out-and-back' || (c.posterAt === 0 && c.fps === undefined),
    'an out-and-back loop has its poster at 0 and no fps of its own'
  );
export type ClipSource = z.infer<typeof ClipSource>;

/** data/media/clips.json: every clip at most once. */
export const ClipsSidecar = z
  .strictObject({ clips: z.array(ClipSource) })
  .refine(
    (s) => new Set(s.clips.map((c) => c.id)).size === s.clips.length,
    'a clip id appears twice'
  );
export type ClipsSidecar = z.infer<typeof ClipsSidecar>;

const Px = z.number().int().positive();

/** One poster size: a URL per format, never a srcset string (the served-asset guard reads each quoted string as one URL). */
const PosterVariant = z.strictObject({
  width: Px,
  height: Px,
  /** `/media/<id>-poster-<width>.<first 10 hex of sha256(bytes)>.avif` */
  avif: z
    .string()
    .regex(/^\/media\/[a-z0-9-]+-poster-\d+\.[0-9a-f]{10}\.avif$/, 'hashed /media/<id>-poster-<width>.<hash>.avif URL'),
  webp: z
    .string()
    .regex(/^\/media\/[a-z0-9-]+-poster-\d+\.[0-9a-f]{10}\.webp$/, 'hashed /media/<id>-poster-<width>.<hash>.webp URL'),
});

/** One served clip: hashed MP4 and poster URLs with their measured facts. */
export const MediaClipEntry = z.strictObject({
  /** `/media/<id>.<first 10 hex of sha256(bytes)>.mp4` */
  src: z.string().regex(/^\/media\/[a-z0-9-]+\.[0-9a-f]{10}\.mp4$/, 'hashed /media/<id>.<hash>.mp4 URL'),
  type: z.literal('video/mp4'),
  width: Px,
  height: Px,
  /** From the MP4's mvhd box. */
  durationS: z.number().min(MIN_CLIP_SECONDS).max(MAX_CLIP_SECONDS),
  /** Capped per id in MediaManifest: an entry does not know its id. */
  bytes: z.number().int().positive(),
  poster: z.strictObject({
    /** `/media/<id>-poster[-<width>].<first 10 hex of sha256(bytes)>.webp` */
    src: z
      .string()
      .regex(
        /^\/media\/[a-z0-9-]+-poster(-\d+)?\.[0-9a-f]{10}\.webp$/,
        'hashed /media/<id>-poster[-<width>].<hash>.webp URL'
      ),
    width: Px,
    height: Px,
    /** Responsive candidates, ascending by width, for a clip whose limits list poster widths. */
    variants: z.array(PosterVariant).optional(),
  }),
});
export type MediaClipEntry = z.infer<typeof MediaClipEntry>;

/** The manifest: clip id -> entry within that id's limits; empty until a clip is committed. */
export const MediaManifest = z.partialRecord(ClipId, MediaClipEntry).superRefine((manifest, ctx) => {
  for (const id of CLIP_IDS) {
    const entry = manifest[id];
    if (!entry) continue;
    const { width, maxBytes, posterWidths } = CLIP_LIMITS[id];
    const issue = (path: string[], message: string) =>
      ctx.addIssue({ code: 'custom', path: [id, ...path], message });
    if (entry.bytes > maxBytes) issue(['bytes'], `${entry.bytes} B, over this clip's ${maxBytes} B`);
    if (entry.width !== width) issue(['width'], `${entry.width} px wide, not ${width}`);
    const widths = entry.poster.variants?.map((v) => v.width).join(', ') ?? 'none';
    const expected = posterWidths?.join(', ') ?? 'none';
    if (widths !== expected) issue(['poster', 'variants'], `poster widths ${widths || '(empty)'}, not ${expected}`);
  }
});
export type MediaManifest = z.infer<typeof MediaManifest>;
