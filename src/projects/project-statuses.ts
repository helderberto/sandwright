import type { WatchedProject } from '#/config';
import type { ProjectState, ProjectStatus } from './types.ts';

export interface LiveWatch {
  readonly repo: string;
  readonly nextCheckAt: string | null;
  readonly dailyBudgetMs: number | null;
}

// A watch whose daily budget is spent waits until local midnight, and a poll rarely lands there.
export const budgetSpent = ({ nextCheckAt, dailyBudgetMs }: LiveWatch) => {
  if (dailyBudgetMs === null || nextCheckAt === null) {
    return false;
  }
  const at = new Date(nextCheckAt);
  return at.getHours() + at.getMinutes() + at.getSeconds() + at.getMilliseconds() === 0;
};

const stateOf = ({
  watch,
  paused,
}: {
  watch: LiveWatch | undefined;
  paused: boolean;
}): ProjectState => {
  if (paused) {
    return 'paused';
  }
  if (watch === undefined) {
    return 'not watching';
  }
  return budgetSpent(watch) ? 'budget spent' : 'watching';
};

// Each listed project with what its watch does now. paused: the repos paused.
export const projectStatuses = ({
  projects,
  watches,
  paused,
  issues = [],
}: {
  projects: readonly WatchedProject[];
  watches: readonly LiveWatch[];
  paused: readonly string[];
  // The factory-health issue holding each project, by repo.
  issues?: readonly { readonly repo: string; readonly issue: number }[];
}): readonly ProjectStatus[] =>
  projects.map((project) => {
    const state = stateOf({
      watch: watches.find(({ repo }) => repo === project.repo),
      paused: paused.includes(project.repo),
    });
    const held = issues.find(({ repo }) => repo === project.repo);
    return {
      ...project,
      state,
      ...(state === 'paused' && held !== undefined ? { healthIssue: held.issue } : {}),
    };
  });
