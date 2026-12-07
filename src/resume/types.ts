import type { BatchFile } from '#/batches';
import type { ActionResult } from '#/actions';
import type { RunRecord, RunResume } from '#/shared';

export interface LeftRun {
  readonly runId: string;
  readonly reason: string;
}

// What sandwright resume does for one batch whose process ended without finishing.
export interface ResumePlan {
  readonly batch: BatchFile;
  // From the batch's last saved state to now.
  readonly gapMs: number;
  // Started, then interrupted: continued on their branches.
  readonly continue: readonly RunRecord[];
  // Never started: started afresh.
  readonly start: readonly RunRecord[];
  // Finished, never landed.
  readonly publish: readonly RunRecord[];
  readonly watch: boolean;
  readonly left: readonly LeftRun[];
}

type StepResult = Promise<ActionResult<object>>;

// Everything resume touches outside itself, so it can run against fakes.
export interface ResumeDeps {
  // The batch's resume lock: its path, or null when another resume holds it.
  readonly lockBatch: (batchId: string) => Promise<string | null>;
  readonly unlockBatch: (path: string) => Promise<void>;
  readonly readBatch: (batchId: string) => Promise<BatchFile | null>;
  readonly markResumed: (batchId: string) => void;
  readonly continueRun: (input: { record: RunRecord; resume: RunResume }) => StepResult;
  readonly startRun: (input: { record: RunRecord; resume: RunResume }) => StepResult;
  // Lands a finished run, and says what that did.
  readonly publish: (input: { record: RunRecord; merge: boolean }) => Promise<string>;
  readonly startWatch: (input: { batch: BatchFile; resume: RunResume }) => StepResult;
  readonly log: (line: string) => void;
}
