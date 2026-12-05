import type { Outcome, RunRecord } from '#/shared';
import { finishedRecord, startedRecord } from './run-record.ts';

export type SaveRecord = (record: RunRecord) => Promise<void>;

export interface TrackedRun {
  readonly outcome: Outcome | Error;
  readonly record: RunRecord;
}

const toError = (error: unknown) => (error instanceof Error ? error : new Error(String(error)));

const isoNow = () => new Date().toISOString();

// Saves the record as the run starts and as it ends. The outcome passes through untouched.
export const trackRun = async (
  {
    record,
    save,
    signal,
    now = isoNow,
  }: { record: RunRecord; save: SaveRecord; signal: AbortSignal; now?: () => string },
  run: () => Promise<Outcome>,
): Promise<TrackedRun> => {
  const started = startedRecord({ record, now: now() });
  await save(started);
  const outcome = await run().catch(toError);
  const finished = finishedRecord({
    record: started,
    outcome,
    aborted: signal.aborted,
    now: now(),
  });
  await save(finished);
  return { outcome, record: finished };
};
