interface Sized {
  readonly files: number;
  readonly lines: number;
  // Another open issue waits for this branch.
  readonly blocks: boolean;
}

// Blockers first, then the smallest change: fewer files, then fewer lines. Ties keep queue order.
export const orderBySize = <T extends Sized>(items: readonly T[]): readonly T[] =>
  items.toSorted(
    (a, b) => Number(b.blocks) - Number(a.blocks) || a.files - b.files || a.lines - b.lines,
  );
