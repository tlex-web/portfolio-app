/**
 * @jest-environment node
 */

/**
 * proxy.ts: the CSP builder and the unknown-slug rewrite (D-17, VERIFY-01,
 * VERIFY-03, EDGE-01).
 *
 * D-17: `upgrade-insecure-requests` is dropped only for plain HTTP on a
 * loopback host, so local WebKit can load the production build over
 * http://localhost while every public request keeps it. The decision reads
 * the request URL only; a forged x-forwarded-proto cannot change it (T-12-04).
 * VERIFY-01: connect-src is exactly 'self' (the unused GitHub raw-content
 * origin is gone) and 'unsafe-eval' is a `next dev` allowance only (T-12-05).
 * NextResponse encodes a rewrite as x-middleware-rewrite and each forwarded
 * request header as x-middleware-request-<name>, listed in
 * x-middleware-override-headers; the rewrite tests read those (T-12-02).
 * T-12-03: a miss is answered with the 404 rendered under the neutral slug,
 * fetched by the proxy, for every request kind; fetch is mocked here (no
 * network). The
 * fetch runs only on loopback, on the canonical host (the hostname of
 * site.url, D-13) and on the hostnames Vercel names in VERCEL_URL,
 * VERCEL_BRANCH_URL and VERCEL_PROJECT_PRODUCTION_URL; the tests clear those
 * variables and set them where needed.
 */

import { NextRequest } from 'next/server';
import {
  buildCsp,
  canFetchNeutral,
  config,
  legacyViewRedirect,
  NEUTRAL_SLUG,
  NEUTRAL_TIMEOUT_MS,
  proxy,
} from '../../proxy';
import { projects } from '@/data/projects';
import { site } from '@/data/site';
import { LEGACY_VIEW_REGION, regionRouteIds } from '@/lib/photos/region-ids';
import { publishedSlugs } from '@/lib/photos/view-model';
import { SLUGS } from '../../e2e/helpers/photo-fixtures';

const NONCE = 'bm9uY2U=';
const UPGRADE = 'upgrade-insecure-requests';

/** The directive starting with `name`, e.g. "connect-src 'self'". */
function directive(csp: string, name: string): string | undefined {
  return csp
    .split(';')
    .map((d) => d.trim())
    .find((d) => d === name || d.startsWith(`${name} `));
}

const run = (url: string, headers: Record<string, string> = {}) =>
  proxy(new NextRequest(url, { headers }));

/**
 * The vercel.app host, a Vercel-named host only where a test sets a variable,
 * and the Vercel variables that can allow a host.
 */
const PROD_HOST = 'portfolio-app-mocha-three.vercel.app';
const VERCEL_HOST_VARS = [
  'VERCEL_URL',
  'VERCEL_BRANCH_URL',
  'VERCEL_PROJECT_PRODUCTION_URL',
] as const;
const savedEnv = Object.fromEntries(VERCEL_HOST_VARS.map((name) => [name, process.env[name]]));

let fetchMock: jest.SpiedFunction<typeof fetch>;
beforeEach(() => {
  fetchMock = jest
    .spyOn(globalThis, 'fetch')
    .mockRejectedValue(new Error('no network in unit tests'));
  for (const name of VERCEL_HOST_VARS) delete process.env[name];
});
afterEach(() => {
  fetchMock.mockRestore();
  for (const name of VERCEL_HOST_VARS) {
    if (savedEnv[name] === undefined) delete process.env[name];
    else process.env[name] = savedEnv[name];
  }
});

/** Request headers the proxy forwards to the render (NextResponse's override encoding). */
function forwarded(response: Response): Map<string, string> {
  const names = (response.headers.get('x-middleware-override-headers') ?? '')
    .split(',')
    .filter(Boolean);
  return new Map(names.map((n) => [n, response.headers.get(`x-middleware-request-${n}`) ?? '']));
}

