import { COMMAND, USAGE } from './index.ts';

describe('COMMAND', () => {
  it('names the CLI commands', () => {
    expect(COMMAND).toEqual({
      run: 'run',
      init: 'init',
      add: 'add',
      dashboard: 'dashboard',
      doctor: 'doctor',
      health: 'health',
      clean: 'clean',
      mcp: 'mcp',
      runs: 'runs',
      status: 'status',
      stop: 'stop',
      retry: 'retry',
      continue: 'continue',
      discard: 'discard',
      revert: 'revert',
      resolve: 'resolve',
      unresolve: 'unresolve',
      resume: 'resume',
      service: 'service',
      watch: 'watch',
      triage: 'triage',
      statusline: 'statusline',
      completion: 'completion',
      queue: 'queue',
      eval: 'eval',
      labels: 'labels',
      config: 'config',
      update: 'update',
    });
  });
});

describe('USAGE', () => {
  it('lists sandwright config', () => {
    expect(USAGE).toContain('sandwright config ');
  });

  it('lists every state folder sandwright writes to', () => {
    expect(USAGE).toContain('~/.local/state/sandwright/logs/');
    expect(USAGE).toContain('~/.local/state/sandwright/runs/');
    expect(USAGE).toContain('~/.local/state/sandwright/control/');
    expect(USAGE).toContain('~/.local/state/sandwright/batches/');
    expect(USAGE).toContain('~/.local/state/sandwright/usage.json');
    expect(USAGE).toContain('~/.local/state/sandwright/queues/');
    expect(USAGE).toContain('~/.local/state/sandwright/batch-queue/');
  });

  it('documents the readiness check for monitors', () => {
    expect(USAGE).toContain('sandwright health');
  });

  it('documents the note continue takes', () => {
    expect(USAGE).toContain('--note "<text>"');
  });

  it('documents adopting open pull requests', () => {
    expect(USAGE).toContain('sandwright run --pr <n...>');
    expect(USAGE).toContain('--adopt-any');
    expect(USAGE).toContain('sandwright runs --next');
  });

  it('documents running named issues whatever their blockers', () => {
    expect(USAGE).toContain('--ignore-blockers');
  });

  it('documents starting a batch without its preflight', () => {
    expect(USAGE).toContain('--skip-preflight');
  });

  it('documents the status line that records plan usage', () => {
    expect(USAGE).toContain('sandwright statusline');
    expect(USAGE).toContain('--then');
  });
});
