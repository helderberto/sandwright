import { vmLaunch } from './vm-launch.ts';

const base = { boxId: 'b', runId: 'r', dir: '/d', args: ['--x'], env: { A: '1' }, uid: 501 };

describe('vmLaunch', () => {
  it('runs bwrap as is when no limit is set', () => {
    expect(vmLaunch({ ...base, limits: {} })).toEqual({
      argv: ['/usr/bin/bwrap', '--x'],
      env: { A: '1' },
      oomMarker: null,
    });
  });

  it('wraps bwrap in a scope with the limits, and gives systemd-run the user bus dir', () => {
    const launch = vmLaunch({ ...base, limits: { cpuQuota: 200, memoryMb: 512 } });
    expect(launch.argv.slice(0, 4)).toEqual([
      '/usr/bin/systemd-run',
      '--user',
      '--scope',
      '--quiet',
    ]);
    expect(launch.argv).toContain('--unit=sandwright-b-r');
    expect(launch.argv).toContain('CPUQuota=200%');
    expect(launch.argv).toContain('MemoryMax=512M');
    expect(launch.argv).toContain('/usr/bin/bwrap');
    expect(launch.env).toEqual({ A: '1', XDG_RUNTIME_DIR: '/run/user/501' });
    expect(launch.oomMarker).toBe('/d/oom-r');
  });
});
