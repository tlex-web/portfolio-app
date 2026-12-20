#!/usr/bin/env node

/**
 * Guard (DATA-05, PITFALLS 12, D-27): every tracked image and video is
 * metadata-free, and every served image or clip is resized (or within budget),
 * pre-rotated, content-hashed and listed
 *
 * A photo original carries GPS in its EXIF (and Lightroom can write it into XMP),
 * and a full-resolution file is a copy of the original. This guard fails before
 * deploy when either could become fetchable again, including an original added
 * anywhere with `git add -f`, because the metadata rule covers the whole repo.
 * A phone recording carries its creation time and location the same way, so
 * video is checked by walking the MP4's boxes (scripts/guards/lib/mp4-boxes.mjs):
 * verify the artifact, not the script's flags.
 *
 * Scope:
 *   repo mode (no --root):  git ls-files of *.jpg *.jpeg *.jfif *.png *.webp *.avif
 *                           *.gif *.tif *.tiff *.heic *.heif *.jxl *.bmp *.svg and
 *                           the camera raws *.dng *.cr2 *.cr3 *.nef *.arw, and
 *                           the video files *.mp4 *.m4v *.mov *.webm *.mkv *.3gp
 *                           (case-insensitive) anywhere in the repo, minus
 *                           scripts/guards/__selftest__/**; the
 *                           metadata-call rule reads tracked scripts/photos,
 *                           scripts/terrain and scripts/media sources; the
 *                           telemetry rule reads git ls-files -co
 *                           --exclude-standard (tracked plus untracked files
 *                           no ignore rule covers) and every file under
 *                           public/, ignored ones included (D-21)
 *   fixture mode (--root):  recursive walk of <dir> (fixtures are not a git repo)
 *
 * Rules (each violation prints one line `<posix rel path> <rule>: <detail>`):
 *   - metadata:      a raster image carries EXIF, XMP or IPTC (sharp metadata(),
 *                    plus a byte scan for the Exif, XMP, IPTC and raw-profile
 *                    markers); an image sharp cannot read fails too. SVGs are
 *                    text-checked by svg-content instead
 *   - oversize:      a raster under public/ is above 2560 px on its long edge
 *                    (D-13; e2e/ screenshots are metadata-scanned but size-exempt)
 *   - orientation:   an image under public/ has an orientation tag (served
 *                    files must be rotated at build time)
 *   - video-format:  a .m4v, .mov, .webm, .mkv or .3gp file anywhere (only MP4
 *                    is served; any other container is a raw recording)
 *   - video:         an MP4 fails the box walker: moov after mdat, a uuid, XMP_,
 *                    ©xyz or loci box, a box outside the whitelist, metadata
 *                    items in ilst, non-zero mvhd/tkhd/mdhd times, anything but
 *                    exactly one video track; under public/ also a size above
 *                    1,572,864 bytes (1.5 MiB), or above the clip's own cap for
 *                    a name in OWN_CAP_BYTES directly in public/media/ (the
 *                    drone loop: 3,735,552 bytes, 19 D-12). An MP4 holding the
 *                    XMP byte markers fails the metadata rule
 *   - hash-name:     a file in public/terrain/, public/images/photos/ or
 *                    public/media/ is not named
 *                    <name>.<10 hex>.<png|svg|avif|webp|jpg|mp4>, or the hex is
 *                    not the first 10 of sha256 over its bytes
 *   - orphan:        a file in those directories that no generated manifest
 *                    lists (data/generated/image-manifest.ts, terrain.ts,
 *                    media-manifest.ts, plates.ts, overview.ts)
 *   - missing:       a manifest URL whose file is not in the scanned set (URLs
 *                    are read from quoted strings only, so a header comment that
 *                    names a directory is not an entry)
 *   - svg-content:   an SVG under public/ contains a script element, an on*=
 *                    event-handler attribute, an href or a foreignObject (these
 *                    SVGs are served same-origin without a CSP)
 *   - metadata-call: a script under scripts/photos/, scripts/terrain/ or
 *                    scripts/media/ calls a
 *                    sharp method that keeps or writes metadata (withMetadata,
 *                    keepMetadata, keepExif, withExif, withExifMerge, keepXmp,
 *                    withXmp)
 *   - telemetry:     a drone, camera or GPS sidecar or track (DATA-15, D-20):
 *                    .srt .lrf .dat .lrv .thm, a standalone .xmp, .gpx .kml
 *                    .kmz .nmea .igc .fit .tcx (case-insensitive); .geojson is
 *                    allowed
 *
 * Usage:
 *   node scripts/guards/check-served-images.mjs [--root <dir>]
 *   (Runs from `npm run lint` via `npm run guard:images`)
 *
 * Exit code 1 on any violation; prints `served-images: OK` otherwise.
 */

