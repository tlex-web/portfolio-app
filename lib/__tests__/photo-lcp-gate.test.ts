/**
 * @jest-environment node
 */
/**
 * The photo LCP gate judges what it measured (PERF-04; 20 WR-01, 21 D-37). The
 * perf suite runs by hand only, so each fault gets its fast proof here. The
 * budget, page, file and run count come from the committed
 * e2e/perf/photo-baseline.json, so a changed baseline is tested as well.
 */
import { describe, expect, it } from '@jest/globals';
import fs from 'node:fs';
import path from 'node:path';
import {
  photoGateProblems,
  type PhotoGateBaseline,
  type PhotoGateResult,
  type PhotoGateSample,
} from '../../e2e/perf/photo-gate';

const baseline = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), 'e2e/perf/photo-baseline.json'), 'utf-8')
) as PhotoGateBaseline & { measuredMedianMs: number };

/** What the perf suite records when every run measured the right photo. */
function goodResult(): PhotoGateResult {
  return {
    photoLcpMs: baseline.measuredMedianMs,
    runs: baseline.runs,
    samples: Array.from({ length: baseline.runs }, () => ({
      photoStatus: 200,
      photoPage: baseline.page,
      photoLcpMs: baseline.measuredMedianMs,
      photoLcpFile: baseline.photoLcpFile,
    })),
  };
}

/** The problems when only run 3 differs from a good result. */
function withRun3(patch: Partial<PhotoGateSample>): string[] {
  const result = goodResult();
  Object.assign(result.samples[2], patch);
  return photoGateProblems(result, baseline);
}

/** The problems when only the median differs from a good result. */
const withMedian = (photoLcpMs: number) =>
  photoGateProblems({ ...goodResult(), photoLcpMs }, baseline);

describe('photoGateProblems: runs that pass', () => {
  it('passes the committed baseline when every run measured its photo', () => {
    expect(photoGateProblems(goodResult(), baseline)).toEqual([]);
  });

  it('passes a median that equals the budget', () => {
    expect(withMedian(baseline.photoLcpBudgetMs)).toEqual([]);
  });

  it('passes the same photo with a new content hash', () => {
    const photoLcpFile = baseline.photoLcpFile.replace(/\.[0-9a-f]{10}\./, '.0123456789.');
    expect(photoLcpFile).not.toBe(baseline.photoLcpFile);
    expect(withRun3({ photoLcpFile })).toEqual([]);
  });
});

describe('photoGateProblems: the median', () => {
  it('fails a median 0.1 ms over the budget, without rounding', () => {
    const over = baseline.photoLcpBudgetMs + 0.1;
    expect(withMedian(over)).toEqual([
      `PERF-04: median photo LCP ${over} ms must be <= the budget of ${baseline.photoLcpBudgetMs} ms`,
    ]);
  });

  it('fails a median that is not a number', () => {
    expect(withMedian(Number.NaN)).toEqual([
      expect.stringContaining('PERF-04: median photo LCP NaN ms'),
    ]);
  });

  it('fails a baseline without a budget', () => {
    const noBudget = { ...baseline, photoLcpBudgetMs: undefined } as unknown as PhotoGateBaseline;
    expect(photoGateProblems(goodResult(), noBudget)).toEqual([
      expect.stringContaining('the budget of undefined ms'),
    ]);
  });
});

describe('photoGateProblems: what each run measured', () => {
  it('fails a run whose page answered 500', () => {
    expect(withRun3({ photoStatus: 500 })).toEqual([expect.stringMatching(/^run 3: .*\b500\b/)]);
  });

  it('fails a run without a response', () => {
    expect(withRun3({ photoStatus: null })).toEqual([expect.stringMatching(/^run 3: .*\bnull\b/)]);
  });

  it('fails a run on another page', () => {
    expect(withRun3({ photoPage: '/photos/another-photo' })).toEqual([
      expect.stringMatching(/^run 3: .*\/photos\/another-photo/),
    ]);
  });

  it('fails a run whose LCP element is another photo', () => {
    expect(withRun3({ photoLcpFile: 'another-photo-1600.0123456789.avif' })).toEqual([
      expect.stringMatching(/^run 3: .*another-photo-1600/),
    ]);
  });

  it('fails a run whose LCP element is another width of the photo', () => {
    const photoLcpFile = baseline.photoLcpFile.replace(/-\d+\./, '-640.');
    expect(photoLcpFile).not.toBe(baseline.photoLcpFile);
    expect(withRun3({ photoLcpFile })).toEqual([expect.stringMatching(/^run 3: .*-640\./)]);
  });

  it('fails a run whose LCP element is a text', () => {
    expect(withRun3({ photoLcpFile: '' })).toEqual([expect.stringMatching(/^run 3: .*no file/)]);
  });

  it('fails a run with an LCP of 0 ms', () => {
    expect(withRun3({ photoLcpMs: 0 })).toEqual([expect.stringMatching(/^run 3: .*\b0 ms/)]);
  });

  it('fails a run without an LCP entry', () => {
    expect(withRun3({ photoLcpMs: Number.NaN })).toEqual([
      expect.stringMatching(/^run 3: .*\bNaN ms/),
    ]);
  });
});

describe('photoGateProblems: the run count', () => {
  it('fails one run where the budget comes from more', () => {
    const good = goodResult();
    expect(photoGateProblems({ ...good, runs: 1, samples: good.samples.slice(0, 1) }, baseline)).toEqual([
      `the median comes from 1 run(s), the budget needs ${baseline.runs}`,
    ]);
  });

  it('fails when a sample of the announced runs is missing', () => {
    const good = goodResult();
    expect(photoGateProblems({ ...good, samples: good.samples.slice(1) }, baseline)).toEqual([
      `the median comes from ${baseline.runs - 1} run(s), the budget needs ${baseline.runs}`,
    ]);
  });
});
