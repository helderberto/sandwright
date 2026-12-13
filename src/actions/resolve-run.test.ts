import type { ActionDeps } from './types.ts';
import { runRecord } from '#/test-support';
import { resolveRun, unresolveRun } from './resolve-run.ts';

const now = new Date('2026-12-06T12:00:00.000Z');
const id = runRecord().id;

const deps = (record = runRecord({ status: 'failed' })) => ({
  readRecord: vi.fn(async () => record),
  writeRecord: vi.fn(async () => {}),
  endComment: vi.fn<ActionDeps['endComment']>(async () => {}),
  now: () => now,
});

describe('resolveRun', () => {
  it('sets resolvedAt and the reason, changing nothing else', async () => {
    const record = runRecord({ status: 'failed', error: 'boom' });
    const fakes = deps(record);

    const result = await resolveRun({ runId: id, reason: 'fixed in 0.10.1' }, fakes);

    expect(fakes.writeRecord).toHaveBeenCalledWith({
      ...record,
      resolvedAt: '2026-12-06T12:00:00.000Z',
      resolvedReason: 'fixed in 0.10.1',
    });
    expect(result).toEqual({
      ok: true,
      message: `Resolved ${id}: it no longer needs attention, and keeps its branch sandwright/fix-login-20261205-0930.`,
    });
  });

  it("edits the run's comment to say it was resolved", async () => {
    const record = runRecord({ status: 'interrupted' });
    const fakes = deps(record);

    await resolveRun({ runId: id, reason: null }, fakes);

    expect(fakes.endComment).toHaveBeenCalledWith({
      record: { ...record, resolvedAt: now.toISOString(), resolvedReason: null },
    });
  });

  it('resolves without a reason', async () => {
    const fakes = deps();

    await resolveRun({ runId: id, reason: null }, fakes);

    expect(fakes.writeRecord).toHaveBeenCalledWith(
      expect.objectContaining({ resolvedAt: now.toISOString(), resolvedReason: null }),
    );
  });

  it.each(['failed', 'incomplete', 'stopped', 'interrupted', 'blocked'] as const)(
    'resolves a %s run',
    async (status) => {
      const fakes = deps(runRecord({ status }));

      expect(await resolveRun({ runId: id, reason: null }, fakes)).toMatchObject({ ok: true });
    },
  );

  it('resolves a done run held back at publish', async () => {
    const fakes = deps(runRecord({ status: 'done', error: 'Not published: it changes .github/' }));

    expect(await resolveRun({ runId: id, reason: null }, fakes)).toMatchObject({ ok: true });
  });

  it.each(['queued', 'running', 'done'] as const)('refuses a %s run', async (status) => {
    const fakes = deps(runRecord({ status }));

    expect(await resolveRun({ runId: id, reason: null }, fakes)).toEqual({
      ok: false,
      reason: `${id} is ${status}: only a failed, incomplete, blocked, stopped or interrupted run can be resolved.`,
    });
    expect(fakes.writeRecord).not.toHaveBeenCalled();
    expect(fakes.endComment).not.toHaveBeenCalled();
  });

  it('refuses a run already resolved', async () => {
    const fakes = deps(runRecord({ status: 'failed', resolvedAt: '2026-12-06T09:00:00.000Z' }));

    expect(await resolveRun({ runId: id, reason: null }, fakes)).toEqual({
      ok: false,
      reason: `${id} is already resolved. Undo it with sandwright unresolve ${id}`,
    });
    expect(fakes.writeRecord).not.toHaveBeenCalled();
  });

  it('refuses an invalid or unknown id', async () => {
    expect(await resolveRun({ runId: 'a/b', reason: null }, deps())).toMatchObject({ ok: false });
    expect(
      await resolveRun(
        { runId: 'missing', reason: null },
        { ...deps(), readRecord: async () => null },
      ),
    ).toMatchObject({ ok: false, reason: expect.stringContaining('No run missing') });
  });
});

describe('unresolveRun', () => {
  it('clears resolvedAt and the reason, changing nothing else', async () => {
    const record = runRecord({ status: 'failed' });
    const fakes = deps({
      ...record,
      resolvedAt: '2026-12-06T09:00:00.000Z',
      resolvedReason: 'fixed in 0.10.1',
    });

    const result = await unresolveRun({ runId: id }, fakes);

    expect(fakes.writeRecord).toHaveBeenCalledWith(record);
    expect(result).toEqual({ ok: true, message: `${id} needs attention again.` });
  });

  it('refuses a run that isn’t resolved', async () => {
    const fakes = deps();

    expect(await unresolveRun({ runId: id }, fakes)).toEqual({
      ok: false,
      reason: `${id} isn't resolved. Nothing to undo.`,
    });
    expect(fakes.writeRecord).not.toHaveBeenCalled();
  });
});
