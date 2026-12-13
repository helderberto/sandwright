import { agentSlots, checkGates } from './check-gates.ts';

describe('checkGates', () => {
  it('takes turns for checks and caps the load from the machine config', () => {
    const read = () => 3;

    expect(
      checkGates({
        machine: { defaults: {}, maxChecks: 2, maxLoad: 5 },
        size: { cpus: 8, memoryMb: 16_384 },
        read,
      }),
    ).toEqual({
      checkSlots: { dir: expect.stringContaining('check-slots'), max: 2 },
      load: { maxLoad: 5, read },
    });
  });

  it('lets one run check at a time, up to the cores of load, by default', () => {
    expect(
      checkGates({
        machine: { defaults: {} },
        size: { cpus: 8, memoryMb: 16_384 },
        hostCpus: 8,
        read: () => 0,
      }),
    ).toMatchObject({
      checkSlots: { max: 1 },
      load: { maxLoad: 8 },
    });
  });
});

describe('checkGates in a VM smaller than the host', () => {
  it('caps the load at the host CPUs, which the load average counts', () => {
    const size = { cpus: 4, memoryMb: 6144 };

    expect(
      checkGates({ machine: { defaults: {} }, size, hostCpus: 8, read: () => 0 }),
    ).toMatchObject({ load: { maxLoad: 8 } });
  });
});

describe('agentSlots', () => {
  it('caps the agents at what the size holds, unless the machine config says', () => {
    const size = { cpus: 4, memoryMb: 6144 };

    expect(agentSlots({ machine: { defaults: {} }, size })).toEqual({
      dir: expect.stringContaining('slots'),
      max: 2,
    });
    expect(agentSlots({ machine: { defaults: {}, maxAgents: 3 }, size })).toMatchObject({ max: 3 });
  });
});
