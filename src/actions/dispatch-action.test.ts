import type { RunRecord } from '#/shared';
import { continueDeps, fakeExec, runRecord } from '#/test-support';
import { dispatchAction } from './dispatch-action.ts';
import type { ActionDeps } from './types.ts';

const id = runRecord().id;

const unexpected = () => {
  throw new Error('not expected in this test');
};

const fakeDeps = (record: RunRecord, git: Readonly<Record<string, string>> = {}): ActionDeps => ({
  logsDir: '/home/me/.local/state/sandwright/logs',
  readRecord: vi.fn(async (wanted: string) => (wanted === record.id ? record : null)),
  readRecords: vi.fn(async () => [record]),
  removeRecord: vi.fn(async () => {}),
  writeRecord: vi.fn(async () => {}),
  endComment: vi.fn(async () => {}),
  requestStop: vi.fn(async () => {}),
  inspectProcess: unexpected,
  git: () => fakeExec(git),
  spawnRun: unexpected,
  lockStart: unexpected,
  unlockStart: unexpected,
  recordStartPid: unexpected,
  awaitStart: unexpected,
  fileExists: () => true,
  publishRun: vi.fn(async () => 'https://github.com/me/app/pull/7'),
  openFix: vi.fn(async () => 'https://github.com/me/app/issues/20'),
  changePull: vi.fn(async () => {}),
  now: () => new Date('2026-12-05T11:02:03.000Z'),
});

describe('dispatchAction', () => {
  it('stops a running run', async () => {
    const deps = fakeDeps(runRecord({ status: 'running' }));

    const result = await dispatchAction({ action: 'stop', id, body: {} }, deps);

    expect(result).toMatchObject({ ok: true });
    expect(deps.requestStop).toHaveBeenCalledWith(id);
  });

  it('opens a fix issue for "It failed", with the note', async () => {
    const deps = fakeDeps(runRecord({ status: 'done' }));

    const result = await dispatchAction(
      { action: 'fail', id, body: { note: 'Safari flips it' } },
      deps,
    );

    expect(result).toMatchObject({ ok: true });
    expect(deps.openFix).toHaveBeenCalledWith(expect.anything(), 'Safari flips it');
  });

  it('stops a batch by its id', async () => {
    const deps = fakeDeps(runRecord({ status: 'failed' }));

    const result = await dispatchAction({ action: 'stopBatch', id: 'b1', body: {} }, deps);

    expect(result).toEqual({ ok: false, reason: 'No live run in batch b1. Nothing to stop.' });
  });

  it('retries a run, and returns its refusal', async () => {
    const deps = fakeDeps(runRecord({ status: 'failed', prUrl: 'https://github.com/o/r/pull/1' }));

    const result = await dispatchAction({ action: 'retry', id, body: {} }, deps);

    expect(result).toMatchObject({ ok: false, reason: expect.stringContaining('pull request') });
  });

  it('continues a run with the iterations given', async () => {
    const deps = fakeDeps(runRecord());

    const result = await dispatchAction({ action: 'continue', id, body: { iterations: -1 } }, deps);

    expect(result).toMatchObject({ ok: false, reason: expect.stringContaining('got -1') });
  });

  it('continues a run with the note given, for its next pass', async () => {
    const fakes = continueDeps();
    const deps = { ...fakeDeps(runRecord()), ...fakes };

    const result = await dispatchAction(
      { action: 'continue', id, body: { note: ' Use the v2 API ' } },
      deps,
    );

    expect(result).toMatchObject({ ok: true, message: 'Continuing fix-login — run queued.' });
    expect(fakes.writeRecord).toHaveBeenCalledWith(
      expect.objectContaining({
        note: { text: 'Use the v2 API', addedAt: '2026-12-05T11:02:03.000Z' },
      }),
    );
    expect(fakes.spawnRun).toHaveBeenCalledTimes(1);
  });

  it('previews a discard, and applies it only when confirmed', async () => {
    const record = runRecord({ status: 'stopped' });
    const git = { 'worktree list --porcelain': '' };
    const deps = fakeDeps(record, git);

    const preview = await dispatchAction({ action: 'discard', id, body: { confirm: false } }, deps);
    const applied = await dispatchAction({ action: 'discard', id, body: { confirm: true } }, deps);

    expect(preview).toMatchObject({ ok: true, applied: false, commits: [] });
    expect(applied).toMatchObject({ ok: true, applied: true });
    expect(deps.removeRecord).toHaveBeenCalledTimes(1);
  });

  it('resolves a run with its reason, and unresolves it', async () => {
    const deps = fakeDeps(runRecord({ status: 'failed' }));

    await dispatchAction({ action: 'resolve', id, body: { reason: 'fixed' } }, deps);
    const undo = await dispatchAction({ action: 'unresolve', id, body: {} }, deps);

    expect(deps.writeRecord).toHaveBeenCalledWith(
      expect.objectContaining({ resolvedReason: 'fixed' }),
    );
    expect(undo).toEqual({ ok: false, reason: `${id} isn't resolved. Nothing to undo.` });
  });

  it('approves a run whose review did not pass, publishing it as is', async () => {
    const deps = fakeDeps(
      runRecord({
        status: 'incomplete',
        error: 'Review not passed',
        issue: { number: 41, title: 'Fix login' },
      }),
    );

    const result = await dispatchAction({ action: 'approve', id, body: {} }, deps);

    expect(result).toMatchObject({ ok: true });
    expect(deps.publishRun).toHaveBeenCalledTimes(1);
    expect(deps.writeRecord).toHaveBeenCalledWith(
      expect.objectContaining({ prUrl: 'https://github.com/me/app/pull/7' }),
    );
  });

  it.each(['ready', 'close'] as const)(
    '%s changes the pull request of a run and resolves it',
    async (action) => {
      const prUrl = 'https://github.com/me/app/pull/9';
      const deps = fakeDeps(runRecord({ status: 'incomplete', prUrl }));

      const result = await dispatchAction({ action, id, body: {} }, deps);

      expect(result).toMatchObject({ ok: true });
      expect(deps.changePull).toHaveBeenCalledWith({
        record: expect.objectContaining({ prUrl }),
        change: action,
      });
      expect(deps.writeRecord).toHaveBeenCalledWith(
        expect.objectContaining({ resolvedAt: '2026-12-05T11:02:03.000Z' }),
      );
    },
  );
});
