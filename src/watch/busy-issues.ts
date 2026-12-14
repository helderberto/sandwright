import type { Task } from './types.ts';

// The issues whose branch a running task works on: an issue run's own, a catch-up's closed ones.
export const busyIssues = (tasks: readonly Task[]): readonly number[] =>
  tasks.flatMap((task) => {
    switch (task.kind) {
      case 'issue':
        return [task.number];
      case 'pull':
        return task.issues;
      case 'chore':
      case 'lesson':
        return [];
    }
  });
