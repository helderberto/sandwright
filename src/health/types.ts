import type { RunRecord } from '#/shared';

export interface Streak {
  readonly cause: string;
  // Newest first.
  readonly runs: readonly RunRecord[];
}

// What a project's watch remembers about its health.
export interface HealthState {
  // Runs that ended before this don't count toward a streak.
  readonly since: string;
  // The open health-labelled issue that holds the project paused. Null when none does.
  readonly issue: number | null;
}
