import { execFile } from 'node:child_process';

export const notify = (message: string) => {
  execFile(
    'osascript',
    ['-e', `display notification "${message}" with title "sandwright"`],
    () => {},
  );
};
