import { fetchBaseChecks } from './base-checks.ts';

const rollup = (value: unknown) =>
  vi.fn<(args: readonly string[]) => Promise<string>>(async () =>
    JSON.stringify({ data: { repository: { object: value } } }),
  );

const withRollup = (state: string, nodes: readonly unknown[] = []) =>
  rollup({
    url: 'https://github.com/me/app/commit/abc123',
    statusCheckRollup: { state, contexts: { nodes } },
  });

describe('fetchBaseChecks', () => {
  it('reads a green head commit', async () => {
    const gh = withRollup('SUCCESS', [
      { __typename: 'CheckRun', name: 'test', conclusion: 'SUCCESS' },
    ]);

    await expect(fetchBaseChecks({ gh, sha: 'abc123' })).resolves.toEqual({ state: 'green' });
    expect(gh.mock.calls[0]?.[0]).toEqual(expect.arrayContaining(['api', 'graphql']));
    expect(gh.mock.calls[0]?.[0]).toContain('sha=abc123');
  });

  it('names the failing checks of a red head commit', async () => {
    const gh = withRollup('FAILURE', [
      { __typename: 'CheckRun', name: 'test', conclusion: 'FAILURE' },
      { __typename: 'CheckRun', name: 'lint', conclusion: 'SUCCESS' },
      { __typename: 'StatusContext', context: 'ci/old', state: 'ERROR' },
    ]);

    await expect(fetchBaseChecks({ gh, sha: 'abc123' })).resolves.toEqual({
      state: 'red',
      failing: ['test', 'ci/old'],
      url: 'https://github.com/me/app/commit/abc123/checks',
    });
  });

  it.each(['PENDING', 'EXPECTED'])('waits on a %s head commit', async (state) => {
    await expect(fetchBaseChecks({ gh: withRollup(state), sha: 'abc123' })).resolves.toEqual({
      state: 'pending',
    });
  });

  it('reports no checks when the commit has none', async () => {
    await expect(
      fetchBaseChecks({ gh: rollup({ statusCheckRollup: null }), sha: 'abc123' }),
    ).resolves.toEqual({ state: 'none' });
  });

  it('reports no checks when GitHub does not know the commit', async () => {
    await expect(fetchBaseChecks({ gh: rollup(null), sha: 'abc123' })).resolves.toEqual({
      state: 'none',
    });
  });

  it('reports no checks when gh is unavailable', async () => {
    const gh = vi.fn(async () => {
      throw new Error('gh: command not found');
    });

    await expect(fetchBaseChecks({ gh, sha: 'abc123' })).resolves.toEqual({ state: 'none' });
  });
});
