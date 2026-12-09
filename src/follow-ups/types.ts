export interface Criterion {
  readonly text: string;
  readonly done: boolean;
}

export interface FollowUpComment {
  readonly id: string;
  readonly author: string;
  readonly body: string;
}

// A hitl issue sandwright opened for the criteria only a person can check.
export interface FollowUp {
  readonly number: number;
  readonly title: string;
  readonly url: string;
  // The run it follows. Null for a follow-up made before its body named the run.
  readonly runId: string | null;
  readonly pr: string | null;
  readonly original: number | null;
  readonly criteria: readonly Criterion[];
  readonly comments: readonly FollowUpComment[];
}

// What gh issue list and view print for an issue.
export interface RawIssue {
  readonly number: number;
  readonly title: string;
  readonly url: string;
  readonly body: string;
  readonly comments: readonly {
    readonly id: string;
    readonly author: { readonly login: string } | null;
    readonly body: string;
  }[];
}