import { execFileSync } from 'child_process';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { checkMp4 } from './lib/mp4-boxes.mjs';

const MAX_LONG_EDGE = 2560;
// Raw and HEIF originals carry the full GPS IFD; sharp cannot read most raw formats, so they fail as unreadable (08-REVIEW WR-06).
const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.jfif', '.png', '.webp', '.avif', '.gif', '.tif', '.tiff', '.heic', '.heif', '.jxl', '.dng', '.cr2', '.cr3', '.nef', '.arw', '.bmp', '.svg']);
// Video (D-27): only MP4 is served; every other container fails wherever it is tracked.
const VIDEO_EXT = new Set(['.mp4', '.m4v', '.mov', '.webm', '.mkv', '.3gp']);
const SERVED_VIDEO_EXT = '.mp4';
// Byte caps (11-RESEARCH Q4, 19 D-12): 1.5 MiB for an MP4 under public/, and an own
// cap for a clip named here. These are the guard's own literals, never imported from
// data/schemas/media-manifest.ts, so raising a cap there alone fails. A row in
// data/__tests__/media-manifest.test.ts pins both files to the same numbers.
const MAX_CLIP_BYTES = 1_572_864;
const OWN_CAP_BYTES = new Map([['saalfelden-loop', 3_735_552]]);
const MEDIA_CLIP = /^public\/media\/([a-z0-9-]+)\.[0-9a-f]{10}\.mp4$/;
const PATHSPECS = [...IMAGE_EXT, ...VIDEO_EXT].map((ext) => `:(icase)*${ext}`);
// Telemetry (DATA-15, D-20): DJI sidecars and flight logs (.srt .lrf .dat), GoPro
// previews and thumbnails (.lrv .thm), standalone XMP sidecars (Lightroom writes
// GPS there) and GPS tracks (.gpx .kml .kmz .nmea .igc .fit .tcx). Each can carry
// a take-off location. GeoJSON stays allowed: Phase 16 may use it for map data.
const TELEMETRY_EXT = new Set(['.srt', '.lrf', '.dat', '.lrv', '.thm', '.xmp', '.gpx', '.kml', '.kmz', '.nmea', '.igc', '.fit', '.tcx']);
const TELEMETRY_PATHSPECS = [...TELEMETRY_EXT].map((ext) => `:(icase)*${ext}`);
const SELFTEST_PREFIX = 'scripts/guards/__selftest__/';
const HASHED_DIRS = ['public/terrain/', 'public/images/photos/', 'public/media/'];
const HASH_NAME = /^[a-z0-9-]+\.([0-9a-f]{10})\.(png|svg|avif|webp|jpg|mp4)$/;
const SCRIPT_DIRS = ['scripts/photos/', 'scripts/terrain/', 'scripts/media/'];
const SCRIPT_EXT = /\.(m|c)?[jt]s$/;
const MANIFESTS = [
  { file: 'data/generated/image-manifest.ts', regex: /(?<=['"])\/images\/photos\/[^'"]+(?=['"])/g },
  { file: 'data/generated/terrain.ts', regex: /(?<=['"])\/terrain\/[^'"]+(?=['"])/g },
  { file: 'data/generated/media-manifest.ts', regex: /(?<=['"])\/media\/[^'"]+(?=['"])/g },
  { file: 'data/generated/plates.ts', regex: /(?<=['"])\/terrain\/[^'"]+(?=['"])/g },
  // The Alps overview (16-15): a server-only module, but its contour file is served from public/terrain/.
  { file: 'data/generated/overview.ts', regex: /(?<=['"])\/terrain\/[^'"]+(?=['"])/g },
];
const METADATA_CALL = /\.\s*(withMetadata|keepMetadata|keepExif|withExif|withExifMerge|keepXmp|withXmp)\s*\(/g;
const METADATA_MARKERS = [
  { label: 'Exif', bytes: Buffer.from('Exif\0\0', 'latin1') },
  { label: 'XMP packet', bytes: Buffer.from('<x:xmpmeta', 'latin1') },
  { label: 'XMP namespace', bytes: Buffer.from('http://ns.adobe.com/xap/1.0/', 'latin1') },
  { label: 'IPTC (Photoshop 3.0)', bytes: Buffer.from('Photoshop 3.0\0', 'latin1') },
  { label: 'raw profile', bytes: Buffer.from('Raw profile type', 'latin1') },
];
// Compressed video is scanned for the XMP markers only (the video-metadata risk).
const VIDEO_MARKERS = METADATA_MARKERS.filter(({ label }) => label.startsWith('XMP'));
const SVG_RULES = [
  { label: 'script element', regex: /<script/i },
  { label: 'event-handler attribute', regex: /\son[a-z]+\s*=/i },
  { label: 'href', regex: /href\s*=/i },
  { label: 'foreignObject', regex: /<foreignObject/i },
];

function usage(message) {
  console.error(`served-images: ${message}`);
  console.error('usage: check-served-images.mjs [--root <dir>]');
  process.exit(1);
}

function parseArgs(argv) {
  let root = null;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] !== '--root') usage(`unknown argument ${argv[i]}`);
    const value = argv[i + 1];
    if (!value || value.startsWith('--')) usage('--root needs a value');
    root = value;
    i++;
  }
  return root === null ? { root: process.cwd(), fixture: false } : { root: path.resolve(root), fixture: true };
}

