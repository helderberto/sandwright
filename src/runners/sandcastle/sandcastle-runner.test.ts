import { SANDBOX_PROVIDERS, toSandcastleOptions } from './sandcastle-runner.js';

const job = {
  name: 'a',
  repo: '/w/repo',
  brief: '/w/briefs/a.md',
  branch: 'sandwright/a-s1',
  model: 'claude-opus-5-5',
  maxIterations: 4,
  logPath: '/logs/a-s1.log',
  skillsDir: '/home/me/workspace/agent-skills',
  claudeHome: '/home/me/.cache/sandwright/claude-home',
  setup: ['npm ci'],
  sandbox: 'seatbelt',
} as const;

const options = toSandcastleOptions(job);

describe('toSandcastleOptions', () => {
  it("runs the brief on its own branch, after the project's setup commands", () => {
    expect(options.run).toEqual({
      cwd: '/w/repo',
      promptFile: '/w/briefs/a.md',
      maxIterations: 4,
      name: 'a',
      branchStrategy: { type: 'branch', branch: 'sandwright/a-s1' },
      logging: { type: 'file', path: '/logs/a-s1.log' },
      hooks: {
        sandbox: {
          onSandboxReady: [
            { command: `cp -R '${job.claudeHome}/.' "$HOME/"` },
            { command: 'npm ci', timeoutMs: 10 * 60 * 1000 },
          ],
        },
      },
    });
  });

  it('runs several setup commands in order, as one hook, since hooks run in parallel', () => {
    const hooks = toSandcastleOptions({ ...job, setup: ['npm ci', 'npm run build'] }).run.hooks
      .sandbox.onSandboxReady;

    expect(hooks).toEqual([
      { command: `cp -R '${job.claudeHome}/.' "$HOME/"` },
      { command: 'npm ci && npm run build', timeoutMs: 10 * 60 * 1000 },
    ]);
  });

  it('adds no setup hook when the project has none', () => {
    const hooks = toSandcastleOptions({ ...job, setup: [] }).run.hooks.sandbox.onSandboxReady;

    expect(hooks).toEqual([{ command: `cp -R '${job.claudeHome}/.' "$HOME/"` }]);
  });

  it('loads the skills as a plugin and denies pushing', () => {
    expect(options.agent).toEqual({
      extraArgs: ['--plugin-dir', job.skillsDir],
      config: { permissions: { deny: ['Bash(git push:*)'] } },
    });
  });

  it('mounts the skills and the staged Claude home read-only', () => {
    expect(options.mounts).toEqual([
      { hostPath: job.skillsDir, sandboxPath: job.skillsDir, readonly: true },
      { hostPath: job.claudeHome, sandboxPath: job.claudeHome, readonly: true },
    ]);
  });

  it('has a Sandcastle provider for every sandbox sandwright accepts', () => {
    expect(Object.keys(SANDBOX_PROVIDERS)).toEqual(['seatbelt', 'bwrap']);
  });
});
