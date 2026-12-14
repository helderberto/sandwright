import { REWORK_REASONS, RUN_STATUS, runCost, type RunRecord } from '#/shared';
import type { EvalOutcome } from './types.ts';

const durationMs = ({ startedAt, finishedAt }: RunRecord) =>
  startedAt === null || finishedAt === null ? null : Date.parse(finishedAt) - Date.parse(startedAt);

export const recordOutcome = (record: RunRecord): EvalOutcome => ({
  checksPassed: record.status === RUN_STATUS.done,
  verdict: record.reviews.at(-1)?.verdict ?? null,
  reworkPasses: record.passes.filter(({ reason }) => REWORK_REASONS.includes(reason)).length,
  costUsd: runCost(record),
  durationMs: durationMs(record),
});
