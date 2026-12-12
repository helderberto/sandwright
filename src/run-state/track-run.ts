import {
  redactHandoff,
  type Handover,
  RUN_PHASE,
  RUN_STATUS,
  type Outcome,
  type RunContext,
  type RunDiff,
  type RunPass,
  type RunRecord,
  type TrackActivity,
  type TrackCheck,
  type TrackPass,
  type TrackPassEnd,
  type TrackReview,
  type TrackWait,
} from '#/shared';
import { ACTIVITY_SAVE_MS } from './constants.ts';
import { endOpenPasses, startedPass, withEnd, withPasses } from './pass-record.ts';
import { checkDetail, enteredPhase, withActivity, type PhaseEntry } from './phase-record.ts';
import { finishedRecord, startedRecord } from './run-record.ts';

export type SaveRecord = (record: RunRecord) => Promise<void>;

// Saves the run as paused at the agent's plan limit, and as running again once it resumes.
// switched saves the run as handed to the next agent in its fallback chain.
export interface TrackPause {
  readonly paused: (resumesAt: string | null) => Promise<void>;
  readonly resumed: () => Promise<void>;
  readonly switched: (handover: Handover) => Promise<void>;
}

export type ReadDiff = (record: RunRecord) => Promise<RunDiff | null>;

const noDiff: ReadDiff = async () => null;

export type Trackers = Omit<RunContext, 'signal'>;

export interface TrackedRun {
  readonly outcome: Outcome | Error;
  readonly record: RunRecord;
}

const toError = (error: unknown) => (error instanceof Error ? error : new Error(String(error)));

const isoNow = () => new Date().toISOString();

// Saves the record as the run starts, as it moves through its phases and passes, and as it ends.
// Saves run one after another, so a late one never overwrites a newer record.
// The outcome passes through untouched. A run stopped before its turn never starts.
export const trackRun = async (
  {
    record,
    save,
    signal,
    now = isoNow,
    readDiff = noDiff,
  }: {
    record: RunRecord;
    save: SaveRecord;
    signal: AbortSignal;
    now?: () => string;
    // What the branch changed against its base, read as each pass ends.
    readDiff?: ReadDiff;
  },
  run: (trackers: Trackers, pause: TrackPause) => Promise<Outcome>,
): Promise<TrackedRun> => {
  if (signal.aborted) {
    const outcome = toError(signal.reason);
    const skipped = finishedRecord({ record, outcome, aborted: true, now: now() });
    await save(skipped);
    return { outcome, record: skipped };
  }
  const started = startedRecord({ record, now: now() });
  // The record's parts arrive one at a time while the run works: local maps hold them.
  const passes = new Map<number, RunPass>();
  const state = new Map<'record', RunRecord>([['record', started]]);
  const pending = new Map<'saved', Promise<void>>([['saved', Promise.resolve()]]);
  const activitySavedAt = new Map([['at', Date.parse(started.startedAt ?? '')]]);
  const current = () =>
    withPasses({ record: state.get('record') ?? started, passes: [...passes.values()] });
  const update = (change: (record: RunRecord) => RunRecord) =>
    state.set('record', change(state.get('record') ?? started));
  const saveCurrent = () => {
    const record = current();
    const saved = (pending.get('saved') ?? Promise.resolve()).then(() => save(record));
    pending.set('saved', saved);
    return saved;
  };
  const enter = ({ entry, at }: { entry: PhaseEntry; at: string }) => {
    update((record) => enteredPhase({ record, entry, now: at }));
    return saveCurrent();
  };
  await saveCurrent();
  const trackPass: TrackPass = async (start, work) => {
    const at = now();
    const pass = startedPass({
      start,
      run: { number: passes.size + 1, lineage: record.lineage, now: at },
    });
    passes.set(pass.number, pass);
    await enter({ entry: { phase: RUN_PHASE.working, detail: null }, at });
    const result = await work();
    passes.set(pass.number, { ...pass, endedAt: now() });
    await saveCurrent();
    return result;
  };
  const trackPassEnd: TrackPassEnd = async ({ handoff, sessionId, ...end }) => {
    const pass = withEnd({ pass: passes.get(passes.size), end });
    if (pass !== undefined) {
      passes.set(pass.number, pass);
    }
    if (handoff !== undefined) {
      update((record) => ({ ...record, handoff: redactHandoff({ handoff }) }));
    }
    if (sessionId !== undefined) {
      update((record) => ({ ...record, sessionId }));
    }
    const diff = await readDiff(current()).catch(() => null);
    if (diff !== null) {
      update((record) => ({ ...record, diff }));
    }
    await saveCurrent();
  };
  const trackCheck: TrackCheck = (check) =>
    enter({ entry: { phase: RUN_PHASE.checking, detail: checkDetail(check) }, at: now() });
  const trackWait: TrackWait = (why) =>
    enter({ entry: { phase: RUN_PHASE.waiting, detail: why }, at: now() });
  const trackReview: TrackReview = async (work) => {
    await enter({ entry: { phase: RUN_PHASE.reviewing, detail: null }, at: now() });
    const review = await work();
    const at = now();
    update((current) => ({
      ...current,
      reviews: [...current.reviews, { round: current.reviews.length + 1, at, ...review }],
    }));
    await saveCurrent();
    return review;
  };
  const trackActivity: TrackActivity = (text) => {
    const at = now();
    update((record) => withActivity({ record, text, now: at }));
    if (Date.parse(at) - (activitySavedAt.get('at') ?? 0) >= ACTIVITY_SAVE_MS) {
      activitySavedAt.set('at', Date.parse(at));
      void saveCurrent();
    }
  };
  const pause: TrackPause = {
    paused: async (resumesAt) => {
      endOpenPasses({ passes: [...passes.values()], now: now() }).forEach((pass) =>
        passes.set(pass.number, pass),
      );
      update((record) => ({ ...record, status: RUN_STATUS.paused, resumesAt }));
      await saveCurrent();
    },
    resumed: async () => {
      update((record) => ({ ...record, status: RUN_STATUS.running, resumesAt: null }));
      await saveCurrent();
    },
    switched: async ({ model, ...handover }) => {
      const at = now();
      endOpenPasses({ passes: [...passes.values()], now: at }).forEach((pass) =>
        passes.set(pass.number, pass),
      );
      update((record) => ({
        ...record,
        agent: handover.to,
        model,
        switches: [...record.switches, { ...handover, at, afterPass: passes.size }],
      }));
      await saveCurrent();
    },
  };
  const outcome = await run(
    { trackPass, trackPassEnd, trackCheck, trackWait, trackReview, trackActivity },
    pause,
  ).catch(toError);
  const finished = finishedRecord({
    record: current(),
    outcome,
    aborted: signal.aborted,
    now: now(),
  });
  await pending.get('saved');
  await save(finished);
  return { outcome, record: finished };
};
