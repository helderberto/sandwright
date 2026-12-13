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
      shell: { exec, log, logLine: () => {} },
    });

    expect(failure).toEqual({ command: 'npm test', output: 'out\nerr' });
    expect(exec).toHaveBeenCalledTimes(2);
    expect(log.mock.calls.join('')).toContain('sandwright: preflight: npm test');
  });

  it('is null when every check passes', async () => {
    const exec = vi.fn(async () => result(0));

    await expect(
      firstFailure({
        checks: ['npm test'],
        shell: { exec, log: async () => {}, logLine: () => {} },
      }),
    ).resolves.toBeNull();
  });

  it('logs the output line by line while the check runs, not after it ends', async () => {
    const lines: string[] = [];
    const log = vi.fn(async () => {});
    const exec = vi.fn(async (_command: string, options?: { onLine?: (line: string) => void }) => {
      options?.onLine?.('first');
      expect(lines).toEqual(['first']);
      options?.onLine?.('second');
      return { exitCode: 0, stdout: 'first\nsecond\n', stderr: 'warn' };
    });

    await firstFailure({
      checks: ['npm test'],
      shell: { exec, log, logLine: (line) => void lines.push(line) },
    });

    expect(lines).toEqual(['first', 'second']);
    const logged = log.mock.calls.join('');
    expect(logged).not.toContain('second');
    expect(logged).toContain('warn');
    expect(logged).toContain('sandwright: exit 0: npm test');
  });

  describe('with a serial rerun', () => {
    const shell = (exec: Parameters<typeof firstFailure>[0]['shell']['exec']) => ({
      exec,
      log: async () => {},
      logLine: () => {},
    });

    it('does not block on a failure that passes when its files rerun serially', async () => {
      const exec = vi
        .fn()
        .mockResolvedValueOnce({ exitCode: 1, stdout: 'FAIL a.test.ts', stderr: '' })
        .mockResolvedValueOnce(result(0))
        .mockResolvedValueOnce(result(0));
      const rerun = vi.fn(async () => 'rerun a.test.ts');

      const failure = await firstFailure({
        checks: ['npm test', 'npm run lint'],
        rerun,
        shell: shell(exec),
      });

      expect(failure).toBeNull();
      expect(rerun).toHaveBeenCalledWith('FAIL a.test.ts');
      expect(exec.mock.calls.map(([command]) => command)).toEqual([
        'npm test',
        'rerun a.test.ts',
        'npm run lint',
      ]);
    });

    it('fails with the rerun output when the files fail again', async () => {
      const exec = vi
        .fn()
        .mockResolvedValueOnce({ exitCode: 1, stdout: 'FAIL a.test.ts', stderr: '' })
        .mockResolvedValueOnce({ exitCode: 1, stdout: 'still broken', stderr: '' });

      const failure = await firstFailure({
        checks: ['npm test'],
        rerun: async () => 'rerun a.test.ts',
        shell: shell(exec),
      });

      expect(failure).toEqual({ command: 'npm test', output: 'still broken' });
    });

    it('keeps the first output when the rerun itself errors, naming no failing file', async () => {
      const exec = vi
        .fn()
        .mockResolvedValueOnce({ exitCode: 1, stdout: 'FAIL a.test.ts', stderr: '' })
        .mockResolvedValueOnce({
          exitCode: 1,
          stdout: 'npm error could not determine',
          stderr: '',
        });

      const failure = await firstFailure({
        checks: ['npm test'],
        rerun: async (output) => (output.includes('FAIL') ? 'rerun a.test.ts' : null),
        shell: shell(exec),
      });

      expect(failure).toEqual({ command: 'npm test', output: 'FAIL a.test.ts' });
    });

    it('fails at once when there is nothing to rerun', async () => {
      const exec = vi.fn().mockResolvedValueOnce({ exitCode: 1, stdout: 'bad types', stderr: '' });

      const failure = await firstFailure({
        checks: ['npm run typecheck'],
        rerun: async () => null,
        shell: shell(exec),
      });

      expect(failure).toEqual({ command: 'npm run typecheck', output: 'bad types' });
      expect(exec).toHaveBeenCalledOnce();
    });
  });
});
