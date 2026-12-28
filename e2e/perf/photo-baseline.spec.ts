import fs from 'fs';
import path from 'path';
import { test, expect, devices, type Browser } from '@playwright/test';
import { regionPhotoViews } from '@/lib/regions';
import { photoGateProblems, type PhotoGateBaseline, type PhotoGateSample } from './photo-gate';

/**
 * Region and photo page LCP (18-19; 18-RESEARCH "sizes per breakpoint (13 #34)
 * and LCP"). The photo page is a gate (PERF-04, plan 20-09): its median may be
 * at most `photoLcpBudgetMs` in e2e/perf/photo-baseline.json, the budget Tim set,
 * and a median equal to it passes. The gate (./photo-gate.ts) also checks that
 * every run got a 200 from the page the budget was measured on, that the LCP
 * element was that photo (its large picture or its preview), and that the number
 * of runs is the baseline's (20 WR-01). The two region pages are record-only:
 * every sample must have measured something, with no upper limit.
 *
 * Same lab profile as HOME-08 (e2e/perf/home-baseline.spec.ts): an emulated
 * Pixel 7 with 4x CPU slowdown and a ~1.6 Mbps / 150 ms network, a fresh
 * context (cold cache) per sample. Per run it loads three pages:
 *   - the Zermatt region page, /photos/regions/zermatt (`region` in the log, so
 *     the number stays comparable with 18-29's),
 *   - the Saalfelden region page, /photos/regions/saalfelden, whose header image
 *     Phase 19 changes from the cover photo to the drone loop's poster: the
 *     poster may be no slower than the cover in this same setup (19 D-05), and
 *   - the film-scan photo page (the one Zermatt photo with a film line),
 * and records the last `largest-contentful-paint` entry of each; the medians
 * over the runs are `regionLcpMs`, `loopRegionLcpMs` and `photoLcpMs`.
 * `loopRegionLcpFile` and `photoLcpFile` name the LCP element's file on the
 * Saalfelden and the photo page, so the log line shows which image each number
 * belongs to. `runId` is the GitHub Actions run the numbers come from.
 *
 * `photoLargeMs` is when the photo page's large picture had arrived, and
 * `photoLargeFile` which file that was. It is record-only, without a limit (21
 * WR-05): the LCP stops showing a slower large picture as soon as the preview
 * paints first, so this number is the one that shows it.
 *
 * On demand only, through the `perf` project ("Full suite", part perf), never in
 * the functional or visual runs. The JSON is written to PHOTO_LCP_OUT (default
 * test-results/photo-baseline.json), attached to the test, and summarised in one
 * 'PHOTO-LCP:' log line, all before the gate, so a failing run keeps its evidence.
 * PHOTO_LCP_RUNS=1 is for a local look and fails the gate on purpose: it takes
 * one sample, and the budget needs the default of 5. Recorded baselines always
 * use the default (the HOME08_RUNS convention).
 */

const RUNS = Number(process.env.PHOTO_LCP_RUNS ?? 5);
const PROFILE = {
  device: 'Pixel 7',
  cpuSlowdown: 4,
  latencyMs: 150,
  downloadBps: 1.6e6 / 8, // 200000 bytes/s
  uploadBps: 750e3 / 8, // 93750 bytes/s
} as const;
const SETTLE_MS = 3000;

const REGION_PATH = '/photos/regions/zermatt';

/**
 * The region whose header holds the drone loop from 19-04 on, and its cover
 * photo until then. Measured so the loop's poster can be compared with that
 * cover in one setup (19 D-05 as amended).
 */
const LOOP_REGION_PATH = '/photos/regions/saalfelden';

/** The film-scan photo: the one Zermatt photo whose strip carries a film line. */
const filmScans = regionPhotoViews('zermatt').filter((v) => v.strip.filmLine);

interface Sample extends PhotoGateSample {
  regionLcpMs: number;
  loopRegionLcpMs: number;
  loopRegionLcpFile: string;
  photoLargeMs: number;
  photoLargeFile: string;
}

interface Lcp {
  /** The last LCP entry's startTime (NaN if there was none). */
  ms: number;
  /** The last path segment of that entry's url (empty for a text element). */
  file: string;
  /** The HTTP status of the page (null without a response). */
  status: number | null;
  /** The pathname the response came from, after any redirect (null without a response). */
  page: string | null;
  /** When the stage's large picture had arrived (NaN on a page without one, or if it never did). */
  largeMs: number;
  /** The last path segment of the file the browser chose for it (empty without one). */
  largeFile: string;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** The last LCP entry of one cold load of `url` under the profile. */
async function measureLcp(browser: Browser, baseURL: string, url: string): Promise<Lcp> {
  const context = await browser.newContext({
    ...devices[PROFILE.device],
    baseURL,
    serviceWorkers: 'block',
  });
  try {
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: PROFILE.cpuSlowdown });
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: PROFILE.latencyMs,
      downloadThroughput: PROFILE.downloadBps,
      uploadThroughput: PROFILE.uploadBps,
    });

    const response = await page.goto(url, { waitUntil: 'load', timeout: 120_000 });
    await page.waitForTimeout(SETTLE_MS);
    const lcp = await page.evaluate(
      () =>
        new Promise<{ ms: number; file: string }>((resolve) => {
          // No LCP entry at all resolves NaN, which the checks after the JSON reject.
          const fallback = setTimeout(() => resolve({ ms: Number.NaN, file: '' }), 5000);
          new PerformanceObserver((list) => {
            const entries = list.getEntries();
            if (entries.length === 0) return;
            clearTimeout(fallback);
            const last = entries[entries.length - 1] as PerformanceEntry & { url?: string };
            const file = last.url ? (new URL(last.url).pathname.split('/').pop() ?? '') : '';
            resolve({ ms: last.startTime, file });
          }).observe({ type: 'largest-contentful-paint', buffered: true });
        })
    );
    const large = await page.evaluate(() => {
      const img = document.querySelector<HTMLImageElement>('[data-stage-layer="large"] img');
      const url = img?.currentSrc;
      if (!url) return { largeMs: Number.NaN, largeFile: '' };
      const [entry] = performance.getEntriesByName(url, 'resource') as PerformanceResourceTiming[];
      return {
        largeMs: entry?.responseEnd ?? Number.NaN,
        largeFile: new URL(url).pathname.split('/').pop() ?? '',
      };
    });
    return {
      ...lcp,
      ...large,
      status: response?.status() ?? null,
      page: response ? new URL(response.url()).pathname : null,
    };
  } finally {
    await context.close();
  }
}

