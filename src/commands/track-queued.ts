import { resumeFromEnv } from '#/actions';
import { batchRunIdsSync, createSaveRecord, pruneRunRecords } from '#/run-state';
import type { RunPlan, RunRecord } from '#/shared';
import { MACHINE_PATHS } from './constants.ts';
import { stopOnCtrlC } from './stop-on-ctrl-c.ts';
import { trackRunBatch } from './track-run-batch.ts';

// Starts the batch's file and its saver, so Ctrl-C and sandwright stop find its runs.
export const trackQueued = async ({
  items,
  track,
  controller,
}: {
  items: readonly { record: RunRecord }[];
  track: {
    argv: string[];
    plan: Pick<RunPlan, 'parallel' | 'merge' | 'budgetMs'>;
    stamp: string;
    now: string;
    watch: boolean;
  };
  controller: AbortController;
}) => {
  const ids = items.map(({ record }) => record.id);
  stopOnCtrlC({
    controller,
    records: {
      dir: MACHINE_PATHS.runsDir,
      ids: track.watch
        ? () => batchRunIdsSync({ dir: MACHINE_PATHS.runsDir, batchId: track.stamp })
        : () => ids,
    },
  });
  const batch = trackRunBatch({
    dir: MACHINE_PATHS.batchesDir,
    batch: {
      id: track.stamp,
      argv: track.argv,
      plan: track.plan,
      watch: track.watch,
      runIds: ids,
      resume: resumeFromEnv(process.env),
      now: track.now,
    },
  });
  process.prependOnceListener('SIGINT', batch.stop);
  const save = batch.save(createSaveRecord({ dir: MACHINE_PATHS.runsDir, warn: console.warn }));
  await pruneRunRecords({ dir: MACHINE_PATHS.runsDir }).catch(() => []);
  return { batch, save };
};
