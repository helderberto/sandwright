import { hasLimits, OOM_WATCH_SCRIPT, scopeCommand, scopeEnv, scopeUnit } from './scope-args.ts';

describe('scopeUnit', () => {
  it('names the unit after the box and the command', () => {
    expect(scopeUnit({ boxId: 'ab12', runId: 'cd34' })).toBe('sandwright-ab12-cd34');
  });
});

describe('OOM_WATCH_SCRIPT', () => {
  it('survives the SIGTERM systemd sends the scope after an OOM kill', () => {
    expect(OOM_WATCH_SCRIPT).toMatch(/^trap : TERM; /);
  });
});

describe('hasLimits', () => {
  it('is false for no limits and true for either one', () => {
    expect(hasLimits({})).toBe(false);
    expect(hasLimits({ cpuQuota: 100 })).toBe(true);
    expect(hasLimits({ memoryMb: 512 })).toBe(true);
  });
});

describe('scopeCommand', () => {
  it('wraps the launcher in a user scope with both limits', () => {
    const wrapped = scopeCommand({
      unit: 'sandwright-ab12-cd34',
      limits: { cpuQuota: 200, memoryMb: 4096 },
      bin: '/usr/bin/bwrap',
      args: ['--unshare-all', 'true'],
      oomMarker: '/box/oom-1',
    });

    expect(wrapped).toEqual([
      '--user',
      '--scope',
      '--quiet',
      '--unit=sandwright-ab12-cd34',
      '-p',
      'CPUQuota=200%',
      '-p',
      'MemoryMax=4096M',
      '-p',
      'MemorySwapMax=0',
      '--',
      '/usr/bin/env',
      '-u',
      'XDG_RUNTIME_DIR',
      '-u',
      'DBUS_SESSION_BUS_ADDRESS',
      '/bin/sh',
      '-c',
      OOM_WATCH_SCRIPT,
      'sandwright-scope',
      '/box/oom-1',
      '/usr/bin/bwrap',
      '--unshare-all',
      'true',
    ]);
  });

  it('sets only the limit given', () => {
    const wrapped = scopeCommand({
      unit: 'u',
      limits: { cpuQuota: 50 },
      bin: 'b',
      args: [],
      oomMarker: 'm',
    });

    expect(wrapped).toContain('CPUQuota=50%');
    expect(wrapped.join(' ')).not.toContain('MemoryMax');
  });
});

describe('scopeEnv', () => {
  it('adds the user manager bus to the sandbox env', () => {
    expect(
      scopeEnv({ env: { A: '1' }, host: { XDG_RUNTIME_DIR: '/run/user/1000' }, uid: 1000 }),
    ).toEqual({ A: '1', XDG_RUNTIME_DIR: '/run/user/1000' });
  });

  it('falls back to the standard runtime dir and passes the bus address', () => {
    expect(
      scopeEnv({ env: {}, host: { DBUS_SESSION_BUS_ADDRESS: 'unix:path=/x' }, uid: 7 }),
    ).toEqual({ XDG_RUNTIME_DIR: '/run/user/7', DBUS_SESSION_BUS_ADDRESS: 'unix:path=/x' });
  });
});
