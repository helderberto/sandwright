import { runHook, type HookDeps } from './run-hook.ts';

const config = { checks: ['npm run lint', 'npm test'], base: 'abc' };
const RELATED = "node_modules/.bin/vitest related --run --passWithNoTests 'src/a.ts'";

const fakeDeps = (overrides: Partial<HookDeps> = {}): HookDeps => ({
  changedFiles: () => ['src/a.ts'],
  testScript: () => 'vitest run',
  exec: () => ({ exitCode: 0, output: 'ok' }),
  lastFailure: () => null,
  saveFailure: vi.fn(),
  ...overrides,
});

const failing =
  ({ command, output }: { command: string; output: string }) =>
  (run: string) =>
    run === command ? { exitCode: 1, output } : { exitCode: 0, output: '' };

const lintFails = failing({ command: 'npm run lint', output: 'boom in 12ms\n' });

describe('runHook', () => {
  it('exits 0 when every check passes, and forgets the last failure', () => {
    const deps = fakeDeps();

    expect(runHook({ input: { stop_hook_active: false }, config, deps })).toEqual({
      exitCode: 0,
      stderr: '',
    });
    expect(deps.saveFailure).toHaveBeenCalledWith(null);
  });

  it('runs the related tests first, and stops at the first failure', () => {
    const exec = vi.fn(failing({ command: RELATED, output: 'x' }));

    const result = runHook({ input: {}, config, deps: fakeDeps({ exec }) });

    expect(exec.mock.calls).toEqual([[RELATED]]);
    expect(result.exitCode).toBe(2);
  });

  it('exits 2 with the failed command and its output on stderr', () => {
    const deps = fakeDeps({ exec: lintFails });

    const result = runHook({ input: {}, config, deps });

    expect(result.exitCode).toBe(2);
    expect(result.stderr).toContain('`npm run lint` exited with 1');
    expect(result.stderr).toContain('boom in 12ms');
    expect(deps.saveFailure).toHaveBeenCalledWith(expect.stringContaining('npm run lint'));
  });

  it('exits 0 when the same failure repeats after the hook already sent the agent back', () => {
    const first = fakeDeps({ exec: lintFails });
    runHook({ input: {}, config, deps: first });
    const saved = vi.mocked(first.saveFailure).mock.calls[0]?.[0] ?? null;

    const repeat = runHook({
      input: { stop_hook_active: true },
      config,
      deps: fakeDeps({
        exec: failing({ command: 'npm run lint', output: 'boom in 40ms\n' }),
        lastFailure: () => saved,
      }),
    });

    expect(repeat.exitCode).toBe(0);
  });

  it('exits 2 on a repeated failure the first time it stops', () => {
    const first = fakeDeps({ exec: lintFails });
    runHook({ input: {}, config, deps: first });
    const saved = vi.mocked(first.saveFailure).mock.calls[0]?.[0] ?? null;

    const result = runHook({
      input: { stop_hook_active: false },
      config,
      deps: fakeDeps({ exec: lintFails, lastFailure: () => saved }),
    });

    expect(result.exitCode).toBe(2);
  });

  it('exits 2 again when a different failure follows', () => {
    const result = runHook({
      input: { stop_hook_active: true },
      config,
      deps: fakeDeps({ exec: lintFails, lastFailure: () => 'npm test\nother' }),
    });

    expect(result.exitCode).toBe(2);
  });

  it('runs nothing when no file changed since the base', () => {
    const exec = vi.fn();

    const result = runHook({
      input: {},
      config,
      deps: fakeDeps({ changedFiles: () => [], exec }),
    });

    expect(result.exitCode).toBe(0);
    expect(exec).not.toHaveBeenCalled();
  });
});
