import { resolveCheckLimits, workerEnv } from './resolve-check-limits.ts';

const size = (cpus: number, gib: number) => ({ cpus, memoryMb: gib * 1024 });

describe('resolveCheckLimits', () => {
  it('derives two agents and the load cap of the host for a VM of 4 CPUs and 6 GiB', () => {
    expect(
      resolveCheckLimits({ machine: { defaults: {} }, hostCpus: 8, size: size(4, 6) }),
    ).toEqual({
      maxAgents: 2,
      maxChecks: 1,
      maxLoad: 8,
      checkWorkers: 4,
    });
  });

  it('derives the agents from the memory when it is the scarcer one', () => {
    expect(
      resolveCheckLimits({ machine: { defaults: {} }, hostCpus: 8, size: size(8, 16) }),
    ).toMatchObject({
      maxAgents: 5,
      maxLoad: 8,
      checkWorkers: 8,
    });
  });

  it('derives the agents from the cores when they are the scarcer one', () => {
    expect(
      resolveCheckLimits({ machine: { defaults: {} }, hostCpus: 8, size: size(2, 64) }),
    ).toMatchObject({
      maxAgents: 2,
    });
  });

  it('always allows one agent', () => {
    expect(
      resolveCheckLimits({ machine: { defaults: {} }, hostCpus: 8, size: size(1, 1) }),
    ).toMatchObject({
      maxAgents: 1,
    });
  });

  it('splits the cores between the checks that run at once', () => {
    expect(
      resolveCheckLimits({
        machine: { defaults: {}, maxChecks: 3 },
        hostCpus: 8,
        size: size(8, 16),
      }),
    ).toMatchObject({ maxChecks: 3, checkWorkers: 2 });
  });

  it('never gives a check less than one worker', () => {
    expect(
      resolveCheckLimits({
        machine: { defaults: {}, maxChecks: 4 },
        hostCpus: 8,
        size: size(2, 16),
      }),
    ).toMatchObject({ checkWorkers: 1 });
  });

  it('takes the config over what the size derives', () => {
    expect(
      resolveCheckLimits({
        machine: { defaults: {}, maxAgents: 6, maxChecks: 2, maxLoad: 3.5, checkWorkers: 6 },
        hostCpus: 8,
        size: size(4, 6),
      }),
    ).toEqual({ maxAgents: 6, maxChecks: 2, maxLoad: 3.5, checkWorkers: 6 });
  });
});

describe('workerEnv', () => {
  it('caps the workers of the common test runners', () => {
    expect(workerEnv(3)).toEqual({ VITEST_MAX_WORKERS: '3', JEST_WORKERS: '3' });
  });
});
