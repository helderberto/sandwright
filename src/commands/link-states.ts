import { createExec, type Exec } from '#/exec';
import { fetchClosedIssues, fetchGreenDrafts, fetchPullStates } from '#/issues';
import type { LinkStates, RunRecord } from '#/shared';
import { createSlot } from './slot.ts';

// GitHub is asked at most this often; the page asks each time it loads.
const TTL_MS = 120_000;

// Each read fails on its own: what gh can't read for a project is left out, and no other answer
// goes with it.
const readRepo = async ({
  gh,
  issueUrls,
  previous,
}: {
  gh: Exec;
  issueUrls: readonly string[];
  previous: readonly string[];
}): Promise<Required<LinkStates>> => {
  const [pulls, greenDrafts, closedIssues] = await Promise.all([
    fetchPullStates(gh).catch(() => ({})),
    fetchGreenDrafts({ gh, previous }).catch(() => []),
    fetchClosedIssues({ gh, urls: issueUrls }).catch(() => []),
  ]);
  return { pulls, greenDrafts, closedIssues };
};

// Every project's pull request states and closed issues, kept for two minutes. A green draft
// GitHub can't judge yet keeps its last answer. What gh can't read for a project is left out, so a
// failing gh changes nothing.
export const linkStatesOf = ({
  repos,
  gh,
  issueUrls,
  now = Date.now,
}: {
  readonly repos: () => Promise<readonly string[]>;
  readonly gh: (repo: string) => Exec;
  readonly issueUrls: (repo: string) => Promise<readonly string[]>;
  readonly now?: () => number;
}) => {
  const last = createSlot<{ readonly at: number; readonly states: LinkStates }>();
  return async (): Promise<LinkStates> => {
    const known = last.get();
    if (known !== undefined && now() - known.at < TTL_MS) {
      return known.states;
    }
    const previous = known?.states.greenDrafts ?? [];
    const perRepo = await Promise.all(
      (await repos()).map(async (repo) =>
        readRepo({ gh: gh(repo), issueUrls: await issueUrls(repo), previous }),
      ),
    );
    const states: LinkStates = {
      pulls: Object.assign({}, ...perRepo.map(({ pulls }) => pulls)) as LinkStates['pulls'],
      greenDrafts: perRepo.flatMap(({ greenDrafts }) => greenDrafts),
      closedIssues: perRepo.flatMap(({ closedIssues }) => closedIssues),
    };
    last.set({ at: now(), states });
    return states;
  };
};

// The issues the runs of one repo refer to.
export const issueUrlsOfRuns =
  (readRuns: () => Promise<readonly RunRecord[]>) =>
  async (repo: string): Promise<readonly string[]> => [
    ...new Set(
      (await readRuns()).flatMap((run) =>
        run.repo === repo && run.issueUrl !== null ? [run.issueUrl] : [],
      ),
    ),
  ];

// The states for the repos of these runs, with the gh of each repo's host checkout.
export const runsLinkStates = (readRuns: () => Promise<readonly RunRecord[]>) =>
  linkStatesOf({
    repos: async () => [...new Set((await readRuns()).map(({ repo }) => repo))],
    gh: (repo) => createExec({ bin: 'gh', cwd: repo }),
    issueUrls: issueUrlsOfRuns(readRuns),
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
