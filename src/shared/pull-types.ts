import type { EvidenceLink } from './evidence-types.ts';
// An open pull request a run works on, pushing to its branch instead of opening a new one.
export interface PullRef {
  readonly number: number;
  readonly url: string;
  readonly branch: string;
}

export interface RunEvidence {
  // Screenshots on the run's pull request. Absent without any, and in records written before.
  readonly evidence?: readonly EvidenceLink[];
}
