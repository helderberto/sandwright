import { basename } from 'node:path';
import type { Exec } from '#/exec';
import { healthGate } from '#/health';
import type { LabelNames } from '#/labels';
import { notify } from '#/notify';
import { MACHINE_PATHS } from './constants.ts';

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
    notify: (body) => notify({ title: `sandwright · ${basename(repo)}`, body }),
    warn: console.warn,
  });
