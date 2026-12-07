import { COMMAND, USAGE } from './index.ts';

describe('COMMAND', () => {
  it('names the CLI commands', () => {
    expect(COMMAND).toEqual({
      run: 'run',
      init: 'init',
      dashboard: 'dashboard',
      doctor: 'doctor',
      clean: 'clean',
      mcp: 'mcp',
      runs: 'runs',
      status: 'status',
      stop: 'stop',
      retry: 'retry',
      continue: 'continue',
      discard: 'discard',
      resolve: 'resolve',
      unresolve: 'unresolve',
      triage: 'triage',
    });
  });
});

describe('USAGE', () => {
  it('lists every state folder sandwright writes to', () => {
    expect(USAGE).toContain('~/.local/state/sandwright/logs/');
    expect(USAGE).toContain('~/.local/state/sandwright/runs/');
    expect(USAGE).toContain('~/.local/state/sandwright/control/');
  });

  it('documents adopting open pull requests', () => {
    expect(USAGE).toContain('sandwright run --pr <n...>');
    expect(USAGE).toContain('--adopt-any');
  });
});
