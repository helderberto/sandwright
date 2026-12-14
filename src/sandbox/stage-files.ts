import { copyFile, cp, lstat, mkdir, rename, rm } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';

export interface StagedFolder {
  readonly dir: string;
  readonly parent: string;
}

const isPlain = async (path: string) => {
  const info = await lstat(path).catch(() => undefined);
  return info !== undefined && (info.isFile() || info.isDirectory());
};

const copyBack = async ({ staged, file }: { staged: string; file: string }) => {
  const info = await lstat(staged).catch(() => undefined);
  if (info === undefined || !info.isFile()) {
    return;
  }
  // git prunes a ref folder once its last loose ref goes, as another run's branch -D does.
  await mkdir(dirname(file), { recursive: true });
  const temp = `${file}.sandwright-${process.pid}`;
  await copyFile(staged, temp);
  await rename(temp, file);
};

// A run may move only the files it is given, but git writes `<file>.lock` beside each, so it needs
// the folder. Each folder goes in as a copy under `root`: siblings stay readable, and whatever the
// run does to them is dropped. `finish` copies back the own files, as plain files only.
export const stageFiles = async ({ files, root }: { files: readonly string[]; root: string }) => {
  const copies = await Promise.all(
    files.map(async (file, index) => {
      const dir = join(root, String(index));
      await mkdir(dir, { recursive: true });
      // Git prunes the folder when another run's branch -D or clean --branches removes its last ref.
      await mkdir(dirname(file), { recursive: true });
      await cp(dirname(file), dir, { recursive: true, filter: isPlain });
      return { file, bind: { dir, parent: dirname(file) } };
    }),
  );
  return {
    binds: copies.map(({ bind }) => bind),
    finish: async () => {
      try {
        await Promise.all(
          copies.map(({ file, bind }) =>
            copyBack({ staged: join(bind.dir, basename(file)), file }),
          ),
        );
      } finally {
        await rm(root, { recursive: true, force: true });
      }
    },
  };
};
