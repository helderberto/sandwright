import { cleanRepo, formatClean, parseCleanArgs } from '#/clean';
import { MACHINE_PATHS } from './constants.ts';

export const cleanCommand = async (argv: string[]) => {
  const args = parseCleanArgs({ argv, cwd: process.cwd() });
  const result = await cleanRepo({ ...args, runsDir: MACHINE_PATHS.runsDir });
  console.log(formatClean(result));
  return result.errors.length > 0 ? 1 : 0;
};
