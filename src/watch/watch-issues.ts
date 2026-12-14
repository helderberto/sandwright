import { fetchQueue, type Issue } from '#/issues';
import { toError } from '#/shared';
import { MACHINE_RETRIES } from './constants.ts';
import { busyIssues } from './busy-issues.ts';
import { dueChores } from './due-chores.ts';
import { dayKey, msUntilNextDay, usedOn } from './daily-budget.ts';
import { lessonDue } from './lesson-due.ts';
import { nextEvent } from './next-event.ts';
import { numbersOf } from './numbers-of.ts';
import { pickPulls } from './pick-pulls.ts';
import { liftedPause } from './lifted-pause.ts';
import { pickReady } from './pick-ready.ts';
import { trackMachine } from './track-machine.ts';
import type { PickedIssue, Running, Task, WatchOptions, WatchState } from './types.ts';

// Checks GitHub for ready issues every pollMs, and after each run, until the signal aborts.
// With catchUp, it also keeps open pull requests current each time the default branch moves.
export const watchIssues = async <R>(options: WatchOptions<R>): Promise<readonly (R | Error)[]> => {
  const { gh, labels, start, succeeded, limit, pollMs, dailyBudgetMs, signal, warn, catchUp } =
    options;
  const { chores } = options;
  const lessons = options.lessons ?? (async () => undefined);
  const sleep = options.sleep;

  const launch = ({ task, work }: { task: Task; work: () => Promise<R | Error> }): Running<R> => {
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
      onStall: options.onMachineStall,
    });
    const issues = picked
      .filter((pick) => machineOk || pick.afterMachineStop !== true)
      .slice(0, Math.max(0, limit - running.length))
      .map(launchIssue);
    const started = [...running, ...issues];
    const free = Math.max(0, limit - started.length);
    const choreRuns =
      chores === undefined || free === 0
        ? []
        : (await dueChores({ chores, running: started, warn })).slice(0, free).map((chore) =>
            launch({
              task: { kind: 'chore', brief: chore.brief },
              work: () => chores.start(chore),
            }),
          );
    const going = [...started, ...choreRuns];
    // A lesson pass has no result: the Error stands in and is never read.
    const lessonRuns =
      options.lessons !== undefined &&
      lessonDue({ running: going, limit, lessonAt: current.lessonAt, pollMs })
        ? [
            launch({
              task: { kind: 'lesson' },
              work: () => lessons().then(() => new Error('lessons')),
            }),
          ]
        : [];
    return {
      ...current,
      machineDownSince,
      running: [...going, ...lessonRuns],
      lessonAt: lessonRuns.length === 0 ? current.lessonAt : Date.now(),
    };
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
    const held = (await options.paused?.()) ?? false;
    const paused = spent || held;
    const resumed = liftedPause({ state, held });
    const launched = paused ? resumed : await launchAll(resumed);
    const ms = spent ? msUntilNextDay(now) : pollMs;
    options.onNextCheck?.(new Date(now.getTime() + ms).toISOString());
    const event = await nextEvent({ ms, running: launched.running, signal, sleep });
    if (event === null) {
      return step(launched);
    }
    const { task, startedAt, result } = event;
    const ok = !(result instanceof Error) && succeeded(result);
    const finishedAt = Date.now();
    const machine = task.kind === 'issue' && !ok && options.machineStop?.(result) === true;
    if (task.kind === 'issue' && machine) {
      const stops =
        launched.attempts.filter(
          (attempt) => attempt.issue === task.number && attempt.machine === true,
        ).length + 1;
      if (stops === MACHINE_RETRIES) {
        await options.onMachineStall?.({ issue: task.number });
      }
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
      results: task.kind === 'lesson' ? launched.results : [...launched.results, result],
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
    held: false,
    lessonAt: null,
  });
};
