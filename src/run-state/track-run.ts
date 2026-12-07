import type { Outcome, RunPass, RunRecord, TrackPass } from '#/shared';
import { startedPass, withPasses } from './pass-record.ts';
import { finishedRecord, startedRecord } from './run-record.ts';

export type SaveRecord = (record: RunRecord) => Promise<void>;

export interface TrackedRun {
  readonly outcome: Outcome | Error;
  readonly record: RunRecord;
}

const toError = (error: unknown) => (error instanceof Error ? error : new Error(String(error)));

const isoNow = () => new Date().toISOString();

// Saves the record as the run starts, as each pass starts and ends, and as the run ends.
// The outcome passes through untouched. A run stopped before its turn never starts.
export const trackRun = async (
  {
    record,
    save,
    signal,
    now = isoNow,
  }: { record: RunRecord; save: SaveRecord; signal: AbortSignal; now?: () => string },
  run: (trackPass: TrackPass) => Promise<Outcome>,
): Promise<TrackedRun> => {
  if (signal.aborted) {
    const outcome = toError(signal.reason);
    const skipped = finishedRecord({ record, outcome, aborted: true, now: now() });
    await save(skipped);
    return { outcome, record: skipped };
  }
  const started = startedRecord({ record, now: now() });
  await save(started);
  // Passes arrive one at a time while the run works: a local log keyed by number holds them.
  const passes = new Map<number, RunPass>();
  const current = () => withPasses({ record: started, passes: [...passes.values()] });
  const savePass = async (pass: RunPass) => {
    passes.set(pass.number, pass);
    await save(current());
  };
  const trackPass: TrackPass = async (start, work) => {
    const pass = startedPass({
      start,
      run: { number: passes.size + 1, lineage: record.lineage, now: now() },
    });
    await savePass(pass);
    const result = await work();
    await savePass({ ...pass, endedAt: now() });
    return result;
  };
  const outcome = await run(trackPass).catch(toError);
  const finished = finishedRecord({
    record: current(),
    outcome,
    aborted: signal.aborted,
    now: now(),
  });
  await save(finished);
  return { outcome, record: finished };
};
