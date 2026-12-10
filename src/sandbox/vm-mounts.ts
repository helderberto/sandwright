import type { VmMount } from './parse-vm-list.ts';

const inside = ({ path, folder }: { path: string; folder: string }) =>
  path === folder || path.startsWith(folder.endsWith('/') ? folder : `${folder}/`);

// Whether the VM shows this path, and for a write, whether a writable mount holds it.
export const isMounted = ({
  path,
  mounts,
  writable = false,
}: {
  path: string;
  mounts: readonly VmMount[];
  writable?: boolean;
}): boolean =>
  mounts.some((mount) => inside({ path, folder: mount.location }) && (!writable || mount.writable));

// Read-only paths the VM shows, and those it doesn't: a program for the Mac is no use there.
export const splitMounted = ({
  paths,
  mounts,
}: {
  paths: readonly string[];
  mounts: readonly VmMount[];
}) => ({
  kept: paths.filter((path) => isMounted({ path, mounts })),
  skipped: paths.filter((path) => !isMounted({ path, mounts })),
});
