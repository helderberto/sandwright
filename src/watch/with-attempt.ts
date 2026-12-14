import type { Task, WatchState } from './types.ts';

// The state's attempt lists, with the one a settled task adds.
export const withAttempt = <R>({
  state,
  task,
  ok,
  machine,
  finishedAt,
  startedAt,
}: {
  state: WatchState<R>;
  task: Task;
  ok: boolean;
  machine: boolean;
  finishedAt: number;
  startedAt: number;
}) => ({
  attempts:
    task.kind === 'issue'
      ? [
          ...state.attempts,
          { issue: task.number, ok, ...(machine ? { machine: true, at: finishedAt } : {}) },
        ]
      : state.attempts,
  pullAttempts:
    task.kind === 'pull'
      ? [...state.pullAttempts, { pull: task.number, head: task.head, ok }]
      : state.pullAttempts,
  choreAttempts:
    task.kind === 'chore'
      ? [...state.choreAttempts, { brief: task.brief, at: new Date(startedAt) }]
      : state.choreAttempts,
});
