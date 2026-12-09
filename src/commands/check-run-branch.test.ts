import { checkRunBranch } from './check-run-branch.ts';

describe('checkRunBranch', () => {
  it('takes a branch under the configured prefix', async () => {
    await expect(
      checkRunBranch({ branch: 'ai/a-1', current: 'ai/', records: async () => [] }),
    ).resolves.toBeUndefined();
  });

  it('takes a branch under a prefix an earlier run used', async () => {
    await expect(
      checkRunBranch({ branch: 'sandwright/a-1', current: 'ai/', records: async () => [{}] }),
    ).resolves.toBeUndefined();
  });

  it('refuses any other branch, naming the prefix', async () => {
    await expect(
      checkRunBranch({ branch: 'feature/a', current: 'ai/', records: async () => [] }),
    ).rejects.toThrow(
      'Invalid branch "feature/a": --branch takes a branch sandwright made, under ai/',
    );
  });

  it('does not read the records when there is no branch', async () => {
    const records = vi.fn(async () => []);
    await checkRunBranch({ branch: null, current: 'ai/', records });
    expect(records).not.toHaveBeenCalled();
  });
});
