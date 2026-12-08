import type { IssueQueue, MachineWatch, PlanUsage, RunDefaults } from './types';

// Mirrors MachineProject in src/dashboard/machine-state.ts: a project sandwright watch covers.
export type WatchState = 'watching' | 'paused' | 'budget spent' | 'not watching';

export interface MachineProject {
  readonly id: string;
  readonly repo: string;
  readonly state: WatchState;
  readonly dailyBudgetMs: number | null;
  readonly parallel: number | null;
}

// Mirrors /api/machine: the agent cap, the machine's run defaults, the live watches, plan usage and queues.
export interface MachinePayload {
  readonly maxAgents: number | null;
  readonly defaults: Partial<RunDefaults>;
  readonly watches: readonly MachineWatch[];
  readonly usage: PlanUsage | null;
  readonly queues: readonly IssueQueue[];
  readonly projects: readonly MachineProject[];
}
