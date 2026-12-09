import {
  ACCESS_LOG_SHOWN,
  formatAccessEvent,
  formatAccessLog,
  readAccessLog,
  recordAccess,
  type AccessEvent,
} from '#/access-log';
import { loadMachineConfig } from '#/config';

export const accessLogCommand = ({ file }: { file: string }) => {
  console.log(formatAccessLog(readAccessLog({ file, limit: ACCESS_LOG_SHOWN })));
  return 0;
};

// Under a service, the journal keeps what the console prints.
export const journalAndFile = (file: string) => (event: AccessEvent) => {
  recordAccess({ file, event });
  console.log(formatAccessEvent(event));
};

// Read from the config alone, never from a request. A broken config lets nobody in until it is fixed.
export const allowFromConfig = (path: string) => async (): Promise<readonly string[]> => {
  const config = await loadMachineConfig(path).catch(() => null);
  return config?.remote?.allow ?? [];
};
