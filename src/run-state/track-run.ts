import { RUN_STATUS, type Outcome, type RunPass, type RunRecord, type TrackPass } from '#/shared';
import { endOpenPasses, startedPass, withPasses } from './pass-record.ts';
import { finishedRecord, startedRecord } from './run-record.ts';

export type SaveRecord = (record: RunRecord) => Promise<void>;

// Saves the run as paused at the agent's plan limit, and as running again once it resumes.
export interface TrackPause {
  readonly paused: (resumesAt: string | null) => Promise<void>;
  readonly resumed: () => Promise<void>;
}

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
  run: (trackPass: TrackPass, pause: TrackPause) => Promise<Outcome>,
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
  const phase = new Map<'pause', Pick<RunRecord, 'status' | 'resumesAt'>>();
  const current = () =>
    withPasses({ record: { ...started, ...phase.get('pause') }, passes: [...passes.values()] });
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
  const pause: TrackPause = {
    paused: async (resumesAt) => {
      endOpenPasses({ passes: [...passes.values()], now: now() }).forEach((pass) =>
        passes.set(pass.number, pass),
      );
      phase.set('pause', { status: RUN_STATUS.paused, resumesAt });
      await save(current());
    },
    resumed: async () => {
      phase.set('pause', { status: RUN_STATUS.running, resumesAt: null });
      await save(current());
    },
  };
  const outcome = await run(trackPass, pause).catch(toError);
  const finished = finishedRecord({
    record: current(),
    outcome,
    aborted: signal.aborted,
    now: now(),
  });
  await save(finished);
  return { outcome, record: finished };
};
