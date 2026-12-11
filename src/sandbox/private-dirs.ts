import { mkdirSync, mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export interface PrivateDirs {
  readonly root: string;
  readonly home: string;
  readonly tmp: string;
  readonly bin: string;
  // Holds the sockets of the run's network proxies. The sandbox mounts it read-only.
  readonly net: string;
  readonly remove: () => void;
}

// Fatal signals the host gets while a run lives: clean up, then die as the signal would have.
const SIGNALS = ['SIGINT', 'SIGTERM'] as const;

// One home, tmp and bin for a session, apart from the host's. Removed on close, exit and fatal signals.
export const makePrivateDirs = (base = tmpdir()): PrivateDirs => {
  const root = realpathSync(mkdtempSync(join(realpathSync(base), 'sandwright-box-')));
  const [home, tmp, bin, net] = [
    join(root, 'home'),
    join(root, 'tmp'),
    join(root, 'bin'),
    join(root, 'net'),
  ];
  [home, tmp, bin, net].forEach((dir) => mkdirSync(dir));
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
    try {
      rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
    } catch {
      // A process in the box still writes there. The OS clears its temp folder later; a throw here ends the watch.
    }
  }
  process.on('exit', remove);
  handlers.forEach(({ signal, handler }) => process.once(signal, handler));
  return { root, home, tmp, bin, net, remove };
};
