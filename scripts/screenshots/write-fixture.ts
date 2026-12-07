import { mkdir, writeFile } from 'node:fs/promises';
import { writeRunRecord } from '#/run-state';
import { fixturePaths } from './fixture-options.ts';
import { sampleLog } from './sample-log.ts';
import { sampleRuns } from './sample-runs.ts';

// The sample runs and their logs, as a state folder the dashboard reads.
export const writeFixture = async (stateDir: string) => {
  const { runsDir, logsDir } = fixturePaths(stateDir);
  await mkdir(logsDir, { recursive: true });
  await Promise.all(
    sampleRuns(logsDir).map(async (record) => {
      await writeRunRecord({ dir: runsDir, record });
      await writeFile(record.logPath, sampleLog(record));
    }),
  );
};
