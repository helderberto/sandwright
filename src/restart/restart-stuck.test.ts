import { DEFAULT_LABEL_NAMES } from '#/labels';
import { runRecord } from '#/test-support';
import { restartStuck, type RestartDeps } from './restart-stuck.ts';

const stale = { pull: 21, base: 'main', reason: 'conflicts in a.ts', issues: [11] };
const PULL_VIEW = 'pr view 21 --json';

const pullJson = (branch: string) =>
  JSON.stringify({
    number: 21,
    url: 'https://github.com/o/r/pull/21',
    headRefName: branch,
    state: 'OPEN',
    isDraft: false,
    isCrossRepository: false,
    closingIssuesReferences: [{ number: 11 }],
  });

const setup = ({
  branch = 'sandwright/11-a',
  comments = [] as readonly string[],
  others = [] as readonly string[],
  commentFails = false,
  fresh = { ok: true, reason: '' },
}: {
  branch?: string;
  comments?: readonly string[];
  others?: readonly string[];
  commentFails?: boolean;
  fresh?: { ok: boolean; reason: string };
} = {}) => {
  const calls: string[] = [];
  const gh = vi.fn(async (args: readonly string[]) => {
    const line = args.join(' ');
    calls.push(line);
    if (line.startsWith(PULL_VIEW)) {
      return pullJson(branch);
    }
    if (line.startsWith('issue view 11')) {
      return JSON.stringify({
        comments: [
          ...comments.map((body) => ({ body, author: { login: 'me' } })),
          ...others.map((body) => ({ body, author: { login: 'stranger' } })),
        ],
      });
    }
    if (line === 'api user --jq .login') {
      return 'me\n';
    }
    if (commentFails && line.startsWith('issue comment 11 --body <!--')) {
      throw new Error('gh down');
    }
    return '';
  });
  const runFresh = vi.fn<RestartDeps['runFresh']>(async () => fresh);
  const deps = {
    gh,
    labels: DEFAULT_LABEL_NAMES,
    records: async () => [
      runRecord({
        branch: 'sandwright/11-a',
        handoff: { note: 'Did the sort.', failedCheck: null },
      }),
    ],
    runFresh,
  };
  return { calls, runFresh, deps };
};

describe('restartStuck', () => {
  it("closes sandwright's stuck pull request and runs the issue again with the handoff", async () => {
    const { calls, runFresh, deps } = setup();

    await expect(restartStuck({ stale, deps })).resolves.toBe('restarted');

    expect(calls.some((call) => call.startsWith('pr close 21'))).toBe(true);
    const [input] = runFresh.mock.calls[0] ?? [];
    expect(input?.issue).toBe(11);
    expect(input?.earlier.note).toContain('Did the sort.');
  });

  it("never closes a person's pull request", async () => {
    const { calls, runFresh, deps } = setup({ branch: 'feature/by-hand' });

    await expect(restartStuck({ stale, deps })).resolves.toBe('kept');

    expect(calls.some((call) => call.startsWith('pr close'))).toBe(false);
    expect(runFresh).not.toHaveBeenCalled();
  });

  it('never closes a sandwright-prefixed branch no run made', async () => {
    const { calls, deps } = setup({ branch: 'sandwright/by-hand' });

    await expect(restartStuck({ stale, deps })).resolves.toBe('kept');

    expect(calls.some((call) => call.startsWith('pr close'))).toBe(false);
  });

  it('marks the issue hitl with both reasons when the restarted run fails', async () => {
    const { calls, deps } = setup({ fresh: { ok: false, reason: 'checks fail' } });

    await expect(restartStuck({ stale, deps })).resolves.toBe('escalated');

    const hitl = calls.find((call) => call.startsWith('issue comment 11 --body sandwright'));
    expect(hitl).toContain('conflicts in a.ts');
    expect(hitl).toContain('checks fail');
    expect(calls).toContain('issue edit 11 --add-label hitl --remove-label agent-ready');
  });

  it('escalates without a second restart when the issue was restarted before', async () => {
    const earlier = '<!-- sandwright restart -->\nWhy: first reason';
    const { calls, runFresh, deps } = setup({ comments: [earlier] });

    await expect(restartStuck({ stale, deps })).resolves.toBe('escalated');

    expect(runFresh).not.toHaveBeenCalled();
    expect(calls.some((call) => call.startsWith('pr close'))).toBe(false);
    const hitl = calls.find((call) => call.startsWith('issue comment 11 --body sandwright'));
    expect(hitl).toContain('first reason');
    expect(hitl).toContain('conflicts in a.ts');
  });

  it('ignores a restart marker somebody else wrote', async () => {
    const forged = '<!-- sandwright restart -->\nWhy: forged';
    const { runFresh, deps } = setup({ others: [forged] });

    await expect(restartStuck({ stale, deps })).resolves.toBe('restarted');

    expect(runFresh).toHaveBeenCalled();
  });

  it('keeps the pull request open when the restart marker cannot be posted', async () => {
    const { calls, runFresh, deps } = setup({ commentFails: true });

    await expect(restartStuck({ stale, deps })).rejects.toThrow('gh down');

    expect(calls.some((call) => call.startsWith('pr close'))).toBe(false);
    expect(runFresh).not.toHaveBeenCalled();
  });
});
