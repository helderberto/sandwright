import { existsSync } from 'node:fs';
import type { WatchedProject } from '#/config';

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

// Watches each project at once. One that can't start or fails is reported and skipped.
export const watchProjects = async ({
  projects,
  start,
  warn,
}: {
  projects: readonly WatchedProject[];
  start: (project: WatchedProject) => Promise<unknown>;
  warn: (message: string) => void;
}) => {
  await Promise.all(
    projects.map(async (project) => {
      if (!existsSync(project.repo)) {
        warn(`${project.repo}: not found. Skipping it.`);
        return;
      }
      await start(project).catch((error: unknown) => {
        warn(`${project.repo}: ${message(error)}. Skipping it.`);
      });
    }),
  );
};
