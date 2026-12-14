export interface EvalOutcome {
  readonly checksPassed: boolean;
  // The last review round's verdict. Null when the run had no review.
  readonly verdict: 'approve' | 'changes' | null;
  // Passes the agent needed after the first, to fix a failed check or a review.
  readonly reworkPasses: number;
  // Estimated US dollars at list price. Null when no pass reported one.
  readonly costUsd: number | null;
  readonly durationMs: number | null;
}

// A finished run, frozen: the issue as it was, the commit it started from, and how it went.
export interface EvalCase {
  readonly issue: { readonly number: number; readonly title: string; readonly body: string };
  readonly base: { readonly sha: string; readonly branch: string };
  readonly outcome: EvalOutcome;
  readonly sourceRun: string;
}

export interface CaseScore {
  readonly issue: number;
  readonly trials: readonly EvalOutcome[];
}

export interface EvalResult {
  readonly version: string;
  readonly at: string;
  readonly stopped: string | null;
  readonly cases: readonly CaseScore[];
}
