import { withReason } from './scope-result.ts';

const killed = { exitCode: 137, stdout: 'out', stderr: 'err\n' };

describe('withReason', () => {
  it('turns an OOM-killed run into the memory reason, naming the limit', () => {
    const result = withReason({ result: killed, oomKilled: true, memoryMb: 4096 });

    expect(result.reason).toBe('memory');
    expect(result.exitCode).toBe(137);
    expect(result.stderr).toBe('err\nsandwright: killed for passing its memory limit, 4096M\n');
  });

  it('leaves a run that no OOM killer touched alone', () => {
    expect(withReason({ result: killed, oomKilled: false, memoryMb: 4096 })).toBe(killed);
  });
});
