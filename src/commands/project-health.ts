import type { Exec } from '#/exec';
import { healthGate } from '#/health';
import { MACHINE_PATHS } from './constants.ts';
import { notify } from './notify.ts';

// The watch's paused check for a project: its pause file, and its own health.
export const projectHealth = ({ repo, gh }: { repo: string; gh: Exec }) =>
  healthGate({
    repo,
    gh,
    controlDir: MACHINE_PATHS.controlDir,
    runsDir: MACHINE_PATHS.runsDir,
    notify,
    warn: console.warn,
  });
