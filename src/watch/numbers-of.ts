import type { Running } from './types.ts';

export const numbersOf = <R>({
  running,
  kind,
}: {
  running: readonly Running<R>[];
  kind: 'issue' | 'pull';
}) => running.flatMap(({ task }) => (task.kind === kind ? [task.number] : []));
