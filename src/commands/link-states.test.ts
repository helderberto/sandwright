import { dashboardReaders, linkStatesOf } from './link-states.ts';

const A = 'https://github.com/me/a/pull/1';
const B = 'https://github.com/me/a/pull/3';
const ISSUE = 'https://github.com/me/a/issues/2';

const DRAFT = {
  url: B,
  state: 'OPEN',
  isDraft: true,
  mergeable: 'MERGEABLE',
  statusCheckRollup: [{ __typename: 'CheckRun', status: 'COMPLETED', conclusion: 'SUCCESS' }],
};

const setup = () => {
  const gh = vi.fn((repo: string) =>
    vi.fn(async (args: readonly string[]) => {
      if (repo !== '/a') {
        return Promise.reject(new Error('gh: not logged in'));
      }
      return JSON.stringify(
        args[0] === 'pr' ? [{ url: A, state: 'MERGED' }, DRAFT] : [{ url: ISSUE }],
      );
    }),
  );
  const clock = { now: 0 };
  const read = linkStatesOf({
    repos: async () => ['/a', '/b'],
    gh,
    now: () => clock.now,
  });
  return { gh, clock, read };
};

describe('linkStatesOf', () => {
  it('merges every repo, leaving out one whose gh fails', async () => {
    const { read } = setup();

    await expect(read()).resolves.toEqual({
      pulls: { [A]: 'merged', [B]: 'open' },
      closedIssues: [ISSUE],
      greenDrafts: [B],
    });
  });

  it('keeps the pull requests when only the issues fail', async () => {
    const gh = () =>
      vi.fn(async (args: readonly string[]) =>
        args[0] === 'pr'
          ? JSON.stringify([{ url: A, state: 'OPEN', isDraft: false, mergeable: 'MERGEABLE' }])
          : Promise.reject(new Error('gh: rate limited')),
      );

    const read = linkStatesOf({ repos: async () => ['/a'], gh });

    await expect(read()).resolves.toEqual({
      pulls: { [A]: 'open' },
      closedIssues: [],
      greenDrafts: [],
    });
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

describe('dashboardReaders', () => {
  it('reads the pull requests, the green drafts and the closed issues from one read', async () => {
    const { gh } = setup();
    const { readPulls, readClosedIssues, readGreenDrafts } = dashboardReaders({
      repos: async () => ['/a'],
      gh,
    });

    await expect(readPulls()).resolves.toEqual({ [A]: 'merged', [B]: 'open' });
    await expect(readClosedIssues()).resolves.toEqual([ISSUE]);
    await expect(readGreenDrafts()).resolves.toEqual([B]);
    expect(gh).toHaveBeenCalledTimes(1);
  });
});
