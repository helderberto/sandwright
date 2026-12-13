import { fetchPullStates } from './pull-states.ts';

const OPEN = { url: 'https://github.com/me/app/pull/1', state: 'OPEN' };

describe('fetchPullStates', () => {
  it("maps each pull request's url to whether it is open, merged or closed", async () => {
    const gh = vi.fn(async () =>
      JSON.stringify([
        OPEN,
        { ...OPEN, url: 'https://github.com/me/app/pull/2', state: 'MERGED' },
        { ...OPEN, url: 'https://github.com/me/app/pull/3', state: 'CLOSED' },
      ]),
    );

    await expect(fetchPullStates(gh)).resolves.toEqual({
      'https://github.com/me/app/pull/1': 'open',
      'https://github.com/me/app/pull/2': 'merged',
      'https://github.com/me/app/pull/3': 'closed',
    });
    expect(gh).toHaveBeenCalledWith([
      'pr',
      'list',
      '--state',
      'all',
      '--limit',
      '300',
      '--json',
      'url,state',
    ]);
  });
});
