import { access, mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { PAUSED_DIR, PAUSED_EXTENSION } from './constants.ts';
import { projectId } from './project-id.ts';

interface ProjectFile {
  readonly dir: string;
  readonly repo: string;
}

const pausePath = ({ dir, repo }: ProjectFile) =>
  join(dir, PAUSED_DIR, `${projectId(repo)}${PAUSED_EXTENSION}`);

// The file lands in one rename, so a watch never reads half of it.
export const pauseProject = async ({ dir, repo, now }: ProjectFile & { now: Date }) => {
  const path = pausePath({ dir, repo });
  await mkdir(join(dir, PAUSED_DIR), { recursive: true });
  const temp = `${path}.${process.pid}.tmp`;
  await writeFile(temp, `${JSON.stringify({ repo, pausedAt: now.toISOString() })}\n`);
  await rename(temp, path);
};

export const resumeProject = async (file: ProjectFile) => {
  await rm(pausePath(file), { force: true });
};

export const isProjectPaused = (file: ProjectFile) =>
  access(pausePath(file)).then(
    () => true,
    () => false,
  );
