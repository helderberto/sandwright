import { COMMAND } from './index.ts';

describe('COMMAND', () => {
  it('names the CLI commands', () => {
    expect(COMMAND).toEqual({
      run: 'run',
      init: 'init',
      dashboard: 'dashboard',
      doctor: 'doctor',
      clean: 'clean',
      mcp: 'mcp',
    });
  });
});
