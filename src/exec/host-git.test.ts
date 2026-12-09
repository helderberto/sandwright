import { createExec } from './exec.ts';
import { createHostGit } from './host-git.ts';

vi.mock('./exec.ts', () => ({ createExec: vi.fn(() => async () => '') }));

describe('createHostGit', () => {
  it('runs git in the repo with its hooks and fsmonitor turned off', () => {
    createHostGit('/home/me/app');

    expect(createExec).toHaveBeenCalledWith(
      expect.objectContaining({
        bin: 'git',
        cwd: '/home/me/app',
        prefix: ['-c', 'core.fsmonitor=false', '-c', 'core.hooksPath=/dev/null'],
      }),
    );
  });

  it('forces the C locale, so non-English git output still parses', () => {
    vi.stubEnv('LC_ALL', 'pt_BR.UTF-8');

    createHostGit('/home/me/app');

    expect(createExec).toHaveBeenCalledWith(
      expect.objectContaining({ env: expect.objectContaining({ LC_ALL: 'C' }) }),
    );
  });
});
