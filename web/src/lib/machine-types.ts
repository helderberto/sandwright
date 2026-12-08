import type { IssueQueue, MachineWatch, PlanUsage, RunDefaults } from './types';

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
  readonly maxAgents: number | null;
  readonly defaults: Partial<RunDefaults>;
  readonly watches: readonly MachineWatch[];
  readonly usage: PlanUsage | null;
  readonly queues: readonly IssueQueue[];
  readonly batchQueues: readonly BatchQueue[];
}
