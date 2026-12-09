import { guardHooks } from '#/guards';
import { SESSION_HOOK_DIR } from '#/session-hook';
import { STOP_HOOK_DIR } from '#/stop-hook';
import {
  providerOf,
  SANDBOX_PROVIDERS,
  sandboxEnv,
  toSandcastleOptions,
} from './sandcastle-options.ts';

const THIRTY_MINUTES_IN_SECONDS = 30 * 60;
const TEN_MINUTES_IN_MS = 10 * 60 * 1000;

const job = {
  name: 'a',
  repo: '/w/repo',
  brief: '/w/briefs/a.md',
  branch: 'sandwright/a-s1',
  agent: 'claude-code',
  model: 'claude-opus-5-5',
  maxIterations: 4,
  logPath: '/logs/a-s1.log',
  skillsDir: '/home/me/agent-skills',
  claudeHome: '/home/me/.cache/sandwright/claude-home',
  toolchainMounts: ['/home/me/.asdf'],
  setup: ['npm ci'],
  checks: [],
  copyToWorktree: ['node_modules'],
  env: { pnpm_config_verify_deps_before_run: 'false' },
  sandbox: 'seatbelt',
  promptArgs: { ISSUE_NUMBER: '670' },
  issue: { number: 670, title: 'Businesses sort in the API' },
  pull: null,
  review: false,
  reviewModel: 'claude-opus-5-5',
  failFirst: null,
} as const;

const options = toSandcastleOptions(job);

const loginHome = `${job.claudeHome}-login-sandwright-a-s1`;
const loginHook = { command: `cp -R '${loginHome}/.' "$HOME/"` };

