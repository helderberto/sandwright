import type { VERDICT } from './constants.ts';

export type Verdict = (typeof VERDICT)[keyof typeof VERDICT];

// A priority triage may suggest. It never sets one: a person adds the label.
export type SuggestedPriority = 'high' | 'low';

// An acceptance criterion a sandboxed agent can't check. Either an automated form that could
// check it, or the reason only a person can.
export interface PersonOnlyCriterion {
  readonly criterion: string;
  readonly automated?: string;
  readonly reason?: string;
}

export interface Decision {
  readonly verdict: Verdict;
  readonly reason: string;
  readonly priority?: SuggestedPriority;
  // Acceptance criteria proposed from the person's answers. Only with an unclear verdict.
  readonly criteria?: readonly string[];
  // Criteria a sandboxed agent can't check: each gets an automated form, or stays person-only.
  readonly personOnly?: readonly PersonOnlyCriterion[];
}

// A comment on the issue after sandwright's last one: the person's answer.
export interface Answer {
  readonly author: string;
  readonly body: string;
}

export interface TriageIssue {
  readonly number: number;
  readonly title: string;
  readonly body: string;
  readonly author: string;
  readonly answers: readonly Answer[];
}

// What sandwright does on GitHub for one issue. Null: nothing of that kind.
export interface TriageAction {
  readonly label: string | null;
  readonly comment: string | null;
}

export interface TriageResult {
  readonly issue: TriageIssue;
  readonly decision: Decision;
  readonly action: TriageAction;
}

// Runs the triage agent on a prompt, in the sandbox. Resolves to what it printed.
export type AskAgent = (prompt: string) => Promise<string>;
