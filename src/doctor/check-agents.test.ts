import { checkAgents } from './check-agents.ts';

const vm = { cpus: 4, memoryMb: 6144 };

describe('checkAgents', () => {
  it('passes with the agents derived from the size', () => {
    expect(checkAgents({ config: { defaults: {} }, size: vm, hostCpus: 8 })).toMatchObject({
      id: 'agents',
      status: 'ok',
      detail: '2 agents × 3072M fit 6144M of memory',
    });
  });

  it('passes when maxAgents fits the memory', () => {
    expect(
      checkAgents({ config: { defaults: {}, maxAgents: 2 }, size: vm, hostCpus: 8 }),
    ).toMatchObject({
      status: 'ok',
    });
  });

  it('warns when maxAgents does not fit the memory', () => {
    expect(
      checkAgents({ config: { defaults: {}, maxAgents: 3 }, size: vm, hostCpus: 8 }),
    ).toMatchObject({
      status: 'warn',
      detail: '3 agents × 3072M is 9216M, over the 6144M of memory',
      fix: 'lower maxAgents in ~/.config/sandwright/config.json, or leave it out to fit the memory',
    });
  });

  it('passes without a machine config', () => {
    expect(checkAgents({ config: null, size: vm, hostCpus: 8 })).toMatchObject({ status: 'ok' });
  });
});
