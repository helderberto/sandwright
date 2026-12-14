import { REVIEW_VERDICT, type RunRecord } from '#/shared';
import type { LessonEvent } from './types.ts';

// The findings of the first round that sent the run back for another pass.
export const reworkEvent = (record: RunRecord): LessonEvent | null => {
  const index = record.reviews.findIndex(
    ({ verdict, findings }) => verdict === REVIEW_VERDICT.changes && findings.length > 0,
  );
  const found = record.reviews[index];
  if (record.prUrl === null || found === undefined || index === record.reviews.length - 1) {
    return null;
  }
  return {
    kind: 'rework',
    runId: record.id,
    pr: record.prUrl,
    excerpt: found.findings
      .map(({ file, line, problem }) => `${file}${line === null ? '' : `:${line}`} ${problem}`)
      .join('\n'),
  };
};
