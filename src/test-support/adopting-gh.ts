// gh as a batch that adopts open pull requests sees it.
export const issue = (number: number, parent: number | null) => ({
  number,
  title: `Issue ${number}`,
  body: `Body ${number}`,
  labels: [{ name: 'agent-ready' }],
  blockedBy: { nodes: [] },
  parent: parent === null ? null : { number: parent },
});

export const PULL_URL = 'https://github.com/me/app/pull/686';

const rawPull = (overrides: Record<string, unknown> = {}) => ({
  number: 686,
  url: PULL_URL,
  headRefName: 'sandwright/670-issue-670-s1',
  state: 'OPEN',
  isDraft: false,
  isCrossRepository: false,
  closingIssuesReferences: [{ number: 670 }],
  ...overrides,
});

const pullView = {
  baseRefName: 'main',
  mergeable: 'MERGEABLE',
  commits: [{ oid: 'abcdef1234', messageHeadline: 'feat: sort (#670)' }],
  files: [],
  statusCheckRollup: [],
  reviews: [],
};

// gh as an adopting batch sees it: issues, open pull requests, and one pull request's details.
export const adoptingGh = (
  pull: Record<string, unknown> = {},
  view: Record<string, unknown> = {},
) =>
  vi.fn(async (args: readonly string[]) => {
    const command = args.slice(0, 2).join(' ');
    if (command === 'pr list') {
      return JSON.stringify([rawPull(pull)]);
    }
    if (command === 'pr view') {
      return JSON.stringify(
        args[4]?.startsWith('number') ? rawPull(pull) : { ...pullView, ...view },
      );
    }
    if (command === 'api graphql') {
      return JSON.stringify({
        data: { repository: { pullRequest: { reviewThreads: { nodes: [] } } } },
      });
    }
    if (command === 'issue list') {
      return JSON.stringify([issue(671, null), issue(670, null)]);
    }
    return JSON.stringify(issue(Number(args[2]), null));
  });
