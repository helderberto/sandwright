import type { Exec } from '#/exec';
import type { Issue } from '#/issues';

export interface PickedIssue {
  readonly issue: Issue;
  // Its run failed earlier in this watch.
  readonly retry: boolean;
}

export interface Attempt {
  readonly issue: number;
  readonly ok: boolean;
}

// Agent time, counted on the local day a run finished.
export interface Usage {
  readonly day: string;
  readonly ms: number;
}

// Resolves when the time is up or the signal aborts, never rejecting.
export type Sleep = (input: { ms: number; signal: AbortSignal }) => Promise<void>;

export interface WatchOptions<R> {
  readonly gh: Exec;
  readonly start: (pick: PickedIssue) => Promise<R>;
  readonly succeeded: (result: R) => boolean;
  readonly limit: number;
  readonly pollMs: number;
  readonly dailyBudgetMs: number | null;
  readonly signal: AbortSignal;
  readonly warn: (message: string) => void;
  readonly sleep?: Sleep;
  // Told the time of the next check before each wait, so the dashboard can show it.
  readonly onNextCheck?: (at: string) => void;
}
