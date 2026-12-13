import type { CheckResult } from '#/doctor';
import type { Exec } from '#/exec';
import { healthGate } from '#/health';
import { fetchBaseChecks } from '#/issues';
import type { LabelNames } from '#/labels';
import type { RunPlan } from '#/shared';
import { readDefaultHead } from '#/merge';
import { MACHINE_PATHS } from './constants.ts';
import { machineReady } from './machine-stop.ts';
import { notify } from './notify.ts';
import { vmStarter } from './vm-starter.ts';

// The watch's hooks for a project's health: its paused check, what to do when machine stops won't
// clear, and when the machine may run a retry.
// A pause lifts when the doctor check behind it passes, or CI on the default branch is green.
export const projectHealth = ({
  repo,
  gh,
  git,
  labels,
  doctor,
  vm,
  ignoreChecks,
}: {
  repo: string;
  gh: Exec;
  git: Exec;
  labels: LabelNames;
  doctor: () => Promise<readonly CheckResult[]>;
  // Whether the runs are in the VM mode, so a retry after a machine stop starts a stopped VM.
  vm?: boolean;
  // CI checks on the default branch that count for nothing, from preflight.ignoreChecks.
  ignoreChecks?: readonly string[];
}) => {
  const { paused, machineStalled } = healthGate({
    repo,
    gh,
    labels,
    doctor,
    baseCleared: async () =>
      (await fetchBaseChecks({ gh, sha: await readDefaultHead(git), ignore: ignoreChecks }))
        .state === 'green',
    controlDir: MACHINE_PATHS.controlDir,
    runsDir: MACHINE_PATHS.runsDir,
    notify,
    warn: console.warn,
  });
  return {
    paused,
    onMachineStall: machineStalled,
    machineReady: machineReady({ doctor, ...vmStarter({ vm }) }),
  };
};

// The hooks for a run's plan: its repo, labels and VM mode, and the checks its preflight ignores.
export const planHealth = ({
  plan,
  tools,
  doctor,
}: {
  plan: Pick<RunPlan, 'repo' | 'labels' | 'vm' | 'settings'>;
  tools: { readonly gh: Exec; readonly git: Exec };
  doctor: () => Promise<readonly CheckResult[]>;
}) =>
  projectHealth({
    repo: plan.repo,
    gh: tools.gh,
    git: tools.git,
    labels: plan.labels,
    doctor,
    ignoreChecks: plan.settings.preflight.ignoreChecks,
    ...(plan.vm === true ? { vm: true } : {}),
  });
