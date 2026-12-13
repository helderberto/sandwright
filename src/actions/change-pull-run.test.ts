import type { RunRecord } from '#/shared';
import { runRecord } from '#/test-support';
import { closeRun, readyRun } from './change-pull-run.ts';

const prUrl = 'https://github.com/me/app/pull/7';
const incomplete = runRecord({ status: 'incomplete', prUrl });
const id = incomplete.id;
const now = new Date('2026-12-05T11:00:00.000Z');

const deps = ({
  record = incomplete,
  change = async () => {},
}: {
  record?: RunRecord | null;
  change?: () => Promise<void>;
} = {}) => ({
  readRecord: vi.fn(async () => record),
  writeRecord: vi.fn(async () => {}),
  changePull: vi.fn(change),
  now: () => now,
});

describe.each([
  ['ready', readyRun, 'Marked its pull request ready', `Marked ${prUrl} ready for review`],
  ['close', closeRun, 'Closed its pull request', `Closed ${prUrl}`],
] as const)('%s', (change, act, resolvedReason, message) => {
  it('changes its pull request on GitHub and resolves the run', async () => {
    const fakes = deps();

    const result = await act({ runId: id }, fakes);

    expect(fakes.changePull).toHaveBeenCalledWith({ record: incomplete, change });
    expect(fakes.writeRecord).toHaveBeenCalledWith({
      ...incomplete,
      resolvedAt: now.toISOString(),
      resolvedReason,
    });
    expect(result).toEqual({ ok: true, message });
  });

  it('refuses a run with no pull request', async () => {
    const fakes = deps({ record: { ...incomplete, prUrl: null } });

    const result = await act({ runId: id }, fakes);

    expect(result).toEqual({ ok: false, reason: `${id} has no pull request.` });
    expect(fakes.changePull).not.toHaveBeenCalled();
  });

  it('refuses a run already resolved', async () => {
    const fakes = deps({ record: { ...incomplete, resolvedAt: now.toISOString() } });

    const result = await act({ runId: id }, fakes);

    expect(result).toEqual({ ok: false, reason: `${id} is already resolved.` });
    expect(fakes.changePull).not.toHaveBeenCalled();
  });

  it('leaves the run as it is when GitHub refuses', async () => {
    const fakes = deps({
      change: async () => {
        throw new Error('gh: not allowed');
      },
    });

    const result = await act({ runId: id }, fakes);

    expect(result).toEqual({ ok: false, reason: `Couldn't ${change} ${prUrl}: gh: not allowed` });
    expect(fakes.writeRecord).not.toHaveBeenCalled();
  });

  it('refuses an unknown run', async () => {
    const result = await act({ runId: id }, deps({ record: null }));

    expect(result.ok).toBe(false);
  });
});
