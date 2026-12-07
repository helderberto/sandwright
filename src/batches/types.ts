import type { RunResume } from '#/shared';
import type { TASK_STATUS } from './constants.ts';

export type TaskStatus = (typeof TASK_STATUS)[keyof typeof TASK_STATUS];

export interface BatchTask {
  readonly runId: string;
  readonly status: TaskStatus;
}

export interface BatchOptions {
  readonly parallel: number;
  readonly merge: boolean;
  readonly budgetMs: number | null;
  readonly watch: boolean;
}

// A batch's plan, saved as it goes, so sandwright resume can pick it up after a crash.
export interface BatchFile {
  readonly id: string;
  readonly pid: number;
  // Where sandwright run started, and its arguments: a watch restarts from them.
  readonly cwd: string;
  readonly argv: readonly string[];
  readonly options: BatchOptions;
  readonly startedAt: string;
  // The last time the process saved anything here.
  readonly updatedAt: string;
  readonly tasks: readonly BatchTask[];
  // Ctrl-C: never resumed.
  readonly stopped: boolean;
  // The process finished: nothing left to resume.
  readonly endedAt: string | null;
  // sandwright resume handled it: never twice.
  readonly resumedAt: string | null;
  // Set when sandwright resume started this batch.
  readonly resume: RunResume | null;
  // A watch's next check for ready issues, while it waits.
  readonly nextCheckAt: string | null;
}
