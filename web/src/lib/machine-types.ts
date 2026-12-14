import type { AccessEvent as AccessRefusal } from '#/access-log';
import type { BatchQueue } from '#/batch-queue';
import type { MachineProject } from '#/dashboard';
import type { ReadyCheck } from '#/doctor';
import type { FlakySighting } from '#/run-view';
import type { IssueQueue, MachineWatch, PlanUsage, RunDefaults } from './types';

export type { AccessRefusal };
export type { BatchQueue } from '#/batch-queue';
export type { MachineProject } from '#/dashboard';
export type WatchState = MachineProject['state'];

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
  // The latest refused remote requests. Absent from a server before the access log.
  readonly refusals?: readonly AccessRefusal[];
  // Each test file a run saw flake, for the Since yesterday strip. Absent from an older server.
  readonly flaky?: readonly FlakySighting[];
  // The readiness checks failing at the last poll. Absent from an older server.
  readonly failing?: readonly ReadyCheck[];
}
