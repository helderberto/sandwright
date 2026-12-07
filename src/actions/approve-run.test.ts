import type { RunRecord } from '#/shared';
import { runRecord } from '#/test-support';
import { approveRun } from './approve-run.ts';

const pr = 'https://github.com/me/app/pull/7';
const notPassed = runRecord({
  status: 'incomplete',
  error: 'Review not passed',
  issue: { number: 41, title: 'Fix login' },
});
const id = notPassed.id;
const now = new Date('2026-12-05T11:00:00.000Z');

const deps = ({
  record = notPassed,
  publish = async () => pr,
}: {
  record?: RunRecord | null;
  publish?: (record: RunRecord) => Promise<string>;
} = {}) => ({
  readRecord: vi.fn(async () => record),
  writeRecord: vi.fn(async () => {}),
  publishRun: vi.fn(publish),
  now: () => now,
});

describe('approveRun', () => {
  it('publishes a run whose review did not pass, as is, and resolves it', async () => {
    const fakes = deps();

    const result = await approveRun({ runId: id }, fakes);

    expect(fakes.publishRun).toHaveBeenCalledWith(notPassed);
    expect(fakes.writeRecord).toHaveBeenCalledWith({
      ...notPassed,
      prUrl: pr,
      resolvedAt: now.toISOString(),
      resolvedReason: 'Approved anyway',
    });
    expect(result).toEqual({ ok: true, message: `Approved ${id} anyway: published ${pr}` });
  });

  it('refuses a run that did not end on a review that failed', async () => {
    const fakes = deps({ record: { ...notPassed, error: 'Budget exceeded' } });

    const result = await approveRun({ runId: id }, fakes);

    expect(result).toEqual({
      ok: false,
      reason: `${id} didn't fail its review: there's nothing to approve.`,
    });
    expect(fakes.publishRun).not.toHaveBeenCalled();
  });

  it('refuses a brief run, which has no issue to publish to', async () => {
    const fakes = deps({ record: { ...notPassed, issue: null } });

    const result = await approveRun({ runId: id }, fakes);

    expect(result).toEqual({
      ok: false,
      reason: `${id} has no issue to open a pull request for. Merge its branch ${notPassed.branch} yourself.`,
    });
    expect(fakes.publishRun).not.toHaveBeenCalled();
  });

  it('refuses an unknown run', async () => {
    const result = await approveRun({ runId: id }, deps({ record: null }));

    expect(result.ok).toBe(false);
  });

  it('keeps the record as it was when publishing fails', async () => {
    const fakes = deps({
      publish: async () => {
        throw new Error('gh: not logged in');
      },
    });

    const result = await approveRun({ runId: id }, fakes);

    expect(result).toEqual({ ok: false, reason: 'Not published: gh: not logged in' });
    expect(fakes.writeRecord).not.toHaveBeenCalled();
  });
});
