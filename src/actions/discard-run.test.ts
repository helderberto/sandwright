import type { ActionDeps } from './types.ts';
import { fakeExec, runRecord } from '#/test-support';
import { discardRun } from './discard-run.ts';

const branch = 'sandwright/fix-login-20261205-0930';
const id = runRecord().id;
const leftoverPath = `/home/me/app/.sandcastle/worktrees/${id}`;
const main = 'worktree /home/me/app\nHEAD 111\nbranch refs/heads/main';
const leftover = `worktree ${leftoverPath}\nHEAD 222\nbranch refs/heads/${branch}`;

const answers = ({
  worktrees = [main],
  branchExists = true,
  dirty = '',
}: {
  worktrees?: readonly string[];
  branchExists?: boolean;
  dirty?: string;
}) => ({
  ...(branchExists ? { [`rev-parse --verify -q refs/heads/${branch}`]: 'abc\n' } : {}),
  'worktree list --porcelain': worktrees.join('\n\n'),
  'symbolic-ref -q refs/remotes/origin/HEAD': 'refs/remotes/origin/main\n',
  [`log --format=%h %s refs/remotes/origin/main..refs/heads/${branch}`]:
    'a1 Add login\nb2 Fix test\n',
  [`-C ${leftoverPath} status --porcelain`]: dirty,
  [`worktree remove ${leftoverPath}`]: '',
  [`branch -D ${branch}`]: '',
});

const deps = ({
  record = runRecord({ status: 'stopped' }),
  ...git
}: { record?: ReturnType<typeof runRecord> } & Parameters<typeof answers>[0] = {}) => {
  const exec = fakeExec(answers(git));
  return {
    exec,
    readRecord: vi.fn(async () => record),
    removeRecord: vi.fn(async () => {}),
    endComment: vi.fn<ActionDeps['endComment']>(async () => {}),
    git: vi.fn(() => exec),
  };
};

const ran = (exec: ReturnType<typeof fakeExec>) => exec.mock.calls.map(([args]) => args.join(' '));

