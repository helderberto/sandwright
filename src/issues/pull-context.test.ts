import { fetchPullContext } from './pull-context.ts';

const view = {
  baseRefName: 'main',
  commits: [{ oid: 'abcdef1234567', messageHeadline: 'feat: sort (#670)' }],
  files: [{ path: 'src/sort.ts', additions: 40, deletions: 2 }],
  statusCheckRollup: [
    {
      __typename: 'StatusContext',
      context: 'ci',
      state: 'FAILURE',
      targetUrl: 'https://ci.example/1',
    },
  ],
  reviews: [
    {
      author: { login: 'me' },
      authorAssociation: 'OWNER',
      state: 'CHANGES_REQUESTED',
      body: 'Add a test',
    },
  ],
};

const noThreads = { data: { repository: { pullRequest: { reviewThreads: { nodes: [] } } } } };

describe('fetchPullContext', () => {
  it("gathers what's open on the pull request", async () => {
    const gh = vi.fn(async (args: readonly string[]) =>
      JSON.stringify(args[0] === 'pr' ? view : noThreads),
    );

    await expect(
      fetchPullContext({ gh, pull: { number: 686, branch: 'sandwright/670-sort-s1' } }),
    ).resolves.toEqual({
      number: 686,
      branch: 'sandwright/670-sort-s1',
      base: 'main',
      commits: ['abcdef1 feat: sort (#670)'],
      files: [{ path: 'src/sort.ts', additions: 40, deletions: 2 }],
      failingChecks: [{ name: 'ci', tail: 'No log: see https://ci.example/1' }],
      comments: [{ author: 'me', trusted: true, where: null, body: 'Add a test' }],
    });
    expect(gh).toHaveBeenCalledWith([
      'pr',
      'view',
      '686',
      '--json',
      'baseRefName,commits,files,statusCheckRollup,reviews',
    ]);
  });

  it('reads a pull request with no checks as none failing', async () => {
    const gh = vi.fn(async (args: readonly string[]) =>
      JSON.stringify(args[0] === 'pr' ? { ...view, statusCheckRollup: null } : noThreads),
    );

    const context = await fetchPullContext({ gh, pull: { number: 1, branch: 'b' } });

    expect(context).toMatchObject({ failingChecks: [] });
  });
});
