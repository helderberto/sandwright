import { resolveRepo } from './resolve-repo.ts';
import type { ExecResult } from './types.ts';

const passed: ExecResult = { ok: true, stdout: 'v1\n', error: '', missing: false };

describe('resolveRepo', () => {
  it('uses --repo when given, without asking git', async () => {
    const exec = vi.fn(async () => passed);

    await expect(resolveRepo({ repo: '/home/me/app', cwd: '/home/me', exec })).resolves.toBe(
      '/home/me/app',
    );
    expect(exec).not.toHaveBeenCalled();
  });

  it('uses the current folder inside a git repo, and none outside', async () => {
    await expect(
      resolveRepo({ repo: null, cwd: '/home/me/app', exec: async () => passed }),
    ).resolves.toBe('/home/me/app');
    await expect(
      resolveRepo({
        repo: null,
        cwd: '/home/me',
        exec: async () => ({ ...passed, ok: false }),
      }),
    ).resolves.toBeNull();
  });
});
