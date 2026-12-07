import { RUN_STATUS, type RunRecord, type RunResume } from '#/shared';
import { TASK_STATUS } from './constants.ts';
import type { BatchFile, BatchOptions, TaskStatus } from './types.ts';

export const newBatch = ({
  runIds,
  now,
  ...batch
}: {
  id: string;
  pid: number;
  cwd: string;
  argv: readonly string[];
  options: BatchOptions;
  runIds: readonly string[];
  resume: RunResume | null;
  now: string;
}): BatchFile => ({
  ...batch,
  startedAt: now,
  updatedAt: now,
  tasks: runIds.map((runId) => ({ runId, status: TASK_STATUS.queued })),
  stopped: false,
  endedAt: null,
  resumedAt: null,
  nextCheckAt: null,
});

export const taskStatus = (record: RunRecord): TaskStatus => {
  if (record.status === RUN_STATUS.queued || record.status === RUN_STATUS.running) {
    return record.status;
  }
  if (record.status === RUN_STATUS.done) {
    return record.prUrl === null ? TASK_STATUS.done : TASK_STATUS.landed;
  }
  return TASK_STATUS.ended;
};

// A run's record changed. Landing happens once, so a later save of the record can't undo it.
export const withRecord = ({
  batch,
  record,
}: {
  batch: BatchFile;
  record: RunRecord;
}): BatchFile => {
  const status = taskStatus(record);
  const known = batch.tasks.some(({ runId }) => runId === record.id);
  return {
    ...batch,
    tasks: known
      ? batch.tasks.map((task) =>
          task.runId === record.id && task.status !== TASK_STATUS.landed
            ? { ...task, status }
            : task,
        )
      : [...batch.tasks, { runId: record.id, status }],
  };
};

// Landing was tried for these runs: a resume must not publish them again.
export const withLanded = ({
  batch,
  runIds,
}: {
  batch: BatchFile;
  runIds: readonly string[];
}): BatchFile => ({
  ...batch,
  tasks: batch.tasks.map((task) =>
    runIds.includes(task.runId) && task.status === TASK_STATUS.done
      ? { ...task, status: TASK_STATUS.landed }
      : task,
  ),
});