describe('discardRun', () => {
  it("edits the run's comment to say it was discarded, only with confirm", async () => {
    const record = runRecord({ status: 'stopped' });
    const previewed = deps({ record });
    const confirmed = deps({ record });

    await discardRun({ runId: id }, previewed);
    await discardRun({ runId: id, confirm: true }, confirmed);

    expect(previewed.endComment).not.toHaveBeenCalled();
    expect(confirmed.endComment).toHaveBeenCalledWith({ record, discarded: true });
  });

  it('edits the comment of a run whose branch is already gone', async () => {
    const fakes = deps({ branchExists: false });

    const result = await discardRun({ runId: id, confirm: true }, fakes);

    expect(fakes.endComment).toHaveBeenCalledOnce();
    expect(result).toMatchObject({ ok: true, applied: true });
  });

  it('without confirm, says what would be lost and changes nothing', async () => {
    const fakes = deps();

    const result = await discardRun({ runId: id }, fakes);

    expect(result).toEqual({
      ok: true,
      applied: false,
      commits: ['a1 Add login', 'b2 Fix test'],
      message: `Would delete branch ${branch}, with 2 commits not on origin/main, and its run record. Nothing was changed: confirm to delete. Remote branches are never touched.`,
    });
    expect(ran(fakes.exec)).not.toContain(`branch -D ${branch}`);
    expect(fakes.removeRecord).not.toHaveBeenCalled();
  });

  it('with confirm, deletes the local branch and the record', async () => {
    const fakes = deps();

    const result = await discardRun({ runId: id, confirm: true }, fakes);

    expect(ran(fakes.exec)).toContain(`branch -D ${branch}`);
    expect(ran(fakes.exec).filter((command) => command.includes('push'))).toEqual([]);
    expect(fakes.removeRecord).toHaveBeenCalledWith(id);
    expect(result).toEqual({
      ok: true,
      applied: true,
      commits: ['a1 Add login', 'b2 Fix test'],
      message: `Deleted branch ${branch}, with 2 commits not on origin/main, and its run record. Remote branches, and any pull request, are untouched.`,
    });
  });

  it('removes a clean leftover worktree first, since git keeps a checked-out branch', async () => {
    const fakes = deps({ worktrees: [main, leftover] });

    const preview = await discardRun({ runId: id }, fakes);
    expect(preview).toMatchObject({
      message: expect.stringContaining(`its leftover worktree at ${leftoverPath}`),
    });
    expect(ran(fakes.exec)).not.toContain(`worktree remove ${leftoverPath}`);

    await discardRun({ runId: id, confirm: true }, fakes);
    const commands = ran(fakes.exec);
    expect(commands.indexOf(`worktree remove ${leftoverPath}`)).toBeLessThan(
      commands.indexOf(`branch -D ${branch}`),
    );
  });

  it('refuses a leftover worktree with uncommitted changes', async () => {
    const fakes = deps({ worktrees: [main, leftover], dirty: ' M src/login.ts\n' });

    expect(await discardRun({ runId: id, confirm: true }, fakes)).toEqual({
      ok: false,
      reason: `${leftoverPath} has uncommitted changes. Look at them, then run sandwright clean --force to remove the worktree, and discard again.`,
    });
    expect(ran(fakes.exec)).not.toContain(`branch -D ${branch}`);
  });

  it('refuses a branch checked out in the repo itself', async () => {
    const fakes = deps({
      worktrees: [`worktree /home/me/app\nHEAD 1\nbranch refs/heads/${branch}`],
    });

    expect(await discardRun({ runId: id, confirm: true }, fakes)).toEqual({
      ok: false,
      reason: `Branch ${branch} is checked out at /home/me/app. Switch that folder to another branch first.`,
    });
  });

  it.each(['queued', 'running'] as const)('refuses a %s run', async (status) => {
    const fakes = deps({ record: runRecord({ status }) });

    expect(await discardRun({ runId: id, confirm: true }, fakes)).toEqual({
      ok: false,
      reason: `${id} is still ${status}. Stop it first: sandwright stop ${id}`,
    });
    expect(fakes.git).not.toHaveBeenCalled();
  });

  it('removes only the record when the branch is already gone', async () => {
    const fakes = deps({ branchExists: false });

    expect(await discardRun({ runId: id }, fakes)).toEqual({
      ok: true,
      applied: false,
      commits: [],
      message: `Branch ${branch} is already gone. Would delete the run record. Nothing was changed: confirm to delete.`,
    });
    expect(await discardRun({ runId: id, confirm: true }, fakes)).toEqual({
      ok: true,
      applied: true,
      commits: [],
      message: `Branch ${branch} was already gone. Deleted the run record.`,
    });
    expect(fakes.removeRecord).toHaveBeenCalledTimes(1);
  });

  it.each(['-D', 'main', 'feature/login'])(
    'refuses the branch %s, which sandwright never made',
    async (name) => {
      const fakes = deps({ record: runRecord({ branch: name }) });

      expect(await discardRun({ runId: id, confirm: true }, fakes)).toEqual({
        ok: false,
        reason: `Branch "${name}" isn't a branch sandwright made, so it isn't deleted.`,
      });
      expect(fakes.git).not.toHaveBeenCalled();
    },
  );

  it("refuses when it can't count the commits that would be lost", async () => {
    const exec = fakeExec({
      ...answers({}),
      'symbolic-ref -q refs/remotes/origin/HEAD': '',
    });
    const fakes = { ...deps(), exec, git: vi.fn(() => exec) };

    expect(await discardRun({ runId: id, confirm: true }, fakes)).toEqual({
      ok: false,
      reason: expect.stringMatching(/^Couldn't count what would be lost, so nothing was deleted: /),
    });
    expect(ran(exec)).not.toContain(`branch -D ${branch}`);
  });
});
