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
});
