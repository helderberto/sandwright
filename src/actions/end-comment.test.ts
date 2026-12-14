import type { Exec } from '#/exec';
import type { RunRecord } from '#/shared';
import { runRecord } from '#/test-support';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { createEndComment } from './end-comment.ts';

const record = runRecord({ status: 'interrupted', issue: { number: 7, title: 'Fix login' } });

const base = {
  warn: vi.fn(),
  labels: async () => DEFAULT_LABEL_NAMES,
  readRecords: async (): Promise<readonly RunRecord[]> => [],
};

describe('createEndComment', () => {
  it("runs gh in the run's repo, to find its comment", async () => {
    const gh = vi.fn<Exec>(async () => '');
    const forRepo = vi.fn(() => gh);

    await createEndComment({ ...base, gh: forRepo })({ record });

    expect(forRepo).toHaveBeenCalledWith(record.repo);
    expect(gh).toHaveBeenCalledOnce();
  });

  it('only warns when GitHub cannot be reached', async () => {
    const warn = vi.fn();
    const gh = vi.fn<Exec>(async () => {
      throw new Error('offline');
    });

    await expect(
      createEndComment({ ...base, gh: () => gh, warn })({ record }),
    ).resolves.toBeUndefined();

    expect(warn).toHaveBeenCalledWith(`notes: offline`);
  });

  it('leaves a run with no issue alone', async () => {
    const forRepo = vi.fn();

    await createEndComment({ ...base, gh: forRepo })({ record: runRecord({ issue: null }) });

    expect(forRepo).not.toHaveBeenCalled();
  });

  describe('the blocked label', () => {
    const blocked = runRecord({
      id: 'a',
      status: 'blocked',
      issue: { number: 7, title: 'Fix login' },
    });
    const removal = ['issue', 'edit', '7', '--remove-label', 'sandwright-blocked'];

    it('comes off the issue of a blocked run that ended', async () => {
      const gh = vi.fn<Exec>(async () => '');

      await createEndComment({ ...base, gh: () => gh })({ record: blocked });

      expect(gh).toHaveBeenCalledWith(removal);
    });

    it('stays while another unresolved blocked run holds the issue', async () => {
      const gh = vi.fn<Exec>(async () => '');
      const other = { ...blocked, id: 'b' };

      await createEndComment({ ...base, gh: () => gh, readRecords: async () => [other] })({
        record: blocked,
      });

      expect(gh).not.toHaveBeenCalledWith(removal);
    });

    it('stays when the run was not blocked', async () => {
      const gh = vi.fn<Exec>(async () => '');

      await createEndComment({ ...base, gh: () => gh })({
        record: { ...blocked, status: 'failed' },
      });

      expect(gh).not.toHaveBeenCalledWith(removal);
    });
  });
});
