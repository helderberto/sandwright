import { setTimeout } from 'node:timers/promises';
import { fetchQueue, type Issue } from '#/issues';
import { MACHINE_DOWN_MS, MACHINE_RETRIES } from './constants.ts';
import { busyIssues } from './busy-issues.ts';
import { dayKey, msUntilNextDay, usedOn } from './daily-budget.ts';
import { pickPulls } from './pick-pulls.ts';
import { pickReady } from './pick-ready.ts';
import type { PickedIssue, Running, Sleep, Task, WatchOptions, WatchState } from './types.ts';

const toError = (error: unknown) => (error instanceof Error ? error : new Error(String(error)));

const realSleep: Sleep = ({ ms, signal }) =>
  setTimeout(ms, undefined, { signal }).catch(() => undefined);

const numbersOf = <R>({ running, kind }: { running: readonly Running<R>[]; kind: Task['kind'] }) =>
  running.flatMap(({ task }) => (task.kind === kind ? [task.number] : []));

// Checks GitHub for ready issues every pollMs, and after each run, until the signal aborts.
// With catchUp, it also keeps open pull requests current each time the default branch moves.
export const watchIssues = async <R>(options: WatchOptions<R>): Promise<readonly (R | Error)[]> => {
  const { gh, labels, start, succeeded, limit, pollMs, dailyBudgetMs, signal, warn, catchUp } =
    options;
  const sleep = options.sleep ?? realSleep;

  const launch = ({ task, work }: { task: Task; work: () => Promise<R> }): Running<R> => {
    const startedAt = Date.now();
    const settled = work().then(
      (result) => ({ task, startedAt, result }),
      (error: unknown) => ({ task, startedAt, result: toError(error) }),
    );
    return { task, settled };
  };
  const launchIssue = (pick: PickedIssue) =>
    launch({
      task: { kind: 'issue', number: pick.issue.number, areas: pick.issue.areas },
      work: () => start(pick),
    });

  // Priorities are read again on each poll, so a relabelled issue moves at the next one.
  const poll = (): Promise<readonly Issue[]> =>
    fetchQueue({ gh, labels }).then(
      (queue) => {
        options.onQueue?.(queue);
        return queue.ready;
      },
      (error: unknown) => {
        warn(
          `Couldn't check GitHub for ready issues: ${toError(error).message}. Trying again later.`,
        );
        return [];
      },
    );

  // The stale pull requests are read again only when the default branch moved.
  const refresh = async (state: WatchState<R>): Promise<WatchState<R>> => {
    if (catchUp === undefined) {
      return state;
    }
    try {
      const head = await catchUp.head();
      return head === state.head ? state : { ...state, head, stale: await catchUp.stale() };
    } catch (error) {
      warn(`Couldn't check open pull requests: ${toError(error).message}. Trying again later.`);
      return state;
    }
  };

  // A wait ends early when a run finishes. Its timer stops then, so it never holds the process.
  const nextEvent = async ({ ms, running }: { ms: number; running: readonly Running<R>[] }) => {
    const woken = new AbortController();
    const timer = sleep({ ms, signal: AbortSignal.any([signal, woken.signal]) }).then(() => null);
    const event = await Promise.race([timer, ...running.map(({ settled }) => settled)]);
    woken.abort();
    return event;
  };

  // Says so once the machine has failed its checks for MACHINE_DOWN_MS. Returns when it began failing.
  const trackMachine = async ({
    since,
    checked,
    ok,
  }: {
    since: number | null;
    checked: boolean;
    ok: boolean;
  }) => {
    if (!checked) {
      return since;
    }
    const downSince = ok ? null : (since ?? Date.now());
    if (downSince === null || Date.now() - downSince < MACHINE_DOWN_MS) {
      return downSince;
    }
    await options.onMachineStall?.({ issue: null });
    return null;
  };

  const launchAll = async (state: WatchState<R>): Promise<WatchState<R>> => {
    const elsewhere = (await options.onCheck?.()) ?? [];
    const current = await refresh({
      ...state,
      attempts: [...state.attempts, ...elsewhere.map((issue) => ({ issue, ok: true }))],
    });
    const { head } = current;
    const pulls =
      catchUp === undefined || head === null
        ? []
        : pickPulls({
            stale: current.stale,
            head,
            running: numbersOf({ running: current.running, kind: 'pull' }),
            busy: busyIssues(current.running.map(({ task }) => task)),
            attempts: current.pullAttempts,
          })
            .slice(0, Math.max(0, limit - current.running.length))
            .map((pick) =>
              launch({
                task: { kind: 'pull', number: pick.stale.pull, head, issues: pick.stale.issues },
                work: () => catchUp.start(pick),
              }),
            );
    const running = [...current.running, ...pulls];
    const live = new Set((await options.liveElsewhere?.()) ?? []);
    const picked = pickReady({
      ready: (await poll()).filter(({ number }) => !live.has(number)),
      running: busyIssues(running.map(({ task }) => task)),
      holders: running.flatMap(({ task }) => (task.kind === 'issue' ? [task] : [])),
      attempts: current.attempts,
    });
    // The machine is checked once, and only when a retry after a machine stop waits for it.
    const waiting = picked.some((pick) => pick.afterMachineStop === true);
    const machineOk = !waiting || ((await options.machineReady?.()) ?? true);
    const machineDownSince = await trackMachine({
      since: current.machineDownSince,
      checked: waiting,
      ok: machineOk,
    });
    const issues = picked
      .filter((pick) => machineOk || pick.afterMachineStop !== true)
      .slice(0, Math.max(0, limit - running.length))
      .map(launchIssue);
    return { ...current, machineDownSince, running: [...running, ...issues] };
  };

  const step = async (state: WatchState<R>): Promise<readonly (R | Error)[]> => {
    if (signal.aborted) {
      const rest = await Promise.all(state.running.map(({ settled }) => settled));
      return [...state.results, ...rest.map(({ result }) => result)];
    }
    const now = new Date();
    const spent =
      dailyBudgetMs !== null && usedOn({ usage: state.usage, day: dayKey(now) }) >= dailyBudgetMs;
    // Paused, the running ones go on: only new starts wait.
    const paused = spent || ((await options.paused?.()) ?? false);
    const launched = paused ? state : await launchAll(state);
    const ms = spent ? msUntilNextDay(now) : pollMs;
    options.onNextCheck?.(new Date(now.getTime() + ms).toISOString());
    const event = await nextEvent({ ms, running: launched.running });
    if (event === null) {
      return step(launched);
    }
    const { task, startedAt, result } = event;
    const ok = !(result instanceof Error) && succeeded(result);
    const finishedAt = Date.now();
    const machine = !ok && options.machineStop?.(result) === true;
    const stops =
      launched.attempts.filter(
        (attempt) => attempt.issue === task.number && attempt.machine === true,
      ).length + 1;
    if (task.kind === 'issue' && machine && stops === MACHINE_RETRIES) {
      await options.onMachineStall?.({ issue: task.number });
    }
    return step({
      ...launched,
      running: launched.running.filter((run) => run.task !== task),
      attempts:
        task.kind === 'issue'
          ? [
              ...launched.attempts,
              {
                issue: task.number,
                ok,
                ...(machine ? { machine: true, at: finishedAt } : {}),
              },
            ]
          : launched.attempts,
      pullAttempts:
        task.kind === 'pull'
          ? [...launched.pullAttempts, { pull: task.number, head: task.head, ok }]
          : launched.pullAttempts,
      usage: [...launched.usage, { day: dayKey(new Date(finishedAt)), ms: finishedAt - startedAt }],
      results: [...launched.results, result],
    });
  };

  return step({
    running: [],
    attempts: [],
    usage: [],
    results: [],
    head: null,
    stale: [],
    pullAttempts: [],
    machineDownSince: null,
  });
};
