import type { VERDICT } from './constants.ts';

export type Verdict = (typeof VERDICT)[keyof typeof VERDICT];

export interface Decision {
  readonly verdict: Verdict;
  readonly reason: string;
}

export interface TriageIssue {
  readonly number: number;
  readonly title: string;
  readonly body: string;
  readonly author: string;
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
