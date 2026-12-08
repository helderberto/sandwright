import { fakeExec, runRecord } from '#/test-support';
import { adoptBranch } from './adopt-branch.ts';

const branch = 'sandwright/670-sort-20261207-2115';
const path = '/home/me/app/.sandcastle/worktrees/sandwright-670-sort-20261207-2115';
const pull = { number: 686, url: 'https://github.com/me/app/pull/686', branch, issues: [670] };
const main = 'worktree /home/me/app\nHEAD 111\nbranch refs/heads/main';
const leftover = `worktree ${path}\nHEAD 222\nbranch refs/heads/${branch}`;

const answers = ({
  worktrees = [main, leftover],
  dirty = '',
  unpushed = '0',
}: {
  worktrees?: readonly string[];
  dirty?: string;
  unpushed?: string;
} = {}) =>
  fakeExec({
    [`rev-parse --verify -q refs/heads/${branch}`]: '222\n',
    'worktree list --porcelain': worktrees.join('\n\n'),
    [`fetch origin ${branch}:${branch}`]: '',
    [`fetch origin +refs/heads/${branch}:refs/remotes/origin/${branch}`]: '',
    [`-C ${path} status --porcelain --untracked-files=no`]: dirty,
    [`-C ${path} rev-list --count origin/${branch}..HEAD`]: `${unpushed}\n`,
    [`-C ${path} merge --ff-only -q origin/${branch}`]: '',
  });

const noRuns = async () => [];

const ran = (git: ReturnType<typeof answers>, word: string) =>
  git.mock.calls.some(([args]) => args.includes(word));

describe('adoptBranch', () => {
  it('fetches a branch no worktree holds into the local branch', async () => {
    const git = answers({ worktrees: [main] });

    await adoptBranch({ git, pull, records: noRuns });

    expect(git).toHaveBeenCalledWith(['fetch', 'origin', `${branch}:${branch}`]);
  });

  it('reuses a clean leftover worktree with nothing unpushed, catching it up to the remote', async () => {
    const git = answers();

    await adoptBranch({ git, pull, records: noRuns });

    expect(git).toHaveBeenCalledWith(['-C', path, 'merge', '--ff-only', '-q', `origin/${branch}`]);
    expect(git).not.toHaveBeenCalledWith(['fetch', 'origin', `${branch}:${branch}`]);
    expect(ran(git, 'remove')).toBe(false);
  });

  it.each([
    [' M src/sort.ts\n M src/b.ts\n', '0', '2 uncommitted changes'],
    ['', '1', '1 unpushed commit'],
    [' M src/sort.ts\n', '3', '1 uncommitted change and 3 unpushed commits'],
  ])(
    'refuses a leftover worktree holding work, naming it and what it holds',
    async (dirty, unpushed, holds) => {
      const git = answers({ dirty, unpushed });

      await expect(adoptBranch({ git, pull, records: noRuns })).rejects.toThrow(
        `Can't adopt PR #686: ${branch} sits in the leftover worktree ${path}, which holds ${holds}.`,
      );
      expect(ran(git, 'merge') || ran(git, 'remove')).toBe(false);
    },
  );

  it('refuses a branch a live run holds, with the run id', async () => {
    const git = answers();
    const records = async () => [
      runRecord({ id: 'old', branch, status: 'done' }),
      runRecord({ id: 'sandwright-670-sort-20261207-2115', branch, status: 'running' }),
    ];

    await expect(adoptBranch({ git, pull, records })).rejects.toThrow(
      `Can't adopt PR #686: run sandwright-670-sort-20261207-2115 is running on ${branch}.`,
    );
    expect(ran(git, 'fetch')).toBe(false);
  });

  it('refuses a branch checked out in a folder sandwright did not make, naming it', async () => {
    const git = answers({
      worktrees: [`worktree /home/me/app\nHEAD 111\nbranch refs/heads/${branch}`],
    });

    await expect(adoptBranch({ git, pull, records: noRuns })).rejects.toThrow(
      `Can't adopt PR #686: ${branch} is checked out at /home/me/app.`,
    );
  });
});
