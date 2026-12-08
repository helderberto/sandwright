import { CONTINUE, DETACHED_POLL_MS } from './constants.ts';
import type { QueueRunnerDeps } from './types.ts';
import { batchCommand } from './format-batches.ts';

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

const waitForExit = async ({ pid, deps }: { pid: number; deps: QueueRunnerDeps }) => {
  if (!deps.isAlive(pid)) {
    return;
  }
  await deps.sleep(DETACHED_POLL_MS);
  await waitForExit({ pid, deps });
};

// continue detaches its run, so the batch ends when that run's process does.
const runBatch = async ({ argv, deps }: { argv: readonly string[]; deps: QueueRunnerDeps }) => {
  if (argv[0] !== CONTINUE) {
    await deps.runForeground(argv);
    return;
  }
  const pid = await deps.startDetached(argv);
  if (pid !== null) {
    deps.log(`Waiting for the continued run, pid ${pid}, to end.`);
    await waitForExit({ pid, deps });
  }
};

// Runs the repo's queued batches one at a time, oldest first, until none is left.
export const runQueue = async (deps: QueueRunnerDeps): Promise<void> => {
  const batch = await deps.next();
  if (batch === null) {
    return;
  }
  await deps.remove(batch.id);
  const command = batchCommand(batch);
  await deps.updateDefault().catch((error: unknown) => {
    deps.log(`Couldn't update the default branch, running on what's there: ${message(error)}`);
  });
  deps.log(`Starting ${batch.id}: ${command}`);
  await runBatch({ argv: batch.argv, deps }).catch((error: unknown) => {
    deps.log(`${batch.id} failed: ${message(error)}`);
  });
  await runQueue(deps);
};
