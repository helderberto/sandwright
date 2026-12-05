import { startLockFromEnv, startLockPath } from './start-lock.ts';

const dir = '/home/me/.local/state/sandwright/control';

describe('startLockPath', () => {
  it("names a run's start lock in the control folder", () => {
    expect(startLockPath({ dir, runId: 'sandwright-fix-login-20261205-0930' })).toBe(
      `${dir}/sandwright-fix-login-20261205-0930.starting`,
    );
  });

  it('refuses an id that could leave the folder', () => {
    expect(() => startLockPath({ dir, runId: '../x' })).toThrow('Invalid run id: ../x');
  });
});

describe('startLockFromEnv', () => {
  it('reads the lock the starting action handed over', () => {
    const lock = `${dir}/sandwright-fix-login-20261205-0930.starting`;

    expect(startLockFromEnv({ env: { SANDWRIGHT_START_LOCK: lock }, dir })).toBe(lock);
  });

  it('is null when no action started this run', () => {
    expect(startLockFromEnv({ env: {}, dir })).toBeNull();
  });

  it.each([
    ['outside the control folder', '/home/me/.ssh/id_ed25519.starting'],
    ['in a folder below it', `${dir}/sub/x.starting`],
    ['without the lock extension', `${dir}/sandwright-fix-login-20261205-0930.json`],
  ])('ignores a path %s, so it never deletes another file', (_, lock) => {
    expect(startLockFromEnv({ env: { SANDWRIGHT_START_LOCK: lock }, dir })).toBeNull();
  });
});
