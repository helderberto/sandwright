import { sandboxGit } from './sandbox-git.ts';

describe('sandboxGit', () => {
  it('runs git in the sandbox with each argument quoted', async () => {
    const shell = vi.fn().mockResolvedValue({ exitCode: 0, stdout: 'out', stderr: '' });

    await expect(sandboxGit(shell)(['show', "abc:it's here.json"])).resolves.toBe('out');

    expect(shell).toHaveBeenCalledWith(`git 'show' 'abc:it'\\''s here.json'`);
  });

  it('throws when git fails, as a missing file does', async () => {
    const shell = vi.fn().mockResolvedValue({ exitCode: 128, stdout: '', stderr: 'fatal: no\n' });

    await expect(sandboxGit(shell)(['show', 'abc:x'])).rejects.toThrow('fatal: no');
  });
});
