import type { RunResult } from './types.ts';

export const withReason = ({
  result,
  oomKilled,
  memoryMb,
}: {
  result: RunResult;
  oomKilled: boolean;
  memoryMb: number | undefined;
}): RunResult =>
  oomKilled
    ? {
        ...result,
        reason: 'memory',
        stderr: `${result.stderr}sandwright: killed for passing its memory limit, ${memoryMb}M\n`,
      }
    : result;
