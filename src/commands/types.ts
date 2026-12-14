import type { Chore } from '#/chores';
import type { ReadyQueue } from '#/issues';
import type { RunBudget, RunPlan, SetupPaths } from '#/shared';
import type { Sleep } from '#/watch';

export interface WatchInput {
  readonly plan: RunPlan;
  readonly paths: SetupPaths;
  readonly batchId: string;
  readonly pollMs: number;
  readonly dailyBudgetMs: number | null;
  readonly budget: RunBudget | null;
  // The project's scheduled briefs. None means no chores.
  readonly chores?: readonly Chore[];
  readonly log: (message: string) => void;
  readonly warn: (message: string) => void;
  readonly sleep?: Sleep;
  readonly onNextCheck?: (at: string) => void;
  readonly onQueue?: (queue: ReadyQueue) => void;
  readonly onCheck?: () => Promise<readonly number[]>;
  // A pass that learns from finished runs, run beside the issues. Off when absent.
  readonly learn?: (() => Promise<void>) | undefined;
  readonly paused?: () => Promise<boolean>;
  readonly machineReady?: () => Promise<boolean>;
  // Whether it paused the project for the machine. False when every doctor check passes.
  readonly onMachineStall?: () => Promise<boolean>;
}
