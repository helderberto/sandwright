import { appendFileSync, mkdirSync, renameSync, statSync } from 'node:fs';
import { dirname } from 'node:path';
import { cleanEvent } from './clean-event.ts';
import { ACCESS_LOG_MAX_BYTES } from './constants.ts';
import type { AccessEvent } from './types.ts';

const sizeOf = (file: string) => {
  try {
    return statSync(file).size;
  } catch {
    return 0;
  }
};

// Appends one line. Past the cap the file moves to .1, replacing the older one. Never throws: a full disk must not stop the dashboard.
export const recordAccess = ({
  file,
  event,
  maxBytes = ACCESS_LOG_MAX_BYTES,
}: {
  file: string;
  event: AccessEvent;
  maxBytes?: number;
}) => {
  try {
    mkdirSync(dirname(file), { recursive: true });
    if (sizeOf(file) >= maxBytes) {
      renameSync(file, `${file}.1`);
    }
    appendFileSync(file, `${JSON.stringify(cleanEvent(event))}\n`, { mode: 0o600 });
  } catch {
    return;
  }
};
