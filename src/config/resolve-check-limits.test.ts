import { resolveCheckLimits, workerEnv } from './resolve-check-limits.ts';

describe('resolveCheckLimits', () => {
  it('defaults to one check, the cores as the load cap, and all cores for it', () => {
    expect(resolveCheckLimits({ machine: { defaults: {} }, cores: 8 })).toEqual({
      maxChecks: 1,
      maxLoad: 8,
      checkWorkers: 8,
    });
  });

  it('splits the cores between the checks that run at once', () => {
    expect(resolveCheckLimits({ machine: { defaults: {}, maxChecks: 3 }, cores: 8 })).toEqual({
      maxChecks: 3,
      maxLoad: 8,
      checkWorkers: 2,
    });
  });

  it('never gives a check less than one worker', () => {
    expect(resolveCheckLimits({ machine: { defaults: {}, maxChecks: 4 }, cores: 2 })).toMatchObject(
      { checkWorkers: 1 },
    );
  });

  it('takes the config over the defaults', () => {
    expect(
      resolveCheckLimits({
        machine: { defaults: {}, maxChecks: 2, maxLoad: 3.5, checkWorkers: 6 },
        cores: 8,
      }),
    ).toEqual({ maxChecks: 2, maxLoad: 3.5, checkWorkers: 6 });
  });
});

describe('workerEnv', () => {
  it('caps the workers of the common test runners', () => {
    expect(workerEnv(3)).toEqual({ VITEST_MAX_WORKERS: '3', JEST_WORKERS: '3' });
  });
});
