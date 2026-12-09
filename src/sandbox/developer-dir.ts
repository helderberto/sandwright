import { execFile } from 'node:child_process';
import { realPath } from './real-path.ts';

// The folder xcrun reads its tools from, or null when no developer tools are installed.
export const developerDirOf = (): Promise<string | null> =>
  new Promise((resolve) => {
    execFile('/usr/bin/xcode-select', ['-p'], (error, stdout) => {
      const path = stdout.trim();
      resolve(error === null && path !== '' ? realPath(path) : null);
    });
  });
