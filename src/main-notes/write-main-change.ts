import { appendFile, mkdir } from 'node:fs/promises';
import type { MainChange } from '#/shared';
import { mainChangePath } from './main-change-path.ts';

// One line per change in each run's own file: merges land one at a time, so lines keep their order.
export const writeMainChange = async ({
  dir,
  runIds,
  change,
}: {
  dir: string;
  runIds: readonly string[];
  change: MainChange;
}) => {
  await mkdir(dir, { recursive: true });
  await Promise.all(
    runIds.map((runId) =>
      appendFile(mainChangePath({ dir, runId }), `${JSON.stringify(change)}\n`),
    ),
  );
};
