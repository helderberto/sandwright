import { projectConfig } from '#/test-support';
import { deps, facts, passed } from './run-doctor-fixtures.ts';
import { runReadiness, type ReadinessLive } from './run-readiness.ts';
import type { DoctorDeps, ReadyCheck } from './types.ts';

const GB = 1024 ** 3;

const live: ReadinessLive = {
  repos: ['/home/me/app'],
  states: ['watching'],
  freeBytes: [10 * GB],
  staleCount: 0,
};

const failed = { ok: false, stdout: '', error: 'nope', missing: false };

const ready = (overrides: Partial<DoctorDeps> = {}, extra: Partial<ReadinessLive> = {}) =>
  runReadiness({
    deps: deps(overrides),
    facts: facts({ repo: null }),
    live: { ...live, ...extra },
  });

const named = (checks: readonly ReadyCheck[], name: string) =>
  checks.find((check) => check.name === name);

describe('runReadiness', () => {
  it('is ready when every check passes', async () => {
    const result = await ready();

    expect(result.ok).toBe(true);
    expect(result.checks.map(({ name }) => name)).toEqual([
      'watches',
      'sandbox',
      'gh',
      'login:claude',
      'disk',
      'stale',
    ]);
  });

  it('fails when gh is signed out', async () => {
    const result = await ready({
      exec: async ({ bin, args }) => (bin === 'gh' && args[0] === 'auth' ? failed : passed),
    });

    expect(result.ok).toBe(false);
    expect(named(result.checks, 'gh')).toEqual({ name: 'gh', ok: false, reason: 'not signed in' });
  });

  it('fails when the sandbox VM is down', async () => {
    const result = await runReadiness({
      deps: deps({
        loadMachineConfig: async () => ({ defaults: {}, vm: true }),
        exec: async ({ bin }) => (bin === 'limactl' ? failed : passed),
      }),
      facts: facts({ repo: null, platform: 'darwin' }),
      live,
    });

    expect(named(result.checks, 'vm-sandbox')).toEqual({
      name: 'vm-sandbox',
      ok: false,
      reason: 'not ready',
    });
  });

  it("fails an agent with no login, one check per project's agent", async () => {
    const result = await ready(
      {
        readEnvFile: () => ({}),
        fileMode: async () => null,
        loadProjectConfig: async (repo) =>
          projectConfig({ defaults: repo === '/home/me/b' ? { agent: 'codex' } : {} }),
      },
      { repos: ['/home/me/app', '/home/me/b'] },
    );

    expect(named(result.checks, 'login:claude')).toEqual({
      name: 'login:claude',
      ok: false,
      reason: 'not logged in',
    });
    expect(named(result.checks, 'login:codex')?.ok).toBe(false);
  });

  it('fails a project with no live watch', async () => {
    const result = await ready({}, { states: ['watching', 'not watching'] });

    expect(result.ok).toBe(false);
    expect(named(result.checks, 'watches')?.ok).toBe(false);
  });

  it('fails a check that never answers, without its error', async () => {
    vi.useFakeTimers();
    const pending = runReadiness({
      deps: deps({
        exec: ({ bin }) =>
          bin === 'gh' ? new Promise(() => {}) : Promise.reject(new Error('/home/me/app broke')),
      }),
      facts: facts({ repo: null, timeoutMs: 10 }),
      live,
    });
    await vi.advanceTimersByTimeAsync(10);
    const result = await pending;

    expect(named(result.checks, 'gh')).toEqual({ name: 'gh', ok: false, reason: 'no answer' });
    expect(JSON.stringify(result)).not.toContain('/home/me');
  });
});
