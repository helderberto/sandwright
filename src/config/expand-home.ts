import { join } from 'node:path';

export const expandHome = ({ path, home }: { path: string; home: string }) => {
  if (path === '~') {
    return home;
  }
  return path.startsWith('~/') ? join(home, path.slice(2)) : path;
};
