import type { Limits } from './types.ts';

const NICE = '/usr/bin/nice';
const NICE_LEVEL = '10';

// macOS has no cgroups, so a CPU quota only lowers the run's priority against other work.
export const niceArgs = ({
  limits,
  bin,
  args,
}: {
  limits: Limits;
  bin: string;
  args: readonly string[];
}): { readonly bin: string; readonly args: readonly string[] } =>
  limits.cpuQuota === undefined
    ? { bin, args }
    : { bin: NICE, args: ['-n', NICE_LEVEL, bin, ...args] };
