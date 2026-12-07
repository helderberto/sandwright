import { setTimeout } from 'node:timers/promises';
import { fetchIssues, type Issue } from '#/issues';
import { dayKey, msUntilNextDay, usedOn } from './daily-budget.ts';
import { pickReady } from './pick-ready.ts';
import type { Attempt, PickedIssue, Sleep, Usage, WatchOptions } from './types.ts';

interface Settled<R> {
  readonly issue: number;
  readonly startedAt: number;
  readonly result: R | Error;
}

interface Running<R> {
  readonly issue: number;
  readonly settled: Promise<Settled<R>>;
}

interface WatchState<R> {
  readonly running: readonly Running<R>[];
  readonly attempts: readonly Attempt[];
  readonly usage: readonly Usage[];
  readonly results: readonly (R | Error)[];
}

const toError = (error: unknown) => (error instanceof Error ? error : new Error(String(error)));

const realSleep: Sleep = ({ ms, signal }) =>
  setTimeout(ms, undefined, { signal }).catch(() => undefined);

// Checks GitHub for ready issues every pollMs, and after each run, until the signal aborts.
export const watchIssues = async <R>(options: WatchOptions<R>): Promise<readonly (R | Error)[]> => {
  const { gh, start, succeeded, limit, pollMs, dailyBudgetMs, signal, warn } = options;
  const sleep = options.sleep ?? realSleep;

  const launch = (pick: PickedIssue): Running<R> => {
    const startedAt = Date.now();
    const issue = pick.issue.number;
    const settled = start(pick).then(
      (result) => ({ issue, startedAt, result }),
      (error: unknown) => ({ issue, startedAt, result: toError(error) }),
    );
    return { issue, settled };
  };

  const poll = (): Promise<readonly Issue[]> =>
    fetchIssues({ gh, numbers: [] }).catch((error: unknown) => {
      warn(
        `Couldn't check GitHub for ready issues: ${toError(error).message}. Trying again later.`,
      );
      return [];
    });

  // A wait ends early when a run finishes. Its timer stops then, so it never holds the process.
  const nextEvent = async ({ ms, running }: { ms: number; running: readonly Running<R>[] }) => {
    const woken = new AbortController();
    const timer = sleep({ ms, signal: AbortSignal.any([signal, woken.signal]) }).then(() => null);
    const event = await Promise.race([timer, ...running.map(({ settled }) => settled)]);
    woken.abort();
    return event;
  };

  const step = async (state: WatchState<R>): Promise<readonly (R | Error)[]> => {
    if (signal.aborted) {
      const rest = await Promise.all(state.running.map(({ settled }) => settled));
      return [...state.results, ...rest.map(({ result }) => result)];
    }
    const now = new Date();
    const paused =
      dailyBudgetMs !== null && usedOn({ usage: state.usage, day: dayKey(now) }) >= dailyBudgetMs;
    const ready = paused ? [] : await poll();
    const picks = pickReady({
      ready,
      running: state.running.map(({ issue }) => issue),
      attempts: state.attempts,
    }).slice(0, Math.max(0, limit - state.running.length));
    const running = [...state.running, ...picks.map(launch)];
    const ms = paused ? msUntilNextDay(now) : pollMs;
    options.onNextCheck?.(new Date(now.getTime() + ms).toISOString());
    const event = await nextEvent({ ms, running });
    if (event === null) {
      return step({ ...state, running });
    }
    const { issue, startedAt, result } = event;
    const finishedAt = Date.now();
    return step({
      running: running.filter((run) => run.issue !== issue),
      attempts: [...state.attempts, { issue, ok: !(result instanceof Error) && succeeded(result) }],
      usage: [...state.usage, { day: dayKey(new Date(finishedAt)), ms: finishedAt - startedAt }],
      results: [...state.results, result],
    });
  };

  return step({ running: [], attempts: [], usage: [], results: [] });
};
