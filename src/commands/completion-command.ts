import { completionScript, parseCompletionArgs } from '#/completion';
import { readRunRecords } from '#/run-state';
import { shortRunId } from '#/shared';
import { COMMAND_SPECS } from './command-specs.ts';
import { MACHINE_PATHS } from './constants.ts';

// The scripts call --run-ids on each tab, so new runs complete without reloading the shell.
export const completionCommand = async (argv: string[]) => {
  const args = parseCompletionArgs(argv);
  if ('runIds' in args) {
    const records = await readRunRecords({ dir: MACHINE_PATHS.runsDir });
    records.forEach(({ id }) => console.log(shortRunId(id)));
    return 0;
  }
  process.stdout.write(completionScript({ shell: args.shell, commands: COMMAND_SPECS }));
  return 0;
};
