import { isActive } from '#/run-view';

import { landingState } from './landing';
import type { RunRecord } from './types';

// Branches with finished work no pull request has merged, one per branch.
export const openBranches = (runs: readonly RunRecord[]): readonly string[] => [
  ...new Set(
    runs
      .filter(
        (run) =>
          !isActive(run.status) &&
          (run.commits ?? 0) > 0 &&
          run.resolvedAt === null &&
          landingState({ run, batchRuns: runs })?.kind !== 'merged',
      )
      .map((run) => run.branch),
  ),
];
