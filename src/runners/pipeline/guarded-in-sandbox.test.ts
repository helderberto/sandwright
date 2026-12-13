import { guardedInSandbox } from './guarded-in-sandbox.ts';

describe('guardedInSandbox', () => {
  it('reads the branch against the base inside the sandbox', async () => {
    const exec = vi.fn().mockResolvedValue({ exitCode: 0, stdout: '.github/ci.yml\n', stderr: '' });

    await expect(guardedInSandbox({ exec, base: 'abc1234' })).resolves.toEqual({
      kind: 'ci',
      file: '.github/ci.yml',
    });

    expect(exec).toHaveBeenCalledWith(expect.stringContaining("'abc1234...HEAD'"));
  });
});
