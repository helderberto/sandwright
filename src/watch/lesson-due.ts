import type { Running } from './types.ts';

// A lesson pass starts when a slot is free, none is going, and its last start was over a poll ago.
export const lessonDue = <R>({
  running,
  limit,
  lessonAt,
  pollMs,
}: {
  running: readonly Running<R>[];
  limit: number;
  lessonAt: number | null;
  pollMs: number;
}) =>
  running.length < limit &&
  !running.some(({ task }) => task.kind === 'lesson') &&
  (lessonAt === null || Date.now() - lessonAt >= pollMs);
