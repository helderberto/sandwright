import { cp } from 'node:fs/promises';
import { basename } from 'node:path';

const isNotGit = (path: string) => basename(path) !== '.git';

// A skills clone is copied without its .git, so the read-only mount exposes no repo control files.
export const stageSkills = async ({ source, target }: { source: string; target: string }) => {
  await cp(source, target, { recursive: true, dereference: true, filter: isNotGit });
};
