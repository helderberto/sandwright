import { availableParallelism } from 'node:os';
import { hostSize } from './host-size.ts';

describe('hostSize', () => {
  it('reports the host CPUs and its memory in whole megabytes', () => {
    const { cpus, memoryMb } = hostSize();

    expect(cpus).toBe(availableParallelism());
    expect(Number.isInteger(memoryMb)).toBe(true);
    expect(memoryMb).toBeGreaterThan(0);
  });
});