const toPosix = (p) => p.split(path.sep).join('/');

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

/** Tracked paths (posix, relative to root) matching the pathspecs, via git ls-files -z. */
function gitLsFiles(root, pathspecs) {
  const out = execFileSync('git', ['ls-files', '-z', '--', ...pathspecs], { cwd: root, encoding: 'utf-8', maxBuffer: 64 * 1024 * 1024 });
  return out.split('\0').filter(Boolean);
}

/**
 * Tracked plus untracked-but-not-ignored paths matching the pathspecs, via
 * git ls-files -z -co --exclude-standard (D-21). Throws on git failure like
 * gitLsFiles, so a repo git cannot list is never a silent pass.
 */
function gitLsFilesVisible(root, pathspecs) {
  const out = execFileSync('git', ['ls-files', '-z', '-co', '--exclude-standard', '--', ...pathspecs], { cwd: root, encoding: 'utf-8', maxBuffer: 64 * 1024 * 1024 });
  return out.split('\0').filter(Boolean);
}

const isImage = (rel) => IMAGE_EXT.has(path.extname(rel).toLowerCase());
const isVideo = (rel) => VIDEO_EXT.has(path.extname(rel).toLowerCase());
const isTelemetry = (rel) => TELEMETRY_EXT.has(path.extname(rel).toLowerCase());

