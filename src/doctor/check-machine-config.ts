import { expandHome, type MachineConfig } from '#/config';
import { errorMessage } from '#/shared';
import { displayPath } from './display-path.ts';
import { fail, ok } from './result.ts';
import type { CheckResult, DoctorDeps, MachineLoad } from './types.ts';

export const loadMachine = async ({
  path,
  exists,
  loadMachineConfig,
}: Pick<DoctorDeps, 'exists' | 'loadMachineConfig'> & { path: string }): Promise<MachineLoad> => {
  const found = await exists(path);
  try {
    return { found, config: await loadMachineConfig(path), error: null };
  } catch (error) {
    return { found, config: null, error: errorMessage(error) };
  }
};

export const checkMachineConfig = ({
  load,
  path,
  home,
}: {
  load: MachineLoad;
  path: string;
  home: string;
}): CheckResult => {
  const shown = displayPath({ path, home });
  if (load.error !== null) {
    return fail({
      id: 'machine-config',
      label: 'Machine config',
      detail: load.error,
      fix: `fix ${shown}: see the README's Configuration section`,
    });
  }
  const cap =
    load.config.maxAgents === undefined ? '' : `, at most ${load.config.maxAgents} agents at once`;
  return ok({
    id: 'machine-config',
    label: 'Machine config',
    detail: load.found ? `${shown} is valid${cap}` : `no ${shown}, using defaults (optional)`,
  });
};

export const checkSkills = async ({
  config,
  path,
  home,
  isDirectory,
}: Pick<DoctorDeps, 'isDirectory'> & {
  config: MachineConfig | null;
  path: string;
  home: string;
}): Promise<CheckResult> => {
  if (config?.skillsDir === undefined) {
    return ok({ id: 'skills', label: 'Skills', detail: 'no skills folder set (optional)' });
  }
  const dir = expandHome({ path: config.skillsDir, home });
  const shown = displayPath({ path: dir, home });
  if (!(await isDirectory(dir))) {
    return fail({
      id: 'skills',
      label: 'Skills',
      detail: `skillsDir ${shown} is not a folder`,
      fix: `clone your skills to ${shown}, or fix skillsDir in ${displayPath({ path, home })}`,
    });
  }
  return ok({ id: 'skills', label: 'Skills', detail: shown });
};
