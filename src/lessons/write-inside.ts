import { lstat, realpath, writeFile } from 'node:fs/promises';
import { dirname, join, relative, isAbsolute } from 'node:path';

const within = ({ root, path }: { root: string; path: string }) => {
  const from = relative(root, path);
  return from !== '' && !from.startsWith('..') && !isAbsolute(from);
};

// Writes under the root only: a symlink, or a path that resolves elsewhere, is refused.
export const writeInside = async ({
  root,
  file,
  text,
}: {
  root: string;
  file: string;
  text: string;
}) => {
  const path = join(root, file);
  const folder = await realpath(dirname(path)).catch(() => null);
  const linked = await lstat(path).then(
    (info) => info.isSymbolicLink(),
    () => false,
  );
  if (
    folder === null ||
    linked ||
    !within({ root: await realpath(root), path: join(folder, 'f') })
  ) {
    throw new Error(`Refusing to write ${file} outside the worktree`);
  }
  await writeFile(path, text);
};
