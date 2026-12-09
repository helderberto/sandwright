import type { IssueQueue, MachineWatch, PlanUsage, RunDefaults } from './types';

// Mirrors MachineProject in src/dashboard/machine-state.ts: a project sandwright watch covers.
export type WatchState = 'watching' | 'paused' | 'budget spent' | 'not watching';

export interface MachineProject {
  readonly id: string;
  readonly repo: string;
  readonly state: WatchState;
  readonly dailyBudgetMs: number | null;
  readonly parallel: number | null;
  // The factory-health issue that paused the project, when one did.
  readonly healthIssue?: number;
}

// Mirrors QueuedBatch and BatchQueue in src/batch-queue/types.ts: batches sandwright queue holds.
export interface QueuedBatch {
  readonly id: string;
  readonly repo: string;
  readonly argv: readonly string[];
  readonly addedAt: string;
}

export interface BatchQueue {
  readonly repo: string;
  readonly runner: number | null;
  readonly batches: readonly QueuedBatch[];
}

// Mirrors /api/machine: the agent cap, the machine's run defaults, the live watches, plan usage and queues.
export interface MachinePayload {
  // Absent from a server that doesn't name its machine.
  readonly machineName?: string;
  // The palette devices that haven't chosen one start with, from dashboard.theme.
  readonly theme?: string;
  readonly maxAgents: number | null;
  readonly defaults: Partial<RunDefaults>;
  readonly watches: readonly MachineWatch[];
  readonly usage: PlanUsage | null;
  readonly queues: readonly IssueQueue[];
  readonly projects: readonly MachineProject[];
  readonly batchQueues: readonly BatchQueue[];
}
