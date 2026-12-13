import type { Exec } from '#/exec';
import { runRecord } from '#/test-support';
import { createEndComment } from './end-comment.ts';

const record = runRecord({ status: 'interrupted', issue: { number: 7, title: 'Fix login' } });

describe('createEndComment', () => {
  it("runs gh in the run's repo, to find its comment", async () => {
    const gh = vi.fn<Exec>(async () => '');
    const forRepo = vi.fn(() => gh);

    await createEndComment({ gh: forRepo, warn: vi.fn() })({ record });

    expect(forRepo).toHaveBeenCalledWith(record.repo);
    expect(gh).toHaveBeenCalledOnce();
  });

  it('only warns when GitHub cannot be reached', async () => {
    const warn = vi.fn();
    const gh = vi.fn<Exec>(async () => {
      throw new Error('offline');
    });

    await expect(createEndComment({ gh: () => gh, warn })({ record })).resolves.toBeUndefined();

    expect(warn).toHaveBeenCalledWith(`notes: offline`);
  });

  it('leaves a run with no issue alone', async () => {
    const forRepo = vi.fn();

    await createEndComment({ gh: forRepo, warn: vi.fn() })({ record: runRecord({ issue: null }) });

    expect(forRepo).not.toHaveBeenCalled();
  });
});
