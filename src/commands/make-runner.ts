import type { MachineConfig } from '#/config';
import { createSandcastleRunner } from '#/runners';
import type { Exec } from '#/exec';
import { checkAdopted } from './check-adopted.ts';
import { checkGates } from './check-gates.ts';

// The runner for a batch: its runs take turns for checks and hold back while the load is high.
export const makeRunner = ({
  secrets,
  machine,
  git,
}: {
  secrets: Readonly<Record<string, string>>;
  machine: MachineConfig;
  git: Exec;
}) =>
  checkAdopted({
    runner: createSandcastleRunner({ secrets, gates: checkGates({ machine }) }),
    git,
  });
