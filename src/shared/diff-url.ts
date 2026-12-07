import type { RunRecord } from './types.ts';

// Where to read the run's diff: its pull request's files, else GitHub's compare view.
export const diffUrl = ({ prUrl, diff }: Pick<RunRecord, 'prUrl' | 'diff'>): string | null =>
  prUrl === null ? (diff?.compareUrl ?? null) : `${prUrl}/files`;
