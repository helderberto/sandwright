import { join } from 'node:path';
import type { Stack } from '#/shared';

// The stacks' named marker files at the repo's root. A tool run in a worktree may read its
// parent folders' manifests while it searches upward, and the box would answer with a refusal.
export const markerFiles = ({
  stacks,
  repo,
  exists,
}: {
  stacks: readonly Stack[];
  repo: string;
  exists: (path: string) => boolean;
}): readonly string[] => [
  ...new Set(
    stacks
      .flatMap(({ markers }) => markers)
      .filter((marker) => !marker.includes('*'))
      .map((marker) => join(repo, marker))
      .filter(exists),
  ),
];
