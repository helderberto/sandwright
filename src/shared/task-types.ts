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

// What a person does next with a run that needs them.
export type NeedsYouAction = 'Continue' | 'Retry' | 'Review' | 'Discard';

// The one entry a run that needs a person has, the same on every surface.
export interface NeedsYou {
  readonly reason: string;
  readonly action: NeedsYouAction;
}

export type PullState = 'open' | 'merged' | 'closed';

// What GitHub says of the pull requests and issues runs link to, read on the host.
export interface LinkStates {
  // Each pull request's state by its url.
  readonly pulls: Readonly<Record<string, PullState>>;
  // The urls of the issues that are closed.
  readonly closedIssues: readonly string[];
  // The urls of the pull requests that are drafts with passing checks and no conflicts.
  readonly greenDrafts?: readonly string[];
}

// Where a run stands among the runs of its task: the same issue, or the same brief, in a repo.
export interface RunTriage {
  // Only a task's latest run can need attention, and only until something supersedes it.
  readonly attention: boolean;
  // Why and what to do, or null exactly when attention is false.
  readonly needsYou: NeedsYou | null;
  // Newest first.
  readonly earlier: readonly EarlierTry[];
  readonly supersededBy: Supersession | null;
}
