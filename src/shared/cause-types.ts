// Where the batch's budget was set: --budget, the project config or the machine config.
export type BudgetSource = 'flag' | 'project' | 'machine';

export interface RunBudget {
  readonly ms: number;
  readonly source: BudgetSource;
}

// What a run's error means, and the one thing to do about it.
export interface ErrorCause {
  readonly title: string;
  // Null for an error the table doesn't know: then the title is the raw error.
  readonly explanation: string | null;
  readonly action: string;
  // The run action that action leads to, for a one-click button.
  readonly step: CauseStep;
}

export type CauseStep = 'retry' | 'continue' | 'resolve';
