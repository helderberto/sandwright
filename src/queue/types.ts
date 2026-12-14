import type { NextChore } from '#/chores';
import type { Priority } from '#/issues';

export interface QueueEntry {
  readonly number: number;
  readonly title: string;
  readonly url: string;
  readonly priority: Priority;
  // Its open blockers. Empty for an issue that can run.
  readonly blockers: readonly number[];
}

// A repo's agent-ready issues when last checked: ready ones in run order, then blocked ones.
export interface IssueQueue {
  readonly repo: string;
  readonly checkedAt: string;
  readonly ready: readonly QueueEntry[];
  readonly blocked: readonly QueueEntry[];
  // The scheduled chore due next. Absent when the project has none.
  readonly chore?: NextChore;
}
