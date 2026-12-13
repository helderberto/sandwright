import { checkLoad } from './check-load.ts';

describe('checkLoad', () => {
  it('passes with the default check slot', () => {
    expect(
      checkLoad({ config: { defaults: {} }, size: { cpus: 8, memoryMb: 16_384 }, hostCpus: 8 }),
    ).toMatchObject({
      id: 'load',
      status: 'ok',
      detail: '1 check × 8 workers fit 8 cores',
    });
  });

  it('passes when the check slots times the workers fit the cores', () => {
    expect(
      checkLoad({
        config: { defaults: {}, maxChecks: 2, checkWorkers: 4 },
        size: { cpus: 8, memoryMb: 16_384 },
        hostCpus: 8,
      }),
    ).toMatchObject({ status: 'ok', detail: '2 checks × 4 workers fit 8 cores' });
  });

  it('ignores maxAgents: queued agents run no checks', () => {
    expect(
      checkLoad({
        config: { defaults: {}, maxAgents: 3, maxChecks: 1, checkWorkers: 8 },
        size: { cpus: 8, memoryMb: 16_384 },
        hostCpus: 8,
      }),
    ).toMatchObject({ status: 'ok' });
  });

  it('warns when the check slots times the workers exceed the cores', () => {
    expect(
      checkLoad({
        config: { defaults: {}, maxAgents: 3, maxChecks: 3, checkWorkers: 8 },
        size: { cpus: 8, memoryMb: 16_384 },
        hostCpus: 8,
      }),
    ).toMatchObject({
      status: 'warn',
      detail: '3 checks × 8 workers is 24, over the 8 cores',
      fix: 'lower maxChecks or checkWorkers in ~/.config/sandwright/config.json',
    });
  });

  it('passes without a machine config', () => {
    expect(
      checkLoad({ config: null, size: { cpus: 8, memoryMb: 16_384 }, hostCpus: 8 }),
    ).toMatchObject({
      status: 'ok',
    });
  });
});
