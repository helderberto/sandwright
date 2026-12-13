import { createExec, type Exec } from '#/exec';
import { fetchClosedIssues, fetchPullStates } from '#/issues';
import type { LinkStates, RunRecord } from '#/shared';

// GitHub is asked at most this often; the page asks each time it loads.
const TTL_MS = 120_000;

const NONE = { pulls: {}, greenDrafts: [], closedIssues: [] } as const;

const readRepo = async (gh: Exec): Promise<Required<LinkStates>> => {
  const { states, greenDrafts } = await fetchPullStates(gh).catch(() => ({
    states: NONE.pulls,
    greenDrafts: NONE.greenDrafts,
  }));
  return {
    pulls: states,
    greenDrafts,
    closedIssues: await fetchClosedIssues(gh).catch(() => NONE.closedIssues),
  };
};

// Every project's pull request states and closed issues, kept for two minutes. What gh can't read
// for a project is left out, so a failing gh changes nothing.
export const linkStatesOf = ({
  repos,
  gh,
  now = Date.now,
}: {
  readonly repos: () => Promise<readonly string[]>;
  readonly gh: (repo: string) => Exec;
  readonly now?: () => number;
}) => {
  const cache = new Map<'last', { readonly at: number; readonly states: LinkStates }>();
  return async (): Promise<LinkStates> => {
    const last = cache.get('last');
    if (last !== undefined && now() - last.at < TTL_MS) {
      return last.states;
    }
    const perRepo = await Promise.all((await repos()).map((repo) => readRepo(gh(repo))));
    const states: LinkStates = {
      pulls: Object.assign({}, ...perRepo.map(({ pulls }) => pulls)) as LinkStates['pulls'],
      greenDrafts: perRepo.flatMap(({ greenDrafts }) => greenDrafts),
      closedIssues: perRepo.flatMap(({ closedIssues }) => closedIssues),
    };
    cache.set('last', { at: now(), states });
    return states;
  };
};

// The states for the repos of these runs, with the gh of each repo's host checkout.
export const runsLinkStates = (readRuns: () => Promise<readonly RunRecord[]>) =>
  linkStatesOf({
    repos: async () => [...new Set((await readRuns()).map(({ repo }) => repo))],
    gh: (repo) => createExec({ bin: 'gh', cwd: repo }),
  });

// What the dashboard asks of GitHub, both from one cached read.
export const dashboardReaders = (projects: Parameters<typeof linkStatesOf>[0]) => {
  const read = linkStatesOf(projects);
  return {
    readPulls: async () => (await read()).pulls,
    readGreenDrafts: async () => (await read()).greenDrafts ?? [],
    readClosedIssues: async () => (await read()).closedIssues,
  };
};
