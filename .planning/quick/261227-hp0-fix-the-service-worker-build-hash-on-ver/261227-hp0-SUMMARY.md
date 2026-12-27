---
phase: quick-261227-hp0
plan: 01
subsystem: infra
tags: [service-worker, build, vercel, next-adapter, npm-hooks, playwright, jest]

requires: []
provides:
  - "npm prebuild hook that injects the build hash and the precache URLs before next build"
  - "Jest regression test for the build order and for the injection script"
  - "Read-only production test of the deployed service worker"
affects: [service-worker, offline, deployment]

actuals:
  tokens: 27500
  basis: touched
  tasks: 3
  commits: 3
plan_head_before: 3f5db8bc5314774424d701dcf40e53d58e1bfd89
plan_head_after: e1aef39245f2ba156d0b6d0e8500404a84bb9869

tech-stack:
  added: []
  patterns:
    - "Anything that edits public/ for a release runs in prebuild, because a deployment adapter copies public/ inside next build"

key-files:
  created:
    - lib/__tests__/service-worker-injection.test.ts
    - e2e/prod/service-worker.prod.ts
  modified:
    - package.json
    - scripts/inject-build-hash.mjs
    - public/service-worker.js
    - data/__tests__/precache.test.ts
    - lib/__tests__/service-worker-navigation.test.ts
    - scripts/terrain/build-terrain.mjs
    - scripts/README.md
    - playwright.prod.config.ts

key-decisions:
  - "The build hash is a fresh random id (16 hex characters), not Next's build id, because .next/ is empty or stale before next build"
  - "Every failed injection exits 1 and stops the build; the silent exit 0 is gone"

requirements-completed: []

completed: 2026-12-27
status: complete
---

# Quick Task 261227-hp0: Service Worker Build Hash on Vercel Summary

**The build hash and the two contour URLs are now written into the service worker by an npm `prebuild` hook, so a deployment adapter that copies `public/` inside `next build` copies an injected worker.**

The fix is proven locally with a probe adapter. It is not deployed, so the live worker is unchanged until this branch reaches production.

## Commits

| Task | Commit | Message |
|------|--------|---------|
| 1 | 38fefd1 | fix(quick-261227-hp0): inject the service worker before next build |
| 2 | 4b8d0e3 | docs(quick-261227-hp0): name the prebuild injection in the comments |
| 3 | e1aef39 | test(quick-261227-hp0): check the deployed service worker |

## Accomplishments

- `package.json` runs `scripts/inject-build-hash.mjs` as `prebuild`; the old hook behind the build is gone.
- The script needs no `.next/` folder and generates its own hash with `randomBytes(8)`.
- A Jest file pins the order of the npm scripts, the `vercel.json` build command and the script's behaviour.
- A production test checks any deployment's worker with GET requests only.
- Comments and `scripts/README.md` describe the new order. No code line changed in `public/service-worker.js`, and `lib/sw-update.ts` is untouched.

## Evidence

### What an adapter reads during `next build`

Before (from the diagnosis build of the same day, with the old hook; not run again in this task):

```
PROBE adapter runs, buildId dvBLqsVg5Uwu9M6vE7tJZ | hash line: const BUILD_HASH = '__BUILD_HASH__'; | const PRECACHE = /*__PRECACHE_URLS__*/[];
```

After (Task 1's build, started without `.next/BUILD_ID`, build exit 0):

```
PROBE adapter runs, buildId p3zxZd-1AAcN9pTBTaZat | hash line: const BUILD_HASH = '528eb58e8356d1b4'; | const PRECACHE = ["/terrain/contours-strip.e1af353f82.svg","
```

### Red and green runs

| Check | Red | Green |
|-------|-----|-------|
| `npx jest lib/__tests__/service-worker-injection.test.ts` | old wiring: exit 1, 9 failed, 1 passed (the `vercel.json` guard, which holds before and after) | new wiring: exit 0, 10 passed |
| `npm run test:prod-form -- service-worker.prod` against `next start` on port 3217 | placeholders: exit 1, on the `__BUILD_HASH__` assertion with the message that names the cause | injected: exit 0, 1 passed |

`npm run build` with an already injected worker exits 1 with the restore hint. `next build` does not start, and `.next/BUILD_ID` stays as it was.

### Final gate

All parts of `npm run lint && npm run type-check && npm test`, run at the same time, exit 0: eslint, the guards parity, ci, palette, contrast, identity, selftest, images and tests:scan, `data:check`, the three `tsc` projects, and Jest (132 suites, 2925 tests).

- `package-lock.json` is unchanged.
- `public/service-worker.js` holds exactly its two placeholders, on lines 4 and 14.
- Nothing listens on port 3217.

## Regression risks with the first release

1. **Open tabs reload once per release, in production, for the first time.** Every deployment now changes the worker, so `controllerchange` fires and `lib/sw-update.ts` reloads a tab that was open during the deploy. This is the EDGE-02 design: at most once per tab, never on a first install, never while a form field holds text.
2. **The offline copies are cleared on each release.** `activate` deletes every cache that does not end in the current hash, which also empties the "Saved on this device" list on `/offline`. This is designed too, but production has never done it.

## Deviations from Plan

None - plan executed exactly as written.

## Open: after the merge

Once production has deployed, `npm run test:prod-form -- service-worker.prod` must pass. It was not run against production here, where it is expected to fail until the deploy. Only a pass closes the finding "The live service worker is not injected" in `.planning/STATE.md`.

Keep the filter `service-worker.prod`: without it the same script also runs the contact form's tests, which use two limiter slots.

## Self-Check: PASSED

Both created files exist, all three commits are ancestors of HEAD, and `git status --short` lists only `.planning/` paths.
