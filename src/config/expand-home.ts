import { join } from 'node:path';

const HOME = { alone: '~', prefix: '~/' } as const;

export const expandHome = ({ path, home }: { path: string; home: string }) => {
  if (path === HOME.alone) {
    return home;
  }
  return path.startsWith(HOME.prefix) ? join(home, path.slice(HOME.prefix.length)) : path;
};