describe('buildCsp: D-17 loopback condition', () => {
  it.each(['http://localhost:3000/', 'http://127.0.0.1:3000/photos', 'http://[::1]:3000/'])(
    'omits upgrade-insecure-requests for plain HTTP on loopback (%s)',
    (url) => {
      expect(buildCsp(NONCE, new URL(url), false)).not.toContain(UPGRADE);
    }
  );

  it('keeps upgrade-insecure-requests for https on the production host', () => {
    expect(
      buildCsp(NONCE, new URL('https://portfolio-app-mocha-three.vercel.app/'), false)
    ).toContain(UPGRADE);
  });

  it('keeps upgrade-insecure-requests for http on a public host', () => {
    expect(buildCsp(NONCE, new URL('http://example.org/'), false)).toContain(UPGRADE);
  });

  it('keeps upgrade-insecure-requests for https on localhost', () => {
    expect(buildCsp(NONCE, new URL('https://localhost:3000/'), false)).toContain(UPGRADE);
  });

  it('does not treat a loopback-looking public hostname as loopback', () => {
    expect(buildCsp(NONCE, new URL('http://localhost.example.org/'), false)).toContain(UPGRADE);
  });
});

describe('buildCsp: script-src and origins', () => {
  const url = new URL('https://portfolio-app-mocha-three.vercel.app/');

  it("adds 'unsafe-eval' to script-src only in development", () => {
    expect(directive(buildCsp(NONCE, url, true), 'script-src')).toContain("'unsafe-eval'");
    expect(buildCsp(NONCE, url, false)).not.toContain("'unsafe-eval'");
  });

  it.each([true, false])(
    "keeps the nonce and 'strict-dynamic' in script-src (isDev %s)",
    (isDev) => {
      const scriptSrc = directive(buildCsp(NONCE, url, isDev), 'script-src');
      expect(scriptSrc).toContain(`'nonce-${NONCE}'`);
      expect(scriptSrc).toContain("'strict-dynamic'");
      expect(scriptSrc?.startsWith("script-src 'self' ")).toBe(true);
    }
  );

  it("allows connections to 'self' only", () => {
    expect(directive(buildCsp(NONCE, url, false), 'connect-src')).toBe("connect-src 'self'");
    expect(buildCsp(NONCE, url, true)).not.toContain('raw.githubusercontent');
  });

  it('keeps the locked directives and ends with a semicolon', () => {
    const csp = buildCsp(NONCE, url, false);
    for (const d of [
      "default-src 'self'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' blob: data:",
      "font-src 'self' data:",
      "frame-src 'none'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ]) {
      expect(csp).toContain(`${d};`);
    }
    expect(csp.endsWith(';')).toBe(true);
  });
});

describe('config.matcher', () => {
  // C1 (T-12-02, D-17): a document prefetch (`purpose: prefetch`) is a
  // document, so it must pass the proxy for its CSP header and the
  // section-header delete; only the RSC prefetch (next-router-prefetch) skips.
  it('skips only RSC prefetches: missing holds the next-router-prefetch entry alone', () => {
    expect(config.matcher[0].missing).toEqual([{ type: 'header', key: 'next-router-prefetch' }]);
  });
});

describe('proxy(): CSP header', () => {
  it('a forged x-forwarded-proto: http on the production host keeps upgrade-insecure-requests', async () => {
    const response = await run('https://portfolio-app-mocha-three.vercel.app/', {
      'x-forwarded-proto': 'http',
    });
    expect(response.headers.get('Content-Security-Policy')).toContain(UPGRADE);
  });

  it('serves plain HTTP on localhost without upgrade-insecure-requests', async () => {
    const response = await run('http://localhost:3000/');
    expect(response.headers.get('Content-Security-Policy')).not.toContain(UPGRADE);
  });

  it("sends no 'unsafe-eval' outside next dev, and the same CSP and nonce to the render", async () => {
    const response = await run('https://portfolio-app-mocha-three.vercel.app/roadmap');
    const csp = response.headers.get('Content-Security-Policy') ?? '';
    const request = forwarded(response);

    expect(csp).not.toContain("'unsafe-eval'");
    expect(request.get('content-security-policy')).toBe(csp);
    expect(csp).toContain(`'nonce-${request.get('x-nonce')}'`);
  });
});

describe('proxy(): unknown-slug rewrite (EDGE-01)', () => {
  // No Vercel variable is set here, so the vercel.app host is not allowed to
  // fetch the neutral 404 and every miss takes the plain rewrite.
  it('rewrites an unknown project slug to /__missing with x-edge-section=projects', async () => {
    const response = await run(
      'https://portfolio-app-mocha-three.vercel.app/projects/no-such-slug'
    );

    expect(response.headers.get('x-middleware-rewrite')).toMatch(/\/__missing$/);
    expect(forwarded(response).get('x-edge-section')).toBe('projects');
    expect(response.headers.get('Content-Security-Policy')).toContain("default-src 'self'");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rewrites an unknown photo slug with x-edge-section=photos', async () => {
    const response = await run('https://portfolio-app-mocha-three.vercel.app/photos/no-such-slug');

    expect(response.headers.get('x-middleware-rewrite')).toMatch(/\/__missing$/);
    expect(forwarded(response).get('x-edge-section')).toBe('photos');
  });

  it('rewrites the neutral slug itself without fetching, even on an allowed host', async () => {
    process.env.VERCEL_PROJECT_PRODUCTION_URL = PROD_HOST;
    const response = await run(
      `https://portfolio-app-mocha-three.vercel.app/photos/${NEUTRAL_SLUG}`,
      { 'sec-fetch-dest': 'document' }
    );

    expect(response.headers.get('x-middleware-rewrite')).toMatch(/\/__missing$/);
    expect(forwarded(response).get('x-edge-section')).toBe('photos');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('deletes a client-sent x-edge-section header before the render sees it', async () => {
    const response = await run('https://portfolio-app-mocha-three.vercel.app/roadmap', {
      'x-edge-section': 'photos',
    });

    expect(response.headers.get('x-middleware-rewrite')).toBeNull();
    expect(forwarded(response).has('x-edge-section')).toBe(false);
    expect(response.headers.get('x-middleware-request-x-edge-section')).toBeNull();
  });

  it('replaces a client-sent x-edge-section on a miss with the proxy value', async () => {
    const response = await run('https://portfolio-app-mocha-three.vercel.app/projects/nope', {
      'x-edge-section': 'photos',
    });
    expect(forwarded(response).get('x-edge-section')).toBe('projects');
  });

  it.each([
    `/photos/${SLUGS.matterhornFromZermatt}`,
    '/projects/box',
    '/photos/no-such-slug/opengraph-image',
    '/photos',
  ])('passes %s through without a rewrite', async (path) => {
    const response = await run(`https://portfolio-app-mocha-three.vercel.app${path}`);
    expect(response.headers.get('x-middleware-rewrite')).toBeNull();
    expect(response.headers.get('x-middleware-next')).toBe('1');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('proxy(): neutral 404 for a miss (T-12-03)', () => {
  // The production host is a Vercel-named host in these tests.
  beforeEach(() => {
    process.env.VERCEL_PROJECT_PRODUCTION_URL = PROD_HOST;
  });

  const NEUTRAL_CSP = "default-src 'self'; script-src 'self' 'nonce-bmV1dHJhbA==';";
  const HTML = '<!DOCTYPE html><html><body><main><h1>Page not found</h1></main></body></html>';

  /** The neutral render's answer, as the inner proxy run and render would send it. */
  const neutralAnswer = (status = 404) =>
    new Response(HTML, {
      status,
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'content-security-policy': NEUTRAL_CSP,
        'content-encoding': 'gzip',
        'x-middleware-rewrite': '/__missing',
        vary: 'rsc, next-router-state-tree',
      },
    });

  it('the neutral slug is no known slug in either section', () => {
    expect(publishedSlugs).not.toContain(NEUTRAL_SLUG);
    expect(projects.map((p) => p.slug)).not.toContain(NEUTRAL_SLUG);
  });

  // The fetch-metadata a request carries, as the proxy sees it (observed in Chrome).
  it.each([
    ['photos', 'no fetch metadata (curl, Playwright request)', {}],
    [
      'projects',
      'a browser navigation',
      { 'sec-fetch-dest': 'document', 'sec-fetch-mode': 'navigate', 'sec-fetch-user': '?1' },
    ],
    [
      'photos',
      'a navigation the service worker re-fetches',
      { 'sec-fetch-dest': 'empty', 'sec-fetch-mode': 'navigate', 'sec-fetch-site': 'same-origin' },
    ],
    [
      'projects',
      "a client-side navigation's flight request (Next has stripped rsc)",
      { 'sec-fetch-dest': 'empty', 'sec-fetch-mode': 'cors', 'next-url': '/photos' },
    ],
  ] as const)(
    'serves the %s 404 rendered under the neutral slug for %s',
    async (section, _kind, extra) => {
      fetchMock.mockResolvedValue(neutralAnswer());
      const response = await run(
        `https://portfolio-app-mocha-three.vercel.app/${section}/nf-token?q=nf-token`,
        { ...extra, accept: 'text/html', cookie: 'a=b', 'x-edge-section': 'photos', 'x-other': '1' }
      );

      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [url, init] = fetchMock.mock.calls[0];
      expect(String(url)).toBe(
        `https://portfolio-app-mocha-three.vercel.app/${section}/${NEUTRAL_SLUG}`
      );
      const sent = new Headers(init?.headers);
      expect(sent.get('accept')).toBe('text/html');
      expect(sent.get('cookie')).toBe('a=b');
      expect(sent.has('x-edge-section')).toBe(false);
      expect(sent.has('x-other')).toBe(false);

      expect(response.status).toBe(404);
      expect(await response.text()).toBe(HTML);
      expect(response.headers.get('content-security-policy')).toBe(NEUTRAL_CSP);
      expect(response.headers.get('vary')).toBe('rsc, next-router-state-tree');
      expect(response.headers.get('content-encoding')).toBeNull();
      expect(response.headers.get('x-middleware-rewrite')).toBeNull();
      expect(response.headers.get('x-middleware-next')).toBeNull();
    }
  );

  it('does not branch on flight headers (Next strips them before the proxy runs)', async () => {
    fetchMock.mockResolvedValue(neutralAnswer());
    const response = await run(`https://${PROD_HOST}/photos/nf-token`, {
      rsc: '1',
      'next-router-state-tree': '%5B%22%22%5D',
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(response.status).toBe(404);
    expect(response.headers.get('x-middleware-rewrite')).toBeNull();
  });

  it('falls back to the rewrite when the neutral fetch fails', async () => {
    const response = await run('https://portfolio-app-mocha-three.vercel.app/photos/nf-token');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(response.headers.get('x-middleware-rewrite')).toMatch(/\/__missing$/);
    expect(forwarded(response).get('x-edge-section')).toBe('photos');
  });

  it.each([200, 401, 500])(
    'falls back to the rewrite when the neutral render answers %i',
    async (status) => {
      fetchMock.mockResolvedValue(neutralAnswer(status));
      const response = await run('https://portfolio-app-mocha-three.vercel.app/projects/nf-token');

      expect(response.headers.get('x-middleware-rewrite')).toMatch(/\/__missing$/);
      expect(forwarded(response).get('x-edge-section')).toBe('projects');
    }
  );

  it(`falls back to the rewrite when the neutral render has not answered after ${NEUTRAL_TIMEOUT_MS} ms`, async () => {
    jest.useFakeTimers();
    try {
      // A render that never answers: the request settles only when its signal aborts.
      fetchMock.mockImplementation(
        (_url, init) =>
          new Promise((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
          })
      );
      const pending = run('https://portfolio-app-mocha-three.vercel.app/photos/nf-token');

      await jest.advanceTimersByTimeAsync(NEUTRAL_TIMEOUT_MS - 1);
      expect(fetchMock.mock.calls[0][1]?.signal?.aborted).toBe(false);
      await jest.advanceTimersByTimeAsync(1);
      const response = await pending;

      expect(response.headers.get('x-middleware-rewrite')).toMatch(/\/__missing$/);
      expect(forwarded(response).get('x-edge-section')).toBe('photos');
    } finally {
      jest.useRealTimers();
    }
  });

  it('does not abort the neutral body once its headers have arrived', async () => {
    jest.useFakeTimers();
    try {
      fetchMock.mockResolvedValue(neutralAnswer());
      const response = await run('https://portfolio-app-mocha-three.vercel.app/photos/nf-token');
      await jest.advanceTimersByTimeAsync(NEUTRAL_TIMEOUT_MS * 2);

      expect(fetchMock.mock.calls[0][1]?.signal?.aborted).toBe(false);
      expect(await response.text()).toBe(HTML);
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('proxy(): the neutral fetch runs only on loopback, the canonical host and Vercel hosts (T-12-03)', () => {
  const miss = (host: string) => `https://${host}/photos/nf-token`;

  it('a forged host gets the plain rewrite and no fetch', async () => {
    process.env.VERCEL_PROJECT_PRODUCTION_URL = PROD_HOST;
    const response = await run(miss('evil.example'));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(response.headers.get('x-middleware-rewrite')).toMatch(/\/__missing$/);
    expect(forwarded(response).get('x-edge-section')).toBe('photos');
  });

  it.each([`${PROD_HOST}.evil.example`, `evil-${PROD_HOST}`, 'vercel.app'])(
    'only an exact hostname matches (%s gets no fetch)',
    async (host) => {
      process.env.VERCEL_PROJECT_PRODUCTION_URL = PROD_HOST;
      await run(miss(host));
      expect(fetchMock).not.toHaveBeenCalled();
    }
  );

  it.each(VERCEL_HOST_VARS)('the hostname in %s self-fetches', async (name) => {
    process.env[name] = 'portfolio-app-git-branch-tlex.vercel.app';
    await run(miss('portfolio-app-git-branch-tlex.vercel.app'));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toBe(
      `https://portfolio-app-git-branch-tlex.vercel.app/photos/${NEUTRAL_SLUG}`
    );
  });

  it.each([
    ['unset', undefined],
    ['empty', ''],
    ['blank', '   '],
  ])('%s variables allow no host', async (_label, value) => {
    for (const name of VERCEL_HOST_VARS) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
    await run(miss(PROD_HOST));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(canFetchNeutral('')).toBe(false);
  });

  it('compares case-insensitively and tolerates a scheme or path in the variable', () => {
    process.env.VERCEL_URL = ' Portfolio-App-ABC.Vercel.App ';
    process.env.VERCEL_BRANCH_URL = 'https://portfolio-app-branch.vercel.app/';
    expect(canFetchNeutral('portfolio-app-abc.vercel.app')).toBe(true);
    expect(canFetchNeutral('PORTFOLIO-APP-BRANCH.VERCEL.APP')).toBe(true);
    expect(canFetchNeutral('portfolio-app-other.vercel.app')).toBe(false);
  });

  it.each(['http://localhost:3000', 'http://127.0.0.1:3000', 'http://[::1]:3000'])(
    'loopback (%s) self-fetches with no Vercel variable set',
    async (origin) => {
      await run(`${origin}/projects/nf-token`);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(new URL(String(fetchMock.mock.calls[0][0])).pathname).toBe(
        `/projects/${NEUTRAL_SLUG}`
      );
    }
  );

  it('compares the host the fetch targets (request.url), not a Host header', async () => {
    process.env.VERCEL_PROJECT_PRODUCTION_URL = PROD_HOST;
    await run(miss(PROD_HOST), { host: 'evil.example' });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(new URL(String(fetchMock.mock.calls[0][0])).hostname).toBe(PROD_HOST);
  });
});

describe('proxy(): the canonical host self-fetches with no Vercel variable set (T-12-03, D-13)', () => {
  const CANONICAL_HOST = new URL(site.url).hostname;

  it('allows the hostname of site.url, in any letter case', () => {
    expect(canFetchNeutral(CANONICAL_HOST)).toBe(true);
    expect(canFetchNeutral(CANONICAL_HOST.toUpperCase())).toBe(true);
  });

  it.each(['photos', 'projects'])(
    'answers a %s miss from the neutral render on that same host',
    async (section) => {
      const html = '<!DOCTYPE html><html><body><h1>Page not found</h1></body></html>';
      fetchMock.mockResolvedValueOnce(
        new Response(html, {
          status: 404,
          headers: { 'content-type': 'text/html; charset=utf-8' },
        })
      );
      const response = await run(`https://${CANONICAL_HOST}/${section}/nf-token`);

      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(String(fetchMock.mock.calls[0][0])).toBe(
        `https://${CANONICAL_HOST}/${section}/${NEUTRAL_SLUG}`
      );
      expect(response.status).toBe(404);
      expect(await response.text()).toBe(html);
      expect(response.headers.get('x-middleware-rewrite')).toBeNull();
    }
  );

  it('rewrites the neutral slug itself without fetching', async () => {
    const response = await run(`https://${CANONICAL_HOST}/photos/${NEUTRAL_SLUG}`);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(response.headers.get('x-middleware-rewrite')).toMatch(/\/__missing$/);
  });

  // The apex is listed because it must not be allowed: Vercel redirects it to www first.
  it.each(['tlui.de', 'evil-www.tlui.de', 'www.tlui.de.evil.com', 'sub.www.tlui.de'])(
    'only the exact hostname matches (%s gets no fetch)',
    async (host) => {
      expect(canFetchNeutral('www.tlui.de')).toBe(true);

      const response = await run(`https://${host}/photos/nf-token`);

      expect(fetchMock).not.toHaveBeenCalled();
      expect(response.headers.get('x-middleware-rewrite')).toMatch(/\/__missing$/);
      expect(forwarded(response).get('x-edge-section')).toBe('photos');
    }
  );
});

describe('proxy(): region pages (D-04, D-05)', () => {
  // A region miss is a photos miss (T-17-01): the neutral 404 is fetched as
  // /photos/_ on an allowed host, and anything else gets the plain rewrite.
  const HTML = '<!DOCTYPE html><html><body><main><h1>Page not found</h1></main></body></html>';
  const neutralAnswer = () =>
    new Response(HTML, { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } });

  it('serves the neutral /photos/_ 404 for an unknown region on a loopback host', async () => {
    fetchMock.mockResolvedValue(neutralAnswer());
    const response = await run('http://localhost:3000/photos/regions/nf-token', {
      'sec-fetch-dest': 'document',
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toBe(`http://localhost:3000/photos/${NEUTRAL_SLUG}`);
    expect(response.status).toBe(404);
    expect(await response.text()).toBe(HTML);
    expect(response.headers.get('x-middleware-rewrite')).toBeNull();
  });

  it('rewrites an unknown region to /__missing with x-edge-section=photos where the fetch is refused', async () => {
    expect(canFetchNeutral(PROD_HOST)).toBe(false);
    const response = await run(`https://${PROD_HOST}/photos/regions/nf-token`);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(response.headers.get('x-middleware-rewrite')).toMatch(/\/__missing$/);
    expect(forwarded(response).get('x-edge-section')).toBe('photos');
  });

  it('knows the three registry regions', () => {
    expect(regionRouteIds).toEqual(['ortler', 'saalfelden', 'zermatt']);
  });

  it.each(regionRouteIds)('passes the region page /photos/regions/%s through', async (id) => {
    const response = await run(`https://${PROD_HOST}/photos/regions/${id}`);

    expect(response.headers.get('x-middleware-rewrite')).toBeNull();
    expect(response.headers.get('x-middleware-next')).toBe('1');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('treats the bare /photos/regions as a photo-slug miss', async () => {
    const response = await run(`https://${PROD_HOST}/photos/regions`);

    expect(response.headers.get('x-middleware-rewrite')).toMatch(/\/__missing$/);
    expect(forwarded(response).get('x-edge-section')).toBe('photos');
  });

  it("passes a region's OG card path (four segments) through untouched", async () => {
    const response = await run(
      `https://${PROD_HOST}/photos/regions/zermatt/opengraph-image-abc/card`
    );

    expect(response.headers.get('x-middleware-rewrite')).toBeNull();
    expect(response.headers.get('x-middleware-next')).toBe('1');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('matches a region id case-sensitively: /photos/regions/Zermatt is a miss', async () => {
    const response = await run(`https://${PROD_HOST}/photos/regions/Zermatt`);

    expect(response.headers.get('x-middleware-rewrite')).toMatch(/\/__missing$/);
    expect(forwarded(response).get('x-edge-section')).toBe('photos');
  });
});

describe('proxy(): legacy ?view= redirect (18 D-03, PHOTO-06; T-18-44, T-18-45)', () => {
  // The retired grid and carousel URLs answer 308 to the Zermatt region page,
  // built from the constant, with no query and no hash. Every other value
  // (map, unknown, a wrong case, a repeated parameter, none) renders /photos.
  const TARGET = `https://${PROD_HOST}/photos/regions/zermatt`;

  it('the legacy region is a registry region', () => {
    expect(LEGACY_VIEW_REGION).toBe('zermatt');
    expect(regionRouteIds).toContain(LEGACY_VIEW_REGION);
  });

  it.each(['grid', 'carousel'])(
    '/photos?view=%s answers 308 with Location /photos/regions/zermatt and no query',
    async (view) => {
      const response = await run(`https://${PROD_HOST}/photos?view=${view}`);

      expect(response.status).toBe(308);
      const location = response.headers.get('location') ?? '';
      expect(location).toBe(TARGET);
      expect(location).toMatch(/\/photos\/regions\/zermatt$/);
      expect(location).not.toContain('?');
      expect(response.headers.get('x-middleware-next')).toBeNull();
      expect(response.headers.get('x-middleware-rewrite')).toBeNull();
      expect(fetchMock).not.toHaveBeenCalled();
    }
  );

  it('drops every other parameter and the hash: /photos?view=grid&x=1#top', async () => {
    const response = await run(`https://${PROD_HOST}/photos?view=grid&x=1#top`);

    expect(response.status).toBe(308);
    expect(response.headers.get('location')).toBe(TARGET);
  });

  it('keeps the request origin (a relative target, never an input host)', () => {
    expect(String(legacyViewRedirect(new URL('http://localhost:3000/photos?view=carousel')))).toBe(
      'http://localhost:3000/photos/regions/zermatt'
    );
  });

  it.each([
    ['?view=map', 'the Map was /photos itself'],
    ['?view=xyz', 'an unknown value'],
    ['?view=GRID', 'a wrong case'],
    ['?view=Carousel', 'a wrong case'],
    ['?view=grid&view=grid', 'a repeated parameter'],
    ['?view=grid&view=carousel', 'a repeated parameter'],
    ['?view=', 'an empty value'],
    ['?view=%20grid', 'a padded value'],
    ['', 'no parameter'],
  ])('/photos%s passes to the overview with no Location (%s)', async (query) => {
    const response = await run(`https://${PROD_HOST}/photos${query}`);

    expect(response.status).toBe(200);
    expect(response.headers.get('location')).toBeNull();
    expect(response.headers.get('x-middleware-next')).toBe('1');
    expect(response.headers.get('content-security-policy')).toContain("default-src 'self'");
  });

  it.each(['/photos/', '/photos/regions/zermatt', '/photos/riffelsee', '/projects', '/'])(
    'a view parameter on %s is not a legacy view URL',
    (path) => {
      expect(legacyViewRedirect(new URL(`https://${PROD_HOST}${path}?view=grid`))).toBeNull();
    }
  );

  // The contact sheet's parameter (22-08; REGION-09, D-15) has the same value as the old view.
  it.each(['/photos', '/photos/regions/zermatt'])(
    '%s?layout=grid is not a legacy view URL',
    (path) => {
      expect(legacyViewRedirect(new URL(`https://${PROD_HOST}${path}?layout=grid`))).toBeNull();
    }
  );
});
