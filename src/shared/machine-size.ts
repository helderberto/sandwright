import { availableParallelism, totalmem } from 'node:os';

// What a sandbox has to give: the CPUs and the memory its runs share.
export interface MachineSize {
  readonly cpus: number;
  readonly memoryMb: number;
}

export const hostSize = (): MachineSize => ({
  cpus: availableParallelism(),
  memoryMb: Math.floor(totalmem() / 1024 / 1024),
});
