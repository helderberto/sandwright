import { toError } from '#/shared';
import type { ChoreAttempt, Chores, Running } from './types.ts';

// The chores due now, leaving out those whose run is still going.
export const dueChores = async <R>({
  chores,
  running,
  attempts,
  warn,
}: {
  chores: Chores<R>;
  running: readonly Running<R>[];
  attempts: readonly ChoreAttempt[];
  warn: (message: string) => void;
}) => {
  const going = running.flatMap(({ task }) => (task.kind === 'chore' ? [task.brief] : []));
  try {
    return (await chores.due(attempts)).filter(({ brief }) => !going.includes(brief));
  } catch (error) {
    warn(`Couldn't check the scheduled chores: ${toError(error).message}. Trying again later.`);
    return [];
  }
};
