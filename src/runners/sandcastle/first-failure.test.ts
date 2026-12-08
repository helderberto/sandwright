import { firstFailure } from './first-failure.ts';

const result = (exitCode: number, stdout = '') => ({ exitCode, stdout, stderr: '' });

describe('firstFailure', () => {
  it('stops at the first check that fails, with its output, and logs each one', async () => {
    const exec = vi
      .fn()
      .mockResolvedValueOnce(result(0, 'ok'))
      .mockResolvedValueOnce({ exitCode: 1, stdout: 'out\n', stderr: 'err' });
    const log = vi.fn(async () => {});

    const failure = await firstFailure({
      checks: ['npm run lint', 'npm test', 'npm run typecheck'],
      shell: { exec, log },
    });

    expect(failure).toEqual({ command: 'npm test', output: 'out\nerr' });
    expect(exec).toHaveBeenCalledTimes(2);
    expect(log.mock.calls.join('')).toContain('sandwright: preflight: npm test');
  });

  it('is null when every check passes', async () => {
    const exec = vi.fn(async () => result(0));

    await expect(
      firstFailure({ checks: ['npm test'], shell: { exec, log: async () => {} } }),
    ).resolves.toBeNull();
  });
});
