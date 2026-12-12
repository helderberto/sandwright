import { closedIssuesIn } from './closed-issues.ts';

const A = 'https://github.com/me/a/issues/1';

describe('closedIssuesIn', () => {
  it("lists every repo's closed issue urls, leaving out a repo whose gh fails", async () => {
    const asked = vi.fn(async () => JSON.stringify([{ url: A }]));
    const gh = (repo: string) =>
      repo === '/a' ? asked : () => Promise.reject(new Error('gh: not logged in'));

    await expect(closedIssuesIn({ repos: ['/a', '/b'], gh })).resolves.toEqual([A]);
    expect(asked).toHaveBeenCalledWith([
      'issue',
      'list',
      '--state',
      'closed',
      '--limit',
      '300',
      '--json',
      'url',
    ]);
  });
});
