import { test, expect } from '@playwright/test';

/**
 * The service worker on the deployed production site. Run just this file with
 * `npm run test:prod-form -- service-worker.prod`. The filter matters: without
 * it the same script also runs the contact form's tests, which use two of this
 * IP's five limiter slots per hour. It is not part of `npx playwright test` or
 * CI.
 *
 * It proves that the deployment serves an injected worker. Jest cannot: it sees
 * the order of the npm scripts and the injection script itself
 * (lib/__tests__/service-worker-injection.test.ts), but only the deployment
 * shows which copy of public/ the adapter took.
 *
 * It costs nothing: only GET requests for static files, no slot of the contact
 * limiter, no email and no browser. PROD_URL points it at another server.
 */
const CAUSE =
  'the deployed worker still holds a build placeholder: public/ was copied before scripts/inject-build-hash.mjs ran, or the build did not go through `npm run build`';

test('the deployed service worker is injected and every precached URL answers', async ({
  request,
}) => {
  const response = await request.get('/service-worker.js');
  expect(response.status()).toBe(200);
  const worker = await response.text();

  expect(worker, CAUSE).not.toContain('__BUILD_HASH__');
  expect(worker, CAUSE).not.toContain('__PRECACHE_URLS__');

  const list = /^const PRECACHE = (\[.*\]);/m.exec(worker)?.[1];
  const urls: string[] = JSON.parse(list ?? '[]');
  expect(urls, 'the worker precaches no URL').not.toHaveLength(0);

  // cache.addAll in the worker's install is all-or-nothing: one URL that does
  // not answer keeps the new worker from installing.
  for (const url of urls) {
    expect((await request.get(url)).status(), url).toBe(200);
  }
});
