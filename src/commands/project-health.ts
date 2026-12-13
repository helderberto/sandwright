import type { CheckResult } from '#/doctor';
import type { Exec } from '#/exec';
import { healthGate } from '#/health';
import { fetchBaseChecks } from '#/issues';
import type { LabelNames } from '#/labels';
import { readDefaultHead } from '#/merge';
import { MACHINE_PATHS } from './constants.ts';
import { notify } from './notify.ts';

// The watch's paused check for a project: its pause file, and its own health.
// A pause lifts when the doctor check behind it passes, or CI on the default branch is green.
export const projectHealth = ({
  repo,
  gh,
  git,
  labels,
  doctor,
}: {
  repo: string;
  gh: Exec;
  git: Exec;
  labels: LabelNames;
  doctor: () => Promise<readonly CheckResult[]>;
}) => {
  const { paused, machineStalled } = healthGate({
    repo,
    gh,
    labels,
    doctor,
    baseCleared: async () =>
      (await fetchBaseChecks({ gh, sha: await readDefaultHead(git) })).state === 'green',
    controlDir: MACHINE_PATHS.controlDir,
    runsDir: MACHINE_PATHS.runsDir,
    notify,
    warn: console.warn,
  });
  return { paused, onMachineStall: machineStalled };
};
