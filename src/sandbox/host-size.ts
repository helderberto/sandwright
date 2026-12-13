import { availableParallelism, totalmem } from 'node:os';
import type { VmSize } from './parse-vm-list.ts';

export const hostSize = (): VmSize => ({
  cpus: availableParallelism(),
  memoryMb: Math.floor(totalmem() / 1024 / 1024),
});
