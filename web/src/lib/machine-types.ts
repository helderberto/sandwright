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

// Mirrors AccessEvent in src/access-log/types.ts: a refused remote request.
export interface AccessRefusal {
  readonly at: string;
  readonly kind: 'refused' | 'paired' | 'revoked';
  readonly reason?: string;
  readonly login?: string;
  readonly peer?: string;
  readonly device?: string;
}

// Mirrors /api/machine: the agent cap, the machine's run defaults, the live watches, plan usage and queues.
export interface MachinePayload {
  // Absent from a server that doesn't name its machine.
  readonly machineName?: string;
  // The palette devices that haven't chosen one start with, from dashboard.theme.
  readonly theme?: string;
  // When the morning report is written, such as "08:00". Absent when none is scheduled.
  readonly reportAt?: string;
  readonly maxAgents: number | null;
  readonly defaults: Partial<RunDefaults>;
  readonly watches: readonly MachineWatch[];
  readonly usage: PlanUsage | null;
  readonly queues: readonly IssueQueue[];
  readonly projects: readonly MachineProject[];
  readonly batchQueues: readonly BatchQueue[];
  // The latest refused remote requests. Absent from a server before the access log.
  readonly refusals?: readonly AccessRefusal[];
}
