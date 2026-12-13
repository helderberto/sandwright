import { cleanRepo, formatClean, parseCleanArgs } from '#/clean';
import { loadConfig, resolveSettings } from '#/config';
import { MACHINE_PATHS } from './constants.ts';

export const cleanCommand = async (argv: string[]) => {
  const args = parseCleanArgs({ argv, cwd: process.cwd() });
  const { machine, project } = await loadConfig({
    machinePath: MACHINE_PATHS.configFile,
    repo: args.repo,
  });
  const { branchPrefix } = resolveSettings({
    machine: machine.settings,
    project: project.settings,
  });
  const result = await cleanRepo({ ...args, runsDir: MACHINE_PATHS.runsDir, prefix: branchPrefix });
  console.log(formatClean(result));
  return result.errors.length > 0 ? 1 : 0;
};
