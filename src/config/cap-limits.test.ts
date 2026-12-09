import { capLimits } from './cap-limits.ts';

describe('capLimits', () => {
  it('keeps a project limit below the machine ceiling', () => {
    const result = capLimits({
      machine: { cpuQuota: 400, memoryMb: 4096 },
      project: { cpuQuota: 50, memoryMb: 512 },
    });
    expect(result).toEqual({ limits: { cpuQuota: 50, memoryMb: 512 }, notes: [] });
  });

  it('caps a project limit above the machine ceiling and says so', () => {
    const result = capLimits({
      machine: { cpuQuota: 100, memoryMb: 512 },
      project: { cpuQuota: 200, memoryMb: 4096 },
    });
    expect(result.limits).toEqual({ cpuQuota: 100, memoryMb: 512 });
    expect(result.notes).toEqual([
      'The project asks for cpuQuota 200, above the machine ceiling: capped to 100.',
      'The project asks for memoryMax 4096M, above the machine ceiling: capped to 512M.',
    ]);
  });

  it('applies the machine limit when the project sets none', () => {
    const result = capLimits({ machine: { cpuQuota: 100 }, project: {} });
    expect(result).toEqual({ limits: { cpuQuota: 100 }, notes: [] });
  });

  it('applies the project limit when the machine sets none', () => {
    const result = capLimits({ machine: {}, project: { memoryMb: 8192 } });
    expect(result).toEqual({ limits: { memoryMb: 8192 }, notes: [] });
  });

  it('sets nothing when neither side does', () => {
    expect(capLimits({ machine: {}, project: {} })).toEqual({ limits: {}, notes: [] });
  });
});
