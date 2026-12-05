import { logLines } from './log-lines.ts';
import { readLogTail } from './read-log.ts';
import { isInside } from './static-file.ts';

// The last lines of a run's log, masked. Null when the path a record names leaves the logs folder.
export const readRunLog = async ({
  logPath,
  logsDir,
  count,
  secrets = [],
}: {
  logPath: string;
  logsDir: string;
  count: number;
  secrets?: readonly string[];
}): Promise<readonly string[] | null> => {
  if (!isInside({ root: logsDir, path: logPath })) {
    return null;
  }
  return logLines({ ...(await readLogTail({ path: logPath })), count, secrets });
};