/** Image, video, script and telemetry paths in scope, relative to root. Throws when git fails (never a silent pass). */
function collect(root, fixture) {
  if (fixture) {
    const all = walk(root).map((full) => toPosix(path.relative(root, full)));
    return {
      images: all.filter(isImage),
      videos: all.filter(isVideo),
      scripts: all.filter((rel) => SCRIPT_DIRS.some((d) => rel.startsWith(d)) && SCRIPT_EXT.test(rel)),
      telemetry: all.filter(isTelemetry),
    };
  }
  const inScope = (rel) => !rel.startsWith(SELFTEST_PREFIX) && fs.existsSync(path.join(root, rel));
  const tracked = gitLsFiles(root, PATHSPECS).filter(inScope);
  return {
    images: tracked.filter(isImage),
    videos: tracked.filter(isVideo),
    scripts: gitLsFiles(root, SCRIPT_DIRS).filter((rel) => SCRIPT_EXT.test(rel) && inScope(rel)),
    telemetry: repoTelemetry(root, inScope),
  };
}

/**
 * Telemetry in repo mode (D-21): what git would show (tracked, including a
 * `git add -f` under the ignored originals folders, plus untracked files no
 * ignore rule covers) and every file under public/, ignored ones included,
 * because `next start` serves them. Ignored, untracked originals are skipped by
 * --exclude-standard; there is no other originals exception (A-15-12).
 */
function repoTelemetry(root, inScope) {
  const listed = gitLsFilesVisible(root, TELEMETRY_PATHSPECS);
  const served = walk(path.join(root, 'public')).map((full) => toPosix(path.relative(root, full)));
  return [...new Set([...listed, ...served])].filter((rel) => isTelemetry(rel) && inScope(rel));
}

const isSvg = (rel) => path.extname(rel).toLowerCase() === '.svg';
const underPublic = (rel) => rel.startsWith('public/');
const hashedDir = (rel) => HASHED_DIRS.find((d) => rel.startsWith(d) && !rel.slice(d.length).includes('/'));

/** The byte cap of one MP4 under public/: its own only for that exact hashed name directly in public/media/. */
const clipCap = (rel) => OWN_CAP_BYTES.get(MEDIA_CLIP.exec(rel)?.[1]) ?? MAX_CLIP_BYTES;

/** Metadata, size and orientation rules for one raster file. */
async function checkRaster(rel, bytes, violations) {
  let md;
  try {
    md = await sharp(bytes).metadata();
  } catch (err) {
    violations.push(`${rel} metadata: unreadable by sharp (${err.message})`);
    return;
  }
  const found = [];
  if (md.exif?.length) found.push(`exif ${md.exif.length} B`);
  if (md.xmp?.length) found.push(`xmp ${md.xmp.length} B`);
  if (md.iptc?.length) found.push(`iptc ${md.iptc.length} B`);
  for (const { label, bytes: marker } of METADATA_MARKERS) {
    if (bytes.includes(marker)) found.push(`${label} marker in bytes`);
  }
  if (found.length) violations.push(`${rel} metadata: ${found.join(', ')}`);

  if (!underPublic(rel)) return;
  const longEdge = Math.max(md.width ?? 0, md.height ?? 0);
  if (longEdge > MAX_LONG_EDGE) violations.push(`${rel} oversize: ${md.width}x${md.height}, long edge above ${MAX_LONG_EDGE} px`);
  if (md.orientation !== undefined) violations.push(`${rel} orientation: tag ${md.orientation} (served files must be rotated at build time)`);
}

/** Script, event-handler, href and foreignObject rules for one SVG under public/. */
function checkSvg(rel, bytes, violations) {
  const text = bytes.toString('utf-8');
  for (const { label, regex } of SVG_RULES) {
    const m = text.match(regex);
    if (m) violations.push(`${rel} svg-content: ${label} (${JSON.stringify(m[0].trim())})`);
  }
}

/** Format, box-walker, budget and XMP-marker rules for one video file. */
function checkVideo(rel, bytes, violations) {
  if (path.extname(rel).toLowerCase() !== SERVED_VIDEO_EXT) {
    violations.push(`${rel} video-format: only MP4 is served (${path.extname(rel)})`);
    return;
  }
  const opts = underPublic(rel) ? { maxBytes: clipCap(rel) } : {};
  for (const problem of checkMp4(bytes, opts)) violations.push(`${rel} video: ${problem}`);
  const found = VIDEO_MARKERS.filter(({ bytes: marker }) => bytes.includes(marker)).map(({ label }) => `${label} marker in bytes`);
  if (found.length) violations.push(`${rel} metadata: ${found.join(', ')}`);
}

