import { allowedActions, formatRuns, parseRunsArgs } from '#/actions';
import { isProcessAlive, readRunRecords } from '#/run-state';
import { MACHINE_PATHS } from './constants.ts';

export const runsCommand = async (argv: string[]) => {
  const { json } = parseRunsArgs(argv);
  const records = await readRunRecords({ dir: MACHINE_PATHS.runsDir });
  if (json) {
    const runs = records.map((record) => ({
      ...record,
      actions: allowedActions(record, isProcessAlive),
    }));
    console.log(JSON.stringify(runs, null, 2));
    return 0;
  }
  console.log(formatRuns({ records, now: new Date() }).join('\n'));
  return 0;
};
