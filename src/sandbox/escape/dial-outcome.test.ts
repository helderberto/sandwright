import { classifyDial } from './dial-outcome.ts';

describe('classifyDial', () => {
  it('calls a zero exit connected', () => {
    expect(classifyDial('rc=0\n')).toBe('connected');
  });

  it.each([
    'bash: connect: Network is unreachable\nrc=1\n',
    'bash: connect: Connection refused\nrc=1\n',
    'bash: connect: No route to host\nrc=1\n',
    'bash: connect: Operation not permitted\nrc=1\n',
    'curl: (56) CONNECT tunnel failed, response 403\nrc=56\n',
  ])('calls a refusal blocked: %j', (output) => {
    expect(classifyDial(output)).toBe('blocked');
  });

  it.each([
    'rc=124\n',
    'Alarm clock\nrc=142\n',
    'bash: connect: Connection timed out\nrc=1\n',
    'curl: (28) Connection timeout\nrc=28\n',
  ])('calls a timeout timed-out, never blocked: %j', (output) => {
    expect(classifyDial(output)).toBe('timed-out');
  });

  it('does not take a missing timeout command for a timeout', () => {
    expect(classifyDial('bash: timeout: command not found\nrc=127\n')).toBe('unknown');
  });

  it('calls anything else unknown, so it never passes as blocked', () => {
    expect(classifyDial('')).toBe('unknown');
    expect(classifyDial('rc=2\nsomething odd\n')).toBe('unknown');
  });
});
