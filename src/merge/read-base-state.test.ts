import { ExecError } from '#/exec';
import { compareWithBase, readBaseState } from './read-base-state.ts';

const BRANCH = 'sandwright/670-sort-s1';
const BASE = 'refs/remotes/origin/main';
const MERGE_TREE = `merge-tree --write-tree --name-only --no-messages ${BASE} ${BRANCH}`;

// Host git that answers by command line, and fails merge-tree as git does on conflicts.
const fakeGit = (mergeTree: string | ExecError) =>
  vi.fn(async (args: readonly string[]) => {
    const key = args.join(' ');
    if (key === MERGE_TREE) {
      if (mergeTree instanceof ExecError) {
        throw mergeTree;
      }
      return mergeTree;
    }
    const answers: Readonly<Record<string, string>> = {
      'symbolic-ref -q refs/remotes/origin/HEAD': `${BASE}\n`,
      'fetch origin +refs/heads/main:refs/remotes/origin/main': '',
      [`rev-list --count ${BRANCH}..${BASE}`]: '3\n',
    };
    const answer = answers[key];
    if (answer === undefined) {
      throw new Error(`${key} failed`);
    }
    return answer;
  });

describe('readBaseState', () => {
  it('fetches the default branch, then reads how far behind and which files conflict', async () => {
    const git = fakeGit(
      new ExecError({
        message: 'git merge-tree failed',
        stdout: 'abc123\nsrc/sort.ts\nREADME.md\n',
        exitCode: 1,
      }),
    );

    await expect(readBaseState({ git, branch: BRANCH })).resolves.toEqual({
      base: 'main',
      behind: 3,
      conflicts: ['src/sort.ts', 'README.md'],
    });
    expect(git.mock.calls[1]?.[0]).toEqual([
      'fetch',
      'origin',
      '+refs/heads/main:refs/remotes/origin/main',
    ]);
  });

  it('finds no conflicts when the branch merges cleanly', async () => {
    const git = fakeGit('abc123\n');

    await expect(readBaseState({ git, branch: BRANCH })).resolves.toMatchObject({
      conflicts: [],
    });
  });

  it('fails when merge-tree fails for another reason than conflicts', async () => {
    const git = fakeGit(
      new ExecError({ message: 'git merge-tree failed: bad object', stdout: '', exitCode: 128 }),
    );

    await expect(readBaseState({ git, branch: BRANCH })).rejects.toThrow('bad object');
  });
});

describe('compareWithBase', () => {
  it('reads the branch against a default branch fetched already, fetching nothing', async () => {
    const git = fakeGit('abc123\n');

    await expect(
      compareWithBase({ git, base: { name: 'main', ref: BASE }, branch: BRANCH }),
    ).resolves.toEqual({ base: 'main', behind: 3, conflicts: [] });
    expect(git.mock.calls.map(([args]) => args[0])).toEqual(['rev-list', 'merge-tree']);
  });
});
