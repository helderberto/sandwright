import { pullStatesOf } from './dashboard-pulls.ts';

const A = 'https://github.com/me/a/pull/1';

const setup = () => {
  const gh = vi.fn((repo: string) =>
    vi.fn(async () =>
      repo === '/a'
        ? JSON.stringify([{ url: A, state: 'MERGED' }])
        : Promise.reject(new Error('gh: not logged in')),
    ),
  );
  const clock = { now: 0 };
  const read = pullStatesOf({
    repos: async () => ['/a', '/b'],
    gh,
    now: () => clock.now,
  });
  return { gh, clock, read };
};

describe('pullStatesOf', () => {
  it('merges every repo, leaving out one whose gh fails', async () => {
    const { read } = setup();

    await expect(read()).resolves.toEqual({ [A]: 'merged' });
  });

  it('asks GitHub again only after two minutes', async () => {
    const { gh, clock, read } = setup();

    await read();
    clock.now = 60_000;
    await read();
    expect(gh).toHaveBeenCalledTimes(2);

    clock.now = 121_000;
    await read();
    expect(gh).toHaveBeenCalledTimes(4);
  });
});
