import type { RunContext } from '#/shared';
import type { CheckFailure } from './checks-prompt.ts';
import { checkOnBase } from './check-on-base.ts';
import type { Shell } from './tests-on-base.ts';

// Whether a failed check fails on the run's base commit too. It asks the stored preflight first,
// then runs the command there, once per command: later passes reuse the answer.
export const failsOnBase = ({
  exec,
  log,
  base,
  known,
}: {
  exec: Shell;
  log: (text: string) => Promise<void>;
  base: string;
  known?: RunContext['baseCheck'];
}) => {
  const answers = new Map<string, Promise<boolean>>();
  const answer = async (command: string) =>
    (await known?.({ sha: base, command })) ?? checkOnBase({ exec, log, run: { base }, command });
  return ({ command }: CheckFailure) => {
    const earlier = answers.get(command) ?? answer(command);
    answers.set(command, earlier);
    return earlier;
  };
};
