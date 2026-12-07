import { planCommands } from './plan-commands.ts';
import type { CheckResult, HookConfig, HookInput, HookResult } from './types.ts';

// Exit 2 blocks the stop and shows stderr to Claude. Any other non-zero only notes it to the user.
const BLOCK = 2;
const OUTPUT_LINES = 120;

export interface HookDeps {
  readonly changedFiles: () => readonly string[];
  readonly testScript: () => string | undefined;
  readonly exec: (command: string) => CheckResult;
  readonly lastFailure: () => string | null;
  readonly saveFailure: (key: string | null) => void;
}

const PASSED: HookResult = { exitCode: 0, stderr: '' };

const tail = (output: string) => output.trimEnd().split('\n').slice(-OUTPUT_LINES).join('\n');

// Timings and counts change between runs of the same failure.
const keyOf = ({ command, output }: { command: string; output: string }) =>
  `${command}\n${output.replace(/\d+/g, '#')}`;

const firstFailure = ({ commands, deps }: { commands: readonly string[]; deps: HookDeps }) =>
  commands.reduce<(CheckResult & { command: string }) | null>((found, command) => {
    if (found !== null) {
      return found;
    }
    const result = deps.exec(command);
    return result.exitCode === 0 ? null : { command, ...result };
  }, null);

export const runHook = ({
  input,
  config,
  deps,
}: {
  input: HookInput;
  config: HookConfig;
  deps: HookDeps;
}): HookResult => {
  const files = deps.changedFiles();
  const failure =
    files.length === 0
      ? null
      : firstFailure({
          commands: planCommands({ checks: config.checks, testScript: deps.testScript(), files }),
          deps,
        });
  if (failure === null) {
    deps.saveFailure(null);
    return PASSED;
  }
  const key = keyOf(failure);
  // The agent already tried once and hit the same wall: sandwright's own checks take it from here.
  if (input.stop_hook_active === true && deps.lastFailure() === key) {
    return PASSED;
  }
  deps.saveFailure(key);
  return {
    exitCode: BLOCK,
    stderr: [
      `sandwright: \`${failure.command}\` exited with ${failure.exitCode}. The end of its output:`,
      '',
      tail(failure.output),
      '',
      "Fix the cause before you stop. Don't skip, weaken or delete tests, rules or checks.",
      '',
    ].join('\n'),
  };
};
