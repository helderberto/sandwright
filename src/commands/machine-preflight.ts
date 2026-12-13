import type { MachineConfig } from '#/config';
import type { Exec } from '#/exec';
import { fetchBaseChecks } from '#/issues';
import type { MachineSize } from '#/shared';
import { checkGates } from './check-gates.ts';
import { MACHINE_PATHS } from './constants.ts';
import type { PreflightBatch } from './preflight.ts';
import { preflightBatch } from './preflight-batch.ts';
import { sharedPreflight } from './shared-preflight.ts';

// Null when there is nothing to check.
// The preflight as this machine runs it: in a check slot, and shared with every sandwright
// process checking the same repo, base sha and checks.
export const machinePreflight = ({
  batch,
  run,
  machine,
  size,
  ignoreChecks = [],
}: {
  batch: PreflightBatch;
  run: {
    secrets: Readonly<Record<string, string>>;
    git: Exec;
    gh: Exec;
    signal: AbortSignal;
  };
  machine: MachineConfig;
  size?: MachineSize;
  // CI checks the base commit's result leaves out, from the preflight.ignoreChecks setting.
  ignoreChecks?: readonly string[];
}) =>
  batch.skip || batch.jobs.length === 0
    ? null
    : () =>
        preflightBatch({
          batch,
          run: {
            secrets: run.secrets,
            git: run.git,
            signal: run.signal,
            ci: (sha) => fetchBaseChecks({ gh: run.gh, sha, ignore: ignoreChecks }),
            slots: checkGates({ machine, size }).checkSlots,
            share: ({ key, run: work }) =>
              sharedPreflight({
                shared: { dir: MACHINE_PATHS.preflightDir, log: console.log, signal: run.signal },
                key,
                run: work,
              }),
          },
        });
