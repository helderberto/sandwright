import { checkLoad } from './check-load.ts';

describe('checkLoad', () => {
  it('passes when no agent cap is set', () => {
    expect(checkLoad({ config: { defaults: {} }, cores: 8 })).toMatchObject({
      id: 'load',
      status: 'ok',
    });
  });

  it('passes when the agents times the workers fit the cores', () => {
    expect(
      checkLoad({ config: { defaults: {}, maxAgents: 2, checkWorkers: 4 }, cores: 8 }),
    ).toMatchObject({ status: 'ok', detail: '2 agents × 4 workers fit 8 cores' });
  });

  it('warns when the agents times the workers exceed the cores', () => {
    expect(
      checkLoad({ config: { defaults: {}, maxAgents: 4, checkWorkers: 4 }, cores: 8 }),
    ).toMatchObject({
      status: 'warn',
      detail: '4 agents × 4 workers is 16, over the 8 cores',
      fix: 'lower maxAgents or checkWorkers in ~/.config/sandwright/config.json',
    });
  });

  it('passes without a machine config', () => {
    expect(checkLoad({ config: null, cores: 8 })).toMatchObject({ status: 'ok' });
  });
});
