import { exitCodeOf } from './exit-code.ts';

describe('exitCodeOf', () => {
  it('keeps a normal exit code', () => {
    expect(exitCodeOf({ code: 3, signal: null })).toBe(3);
  });

  it('reports 128 plus the signal for a killed command', () => {
    expect(exitCodeOf({ code: null, signal: 'SIGKILL' })).toBe(137);
    expect(exitCodeOf({ code: null, signal: 'SIGTERM' })).toBe(143);
  });

  it('never reports success for a command with no code and no known signal', () => {
    expect(exitCodeOf({ code: null, signal: null })).toBe(1);
  });
});
