import { parseContinueArgs } from '#/actions';
import {
  addBatch,
  batchCommand,
  CONTINUE,
  formatBatches,
  listBatches,
  lockHolder,
  parseQueueArgs,
  queueLockPath,
  releaseQueueLock,
  removeBatch,
  runQueue,
  takeQueueLock,
} from '#/batch-queue';
import { parseRunArgs } from '#/plan';
import { isProcessAlive } from '#/run-state';
import { MACHINE_PATHS } from './constants.ts';
import { queueRunnerDeps } from './queue-runner-deps.ts';

interface Target {
  readonly dir: string;
  readonly repo: string;
}

const runner = ({ dir, repo }: Target) =>
  lockHolder({ path: queueLockPath({ dir, repo }), isAlive: isProcessAlive });

// Refuses now what the batch would refuse later, so a typo never waits in line.
const checkBatch = ({ argv, repo }: { argv: readonly string[]; repo: string }) => {
  if (argv[0] === CONTINUE) {
    parseContinueArgs(argv.slice(1));
    return;
  }
  parseRunArgs({ argv: [...argv.slice(1)], cwd: repo });
};

const add = async ({ target, argv }: { target: Target; argv: readonly string[] }) => {
  checkBatch({ argv, repo: target.repo });
  const batch = await addBatch({ ...target, argv, now: new Date() });
  const position = (await listBatches(target)).length;
  const pid = await runner(target);
  const next =
    pid === null
      ? 'Start the runner: sandwright queue run'
      : `The runner, pid ${pid}, picks it up.`;
  console.log(`Queued ${batch.id}, number ${position}: ${batchCommand(batch)}. ${next}`);
  return 0;
};

const remove = async ({ target, id }: { target: Target; id: string }) => {
  if (!(await removeBatch({ ...target, id }))) {
    console.error(`No batch ${id} queued for ${target.repo}. See them: sandwright queue`);
    return 1;
  }
  console.log(`Dropped ${id}.`);
  return 0;
};

const run = async (target: Target) => {
  const path = queueLockPath(target);
  const lock = await takeQueueLock({ path, pid: process.pid, isAlive: isProcessAlive });
  if (!lock.ok) {
    console.error(`A queue runner already runs for ${target.repo}: pid ${lock.pid}.`);
    return 1;
  }
  try {
    await runQueue(queueRunnerDeps(target));
  } finally {
    await releaseQueueLock(path);
  }
  console.log(`Queue empty for ${target.repo}.`);
  return 0;
};

export const queueCommand = async (argv: string[]) => {
  const args = parseQueueArgs({ argv, cwd: process.cwd() });
  const target = { dir: MACHINE_PATHS.batchQueueDir, repo: args.repo };
  if (args.action === 'add') {
    return add({ target, argv: args.argv });
  }
  if (args.action === 'rm') {
    return remove({ target, id: args.id });
  }
  if (args.action === 'run') {
    return run(target);
  }
  const batches = await listBatches(target);
  console.log(formatBatches({ ...target, runner: await runner(target), batches }).join('\n'));
  return 0;
};
