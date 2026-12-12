import type { Exec } from '#/exec';
import { fetchPullStates, type PullState } from '#/issues';
import { closedIssuesOf } from './dashboard-issues.ts';

type PullStates = Readonly<Record<string, PullState>>;

// GitHub is asked at most this often; the page asks each time it loads.
const TTL_MS = 120_000;

// Every project's pull request states, kept for two minutes. A project whose gh fails is left out.
export const pullStatesOf = ({
  repos,
  gh,
  now = Date.now,
}: {
  readonly repos: () => Promise<readonly string[]>;
  readonly gh: (repo: string) => Exec;
  readonly now?: () => number;
}) => {
  const cache = new Map<'last', { readonly at: number; readonly states: PullStates }>();
  return async (): Promise<PullStates> => {
    const last = cache.get('last');
    if (last !== undefined && now() - last.at < TTL_MS) {
      return last.states;
    }
    const perRepo = await Promise.all(
      (await repos()).map((repo) => fetchPullStates(gh(repo)).catch(() => ({}))),
    );
    const states = Object.assign({}, ...perRepo) as PullStates;
    cache.set('last', { at: now(), states });
    return states;
  };
};

// What the dashboard reads from GitHub: pull request states and closed issues.
export const githubReads = (projects: Parameters<typeof pullStatesOf>[0]) => ({
  readPulls: pullStatesOf(projects),
  readClosedIssues: closedIssuesOf(projects),
});
