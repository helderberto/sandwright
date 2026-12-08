import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { continueRun, expandRunId, parseContinueArgs, SANDWRIGHT_BIN } from '#/actions';
import { listBatches, removeBatch, updateDefault, type QueueRunnerDeps } from '#/batch-queue';
import { createHostGit } from '#/exec';
import { isProcessAlive } from '#/run-state';
import { actionDeps } from './action-deps.ts';

// The run shares this terminal, so its output and Ctrl-C reach it as if typed by hand.
const runForeground = async ({ repo, argv }: { repo: string; argv: readonly string[] }) => {
  const child = spawn(process.execPath, [SANDWRIGHT_BIN, ...argv], { cwd: repo, stdio: 'inherit' });
  const code = await new Promise<number | null>((resolve) => child.once('close', resolve));
  if (code !== 0) {
    throw new Error(`sandwright exited with code ${code}`);
  }
};

const startContinue = async (argv: readonly string[]) => {
  const args = parseContinueArgs(argv.slice(1));
  const found = await expandRunId(args.runId, actionDeps());
  if (!found.ok) {
    console.error(found.reason);
    return null;
  }
  const started = await continueRun({ ...args, runId: found.runId }, actionDeps());
  if (!started.ok) {
    console.error(started.reason);
    return null;
  }
  console.log(started.message);
  return started.pid;
};

export const queueRunnerDeps = ({ dir, repo }: { dir: string; repo: string }): QueueRunnerDeps => ({
  next: async () => (await listBatches({ dir, repo }))[0] ?? null,
  remove: async (id) => {
    await removeBatch({ dir, repo, id });
  },
  updateDefault: () => updateDefault(createHostGit(repo)),
  runForeground: (argv) => runForeground({ repo, argv }),
  startDetached: startContinue,
  isAlive: isProcessAlive,
  sleep: (ms) => sleep(ms),
  log: console.log,
});
