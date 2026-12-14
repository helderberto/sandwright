import type { PRIORITY } from './constants.ts';
import type { PullRef } from '#/shared';

export interface Issue {
  readonly number: number;
  readonly title: string;
  readonly body: string;
  readonly url: string;
  readonly parent: number | null;
  // Every label name. Absent in issues built without GitHub.
  readonly labels?: readonly string[];
  // From its area:<name> labels. Issues sharing an area never run at the same time.
  readonly areas: readonly string[];
  // Labelled refactor. Absent otherwise.
  readonly refactor?: boolean;
  // Labelled plan and not yet approved: the run posts a plan and waits. Absent otherwise.
  readonly planning?: boolean;
}

export type Priority = (typeof PRIORITY)[keyof typeof PRIORITY];

// An agent-ready issue, with its priority and the blockers still open.
export interface QueuedIssue extends Issue {
  readonly priority: Priority;
  readonly blockers: readonly number[];
}

// The agent-ready issues: those that can run, in run order, and those waiting on a blocker.
export interface ReadyQueue {
  readonly ready: readonly QueuedIssue[];
  readonly blocked: readonly QueuedIssue[];
}

export interface OpenBlockers {
  readonly number: number;
  readonly blockers: readonly number[];
}

// A pull request a run can adopt, and the issues it closes.
export interface OpenPull extends PullRef {
  readonly issues: readonly number[];
}

export interface ReviewComment {
  readonly author: string;
  // Has write access to the repo. Other people's text is framed as untrusted in the prompt.
  readonly trusted: boolean;
  // The file and line it's on, or null for a review's summary.
  readonly where: string | null;
  readonly body: string;
}

export interface FailingCheck {
  readonly name: string;
  readonly tail: string;
}

export interface FileChange {
  readonly path: string;
  readonly additions: number;
  readonly deletions: number;
}

// What GitHub says is open on an adopted pull request.
export interface PullFacts {
  readonly number: number;
  readonly branch: string;
  readonly base: string;
  readonly commits: readonly string[];
  readonly files: readonly FileChange[];
  readonly failingChecks: readonly FailingCheck[];
  readonly comments: readonly ReviewComment[];
}

// The pull request's facts, with base the default branch the host fetched and checked it against.
export interface PullContext extends PullFacts {
  // Commits on the default branch the pull request's branch lacks.
  readonly behind: number;
  readonly conflicts: readonly string[];
}

export interface Spec {
  readonly number: number;
  readonly title: string;
  readonly body: string;
  readonly comments: readonly string[];
}
