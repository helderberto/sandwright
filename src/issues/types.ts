import type { PullRef } from '#/shared';

export interface Issue {
  readonly number: number;
  readonly title: string;
  readonly body: string;
  readonly parent: number | null;
}

// A pull request a run can adopt, and the issues it closes.
export interface OpenPull extends PullRef {
  readonly issues: readonly number[];
}

export interface Spec {
  readonly number: number;
  readonly title: string;
  readonly body: string;
  readonly comments: readonly string[];
}
