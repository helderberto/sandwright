import type { ActionDeps } from '#/actions';
import type { RunRecord } from '#/shared';
import { continueDeps, fakeExec, runRecord } from '#/test-support';

import { performAction } from './perform-action.ts';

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
  publishRun: unexpected,
  openFix: unexpected,
  changePull: unexpected,
  now: () => new Date('2026-12-05T11:02:03.000Z'),
});

describe('performAction', () => {
  it('stops a running run', async () => {
    const deps = fakeDeps(runRecord({ status: 'running' }));

    const result = await performAction({ action: 'stop', runId: id }, deps);

    expect(result).toMatchObject({ ok: true });
    expect(deps.requestStop).toHaveBeenCalledWith(id);
  });

  it('resolves a failed run', async () => {
    const deps = fakeDeps(runRecord({ status: 'failed' }));

    const result = await performAction({ action: 'resolve', runId: id }, deps);

    expect(result).toMatchObject({ ok: true });
    expect(deps.writeRecord).toHaveBeenCalledWith(
      expect.objectContaining({ resolvedAt: '2026-12-05T11:02:03.000Z', resolvedReason: null }),
    );
  });

  it('retries a run, and returns its refusal', async () => {
    const deps = fakeDeps(runRecord({ status: 'running' }));

    const result = await performAction({ action: 'retry', runId: id }, deps);

    expect(result).toMatchObject({ ok: false, reason: expect.stringContaining('running') });
  });

  it('continues a run with the note, for its next pass', async () => {
    const fakes = continueDeps();
    const deps = { ...fakeDeps(runRecord()), ...fakes };

    const result = await performAction({ action: 'continue', runId: id, note: 'Use v2' }, deps);

    expect(result).toMatchObject({ ok: true, message: 'Continuing fix-login — run queued.' });
    expect(fakes.writeRecord).toHaveBeenCalledWith(
      expect.objectContaining({ note: { text: 'Use v2', addedAt: '2026-12-05T11:02:03.000Z' } }),
    );
  });

  it('continues a run without a note', async () => {
    const fakes = continueDeps();
    const deps = { ...fakeDeps(runRecord()), ...fakes };

    const result = await performAction({ action: 'continue', runId: id }, deps);

    expect(result).toMatchObject({ ok: true });
    expect(fakes.writeRecord).not.toHaveBeenCalled();
    expect(fakes.spawnRun).toHaveBeenCalledTimes(1);
  });

  it('discards for real: the view asked to confirm first', async () => {
    const record = runRecord({ status: 'failed' });
    const deps = fakeDeps(record, { 'worktree list --porcelain': '' });

    const result = await performAction({ action: 'discard', runId: id }, deps);

    expect(result).toMatchObject({ ok: true, applied: true });
    expect(deps.removeRecord).toHaveBeenCalledWith(id);
  });
});
