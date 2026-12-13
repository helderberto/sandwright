import { fetchClosedIssues } from './closed-issues.ts';

describe('fetchClosedIssues', () => {
  it('lists the urls of the closed issues', async () => {
    const gh = vi.fn(async () =>
      JSON.stringify([
        { url: 'https://github.com/me/app/issues/1' },
        { url: 'https://github.com/me/app/issues/2' },
      ]),
    );

    await expect(fetchClosedIssues(gh)).resolves.toEqual([
      'https://github.com/me/app/issues/1',
      'https://github.com/me/app/issues/2',
    ]);
    expect(gh).toHaveBeenCalledWith([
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
