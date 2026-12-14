import type { SCOREBOARD_WINDOWS } from './window.ts';

export type ScoreboardWindow = (typeof SCOREBOARD_WINDOWS)[number];

// A run as the scoreboard reads it: what the run file holds.
export interface ScoredRun {
  readonly agent: string | null;
  readonly model: string;
  readonly status: string;
  readonly queuedAt: string;
  readonly startedAt: string | null;
  readonly batch: { readonly merge: boolean } | null;
  // Set once a revert pull request undid the run.
  readonly revert?: object | null;
  readonly passes: readonly {
    readonly reason: string;
    readonly agent?: string;
    readonly model?: string;
    readonly costUsd?: number;
  }[];
}

// How one agent and model did on the runs it finished last.
export interface ScoreRow {
  readonly agent: string | null;
  readonly model: string;
  readonly finished: number;
  readonly merged: number;
  // Merged over finished.
  readonly mergedRate: number;
  // The estimated cost of every pass of these runs over the merged ones. Null without a merge or a cost.
  readonly costPerMerged: number | null;
  // Passes that redid work: after a failed check, or to answer a review.
  readonly reworkPasses: number;
}
