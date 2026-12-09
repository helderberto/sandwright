import type { RunResult } from './types.ts';

// The scope's Result is "oom-kill" when the kernel's OOM killer hit the cgroup.
export const withReason = ({
  result,
  scope,
  memoryMb,
}: {
  result: RunResult;
  scope: string;
  memoryMb: number | undefined;
}): RunResult =>
  scope === 'oom-kill'
    ? {
        ...result,
        reason: 'memory',
        stderr: `${result.stderr}sandwright: killed for passing its memory limit, ${memoryMb}M\n`,
      }
    : result;
