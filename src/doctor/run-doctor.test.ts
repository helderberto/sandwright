import { projectConfig } from '#/test-support';
import { runDoctor } from './run-doctor.ts';
import type { DoctorDeps, DoctorExec, DoctorFacts, ExecResult } from './types.ts';

const passed: ExecResult = { ok: true, stdout: 'v1\n', error: '', missing: false };

const deps = (overrides: Partial<DoctorDeps> = {}): DoctorDeps => ({
  exec: async () => passed,
  exists: async () => true,
  isDirectory: async () => true,
  fileMode: async (path) => (path.includes('.codex') ? null : 0o100600),
  readText: async () => null,
  ensureWritableDir: async () => {},
  readEnvFile: () => ({ CLAUDE_CODE_OAUTH_TOKEN: 'token' }),
  readEngines: async () => '>=24.14',
  loadMachineConfig: async () => ({ defaults: {} }),
  loadProjectConfig: async () => projectConfig({ checks: ['npm run test'] }),
  checkCopyPaths: async () => {},
  findBriefs: async () => ['/home/me/app/.sandwright/briefs/a.md'],
  countLeftoverWorktrees: async () => 0,
  readUsage: async () => ({
    recordedAt: '2026-12-07T14:50:00.000Z',
    fiveHour: { usedPercentage: 62, resetsAt: '2026-12-07T18:00:00.000Z' },
    sevenDay: null,
  }),
  ...overrides,
});

const facts = (overrides: Partial<DoctorFacts> = {}): DoctorFacts => ({
  platform: 'linux',
  uid: 1000,
  user: 'me',
  headless: false,
  nodeVersion: '24.22.3',
  cores: 8,
  hostEnv: {},
  paths: {
    home: '/home/me',
    configFile: '/home/me/.config/sandwright/config.json',
    envFile: '/home/me/.config/sandwright/env',
    logsDir: '/home/me/.local/state/sandwright/logs',
    runsDir: '/home/me/.local/state/sandwright/runs',
    controlDir: '/home/me/.local/state/sandwright/control',
    distDir: '/opt/sandwright/web/dist',
    usageFile: '/home/me/.local/state/sandwright/usage.json',
  },
  repo: '/home/me/app',
  timeoutMs: 15_000,
  now: new Date('2026-12-07T15:00:00.000Z'),
  ...overrides,
});

