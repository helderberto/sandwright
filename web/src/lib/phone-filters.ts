import { repoName } from '#/run-view';

import type { RunRecord } from './types';

interface Option {
  readonly value: string;
  readonly label: string;
}

const capitalise = (word: string): string => `${word.charAt(0).toUpperCase()}${word.slice(1)}`;

const unique = (values: readonly string[]): readonly string[] => [...new Set(values)];

// The phone's filters: the projects and statuses its runs hold, and the runs they keep.
export const phoneFilters = ({
  runs,
  repo,
  status,
}: {
  readonly runs: readonly RunRecord[];
  readonly repo: string | null;
  readonly status: string | null;
}) => ({
  projects: unique(runs.map((run) => run.repo)).map((value): Option => ({
    value,
    label: repoName(value),
  })),
  statuses: unique(runs.map((run) => run.status)).map((value): Option => ({
    value,
    label: capitalise(value),
  })),
  runs: runs.filter((run) => repo === null || run.repo === repo),
  byStatus: (run: RunRecord): boolean => status === null || run.status === status,
});
