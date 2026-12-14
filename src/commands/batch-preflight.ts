import type { MachineConfig } from '#/config';
import type { Exec } from '#/exec';
import type { LabelNames } from '#/labels';
import type { MachineSize } from '#/shared';
import { trackPreflight } from './fix-main-tracker.ts';
import { machinePreflight } from './machine-preflight.ts';
import type { PreflightBatch } from './preflight.ts';

// The machine's preflight, plus the fix-main issue it opens or closes by what it finds.
export const batchPreflight = ({
  batch,
  run: { secrets, tools, signal, labels },
  machine,
  size,
  ignoreChecks,
}: {
  batch: PreflightBatch;
  run: {
    secrets: Readonly<Record<string, string>>;
    tools: { gh: Exec; git: Exec };
    signal: AbortSignal;
    labels: LabelNames;
  };
  machine: MachineConfig;
  size?: MachineSize;
  ignoreChecks: readonly string[];
}) =>
  trackPreflight({
    preflight: machinePreflight({
      batch,
      run: { secrets, git: tools.git, gh: tools.gh, signal },
      machine,
      size,
      ignoreChecks,
    }),
    tools,
    labels,
    secrets,
  });
