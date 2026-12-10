import { chmod, copyFile, mkdir, rm, stat } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { LoginFile } from '#/agents';

const exists = (path: string) =>
  stat(path).then(
    () => true,
    () => false,
  );

// Where one run's login files wait, beside the staged Claude home so neither reads the other.
// Each run has its own, so a run finishing never takes the files from one still starting.
export const loginHomeOf = ({ claudeHome, branch }: { claudeHome: string; branch: string }) =>
  `${claudeHome}-login-${branch.replaceAll('/', '-')}`;

export const presentLoginFiles = async ({
  home,
  files,
}: {
  home: string;
  files: readonly LoginFile[];
}) => {
  const present = await Promise.all(files.map((file) => exists(join(home, file.path))));
  return files.filter((_, index) => present[index]);
};

// Copies the agent's login files, and nothing else of the real home, for a run's sandbox home.
export const stageLoginFiles = async ({
  home,
  files,
  target,
}: {
  home: string;
  files: readonly LoginFile[];
  target: string;
}) => {
  await rm(target, { recursive: true, force: true });
  await mkdir(target, { recursive: true, mode: 0o700 });
  for (const file of await presentLoginFiles({ home, files })) {
    const staged = join(target, file.path);
    await mkdir(dirname(staged), { recursive: true, mode: 0o700 });
    await copyFile(join(home, file.path), staged);
    await chmod(staged, 0o600);
  }
};
