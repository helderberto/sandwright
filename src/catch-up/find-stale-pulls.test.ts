import { ExecError, type Exec } from '#/exec';
import { fakeExec } from '#/test-support';
import { findStalePulls } from './find-stale-pulls.ts';

const PULLS =
  'pr list --state open --limit 300 --json number,url,headRefName,state,isDraft,isCrossRepository,closingIssuesReferences';
const BASE = 'refs/remotes/origin/main';

const pull = (number: number, branch: string) => ({
  number,
  url: `https://github.com/o/r/pull/${number}`,
  headRefName: branch,
  state: 'OPEN',
  isDraft: false,
  isCrossRepository: false,
  closingIssuesReferences: [{ number: number - 10 }],
});

const ghWith = (checks: Readonly<Record<number, readonly object[]>>) =>
  fakeExec({
    [PULLS]: JSON.stringify([
      pull(21, 'sandwright/11-a'),
      pull(22, 'sandwright/12-b'),
      pull(23, 'feature/by-hand'),
    ]),
    ...Object.fromEntries(
      Object.entries(checks).map(([number, rollup]) => [
        `pr view ${number} --json statusCheckRollup`,
        JSON.stringify({ statusCheckRollup: rollup }),
      ]),
    ),
  });

// Host git where the named branches conflict with main on the given files.
const gitWith = (conflicts: Readonly<Record<string, readonly string[]>>): Exec => {
  const answers = fakeExec({
    'symbolic-ref -q refs/remotes/origin/HEAD': `${BASE}\n`,
    'fetch origin +refs/heads/main:refs/remotes/origin/main': '',
    'fetch origin +refs/heads/sandwright/11-a:refs/remotes/origin/sandwright/11-a': '',
    'fetch origin +refs/heads/sandwright/12-b:refs/remotes/origin/sandwright/12-b': '',
    'rev-list --count refs/remotes/origin/sandwright/11-a..refs/remotes/origin/main': '2\n',
    'rev-list --count refs/remotes/origin/sandwright/12-b..refs/remotes/origin/main': '2\n',
  });
  return async (args) => {
    if (args[0] !== 'merge-tree') {
      return answers(args);
    }
    const files = conflicts[String(args.at(-1)).replace('refs/remotes/origin/', '')] ?? [];
    if (files.length === 0) {
      return 'tree\n';
    }
    throw new ExecError({
      message: 'merge-tree failed',
      stdout: ['tree', ...files, ''].join('\n'),
      exitCode: 1,
    });
  };
};

describe('findStalePulls', () => {
  it("finds sandwright's pull requests that conflict with the default branch", async () => {
    const stale = await findStalePulls({
      current: 'sandwright/',
      records: async () => [],
      gh: ghWith({ 21: [], 22: [] }),
      git: gitWith({ 'sandwright/12-b': ['src/a.ts', 'README.md'] }),
    });

    expect(stale).toEqual([
      { pull: 22, base: 'main', reason: 'conflicts in src/a.ts, README.md', issues: [12] },
    ]);
  });

  it('still finds a pull request made under a prefix the config no longer uses', async () => {
    const stale = await findStalePulls({
      current: 'ai/',
      records: async () => [{}],
      gh: ghWith({ 21: [], 22: [] }),
      git: gitWith({ 'sandwright/12-b': ['src/a.ts'] }),
    });

    expect(stale.map(({ pull }) => pull)).toEqual([22]);
  });

  it('finds those whose checks fail', async () => {
    const stale = await findStalePulls({
      current: 'sandwright/',
      records: async () => [],
      gh: ghWith({ 21: [{ __typename: 'CheckRun', name: 'test', conclusion: 'FAILURE' }], 22: [] }),
      git: gitWith({}),
    });

    expect(stale).toEqual([{ pull: 21, base: 'main', reason: 'failing check test', issues: [11] }]);
  });

  it('fetches the default branch once, and runs one git command at a time', async () => {
    const inner = gitWith({});
    const event = vi.fn<(name: string) => void>();
    const git = vi.fn<Exec>(async (args) => {
      event('start');
      await new Promise((resolve) => setImmediate(resolve));
      event('end');
      return inner(args);
    });

    await findStalePulls({
      current: 'sandwright/',
      records: async () => [],
      gh: ghWith({ 21: [], 22: [] }),
      git,
    });

    const fetchedMain = git.mock.calls.filter(([args]) => args.join(' ').includes('heads/main:'));
    expect(fetchedMain).toHaveLength(1);
    const events = event.mock.calls.map(([name]) => name);
    expect(events.every((name, index) => name === (index % 2 === 0 ? 'start' : 'end'))).toBe(true);
  });

  it('finds none when each merges cleanly and passes', async () => {
    await expect(
      findStalePulls({
        current: 'sandwright/',
        records: async () => [],
        gh: ghWith({ 21: [], 22: [] }),
        git: gitWith({}),
      }),
    ).resolves.toEqual([]);
  });
});
