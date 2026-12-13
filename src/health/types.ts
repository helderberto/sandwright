import type { RunRecord } from '#/shared';

export interface Streak {
  readonly cause: string;
  // Newest first.
  readonly runs: readonly RunRecord[];
}

// What holds a project paused, and so how the watch can tell the pause is over:
// a failing doctor check, a red base branch, or nothing it can check (a person resumes).
export type PauseCause =
  | { readonly kind: 'machine'; readonly check: string }
  | { readonly kind: 'base' }
  | { readonly kind: 'manual' };

// What goes on the health issue: opens it, or comments on the one already open.
export interface HealthReport {
  readonly title: string;
  readonly body: string;
}

// What a project's watch remembers about its health.
export interface HealthState {
  // Runs that ended before this don't count toward a streak.
  readonly since: string;
  // The open health-labelled issue that holds the project paused. Null when none does.
  readonly issue: number | null;
  // Why the project is paused. Null when it isn't, or for a pause from before causes were kept.
  readonly cause: PauseCause | null;
  // When the watch last checked whether the cause cleared. Null before the first check.
  readonly checkedAt: string | null;
}
