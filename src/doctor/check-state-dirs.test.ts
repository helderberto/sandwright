import { checkStateDirs } from './check-state-dirs.ts';

const DIRS = ['/home/me/.local/state/sandwright/logs', '/home/me/.local/state/sandwright/runs'];

describe('checkStateDirs', () => {
  it('passes when every folder can be written, creating them', async () => {
    const ensureWritableDir = vi.fn(async () => {});

    await expect(
      checkStateDirs({ dirs: DIRS, home: '/home/me', ensureWritableDir }),
    ).resolves.toMatchObject({
      id: 'state-dirs',
      status: 'ok',
      detail: '~/.local/state/sandwright/logs, ~/.local/state/sandwright/runs writable',
    });
    expect(ensureWritableDir).toHaveBeenCalledTimes(2);
  });

  it('fails naming each folder it cannot write', async () => {
    const ensureWritableDir = async (dir: string) => {
      if (dir.endsWith('runs')) {
        throw Object.assign(new Error('denied'), { code: 'EACCES' });
      }
    };

    await expect(
      checkStateDirs({ dirs: DIRS, home: '/home/me', ensureWritableDir }),
    ).resolves.toMatchObject({
      status: 'fail',
      detail: "can't write ~/.local/state/sandwright/runs (EACCES)",
      fix: 'make ~/.local/state/sandwright/runs writable by your user',
    });
  });
});
