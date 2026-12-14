import type { Exec } from '#/exec';
import type { LabelNames } from '#/labels';
import type { RunRecord } from '#/shared';
import type { NOTES_MODE } from './constants.ts';

export type NotesMode = (typeof NOTES_MODE)[keyof typeof NOTES_MODE];

export interface IssueComment {
  readonly id?: number;
  readonly login: string;
  readonly body: string;
}

// A person's answer to a blocked run's question. Its body is untrusted text, like an issue's.
export interface BlockedReply {
  readonly runId: string;
  readonly reply: { readonly author: string; readonly body: string };
  // The plan the comment asked about, when it was a plan for approval.
  readonly plan?: string;
}

// The repo owner's approval of a plan a run posted on its issue.
export interface PlanApproval {
  readonly runId: string;
  readonly plan: string;
  readonly approver: string;
  // Approved with the label, so the issue already carries it.
  readonly byLabel: boolean;
}

export interface NotesSetup {
  readonly mode: NotesMode;
  readonly tools: { readonly gh: Exec; readonly git: Exec };
  readonly secrets: readonly string[];
  readonly labels: LabelNames;
  // The run records, so a new run of an issue can close out the comments of its dead ones.
  readonly records?: () => Promise<readonly RunRecord[]>;
  // Notes never stop a run: a failed post is only warned about.
  readonly warn: (message: string) => void;
}
