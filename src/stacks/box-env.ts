import { join } from 'node:path';
import type { Stack } from '#/shared';

// The env the stacks need in a run: caches under the box home, so no tool writes to a host path
// the sandbox keeps read-only. Read-write mode lets the box delete them on close.
export const stackEnv = ({
  stacks,
  home,
}: {
  stacks: readonly Stack[];
  home: string;
}): Record<string, string> =>
  Object.fromEntries(
    stacks.flatMap((stack) => [
      ...Object.entries(stack.env),
      ...Object.entries(stack.cache).map(([name, folder]) => [name, join(home, folder)] as const),
    ]),
  );
