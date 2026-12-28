/**
 * The photo LCP gate (PERF-04; 20 WR-01, 21 D-37): judges what the perf suite
 * measured against e2e/perf/photo-baseline.json. The budget only means something
 * for the page, photo and number of runs it was measured with, so those are
 * checked as well as the time. Nothing is rounded.
 *
 * Two files of the photo count: the large picture and the page's own preview, a
 * 1024 WebP that components/photos/StagePhoto.tsx stacks under it. Both paint at
 * the same size, and a later picture replaces the LCP element only if it is
 * larger, so the one that paints first is the LCP element. The large picture
 * also exists in 1024, as AVIF, so for the preview the file type must match too.
 * The limit: a slower large picture never fails this gate, because the preview
 * then paints first in every run. The suite records when the large picture had
 * arrived (`photoLargeMs`), without a limit.
 *
 * Pure and without a Playwright import, so Jest proves each fault
 * (lib/__tests__/photo-lcp-gate.test.ts); the suite itself runs by hand only.
 */

export interface PhotoGateSample {
  /** The HTTP status of the photo page, null when there was no response. */
  photoStatus: number | null;
  /** The pathname the response came from, null when there was no response. */
  photoPage: string | null;
  photoLcpMs: number;
  /** The LCP element's file name, empty for a text element. */
  photoLcpFile: string;
}

export interface PhotoGateResult {
  /** The median over the runs. */
  photoLcpMs: number;
  runs: number;
  samples: PhotoGateSample[];
}

export interface PhotoGateBaseline {
  photoLcpBudgetMs: number;
  photoLcpFile: string;
  /** The page's preview of the same photo; without it only photoLcpFile passes. */
  photoLcpPreviewFile?: string;
  page: string;
  runs: number;
}

/** The name up to the first dot: photo and width, without the content hash. */
const stem = (file: string) => file.split('.')[0];

/** The file type: the text after the last dot. */
const fileType = (file: string) => file.split('.').pop();

/** Whether a file is the budget's photo: its large picture or the page's preview. */
function isBudgetPhoto(file: string, baseline: PhotoGateBaseline): boolean {
  if (!file) return false;
  if (stem(file) === stem(baseline.photoLcpFile)) return true;
  const preview = baseline.photoLcpPreviewFile;
  return !!preview && stem(file) === stem(preview) && fileType(file) === fileType(preview);
}

/** One text per problem; empty when the gate passes. */
export function photoGateProblems(result: PhotoGateResult, baseline: PhotoGateBaseline): string[] {
  const problems: string[] = [];
  const accepted = baseline.photoLcpPreviewFile
    ? `${baseline.photoLcpFile} or its preview ${baseline.photoLcpPreviewFile}`
    : baseline.photoLcpFile;

  for (const [i, sample] of result.samples.entries()) {
    const { photoStatus, photoPage, photoLcpMs, photoLcpFile } = sample;
    const run = `run ${i + 1}:`;
    if (photoStatus !== 200) {
      problems.push(`${run} the photo page answered with status ${photoStatus}, not 200`);
    }
    if (photoPage !== baseline.page) {
      problems.push(`${run} measured the page ${photoPage}, the budget is for ${baseline.page}`);
    }
    if (!isBudgetPhoto(photoLcpFile, baseline)) {
      problems.push(
        `${run} the LCP element is ${photoLcpFile || 'a text or other element with no file'}, ` +
          `the budget is for ${accepted}`
      );
    }
    if (!Number.isFinite(photoLcpMs) || photoLcpMs <= 0) {
      problems.push(`${run} photo LCP ${photoLcpMs} ms is no measurement`);
    }
  }

  // The announced count and the samples can each be wrong on their own.
  for (const count of new Set([result.runs, result.samples.length])) {
    if (count !== baseline.runs) {
      problems.push(`the median comes from ${count} run(s), the budget needs ${baseline.runs}`);
    }
  }

  // Written as "not within", so NaN or a missing budget fails too.
  if (!(result.photoLcpMs <= baseline.photoLcpBudgetMs)) {
    problems.push(
      `PERF-04: median photo LCP ${result.photoLcpMs} ms must be <= the budget of ${baseline.photoLcpBudgetMs} ms`
    );
  }

  return problems;
}
