import { expandRunId, formatRun, formatRuns, parseRunsArgs, runsJson } from '#/actions';
import { isProcessAlive, readRunRecords } from '#/run-state';
import type { RunRecord } from '#/shared';
import { MACHINE_PATHS } from './constants.ts';

const showRun = async ({ runId, records }: { runId: string; records: readonly RunRecord[] }) => {
  const found = await expandRunId(runId, { readRecords: async () => records });
  const record = found.ok ? records.find(({ id }) => id === found.runId) : undefined;
  if (!found.ok || record === undefined) {
    console.error(found.ok ? `No run ${runId}` : found.reason);
    return 1;
  }
  console.log(formatRun(record).join('\n'));
  return 0;
};

export const runsCommand = async (argv: string[]) => {
  const { json, runId } = parseRunsArgs(argv);
  const records = await readRunRecords({ dir: MACHINE_PATHS.runsDir });
  if (runId !== null) {
    return showRun({ runId, records });
  }
  if (json) {
    console.log(JSON.stringify(runsJson({ records, isAlive: isProcessAlive }), null, 2));
    return 0;
  }
  console.log(formatRuns({ records, now: new Date() }).join('\n'));
  return 0;
};
