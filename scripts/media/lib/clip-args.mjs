/**
 * ffmpeg arguments for the clip pipeline (D-27, 19 D-10 and D-11): one builder per
 * recipe, and the frame arithmetic of the loop.
 *
 *   cut           a stretch of the recording, scaled (the coin-flip clip);
 *   out-and-back  the footage forward and back again with an eased turn at each
 *                 end, so frame 0 follows the last frame (the drone loop).
 *
 * Pure on purpose (no imports): scripts/media/build-clip.mjs parses process.argv
 * at load, so a test can't import it. It calls these builders, and
 * data/__tests__/media-manifest.test.ts pins their output element for element.
 * Both recipes strip metadata, chapters and SEI and encode bitexact H.264 High
 * with +faststart; changing a flag moves a committed file's hash.
 */

/** Output rate of the loop, the drone's own: 29.97 fps. */
export const LOOP_FPS = { num: 30000, den: 1001 };

/** The longest loop, in seconds: MAX_CLIP_SECONDS in data/schemas/media-manifest.ts. */
const MAX_LOOP_SECONDS = 10;
/** Source frames kept before and after a leg, as context for the interpolator. */
const HANDLE_BEFORE = 2;
const HANDLE_AFTER = 3;
/** Output frames at the end of the loop that get the better quantiser. */
const ZONE_FRAMES = 12;
/** Ticks per output frame on the interpolator's input timeline. */
const TICKS = 1000;

/**
 * The loop's integers, from the sidecar's seconds. `frames` is the nearest even
 * count (each turn is one frame, so both legs have the same length), `half` the
 * output frame of the far turn and `legFrames` the source frames one leg covers.
 * The eased leg peaks at legFrames * pi / frames source frames per output frame,
 * so the largest integer not above frames / pi never outruns the real flight.
 * Throws a RangeError instead of shortening a length over 10 s.
 *
 * @param {{ start: number, duration: number }} clip seconds in the master, seconds of loop
 * @returns {{ firstFrame: number, frames: number, half: number, legFrames: number, zone: [number, number] }}
 */
export function loopShape({ start, duration }) {
  if (!Number.isFinite(start) || !Number.isFinite(duration))
    throw new RangeError(`loop start and duration must be finite numbers, got ${start} and ${duration}`);
  const { num, den } = LOOP_FPS;
  const half = Math.round((duration * num) / den / 2);
  const frames = half * 2;
  if ((frames * den) / num > MAX_LOOP_SECONDS)
    throw new RangeError(`a loop of ${frames} frames runs over ${MAX_LOOP_SECONDS} s`);
  if (frames <= ZONE_FRAMES)
    throw new RangeError(`a loop of ${frames} frames is not longer than its ${ZONE_FRAMES}-frame quality zone`);
  const firstFrame = Math.round((start * num) / den);
  if (firstFrame < HANDLE_BEFORE)
    throw new RangeError(`the loop starts at source frame ${firstFrame}; it needs ${HANDLE_BEFORE} frames before it`);
  return {
    firstFrame,
    frames,
    half,
    legFrames: Math.floor(frames / Math.PI),
    zone: [frames - ZONE_FRAMES, frames - 1],
  };
}

/**
 * The `cut` recipe: one stretch of the recording, scaled to `width`.
 *
 * @param {{ start: number, duration: number, crf: number, fps?: number }} clip
 * @param {{ width: number }} limits
 * @param {string} original
 * @param {string} out
 * @returns {string[]}
 */
export function cutArgs(clip, { width }, original, out) {
  const vf = [`scale=${width}:-2:flags=lanczos`, 'format=yuv420p'];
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

/**
 * The `out-and-back` recipe. The source position of output frame n is
 * legFrames / 2 * (1 - cos(2 * pi * n / frames)); `setpts` is its inverse, and the
 * return leg is frames half - 1 down to 1, so neither turn is doubled.
 *
 * Three steps fix something measured in .planning/milestones/v2.1-phases/19-drone-loops/19-RESEARCH.md
 * ("How it works", "What was tried for A6", "The loop point"):
 *   - `minterpolate`: near a turn the footage moves by a fraction of a frame, and
 *     taking the nearest source frame holds frames and stutters;
 *   - it runs at source size, before the scale: its motion vectors are whole
 *     pixels, so on the small picture it was no better than a blend;
 *   - the x264 settings: one keyframe only, and a better quantiser for the last
 *     12 frames, or the picture snaps sharp where the loop starts again.
 *
 * @param {{ start: number, duration: number, crf: number }} clip
 * @param {{ width: number }} limits
 * @param {string} original
 * @param {string} out
 * @returns {string[]}
 */
export function outAndBackArgs(clip, { width }, original, out) {
  const { firstFrame, frames, half, legFrames, zone } = loopShape(clip);
  const { num, den } = LOOP_FPS;
  const turn = legFrames + HANDLE_BEFORE; // the far turn, counted in trimmed source frames
  const lead = HANDLE_BEFORE * 2; // output frames before the loop's frame 0
  const step = 2 * TICKS; // a handle frame lasts two output frames
  const eased =
    `${lead * TICKS}.5+${frames}*${TICKS}/(2*PI)*acos(1-2*(N-${HANDLE_BEFORE})/${legFrames})`;
  const pts =
    `if(lt(N,${HANDLE_BEFORE}),N*${step},` +
    `if(gt(N,${turn}),${(lead + half) * TICKS}+(N-${turn})*${step},${eased}))`;
  const graph =
    `[0:v:0]trim=start_frame=${firstFrame - HANDLE_BEFORE}:end_frame=${firstFrame + legFrames + 1 + HANDLE_AFTER},` +
    `settb=${den}/${num * TICKS},setpts='${pts}',format=yuv420p,` +
    `minterpolate=fps=${num}/${den}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none,` +
    `trim=start_pts=${lead}:end_pts=${lead + half + 1},setpts=PTS-STARTPTS,` +
    `scale=${width}:-2:flags=lanczos,split[out][back];` +
    `[back]trim=start_frame=1:end_frame=${half},reverse,setpts=PTS-STARTPTS[rev];` +
    `[out][rev]concat=n=2:v=1,settb=${den}/${num},setpts=N[v]`;
  return [
    '-nostdin', '-hide_banner', '-loglevel', 'error', '-y',
    '-i', original,
    '-an', '-sn', '-dn',
    '-map_metadata', '-1', '-map_chapters', '-1',
    '-filter_complex', graph,
    '-map', '[v]',
    '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', String(clip.crf),
    '-x264-params', `keyint=600:scenecut=0:zones=${zone[0]},${zone[1]},q=20`,
    '-bsf:v', 'filter_units=remove_types=6',
    '-movflags', '+faststart', '-fflags', '+bitexact', '-flags:v', '+bitexact',
    '-metadata:s:v:0', 'encoder=',
    out,
  ];
}
