import type { RunStatus } from './types.ts';

// One earlier try at a run's task.
export interface EarlierTry {
  readonly id: string;
  readonly status: RunStatus;
  readonly queuedAt: string;
}

// What replaced a run: a later run of its task that is done, or its closed issue.
export interface Supersession {
  readonly runId: string | null;
  readonly url: string | null;
}

// Where a run stands among the runs of its task: the same issue, or the same brief, in a repo.
export interface RunTriage {
  // Only a task's latest run can need attention, and only until something supersedes it.
  readonly attention: boolean;
  // Newest first.
  readonly earlier: readonly EarlierTry[];
  readonly supersededBy: Supersession | null;
}
