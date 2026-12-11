import { join } from 'node:path';
import type { Job, Preflight } from '#/shared';
import { it } from '#/test-support';
import { checkMain } from './check-main.ts';

const job = { branch: 'sandwright/sort-1', checks: ['npm test'] } as unknown as Job;

describe('checkMain', () => {
  it('runs the checks in a check slot on a branch cut from the fetched default branch', async ({
    tempDir,
  }) => {
    const git = vi.fn(async (args: readonly string[]) =>
      args[0] === 'symbolic-ref' ? 'refs/remotes/origin/main\n' : '',
    );
    const preflight = vi.fn<Preflight>(async () => ({ command: 'npm test', output: 'FAIL' }));

    const failure = await checkMain({
      preflight,
      git,
      slots: { dir: join(tempDir, 'slots'), max: 1 },
      signal: new AbortController().signal,
    })(job);

    expect(failure).toEqual({ command: 'npm test', output: 'FAIL' });
    expect(preflight.mock.calls[0]?.[0].env).toMatchObject({ SANDWRIGHT_SLOT: '0' });
    const scratch = preflight.mock.calls[0]?.[0].branch;
    expect(scratch).not.toBe(job.branch);
    expect(git).toHaveBeenCalledWith([
      'fetch',
      'origin',
      '+refs/heads/main:refs/remotes/origin/main',
    ]);
    expect(git).toHaveBeenCalledWith(['branch', '-f', scratch, 'refs/remotes/origin/main']);
    expect(git).toHaveBeenLastCalledWith(['branch', '-D', scratch]);
  });
});
