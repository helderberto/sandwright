import { toError } from '#/shared';
import type { Chores, Running } from './types.ts';

// The chores due now, leaving out those whose run is still going.
export const dueChores = async <R>({
  chores,
  running,
  warn,
}: {
  chores: Chores<R>;
  running: readonly Running<R>[];
  warn: (message: string) => void;
}) => {
  const going = running.flatMap(({ task }) => (task.kind === 'chore' ? [task.brief] : []));
  try {
    return (await chores.due()).filter(({ brief }) => !going.includes(brief));
  } catch (error) {
    warn(`Couldn't check the scheduled chores: ${toError(error).message}. Trying again later.`);
    return [];
  }
};
