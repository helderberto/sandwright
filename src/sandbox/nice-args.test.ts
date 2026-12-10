import { niceArgs } from './nice-args.ts';

describe('niceArgs', () => {
  it('lowers the priority of the launcher when a CPU quota is set', () => {
    expect(
      niceArgs({ limits: { cpuQuota: 100 }, bin: '/usr/bin/sandbox-exec', args: ['-p', 'x'] }),
    ).toEqual({ bin: '/usr/bin/nice', args: ['-n', '10', '/usr/bin/sandbox-exec', '-p', 'x'] });
  });

  it('leaves the launcher alone with no CPU quota, even with a memory limit', () => {
    expect(niceArgs({ limits: { memoryMb: 512 }, bin: 'b', args: ['a'] })).toEqual({
      bin: 'b',
      args: ['a'],
    });
  });
});
