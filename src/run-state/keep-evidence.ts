import { copyFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { EvidenceFile, EvidenceImage } from '#/shared';
import { evidencePath } from './evidence-paths.ts';

// Copies the run's screenshots into its state, so they outlive the worktree. They stay on this machine.
export const keepEvidence = async ({
  logPath,
  images,
}: {
  logPath: string;
  images: readonly EvidenceImage[];
}): Promise<readonly EvidenceFile[]> =>
  images.reduce<Promise<readonly EvidenceFile[]>>(async (done, { name, path }) => {
    const kept = await done;
    const to = evidencePath({ logPath, name });
    if (to === null) {
      return kept;
    }
    try {
      await mkdir(dirname(to), { recursive: true });
      await copyFile(path, to);
    } catch {
      return kept;
    }
    return [...kept, { name }];
  }, Promise.resolve([]));
