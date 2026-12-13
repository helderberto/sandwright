import { dashboardReaders, issueUrlsOfRuns, linkStatesOf } from './link-states.ts';

const A = 'https://github.com/me/a/pull/1';
const B = 'https://github.com/me/a/pull/3';
const ISSUE = 'https://github.com/me/a/issues/2';
const OPEN_ISSUE = 'https://github.com/me/a/issues/5';

const DRAFT = {
  url: B,
  state: 'OPEN',
  isDraft: true,
  mergeable: 'MERGEABLE',
  statusCheckRollup: [{ __typename: 'CheckRun', status: 'COMPLETED', conclusion: 'SUCCESS' }],
};

const closedAnswer = JSON.stringify({
  data: {
    repository: {
      i2: { url: ISSUE, state: 'CLOSED' },
      i5: { url: OPEN_ISSUE, state: 'OPEN' },
    },
  },
});

const reply = ({ mergeable = 'MERGEABLE' }: { mergeable?: string } = {}) =>
  vi.fn(async (args: readonly string[]) => {
    if (args[0] === 'api') {
      return closedAnswer;
    }
    return JSON.stringify(
      args.includes('open') ? [{ ...DRAFT, mergeable }] : [{ url: A, state: 'MERGED' }],
    );
  });

const issueUrls = async () => [ISSUE, OPEN_ISSUE];

const setup = () => {
  const gh = vi.fn((repo: string) =>
    repo === '/a' ? reply() : vi.fn().mockRejectedValue(new Error('gh: not logged in')),
  );
  const clock = { now: 0 };
  const read = linkStatesOf({
    repos: async () => ['/a', '/b'],
    gh,
    issueUrls,
    now: () => clock.now,
  });
  return { gh, clock, read };
};

describe('linkStatesOf', () => {
  it('merges every repo, leaving out one whose gh fails', async () => {
    const { read } = setup();

    await expect(read()).resolves.toEqual({
      pulls: { [A]: 'merged' },
      closedIssues: [ISSUE],
      greenDrafts: [B],
    });
  });

  it('keeps the merged and closed states when only the green drafts fail', async () => {
    const gh = () =>
      vi.fn(async (args: readonly string[]) =>
        args.includes('open') ? Promise.reject(new Error('gh: timeout')) : reply()(args),
      );

    const read = linkStatesOf({ repos: async () => ['/a'], gh, issueUrls });

    await expect(read()).resolves.toEqual({
      pulls: { [A]: 'merged' },
      closedIssues: [ISSUE],
      greenDrafts: [],
    });
  });

  it('keeps the pull requests when only the issues fail', async () => {
    const gh = () =>
      vi.fn(async (args: readonly string[]) =>
        args[0] === 'api' ? Promise.reject(new Error('gh: rate limited')) : reply()(args),
      );

    const read = linkStatesOf({ repos: async () => ['/a'], gh, issueUrls });

    await expect(read()).resolves.toMatchObject({ pulls: { [A]: 'merged' }, closedIssues: [] });
  });

  it('asks only for the issues the runs refer to', async () => {
    const exec = reply();
    const read = linkStatesOf({
      repos: async () => ['/a'],
      gh: () => exec,
      issueUrls: async () => [ISSUE],
    });

    await read();

    const query = exec.mock.calls
      .map(([args]) => (args ?? []).join(' '))
      .find((text) => text.includes('graphql'));
    expect(query).toContain('issue(number: 2)');
    expect(query).not.toContain('issue(number: 5)');
  });

  it('keeps a green draft green while GitHub answers UNKNOWN for its mergeability', async () => {
    const answers = { mergeable: 'MERGEABLE' };
    const gh = () => vi.fn((args: readonly string[]) => reply(answers)(args));
    const clock = { now: 0 };
    const read = linkStatesOf({ repos: async () => ['/a'], gh, issueUrls, now: () => clock.now });

    await expect(read()).resolves.toMatchObject({ greenDrafts: [B] });
    answers.mergeable = 'UNKNOWN';
    clock.now = 121_000;

    await expect(read()).resolves.toMatchObject({ greenDrafts: [B] });
    answers.mergeable = 'CONFLICTING';
    clock.now = 242_000;

    await expect(read()).resolves.toMatchObject({ greenDrafts: [] });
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

describe('issueUrlsOfRuns', () => {
  it("lists the issues of one repo's runs, each once", async () => {
    const run = (repo: string, issueUrl: string | null) => ({ repo, issueUrl });
    const urls = issueUrlsOfRuns(
      async () =>
        [run('/a', ISSUE), run('/a', ISSUE), run('/a', null), run('/b', OPEN_ISSUE)] as never,
    );

    await expect(urls('/a')).resolves.toEqual([ISSUE]);
  });
});

describe('dashboardReaders', () => {
  it('reads the pull requests, the green drafts and the closed issues from one read', async () => {
    const gh = vi.fn(() => reply());
    const { readPulls, readClosedIssues, readGreenDrafts } = dashboardReaders({
      repos: async () => ['/a'],
      gh,
      issueUrls,
    });

    await expect(readPulls()).resolves.toEqual({ [A]: 'merged' });
    await expect(readClosedIssues()).resolves.toEqual([ISSUE]);
    await expect(readGreenDrafts()).resolves.toEqual([B]);
    expect(gh).toHaveBeenCalledTimes(1);
  });
});
