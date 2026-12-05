import { sep } from 'node:path';

// Paths under home read as ~/…: shorter, and the same on every machine.
export const displayPath = ({ path, home }: { path: string; home: string }) => {
  if (path === home) {
    return '~';
  }
  return path.startsWith(`${home}${sep}`) ? `~${path.slice(home.length)}` : path;
};
