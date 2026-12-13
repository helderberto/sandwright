import { fetchClosedIssues } from './closed-issues.ts';

const url = (repo: string, number: number) => `https://github.com/me/${repo}/issues/${number}`;

const answer = (issues: Readonly<Record<string, { url: string; state: string } | null>>) =>
  JSON.stringify({ data: { repository: issues } });

describe('fetchClosedIssues', () => {
  it('lists those of the given issues that are closed', async () => {
    const gh = vi.fn<(args: readonly string[]) => Promise<string>>(async () =>
      answer({
        i1: { url: url('app', 1), state: 'CLOSED' },
        i2: { url: url('app', 2), state: 'OPEN' },
        i3: null,
      }),
    );

    await expect(
      fetchClosedIssues({ gh, urls: [url('app', 1), url('app', 2), url('app', 3)] }),
    ).resolves.toEqual([url('app', 1)]);
    expect(gh).toHaveBeenCalledTimes(1);
    const args = gh.mock.calls[0]?.[0] ?? [];
    expect(args.slice(0, 2)).toEqual(['api', 'graphql']);
    expect(args.join(' ')).toContain('owner=me');
    expect(args.join(' ')).toContain('name=app');
    expect(args.join(' ')).toContain('issue(number: 2)');
  });

  it('asks nothing when no run has an issue', async () => {
    const gh = vi.fn(async () => '');

    await expect(fetchClosedIssues({ gh, urls: [] })).resolves.toEqual([]);
    expect(gh).not.toHaveBeenCalled();
  });

  it('asks once per repo and again per fifty issues, each issue once', async () => {
    const gh = vi.fn(async () => answer({}));
    const many = Array.from({ length: 120 }, (_, index) => url('big', index + 1));

    await fetchClosedIssues({ gh, urls: [...many, ...many, url('other', 1), 'not a url'] });

    expect(gh).toHaveBeenCalledTimes(4);
  });

  it('drops only the batch GitHub failed on', async () => {
    const gh = vi.fn(async (args: readonly string[]) => {
      if (args.join(' ').includes('name=bad')) {
        return Promise.reject(new Error('gh: rate limited'));
      }
      return answer({ i1: { url: url('app', 1), state: 'CLOSED' } });
    });

    await expect(fetchClosedIssues({ gh, urls: [url('app', 1), url('bad', 1)] })).resolves.toEqual([
      url('app', 1),
    ]);
  });
});
