#!/usr/bin/env node

/**
 * Pre-build script: inject a build hash and the precache URLs into the service
 * worker, before `next build` starts (npm `prebuild` hook).
 *
 * The order matters. Vercel builds with a Next deployment adapter, and an
 * adapter copies public/ in onBuildComplete, inside `next build`. A hook that
 * runs once `next build` has exited edits a file that was already copied, so the
 * deployed worker would keep its placeholders. `next start` reads public/ from
 * disk and hides that fault. A direct `next build` skips the hook: always build
 * with `npm run build`.
 *
 * 1. Replaces every __BUILD_HASH__ in public/service-worker.js with a fresh
 *    random id, so cache names change on every deployment. It is not Next's
 *    build id, because at this moment .next/ is empty or belongs to an earlier
 *    build. It only has to differ per build; nothing compares it with Next's id.
 * 2. Reads data/generated/precache.json (written by
 *    scripts/terrain/build-terrain.mjs) and replaces the exact token
 *    `/*__PRECACHE_URLS__*\/[]` with the JSON array, so the service worker
 *    precaches the content-hashed footer strip and hero contour (SHELL-04,
 *    D-12: /offline keeps its band and its edge-art sheet on a first offline
 *    visit).
 *
 * The URLs end up inside executable service-worker code (T-08-17), so only a
 * JSON array of content-hashed same-origin /terrain/ paths is accepted, and it
 * is serialised with JSON.stringify.
 *
 * The committed service worker keeps both placeholders. A missing precache
 * token means the file was already injected by an earlier build: restore it
 * with `git checkout -- public/service-worker.js` and build again.
 *
 * Usage:
 *   node scripts/inject-build-hash.mjs
 *   (Runs automatically via npm prebuild; every failure exits 1 and so stops
 *   `npm run build` before `next build`)
 */

import { randomBytes } from 'node:crypto';
import fs from 'fs';
import path from 'path';

const root = process.cwd();
const swPath = path.join(root, 'public', 'service-worker.js');
const precachePath = path.join(root, 'data', 'generated', 'precache.json');

const PRECACHE_TOKEN = '/*__PRECACHE_URLS__*/[]';
/** A content-hashed terrain asset: /terrain/<name>.<10 hex>.<ext>. */
const PRECACHE_URL = /^\/terrain\/[a-z0-9-]+\.[0-9a-f]{10}\.(svg|png|avif|webp)$/;

// Hex cannot end the string literal it is written into, and the fixed length
// keeps the worker's `endsWith(BUILD_HASH)` check on cache names exact.
const buildHash = randomBytes(8).toString('hex');

// Read service worker template
let sw;
try {
  sw = fs.readFileSync(swPath, 'utf-8');
} catch {
  console.error('Could not read public/service-worker.js');
  process.exit(1);
}

// Read and validate the precache list
let urls;
try {
  urls = JSON.parse(fs.readFileSync(precachePath, 'utf-8'));
} catch (e) {
  console.error(
    `Could not read data/generated/precache.json (${e && e.message ? e.message : e}); run npm run terrain:build`
  );
  process.exit(1);
}
if (
  !Array.isArray(urls) ||
  !urls.every((u) => typeof u === 'string' && u.startsWith('/terrain/'))
) {
  console.error(
    'data/generated/precache.json must be a JSON array of strings starting with /terrain/'
  );
  process.exit(1);
}
const bad = urls.filter((u) => !PRECACHE_URL.test(u));
if (bad.length > 0) {
  console.error(
    `data/generated/precache.json has URLs that are not content-hashed /terrain/ assets: ${bad.join(', ')}`
  );
  process.exit(1);
}

if (!sw.includes(PRECACHE_TOKEN)) {
  console.error(
    `public/service-worker.js has no ${PRECACHE_TOKEN} placeholder (already injected by an earlier build?); restore it with git checkout -- public/service-worker.js`
  );
  process.exit(1);
}

// Replace the placeholders. A function replacement keeps `$` in the JSON literal.
const updated = sw
  .replaceAll('__BUILD_HASH__', buildHash)
  .replace(PRECACHE_TOKEN, () => JSON.stringify(urls));

fs.writeFileSync(swPath, updated, 'utf-8');

console.log(`Injected build hash ${buildHash} into service worker`);
console.log(`Injected ${urls.length} precache URL(s) into service worker`);
