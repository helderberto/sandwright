import type { Exec } from '#/exec';
import { healthGate } from '#/health';
import type { LabelNames } from '#/labels';
import { MACHINE_PATHS } from './constants.ts';
import { notify } from './notify.ts';

// The watch's paused check for a project: its pause file, and its own health.
export const projectHealth = ({
  repo,
  gh,
  labels,
}: {
  repo: string;
  gh: Exec;
  labels: LabelNames;
}) =>
  healthGate({
    repo,
    gh,
    labels,
    controlDir: MACHINE_PATHS.controlDir,
    runsDir: MACHINE_PATHS.runsDir,
    notify,
    warn: console.warn,
  });
