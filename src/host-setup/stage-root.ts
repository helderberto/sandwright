import { randomUUID } from 'node:crypto';
import { mkdirSync, rmSync } from 'node:fs';
import { readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';

export interface StageRoot {
  readonly root: string;
  readonly remove: () => void;
}

// Fatal signals the host gets while a run lives: clean up, then die as the signal would have.
const SIGNALS = ['SIGINT', 'SIGTERM'] as const;

// One folder per process, so no other run restages or removes what this one has mounted.
// Removed on exit and fatal signals.
export const makeStageRoot = (base: string): StageRoot => {
  const root = join(base, `${process.pid}-${randomUUID()}`);
  mkdirSync(root, { recursive: true, mode: 0o700 });
  const handlers = SIGNALS.map((signal) => ({
    signal,
    handler: () => {
      remove();
      process.kill(process.pid, signal);
    },
  }));
  function remove() {
    process.removeListener('exit', remove);
    handlers.forEach(({ signal, handler }) => process.removeListener(signal, handler));
    rmSync(root, { recursive: true, force: true });
  }
  process.on('exit', remove);
  handlers.forEach(({ signal, handler }) => process.once(signal, handler));
  return { root, remove };
};

export const isProcessAlive = (pid: number) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'EPERM';
  }
};

// Roots a killed process left behind, named by the pid that made them.
export const pruneStageRoots = async ({
  base,
  isAlive = isProcessAlive,
}: {
  base: string;
  isAlive?: (pid: number) => boolean;
}) => {
  const names = await readdir(base).catch(() => []);
  const stale = names.filter((name) => {
    const pid = /^(\d+)-/.exec(name)?.[1];
    return pid !== undefined && !isAlive(Number(pid));
  });
  await Promise.all(stale.map((name) => rm(join(base, name), { recursive: true, force: true })));
};
