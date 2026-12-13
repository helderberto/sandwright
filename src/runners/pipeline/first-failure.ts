import type { PreflightFailure } from '#/shared';

interface Shell {
  readonly exec: (
    command: string,
    options?: { onLine?: (line: string) => void },
  ) => Promise<{ exitCode: number; stdout: string; stderr: string }>;
  readonly log: (text: string) => Promise<void>;
  // Synchronous, so lines land in the log in the order they arrive.
  readonly logLine: (line: string) => void;
}

const run = async ({ command, shell }: { command: string; shell: Shell }) => {
  await shell.log(`\nsandwright: preflight: ${command}\n`);
  const { exitCode, stdout, stderr } = await shell.exec(command, { onLine: shell.logLine });
  await shell.log(`${stderr}\nsandwright: exit ${exitCode}: ${command}\n`);
  return { exitCode, output: `${stdout}${stderr}` };
};

// Runs each check in order, logging it, until one fails. Output reaches the log as it arrives, so
// a slow check shows progress. Under load a test times out that passes alone, so a failure first
// reruns the files it names, one at a time, and counts only if they fail again.
export const firstFailure = ({
  checks,
  rerun = async () => null,
  shell,
}: {
  checks: readonly string[];
  // The command that reruns the files a failed check's output names, or null.
  rerun?: (output: string) => Promise<string | null>;
  shell: Shell;
}) =>
  checks.reduce<Promise<PreflightFailure | null>>(async (previous, command) => {
    const found = await previous;
    if (found !== null) {
      return found;
    }
    const first = await run({ command, shell });
    if (first.exitCode === 0) {
      return null;
    }
    const serial = await rerun(first.output);
    if (serial === null) {
      return { command, output: first.output };
    }
    const second = await run({ command: serial, shell });
    if (second.exitCode === 0) {
      return null;
    }
    // A rerun that names no failing file broke on its own, so it says nothing of the failure.
    const failed = (await rerun(second.output)) !== null;
    return { command, output: failed ? second.output : first.output };
  }, Promise.resolve(null));
