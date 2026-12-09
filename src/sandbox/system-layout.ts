import { lstat, readlink, realpath } from 'node:fs/promises';
import { join } from 'node:path';
import { SYSTEM_ENTRIES } from './constants.ts';
import type { SystemLayout } from './types.ts';

type Entry =
  | { readonly kind: 'dir'; readonly path: string }
  | { readonly kind: 'link'; readonly path: string; readonly target: string };

const entryOf = async ({ root, path }: { root: string; path: string }): Promise<Entry | null> => {
  const stats = await lstat(join(root, path)).catch(() => null);
  if (stats === null) {
    return null;
  }
  if (stats.isSymbolicLink()) {
    return { kind: 'link', path, target: await readlink(join(root, path)) };
  }
  return stats.isDirectory() ? { kind: 'dir', path } : null;
};

const resolvConfTarget = async (root: string): Promise<string | null> => {
  const real = await realpath(join(root, '/etc/resolv.conf')).catch(() => null);
  const base = (await realpath(root)).replace(/\/$/, '');
  if (real === null || !real.startsWith(base)) {
    return null;
  }
  const path = real.slice(base.length);
  return path.startsWith('/etc/') ? null : path;
};

// What the host's root looks like, so the sandbox's copy of it matches. `root` is for tests.
export const probeSystem = async (root = '/'): Promise<SystemLayout> => {
  const entries = (await Promise.all(SYSTEM_ENTRIES.map((path) => entryOf({ root, path })))).filter(
    (entry): entry is Entry => entry !== null,
  );
  return {
    dirs: entries.flatMap((entry) => (entry.kind === 'dir' ? [entry.path] : [])),
    links: entries.flatMap((entry) =>
      entry.kind === 'link' ? [{ path: entry.path, target: entry.target }] : [],
    ),
    resolvConfTarget: await resolvConfTarget(root),
  };
};