describe('toSandcastleOptions', () => {
  it("runs the brief on its own branch, after the project's setup commands", () => {
    expect(options.run).toEqual({
      cwd: '/w/repo',
      promptFile: '/w/briefs/a.md',
      promptArgs: { ISSUE_NUMBER: '670' },
      copyToWorktree: ['node_modules'],
      maxIterations: 4,
      name: 'a',
      branchStrategy: { type: 'branch', branch: 'sandwright/a-s1' },
      logging: { type: 'file', path: '/logs/a-s1.log' },
      idleTimeoutSeconds: THIRTY_MINUTES_IN_SECONDS,
      timeouts: { copyToWorktreeMs: TEN_MINUTES_IN_MS },
      hooks: {
        sandbox: {
          onSandboxReady: [
            { command: `cp -R '${job.claudeHome}/.' "$HOME/"` },
            loginHook,
            { command: 'npm ci', timeoutMs: TEN_MINUTES_IN_MS },
          ],
        },
      },
    });
  });

  it('waits through long silent test runs, and long copies of node_modules', () => {
    expect(options.run.idleTimeoutSeconds).toBe(THIRTY_MINUTES_IN_SECONDS);
    expect(options.run.timeouts.copyToWorktreeMs).toBe(TEN_MINUTES_IN_MS);
  });

  it('runs several setup commands in order, as one hook, since hooks run in parallel', () => {
    const hooks = toSandcastleOptions({ ...job, setup: ['npm ci', 'npm run build'], checks: [] })
      .run.hooks.sandbox.onSandboxReady;

    expect(hooks).toEqual([
      { command: `cp -R '${job.claudeHome}/.' "$HOME/"` },
      loginHook,
      { command: 'npm ci && npm run build', timeoutMs: TEN_MINUTES_IN_MS },
    ]);
  });

  it('adds no setup hook when the project has none', () => {
    const hooks = toSandcastleOptions({ ...job, setup: [], checks: [] }).run.hooks.sandbox
      .onSandboxReady;

    expect(hooks).toEqual([{ command: `cp -R '${job.claudeHome}/.' "$HOME/"` }, loginHook]);
  });

  it('loads the skills as a plugin, denies pushing and guards risky tools', () => {
    expect(options.agent).toEqual({
      extraArgs: ['--plugin-dir', job.skillsDir],
      config: { permissions: { deny: ['Bash(git push:*)'] }, hooks: guardHooks(job.claudeHome) },
    });
  });

  it('passes a PostToolUse hook that lints each edited file, when a check lints', () => {
    const config = toSandcastleOptions({ ...job, checks: ['npm run lint'] }).agent.config;

    expect(config.hooks).toEqual({
      ...guardHooks(job.claudeHome),
      PostToolUse: [expect.objectContaining({ matcher: 'Edit|Write|MultiEdit' })],
    });
    expect(config.permissions).toEqual({ deny: ['Bash(git push:*)'] });
  });

  it("turns Claude Code's own compaction off with a context limit, so a handoff comes first", () => {
    const config = toSandcastleOptions({ ...job, contextLimit: { percent: 70 } }).agent.config;

    expect(config).toMatchObject({ autoCompactEnabled: false });
    expect(options.agent.config).not.toHaveProperty('autoCompactEnabled');
  });

  it('mounts the skills, the staged Claude home, the toolchain and the session hook read-only', () => {
    expect(options.mounts).toEqual([
      { hostPath: job.skillsDir, sandboxPath: job.skillsDir, readonly: true },
      { hostPath: job.claudeHome, sandboxPath: job.claudeHome, readonly: true },
      { hostPath: loginHome, sandboxPath: loginHome, readonly: true },
      { hostPath: '/home/me/.asdf', sandboxPath: '/home/me/.asdf', readonly: true },
      { hostPath: SESSION_HOOK_DIR, sandboxPath: SESSION_HOOK_DIR, readonly: true },
    ]);
  });

  it('mounts the stop hook read-only when the run has checks', () => {
    const checked = toSandcastleOptions({ ...job, checks: ['npm test'] });

    expect(checked.mounts).toContainEqual({
      hostPath: STOP_HOOK_DIR,
      sandboxPath: STOP_HOOK_DIR,
      readonly: true,
    });
    expect(options.mounts.map(({ hostPath }) => hostPath)).not.toContain(STOP_HOOK_DIR);
  });

  it('runs without skills when no skills folder is set', () => {
    const bare = toSandcastleOptions({ ...job, skillsDir: null });

    expect(bare.agent.extraArgs).toEqual([]);
    expect(bare.mounts.map(({ hostPath }) => hostPath)).toEqual([
      job.claudeHome,
      loginHome,
      '/home/me/.asdf',
      SESSION_HOOK_DIR,
    ]);
  });

  it("gives the sandbox the project's env, with the machine's secrets taking precedence", () => {
    expect(sandboxEnv({ job, secrets: { CLAUDE_CODE_OAUTH_TOKEN: 't' }, blanked: [] })).toEqual({
      pnpm_config_verify_deps_before_run: 'false',
      CLAUDE_CODE_OAUTH_TOKEN: 't',
      SANDWRIGHT_SANDBOX: '1',
    });
    expect(
      sandboxEnv({
        job: { ...job, env: { GH_TOKEN: 'project' } },
        secrets: { GH_TOKEN: 'machine' },
        blanked: [],
      }),
    ).toEqual({ GH_TOKEN: 'machine', SANDWRIGHT_SANDBOX: '1' });
  });

  it("blanks what Sandcastle would load from the repo's .sandcastle/.env or the host", () => {
    const env = sandboxEnv({
      job: { ...job, env: {} },
      secrets: { CLAUDE_CODE_OAUTH_TOKEN: 't' },
      blanked: ['GH_TOKEN', 'AWS_SECRET_ACCESS_KEY', 'CLAUDE_CODE_OAUTH_TOKEN'],
    });

    expect(env).toEqual({
      GH_TOKEN: '',
      AWS_SECRET_ACCESS_KEY: '',
      CLAUDE_CODE_OAUTH_TOKEN: 't',
      SANDWRIGHT_SANDBOX: '1',
    });
  });

  it('marks the sandbox, and neither the project nor the machine can unset the mark', () => {
    const env = sandboxEnv({
      job: { ...job, env: { SANDWRIGHT_SANDBOX: '0' } },
      secrets: { SANDWRIGHT_SANDBOX: '' },
      blanked: ['SANDWRIGHT_SANDBOX'],
    });

    expect(env.SANDWRIGHT_SANDBOX).toBe('1');
  });

  it('has a Sandcastle provider for every sandbox sandwright accepts', () => {
    expect(Object.keys(SANDBOX_PROVIDERS)).toEqual(['seatbelt', 'bwrap']);
  });

  it('gives the sandwright sandbox no Sandcastle provider', () => {
    expect(() => providerOf('sandwright')).toThrow('not a Sandcastle provider');
    expect(providerOf('bwrap')).toBe(SANDBOX_PROVIDERS.bwrap);
  });

  it('stages the login files for every agent, but no Claude home and no skills for another', () => {
    const other = toSandcastleOptions({ ...job, agent: 'codex' });

    expect(other.run.hooks.sandbox.onSandboxReady).toEqual([
      loginHook,
      { command: 'npm ci', timeoutMs: TEN_MINUTES_IN_MS },
    ]);
    expect(other.mounts.map(({ hostPath }) => hostPath)).toEqual([
      loginHome,
      '/home/me/.asdf',
      SESSION_HOOK_DIR,
    ]);
    expect(other.agent).toEqual({ extraArgs: [], config: {} });
  });
});
