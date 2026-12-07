import { formatRuns, parseRunsArgs, runsJson } from '#/actions';
import { isProcessAlive, readRunRecords } from '#/run-state';
import { MACHINE_PATHS } from './constants.ts';

export const runsCommand = async (argv: string[]) => {
  const { json } = parseRunsArgs(argv);
  const records = await readRunRecords({ dir: MACHINE_PATHS.runsDir });
  if (json) {
    console.log(JSON.stringify(runsJson({ records, isAlive: isProcessAlive }), null, 2));
    return 0;
  }
  console.log(formatRuns({ records, now: new Date() }).join('\n'));
  return 0;
};
