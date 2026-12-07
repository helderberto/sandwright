import type { RunRecord } from './types';

export interface Project {
  readonly repo: string;
  readonly label: string;
}

const segments = (path: string): readonly string[] =>
  path.split(/[\\/]/).filter((part) => part !== '');

const tail = (repo: string, depth: number): string => segments(repo).slice(-depth).join('/');

const isDistinct = (labels: readonly string[]): boolean => new Set(labels).size === labels.length;

// Same-named repos all take the shortest path ending that tells each one apart.
const labelGroup = (repos: readonly string[]): readonly Project[] => {
  const longest = Math.max(...repos.map((repo) => segments(repo).length));
  const depth =
    Array.from({ length: longest }, (_, index) => index + 1).find((candidate) =>
      isDistinct(repos.map((repo) => tail(repo, candidate))),
    ) ?? longest;
  return repos.map((repo) => ({ repo, label: tail(repo, depth) || repo }));
};

export const listProjects = (runs: readonly RunRecord[]): readonly Project[] =>
  [...Map.groupBy(new Set(runs.map((run) => run.repo)), (repo) => tail(repo, 1)).values()]
    .flatMap(labelGroup)
    .toSorted(
      (a, b) =>
        a.label.localeCompare(b.label, undefined, { sensitivity: 'base' }) ||
        a.repo.localeCompare(b.repo),
    );

export const filterByProject = (
  runs: readonly RunRecord[],
  repo: string | null,
): readonly RunRecord[] => (repo === null ? runs : runs.filter((run) => run.repo === repo));