test('photo page mobile LCP within its budget (PERF-04), region pages record-only', async ({
  browser
}, testInfo) => {
  expect(Number.isInteger(RUNS) && RUNS > 0, 'PHOTO_LCP_RUNS must be a positive integer').toBe(
    true
  );
  expect(filmScans, 'exactly one Zermatt photo is a film scan').toHaveLength(1);
  test.setTimeout(RUNS * 3 * 60_000 + 60_000);
  const baseURL = testInfo.project.use.baseURL ?? 'http://localhost:3000';
  const photoPath = `/photos/${filmScans[0].slug}`;

  const samples: Sample[] = [];
  for (let run = 0; run < RUNS; run++) {
    const region = await measureLcp(browser, baseURL, REGION_PATH);
    const loopRegion = await measureLcp(browser, baseURL, LOOP_REGION_PATH);
    const photo = await measureLcp(browser, baseURL, photoPath);
    samples.push({
      regionLcpMs: region.ms,
      loopRegionLcpMs: loopRegion.ms,
      loopRegionLcpFile: loopRegion.file,
      photoStatus: photo.status,
      photoPage: photo.page,
      photoLcpMs: photo.ms,
      photoLcpFile: photo.file,
      photoLargeMs: photo.largeMs,
      photoLargeFile: photo.largeFile,
    });
  }

  const configDir = testInfo.config.configFile
    ? path.dirname(testInfo.config.configFile)
    : process.cwd();
  const playwrightVersion = JSON.parse(
    fs.readFileSync(path.join(configDir, 'node_modules/@playwright/test/package.json'), 'utf-8')
  ).version as string;

  const result = {
    regionLcpMs: median(samples.map((s) => s.regionLcpMs)),
    loopRegionLcpMs: median(samples.map((s) => s.loopRegionLcpMs)),
    // One name when every run agrees; the distinct names joined with '+' if not.
    loopRegionLcpFile: [...new Set(samples.map((s) => s.loopRegionLcpFile))].join('+'),
    photoLcpMs: median(samples.map((s) => s.photoLcpMs)),
    photoLcpFile: [...new Set(samples.map((s) => s.photoLcpFile))].join('+'),
    photoLargeMs: median(samples.map((s) => s.photoLargeMs)),
    photoLargeFile: [...new Set(samples.map((s) => s.photoLargeFile))].join('+'),
    runs: RUNS,
    samples,
    pages: { region: REGION_PATH, loopRegion: LOOP_REGION_PATH, photo: photoPath },
    profile: PROFILE,
    commit: process.env.GITHUB_SHA ?? 'local',
    runId: process.env.GITHUB_RUN_ID ?? 'local',
    playwrightVersion,
    browserVersion: browser.version(),
    containerTag: process.env.PW_CONTAINER_TAG ?? 'local',
    recordedAt: new Date().toISOString(),
  };

  const out = path.resolve(
    configDir,
    process.env.PHOTO_LCP_OUT ?? 'test-results/photo-baseline.json'
  );
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(result, null, 2) + '\n', 'utf-8');
  await testInfo.attach('photo-baseline.json', {
    body: JSON.stringify(result, null, 2),
    contentType: 'application/json',
  });
  console.log(
    `PHOTO-LCP: region ${result.regionLcpMs.toFixed(0)} ms, ` +
      `saalfelden ${result.loopRegionLcpMs.toFixed(0)} ms [${result.loopRegionLcpFile}], ` +
      `photo ${result.photoLcpMs.toFixed(0)} ms [${result.photoLcpFile}], ` +
      `large picture there ${result.photoLargeMs.toFixed(0)} ms [${result.photoLargeFile}] ` +
      `(median of ${RUNS}; ${REGION_PATH}, ${LOOP_REGION_PATH}, ${photoPath}) -> ${out}`
  );

  // PERF-04 gate, judged only now that the evidence is written.
  const baseline = JSON.parse(
    fs.readFileSync(path.join(configDir, 'e2e/perf/photo-baseline.json'), 'utf-8')
  ) as PhotoGateBaseline;
  const problems = photoGateProblems(result, baseline);
  expect(problems, `\n${problems.join('\n')}\n`).toEqual([]);

  // The regions stay record-only: every sample must have measured something.
  for (const [i, s] of samples.entries()) {
    expect(
      Number.isFinite(s.regionLcpMs) && s.regionLcpMs > 0,
      `run ${i + 1}: region LCP ${s.regionLcpMs}`
    ).toBe(true);
    expect(
      Number.isFinite(s.loopRegionLcpMs) && s.loopRegionLcpMs > 0,
      `run ${i + 1}: loop region LCP ${s.loopRegionLcpMs}`
    ).toBe(true);
  }
});
