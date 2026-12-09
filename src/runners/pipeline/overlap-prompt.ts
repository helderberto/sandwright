import type { RunOverlap } from '#/shared';

// What the later run of an overlapping pair is told on its next pass.
export const overlapLines = (overlaps: readonly RunOverlap[]): readonly string[] =>
  overlaps
    .filter(({ later }) => later)
    .flatMap(({ files, otherLabel }) => [
      `Another run in progress, ${otherLabel}, changes the same files as you:`,
      '',
      ...files.map((file) => `- \`${file}\``),
      '',
      'Narrow your change so it leaves them alone. If you cannot, say in the handoff note that',
      `this run should wait for ${otherLabel} to merge, and stop.`,
      '',
    ]);
