import { basename, dirname, extname, join } from 'node:path';

// The folder holding a run's screenshots, next to its log.
export const evidenceDirOf = (logPath: string) =>
  join(dirname(logPath), `${basename(logPath, extname(logPath))}.evidence`);

// A plain file name: nothing that could climb out of the folder.
export const isEvidenceName = (name: string) =>
  name !== '' && name !== '.' && name !== '..' && !/[/\\\0]/.test(name);

// The file a recorded name stands for, or null when the name could leave the folder.
export const evidencePath = ({ logPath, name }: { logPath: string; name: string }) =>
  isEvidenceName(name) ? join(evidenceDirOf(logPath), name) : null;