describe('runDoctor', () => {
  it('runs every check, in order, with the project checks inside a repo', async () => {
    const results = await runDoctor({ deps: deps(), facts: facts() });

    expect(results.map(({ id, status }) => `${id}:${status}`)).toEqual([
      'node:ok',
      'sandbox:ok',
      'user:ok',
      'claude:ok',
      'login:ok',
      'machine-config:ok',
      'load:ok',
      'skills:ok',
      'project:ok',
      'project-config:ok',
      'copy-paths:ok',
      'checks:ok',
      'briefs:ok',
      'labels:ok',
      'gh:ok',
      'state-dirs:ok',
      'dashboard:ok',
      'remote:ok',
      'service:ok',
      'plan-usage:ok',
    ]);
  });

  it("checks the login of the machine config's agent, and skips the Claude Code check for Codex", async () => {
    const results = await runDoctor({
      deps: deps({
        loadMachineConfig: async () => ({ defaults: { agent: 'codex' } }),
        readEnvFile: () => ({ OPENAI_API_KEY: 'key' }),
      }),
      facts: facts(),
    });

    expect(results.find(({ id }) => id === 'login')).toMatchObject({
      status: 'ok',
      detail: 'OPENAI_API_KEY from .sandwright/.env',
    });
    expect(results.map(({ id }) => id)).toContain('codex');
  });

  it("lets the project's agent beat the machine's, and fails without that agent's login", async () => {
    const base = await deps().loadProjectConfig('/home/me/app');
    const results = await runDoctor({
      deps: deps({
        loadProjectConfig: async () => ({ ...base, defaults: { agent: 'codex' } }),
      }),
      facts: facts(),
    });

    expect(results.find(({ id }) => id === 'login')).toMatchObject({
      status: 'fail',
      detail: expect.stringContaining('no OPENAI_API_KEY'),
    });
  });

  it("also checks the reviewer agent's login and CLI when it differs from the author's", async () => {
    const results = await runDoctor({
      deps: deps({
        loadMachineConfig: async () => ({ defaults: { reviewAgent: 'codex' } }),
      }),
      facts: facts(),
    });

    expect(results.find(({ id }) => id === 'review-login')).toMatchObject({
      status: 'fail',
      label: 'Reviewer login',
      detail: expect.stringContaining('no OPENAI_API_KEY'),
    });
    expect(results.map(({ id }) => id)).toContain('review-codex');
  });

  it("adds no reviewer checks when the reviewer is the run's own agent", async () => {
    const results = await runDoctor({ deps: deps(), facts: facts() });

    expect(results.map(({ id }) => id)).not.toContain('review-login');
  });

  it('warns about no reviewer checks when review is off', async () => {
    const results = await runDoctor({
      deps: deps({
        loadMachineConfig: async () => ({ defaults: { reviewAgent: 'codex', review: false } }),
      }),
      facts: facts(),
    });

    expect(results.map(({ id }) => id)).not.toContain('review-login');
  });

  it('warns when the check slots times the workers exceed the cores', async () => {
    const results = await runDoctor({
      deps: deps({ loadMachineConfig: async () => ({ defaults: {}, checkWorkers: 100 }) }),
      facts: facts(),
    });

    expect(results.find(({ id }) => id === 'load')?.status).toBe('warn');
  });

  it('checks every state folder a run writes to, the control folder too', async () => {
    const ensureWritableDir = vi.fn<DoctorDeps['ensureWritableDir']>(async () => {});

    const results = await runDoctor({ deps: deps({ ensureWritableDir }), facts: facts() });

    expect(ensureWritableDir.mock.calls.map(([dir]) => dir)).toEqual([
      '/home/me/.local/state/sandwright/logs',
      '/home/me/.local/state/sandwright/runs',
      '/home/me/.local/state/sandwright/control',
    ]);
    expect(results.find(({ id }) => id === 'state-dirs')?.detail).toContain(
      '~/.local/state/sandwright/control',
    );
  });

  it('warns about leftover worktrees after the project checks', async () => {
    const results = await runDoctor({
      deps: deps({ countLeftoverWorktrees: async () => 2 }),
      facts: facts(),
    });

    expect(results.map(({ id }) => id).slice(9, 14)).toEqual([
      'project-config',
      'copy-paths',
      'checks',
      'briefs',
      'leftover-worktrees',
    ]);
  });

  it('checks lingering only on a headless host', async () => {
    const desktop = await runDoctor({ deps: deps(), facts: facts() });
    const server = await runDoctor({ deps: deps(), facts: facts({ headless: true }) });

    expect(desktop.map(({ id }) => id)).not.toContain('linger');
    expect(server.map(({ id }) => id)).toContain('linger');
  });

  it('skips the project checks outside a repo', async () => {
    const results = await runDoctor({ deps: deps(), facts: facts({ repo: null }) });

    expect(results.map(({ id }) => id)).not.toContain('project');
    expect(results.map(({ id }) => id)).not.toContain('leftover-worktrees');
    expect(results.map(({ id }) => id)).not.toContain('labels');
  });

  it("honors the machine config's sandbox choice", async () => {
    const results = await runDoctor({
      deps: deps({ loadMachineConfig: async () => ({ defaults: { sandbox: 'seatbelt' } }) }),
      facts: facts({ platform: 'linux' }),
    });

    expect(results.find(({ id }) => id === 'sandbox')).toMatchObject({
      status: 'fail',
      detail: 'seatbelt runs only on macOS, and this is linux',
    });
  });

  it('fails a check that hangs, and only warns for an optional one', async () => {
    vi.useFakeTimers();
    const hang: DoctorExec = ({ bin }) =>
      bin === 'claude' || bin === 'gh' ? new Promise(() => {}) : Promise.resolve(passed);
    const running = runDoctor({ deps: deps({ exec: hang }), facts: facts() });

    await vi.advanceTimersByTimeAsync(15_000);
    const results = await running;

    expect(results.find(({ id }) => id === 'claude')).toMatchObject({
      status: 'fail',
      detail: "the check didn't finish: no answer within 15s",
    });
    expect(results.find(({ id }) => id === 'gh')).toMatchObject({ status: 'warn' });
  });
});
