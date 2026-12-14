import { COST_LABEL, formatCost } from '#/shared';
import type { ScoreboardWindow, ScoreRow } from './types.ts';

const HEADER = ['AGENT', 'MODEL', 'MERGED', 'COST PER MERGED PR', 'REWORK PASSES'] as const;

const cells = (row: ScoreRow) => [
  row.agent ?? '-',
  row.model,
  `${row.merged} of ${row.finished} (${Math.round(row.mergedRate * 100)}%)`,
  row.costPerMerged === null ? '-' : formatCost(row.costPerMerged),
  String(row.reworkPasses),
];

// The table `sandwright runs --stats` prints.
export const formatScoreboard = ({
  rows,
  window,
}: {
  rows: readonly ScoreRow[];
  window: ScoreboardWindow;
}): readonly string[] => {
  if (rows.length === 0) {
    return [`No finished runs in ${window === 'all' ? 'the run files' : `the last ${window}`}.`];
  }
  const table = [HEADER, ...rows.map(cells)];
  const widths = HEADER.map((_, i) => Math.max(...table.map((line) => line[i]?.length ?? 0)));
  return [
    ...table.map((line) =>
      line
        .map((cell, i) => cell.padEnd(widths[i] ?? 0))
        .join('  ')
        .trimEnd(),
    ),
    '',
    `Cost is ${COST_LABEL}.`,
  ];
};
