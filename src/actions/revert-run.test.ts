import type { Exec } from '#/exec';
import { runRecord } from '#/test-support';
import { revertRun } from './revert-run.ts';

const PR = 'https://github.com/me/app/pull/9';
const REVERT_PR = 'https://github.com/me/app/pull/20';
const record = runRecord({
  id: 'sandwright-42-sort-20261205-0930',
  issue: { number: 42, title: 'Sort' },
  prUrl: PR,
  status: 'done',
});
const view = (state: string, oid: string | null) =>
  JSON.stringify({ state, baseRefName: 'main', mergeCommit: oid === null ? null : { oid } });

const setup = ({
  viewed = view('MERGED', 'abc123'),
  failOn = '',
  parents = 'abc123 p1',
  failGh = '',
} = {}) => {
  const calls: string[] = [];
  const git = vi.fn<Exec>(async (args) => {
    calls.push(`git ${args.join(' ')}`);
    if (failOn !== '' && args.join(' ').includes(failOn)) {
      throw new Error('conflict');
    }
    return args.includes('rev-list') ? parents : '';
  });
  const gh = vi.fn<Exec>(async (args) => {
    calls.push(`gh ${args.slice(0, 2).join(' ')}`);
    if (failGh !== '' && args[1] === failGh) {
      throw new Error('gh down');
    }
    return args[1] === 'view' ? viewed : `${REVERT_PR}\n`;
  });
  const deps = {
    readRecord: async (id: string) => (id === record.id ? record : null),
    git: () => git,
    gh: () => gh,
    workDir: '/tmp/revert-1',
  };
  return { calls, gh, deps };
};

describe('revertRun', () => {
  it("opens a pull request that reverts the run's squash commit, and cleans up", async () => {
    const { calls, gh, deps } = setup();

    const result = await revertRun({ runId: record.id }, deps);

    expect(result).toEqual({
      ok: true,
      message: `Opened ${REVERT_PR} to revert ${PR}`,
      url: REVERT_PR,
    });
    expect(calls).toEqual([
      `gh pr view`,
      'git fetch origin +refs/heads/main:refs/remotes/origin/main',
      `git worktree add -b revert/${record.id} /tmp/revert-1 refs/remotes/origin/main`,
      'git -C /tmp/revert-1 rev-list --parents -n 1 abc123',
      'git -C /tmp/revert-1 revert --no-edit abc123',
      `git -C /tmp/revert-1 push origin revert/${record.id}`,
      'gh pr create',
      'git worktree remove --force /tmp/revert-1',
      `git branch -D revert/${record.id}`,
    ]);
    const create = gh.mock.calls.find(([args]) => args[1] === 'create')?.[0] ?? [];
    expect(create).toContain('--base');
    expect(create[create.indexOf('--body') + 1]).toContain(PR);
  });

  it('refuses a run with no pull request, or one not merged', async () => {
    const none = setup();
    const noPr = { ...none.deps, readRecord: async () => ({ ...record, prUrl: null }) };
    await expect(revertRun({ runId: record.id }, noPr)).resolves.toMatchObject({ ok: false });

    const open = setup({ viewed: view('OPEN', null) });
    await expect(revertRun({ runId: record.id }, open.deps)).resolves.toMatchObject({
      ok: false,
      reason: expect.stringContaining('not merged'),
    });
    expect(open.calls).toEqual(['gh pr view']);
  });

  it('removes its worktree and branch when the revert fails', async () => {
    const { calls, deps } = setup({ failOn: 'revert --no-edit' });

    const result = await revertRun({ runId: record.id }, deps);

    expect(result).toMatchObject({ ok: false, reason: expect.stringContaining('conflict') });
    expect(calls.slice(-2)).toEqual([
      'git worktree remove --force /tmp/revert-1',
      `git branch -D revert/${record.id}`,
    ]);
  });

  it('reverts a merge commit against its first parent', async () => {
    const { calls, deps } = setup({ parents: 'abc123 p1 p2' });

    await revertRun({ runId: record.id }, deps);

    expect(calls).toContain('git -C /tmp/revert-1 revert --no-edit -m 1 abc123');
  });

  it('deletes the pushed revert branch when the pull request fails to open', async () => {
    const { calls, deps } = setup({ failGh: 'create' });

    const result = await revertRun({ runId: record.id }, deps);

    expect(result).toMatchObject({ ok: false });
    expect(calls).toContain(`git -C /tmp/revert-1 push origin --delete revert/${record.id}`);
  });
});
