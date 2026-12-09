import { withReason } from './scope-result.ts';

const killed = { exitCode: 137, stdout: 'out', stderr: 'err\n' };

describe('withReason', () => {
  it('turns an oom-kill scope into the memory reason, naming the limit', () => {
    const result = withReason({ result: killed, scope: 'oom-kill', memoryMb: 4096 });

    expect(result.reason).toBe('memory');
    expect(result.exitCode).toBe(137);
    expect(result.stderr).toBe('err\nsandwright: killed for passing its memory limit, 4096M\n');
  });

  it.each(['success', 'exit-code', 'signal', ''])('leaves a %s scope alone', (scope) => {
    expect(withReason({ result: killed, scope, memoryMb: 4096 })).toBe(killed);
  });
});