/** Content-hash name rule for one file in a hashed directory. */
function checkHashName(rel, bytes, violations) {
  const name = path.posix.basename(rel);
  const m = name.match(HASH_NAME);
  if (!m) {
    violations.push(`${rel} hash-name: name is not <name>.<10 hex>.<png|svg|avif|webp|jpg|mp4>`);
    return;
  }
  const actual = crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 10);
  if (m[1] !== actual) violations.push(`${rel} hash-name: name hash ${m[1]} but sha256 of the bytes starts ${actual}`);
}

/** URLs listed by the generated manifests, mapped to public/ paths with the manifest that lists them. */
function manifestEntries(root) {
  const listed = new Map();
  for (const { file, regex } of MANIFESTS) {
    const full = path.join(root, file);
    if (!fs.existsSync(full)) continue;
    for (const url of fs.readFileSync(full, 'utf-8').match(regex) ?? []) {
      listed.set(`public${url}`, file);
    }
  }
  return listed;
}

function checkScript(rel, text, violations) {
  text.split(/\r?\n/).forEach((line, index) => {
    METADATA_CALL.lastIndex = 0;
    for (const m of line.matchAll(METADATA_CALL)) {
      violations.push(`${rel} metadata-call: line ${index + 1} calls .${m[1]}() (keeps or writes image metadata)`);
    }
  });
}

async function main() {
  const { root, fixture } = parseArgs(process.argv.slice(2));
  const violations = [];

  let scope;
  try {
    scope = collect(root, fixture);
  } catch (err) {
    console.log(`. scope: git ls-files failed (${err.message.split('\n')[0]})`);
    console.log('served-images: 1 violations');
    process.exit(1);
  }
  const images = [...scope.images].sort();
  const videos = [...scope.videos].sort();
  const served = [...images, ...videos].sort();
  const servedSet = new Set(served);

  for (const rel of images) {
    const bytes = fs.readFileSync(path.join(root, rel));
    if (isSvg(rel)) {
      if (underPublic(rel)) checkSvg(rel, bytes, violations);
    } else {
      await checkRaster(rel, bytes, violations);
    }
    if (hashedDir(rel)) checkHashName(rel, bytes, violations);
  }

  for (const rel of videos) {
    const bytes = fs.readFileSync(path.join(root, rel));
    checkVideo(rel, bytes, violations);
    if (hashedDir(rel)) checkHashName(rel, bytes, violations);
  }

  // Orphans and missing files: the hashed directories versus the generated manifests
  const listed = manifestEntries(root);
  for (const rel of served) {
    if (hashedDir(rel) && !listed.has(rel)) violations.push(`${rel} orphan: not listed in ${MANIFESTS.map((m) => m.file).join(' or ')}`);
  }
  for (const [rel, file] of [...listed].sort(([a], [b]) => a.localeCompare(b))) {
    if (!servedSet.has(rel)) violations.push(`${rel} missing: listed in ${file} but not ${fixture ? 'present' : 'tracked'}`);
  }

  for (const rel of [...scope.scripts].sort()) {
    checkScript(rel, fs.readFileSync(path.join(root, rel), 'utf-8'), violations);
  }

  for (const rel of [...scope.telemetry].sort()) {
    violations.push(`${rel} telemetry: ${path.extname(rel)} is a drone, camera or GPS sidecar or track (DATA-15); delete it, never commit or serve it`);
  }

  for (const v of violations) console.log(v);
  console.log(violations.length === 0 ? 'served-images: OK' : `served-images: ${violations.length} violations`);
  process.exit(violations.length === 0 ? 0 : 1);
}

main();
