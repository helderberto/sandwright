import { MACHINE_PATHS } from './constants.ts';
import { runConfig } from './run-config.ts';

export const configCommand = async (argv: string[]) => {
  await runConfig({
    argv,
    machinePath: MACHINE_PATHS.configFile,
    repo: process.cwd(),
    out: console.log,
  });
  return 0;
};
