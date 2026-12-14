import type { EvidenceFile } from './evidence-types.ts';
// An open pull request a run works on, pushing to its branch instead of opening a new one.
export interface PullRef {
  readonly number: number;
  readonly url: string;
  readonly branch: string;
}

export interface RunEvidence {
  // Screenshots kept on this machine and served by the dashboard. Absent without any, and in records written before.
  readonly evidence?: readonly EvidenceFile[];
}
