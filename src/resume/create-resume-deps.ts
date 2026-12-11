import { join } from 'node:path';
import { continueRun, resumeEnv, retryRun, type ActionDeps } from '#/actions';
import { readBatch, updateBatchSync, type BatchFile } from '#/batches';
import type { RunResume } from '#/shared';
import type { ResumeDeps } from './types.ts';

export type ResumeActions = Pick<
  ActionDeps,
  | 'readRecord'
  | 'readRecords'
  | 'writeRecord'
  | 'inspectProcess'
  | 'git'
  | 'logsDir'
  | 'spawnRun'
  | 'fileExists'
  | 'now'
  | 'lockStart'
  | 'unlockStart'
  | 'recordStartPid'
  | 'awaitStart'
>;

// The new run learns it was resumed, so its record and batch carry the count and the gap.
const told = ({ actions, resume }: { actions: ResumeActions; resume: RunResume }) => ({
  ...actions,
  spawnRun: (input: Parameters<ActionDeps['spawnRun']>[0]) =>
    actions.spawnRun({ ...input, env: { ...input.env, ...resumeEnv(resume) } }),
});

// Batches saved before the command was kept start with the run arguments alone.
const withCommand = (argv: readonly string[]) => (argv[0] === 'run' ? argv : ['run', ...argv]);

const startWatch = async ({
  batch,
  resume,
  actions,
  settle,
}: {
  batch: BatchFile;
  resume: RunResume;
  actions: ResumeActions;
  settle: () => Promise<void>;
}) => {
  const lockId = `${batch.id}-watch`;
  const startLock = await actions.lockStart(lockId);
  if (startLock === null) {
    return { ok: false as const, reason: `${lockId} is already starting.` };
  }
  const logPath = join(actions.logsDir, `resume-${actions.now().getTime()}-${batch.id}.log`);
  try {
    const pid = await told({ actions, resume }).spawnRun({
      repo: batch.cwd,
      argv: withCommand(batch.argv),
      logPath,
      startLock,
      lineage: null,
    });
    await settle();
    if ((await actions.inspectProcess(pid)).kind === 'gone') {
      return { ok: false as const, reason: `watch exited at once. Its output: ${logPath}` };
    }
    return { ok: true as const, message: `watch restarted as pid ${pid}. Its output: ${logPath}` };
  } catch (error) {
    await actions.unlockStart(startLock);
    throw error;
  }
};

export const createResumeDeps = ({
  batchesDir,
  actions,
  publish,
  settle,
  log,
}: {
  batchesDir: string;
  actions: ResumeActions;
  publish: ResumeDeps['publish'];
  settle: () => Promise<void>;
  log: ResumeDeps['log'];
}): ResumeDeps => ({
  lockBatch: (batchId) => actions.lockStart(`resume-${batchId}`),
  unlockBatch: actions.unlockStart,
  readBatch: (batchId) => readBatch({ dir: batchesDir, id: batchId }),
  markResumed: (batchId) =>
    updateBatchSync({
      dir: batchesDir,
      id: batchId,
      change: (batch) => ({ ...batch, resumedAt: actions.now().toISOString() }),
    }),
  continueRun: ({ record, resume }) => continueRun({ runId: record.id }, told({ actions, resume })),
  startRun: ({ record, resume }) => retryRun({ runId: record.id }, told({ actions, resume })),
  publish,
  startWatch: ({ batch, resume }) => startWatch({ batch, resume, actions, settle }),
  log,
});
