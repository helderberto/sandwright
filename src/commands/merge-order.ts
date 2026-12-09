import { orderBySize } from '#/merge';
import type { RunDiff } from '#/shared';

interface Entry {
  readonly diff: RunDiff | null;
  readonly issue: number | null;
}

// The positions of the runs, in the order their branches merge: blockers, then the smallest.
export const mergeOrder = ({
  entries,
  blocking,
}: {
  entries: readonly Entry[];
  blocking: readonly number[];
}): readonly number[] =>
  orderBySize(
    entries.map(({ diff, issue }, position) => ({
      position,
      files: diff === null ? Infinity : diff.files.length,
      lines: diff === null ? Infinity : diff.added + diff.removed,
      blocks: issue !== null && blocking.includes(issue),
    })),
  ).map(({ position }) => position);
