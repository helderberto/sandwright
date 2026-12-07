import type { PullRef } from '#/shared';

export interface Issue {
  readonly number: number;
  readonly title: string;
  readonly body: string;
  readonly url: string;
  readonly parent: number | null;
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

// What's open on an adopted pull request, for the agent's prompt.
export interface PullContext {
  readonly number: number;
  readonly branch: string;
  readonly base: string;
  readonly conflicting: boolean;
  readonly commits: readonly string[];
  readonly files: readonly FileChange[];
  readonly failingChecks: readonly FailingCheck[];
  readonly comments: readonly ReviewComment[];
}

export interface Spec {
  readonly number: number;
  readonly title: string;
  readonly body: string;
  readonly comments: readonly string[];
}
