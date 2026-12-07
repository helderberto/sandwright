import type { Task } from './types.ts';

// The issues whose branch a running task works on: an issue run's own, a catch-up's closed ones.
export const busyIssues = (tasks: readonly Task[]): readonly number[] =>
  tasks.flatMap((task) => (task.kind === 'issue' ? [task.number] : task.issues));
