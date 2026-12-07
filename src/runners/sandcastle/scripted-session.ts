import type { TrackPass } from '#/shared';
import type { CheckSession, Pass } from './run-with-checks.ts';

export const TASK = 'Add a Development section to the README. Print <promise>COMPLETE</promise>.';

// Tracks nothing: for tests about what a pass does, not how it's recorded.
export const trackPass: TrackPass = async (_, work) => work();

// A sandbox that answers each agent pass and each check from a script, in order.
export const scriptedSession = ({
  passes,
  checks,
  diffs = [],
}: {
  passes: readonly Pass[];
  checks: readonly { exitCode: number; output: string }[];
  diffs?: readonly string[];
}) => {
  const run = passes.reduce(
    (fn, pass) => fn.mockResolvedValueOnce(pass),
    vi.fn<CheckSession['run']>().mockRejectedValue(new Error('no more passes scripted')),
  );
  const exec = checks.reduce(
    (fn, check) => fn.mockResolvedValueOnce(check),
    vi.fn<CheckSession['exec']>().mockRejectedValue(new Error('no more checks scripted')),
  );
  const diff = diffs.reduce(
    (fn, text) => fn.mockResolvedValueOnce(text),
    vi.fn<CheckSession['diff']>().mockResolvedValue(''),
  );
  return { run, exec, diff };
};
