import { text } from 'node:stream/consumers';
import { runThen, statusline, writeUsage } from '#/usage';
import { MACHINE_PATHS } from './constants.ts';

// Claude Code runs this as its status line, with the session's JSON on stdin.
export const statuslineCommand = async (argv: string[]) => {
  const line = await statusline({
    argv,
    stdin: await text(process.stdin),
    now: new Date(),
    writeUsage: (usage) => writeUsage({ path: MACHINE_PATHS.usageFile, usage }),
    runThen,
  });
  process.stdout.write(line.endsWith('\n') ? line : `${line}\n`);
  return 0;
};
